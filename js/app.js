/* 冰箱小厨 · 页面交互 */
(() => {
  "use strict";

  const { recipes, ingredients, defaultIngredients, matchRecipes, matchRecipe, searchIngredients } = globalThis.Kitchen;
  const icons = {
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.7 8.3-2.2 5.2-5.2 2.2 2.2-5.2z"/>',
    fridge: '<rect x="6.5" y="2.5" width="11" height="18.5" rx="2.5"/><path d="M7 10h10M9.4 6.2v1.5m0 5.3v3M8.6 21v.9m7-1v1"/>',
    heart: '<path d="M20.4 5.5a5 5 0 0 0-7.2 0L12 6.8l-1.2-1.3a5 5 0 0 0-7.2 7l8.4 8.1 8.4-8.1a5 5 0 0 0 0-7z"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 0 1 5.1.5c0 2-2.6 2.1-2.6 4.2m0 2.8h.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    check: '<path d="m4.8 12 4.5 4.5 9.8-10"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.6 2.6 5.5-6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.7v5.8l3.7 2.2"/>',
    level: '<path d="M5.5 18v-4m6.5 4v-8m6.5 8V5"/>',
    sparkles: '<path d="m10 3 1.8 5.2L17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-1.8zM18.5 14l1 2.7 2.5.8-2.5 1-1 2.5-.9-2.5-2.6-1 2.6-.8z"/>',
    sort: '<path d="M4 6h16M4 12h11M4 18h6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    up: '<path d="m6 14 6-6 6 6"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.7"/><path d="m16 16 4.5 4.5"/>',
    basket: '<path d="m6 9 5-6m7 6-5-6M3 9h18l-2.5 10H5.5zM9 12.5V16m6-3.5V16"/>',
    timer: '<path d="M9 2h6m-3 0v3m5 2 2-2"/><circle cx="12" cy="14" r="7.5"/><path d="M12 9v5l2.5 1.4"/>',
    utensils: '<path d="M5 3v5c0 1.5 1 2.5 2.5 2.5S10 9.5 10 8V3M7.5 3v18M19 3c-3.2 1.8-4.4 5-4.4 9.8H19m0-9.8v18"/>',
    book: '<path d="M3 5.5c4.1-1.3 6.4-1.1 9 .7 2.6-1.8 4.9-2 9-.7v13c-4.1-1.3-6.4-1.1-9 .7-2.6-1.8-4.9-2-9-.7zM12 6.2v13"/>'
  };
  function icon(name) {
    return `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ""}</svg>`;
  }
  const root = document.querySelector("#app");
  const hero = document.querySelector("#hero");
  const dialog = document.querySelector("#dialog");
  const dialogBody = document.querySelector("#dialog-body");
  const toast = document.querySelector("#toast");
  const byName = new Map(ingredients.map(item => [item.name, item]));
  const byId = new Map(recipes.map(recipe => [recipe.id, recipe]));
  const storePrefix = "fridge-kitchen.v1.";
  function loadSet(key, fallback, lookup) {
    try {
      const data = JSON.parse(localStorage.getItem(storePrefix + key));
      if (Array.isArray(data)) return new Set(data.filter(value => lookup.has(value)));
    } catch { /* A private or unavailable store can still use this session. */ }
    return new Set(fallback);
  }
  let memoryOnly = false;
  const guest = { pantry: loadSet("pantry", defaultIngredients, byName), favorites: loadSet("favorites", [], byId) };
  let selected = guest.pantry;
  let favorites = guest.favorites;
  let owner = null;
  let generation = 0;
  let writeQueue = Promise.resolve();
  let loadingState = false;
  let stateReady = false;
  const stateNote = document.querySelector("#state-note");
  let applied = new Set(selected);
  let filter = "all";
  let sort = "match";
  let page;
  let detailId;
  let libraryCategory = "全部";
  let libraryQuery = "";
  let catalogKind = "全部";
  let catalogQuery = "";
  let opener;
  let toastTimer;
  document.querySelectorAll("[data-icon]").forEach(span => { span.innerHTML = icon(span.dataset.icon); });

  function stateMessage(text, retry = false) {
    stateNote.replaceChildren(text);
    if (retry) {
      const button = document.createElement("button");
      button.textContent = "重新读取";
      button.dataset.act = "reload-state";
      stateNote.append(button);
    }
    stateNote.hidden = !text;
  }
  function applyState(data) {
    selected = new Set(data.pantry.filter(name => byName.has(name)));
    favorites = new Set(data.favorites.filter(id => byId.has(id)));
  }
  async function readState() {
    if (!owner || loadingState) return;
    const version = generation;
    loadingState = true;
    stateReady = false;
    stateMessage("正在读取这个账号的食材和收藏…");
    try {
      const data = await Account.loadState();
      if (version !== generation) return;
      applyState(data);
      applied = new Set(selected);
      stateReady = true;
      stateMessage("");
      if (page !== "account") render();
    } catch (error) {
      if (version === generation) stateMessage("未能读取账号资料。" + error.message, true);
    } finally {
      if (version === generation) loadingState = false;
    }
  }
  function syncAccount() {
    const next = Account.user;
    document.querySelector("#account-label").textContent = next ? next.name : "登录 / 注册";
    const id = next?.id ?? null;
    if (owner === id) return;
    owner = id;
    generation++;
    writeQueue = Promise.resolve();
    loadingState = false;
    stateReady = false;
    if (dialog.open) dialog.close();
    selected = owner ? new Set() : guest.pantry;
    favorites = owner ? new Set() : guest.favorites;
    applied = new Set(selected);
    filter = "all";
    stateMessage("");
    if (page) render();
    if (owner) readState();
  }
  async function toggleStored(key, value) {
    if (!owner) {
      const set = guest[key];
      if (set.has(value)) set.delete(value);
      else set.add(value);
      try { localStorage.setItem(storePrefix + key, JSON.stringify([...set])); }
      catch { memoryOnly = true; }
      return true;
    }
    if (!stateReady) {
      message(loadingState ? "正在读取账号资料，请稍候" : "请先重新读取账号资料");
      return false;
    }
    const version = generation;
    const operation = writeQueue.then(async () => {
      if (version !== generation) return false;
      const values = key === "pantry" ? selected : favorites;
      try {
        const data = await Account.changeState(key, value, !values.has(value));
        if (version !== generation) return false;
        applyState(data);
        stateMessage("");
        return true;
      } catch (error) {
        if (version === generation) stateMessage("更改未能确认，请重试。" + error.message);
        return false;
      }
    });
    writeQueue = operation;
    return operation;
  }
  function message(text) {
    clearTimeout(toastTimer);
    toast.textContent = memoryOnly && !owner ? text + "（本次浏览有效）" : text;
    toastTimer = setTimeout(() => { toast.textContent = ""; }, 2600);
  }
  function different(a, b) {
    return a.size !== b.size || [...a].some(name => !b.has(name));
  }
  function chip(name, type) {
    const item = byName.get(name);
    const isSelected = type === "selected";
    return `<button class="chip ${type}" data-act="toggle" data-name="${name}" aria-label="${isSelected ? "移除" : "添加"}${name}"><span class="emoji" aria-hidden="true">${item.emoji}</span>${name}${isSelected ? icon("close") : ""}</button>`;
  }
  function sidebar() {
    const quickNames = [...new Set(["豆腐", "西兰花", "虾仁", "牛肉", "米饭", "香菇", ...byName.keys()])].filter(name => byName.has(name));
    const quick = quickNames.filter(name => !selected.has(name)).slice(0, 6);
    return `<aside class="panel pantry-box" aria-labelledby="fridge-title">
      <div class="panel-head"><div class="panel-title"><span class="section-icon">${icon("fridge")}</span><h2 id="fridge-title">我的冰箱</h2></div></div>
      <div class="subhead"><span>已选食材</span><span class="count">${selected.size} 种</span></div>
      <div class="chips">${[...selected].map(name => chip(name, "selected")).join("")}<button class="chip add" data-act="picker">${icon("plus")}添加食材</button></div>
      ${quick.length ? `<hr><div class="quick-group"><div class="quick-label">常用食材<button class="text-button" data-act="picker">查看全部</button></div><div class="chips">${quick.map(name => chip(name, "quick")).join("")}</div></div>` : ""}
      <button class="primary" data-act="match">${icon("sparkles")}匹配菜谱</button>
      ${different(selected, applied) ? '<p class="pending-note" role="status">食材已更改，点击匹配更新推荐。</p>' : ""}
    </aside>`;
  }
  function card(match) {
    const { recipe, missing, percent } = match;
    const saved = favorites.has(recipe.id);
    const partial = missing.length > 0;
    return `<article class="recipe-card"><div class="photo"><img src="./${recipe.image}" alt="${recipe.name}成品" loading="lazy"></div>
      <span class="match-badge ${partial ? "partial" : ""}">${icon(partial ? "basket" : "checkCircle")}${partial ? `缺 ${missing.length} 种食材` : "食材齐全"}</span>
      <button class="save" data-act="save" data-id="${recipe.id}" aria-label="${saved ? "取消收藏" : "收藏"}${recipe.name}" aria-pressed="${saved}">${icon("heart")}</button>
      <div class="card-body"><h3><button class="card-title" data-act="detail" data-id="${recipe.id}">${recipe.name}</button></h3>
      <div class="card-meta"><span>${icon("clock")}${recipe.minutes} 分钟</span><i class="meta-dot"></i><span>${icon("level")}${recipe.difficulty}</span>${page === "catalog" ? `<span class="kind-label">${recipe.kind}</span>` : ""}</div>
      <div class="coverage ${partial ? "partial" : ""}"><span>匹配度</span><span class="bar" aria-hidden="true"><i style="width:${percent}%"></i></span><strong>${percent}%</strong></div></div></article>`;
  }
  const filterOptions = [["all", "全部推荐"], ["ready", "食材齐全"], ["quick", "15 分钟内"]];
  function visibleMatches() {
    const result = matchRecipes(applied).filter(({ recipe, missing }) =>
      filter === "ready" ? missing.length === 0 : filter === "quick" ? recipe.minutes <= 15 : true
    );
    if (sort === "time") result.sort((a, b) => a.recipe.minutes - b.recipe.minutes);
    return result;
  }
  function empty(title, description, symbol, action, label) {
    return `<div class="empty">${icon(symbol)}<h3>${title}</h3><p>${description}</p><button class="secondary" data-act="${action}">${label}</button></div>`;
  }
  function results() {
    const matches = visibleMatches();
    let cards;
    if (matches.length) cards = `<div class="recipe-grid">${matches.map(card).join("")}</div>`;
    else if (!applied.size) cards = empty("冰箱里有哪些食材？", "选几样食材，再看看能做哪些菜。", "fridge", "picker", "选择食材");
    else cards = empty("暂时没有符合条件的菜谱", "可以调整筛选，或为冰箱添加其他食材。", "basket", "all", "查看全部推荐");
    return `<section class="results" aria-labelledby="results-title"><div class="section-head"><div class="heading-group"><h2 id="results-title">为你推荐</h2><span class="count">${matches.length} 道</span></div>
      <label class="sort-wrap">${icon("sort")}<select id="sort" aria-label="推荐排序"><option value="match"${sort === "match" ? " selected" : ""}>匹配度优先</option><option value="time"${sort === "time" ? " selected" : ""}>用时最短</option></select>${icon("down")}</label></div>
      <div class="filters" aria-label="筛选菜谱">${filterOptions.map(([key, name]) => `<button class="filter" data-act="filter" data-key="${key}" aria-pressed="${filter === key}">${name}</button>`).join("")}</div>${cards}</section>`;
  }
  function libraryToolbar() {
    return `<label class="search">${icon("search")}<input type="search" id="ingredient-search" placeholder="搜索食材，如西红柿" aria-label="搜索食材或别名" autocomplete="off"></label>
      <div id="library-filters" class="filters" aria-label="食材分类"></div><div id="library-items" class="inventory-grid"></div>`;
  }
  function refreshLibrary() {
    const categories = ["全部", ...new Set(ingredients.map(item => item.category))];
    document.querySelector("#library-filters").innerHTML = categories.map(name =>
      `<button class="filter" data-act="category" data-name="${name}" aria-pressed="${libraryCategory === name}">${name}</button>`
    ).join("");
    const items = searchIngredients(libraryQuery).filter(item => libraryCategory === "全部" || item.category === libraryCategory);
    document.querySelector("#library-items").innerHTML = items.length ? items.map(({ name, emoji }) =>
      `<button class="ingredient" data-act="ingredient" data-name="${name}" aria-pressed="${selected.has(name)}"><span><span class="emoji" aria-hidden="true">${emoji}</span>${name}</span>${icon(selected.has(name) ? "check" : "plus")}</button>`
    ).join("") : '<p class="muted">没有找到符合条件的食材。</p>';
    document.querySelector("#library-count").textContent = `已选 ${selected.size} 种，共 ${ingredients.length} 种`;
  }
  function resetLibrary() { libraryCategory = "全部"; libraryQuery = ""; }
  function pantry() {
    return `<section class="inner-page" aria-labelledby="pantry-title"><div class="heading-group"><h1 class="page-title" id="pantry-title">食材管理</h1><span class="count">${ingredients.length} 种</span></div><p class="page-intro">点选冰箱里已有的食材，再点一次即可移除。</p>
      <div class="panel collection">${libraryToolbar()}<div class="manager-foot"><span id="library-count" class="muted"></span><button class="primary" data-act="match">${icon("sparkles")}匹配菜谱</button></div></div></section>`;
  }
  function favoritePage() {
    const cards = [...favorites].reverse().map(id => card(matchRecipe(byId.get(id), selected))).join("");
    return `<section class="inner-page"><div class="heading-group"><h1 class="page-title">我的收藏</h1><span class="count">${favorites.size} 道</span></div><p class="page-intro">喜欢的菜谱都在这里，匹配度随冰箱食材更新。</p>
      ${cards ? `<div class="recipe-grid">${cards}</div>` : empty("还没有收藏的菜谱", "在菜谱上点一下爱心，下次就能在这里找到它。", "heart", "home", "去看推荐")}</section>`;
  }
  function catalogPage() {
    const kinds = ["全部", ...new Set(recipes.map(recipe => recipe.kind))];
    return `<section class="inner-page catalog-page" aria-labelledby="catalog-title">
      <div class="heading-group"><h1 id="catalog-title" class="page-title">菜谱大全</h1><span class="count">${recipes.length} 道</span></div>
      <p class="page-intro">按菜名或主料找菜，也可以从想吃的菜类开始选。</p>
      <div class="catalog-toolbar"><label class="search">${icon("search")}<input type="search" id="catalog-search" placeholder="搜菜名或主料，如虾仁、排骨汤" aria-label="搜索菜名或主料" autocomplete="off"></label>
      <div class="filters" aria-label="菜谱类别">${kinds.map(kind => `<button class="filter" data-act="kind" data-name="${kind}" aria-pressed="${catalogKind === kind}">${kind}</button>`).join("")}</div></div>
      <p class="catalog-summary" id="catalog-count" aria-live="polite"></p><div id="catalog-items"></div></section>`;
  }
  function refreshCatalog() {
    const terms = catalogQuery.normalize("NFKC").trim().toLowerCase().split(/[、,，\s]+/u).filter(Boolean);
    const queries = terms.map(term => ({ term, names: new Set(searchIngredients(term).map(item => item.name)) }));
    const matches = recipes.filter(recipe =>
      (catalogKind === "全部" || recipe.kind === catalogKind) &&
      queries.every(({ term, names }) => recipe.name.includes(term) || recipe.ingredients.some(item => names.has(item.name)))
    );
    root.querySelectorAll('[data-act="kind"]').forEach(button => button.setAttribute("aria-pressed", String(button.dataset.name === catalogKind)));
    root.querySelector("#catalog-count").textContent = catalogKind === "全部" && !terms.length
      ? `全部 ${matches.length} 道菜谱` : `找到 ${matches.length} 道菜谱`;
    root.querySelector("#catalog-items").innerHTML = matches.length
      ? `<div class="recipe-grid">${matches.map(recipe => card(matchRecipe(recipe, selected))).join("")}</div>`
      : empty("没有找到这道菜", "试试其他食材，或清除当前筛选。", "search", "reset-catalog", "清除筛选");
  }
  function render() {
    hero.hidden = page !== "recommend";
    document.querySelectorAll("[data-page]").forEach(link => {
      if (link.dataset.page === page) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    if (page === "account") {
      Account.render(root);
    } else if (page === "pantry") {
      root.innerHTML = pantry();
      refreshLibrary();
    } else if (page === "catalog") {
      root.innerHTML = catalogPage();
      root.querySelector("#catalog-search").value = catalogQuery;
      refreshCatalog();
    } else if (page === "favorites") root.innerHTML = favoritePage();
    else root.innerHTML = `<div class="dashboard">${sidebar()}${results()}</div>`;
  }
  function renderSidebar() {
    root.querySelector(".pantry-box").outerHTML = sidebar();
  }
  function renderResults() {
    root.querySelector(".results").outerHTML = results();
  }
  function route() {
    const hash = location.hash.slice(1);
    const next = ["favorites", "pantry", "catalog", "account"].includes(hash) ? hash : "recommend";
    if (next === page) return;
    if (dialog.open) dialog.close();
    page = next;
    resetLibrary();
    render();
    window.scrollTo(0, 0);
  }
  function focusAction(area, action, key, value) {
    const target = [...area.querySelectorAll(`[data-act="${action}"]`)].find(button => !key || button.dataset[key] === value);
    target?.focus({ preventScroll: true });
  }
  function matchNow() {
    applied = new Set(selected);
    filter = "all";
    if (page !== "recommend") location.hash = "recommend";
    else { render(); focusAction(root, "match"); }
    const count = matchRecipes(applied).length;
    message(count ? `已匹配 ${count} 道家常菜` : "请先选择冰箱里的食材");
  }
  function showModal(html) {
    opener = document.activeElement;
    dialogBody.innerHTML = html;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    document.body.classList.add("modal-open");
  }
  function closeButton(extra = "") {
    return `<button class="icon-btn ${extra}" data-act="close" aria-label="关闭">${icon("close")}</button>`;
  }
  function picker() {
    resetLibrary();
    showModal(`<div class="dialog-head"><h2 id="dialog-title">添加食材</h2>${closeButton()}</div>
      <div class="dialog-section">${libraryToolbar()}<div class="dialog-actions"><span class="muted" id="library-count"></span><button class="primary" data-act="done">完成选择</button></div></div>`);
    refreshLibrary();
  }
  function guide() {
    showModal(`<div class="dialog-head"><h2 id="dialog-title">使用指南</h2>${closeButton()}</div><div class="dialog-section">
      <ol class="guide-list"><li><b>选食材。</b>在「我的冰箱」点选已有食材，或用「添加食材」搜索食材名称。首次打开时可以用四种示例食材试做。</li>
      <li><b>匹配菜谱。</b>点击「匹配菜谱」。匹配度是已有主料占所需主料的比例，100% 表示主料种类齐全。油、盐等调料请在详情里另行核对。</li>
      <li><b>找菜和看做法。</b>进入「菜谱大全」浏览全部 ${recipes.length} 道菜，按菜名、食材或菜类查找。打开卡片查看用量与步骤，点击爱心保存到「我的收藏」。</li></ol>
      <p class="muted guide-note">访客的食材与收藏保存在当前浏览器。登录后使用独立的个人清单，换设备登录同一账号也能继续使用。</p></div>`);
  }
  function detail(id) {
    const recipe = byId.get(id);
    if (!recipe) return;
    detailId = id;
    const { missing, percent } = matchRecipe(recipe, page === "recommend" ? applied : selected);
    const amounts = (items, markMissing) => items.map(({ name, amount }) =>
      `<div><dt>${name}${markMissing && missing.includes(name) ? "<small>待补充</small>" : ""}</dt><dd>${amount}</dd></div>`
    ).join("");
    showModal(`<img class="detail-photo" src="./${recipe.image}" alt="${recipe.name}成品">${closeButton("detail-close")}<div class="detail-content">
      <h2 id="dialog-title">${recipe.name}</h2><div class="detail-meta"><span>${icon("clock")}${recipe.minutes} 分钟</span><span>${icon("level")}${recipe.difficulty}</span><span>${icon("utensils")}${recipe.servings} 人份</span></div>
      <p>${recipe.description}</p><div class="detail-match ${missing.length ? "partial" : ""}">${icon(missing.length ? "basket" : "checkCircle")}匹配度 ${percent}% · ${missing.length ? "还缺" + missing.join("、") : "主料齐全"}</div>
      <h3>所需主料</h3><dl class="amounts">${amounts(recipe.ingredients, true)}</dl>
      <h3>基础调料</h3><dl class="amounts">${amounts(recipe.seasonings, false)}</dl>
      <h3>烹饪步骤</h3><ol class="steps">${recipe.steps.map(step => `<li>${step}</li>`).join("")}</ol>
      <button class="secondary detail-save" data-act="save" data-id="${id}" aria-pressed="${favorites.has(id)}">${icon("heart")}${favorites.has(id) ? "已收藏" : "收藏菜谱"}</button></div>`);
  }
  async function save(id, button) {
    if (!byId.has(id) || !await toggleStored("favorites", id)) return;
    const saved = favorites.has(id);
    if (dialog.open && detailId === id) {
      button.setAttribute("aria-pressed", String(saved));
      button.innerHTML = icon("heart") + (saved ? "已收藏" : "收藏菜谱");
    }
    if (page === "favorites") {
      render();
      if (!dialog.open) (root.querySelector(".save") || root.querySelector(".empty button"))?.focus({ preventScroll:true });
    } else {
      const cardButton = root.querySelector(`.save[data-id="${id}"]`);
      if (cardButton) {
        cardButton.setAttribute("aria-pressed", String(saved));
        cardButton.setAttribute("aria-label", (saved ? "取消收藏" : "收藏") + byId.get(id).name);
      }
    }
    message(saved ? "已加入我的收藏" : "已取消收藏");
  }
  document.addEventListener("click", async event => {
    const button = event.target.closest("button[data-act]");
    if (!button) return;
    const { act, id, name, key } = button.dataset;
    switch (act) {
      case "toggle": {
        if (!byName.has(name) || !await toggleStored("pantry", name) || page !== "recommend") break;
        renderSidebar();
        const chipButton = root.querySelector(`.chip[data-name="${name}"]`);
        if (chipButton) chipButton.focus({ preventScroll: true });
        else focusAction(root, "picker");
        break;
      }
      case "ingredient":
        if (!byName.has(name) || !await toggleStored("pantry", name)) break;
        if (!document.querySelector("#library-items")) break;
        refreshLibrary();
        if (page === "recommend") renderSidebar();
        focusAction(dialog.open ? dialog : root, "ingredient", "name", name);
        break;
      case "category":
        libraryCategory = name;
        refreshLibrary();
        focusAction(dialog.open ? dialog : root, "category", "name", name);
        break;
      case "kind":
        catalogKind = name;
        refreshCatalog();
        break;
      case "reset-catalog":
        catalogKind = "全部";
        catalogQuery = "";
        root.querySelector("#catalog-search").value = "";
        refreshCatalog();
        root.querySelector("#catalog-search").focus();
        break;
      case "guide": guide(); break;
      case "reload-state": readState(); break;
      case "picker": picker(); break;
      case "close":
      case "done": dialog.close(); break;
      case "match": {
        const version = generation;
        const sourcePage = page;
        await writeQueue;
        if (version === generation && sourcePage === page) matchNow();
        break;
      }
      case "filter":
        filter = key;
        renderResults();
        focusAction(root, "filter", "key", key);
        break;
      case "all":
        filter = "all";
        renderResults();
        focusAction(root, "filter", "key", "all");
        break;
      case "home": location.hash = "recommend"; break;
      case "detail": detail(id); break;
      case "save": save(id, button); break;
      case "top": window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); break;
    }
  });
  document.addEventListener("input", event => {
    if (event.target.id === "catalog-search") {
      catalogQuery = event.target.value;
      refreshCatalog();
    } else if (event.target.id === "ingredient-search") {
      libraryQuery = event.target.value;
      refreshLibrary();
    }
  });
  document.addEventListener("change", event => {
    if (event.target.id === "sort") {
      sort = event.target.value;
      renderResults();
      root.querySelector("#sort").focus({ preventScroll: true });
    }
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => {
    detailId = undefined;
    dialogBody.replaceChildren();
    document.body.classList.remove("modal-open");
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    else {
      const fallback = page === "favorites" ? root.querySelector(".card-title, .empty button") : root.querySelector('[data-act="picker"]');
      fallback?.focus({ preventScroll:true });
    }
  });
  window.addEventListener("hashchange", route);
  window.addEventListener("kitchen-account-change", syncAccount);
  Account.ready.then(syncAccount);
  document.querySelector(".skip").addEventListener("click", event => {
    event.preventDefault();
    document.querySelector("#content").focus();
  });
  route();
})();

