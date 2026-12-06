/* 冰箱小厨 · 账号与管理员页面。服务地址由 config.js 指定。 */
(() => {
  "use strict";

  const localHost = host => host === "localhost" || host === "127.0.0.1";
  function serviceAddress() {
    const configured = String(globalThis.FRIDGE_API_BASE || "").trim();
    if (!configured) {
      return localHost(location.hostname) && ["http:", "https:"].includes(location.protocol)
        ? location.origin + "/api" : "";
    }
    try {
      const url = new URL(configured, location.href);
      if (!/^https?:\/\//i.test(configured) && !/^\/(?!\/)/.test(configured)) return "";
      if (url.username || url.password || url.search || url.hash) return "";
      if (url.protocol !== "https:" && !(url.protocol === "http:" && localHost(url.hostname))) return "";
      return url.href.replace(/\/+$/, "");
    } catch { return ""; }
  }

  const configuredBase = serviceAddress();
  const onPages = location.hostname.endsWith(".github.io");
  const remoteOrigin = configuredBase ? new URL(configuredBase).origin : "";
  const accountSite = location.protocol === "https:" && remoteOrigin.startsWith("https://") && remoteOrigin !== location.origin
    ? remoteOrigin + "/#account" : "";
  const base = accountSite || onPages || location.protocol === "file:" ? "" : configuredBase;
  const storageKey = "fridge-kitchen.account.session:" + base;
  let token = "";
  if (base) {
    try { token = sessionStorage.getItem(storageKey) || ""; }
    catch { /* 浏览器关闭存储时，当前页面仍可通过内存使用账号。 */ }
  }
  let currentUser = null;
  let restoring = Boolean(token);
  let restoreError = "";
  let surface;
  let currentTab = "login";
  let busy = false;
  let notice = "";
  let warning = false;
  let userList = [];
  let loadedFor = null;
  let listVersion = 0;
  let search = "";
  let confirmation = null;

  function apiError(message, status = 0) {
    return Object.assign(new Error(message), { status });
  }
  function readUser(value) {
    if (!value || !["string", "number"].includes(typeof value.id) || !value.id ||
        typeof value.name !== "string" || typeof value.email !== "string" ||
        !["admin", "user"].includes(value.role) || typeof value.active !== "boolean") {
      throw apiError("账号服务返回的数据格式异常，请检查服务版本。");
    }
    return Object.freeze({
      id: value.id, name: value.name, email: value.email, role: value.role,
      active: value.active, createdAt: value.createdAt
    });
  }
  function rememberToken(value) {
    token = value;
    try {
      if (value) sessionStorage.setItem(storageKey, value);
      else sessionStorage.removeItem(storageKey);
    } catch { /* 当前页面仍保留内存会话。 */ }
  }
  function setUser(next) {
    const previous = currentUser;
    currentUser = next;
    if (previous?.id !== next?.id || previous?.role !== next?.role) {
      listVersion++;
      loadedFor = null;
      userList = [];
      search = "";
      confirmation = null;
      currentTab = next ? "profile" : "login";
    }
    if (JSON.stringify(previous) !== JSON.stringify(next)) {
      window.dispatchEvent(new Event("kitchen-account-change"));
    }
  }
  function endSession(message, isWarning = false) {
    rememberToken("");
    restoreError = "";
    restoring = false;
    notice = message;
    warning = isWarning;
    currentTab = "login";
    setUser(null);
    paint();
  }
  async function request(path, { method = "GET", body, auth = true, expire = true } = {}) {
    if (!base) throw apiError("此页面还没有配置账号服务。");
    const sentToken = auth ? token : "";
    if (auth && !sentToken) throw apiError("请先登录账号。", 401);
    const headers = { Accept: "application/json" };
    if (auth) headers.Authorization = "Bearer " + sentToken;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let response, result;
    try {
      response = await fetch(base + path, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
        cache: "no-store", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
        signal: controller.signal
      });
      const raw = await response.text();
      try { result = JSON.parse(raw); } catch { result = null; }
    } catch {
      throw apiError("连接账号服务失败，请确认服务已启动并检查网络后重试。");
    } finally { clearTimeout(timer); }
    if (auth && sentToken !== token) throw apiError("账号已切换，请重新操作。", 409);
    if (!response.ok) {
      const message = typeof result?.error === "string" ? result.error :
        response.status === 404 ? "此地址没有提供账号接口，请检查后端服务地址。" : "请求失败，请稍后重试。";
      if (auth && expire && response.status === 401) endSession("会话已结束，请重新登录。", true);
      throw apiError(message, response.status);
    }
    if (!result || typeof result !== "object") throw apiError("这个地址未返回账号数据，请检查后端服务地址。");
    return result;
  }

  async function restoreSession() {
    if (!token) return;
    restoring = true;
    restoreError = "";
    paint();
    try {
      const data = await request("/me");
      setUser(readUser(data.user));
    } catch (error) {
      if (token) restoreError = error.message;
    } finally {
      restoring = false;
      paint();
    }
  }
  const escape = value => String(value ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const visible = () => Boolean(surface?.isConnected);
  const tabButton = (id, title) => `<button type="button" data-acc-tab="${id}" aria-pressed="${id === currentTab}">${title}</button>`;
  function field(id, label, type, attributes) {
    return `<div class="acc-field"><label for="acc-${id}">${label}</label><input id="acc-${id}" name="${id}" type="${type}" ${attributes} required></div>`;
  }
  const save = (text, css = "primary") => `<button type="submit" class="${css}">${text}</button>`;
  function banner() {
    return `<p id="acc-feedback" class="acc-feedback${warning ? " is-warning" : ""}" role="status" aria-live="polite">${escape(notice)}</p>`;
  }
  function feedback(text, isWarning = false) {
    notice = text;
    warning = isWarning;
    const node = visible() && surface.querySelector("#acc-feedback");
    if (node) {
      node.textContent = text;
      node.classList.toggle("is-warning", isWarning);
    }
  }
  function authPanel() {
    const signup = currentTab === "register";
    return `<div class="acc-card acc-access"><div class="acc-switch" aria-label="选择登录或注册">${tabButton("login", "登录")}${tabButton("register", "注册")}</div>
      <h2>${signup ? "创建厨房账号" : "登录厨房账号"}</h2>
      <form method="post" data-acc-form="${signup ? "register" : "login"}">
        ${signup ? field("name", "昵称", "text", 'maxlength="40" autocomplete="nickname"') : ""}
        ${field("email", "邮箱", "email", 'maxlength="254" autocomplete="username" autocapitalize="none" spellcheck="false"')}
        ${field("password", "密码", "password", signup ? 'minlength="12" maxlength="128" autocomplete="new-password" aria-describedby="acc-pwd-hint"' : 'autocomplete="current-password"')}
        ${signup ? '<p id="acc-pwd-hint" class="acc-hint">密码长度为 12 至 128 个字符。</p>' : ""}
        ${save(signup ? "创建账号" : "登录账号")}
      </form></div>`;
  }
  function profile() {
    const u = currentUser;
    return `<div class="acc-profile-grid"><section class="acc-card"><h2>个人资料</h2>
      <div class="acc-identity"><span class="acc-avatar" aria-hidden="true">${escape([...u.name][0] || "厨")}</span>
      <div><strong>${escape(u.name)}</strong><p>${escape(u.email)}</p></div></div>
      <form method="post" data-acc-form="name">${field("name", "昵称", "text", `maxlength="40" autocomplete="nickname" value="${escape(u.name)}"`)}
        ${save("保存昵称", "secondary")}</form>
      <div class="acc-signout"><button type="button" class="acc-link" data-acc-action="logout">退出登录</button></div>
      </section><section class="acc-card"><h2>修改密码</h2>
        <form method="post" data-acc-form="password">${field("currentPassword", "当前密码", "password", 'autocomplete="current-password"')}
        ${field("newPassword", "新密码", "password", 'minlength="12" maxlength="128" autocomplete="new-password" aria-describedby="acc-new-hint"')}
        <p id="acc-new-hint" class="acc-hint">新密码需 12 至 128 个字符。修改后需要重新登录。</p>${save("更新密码", "secondary")}</form>
      </section></div>`;
  }
  function localHelp() {
    if (accountSite) {
      return `<div class="acc-card acc-access"><h2>前往账号服务</h2><p>在完整网页版中注册或登录，管理账号、食材和收藏。</p>
        <a class="primary" href="${escape(accountSite)}">打开完整账号应用</a><p class="acc-hint">账号服务域名为 ${escape(remoteOrigin)}。</p></div>`;
    }
    return `<div class="acc-card acc-access"><h2>连接账号服务</h2><p>可在项目目录中启动后端，然后打开本地网页版使用账号功能。</p>
      <code>python server/app.py serve</code><a class="primary" href="http://127.0.0.1:8765/#account">打开本地网页版</a>
      <p class="acc-hint">${location.protocol === "file:" ? "直接打开网页文件时，账号功能请从本地服务进入。" : "发布到 GitHub Pages 时，在 js/config.js 填写独立后端的 HTTPS 接口地址，即可从这里进入完整账号应用。"}</p></div>`;
  }
  function adminPanel() {
    return `<section class="acc-card acc-admin"><div class="acc-admin-head"><h2>用户管理</h2>
      <button type="button" class="secondary" data-acc-action="refresh">刷新列表</button></div>
      <div class="acc-field"><label for="acc-search">搜索用户</label><input id="acc-search" type="search" placeholder="输入昵称或邮箱" value="${escape(search)}" autocomplete="off"></div>
      <div id="acc-users"></div></section>`;
  }
  function actionText(u, key) {
    return key === "active" ? (u.active ? "停用" : "启用") : (u.role === "admin" ? "改为普通用户" : "设为管理员");
  }
  function adminRows() {
    const target = visible() && surface.querySelector("#acc-users");
    if (!target || !currentUser || currentTab !== "admin") return;
    if (loadedFor !== currentUser.id) {
      target.innerHTML = '<p class="acc-hint">正在读取用户列表…</p>';
      return;
    }
    const query = search.trim().toLowerCase();
    const users = userList.filter(u => (u.name + " " + u.email).toLowerCase().includes(query));
    if (!users.length) {
      target.innerHTML = '<p class="acc-hint" role="status">没有符合条件的用户。</p>';
      return;
    }
    target.innerHTML = `<p class="acc-hint" role="status">共 ${users.length} 位用户</p><table><caption class="acc-sr">用户账号及管理操作</caption><thead>
      <tr><th scope="col">用户</th><th scope="col">角色</th><th scope="col">状态</th><th scope="col">操作</th></tr></thead><tbody>${users.map(u => {
      const id = escape(u.id);
      const own = u.id === currentUser.id;
      const operation = key => `<button type="button" class="acc-table-action" data-acc-edit="${key}" data-acc-id="${id}" aria-label="${actionText(u, key)} ${escape(u.email)}">${actionText(u, key)}</button>`;
      const selected = confirmation && String(confirmation.id) === String(u.id);
      return `<tr><th scope="row"><strong>${escape(u.name)}${own ? "（本人）" : ""}</strong><small>${escape(u.email)}</small></th>
        <td data-caption="角色">${u.role === "admin" ? "管理员" : "普通用户"}</td>
        <td data-caption="状态"><span class="acc-state${u.active ? "" : " is-off"}">${u.active ? "已启用" : "已停用"}</span></td>
        <td class="acc-row-actions">${operation("role")}${operation("active")}</td></tr>
        ${selected ? `<tr class="acc-confirm-row"><td colspan="4"><div class="acc-confirm" role="group" aria-label="确认用户变更"><div><strong>确认${actionText(u, confirmation.key)}「${escape(u.name)}」？</strong>
        <p>${escape(u.email)} · ${confirmation.key === "active" ? (u.active ? "停用后，该账号将无法登录。" : "启用后，该账号可以重新登录。") : (u.role === "admin" ? "该账号将失去用户管理权限。" : "该账号将获得用户管理权限。")}</p></div>
        <button type="button" class="secondary" data-acc-action="cancel">取消</button><button type="button" class="primary" data-acc-action="confirm">确认变更</button></div></td></tr>` : ""}`;
    }).join("")}</tbody></table>`;
  }
  function paint() {
    if (!visible()) return;
    let body;
    if (!base) body = localHelp();
    else if (restoring) body = '<div class="acc-card acc-access" role="status">正在验证会话…</div>';
    else if (!currentUser && restoreError) body = `<div class="acc-card acc-access"><h2>暂时无法验证会话</h2><p>${escape(restoreError)}</p><div class="acc-actions">
      <button type="button" class="primary" data-acc-action="retry">重新连接</button><button type="button" class="secondary" data-acc-action="forget">退出本机账号</button></div></div>`;
    else if (!currentUser) body = authPanel();
    else body = (currentUser.role === "admin" ? `<div class="acc-switch acc-user-tabs" aria-label="账号功能">${tabButton("profile", "个人资料")}${tabButton("admin", "用户管理")}</div>` : "") +
      (currentTab === "admin" && currentUser.role === "admin" ? adminPanel() : profile());
    surface.innerHTML = `<h1 class="page-title">我的账号</h1><p class="page-intro">${currentUser ? "管理你的厨房账号和登录信息。" : "登录后，在不同设备上使用自己的食材清单和收藏。"}</p>${banner()}${body}`;
    if (currentTab === "admin" && currentUser?.role === "admin") adminRows();
  }
  async function loadUsers() {
    const version = ++listVersion;
    const owner = currentUser?.id;
    const data = await request("/admin/users");
    if (version !== listVersion || currentUser?.id !== owner || currentUser?.role !== "admin") return;
    if (!Array.isArray(data.users)) throw apiError("账号服务返回的用户列表格式异常。");
    userList = data.users.map(readUser);
    loadedFor = owner;
    adminRows();
  }
  async function perform(action, source) {
    if (busy) return;
    busy = true;
    feedback("");
    const controls = visible() ? [...surface.querySelectorAll("button:not(:disabled)")] : [];
    controls.forEach(button => { button.disabled = true; });
    source?.setAttribute("aria-busy", "true");
    try { await action(); }
    catch (error) {
      if (error.status === 403 && currentUser) {
        try {
          const fresh = await request("/me");
          setUser(readUser(fresh.user));
        } catch { /* 身份请求遇到 401 时会自动清理本地会话。 */ }
      }
      feedback(error.message || "操作失败，请重试。", true);
      if (currentTab === "admin" && loadedFor === null) {
        const target = visible() && surface.querySelector("#acc-users");
        if (target) target.textContent = "用户列表未能加载，可点击「刷新列表」重试。";
      }
    } finally {
      busy = false;
      controls.forEach(button => { button.disabled = false; });
      source?.removeAttribute("aria-busy");
    }
  }
  async function submit(kind, values) {
    if (typeof values.name === "string") {
      values.name = values.name.trim();
      if (!values.name || [...values.name].length > 40) throw apiError("昵称需为 1 至 40 个字符。");
    }
    if (kind === "login" || kind === "register") {
      values.email = values.email.trim();
      const data = await request("/" + kind, { method: "POST", body: values, auth: false });
      const next = readUser(data.user);
      if (typeof data.token !== "string" || !data.token.trim()) throw apiError("账号服务未返回有效会话。");
      rememberToken(data.token);
      restoreError = "";
      notice = kind === "login" ? "已登录。" : "账号已创建。";
      warning = false;
      setUser(next);
      paint();
    } else if (kind === "name") {
      const data = await request("/me", { method: "PATCH", body: values });
      setUser(readUser(data.user));
      feedback("昵称已保存。");
      paint();
    } else if (kind === "password") {
      await request("/password", { method: "POST", body: values });
      endSession("密码已更新，请使用新密码登录。");
    }
  }

  async function manageAction(name) {
    if (name === "retry") return restoreSession();
    if (name === "forget") return endSession("已清除本设备的会话。");
    if (name === "logout") {
      try { await request("/logout", { method: "POST", expire: false }); }
      catch (error) {
        if (error.status !== 401) {
          endSession("已退出本机账号。服务器未确认退出，原会话将在到期后失效。", true);
          return;
        }
      }
      endSession("已退出登录。");
      return;
    }
    if (currentUser?.role !== "admin") return;
    if (name === "refresh") {
      confirmation = null;
      await loadUsers();
      feedback("用户列表已更新。");
    } else if (name === "cancel") {
      const old = confirmation;
      confirmation = null;
      adminRows();
      if (old && visible()) [...surface.querySelectorAll("[data-acc-edit]")].find(button =>
        button.dataset.accId === String(old.id) && button.dataset.accEdit === old.key)?.focus();
    } else if (name === "confirm" && confirmation) {
      const { id, key, value } = confirmation;
      const data = await request("/admin/users/" + encodeURIComponent(id), { method: "PATCH", body: { [key]: value } });
      const changed = readUser(data.user);
      confirmation = null;
      userList = userList.map(u => u.id === changed.id ? changed : u);
      if (currentUser?.id === changed.id) {
        if (!changed.active) { endSession("当前账号已停用。", true); return; }
        if (changed.role !== currentUser.role) { endSession("当前账号角色已更新，请重新登录。"); return; }
        setUser(changed);
      }
      if (currentUser?.role !== "admin") paint();
      else adminRows();
      feedback("已更新「" + changed.name + "」的" + (key === "role" ? "角色" : "状态") + "。");
    }
  }
  function onClick(event) {
    const button = event.target.closest("button");
    if (!button || !surface.contains(button) || busy) return;
    const tab = button.dataset.accTab;
    if (tab) {
      if (tab === currentTab || (tab === "admin" && currentUser?.role !== "admin")) return;
      currentTab = tab;
      confirmation = null;
      feedback("");
      paint();
      surface.querySelector('[data-acc-tab][aria-pressed="true"]')?.focus();
      if (tab === "admin") perform(loadUsers, surface);
    } else if (button.dataset.accEdit && currentUser?.role === "admin") {
      const u = userList.find(item => String(item.id) === button.dataset.accId);
      const key = button.dataset.accEdit;
      if (!u || !["role", "active"].includes(key)) return;
      confirmation = { id: u.id, key, value: key === "role" ? (u.role === "admin" ? "user" : "admin") : !u.active };
      feedback("");
      adminRows();
      surface.querySelector('[data-acc-action="cancel"]')?.focus();
    } else if (button.dataset.accAction) {
      perform(() => manageAction(button.dataset.accAction), button);
    }
  }
  function render(container) {
    if (surface?.parentNode === container) return;
    surface = document.createElement("section");
    surface.className = "inner-page acc-page";
    surface.setAttribute("aria-label", "账号中心");
    container.replaceChildren(surface);
    surface.addEventListener("click", onClick);
    surface.addEventListener("submit", event => {
      const form = event.target;
      if (!form.dataset.accForm) return;
      event.preventDefault();
      const values = Object.fromEntries(new FormData(form));
      perform(() => submit(form.dataset.accForm, values), form);
    });
    surface.addEventListener("input", event => {
      if (event.target.id !== "acc-search") return;
      search = event.target.value;
      confirmation = null;
      adminRows();
    });
    paint();
    if (currentTab === "admin" && currentUser?.role === "admin" && !busy) perform(loadUsers, surface);
  }
  function stateData(data) {
    if (!Array.isArray(data.pantry) || !Array.isArray(data.favorites) ||
        ![...data.pantry, ...data.favorites].every(item => typeof item === "string")) {
      throw apiError("账号食材与收藏的数据格式异常。");
    }
    return { pantry: data.pantry, favorites: data.favorites };
  }
  globalThis.Account = Object.freeze({
    get user() { return currentUser; },
    ready: restoreSession(),
    render,
    async loadState() { return stateData(await request("/state")); },
    async saveState(partial) { return request("/state", { method: "PUT", body: partial }); },
    async changeState(key, value, present) {
      return stateData(await request("/state", { method: "PATCH", body: { key, value, present } }));
    }
  });
})();
