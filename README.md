# 冰箱小厨——基于现有食材的智能菜谱推荐助手

选出冰箱里已有的食材，冰箱小厨会从 36 道家常菜中找出主料齐全的菜，并列出其他菜谱还缺哪些主料。食材库收录 45 种食材，涵盖蔬菜、肉蛋、水产、菌菇、豆制品和主食。每道菜都有成品示意图、用量和做法，喜欢的菜谱可以收藏。

**[打开菜谱网站](https://whitehorse47.github.io/fridge-kitchen/) · [注册和登录完整版](https://whitehorse25.pythonanywhere.com/#account) · [查看项目源码](https://github.com/whiteHorse47/fridge-kitchen)**

在 GitHub Pages 可以直接匹配食材、浏览菜谱和收藏喜欢的菜。需要跨设备保存时，请打开独立托管的完整版。线上已验证注册、登录，以及管理员搜索、停用和恢复账号。自行部署可参照下文的[免费上线说明](#免费上线)。

## 本地运行完整版

解压项目，在包含 `index.html` 的目录打开终端。使用 Python 3.9 或更高版本运行以下命令。本地运行只使用 Python 标准库。

```sh
python server/app.py serve
```

用浏览器访问[本地网页版](http://127.0.0.1:8765/)或[注册和登录页](http://127.0.0.1:8765/#account)。Windows 上也可以把命令中的 `python` 换成 `py`。按 `Ctrl+C` 结束服务，重新运行同一命令会继续使用原有数据库。双击 `index.html` 可以离线使用访客菜谱功能。

## 注册、登录和用户管理

1. 打开「登录 / 注册」，选「注册」，填写昵称、邮箱和 12 至 128 个字符的密码。邮箱作为登录名。注册成功后会进入个人资料页。
2. 用这个账号选择食材、收藏菜谱，再在另一浏览器登录同一账号即可查看。新账号从空清单开始。退出后，原浏览器会恢复自己的访客清单。可以在「我的账号」修改昵称或密码，修改密码后需重新登录。
3. 创建首位管理员时，先注册自己的普通账号，再由运行服务的维护者在同一数据库上执行下面的命令，将示例邮箱替换成自己的注册邮箱。按提示确认，回到网页重新登录。

```sh
python server/app.py admin --email your-name@example.com
```

4. 管理员打开「我的账号 → 用户管理」，可按昵称或邮箱查找用户、授予或撤销管理员角色、停用或重新启用账号。每次变更需在界面确认。系统会保留至少一名启用的管理员，角色变更、停用或改密均会使相关账号的既有会话失效。

已有管理员可直接进入线上完整版，选择「登录」，填写已获授权的邮箱和密码。登录成功后点击「用户管理」即可打开管理列表。[线上账号入口](https://whitehorse25.pythonanywhere.com/#account)

账号、个人食材和收藏保存在 SQLite。Windows 默认数据库为 `%LOCALAPPDATA%\FridgeKitchen\accounts.sqlite3`，其他平台默认使用 `$XDG_DATA_HOME/fridge-kitchen/` 或 `~/.local/share/fridge-kitchen/`。可用 `FRIDGE_DB` 或 `--db` 指定其他路径；启动服务和管理命令须指向同一个数据库。数据库应保存在项目发布目录之外。

服务端使用随机盐和 PBKDF2-HMAC-SHA256 派生密码摘要，每次管理请求均重新核验登录状态与权限。浏览器当前标签页保存会话令牌，服务端保存令牌摘要，会话最长有效期为 7 天。[Python 密码派生接口](https://docs.python.org/3/library/hashlib.html#hashlib.pbkdf2_hmac)

## 试一餐

1. 只选「番茄」和「鸡蛋」，执行菜谱匹配。
2. 查看「番茄炒蛋」，两种主料都已选中，匹配率应为 100%。「番茄鸡蛋面」还缺面条，两种已选主料占三种所需主料的 2/3，约为 67%。
3. 打开菜谱，核对实际用量和调料，再按步骤烹饪。
4. 收藏其中一道菜，在同一浏览器、同一网址刷新，打开收藏区查看记录。

在「菜谱大全」中可以浏览全部 36 道菜。选择「汤羹」，搜索「排骨」，可找到玉米排骨汤和白萝卜排骨汤。也可以选择「全部」，输入「西蓝花 虾」同时查找两种主料。「食材管理」也支持食材别名，如搜索「牛心菜」可选中包菜。

## 制作与推荐原理

网页使用 HTML、CSS 和原生 JavaScript。每道菜的数据包含主料及用量、调料、步骤、预计耗时等信息。推荐计算在浏览器内完成，无需大模型 API 密钥。账号及跨设备保存由独立的 Python 服务处理。

```text
主料匹配率 = 已选中的所需主料种数 ÷ 菜谱所需主料总种数 × 100%
```

默认按匹配率从高到低推荐，跳过零匹配菜谱，同分时保留菜谱库中的先后顺序。油、盐等基础调料单列，不计入匹配率。这个分数表示食材种类的覆盖程度，实际份量需要按详情中的用量核对。访客食材和收藏保存在当前浏览器的 localStorage，登录后的变动按单项写入对应账号。

首页冰箱插画与 36 道菜的成品示意图使用 ImageGen 生成，以 WebP 格式随项目分发。首页采用复古冰箱和彩铅笔触，每道菜配有独立的暖光近景图。

| 文件 | 用途 |
| --- | --- |
| `index.html` | 页面入口、导航和首页横幅 |
| `css/style.css` | 页面样式和手机布局 |
| `js/kitchen.js` | 食材别名、菜谱数据和匹配计算 |
| `js/app.js` | 食材选择、推荐排序、全库检索、菜类筛选、做法查看和收藏 |
| `assets/` | 图标、首页插画和菜品图片 |
| `js/account.js`、`css/account.css` | 注册、登录、个人资料与管理员界面 |
| `js/config.js` | GitHub Pages 使用的公开账号服务地址 |
| `server/app.py` | 本机服务、SQLite 数据、账号权限和管理员命令 |
| `server/wsgi.py`、`Dockerfile` | 独立托管的完整版网页和 API |
| `deploy/pythonanywhere_wsgi.py` | PythonAnywhere 免费托管所用的 WSGI 配置模板 |

## 作品迭代记录

| 日期 | 调整原因与实现 | 验证结果 |
| --- | --- | --- |
| 2026-11-30 | 首版围绕冰箱里的现有食材推荐菜谱，收录 12 种食材和 9 道菜，支持查看缺料、用量和步骤，并可收藏。 | 默认选择番茄、鸡蛋、土豆、青椒，可推荐 7 道菜。番茄炒蛋和青椒土豆丝主料齐全。 |
| 2026-12-03 | 根据“食材和菜谱太少了”的反馈，新增 33 种食材和 27 道菜，加入水产等选择；新增「菜谱大全」，支持按菜类和多个关键词交叉检索。 | 同样四种食材能推荐 13 道菜。只选西兰花和虾仁时，西兰花炒虾仁为 100%，滑蛋虾仁与冬瓜虾仁汤各为 50%。 |
| 2026-12-03 | 加入注册、登录、个人清单和管理员用户管理。 | 不同账号保持独立的食材及收藏，停用后会话失效；两个设备并发收藏不同菜谱时两项均保留。 |
| 2026-12-06 | 将项目发布到公开仓库，启用 GitHub Pages，在 PythonAnywhere 部署独立的账号服务，并为账号配置脚本添加版本标记以刷新浏览器缓存。 | 公网首页及 36 张菜图加载成功。默认 4 种食材可匹配 13 道菜。线上注册、登录、按昵称和邮箱搜索用户、停用与恢复均通过。普通账号访问管理接口返回 403；停用后旧会话与再次登录均返回 401，恢复后登录返回 200。 |

## 免费上线

当前作品的菜谱首页由 GitHub Pages 托管，账号完整版与 API 由 PythonAnywhere 托管。下列步骤用于将同一套源码部署到自己的账号。[公开仓库](https://github.com/whiteHorse47/fridge-kitchen) · [菜谱首页](https://whitehorse47.github.io/fridge-kitchen/) · [账号完整版](https://whitehorse25.pythonanywhere.com/#account)

### 1. 把最新源码上传到 GitHub

登录 GitHub，新建名为 `fridge-kitchen` 的 **Public** 仓库。解压项目 ZIP，将**里面的文件和目录**上传并提交到 `main` 分支。打开仓库首页，应该直接看到 `index.html`、`README.md`、`server/`、`deploy/` 等内容。保留空文件 `.nojekyll` 以跳过 Jekyll 处理。若通过网页上传遗漏了它，可在根目录用 **Add file → Create new file** 补建。保存仓库地址，形如 `https://github.com/你的GitHub用户名/fridge-kitchen`。

### 2. 在 PythonAnywhere 放入项目文件

在 PythonAnywhere 的价格页选择 **Create a Beginner account**。免费账户提供一个网站、一个 Web worker 和 512 MiB 空间，适合课程演示。免费站点有一个月有效期，需要继续使用时，按网站控制台或到期邮件提示延长。[免费账户入口](https://www.pythonanywhere.com/pricing/) · [免费账户额度](https://help.pythonanywhere.com/pages/FreeAccountsFeatures/) · [延期说明](https://blog.pythonanywhere.com/129/)

进入 **Consoles → Bash**，把下面的 `GITHUB_NAME` 换成自己的 GitHub 用户名，执行这两条命令。

```bash
git clone https://github.com/GITHUB_NAME/fridge-kitchen.git ~/fridge-kitchen
ls ~/fridge-kitchen/server/wsgi.py
```

也可通过 ZIP 上传。在 **Files** 页把本项目交付的 `fridge-kitchen.zip` 上传到主目录，在 Bash 执行 `unzip ~/fridge-kitchen.zip -d ~/fridge-kitchen`。两种方式任选一种，确认文件位于 `~/fridge-kitchen/server/wsgi.py` 即可。[上传 ZIP 与克隆仓库](https://help.pythonanywhere.com/pages/UploadingAndDownloadingFiles/)

### 3. 创建完整版网站，验证注册和登录

1. 打开 **Web → Add a new web app**，选择平台分配的域名，再选 **Manual configuration** 和 **Python 3.12**。如果界面提供其他版本，可选 Python 3.9 或以上，并在后面的 Bash 命令中使用同一版本。记下 **Web** 页显示的实际域名，美区通常为 `用户名.pythonanywhere.com`，欧区通常为 `用户名.eu.pythonanywhere.com`。[Web 应用向导](https://help.pythonanywhere.com/pages/WebAppBasics/) · [区域域名](https://help.pythonanywhere.com/pages/UsingANewDomainForExistingWebApp/)
2. 从项目中打开模板，复制**全文**。在 PythonAnywhere **Web → Code → WSGI configuration file** 点击配置文件链接，用模板替换编辑器中预置的示例内容，点击 **Save**。模板自动定位源码，将数据库存到主目录下的 `~/fridge-data/accounts.sqlite3`，并设置适合共享文件系统的 SQLite 日志模式。网页及 API 均由平台的 WSGI 服务运行，直接使用标准库。[项目 WSGI 模板](deploy/pythonanywhere_wsgi.py) · [官方 WSGI 配置位置](https://help.pythonanywhere.com/pages/DeployExistingDjangoProject/#edit-your-wsgi-file)
3. 回到 **Web** 页，开启 **Force HTTPS**，点击 **Reload**。在浏览器打开 `https://实际域名/api/health`，应看到 `{"ok":true}`。若出现错误，先查 **Web → Log files → Error log**，再核对项目目录和 WSGI 配置。[开启 HTTPS 跳转](https://help.pythonanywhere.com/pages/ForcingHTTPS/)
4. 打开 `https://实际域名/#account` 注册，收藏一道菜后退出，再登录确认收藏仍在。要验证持久化，可在 **Web** 页再点一次 **Reload**，登录后查看同一道收藏。更新源码只需重新部署程序，继续使用原来的 `~/fridge-data/`。

**设置首位管理员。** 先用自己的邮箱在新网站注册。回到 PythonAnywhere Bash，替换下列示例邮箱，运行命令并按提示确认。命令指定的数据库与 WSGI 模板一致。

```bash
python3.12 ~/fridge-kitchen/server/app.py admin --email your-name@example.com --db ~/fridge-data/accounts.sqlite3
```

重新登录，打开 **我的账号 → 用户管理**。用第二个普通账号验证按邮箱搜索、停用和恢复账号。

### 4. 让 GitHub Pages 连接完整版，取得提交链接

1. 在 GitHub 仓库中编辑 `js/config.js`，将示例配置里的 HTTPS 域名换成自己在 **Web** 页看到的实际域名，保留末尾的 `/api`，提交到 `main`。这会让 Pages 上的「登录 / 注册」引导用户前往账号服务，同时保留本机和完整版的同源接口。[GitHub Pages 的使用范围](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits#usage-limits)

   ```js
   window.FRIDGE_API_BASE = location.hostname.endsWith(".github.io")
     ? "https://YOUR_USERNAME.pythonanywhere.com/api"
     : "";
   ```

2. 在 GitHub 仓库 **Settings → Pages → Build and deployment** 下，将 **Source** 选为 **Deploy from a branch**，再选 **main**、**/(root)**，点击 **Save**。在 **Actions** 中等待 Pages 任务成功，回到 **Settings → Pages** 点击 **Visit site**。[GitHub 官方发布配置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
3. 用无痕窗口打开 **Visit site** 的网址，选食材并匹配一道菜，再点击「登录 / 注册」验证能进入自己托管的完整版。课程提交时，**作品链接**填已验收的 Pages 首页地址，通常形如 `https://你的GitHub用户名.github.io/fridge-kitchen/`，**源码链接**填公开仓库首页地址。

如果 GitHub Pages 首页显示 404，先检查 Pages 部署任务状态，再确认发布分支和目录，以及 `index.html` 是否位于该目录顶层。[GitHub 官方建站与访问说明](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

## 使用 Docker 部署完整版（可选）

1. 在支持 Docker 和持久卷的服务器或托管平台上，用项目根目录的 `Dockerfile` 构建单实例服务。容器使用 Gunicorn 运行完整版网页和 API，默认端口为 `8765`，也可由平台提供 `PORT`。将可写持久卷挂载到 `/data`，容器用户 UID/GID 为 `10001`。[Gunicorn 发布版本](https://pypi.org/project/gunicorn/27.0.1/)
2. 让托管平台或反向代理提供 HTTPS。在平台设置 `FRIDGE_PUBLIC_ORIGIN` 为完整公开来源，例如 `https://kitchen.example.com`，替换为自己的实际域名。完整版和 API 共用这个来源。打开 `/api/health` 应看到 `{"ok":true}`，再访问 `/#account` 测试注册。
3. 在 `js/config.js` 的 GitHub Pages 分支中填入 Docker 服务的公开地址（例如 `https://kitchen.example.com/api`），提交并重新发布。在 Pages 点击账号入口后，核对跳转域名。
4. 在容器终端执行 `python server/app.py admin --email 你的已注册邮箱` 设置首位管理员。后续服务更新与重启继续挂载同一个数据卷。

已有 Docker 环境时，可先在本机验证容器；以下命令使用命名卷保存数据。

```sh
docker build -t fridge-kitchen .
docker run -d --name fridge-kitchen -p 127.0.0.1:8765:8765 -v fridge-kitchen-data:/data fridge-kitchen
```

停止本机 Python 服务后再占用同一端口。查看后端测试时，在项目根目录运行 `python -B -m unittest discover -s server -p "test_*.py" -v`。

