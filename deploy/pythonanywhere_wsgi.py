"""将本文件全文粘贴到 PythonAnywhere 的 Web → WSGI configuration file。"""

import os
import sys
from pathlib import Path


home = Path.home()
project_dir = home / "fridge-kitchen"
sys.path.insert(0, str(project_dir))

# PythonAnywhere 的共享文件系统使用 SQLite 回滚日志。
os.environ["FRIDGE_SQLITE_JOURNAL"] = "DELETE"
# 可选：改成 Web 页面给出的实际 HTTPS 域名后取消下一行的注释。
# os.environ["FRIDGE_PUBLIC_ORIGIN"] = "https://YOUR_USERNAME.pythonanywhere.com"

from server.wsgi import create_app


application = create_app(db_path=home / "fridge-data" / "accounts.sqlite3")
