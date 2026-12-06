"""生产 WSGI 入口。由 Gunicorn 使用 server.wsgi:create_app() 启动。"""

import json
import logging
import mimetypes
import os
import sqlite3
from contextlib import closing
from http import HTTPStatus
from pathlib import Path
from urllib.parse import urlsplit

from . import app as core


JSON_TYPE = "application/json; charset=utf-8"
DEFAULT_CONFIG = b'\nif (!String(window.FRIDGE_API_BASE || "").trim()) window.FRIDGE_API_BASE = "/api";\n'


def check_origin(environ, public_origin):
    supplied = environ.get("HTTP_ORIGIN")
    if supplied is None:
        return
    origin = core.exact_origin(supplied)
    if public_origin:
        expected = public_origin
    else:
        # HTTPS 在部署平台终止。使用保留的 Host，忽略客户端可传入的转发头。
        host = environ.get("HTTP_HOST", "")
        expected = core.exact_origin("https://" + host)
        if origin and urlsplit(origin).hostname in ("localhost", "127.0.0.1", "::1"):
            expected = core.exact_origin(urlsplit(origin).scheme + "://" + host)
    if not origin or origin != expected:
        raise core.ApiError(403, "此账号接口仅接受本站来源。")


def request_body(environ):
    if environ.get("HTTP_TRANSFER_ENCODING"):
        raise core.ApiError(400, "不支持此请求编码。")
    try:
        length = int(environ.get("CONTENT_LENGTH") or "0")
    except ValueError:
        raise core.ApiError(400, "请求长度无效。") from None
    if not 0 <= length <= core.MAX_BODY:
        raise core.ApiError(413, "请求体过大或长度无效。")
    if not length:
        return {}
    if environ.get("CONTENT_TYPE", "").partition(";")[0].strip().lower() != "application/json":
        raise core.ApiError(415, "请使用 application/json 发送请求。")
    raw = environ["wsgi.input"].read(length)
    if len(raw) != length:
        raise core.ApiError(400, "请求体不完整。")
    return core.parse_json_body(raw)


def create_app(db_path=None, public_origin=None):
    path = Path(db_path or os.environ.get("FRIDGE_DB") or "/data/accounts.sqlite3").expanduser().resolve()
    configured = (public_origin or os.environ.get("FRIDGE_PUBLIC_ORIGIN") or "").strip()
    origin = core.exact_origin(configured) if configured else None
    if configured and (not origin or urlsplit(origin).scheme != "https"):
        raise ValueError("FRIDGE_PUBLIC_ORIGIN 应为完整的 HTTPS 来源，例如 https://kitchen.example.com")
    core.initialize(path)

    def application(environ, start_response):
        method, route = environ["REQUEST_METHOD"], environ["PATH_INFO"]
        extra = []
        mime = JSON_TYPE
        try:
            if route.startswith("/api/"):
                check_origin(environ, origin)
                if method == "OPTIONS":
                    status, result, mime = 204, b"", None
                    extra.append(("Allow", "GET, POST, PUT, PATCH, OPTIONS"))
                else:
                    body = request_body(environ) if method in ("POST", "PUT", "PATCH") else {}
                    digest = core.bearer_digest(environ.get("HTTP_AUTHORIZATION", ""))
                    with closing(core.connect(path)) as db:
                        status, result = core.routed(db, method, route, body, digest, environ.get("REMOTE_ADDR", ""))
            else:
                if method not in ("GET", "HEAD"):
                    raise core.ApiError(405, "静态文件仅支持读取。")
                target = core.static_target(route, path)
                status, result = 200, target.read_bytes()
                if route == "/js/config.js":
                    result += DEFAULT_CONFIG
                mime = {".js": "text/javascript", ".svg": "image/svg+xml"}.get(target.suffix)
                mime = mime or mimetypes.guess_type(str(target))[0] or "application/octet-stream"
        except core.ApiError as exc:
            status, result = exc.status, {"error": str(exc)}
            if exc.retry_after:
                extra.append(("Retry-After", str(exc.retry_after)))
        except sqlite3.OperationalError:
            logging.exception("Database operation failed")
            status, result = 503, {"error": "数据库暂时不可用，请稍后重试。"}
        except Exception:
            logging.exception("Request failed")
            status, result = 500, {"error": "服务器暂时无法处理请求。"}
        if isinstance(result, dict):
            mime = JSON_TYPE
            result = json.dumps(result, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        headers = [("X-Content-Type-Options", "nosniff"), ("Vary", "Origin"),
                   ("Cache-Control", "no-store" if mime == JSON_TYPE else "no-cache")]
        if mime:
            headers.extend([("Content-Type", mime), ("Content-Length", str(len(result)))])
        start_response(f"{status} {HTTPStatus(status).phrase}", headers + extra)
        return [] if method == "HEAD" or not result else [result]

    return application
