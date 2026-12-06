"""运行：python -B -m unittest discover -s server -p test_app.py"""

import hashlib
import json
import os
import secrets
import sqlite3
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import ProxyHandler, Request, build_opener

import app


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(dir=os.environ.get("FRIDGE_TEST_DIR"))
        self.addCleanup(self.temp.cleanup)
        self.db = Path(self.temp.name) / "accounts.sqlite3"
        self.password = secrets.token_urlsafe(20)
        self.allowed = "https://kitchen-user.github.io"
        self.start_server()
        self.addCleanup(self.stop_server)

    def start_server(self):
        self.server = app.KitchenServer(("127.0.0.1", 0), self.db, {self.allowed})
        self.thread = threading.Thread(target=self.server.serve_forever, kwargs={"poll_interval": 0.02}, daemon=True)
        self.thread.start()
        self.base = "http://127.0.0.1:" + str(self.server.server_port)

    def stop_server(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()

    def call(self, method, path, expected, body=None, token=None, headers=None):
        req_headers = dict(headers or {})
        payload = None
        if body is not None:
            payload = json.dumps(body).encode("utf-8")
            req_headers["Content-Type"] = "application/json"
        if token:
            req_headers["Authorization"] = "Bearer " + token
        req = Request(self.base + path, data=payload, method=method, headers=req_headers)
        client = build_opener(ProxyHandler({}))
        try:
            response = client.open(req, timeout=8)
        except HTTPError as exc:
            response = exc
        with response:
            raw = response.read()
            self.assertEqual(response.status, expected, raw)
            result = json.loads(raw) if raw and response.headers.get_content_type() == "application/json" else raw
            if expected >= 400:
                self.assertIsInstance(result["error"], str)
            return result, response.headers

    def register(self, email):
        return self.call("POST", "/api/register", 201, {"email": email, "name": "小厨", "password": self.password})[0]

    def login(self, email, password=None):
        return self.call("POST", "/api/login", 200, {"email": email, "password": password or self.password})[0]

    def promote(self, email):
        cmd = [sys.executable, "-B", str(Path(app.__file__).resolve()),
               "admin", "--db", str(self.db), "--email", email, "--yes"]
        subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True, timeout=8)
        return self.login(email)

    def test_static_and_cors(self):
        self.assertEqual(self.call("GET", "/api/health", 200)[0], {"ok": True})
        self.assertIn("冰箱小厨".encode(), self.call("GET", "/", 200)[0])
        self.assertTrue(self.call("GET", "/css/style.css", 200)[0])
        self.assertTrue(self.call("GET", "/js/kitchen.js", 200)[0])
        for forbidden in ["/server/app.py", "/accounts.sqlite3", "/.git/config", "/assets/%2e%2e/server/app.py"]:
            self.call("GET", forbidden, 404)
        opts = {"Origin": self.allowed, "Access-Control-Request-Method": "PUT",
                "Access-Control-Request-Headers": "authorization, content-type"}
        _, headers = self.call("OPTIONS", "/api/state", 204, headers=opts)
        self.assertEqual(headers.get("Access-Control-Allow-Origin"), self.allowed)
        self.assertIn("Authorization", headers["Access-Control-Allow-Headers"])
        self.assertIn("PATCH", headers["Access-Control-Allow-Methods"])
        _, headers = self.call("GET", "/api/health", 200, headers={"Origin": self.base})
        self.assertEqual(headers["Access-Control-Allow-Origin"], self.base)
        for bad in ["null", "https://kitchen-user.github.io.evil.invalid", "http://kitchen-user.github.io"]:
            _, headers = self.call("GET", "/api/health", 403, headers={"Origin": bad})
            self.assertIsNone(headers.get("Access-Control-Allow-Origin"))

    def test_accounts_sessions_and_validation(self):
        for size in (11, 129):
            self.call("POST", "/api/register", 422, {"email": "length@example.test", "name": "测试", "password": "x"*size})
        for size in (12, 128):
            self.assertEqual(len(app.password_value("x"*size)), size)
        create = self.register("  Chef@Example.test ")
        user, token = create["user"], create["token"]
        self.assertEqual(set(user), {"id", "name", "email", "role", "active", "createdAt"})
        self.assertEqual(user["email"], "chef@example.test")
        self.assertEqual(user["role"], "user")
        self.assertTrue(user["active"])
        self.call("GET", "/api/me", 401)
        self.call("POST", "/api/register", 409, {"email": "chef@example.test", "name": "同名", "password": self.password})
        self.call("POST", "/api/register", 422, {"email": "chef@example.test", "name": "同名", "password": "123"})
        self.call("POST", "/api/login", 401, {"email": user["email"], "password": self.password + "x"})
        signed = self.login(user["email"])["token"]
        self.call("PATCH", "/api/me", 422, {"role": "admin"}, signed)
        self.assertEqual(self.call("PATCH", "/api/me", 200, {"name": "  新厨  "}, signed)[0]["user"]["name"], "新厨")
        self.assertEqual(self.call("GET", "/api/me", 200, token=token)[0]["user"]["name"], "新厨")
        with closing(sqlite3.connect(self.db)) as db:
            stored = db.execute("SELECT password_hash FROM users").fetchone()[0]
            self.assertTrue(stored.startswith("pbkdf2-sha256$600000$"))
            self.assertNotIn(self.password, stored)
            digests = [row[0] for row in db.execute("SELECT digest FROM sessions")]
            self.assertNotIn(token, digests)
            self.assertIn(hashlib.sha256(token.encode()).hexdigest(), digests)
        self.call("POST", "/api/logout", 200, token=token)
        self.call("GET", "/api/me", 401, token=token)
        self.call("GET", "/api/me", 200, token=signed)
        other = self.login(user["email"])["token"]
        changed = secrets.token_urlsafe(24)
        self.call("POST", "/api/password", 403, {"currentPassword": self.password+"x", "newPassword": changed}, signed)
        self.call("POST", "/api/password", 200, {"currentPassword": self.password, "newPassword": changed}, signed)
        for old in [signed, other]:
            self.call("GET", "/api/me", 401, token=old)
        self.call("POST", "/api/login", 401, {"email": user["email"], "password": self.password})
        token = self.login(user["email"], changed)["token"]
        with closing(sqlite3.connect(self.db)) as db, db:
            db.execute("UPDATE sessions SET expires_at=?", (int(time.time())-1,))
        self.call("GET", "/api/me", 401, token=token)

    def test_state_isolation_concurrent_updates_and_restart(self):
        a = self.register("a@example.test")["token"]
        b = self.register("b@example.test")["token"]
        empty = {"pantry": [], "favorites": []}
        self.assertEqual(self.call("GET", "/api/state", 200, token=a)[0], empty)
        barrier = threading.Barrier(2)

        def change(payload):
            barrier.wait(timeout=5)
            return self.call("PUT", "/api/state", 200, payload, a)

        with ThreadPoolExecutor(max_workers=2) as pool:
            list(pool.map(change, [{"pantry": ["番茄", "鸡蛋", "番茄"]}, {"favorites": ["tomato-egg"]}]))
        desired = {"pantry": ["番茄", "鸡蛋"], "favorites": ["tomato-egg"]}
        self.assertEqual(self.call("GET", "/api/state", 200, token=a)[0], desired)
        self.assertEqual(self.call("GET", "/api/state", 200, token=b)[0], empty)
        self.call("PUT", "/api/state", 422, {"pantry": [], "favorites": [None]}, a)
        self.assertEqual(self.call("GET", "/api/state", 200, token=a)[0], desired)
        self.stop_server()
        self.start_server()
        self.assertEqual(self.call("GET", "/api/state", 200, token=a)[0], desired)
        self.call("PUT", "/api/state", 200, {"pantry": []}, a)
        self.assertEqual(self.call("GET", "/api/state", 200, token=a)[0], {"pantry": [], "favorites": ["tomato-egg"]})

    def test_concurrent_favorites_from_two_devices_and_retries(self):
        first = self.register("shared@example.test")["token"]
        second = self.login("shared@example.test")["token"]
        path = "/api/state"
        barrier = threading.Barrier(2)

        def add(entry):
            token, recipe = entry
            barrier.wait(timeout=5)
            return self.call("PATCH", path, 200, {"key": "favorites", "value": recipe, "present": True}, token)[0]

        devices = [(first, "tomato-egg"), (second, "pepper-potato")]
        with ThreadPoolExecutor(max_workers=2) as pool:
            list(pool.map(add, devices))
        state = self.call("GET", path, 200, token=first)[0]
        self.assertCountEqual(state["favorites"], [recipe for _, recipe in devices])
        for session, recipe in devices:
            retry = {"key": "favorites", "value": recipe, "present": True}
            self.assertEqual(self.call("PATCH", path, 200, retry, session)[0], state)
        for _ in range(2):
            remove = {"key": "favorites", "value": "tomato-egg", "present": False}
            self.assertEqual(self.call("PATCH", path, 200, remove, first)[0],
                             {"pantry": [], "favorites": ["pepper-potato"]})
        for invalid in [{"key": "role", "value": "admin", "present": True},
                        {"key": "pantry", "value": " 番茄", "present": False},
                        {"key": "favorites", "value": "tomato-egg", "present": 1}]:
            self.call("PATCH", path, 422, invalid, first)
        full = [str(i) for i in range(256)]
        self.call("PUT", path, 200, {"pantry": full}, second)
        self.call("PATCH", path, 200, {"key": "pantry", "value": "0", "present": True}, first)
        self.call("PATCH", path, 422, {"key": "pantry", "value": "番茄", "present": True}, second)
        self.assertEqual(self.call("GET", path, 200, token=second)[0]["pantry"], full)

    def test_admin_authorization_and_disable(self):
        made = self.register("owner@example.test")
        member = self.register("member@example.test")
        mid = member["user"]["id"]
        target = "/api/admin/users/" + str(mid)
        self.call("GET", "/api/admin/users", 403, token=member["token"])
        self.call("PATCH", target, 403, {"role": "admin"}, member["token"])
        owner = self.promote("owner@example.test")
        self.call("GET", "/api/me", 401, token=made["token"])
        key = owner["token"]
        users = self.call("GET", "/api/admin/users", 200, token=key)[0]["users"]
        self.assertEqual([u["role"] for u in users], ["admin","user"])
        self.call("PATCH", "/api/admin/users/" + str(owner["user"]["id"]), 409, {"active": False}, key)
        self.call("PATCH", target, 422, {"active": 0}, key)
        changed = self.call("PATCH", target, 200, {"active": False}, key)[0]["user"]
        self.assertFalse(changed["active"])
        self.call("GET", "/api/me", 401, token=member["token"])
        self.call("POST", "/api/login", 401, {"email": "member@example.test", "password": self.password})
        self.call("PATCH", target, 200, {"active": True}, key)
        self.call("GET", "/api/me", 401, token=member["token"])
        self.login("member@example.test")

    def test_two_admins_cannot_concurrently_remove_last_admin(self):
        accounts = []
        for email in ("first@example.test", "second@example.test"):
            self.register(email)
            accounts.append(self.promote(email))
        barrier = threading.Barrier(2)

        def demote(account):
            path = self.base + "/api/admin/users/" + str(account["user"]["id"])
            req = Request(path, method="PATCH", data=b'{"role":"user"}', headers={
                "Authorization": "Bearer " + account["token"], "Content-Type": "application/json"})
            client = build_opener(ProxyHandler({}))
            barrier.wait(timeout=5)
            try:
                with client.open(req, timeout=6) as response:
                    return response.status
            except HTTPError as exc:
                with exc:
                    return exc.code

        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(sorted(pool.map(demote, accounts)), [200, 409])
        with closing(sqlite3.connect(self.db)) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM users WHERE role='admin' AND active=1").fetchone()[0], 1)

    def test_rate_limits(self):
        # 直接占满之前的计数，再从真实 HTTP 入口验证阈值和响应头。
        with closing(app.connect(self.db)) as db:
            for _ in range(12):
                app.rate_limit(db, [("register:127.0.0.1", 12, 3600)])
            for _ in range(16):
                app.rate_limit(db, [("login:127.0.0.1:a@example.test", 16, 900)])
        for route, payload in [("register", {"email": "a@example.test", "name": "厨师", "password": self.password}),
                               ("login", {"email": "a@example.test", "password": self.password})]:
            _, headers = self.call("POST", "/api/" + route, 429, payload)
            self.assertGreater(int(headers["Retry-After"]), 0)


if __name__ == "__main__":
    unittest.main()
