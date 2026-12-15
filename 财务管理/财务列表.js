/* =============================================================
   财务管理 · 备用金申请 / 借款申请 列表页通用渲染
   用法：FMRenderList({ type:'advance', page:'备用金申请', ... })
   页签一：全部单据（表格列表）
   页签二：我的备用金 / 我的借款（个人余额 + 归还申请 + 使用记录）
   ============================================================= */
(function () {
  "use strict";

  var esc = FM.esc, money = FM.money, num = FM.num;

  window.FMRenderList = function (cfg) {
    var type = cfg.type;
    var T = FM.TYPES[type];
    var content = CJ.init({ module: cfg.module || "财务管理", page: cfg.page });
    var all = FM.list(type);
    var me = (CJ.user && CJ.user.name) || "王春海";

    var q = {
      tab: "all", no: "", applicant: "", dept: "", status: "", company: "", payee: "",
      from: "", to: "", page: 1, size: 10
    };
    if (new URLSearchParams(location.search).get("tab") === "mine") q.tab = "mine";
    var selected = {};

    /* ---------------- 过滤 ---------------- */
    function monthPrefix() {
      var d = new Date();
      return d.getFullYear() + "-" + FM.pad(d.getMonth() + 1);
    }
    function filtered() {
      return all.filter(function (d) {
        if (q.tab === "mine" && d.applicant !== me && d.creator !== me) return false;
        if (q.no && String(d.id).toUpperCase().indexOf(q.no.trim().toUpperCase()) < 0) return false;
        if (q.applicant && String(d.applicant).indexOf(q.applicant.trim()) < 0) return false;
        if (q.dept && d.dept !== q.dept) return false;
        if (q.status && FM.statusKey(d) !== q.status) return false;
        if (q.company && d.payCompany !== q.company) return false;
        if (q.payee && String(d.payeeName).indexOf(q.payee.trim()) < 0) return false;
        if (q.from && d.applyDate < q.from) return false;
        if (q.to && d.applyDate > q.to) return false;
        return true;
      }).sort(function (a, b) {
        return String(b.applyDate + b.createdAt).localeCompare(String(a.applyDate + a.createdAt));
      });
    }

    /* ---------------- 小件 ---------------- */
    function tag(t, cls) { return '<span class="tag ' + cls + '">' + esc(t) + '</span>'; }
    function statusTag(d) { var s = FM.statusOf(d); return tag(s.text, s.cls); }
    function retTag(r) { var s = FM.returnStatusOf(r); return tag(s.text, s.cls); }
    function deptCell(dept) {
      var arr = String(dept || "").split("/");
      return '<div class="dept-cell"><span class="co">' + esc(arr[1] || arr[0] || "—") + '</span>' +
        (arr[1] ? '<span class="sub">' + esc(arr[0]) + '</span>' : '') + '</div>';
    }
    function optList(arr, cur, ph) {
      return '<option value="">' + ph + '</option>' + arr.map(function (v) {
        return '<option value="' + esc(v) + '"' + (cur === v ? " selected" : "") + '>' + esc(v) + '</option>';
      }).join("");
    }
    function statusOpts(cur) {
      return '<option value="">全部状态</option>' + Object.keys(FM.STATUS).map(function (k) {
        var txt = FM.STATUS[k].text;
        if (k === "returned" && type === "loan") txt = "已还清";
        if (k === "partial" && type === "loan") txt = "部分还款";
        return '<option value="' + k + '"' + (cur === k ? " selected" : "") + '>' + txt + '</option>';
      }).join("");
    }

    /* ---------------- 头部 ---------------- */
    function head() {
      var isMine = q.tab === "mine";
      return '<div class="pg-head"><div>' +
        '<div class="bc">财务管理 / <b>' + esc(cfg.page) + '</b></div>' +
        '<h1>' + esc(cfg.page) + '</h1>' +
        '<div class="desc">' + esc(cfg.desc) + '</div></div>' +
        '<div class="acts">' +
        (isMine ? '' : '<button class="btn" id="btnExport">导出 Excel</button>') +
        (isMine ? '<button class="btn" id="btnExportMine">导出我的归还记录</button>' : '') +
        '<button class="btn btn-primary" id="btnNew">+ 新增' + esc(T.name) + '申请</button>' +
        '</div></div>';
    }

    function tabs() {
      var mine = all.filter(function (d) { return d.applicant === me || d.creator === me; }).length;
      return '<div class="subtabs">' +
        '<div class="subtab' + (q.tab === "all" ? " active" : "") + '" data-tab="all">' + esc(T.doc) + '</div>' +
        '<div class="subtab' + (q.tab === "mine" ? " active" : "") + '" data-tab="mine">我的' + esc(T.name) + '<span class="hint-text" style="margin-left:6px">' + mine + '</span></div>' +
        '</div>';
    }

    function stats() {
      var m = monthPrefix();
      var month = all.filter(function (d) { return String(d.applyDate).indexOf(m) === 0; });
      var running = all.filter(function (d) { return ["pending", "reviewing"].indexOf(d.status) > -1; });
      var openAmt = all.reduce(function (a, d) {
        if (["approved", "partial"].indexOf(FM.statusKey(d)) > -1) a += FM.unpaid(d);
        return a;
      }, 0);
      var backAmt = all.reduce(function (a, d) { return a + FM.returned(d); }, 0);
      var draft = all.filter(function (d) { return d.status === "draft"; });
      return '<div class="mini-stats">' +
        '<div class="mini" data-jump="month"><div class="k">本月申请</div><div class="v blue">' + month.length + '<small>单 / ' + money(month.reduce(function (a, d) { return a + num(d.amount); }, 0)) + ' 元</small></div></div>' +
        '<div class="mini" data-jump="running"><div class="k">审批中</div><div class="v orange">' + running.length + '<small>单</small></div></div>' +
        '<div class="mini" data-jump="open"><div class="k">待归还金额</div><div class="v">' + money(openAmt) + '<small>元</small></div></div>' +
        '<div class="mini" data-jump="back"><div class="k">累计已归还</div><div class="v green">' + money(backAmt) + '<small>元</small></div></div>' +
        '<div class="mini" data-jump="draft"><div class="k">待提交草稿</div><div class="v">' + draft.length + '<small>单</small></div></div>' +
        '</div>';
    }

    function filters() {
      return '<div class="filter-panel"><div class="f-row">' +
        '<div class="f-item"><label>申请单号</label><input id="fNo" value="' + esc(q.no) + '" placeholder="' + T.prefix + '2026120001"></div>' +
        '<div class="f-item"><label>申请人</label><input id="fApplicant" value="' + esc(q.applicant) + '" placeholder="输入申请人"></div>' +
        '<div class="f-item"><label>申请部门</label><select id="fDept">' + optList(FM.DEPTS, q.dept, "全部部门") + '</select></div>' +
        '<div class="f-item"><label>状态</label><select id="fStatus">' + statusOpts(q.status) + '</select></div>' +
        '<div class="f-item"><label>付款公司</label><select id="fCompany">' + optList(FM.COMPANIES, q.company, "全部公司") + '</select></div>' +
        '<div class="f-item"><label>收款人</label><input id="fPayee" value="' + esc(q.payee) + '" placeholder="输入收款人"></div>' +
        '<div class="f-item"><label>申请日期</label><input type="date" id="fFrom" value="' + esc(q.from) + '"><span class="hint-text">至</span><input type="date" id="fTo" value="' + esc(q.to) + '"></div>' +
        '</div><div class="f-actions"><button class="btn btn-primary" id="btnQuery">搜索</button>' +
        '<button class="btn" id="btnReset">重置</button>' +
        '<span class="hint-text" style="margin-left:6px" id="scopeHint">' + scopeText() + '</span>' +
        '</div></div>';
    }

    function scopeText() {
      var arr = [];
      if (q.tab === "mine") arr.push("只看我的" + T.name);
      if (q.status) arr.push("状态：" + FM.STATUS[q.status].text);
      if (q.dept) arr.push("部门：" + q.dept);
      if (q.company) arr.push("付款公司：" + q.company);
      if (q.from || q.to) arr.push("日期：" + (q.from || "不限") + " ~ " + (q.to || "不限"));
      return arr.length ? "当前范围：" + arr.join(" · ") : "当前范围：全部单据";
    }

    /* ---------------- 全部单据：行 ---------------- */
    function ops(d) {
      var st = FM.statusKey(d);
      var h = '<span class="plink" data-view="' + d.id + '">查看</span>';
      if (st === "draft" || st === "withdrawn") {
        h += '<span class="plink" data-edit="' + d.id + '">修改</span>' +
          '<span class="plink" data-submit="' + d.id + '">提交审批</span>' +
          '<span class="plink danger" data-del="' + d.id + '">删除</span>';
      } else if (st === "pending" || st === "reviewing") {
        h += '<span class="plink" data-withdraw="' + d.id + '">撤回</span>';
      } else if (st === "rejected") {
        h += '<span class="plink" data-edit="' + d.id + '">修改</span>' +
          '<span class="plink" data-submit="' + d.id + '">重新提交</span>' +
          '<span class="plink danger" data-del="' + d.id + '">删除</span>';
      } else if (st === "approved" || st === "partial") {
        h += '<span class="plink" data-return="' + d.id + '">归还</span>';
      } else if (st === "returned") {
        h += '<span class="plink" data-returns="' + d.id + '">归还记录</span>';
      }
      return h;
    }

    function rows(list) {
      if (!list.length) return '<tr><td colspan="13" class="table-empty">没有符合条件的' + esc(T.doc) + '</td></tr>';
      return list.map(function (d, i) {
        var st = FM.statusKey(d);
        var back = FM.returned(d);
        return '<tr>' +
          '<td class="center"><input type="checkbox" class="cbx" data-check="' + d.id + '"' + (selected[d.id] ? " checked" : "") + (st === "draft" ? "" : " disabled") + '></td>' +
          '<td class="center">' + ((q.page - 1) * q.size + i + 1) + '</td>' +
          '<td><div class="no-cell"><span class="plink" data-view="' + d.id + '" style="font-family:var(--mono)">' + esc(d.id) + '</span>' +
            '<span class="sub">' + esc(d.creator) + ' · ' + esc(String(d.createdAt).slice(0, 16)) + '</span></div></td>' +
          '<td><div class="name-cell"><span class="nm">' + esc(d.applicant) + '</span></div></td>' +
          '<td>' + deptCell(d.dept) + '</td>' +
          '<td class="center" style="font-family:var(--mono);font-size:11.5px">' + esc(d.applyDate) + '</td>' +
          '<td>' + esc(d.payeeName) + '</td>' +
          '<td class="amt red">¥' + money(d.amount) + '</td>' +
          '<td class="amt' + (back ? "" : " grey") + '">' + (back ? '¥' + money(back) : '—') + '</td>' +
          '<td style="font-size:11.5px;line-height:1.5">' + esc(d.payCompany) + '</td>' +
          '<td class="st-cell">' + statusTag(d) + (st === "partial" ? '<span class="st-sub">未还 ' + money(FM.unpaid(d)) + '</span>' : '') + '</td>' +
          '<td class="center" style="font-size:11.5px">' + esc(d.currentApprover || "—") + '</td>' +
          '<td><div class="ops">' + ops(d) + '</div></td>' +
          '</tr>';
      }).join("");
    }

    function pager(total) {
      var pages = Math.max(1, Math.ceil(total / q.size));
      if (q.page > pages) q.page = pages;
      var nums = [], start = Math.max(1, Math.min(q.page - 2, pages - 4));
      for (var i = start; i <= Math.min(pages, start + 4); i++) nums.push(i);
      return '<div class="list-foot"><span class="hint-text">共 ' + total + ' 条</span>' +
        '<select class="btn btn-sm" id="pgSize" style="height:26px;padding:0 6px">' +
        [10, 20, 50].map(function (n) { return '<option value="' + n + '"' + (q.size === n ? " selected" : "") + '>' + n + ' 条/页</option>'; }).join("") +
        '</select><span style="margin-left:auto"></span>' +
        '<button class="btn btn-sm" id="pgPrev"' + (q.page <= 1 ? " disabled" : "") + '>上一页</button>' +
        nums.map(function (n) {
          return '<span class="pg' + (n === q.page ? " cur" : "") + '" data-page="' + n + '" style="min-width:26px;height:26px;border:1px solid var(--line-strong);border-radius:3px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;font-size:12px;' +
            (n === q.page ? 'background:var(--primary);border-color:var(--primary);color:#fff' : 'background:#fff;color:#485566') + '">' + n + '</span>';
        }).join("") +
        '<button class="btn btn-sm" id="pgNext"' + (q.page >= pages ? " disabled" : "") + '>下一页</button>' +
        '<span class="hint-text" style="margin-left:6px">前往</span>' +
        '<input id="pgJump" value="' + q.page + '" style="width:46px;height:26px;border:1px solid var(--line-strong);border-radius:3px;text-align:center;padding:0 4px">' +
        '<span class="hint-text">页</span></div>';
    }

    /* ---------------- 我的备用金 / 我的借款 ---------------- */
    function mineHero(s) {
      var balLabel = type === "loan" ? "我的借款余额" : "我的备用金余额";
      var openCount = s.active.filter(function (d) { return ["approved", "partial"].indexOf(FM.statusKey(d)) > -1 && FM.unpaid(d) > 0; }).length;
      return '<div class="my-hero">' +
        '<div class="mh-main">' +
        '<div class="k">' + esc(balLabel) + ' <span class="hint-text" style="font-weight:400">（未还合计）</span></div>' +
        '<div class="v">¥' + money(s.outstanding) + '</div>' +
        '<div class="sub">' + (openCount ? '共 ' + openCount + ' 笔未还清，可发起归还；归还需审批通过后冲减余额' : '当前没有未还' + esc(T.name) + '，无需归还') + '</div>' +
        '</div>' +
        '<div class="mh-stats">' +
        '<div class="it"><div class="k">累计' + (type === "loan" ? '借款' : '备用金') + '</div><div class="v">¥' + money(s.borrowed) + '</div></div>' +
        '<div class="it"><div class="k">累计已归还</div><div class="v green">¥' + money(s.repaid) + '</div></div>' +
        '<div class="it"><div class="k">审批中归还</div><div class="v orange">¥' + money(s.pendingReturn) + '</div></div>' +
        '</div>' +
        '<div class="mh-act"><button class="btn btn-primary" id="btnReturnTop"' + (s.outstanding > 0 ? '' : ' disabled') + '>归还</button>' +
        '<div class="hint-text" style="margin-top:6px">归还后进入 OA 审批</div></div>' +
        '</div>';
    }

    function returnOps(r) {
      var st = r.status;
      var h = '<span class="plink" data-rview="' + r.id + '">查看</span>';
      if (st === "draft" || st === "withdrawn") {
        h += '<span class="plink" data-redit="' + r.id + '">修改</span>' +
          '<span class="plink" data-rsubmit="' + r.id + '">提交审批</span>' +
          '<span class="plink danger" data-rdel="' + r.id + '">删除</span>';
      } else if (st === "pending" || st === "reviewing") {
        h += '<span class="plink" data-rwithdraw="' + r.id + '">撤回</span>';
      } else if (st === "rejected") {
        h += '<span class="plink" data-redit="' + r.id + '">修改</span>' +
          '<span class="plink" data-rsubmit="' + r.id + '">重新提交</span>' +
          '<span class="plink danger" data-rdel="' + r.id + '">删除</span>';
      }
      return h;
    }

    function mineReturns(s) {
      var arr = s.returns;
      var h = '<div class="sec"><div class="sec-title">归还申请<span class="spacer"></span>' +
        '<span class="hint">共 ' + arr.length + ' 笔 · 归还须经部门负责人、财务经理审批与出纳确认收款</span></div>';
      if (!arr.length) {
        return h + '<div class="empty-line">暂无归还申请，点击上方「归还」发起。</div></div>';
      }
      return h + '<div class="table-wrap"><table class="table"><colgroup>' +
        '<col style="width:44px"><col style="width:7.5%"><col style="width:11%"><col style="width:9.5%"><col style="width:8%">' +
        '<col style="width:11%"><col style="width:9%"><col style="width:8.5%"><col style="width:6.5%"><col style="width:6.5%"><col style="width:7%"><col style="width:14.5%"></colgroup>' +
        '<thead><tr><th class="center">序</th><th class="center">申请人</th><th class="center">申请部门</th><th class="center">申请日期</th>' +
        '<th class="center">归还户名</th><th class="center">归还账号</th><th class="center">开户行</th><th class="center">归还金额</th>' +
        '<th class="center">状态</th><th class="center">当前审批人</th><th class="center">创建人</th><th class="center">操作</th></tr></thead><tbody>' +
        arr.map(function (r, i) {
          return '<tr>' +
            '<td class="center">' + (i + 1) + '</td>' +
            '<td>' + esc(r.applicant) + '</td>' +
            '<td>' + deptCell(r.dept) + '</td>' +
            '<td class="center" style="font-family:var(--mono);font-size:11.5px">' + esc(r.applyDate || r.date) +
            '<span class="st-sub" style="font-size:10.5px">' + esc(r.id) + '</span></td>' +
            '<td>' + esc(r.payeeName) + '</td>' +
            '<td style="font-family:var(--mono);font-size:11px">' + esc(r.account) + '</td>' +
            '<td style="font-size:11.5px">' + esc(r.bank) + '</td>' +
            '<td class="amt red">¥' + money(r.amount) +
            '<span class="st-sub" style="font-size:10.5px">' + esc(r.docId || "") + '</span></td>' +
            '<td class="st-cell">' + retTag(r) + '</td>' +
            '<td class="center" style="font-size:11.5px">' + esc(r.currentApprover || "—") + '</td>' +
            '<td class="center" style="font-size:11.5px">' + esc(r.creator || r.applicant) + '</td>' +
            '<td><div class="ops">' + returnOps(r) + '</div></td>' +
            '</tr>';
        }).join("") + '</tbody></table></div></div>';
    }

    function mineEntries(s) {
      var rows = FM.myEntries(type, me);
      var h = '<div class="sec"><div class="sec-title">使用记录<span class="spacer"></span>' +
        '<span class="hint">' + esc(T.name) + '入账与归还、抵扣流水，末尾为当前余额</span></div>';
      if (!rows.length) return h + '<div class="empty-line">暂无使用记录。</div></div>';
      return h + '<div class="table-wrap"><table class="table"><colgroup>' +
        '<col style="width:46px"><col style="width:12%"><col style="width:15%"><col style="width:16%"><col style="width:13%"><col><col style="width:13%"></colgroup>' +
        '<thead><tr><th class="center">序</th><th class="center">日期</th><th class="center">类型</th><th class="center">单号</th>' +
        '<th class="center">金额</th><th class="center">备注</th><th class="center">余额</th></tr></thead><tbody>' +
        rows.map(function (r, i) {
          return '<tr>' +
            '<td class="center">' + (i + 1) + '</td>' +
            '<td class="center" style="font-family:var(--mono);font-size:11.5px">' + esc(r.date) + '</td>' +
            '<td>' + esc(r.kindText) + '</td>' +
            '<td class="center" style="font-family:var(--mono);font-size:11.5px">' +
            (r.refId ? '<span class="plink" data-godoc="' + esc(r.refId) + '">' + esc(r.docNo) + '</span>' : esc(r.docNo)) + '</td>' +
            '<td class="amt ' + (r.amount < 0 ? 'green' : 'red') + '">' + (r.amount < 0 ? '-' : '') + '¥' + money(Math.abs(r.amount)) + '</td>' +
            '<td style="font-size:11.5px">' + esc(r.summary || "—") + '</td>' +
            '<td class="amt">¥' + money(r.balance) + '</td>' +
            '</tr>';
        }).join("") + '</tbody></table></div></div>';
    }

    function renderMine() {
      var s = FM.mySummary(type, me);
      content.innerHTML = '<div class="card flush">' + head() + tabs() +
        '<div class="tip-bar"><span class="dot"></span>' +
        '<span>「我的' + esc(T.name) + '」按申请人汇总：上方是未还余额，中间是我发起的归还申请，下面是' + esc(T.name) + '入账与归还流水。</span>' +
        '<span class="warn">归还走 OA 审批（部门负责人 → 财务经理 → 出纳确认收款），审批通过后才冲减余额。</span>' +
        '</div>' + mineHero(s) + mineReturns(s) + mineEntries(s) + '</div>';
      bindTop();
      bindMine(s);
    }

    /* ---------------- 渲染 ---------------- */
    function render() {
      if (q.tab === "mine") { renderMine(); return; }
      var list = filtered();
      var pages = Math.max(1, Math.ceil(list.length / q.size));
      if (q.page > pages) q.page = pages;
      var slice = list.slice((q.page - 1) * q.size, q.page * q.size);
      var selCount = Object.keys(selected).filter(function (k) { return selected[k]; }).length;
      content.innerHTML = '<div class="card flush">' + head() + tabs() + stats() +
        '<div class="tip-bar"><span class="dot"></span>' +
        '<span>审批节点由流程中心配置，原型只演示提交、审批通过 / 驳回、出纳付款与状态回写。</span>' +
        (type === "advance"
          ? '<span class="warn">备用金通过后计入「备用金台账」余额，归还审批通过或付款抵扣后冲减。</span>'
          : '<span class="warn">借款通过后计入「借款台账」余额，还清后单据转「已还清」。</span>') +
        '</div>' +
        filters() +
        '<div class="toolbar" style="padding:8px 18px"><span class="hint-text">已选 <b id="selCount">' + selCount + '</b> 条</span>' +
        '<button class="btn btn-sm" id="btnBatchDel"' + (selCount ? "" : " disabled") + '>批量删除草稿</button>' +
        '<span class="grow"></span><span class="hint-text">列表按申请日期倒序</span></div>' +
        '<div class="table-wrap"><table class="table"><colgroup>' +
        '<col style="width:36px"><col style="width:44px"><col style="width:11.5%"><col style="width:7%"><col style="width:10%">' +
        '<col style="width:8%"><col style="width:8.5%"><col style="width:9%"><col style="width:8%"><col style="width:11%">' +
        '<col style="width:7%"><col style="width:7%"><col style="width:13%"></colgroup>' +
        '<thead><tr><th class="center"><input type="checkbox" class="cbx" id="checkAll"></th><th class="center">序</th>' +
        '<th class="center">申请信息</th><th class="center">申请人</th><th class="center">申请部门</th>' +
        '<th class="center">申请日期</th><th class="center">收款人</th><th class="center">' + esc(T.amountLabel) + '</th>' +
        '<th class="center">已归还</th><th class="center">付款公司</th><th class="center">状态</th>' +
        '<th class="center">当前审批人</th><th class="center">操作</th></tr></thead>' +
        '<tbody>' + rows(slice) + '</tbody></table></div>' + pager(list.length) + '</div>';
      bind();
    }

    /* ---------------- 事件 ---------------- */
    function goDetail(id, mode) {
      location.href = cfg.detailFile + '?id=' + encodeURIComponent(id) + '&mode=' + (mode || "view");
    }
    function goReturn(docId, rid, mode) {
      location.href = cfg.returnFile + '?id=' + encodeURIComponent(docId) +
        (rid ? '&rid=' + encodeURIComponent(rid) : '') + '&mode=' + (mode || "new");
    }
    function reRender() { all = FM.list(type); render(); }

    function bindTop() {
      document.getElementById("btnNew").onclick = function () { location.href = cfg.detailFile + '?mode=new'; };
      document.querySelectorAll("[data-tab]").forEach(function (t) {
        t.onclick = function () { q.tab = t.dataset.tab; q.page = 1; render(); };
      });
    }

    /* 「归还」入口：多笔未还时先选单据 */
    function openReturnPicker() {
      var s = FM.mySummary(type, me);
      var docs = s.active.filter(function (d) {
        return ["approved", "partial"].indexOf(FM.statusKey(d)) > -1 && FM.unpaid(d) > 0;
      });
      if (!docs.length) { CJ.toast("当前没有可归还的" + T.name); return; }
      if (docs.length === 1) { goReturn(docs[0].id, "", "new"); return; }
      CJ.openModal({
        title: "选择要归还的" + T.doc,
        width: "640px",
        html: '<div class="pick-list">' + docs.map(function (d, i) {
          return '<label class="pick-row"><input type="radio" name="pickDoc" value="' + esc(d.id) + '"' + (i === 0 ? " checked" : "") + '>' +
            '<span class="pr-no">' + esc(d.id) + '</span>' +
            '<span class="pr-date">' + esc(d.applyDate) + '</span>' +
            '<span class="pr-amt">未还 ¥' + money(FM.unpaid(d)) + '</span>' +
            '<span class="pr-tag">' + FM.statusOf(d).text + '</span></label>';
        }).join("") + '</div><div class="warn-row">归还提交后进入 OA 审批，审批通过才冲减余额；同一单据可多次归还。</div>',
        footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" id="pickOk">去归还</button>',
        onMount: function (root, close) {
          root.querySelector("#pickOk").onclick = function () {
            var sel = root.querySelector('input[name="pickDoc"]:checked');
            if (!sel) { CJ.toast("请选择单据"); return; }
            close(); goReturn(sel.value, "", "new");
          };
        }
      });
    }

    function bindMine(s) {
      var top = document.getElementById("btnReturnTop");
      if (top) top.onclick = openReturnPicker;
      var em = document.getElementById("btnExportMine");
      if (em) em.onclick = exportMine;

      content.querySelectorAll("[data-rview]").forEach(function (b) {
        b.onclick = function () { goReturn(b.dataset.rview ? docOfReturn(b.dataset.rview) : "", b.dataset.rview, "view"); };
      });
      content.querySelectorAll("[data-redit]").forEach(function (b) {
        b.onclick = function () { goReturn(docOfReturn(b.dataset.redit), b.dataset.redit, "edit"); };
      });
      content.querySelectorAll("[data-rsubmit]").forEach(function (b) {
        b.onclick = function () {
          var rid = b.dataset.rsubmit, did = docOfReturn(rid);
          var doc = FM.byId(type, did), ret = doc && FM.returnById(doc, rid);
          if (!doc || !ret) return;
          var errs = FM.validateReturn(doc, { date: ret.applyDate, company: ret.company, amount: ret.amount, payeeName: ret.payeeName, account: ret.account, bank: ret.bank }, rid);
          if (errs.length) { CJ.toast(errs[0].msg); goReturn(did, rid, "edit"); return; }
          CJ.confirm("确认提交归还申请「" + rid + "」？提交后进入部门负责人审核。", function () {
            FM.submitReturn(doc, ret); reRender(); CJ.toast("已提交审批");
          }, "提交");
        };
      });
      content.querySelectorAll("[data-rwithdraw]").forEach(function (b) {
        b.onclick = function () {
          var rid = b.dataset.rwithdraw, did = docOfReturn(rid);
          var doc = FM.byId(type, did);
          CJ.confirm("确认撤回归还申请「" + rid + "」？撤回后可修改重新提交。", function () {
            FM.withdrawReturn(doc, FM.returnById(doc, rid)); reRender(); CJ.toast("已撤回");
          }, "撤回");
        };
      });
      content.querySelectorAll("[data-rdel]").forEach(function (b) {
        b.onclick = function () {
          var rid = b.dataset.rdel, did = docOfReturn(rid);
          var doc = FM.byId(type, did);
          CJ.confirm("确认删除归还申请「" + rid + "」？删除后不可恢复。", function () {
            FM.removeReturn(doc, rid); reRender(); CJ.toast("已删除");
          }, "删除");
        };
      });
      content.querySelectorAll("[data-godoc]").forEach(function (b) {
        b.onclick = function () { goDetail(b.dataset.godoc, "view"); };
      });
    }

    /* 归还单 → 所属申请单 id */
    function docOfReturn(rid) {
      var d = FM.list(type).filter(function (x) {
        return (x.returns || []).some(function (r) { return r.id === rid; });
      })[0];
      return d ? d.id : "";
    }

    function bind() {
      document.getElementById("btnNew").onclick = function () { location.href = cfg.detailFile + '?mode=new'; };
      document.getElementById("btnExport").onclick = function () { exportList(); };
      document.querySelectorAll("[data-tab]").forEach(function (t) {
        t.onclick = function () { q.tab = t.dataset.tab; q.page = 1; render(); };
      });
      document.querySelectorAll("[data-jump]").forEach(function (m) {
        m.onclick = function () {
          var j = m.dataset.jump;
          if (j === "month") { q.status = ""; q.from = monthPrefix() + "-01"; q.to = monthPrefix() + "-31"; }
          else if (j === "running") { q.from = ""; q.to = ""; q.status = "pending"; }
          else if (j === "open") { q.from = ""; q.to = ""; q.status = "approved"; }
          else if (j === "back") { q.from = ""; q.to = ""; q.status = "returned"; }
          else if (j === "draft") { q.from = ""; q.to = ""; q.status = "draft"; }
          q.page = 1; render();
        };
      });
      document.getElementById("btnQuery").onclick = function () {
        q.no = document.getElementById("fNo").value;
        q.applicant = document.getElementById("fApplicant").value;
        q.dept = document.getElementById("fDept").value;
        q.status = document.getElementById("fStatus").value;
        q.company = document.getElementById("fCompany").value;
        q.payee = document.getElementById("fPayee").value;
        q.from = document.getElementById("fFrom").value;
        q.to = document.getElementById("fTo").value;
        q.page = 1; render();
      };
      document.getElementById("btnReset").onclick = function () {
        q = { tab: q.tab, no: "", applicant: "", dept: "", status: "", company: "", payee: "", from: "", to: "", page: 1, size: q.size };
        selected = {}; render();
      };
      document.getElementById("checkAll").onchange = function () {
        var on = this.checked;
        filtered().slice((q.page - 1) * q.size, q.page * q.size).forEach(function (d) {
          if (d.status === "draft") selected[d.id] = on;
        });
        render();
      };
      document.querySelectorAll("[data-check]").forEach(function (c) {
        c.onchange = function () { selected[c.dataset.check] = c.checked; render(); };
      });
      var bd = document.getElementById("btnBatchDel");
      if (bd) bd.onclick = function () {
        var ids = Object.keys(selected).filter(function (k) { return selected[k]; });
        if (!ids.length) return;
        CJ.confirm("确认删除选中的 " + ids.length + " 张草稿单据？删除后不可恢复。", function () {
          ids.forEach(function (id) { FM.remove(type, id); });
          selected = {}; reRender(); CJ.toast("已删除 " + ids.length + " 张草稿");
        }, "删除");
      };

      content.querySelectorAll("[data-view]").forEach(function (b) {
        b.onclick = function () { goDetail(b.dataset.view, "view"); };
      });
      content.querySelectorAll("[data-edit]").forEach(function (b) {
        b.onclick = function () { goDetail(b.dataset.edit, "edit"); };
      });
      content.querySelectorAll("[data-submit]").forEach(function (b) {
        b.onclick = function () {
          var d = FM.byId(type, b.dataset.submit);
          var errs = FM.validate(d);
          if (errs.length) { CJ.toast(errs[0].msg); goDetail(d.id, "edit"); return; }
          CJ.confirm("确认提交审批？提交后将进入部门负责人审核，期间不可修改。", function () {
            FM.submit(d); reRender(); CJ.toast("已提交审批");
          }, "提交");
        };
      });
      content.querySelectorAll("[data-withdraw]").forEach(function (b) {
        b.onclick = function () {
          var d = FM.byId(type, b.dataset.withdraw);
          CJ.confirm("确认撤回「" + d.id + "」？撤回后可修改资料重新提交。", function () {
            FM.withdraw(d); reRender(); CJ.toast("已撤回，可修改后重新提交");
          }, "撤回");
        };
      });
      content.querySelectorAll("[data-del]").forEach(function (b) {
        b.onclick = function () {
          var d = FM.byId(type, b.dataset.del);
          CJ.confirm("确认删除单据「" + d.id + "」？删除后不可恢复。", function () {
            FM.remove(type, d.id); reRender(); CJ.toast("已删除");
          }, "删除");
        };
      });
      content.querySelectorAll("[data-return]").forEach(function (b) {
        b.onclick = function () { goReturn(b.dataset.return, "", "new"); };
      });
      content.querySelectorAll("[data-returns]").forEach(function (b) {
        b.onclick = function () { goDetail(b.dataset.returns, "view"); };
      });

      document.getElementById("pgSize").onchange = function () { q.size = +this.value; q.page = 1; render(); };
      var pre = document.getElementById("pgPrev"), next = document.getElementById("pgNext");
      if (pre) pre.onclick = function () { if (q.page > 1) { q.page--; render(); } };
      if (next) next.onclick = function () { q.page++; render(); };
      content.querySelectorAll("[data-page]").forEach(function (p) {
        p.onclick = function () { q.page = +p.dataset.page; render(); };
      });
      var jump = document.getElementById("pgJump");
      if (jump) jump.onchange = function () { var n = parseInt(this.value, 10); if (n >= 1) { q.page = n; render(); } };
    }

    /* ---------------- 导出 ---------------- */
    function exportList() {
      var list = filtered();
      if (!list.length) { CJ.toast("当前筛选结果为空，无法导出"); return; }
      var head = ["申请单号", "申请人", "申请部门", "申请日期", T.amountLabel + "（元）", "已归还（元）", "未还（元）",
        "收款人", "收款账号", "开户行", "付款公司", "状态", "当前审批人", "创建人", "创建时间", T.purposeLabel];
      var rows = [head];
      list.forEach(function (d) {
        rows.push([d.id, d.applicant, d.dept, d.applyDate, num(d.amount), FM.returned(d), FM.unpaid(d),
          d.payeeName, d.payeeAccount, d.payeeBank, d.payCompany, FM.statusOf(d).text, d.currentApprover || "", d.creator, d.createdAt, d.purpose]);
      });
      var ok = FM.exportRows(rows, cfg.page, cfg.page + "-" + FM.today() + ".xlsx");
      if (!ok) { CJ.toast("导出组件未加载"); return; }
      CJ.toast("已导出 " + list.length + " 条记录");
    }

    function exportMine() {
      var s = FM.mySummary(type, me);
      if (!s.returns.length) { CJ.toast("暂无归还记录可导出"); return; }
      var head = ["归还单号", "申请单号", "申请人", "申请部门", "申请日期", "归还户名", "归还账号", "开户行",
        "归还金额（元）", "归还公司", "状态", "当前审批人", "创建人", "创建时间", "备注"];
      var rows = [head];
      s.returns.forEach(function (r) {
        rows.push([r.id, r.docId, r.applicant, r.dept, r.applyDate || r.date, r.payeeName, r.account, r.bank,
          num(r.amount), r.company, FM.returnStatusOf(r).text, r.currentApprover || "", r.creator || r.applicant, r.createdAt, r.note]);
      });
      var ok = FM.exportRows(rows, "我的归还记录", "我的" + T.name + "归还记录-" + FM.today() + ".xlsx");
      if (!ok) { CJ.toast("导出组件未加载"); return; }
      CJ.toast("已导出 " + s.returns.length + " 条归还记录");
    }

    render();
  };
})();