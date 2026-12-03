/* =============================================================
   郴江电力内部管理系统 · 公共框架运行脚本
   用法（模块页面内）：
     const content = CJ.init({ module:'项目管理', page:'项目立项' });
     content.innerHTML = '...页面内容...';
   ============================================================= */
(function () {
  "use strict";

  /* 脚本自身地址：加载期捕获，用于反推项目根目录 */
  var SELF_SRC = (document.currentScript && document.currentScript.src) || "";
  /* ---------- 图标库（内联 SVG，统一 1.6px 描边） ---------- */
  var ICONS = {
    home: '<path d="M3 9.5 12 3l9 6.5"/><path d="M5 9v11h14V9"/><path d="M9.5 20v-6h5v6"/>',
    doc: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    todo: '<path d="M9 4h6a1 1 0 0 1 1 1v1h2a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h2V5a1 1 0 0 1 1-1z"/><path d="M9 12l2 2 4-4"/>',
    project: '<rect x="3" y="5" width="18" height="15" rx="1.5"/><path d="M3 10h18"/><path d="M8 3v4M16 3v4"/><path d="M8 15h3"/>',
    supply: '<circle cx="6" cy="7" r="2.2"/><circle cx="18" cy="7" r="2.2"/><circle cx="12" cy="18" r="2.2"/><path d="M8 8l3 8M16 8l-3 8M8.3 7.8h7.4"/>',
    hr: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 2.7-5 6-5s6 2 6 5"/><path d="M16 5.5a3 3 0 0 1 0 5.5"/><path d="M18 20c0-2.4-.8-4.2-2.2-5.2"/>',
    customer: '<circle cx="8" cy="8" r="2.6"/><circle cx="16" cy="9.5" r="2.2"/><path d="M3 19c0-2.8 2.2-4.7 5-4.7s5 1.9 5 4.7"/><path d="M14 19c0-2.2 1.3-3.7 3.2-3.7 1.6 0 2.8 1 3.3 2.4"/>',
    supplier: '<path d="M12 3l8 4.2v9.6L12 21l-8-4.2V7.2z"/><path d="M4 7.2 12 11.4l8-4.2M12 11.4V21"/>',
    general: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M8 9h8M8 12.5h8M8 16h5"/>',
    finance: '<circle cx="12" cy="12" r="8.5"/><path d="M9 8.5l3 5 3-5M9.8 13h4.4M9.8 15.2h4.4"/>',
    chart: '<path d="M4 4v16h17"/><path d="M8 16v-4M12.5 16V8M17 16V5"/>',
    system: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.4M12 18.6V21M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M3 12h2.4M18.6 12H21M4.6 19.4l1.7-1.7M17.7 6.3l1.7-1.7"/>',
    infra: '<rect x="3" y="4" width="18" height="6" rx="1.2"/><rect x="3" y="14" width="18" height="6" rx="1.2"/><path d="M7 7h.01M7 17h.01"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8h.01M11.2 11.6h.8v4.2"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    fontsize: '<path d="M4 18l5.5-13 5.5 13M6.4 13.4h6.2M16 18V9M16 9h3"/>',
    lang: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.2 2.3 3.3 5.2 3.3 8.5S14.2 18.2 12 20.5c-2.2-2.3-3.3-5.2-3.3-8.5S9.8 5.8 12 3.5z"/>',
    bell: '<path d="M6 16V10a6 6 0 0 1 12 0v6l1.5 2H4.5z"/><path d="M9.5 20a2.5 2.5 0 0 0 5 0"/>',
    print: '<path d="M7 8V3h10v5"/><rect x="4" y="8" width="16" height="8" rx="1"/><path d="M7 16h10v5H7z"/>',
    user: '<circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/>',
    back: '<path d="M14 6l-6 6 6 6"/>',
    forward: '<path d="M10 6l6 6-6 6"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 5v6h-6"/>',
    grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
    close: '<path d="M7 7l10 10M17 7l-10 10"/>',
    emptybox: '<path d="M4 9l8-5 8 5v9l-8 5-8-5z"/><path d="M4 9l8 5 8-5M12 14v9"/>'
  };

  function svg(name, cls) {
    var d = ICONS[name] || ICONS.doc;
    return '<svg viewBox="0 0 24 24" class="' + (cls || "") + '">' + d + "</svg>";
  }

  /* ---------- 通用工具 ---------- */
  var CJ = {
    init: init,
    toast: toast,
    openDrawer: openDrawer,
    openModal: openModal,
    confirm: confirmBox,
    money: money,
    pager: pagerHtml,
    svg: svg,
    el: el,
    /* 原型默认当前登录用户；接入真实登录后由登录态写入 */
    user: { name: '王春海', dept: '郴州公司/新能源管理中心' }
  };
  window.CJ = CJ;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function money(n) {
    if (n === null || n === undefined || n === "" || isNaN(n)) return "-";
    return Number(n).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function pagerHtml(total, pageNo, pageSize) {
    pageNo = pageNo || 1; pageSize = pageSize || 10;
    var pages = Math.max(1, Math.ceil(total / pageSize));
    var nums = [];
    for (var i = 1; i <= Math.min(pages, 5); i++) nums.push(i);
    var s = '<div class="pager"><span>共 ' + total + ' 条</span>' +
      '<select><option>' + pageSize + '条/页</option><option>20条/页</option><option>50条/页</option></select>';
    s += '<span class="pg">&lt;</span>';
    nums.forEach(function (n) {
      s += '<span class="pg' + (n === pageNo ? " cur" : "") + '">' + n + "</span>";
    });
    if (pages > 5) s += '<span class="pg">···</span><span class="pg">' + pages + "</span>";
    s += '<span class="pg">&gt;</span>';
    return s + "</div>";
  }

  /* ---------- 提示 ---------- */
  function toast(msg) {
    var box = document.getElementById("cj-toast");
    if (!box) {
      box = el("div", "toast");
      box.id = "cj-toast";
      document.body.appendChild(box);
    }
    box.textContent = msg;
    box.classList.add("show");
    clearTimeout(box._t);
    box._t = setTimeout(function () { box.classList.remove("show"); }, 2200);
  }

  /* ---------- 抽屉 ---------- */
  function openDrawer(opt) {
    closeAll();
    var mask = el("div", "drawer-mask");
    var drawer = el("div", "drawer");
    if (opt.width) drawer.style.width = opt.width;
    drawer.innerHTML =
      '<div class="drawer-head"><h2>' + (opt.title || "") + "</h2>" +
      (opt.headRight || "") +
      '<button class="x" data-close="1" aria-label="关闭">✕</button></div>' +
      '<div class="drawer-body">' + (opt.html || "") + "</div>" +
      (opt.footer ? '<div class="drawer-foot">' + opt.footer + "</div>" : "");
    document.body.appendChild(mask);
    document.body.appendChild(drawer);
    var applyShow = function () { mask.classList.add("show"); drawer.classList.add("show"); };
    requestAnimationFrame(applyShow);
    setTimeout(applyShow, 0);
    function close() {
      mask.classList.remove("show");
      drawer.classList.remove("show");
      setTimeout(function () {
        mask.remove(); drawer.remove();
      }, 240);
    }
    mask.addEventListener("click", close);
    drawer.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener("click", close); });
    if (typeof opt.onMount === "function") opt.onMount(drawer, close);
    return { root: drawer, close: close };
  }

  /* ---------- 弹窗 ---------- */
  function openModal(opt) {
    var parentModal = document.querySelectorAll(".modal.show").length > 0;
    if (!parentModal) closeAll();
    var mask = el("div", "modal-mask");
    var box = el("div", "modal");
    var depth = document.querySelectorAll(".modal").length;
    mask.style.zIndex = 80 + depth * 10;
    box.style.zIndex = 81 + depth * 10;
    if (opt.width) box.style.width = opt.width;
    box.innerHTML =
      '<div class="modal-head"><h2>' + (opt.title || "") + '</h2><button class="x tb-btn" data-close="1">' +
      svg("close") + "</button></div>" +
      '<div class="modal-body">' + (opt.html || "") + "</div>" +
      (opt.footer ? '<div class="modal-foot">' + opt.footer + "</div>" : "");
    document.body.appendChild(mask);
    document.body.appendChild(box);
    var applyShow = function () { mask.classList.add("show"); box.classList.add("show"); };
    requestAnimationFrame(applyShow);
    setTimeout(applyShow, 0);
    function close() {
      mask.classList.remove("show");
      box.classList.remove("show");
      setTimeout(function () { mask.remove(); box.remove(); }, 200);
    }
    mask.addEventListener("click", close);
    box.querySelectorAll("[data-close]").forEach(function (b) { b.addEventListener("click", close); });
    if (typeof opt.onMount === "function") opt.onMount(box, close);
    return { root: box, close: close };
  }

  function confirmBox(msg, onOk, okText) {
    var m = openModal({
      title: "操作确认",
      width: "420px",
      html: '<div style="padding:8px 2px;font-size:13.5px;line-height:1.7;color:#1d2733">' + msg + "</div>",
      footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" id="cj-ok">' + (okText || "确定") + "</button>",
      onMount: function (root, close) {
        root.querySelector("#cj-ok").addEventListener("click", function () {
          close();
          if (typeof onOk === "function") onOk();
        });
      }
    });
    return m;
  }

  function closeAll() {
    document.querySelectorAll(".drawer-mask,.modal-mask,.drawer,.modal").forEach(function (n) {
      n.classList.remove("show");
      setTimeout(function () { n.remove(); }, 260);
    });
  }

  /* ---------- 顶部区域 ---------- */
  function init(cfg) {
    cfg = cfg || {};
    /* 根目录自适应：由本脚本自身地址反推项目根，根目录 index.html 与模块子目录页面都适用 */
    var base = (function () {
      var clean = SELF_SRC.replace(/[?#].*$/, "").replace(/\/+$/, "");
      if (!clean) return "../";
      var parts = clean.split("/");
      return parts.slice(0, parts.length - 2).join("/") + "/";
    })();
    function linkTo(folder, file) { return folder ? base + folder + "/" + file : base + file; }
    var HOME = base + "index.html";
    var moduleName = cfg.module || "";
    var pageName = cfg.page || "";
    var subName = cfg.sub || "";
    var body = document.body;
    body.innerHTML = "";

    var app = el("div", "app");

    /* ---- 侧边栏 ---- */
    var side = el("aside", "side");
    side.innerHTML = '<div class="side-logo"><img src="' + base + '框架/素材/logo.png" alt="郴江电力"></div>';
    var menuBox = el("nav", "side-menu");
    window.CJ_MENU.forEach(function (m) {
      var children = m.children || [];
      var isActive = (m.name === moduleName) || (pageName === "首页" && m.name === "首页");
      var hasChildren = children.length > 0;
      var item = el("div", "m-item" + (isActive ? " active" : ""));
      item.innerHTML = '<span class="m-ico">' + svg(m.icon) + '</span><span class="m-txt">' + m.name + "</span>" +
        (hasChildren ? '<span class="m-arrow">' + svg("chevron") + "</span>" : "");
      menuBox.appendChild(item);

      if (hasChildren) {
        var kids = el("div", "m-children" + (m.name === moduleName ? " show" : ""));
        children.forEach(function (c) {
          var grand = c.children || [];
          var childActive = (c.name === subName) || (grand.length === 0 && c.name === pageName);
          var kid = el("div", "m-child" + (childActive ? " active" : "") + (c.built && m.built ? "" : " disabled"));
          kid.innerHTML = '<span class="k-txt">' + c.name + "</span>" + (grand.length ? '<span class="k-arrow">' + svg("chevron") + "</span>" : "");
          kid.dataset.name = c.name;
          kids.appendChild(kid);

          if (grand.length) {
            var sub = el("div", "m-sub" + (c.name === subName ? " show" : ""));
            if (c.name === subName) kid.classList.add("open");
            grand.forEach(function (k) {
              var kActive = (k.name === pageName);
              var ki = el("div", "m-sub-item" + (kActive ? " active" : "") + (k.built && c.built && m.built ? "" : " disabled"));
              ki.textContent = k.name;
              ki.dataset.name = k.name;
              ki.addEventListener("click", function (ev) {
                ev.stopPropagation();
                if (m.built && c.built && k.built && k.file) {
                  var grandFolder = [m.folder, c.folder, k.folder].filter(Boolean).join("/");
                  location.href = linkTo(grandFolder, k.file);
                } else {
                  toast("「" + k.name + "」属于后续批次，本原型当前批次未包含");
                }
              });
              sub.appendChild(ki);
            });
            kids.appendChild(sub);
            kid.addEventListener("click", function (ev) {
              ev.stopPropagation();
              kid.classList.toggle("open");
              sub.classList.toggle("show");
            });
          } else {
            kid.addEventListener("click", function (ev) {
              ev.stopPropagation();
              if (m.built && c.built && c.file) {
                location.href = linkTo(m.folder + (c.folder ? "/" + c.folder : ""), c.file);
              } else {
                toast("「" + c.name + "」属于后续批次，本原型当前批次未包含");
              }
            });
          }
        });
        menuBox.appendChild(kids);
        item.addEventListener("click", function () {
          item.classList.toggle("open");
          kids.classList.toggle("show");
        });
        if (m.name === moduleName) item.classList.add("open");
      } else {
        item.addEventListener("click", function () {
          if (m.built && m.file) location.href = linkTo(m.folder, m.file);
          else toast("「" + m.name + "」属于后续批次，本原型当前批次未包含");
        });
      }
    });
    side.appendChild(menuBox);
    app.appendChild(side);

    /* ---- 主区 ---- */
    var main = el("main", "main");

    var topbar = el("header", "topbar");
    topbar.innerHTML =
      '<button class="tb-btn" id="cj-burger" title="收起/展开菜单">' + svg("menu") + "</button>" +
      '<div class="crumb"><a href="' + HOME + '">首页</a>' +
      (moduleName && moduleName !== "首页" ? '<span>/</span><span>' + moduleName + "</span>" : "") +
      (subName ? '<span>/</span><span>' + subName + "</span>" : "") +
      (pageName && pageName !== "首页" && pageName !== moduleName ? '<span>/</span><span class="crumb-cur">' + pageName + "</span>" : "") + "</div>" +
      '<select class="region-select" id="cj-region"><option>全部区域公司</option><option>集团总部</option><option>郴州公司</option><option>常德公司</option><option>长沙公司</option></select>' +
      '<div class="menu-search"><input id="cj-menu-search" placeholder="请输入菜单内容" autocomplete="off">' +
      '<span class="ms-ico">' + svg("search") + "</span></div>" +
      '<div class="tb-icons">' +
      '<button class="tb-btn" title="全屏" id="cj-full">' + svg("fullscreen") + "</button>" +
      '<button class="tb-btn" title="字号">' + svg("fontsize") + "</button>" +
      '<button class="tb-btn" title="语言">' + svg("lang") + "</button>" +
      '<button class="tb-btn" title="通知">' + svg("bell") + "</button>" +
      '<button class="tb-btn" title="打印" id="cj-print">' + svg("print") + "</button>" +
      '<span class="avatar" title="' + CJ.user.name + '">' + svg("user") + "</span>" +
      "</div>";
    main.appendChild(topbar);

    var tabstrip = el("div", "tabstrip");
    tabstrip.innerHTML =
      '<button class="ts-arrow" id="cj-back" title="后退">' + svg("back") + "</button>" +
      '<button class="ts-arrow" id="cj-fwd" title="前进">' + svg("forward") + "</button>" +
      '<span class="page-tab" data-href="' + HOME + '"><span class="pt-ico">' + svg("home") + "</span>首页</span>" +
      '<span class="page-tab cur"><span class="pt-ico">' + svg("doc") + "</span>" + (pageName || moduleName) + "</span>" +
      '<span class="ts-right">' +
      '<button class="tb-btn" id="cj-refresh" title="刷新">' + svg("refresh") + "</button>" +
      '<button class="tb-btn" id="cj-grid" title="全部标签">' + svg("grid") + "</button>" +
      "</span>";
    main.appendChild(tabstrip);

    var content = el("div", "content");
    main.appendChild(content);
    app.appendChild(main);
    body.appendChild(app);

    /* ---- 交互 ---- */
    document.getElementById("cj-burger").addEventListener("click", function () {
      side.classList.toggle("collapsed");
    });
    document.getElementById("cj-print").addEventListener("click", function () { window.print(); });
    document.getElementById("cj-refresh").addEventListener("click", function () { location.reload(); });
    document.getElementById("cj-back").addEventListener("click", function () { history.back(); });
    document.getElementById("cj-fwd").addEventListener("click", function () { history.forward(); });
    document.getElementById("cj-grid").addEventListener("click", function () { toast("标签页总览：当前原型按模块拆分页面"); });
    var full = document.getElementById("cj-full");
    full.addEventListener("click", function () {
      if (!document.fullscreenElement) {
        (document.documentElement.requestFullscreen || function () { toast("当前浏览器不支持全屏"); }).call(document.documentElement);
      } else { document.exitFullscreen(); }
    });
    tabstrip.querySelectorAll(".page-tab").forEach(function (t) {
      var href = t.dataset.href;
      if (href) t.addEventListener("click", function () { location.href = href; });
    });
    document.querySelector(".avatar").addEventListener("click", function () {
      toast("当前登录：" + (CJ.user.dept || "—") + " / 员工 / " + (CJ.user.name || "—"));
    });

    /* 菜单搜索：支持二级、三级菜单过滤 */
    var search = document.getElementById("cj-menu-search");
    search.addEventListener("input", function () {
      var kw = search.value.trim();
      menuBox.querySelectorAll(".m-children").forEach(function (kids) {
        kids.classList.toggle("show", kw ? true : kids.classList.contains("force-hide") ? false : kids.classList.contains("show"));
      });
      menuBox.querySelectorAll(".m-child").forEach(function (kid) {
        var sub = kid.nextElementSibling && kid.nextElementSibling.classList.contains("m-sub") ? kid.nextElementSibling : null;
        var items = sub ? Array.prototype.slice.call(sub.children) : [];
        var childHit = !kw || kid.dataset.name.indexOf(kw) > -1;
        var matched = items.filter(function (x) { return x.dataset.name.indexOf(kw) > -1; });
        if (!kw) {
          kid.style.display = "";
          items.forEach(function (x) { x.style.display = ""; });
          return;
        }
        var showKid = childHit || matched.length > 0;
        kid.style.display = showKid ? "" : "none";
        if (sub) {
          sub.classList.add("show");
          items.forEach(function (x) {
            x.style.display = (childHit || matched.indexOf(x) > -1) ? "" : "none";
          });
        }
      });
      if (kw) {
        menuBox.querySelectorAll(".m-item").forEach(function (i) { i.classList.add("open"); });
      }
    });

    return content;
  }
})();
