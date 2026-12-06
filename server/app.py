"""冰箱小厨的标准库 HTTP API、静态站点和 SQLite 管理命令。"""

import argparse
import hashlib
import hmac
import json
import logging
import mimetypes
import os
import re
import secrets
import sqlite3
import threading
import time
from contextlib import closing, contextmanager
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit


SITE = Path(__file__).resolve().parent.parent
ITERATIONS = 600_000
SESSION_SECONDS = 7 * 24 * 60 * 60
HASH_SLOTS = threading.BoundedSemaphore(4)
DUMMY_HASH = f"pbkdf2-sha256${ITERATIONS}$" + "00" * 16 + "$" + "00" * 32
FIELDS = "id, name, email, role, active, created_at"
MAX_BODY = 32 * 1024
STATIC_EXTENSIONS = {".html", ".css", ".js", ".svg", ".webp", ".png", ".jpg", ".jpeg", ".ico", ".woff2"}


class ApiError(Exception):
    def __init__(self, status, message, retry_after=None):
        super().__init__(message)
        self.status = status
        self.retry_after = retry_after


def connect(path):
    db = sqlite3.connect(path, timeout=5, isolation_level=None)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    return db


def initialize(path):
    journal_mode = os.environ.get("FRIDGE_SQLITE_JOURNAL", "WAL").strip().upper()
    if journal_mode not in ("WAL", "DELETE"):
        raise ValueError("FRIDGE_SQLITE_JOURNAL 仅支持 WAL 或 DELETE。")
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    try:
        os.close(os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600))
    except FileExistsError:
        pass
    with closing(connect(path)) as db:
        # 本机持久卷用 WAL；采用网络存储的平台可在启动时选择回滚日志。
        selected_mode = db.execute(f"PRAGMA journal_mode={journal_mode}").fetchone()[0]
        if selected_mode.upper() != journal_mode:
            raise sqlite3.OperationalError(f"无法启用 SQLite 日志模式 {journal_mode}。")
        db.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY,
                email TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user','admin')),
                active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
                created_at TEXT NOT NULL,
                pantry TEXT NOT NULL DEFAULT '[]',
                favorites TEXT NOT NULL DEFAULT '[]'
            );
            CREATE TABLE IF NOT EXISTS sessions (
                digest TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                expires_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
            CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
            CREATE TABLE IF NOT EXISTS attempts (
                bucket TEXT PRIMARY KEY,
                reset_at INTEGER NOT NULL,
                count INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS attempts_reset ON attempts(reset_at);
        """)


@contextmanager
def transaction(db, write=False):
    db.execute("BEGIN IMMEDIATE" if write else "BEGIN")
    try:
        yield
        db.commit()
    except BaseException:
        db.rollback()
        raise


def public_user(row):
    return {"id": row["id"], "name": row["name"], "email": row["email"],
            "role": row["role"], "active": bool(row["active"]), "createdAt": row["created_at"]}


def load_user(db, uid):
    return db.execute(f"SELECT {FIELDS} FROM users WHERE id=?", (uid,)).fetchone()


def require_fields(body, required=(), optional=()):
    if not isinstance(body, dict) or not set(required) <= body.keys():
        raise ApiError(422, "请求缺少必填字段。")
    if body.keys() - set(required) - set(optional):
        raise ApiError(422, "请求包含不支持的字段。")


def email_value(value):
    if isinstance(value, str):
        value = value.strip().lower()
        if (len(value) <= 254 and value.isprintable()
                and re.fullmatch(r"[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+", value)):
            return value
    raise ApiError(422, "请填写有效的邮箱地址。")


def name_value(value):
    if isinstance(value, str):
        value = value.strip()
        if 1 <= len(value) <= 40 and value.isprintable():
            return value
    raise ApiError(422, "昵称应为 1 到 40 个可见字符。")


def password_value(value):
    if not isinstance(value, str) or not 12 <= len(value) <= 128 or not value.strip():
        raise ApiError(422, "密码应为 12 到 128 个字符。")
    return value


def state_item(value):
    if not isinstance(value, str) or not 1 <= len(value) <= 80 or not value.isprintable() or value != value.strip():
        raise ApiError(422, "列表中的每项应为 1 到 80 个可见字符。")
    return value


def state_list(value):
    if not isinstance(value, list) or len(value) > 256:
        raise ApiError(422, "食材或收藏应为最多 256 项的列表。")
    unique = dict.fromkeys(state_item(item) for item in value)
    return json.dumps(list(unique), ensure_ascii=False)


def change_state_item(db, user, body):
    require_fields(body, ("key", "value", "present"))
    key, present = body["key"], body["present"]
    if key not in ("pantry", "favorites") or type(present) is not bool:
        raise ApiError(422, "请提供有效的食材或收藏类别，以及布尔类型的选中状态。")
    item = state_item(body["value"])
    existing = json.loads(user[key])
    if (item in existing) == present:
        return
    if present:
        existing.append(item)
    else:
        existing.remove(item)
    db.execute(f"UPDATE users SET {key}=? WHERE id=?", (state_list(existing), user["id"]))


def derive(password, salt, rounds):
    if not HASH_SLOTS.acquire(blocking=False):
        raise ApiError(429, "当前验证请求较多，请稍后重试。", 2)
    try:
        return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, rounds)
    finally:
        HASH_SLOTS.release()


def hash_password(password):
    salt = secrets.token_bytes(16)
    digest = derive(password, salt, ITERATIONS)
    return f"pbkdf2-sha256${ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password, encoded):
    algorithm, iterations, salt_hex, expected = encoded.split("$")
    if algorithm != "pbkdf2-sha256":
        return False
    actual = derive(password, bytes.fromhex(salt_hex), int(iterations))
    return hmac.compare_digest(actual.hex(), expected)


def token_digest(token):
    return hashlib.sha256(token.encode("ascii")).hexdigest()


def bearer_digest(header):
    match = re.fullmatch(r"Bearer ([a-zA-Z0-9_-]{43})", header, re.IGNORECASE)
    return token_digest(match[1]) if match else ""


def parse_json_body(raw):
    try:
        value = json.loads(raw.decode("utf-8"))
        if not isinstance(value, dict):
            raise ValueError
        # 过滤 JSON 转义的孤立代理字符，确保后续 UTF-8 编码始终有效。
        json.dumps(value, ensure_ascii=False).encode("utf-8")
        return value
    except (ValueError, UnicodeError, RecursionError):
        raise ApiError(400, "请求体应为 UTF-8 编码的 JSON 对象。") from None


def static_target(path, db_path):
    """解析已经 URL 解码的路径，只返回项目静态目录中的可读文件。"""
    if path in ("/", "/index.html"):
        target = SITE / "index.html"
    else:
        parts = path.lstrip("/").split("/")
        if (len(parts) < 2 or parts[0] not in ("assets", "css", "js")
                or any(not part or part.startswith(".") or not re.fullmatch(r"[A-Za-z0-9._-]+", part)
                       for part in parts)):
            raise ApiError(404, "文件不存在。")
        target = SITE.joinpath(*parts).resolve()
        if not target.is_relative_to(SITE / parts[0]) or target.suffix.lower() not in STATIC_EXTENSIONS:
            raise ApiError(404, "文件不存在。")
    if not target.is_file() or not target.resolve().is_relative_to(SITE) or target.resolve() == db_path:
        raise ApiError(404, "文件不存在。")
    return target


def issue_session(db, uid):
    token = secrets.token_urlsafe(32)
    now = int(time.time())
    db.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
    db.execute("INSERT INTO sessions(digest,user_id,expires_at) VALUES(?,?,?)",
               (token_digest(token), uid, now + SESSION_SECONDS))
    return {"token": token, "user": public_user(load_user(db, uid))}


def authenticated(db, digest):
    row = db.execute("""
        SELECT users.* FROM users JOIN sessions ON sessions.user_id=users.id
        WHERE sessions.digest=? AND sessions.expires_at>? AND users.active=1
    """, (digest, int(time.time()))).fetchone()
    if row is None:
        raise ApiError(401, "登录已失效，请重新登录。")
    return row


def rate_limit(db, rules):
    now = int(time.time())
    with transaction(db, write=True):
        db.execute("DELETE FROM attempts WHERE reset_at <= ?", (now,))
        for key, limit, seconds in rules:
            bucket = hashlib.sha256(key.encode("utf-8")).hexdigest()
            row = db.execute("SELECT count,reset_at FROM attempts WHERE bucket=?", (bucket,)).fetchone()
            if row is not None and row["count"] >= limit:
                raise ApiError(429, "尝试次数较多，请稍后重试。", max(1, row["reset_at"] - now))
            db.execute("""
                INSERT INTO attempts(bucket,reset_at,count) VALUES(?,?,1)
                ON CONFLICT(bucket) DO UPDATE SET count=count+1
            """, (bucket, now + seconds))


def register(db, body, ip):
    require_fields(body, ("name", "email", "password"))
    name, email = name_value(body["name"]), email_value(body["email"])
    password = password_value(body["password"])
    rate_limit(db, [(f"register:{ip}", 12, 3600)])
    encoded = hash_password(password)
    with transaction(db, write=True):
        created = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
        try:
            cursor = db.execute("INSERT INTO users(name,email,password_hash,created_at) VALUES(?,?,?,?)",
                                (name, email, encoded, created))
        except sqlite3.IntegrityError:
            raise ApiError(409, "该邮箱已注册。") from None
        return issue_session(db, cursor.lastrowid)


def login(db, body, ip):
    require_fields(body, ("email", "password"))
    email = email_value(body["email"])
    password = password_value(body["password"])
    rate_limit(db, [(f"login-ip:{ip}", 100, 900), (f"login:{ip}:{email}", 16, 900)])
    row = db.execute("SELECT id,password_hash FROM users WHERE email=?", (email,)).fetchone()
    encoded = row["password_hash"] if row else DUMMY_HASH
    if not verify_password(password, encoded) or row is None:
        raise ApiError(401, "邮箱或密码有误，或账号已停用。")
    with transaction(db, write=True):
        current = db.execute("SELECT active,password_hash FROM users WHERE id=?", (row["id"],)).fetchone()
        if not current["active"] or current["password_hash"] != encoded:
            raise ApiError(401, "邮箱或密码有误，或账号已停用。")
        return issue_session(db, row["id"])


def change_password(db, digest, body, ip):
    require_fields(body, ("currentPassword", "newPassword"))
    current = password_value(body["currentPassword"])
    new = password_value(body["newPassword"])
    user = authenticated(db, digest)
    uid = user["id"]
    rate_limit(db, [(f"password:{ip}:{uid}", 12, 900)])
    if not verify_password(current, user["password_hash"]):
        raise ApiError(403, "当前密码有误。")
    if current == new:
        raise ApiError(422, "新密码应与当前密码不同。")
    encoded = hash_password(new)
    with transaction(db, write=True):
        # 密码计算期间可能发生停用、改密或登出，写入前重新验证同一会话。
        authenticated(db, digest)
        db.execute("UPDATE users SET password_hash=? WHERE id=?", (encoded, uid))
        db.execute("DELETE FROM sessions WHERE user_id=?", (uid,))
    return {"ok": True}


def update_admin(db, uid, body):
    require_fields(body, optional=("role", "active"))
    if not body:
        raise ApiError(422, "请提供角色或启用状态。")
    target = load_user(db, uid)
    if not target:
        raise ApiError(404, "用户不存在。")
    role = body.get("role", target["role"])
    active = body.get("active", bool(target["active"]))
    if role not in ("admin", "user") or type(active) is not bool:
        raise ApiError(422, "角色或启用状态无效。")
    if target["role"] == "admin" and target["active"] and (role != "admin" or not active):
        count = db.execute("SELECT count(*) FROM users WHERE role='admin' AND active=1").fetchone()[0]
        if count == 1:
            raise ApiError(409, "请至少保留一名已启用的管理员。")
    db.execute("UPDATE users SET role=?,active=? WHERE id=?", (role, int(active), uid))
    if (not active) or role != target["role"]:
        db.execute("DELETE FROM sessions WHERE user_id=?", (uid,))
    return {"user": public_user(load_user(db, uid))}


def routed(db, method, path, body, digest, ip):
    if method == "GET" and path == "/api/health":
        return 200, {"ok": True}
    if method == "POST" and path == "/api/register":
        return 201, register(db, body, ip)
    if method == "POST" and path == "/api/login":
        return 200, login(db, body, ip)
    if method == "POST" and path == "/api/password":
        return 200, change_password(db, digest, body, ip)

    admin_target = re.fullmatch(r"/api/admin/users/([1-9][0-9]{0,17})", path)
    methods = {"/api/me": ("GET", "PATCH"), "/api/state": ("GET", "PUT", "PATCH"),
               "/api/logout": ("POST",), "/api/admin/users": ("GET",),
               "/api/health": ("GET",), "/api/register": ("POST",),
               "/api/login": ("POST",), "/api/password": ("POST",)}
    allowed = ("PATCH",) if admin_target else methods.get(path)
    if allowed is None:
        raise ApiError(404, "接口不存在。")
    if method not in allowed:
        raise ApiError(405, "此接口不支持该请求方法。")
    with transaction(db, write=method != "GET"):
        user = authenticated(db, digest)
        uid = user["id"]
        if path == "/api/me":
            if method == "PATCH":
                require_fields(body, ("name",))
                db.execute("UPDATE users SET name=? WHERE id=?", (name_value(body["name"]), uid))
            return 200, {"user": public_user(load_user(db, uid))}
        if path == "/api/logout":
            db.execute("DELETE FROM sessions WHERE digest=?", (digest,))
            return 200, {"ok": True}
        if path == "/api/state":
            if method == "PUT":
                require_fields(body, optional=("pantry", "favorites"))
                if not body:
                    raise ApiError(422, "请提供食材或收藏列表。")
                for key in ("pantry", "favorites"):
                    if key in body:
                        db.execute(f"UPDATE users SET {key}=? WHERE id=?", (state_list(body[key]), uid))
            elif method == "PATCH":
                change_state_item(db, user, body)
            state = db.execute("SELECT pantry,favorites FROM users WHERE id=?", (uid,)).fetchone()
            return 200, {key: json.loads(state[key]) for key in ("pantry", "favorites")}
        if user["role"] != "admin":
            raise ApiError(403, "仅管理员可以访问此功能。")
        if admin_target:
            return 200, update_admin(db, int(admin_target[1]), body)
        return 200, {"users": [public_user(row) for row in db.execute(f"SELECT {FIELDS} FROM users ORDER BY id")]}


def exact_origin(value):
    # Origin 值只包含协议、域名和端口，没有路径、用户信息或通配符。
    try:
        url = urlsplit(value)
        if (url.scheme not in ("http", "https") or not url.hostname or not value.isascii()
                or not value.isprintable() or url.username is not None or url.password is not None
                or any(c in value for c in "*\\?# ") or url.path):
            return None
        host = url.hostname.lower()
        if ":" in host:
            host = "[" + host + "]"
        port = url.port
        if port is not None and port != {"http": 80, "https": 443}[url.scheme]:
            host += ":" + str(port)
        return url.scheme + "://" + host
    except (ValueError, UnicodeError):
        return None


class KitchenServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, address, db_path, allowed_origins=()):
        self.db_path = Path(db_path).resolve()
        self.allowed_origins = set(allowed_origins)
        self.worker_slots = threading.BoundedSemaphore(32)
        initialize(self.db_path)
        super().__init__(address, KitchenHandler)

    def process_request(self, request, client_address):
        if not self.worker_slots.acquire(blocking=False):
            try:
                request.settimeout(1)
                message = ('HTTP/1.0 503 Service Unavailable\r\nContent-Type: application/json; charset=utf-8\r\n'
                           'Connection: close\r\nRetry-After: 2\r\n\r\n{"error":"请求过多，请稍后重试。"}')
                request.sendall(message.encode("utf-8"))
            except OSError:
                pass
            finally:
                self.shutdown_request(request)
            return
        try:
            super().process_request(request, client_address)
        except BaseException:
            self.worker_slots.release()
            raise

    def process_request_thread(self, request, client_address):
        try:
            super().process_request_thread(request, client_address)
        finally:
            self.worker_slots.release()


class KitchenHandler(BaseHTTPRequestHandler):
    server_version = "FridgeKitchen"
    sys_version = ""
    timeout = 12

    def log_request(self, code="-", size="-"):
        # 不记录查询参数、鉴权信息、邮箱或密码。
        logging.info("%s %s %s", self.command, self.path.split("?", 1)[0], code)

    def origin(self):
        raw = self.headers.get("Origin")
        if raw is None:
            return None
        canonical = exact_origin(raw)
        if canonical:
            # TLS 终止代理需覆盖此头，且保留原始 Host。浏览器预检仅允许下面声明的请求头。
            scheme = self.headers.get("X-Forwarded-Proto", "http").lower()
            same = exact_origin(scheme + "://" + self.headers.get("Host", ""))
            if canonical == same or canonical in self.server.allowed_origins:
                return raw
        raise ApiError(403, "未允许此网页来源，请检查后端跨域配置。")

    def reply(self, status, data=b"", mime="application/json; charset=utf-8", extra=None):
        if isinstance(data, dict):
            data = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store" if mime.startswith("application/json") else "no-cache")
        self.send_header("Vary", "Origin")
        if self.cors:
            self.send_header("Access-Control-Allow-Origin", self.cors)
        for name, value in (extra or {}).items():
            self.send_header(name, str(value))
        self.end_headers()
        if self.command != "HEAD" and data:
            self.wfile.write(data)

    def body(self):
        if self.headers.get("Transfer-Encoding"):
            raise ApiError(400, "不支持此请求编码。")
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise ApiError(400, "请求长度无效。") from None
        if length < 0 or length > MAX_BODY:
            raise ApiError(413, "请求体过大或长度无效。")
        if length == 0:
            return {}
        if self.headers.get_content_type() != "application/json":
            raise ApiError(415, "请使用 application/json 发送请求。")
        return parse_json_body(self.rfile.read(length))

    def static(self, path):
        if self.command not in ("GET", "HEAD"):
            raise ApiError(405, "静态文件仅支持读取。")
        target = static_target(unquote(path), self.server.db_path)
        mime = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
        self.reply(200, target.read_bytes(), mime)

    def handle_request(self):
        self.cors = None
        try:
            path = urlsplit(self.path).path
            if not path.startswith("/api/"):
                self.static(path)
                return
            self.cors = self.origin()
            if self.command == "OPTIONS":
                self.reply(204, extra={"Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, OPTIONS",
                                       "Access-Control-Allow-Headers": "Authorization, Content-Type",
                                       "Access-Control-Max-Age": "600"})
                return
            body = self.body() if self.command in ("POST", "PATCH", "PUT") else {}
            digest = bearer_digest(self.headers.get("Authorization", ""))
            with closing(connect(self.server.db_path)) as db:
                status, result = routed(db, self.command, path, body, digest, self.client_address[0])
            self.reply(status, result)
        except ApiError as exc:
            extra = {"Retry-After": exc.retry_after} if exc.retry_after else {}
            self.reply(exc.status, {"error": str(exc)}, extra=extra)
        except sqlite3.OperationalError:
            logging.exception("Database operation failed")
            self.reply(503, {"error": "数据库暂时不可用，请稍后重试。"})
        except (BrokenPipeError, ConnectionResetError, TimeoutError):
            pass
        except Exception:
            logging.exception("Request failed")
            self.reply(500, {"error": "服务器暂时无法处理请求。"})

    do_GET = do_HEAD = do_POST = do_PATCH = do_PUT = do_OPTIONS = do_DELETE = handle_request


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    serve = commands.add_parser("serve", help="启动网站和账户 API")
    serve.add_argument("--host", default=os.environ.get("HOST", "127.0.0.1"))
    serve.add_argument("--port", type=int, default=os.environ.get("PORT", "8765"))
    admin = commands.add_parser("admin", help="将已注册用户设为管理员")
    admin.add_argument("--email", required=True)
    admin.add_argument("--yes", action="store_true", help="无需再次交互确认")
    if os.name == "nt" and os.environ.get("LOCALAPPDATA"):
        data_dir = Path(os.environ["LOCALAPPDATA"]) / "FridgeKitchen"
    else:
        data_dir = Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local" / "share") / "fridge-kitchen"
    for command in (serve, admin):
        command.add_argument("--db", default=os.environ.get("FRIDGE_DB") or str(data_dir / "accounts.sqlite3"))
    options = parser.parse_args()
    path = Path(options.db).expanduser().resolve()
    if options.command == "admin":
        try:
            email = email_value(options.email)
        except ApiError as exc:
            parser.error(str(exc))
        if not path.is_file():
            parser.error("数据库不存在，请先启动服务并注册账号。")
        if not options.yes and input(f"将 {email} 设为管理员？[y/N] ").strip().lower() != "y":
            print("已取消。")
            return
        with closing(connect(path)) as db, transaction(db, write=True):
            target = db.execute("SELECT id,active FROM users WHERE email=?", (email,)).fetchone()
            if not target or not target["active"]:
                parser.error("请先注册并启用该账号。")
            update_admin(db, target["id"], {"role": "admin"})
        print("已设为管理员，请重新登录。")
        return
    allowed = set()
    for raw in os.environ.get("FRIDGE_ALLOWED_ORIGINS", "").split(","):
        if raw.strip():
            origin = exact_origin(raw.strip())
            if not origin:
                parser.error("FRIDGE_ALLOWED_ORIGINS 仅接受精确的 http(s) 来源，例如 https://name.github.io")
            allowed.add(origin)
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
    with KitchenServer((options.host, options.port), path, allowed) as server:
        print(f"冰箱小厨已启动：http://{options.host}:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
