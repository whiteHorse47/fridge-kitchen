"""运行：python -B -m unittest discover -s server -p test_wsgi.py"""

import io
import json
import os
import secrets
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch
from wsgiref.util import setup_testing_defaults
from wsgiref.validate import validator

from server.wsgi import create_app


class ProductionEntryTests(unittest.TestCase):
    origin = "https://kitchen.example.test"

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(dir=os.environ.get("FRIDGE_TEST_DIR"))
        self.addCleanup(self.temp.cleanup)
        self.app = validator(create_app(Path(self.temp.name) / "accounts.sqlite3", self.origin))

    def call(self, method, path, body=None, token=None, origin=None):
        environ = {"REQUEST_METHOD": method, "PATH_INFO": path, "SCRIPT_NAME": "", "QUERY_STRING": "",
                   "HTTP_HOST": "kitchen.example.test", "REMOTE_ADDR": "127.0.0.1"}
        setup_testing_defaults(environ)
        if body is not None:
            raw = json.dumps(body).encode()
            environ.update({"wsgi.input": io.BytesIO(raw), "CONTENT_TYPE": "application/json",
                            "CONTENT_LENGTH": str(len(raw))})
        if origin:
            environ["HTTP_ORIGIN"] = origin
        if token:
            environ["HTTP_AUTHORIZATION"] = "Bearer " + token
        received = {}

        def start_response(status, headers, exc_info=None):
            received.update(status=int(status[:3]), headers=dict(headers))

        response = self.app(environ, start_response)
        try:
            raw = b"".join(response)
        finally:
            response.close()
        mime = received["headers"].get("Content-Type", "")
        data = json.loads(raw) if raw and mime.startswith("application/json") else raw
        return received["status"], received["headers"], data

    def test_shared_account_and_state(self):
        signup = {"name": "测试", "email": "reader@example.test", "password": secrets.token_urlsafe(18)}
        self.assertEqual(self.call("POST", "/api/register", signup, origin="null")[0], 403)
        self.assertEqual(self.call("POST", "/api/register", signup, origin="https://other.example.test")[0], 403)
        status, headers, account = self.call("POST", "/api/register", signup, origin=self.origin)
        self.assertEqual(status, 201)
        self.assertEqual(headers["Cache-Control"], "no-store")
        self.assertNotIn("Set-Cookie", headers)
        token = account["token"]
        item = {"key": "pantry", "value": "番茄", "present": True}
        state = {"pantry": ["番茄"], "favorites": []}
        self.assertEqual(self.call("PATCH", "/api/state", item, token, self.origin)[::2], (200, state))
        self.assertEqual(self.call("GET", "/api/state", token=token)[::2], (200, state))
        self.assertEqual(self.call("GET", "/api/state")[0], 401)

    def test_static_site_and_config(self):
        self.assertIn("冰箱小厨".encode(), self.call("GET", "/")[2])
        status, headers, script = self.call("GET", "/js/config.js")
        self.assertEqual(status, 200)
        self.assertEqual(headers["Content-Type"], "text/javascript")
        self.assertIn(b'window.FRIDGE_API_BASE = "/api"', script)
        self.assertEqual(self.call("HEAD", "/js/config.js")[::2], (200, b""))
        self.assertEqual(self.call("GET", "/assets/art/hero.webp")[2][8:12], b"WEBP")
        self.assertEqual(self.call("GET", "/server/wsgi.py")[0], 404)
        self.assertEqual(self.call("GET", "/Dockerfile")[0], 404)
        self.assertEqual(self.call("POST", "/index.html", {})[0], 405)

    def test_delete_journal_reload_and_admin_command(self):
        db_path = Path(self.temp.name) / "private" / "shared.sqlite3"
        credentials = {"email": "kitchen@example.test", "password": secrets.token_urlsafe(24)}
        with patch.dict(os.environ, {"FRIDGE_SQLITE_JOURNAL": "DELETE"}):
            self.app = validator(create_app(db_path=db_path, public_origin=self.origin))
            self.assertEqual(self.call("GET", "/")[0], 200)
            status, _, user = self.call("POST", "/api/register", {"name": "小满", **credentials}, origin=self.origin)
            self.assertEqual(status, 201)
            change = {"key": "favorites", "value": "tomato-egg", "present": True}
            self.assertEqual(self.call("PATCH", "/api/state", change, user["token"], self.origin)[0], 200)
            self.app = validator(create_app(db_path, self.origin))
            self.assertEqual(self.call("GET", "/api/state", token=user["token"])[2],
                             {"pantry": [], "favorites": ["tomato-egg"]})
            subprocess.run([sys.executable, "-B", str(Path(__file__).with_name("app.py")),
                            "admin", "--db", str(db_path), "--email", credentials["email"], "--yes"],
                           check=True, capture_output=True, timeout=10)
            status, _, signed = self.call("POST", "/api/login", credentials, origin=self.origin)
            self.assertEqual(status, 200)
            self.assertEqual(signed["user"]["role"], "admin")
            self.assertEqual(self.call("GET", "/api/admin/users", token=signed["token"])[0], 200)
            with closing(sqlite3.connect(db_path)) as db:
                self.assertEqual(db.execute("PRAGMA journal_mode").fetchone()[0], "delete")

    def test_journal_default_and_invalid_value(self):
        db_path = Path(self.temp.name) / "default.sqlite3"
        with patch.dict(os.environ):
            os.environ.pop("FRIDGE_SQLITE_JOURNAL", None)
            create_app(db_path, self.origin)
        with closing(sqlite3.connect(db_path)) as db:
            self.assertEqual(db.execute("PRAGMA journal_mode").fetchone()[0], "wal")
        with patch.dict(os.environ, {"FRIDGE_SQLITE_JOURNAL": "OFF"}):
            with self.assertRaisesRegex(ValueError, "FRIDGE_SQLITE_JOURNAL"):
                create_app(db_path, self.origin)


if __name__ == "__main__":
    unittest.main()
