/* =============================================================
   财务管理 · 备用金台账 / 借款台账
   用法：FMRenderLedger({ type:'advance', page:'备用金台账', ... })
   ============================================================= */
(function () {
  "use strict";

  var esc = FM.esc, money = FM.money, num = FM.num;

  window.FMRenderLedger = function (cfg) {
    var type = cfg.type, T = FM.TYPES[type];
    var content = CJ.init({ module: cfg.module || "财务管理", page: cfg.page });
    var q = { owner: "", dept: "", status: "", page: 1, size: 10 };

    var BAL_LABEL = type === "advance" ? "备用金余额" : "借款余额";
    var APPLY_LABEL = type === "advance" ? "累计备用金" : "累计借款";
    var BACK_LABEL = type === "advance" ? "累计归还" : "累计还款";

    var params = new URLSearchParams(location.search);
    var AUTO_OWNER = params.get("owner") || "";

    function tag(t, cls) { return '<span class="tag ' + cls + '">' + esc(t) + '</span>'; }
    function optList(arr, sel, ph) {
      return '<option value="">' + ph + '</option>' + arr.map(function (v) {
        return '<option value="' + esc(v) + '"' + (sel === v ? " selected" : "") + '>' + esc(v) + '</option>';
      }).join("");
    }
    function accTag(a) { return a.status === "normal" ? tag("正常", "tag-green") : tag("已停用", "tag-gray"); }

    function filtered() {
      return FM.accounts(type).filter(function (a) {
        if (q.owner && String(a.owner).indexOf(q.owner.trim()) < 0) return false;
        if (q.dept && a.dept !== q.dept) return false;
        if (q.status && a.status !== q.status) return false;
        return true;
      }).sort(function (a, b) { return String(b.openDate).localeCompare(String(a.openDate)); });
    }

    function head() {
      return '<div class="pg-head"><div>' +
        '<div class="bc">财务管理 / <b>' + esc(cfg.page) + '</b></div>' +
        '<h1>' + esc(cfg.page) + '</h1>' +
        '<div class="desc">' + esc(cfg.desc) + '</div></div>' +
        '<div class="acts"><button class="btn" id="btnExport">导出台账</button>' +
        '<button class="btn btn-primary" id="btnOpen">+ 开户</button></div></div>';
    }

    function stats() {
      var arr = FM.accounts(type);
      var bal = 0, apply = 0, back = 0;
      arr.forEach(function (a) {
        var s = FM.ledgerStats(a);
        bal += s.balance; apply += s.apply; back += s.back;
      });
      var frozen = arr.filter(function (a) { return a.status !== "normal"; }).length;
      return '<div class="mini-stats">' +
        '<div class="mini"><div class="k">已开户</div><div class="v blue">' + arr.length + '<small>户</small></div></div>' +
        '<div class="mini"><div class="k">' + esc(BAL_LABEL) + '合计</div><div class="v">' + money(bal) + '<small>元</small></div></div>' +
        '<div class="mini"><div class="k">' + esc(APPLY_LABEL) + '合计</div><div class="v">' + money(apply) + '<small>元</small></div></div>' +
        '<div class="mini"><div class="k">' + esc(BACK_LABEL) + '合计</div><div class="v green">' + money(back) + '<small>元</small></div></div>' +
        '<div class="mini"><div class="k">已停用</div><div class="v">' + frozen + '<small>户</small></div></div>' +
        '</div>';
    }

    function filters() {
      return '<div class="filter-panel"><div class="f-row">' +
        '<div class="f-item"><label>申请人</label><input id="qOwner" value="' + esc(q.owner) + '" placeholder="输入申请人"></div>' +
        '<div class="f-item"><label>申请部门</label><select id="qDept">' + optList(FM.DEPTS, q.dept, "全部部门") + '</select></div>' +
        '<div class="f-item"><label>账户状态</label><select id="qStatus"><option value="">全部状态</option>' +
        '<option value="normal"' + (q.status === "normal" ? " selected" : "") + '>正常</option>' +
        '<option value="frozen"' + (q.status === "frozen" ? " selected" : "") + '>已停用</option></select></div>' +
        '</div><div class="f-actions"><button class="btn btn-primary" id="btnQuery">搜索</button>' +
        '<button class="btn" id="btnReset">重置</button>' +
        '<span class="hint-text" style="margin-left:6px">' + esc(BAL_LABEL) + ' = 期初 + ' + esc(T.name) + '申请 − 归还 − 付款抵扣</span></div></div>';
    }

    function rows(list) {
      if (!list.length) return '<tr><td colspan="10" class="table-empty">暂无开户记录，可点击右上角「开户」建立账户</td></tr>';
      return list.map(function (a, i) {
        var s = FM.ledgerStats(a);
        return '<tr>' +
          '<td class="center">' + ((q.page - 1) * q.size + i + 1) + '</td>' +
          '<td><span class="plink" data-open="' + esc(a.owner) + '">' + esc(a.owner) + '</span></td>' +
          '<td>' + esc(a.dept) + '</td>' +
          '<td class="amt ' + (s.balance ? "red" : "grey") + '">¥' + money(s.balance) + '</td>' +
          '<td class="amt grey">¥' + money(s.apply) + '</td>' +
          '<td class="amt grey">¥' + money(s.back) + '</td>' +
          '<td class="center" style="font-family:var(--mono);font-size:11.5px">' + esc(a.openDate) + '</td>' +
          '<td style="font-size:12px">' + esc(a.note || "—") + '</td>' +
          '<td class="center">' + accTag(a) + '</td>' +
          '<td><div class="ops"><span class="plink" data-open="' + esc(a.owner) + '">查看明细</span>' +
          (a.status === "normal"
            ? '<span class="plink danger" data-freeze="' + esc(a.owner) + '">停用</span>'
            : '<span class="plink" data-unfreeze="' + esc(a.owner) + '">启用</span>') +
          '<span class="plink" data-edit="' + esc(a.owner) + '">编辑</span></div></td>' +
          '</tr>';
      }).join("");
    }

    function pager(total) {
      var pages = Math.max(1, Math.ceil(total / q.size));
      if (q.page > pages) q.page = pages;
      var nums = [], start = Math.max(1, Math.min(q.page - 2, pages - 4));
      for (var i = start; i <= Math.min(pages, start + 4); i++) nums.push(i);
      return '<div class="list-foot"><span class="hint-text">共 ' + total + ' 户</span>' +
        '<select class="btn btn-sm" id="pgSize" style="height:26px;padding:0 6px">' +
        [10, 20, 50].map(function (n) { return '<option value="' + n + '"' + (q.size === n ? " selected" : "") + '>' + n + ' 条/页</option>'; }).join("") +
        '</select><span style="margin-left:auto"></span>' +
        '<button class="btn btn-sm" id="pgPrev"' + (q.page <= 1 ? " disabled" : "") + '>上一页</button>' +
        nums.map(function (n) {
          return '<span class="pg' + (n === q.page ? " cur" : "") + '" data-page="' + n + '" style="min-width:26px;height:26px;border:1px solid var(--line-strong);border-radius:3px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;font-size:12px;' +
            (n === q.page ? 'background:var(--primary);border-color:var(--primary);color:#fff' : 'background:#fff;color:#485566') + '">' + n + '</span>';
        }).join("") +
        '<button class="btn btn-sm" id="pgNext"' + (q.page >= pages ? " disabled" : "") + '>下一页</button></div>';
    }

    function render() {
      var all = filtered();
      var slice = all.slice((q.page - 1) * q.size, q.page * q.size);
      content.innerHTML = '<div class="card flush">' + head() + stats() +
        '<div class="tip-bar"><span class="dot"></span><span>台账由' + esc(T.doc) + '审批通过后自动入账，归还与付款申请抵扣自动冲减，无需手工登记。</span>' +
        '<span class="warn">账户停用后不能再发起新的' + esc(T.name) + '申请。</span></div>' +
        filters() +
        '<div class="table-wrap"><table class="table" style="min-width:1100px"><colgroup>' +
        '<col style="width:44px"><col style="width:9%"><col style="width:15%"><col style="width:11%"><col style="width:10%">' +
        '<col style="width:10%"><col style="width:11%"><col style="width:14%"><col style="width:8%"><col style="width:12%"></colgroup>' +
        '<thead><tr><th class="center">序</th><th class="center">申请人</th><th class="center">申请部门</th>' +
        '<th class="center">' + esc(BAL_LABEL) + '</th><th class="center">' + esc(APPLY_LABEL) + '</th><th class="center">' + esc(BACK_LABEL) + '</th>' +
        '<th class="center">开户日期</th><th class="center">说明</th><th class="center">状态</th><th class="center">操作</th></tr></thead>' +
        '<tbody>' + rows(slice) + '</tbody></table></div>' + pager(all.length) + '</div>';
      bind();
    }

    /* ---------------- 开户 / 编辑 ---------------- */
    function openForm(acc) {
      var isEdit = !!acc;
      var used = FM.accounts(type).map(function (a) { return a.owner; });
      var candidates = FM.EMPLOYEES.filter(function (e) { return isEdit ? e.name === acc.owner : used.indexOf(e.name) < 0; });
      if (!isEdit && !candidates.length) { CJ.toast("所有员工均已开户"); return; }
      CJ.openModal({
        title: isEdit ? "编辑开户信息" : "开户（新建" + T.name + "账户）",
        width: "560px",
        html: '<div class="form-grid" style="grid-template-columns:1fr 1fr">' +
          '<div class="field"><label><span class="req">*</span> 姓名</label>' +
          (isEdit ? '<input value="' + esc(acc.owner) + '" readonly class="ro">' : '<select id="oOwner">' + candidates.map(function (e) {
            return '<option value="' + esc(e.name) + '" data-dept="' + esc(e.dept) + '">' + esc(e.name) + '</option>';
          }).join("") + '</select>') + '</div>' +
          '<div class="field"><label><span class="req">*</span> 部门</label><select id="oDept">' + optList(FM.DEPTS, isEdit ? acc.dept : candidates[0].dept, "请选择部门") + '</select></div>' +
          '<div class="field"><label><span class="req">*</span> 期初金额</label><input type="number" id="oOpening" min="0" step="0.01" value="' + (isEdit ? num(acc.opening) : 0) + '"></div>' +
          '<div class="field"><label><span class="req">*</span> 开户日期</label><input type="date" id="oDate" value="' + esc(isEdit ? acc.openDate : FM.today()) + '"></div>' +
          '<div class="field" style="grid-column:1/-1"><label>开户说明</label><input id="oNote" value="' + esc(isEdit ? acc.note : "期初说明") + '" placeholder="如：期初结转、部门核定额度"></div>' +
          '</div><div class="warn-row">期初金额会计入' + esc(BAL_LABEL) + '，不产生单据；同一人只能开立一个账户。</div>',
        footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" id="oSave">保存</button>',
        onMount: function (root, close) {
          var own = root.querySelector("#oOwner");
          if (own) own.onchange = function () {
            var opt = own.options[own.selectedIndex];
            root.querySelector("#oDept").value = opt.dataset.dept || "";
          };
          root.querySelector("#oSave").onclick = function () {
            var owner = isEdit ? acc.owner : root.querySelector("#oOwner").value;
            var dept = root.querySelector("#oDept").value;
            var opening = num(root.querySelector("#oOpening").value);
            var date = root.querySelector("#oDate").value;
            var note = root.querySelector("#oNote").value.trim();
            if (!owner) { CJ.toast("请选择姓名"); return; }
            if (!dept) { CJ.toast("请选择部门"); return; }
            if (!date) { CJ.toast("请选择开户日期"); return; }
            if (opening < 0) { CJ.toast("期初金额不能为负数"); return; }
            if (isEdit) {
              acc.dept = dept; acc.opening = opening; acc.openDate = date; acc.note = note;
              FM.updateAccount(acc);
              close(); render(); CJ.toast("开户信息已更新");
            } else {
              FM.openAccount(type, { owner: owner, dept: dept, opening: opening, openDate: date, note: note });
              close(); render(); CJ.toast("开户成功");
            }
          };
        }
      });
    }

    /* ---------------- 明细抽屉 ---------------- */
    function openDetail(owner) {
      var acc = FM.accountByOwner(type, owner);
      if (!acc) { CJ.toast("该申请人尚未开户"); return; }
      var rows = FM.ledgerEntries(acc);
      var st = FM.ledgerStats(acc);
      var body = '<div class="acc-sum">' +
        '<div class="it"><div class="k">' + esc(BAL_LABEL) + '</div><div class="v blue">¥' + money(st.balance) + '</div></div>' +
        '<div class="it"><div class="k">' + esc(APPLY_LABEL) + '</div><div class="v" style="font-size:14px">¥' + money(st.apply) + '</div></div>' +
        '<div class="it"><div class="k">' + esc(BACK_LABEL) + ' / 抵扣</div><div class="v green" style="font-size:14px">¥' + money(st.back) + '<small>抵扣 ¥' + money(st.offset) + '</small></div></div>' +
        '<div class="it"><div class="k">开户日期</div><div class="v" style="font-size:13px">' + esc(acc.openDate) + '<small>' + esc(acc.note || "") + '</small></div></div>' +
        '</div>' +
        '<div class="sec" style="border-bottom:none;padding-bottom:0"><div class="sec-title">流水记录<span class="spacer"></span>' +
        '<span class="hint">共 ' + rows.length + ' 笔</span></div>' +
        (rows.length ? '<div class="table-wrap"><table class="table ledger-table" style="min-width:820px"><colgroup>' +
          '<col style="width:88px"><col style="width:96px"><col style="width:118px"><col><col style="width:100px"><col style="width:100px"><col style="width:100px"><col style="width:64px"></colgroup>' +
          '<thead><tr><th class="center">日期</th><th class="center">类型</th><th class="center">单号</th><th class="center">摘要</th>' +
          '<th class="center">增加</th><th class="center">减少</th><th class="center">余额</th><th class="center">操作</th></tr></thead><tbody>' +
          rows.map(function (r) {
            return '<tr><td class="center" style="font-family:var(--mono);font-size:11px">' + esc(r.date) + '</td>' +
              '<td class="center" style="font-size:11.5px">' + esc(r.kindText) + '</td>' +
              '<td class="center" style="font-family:var(--mono);font-size:11px">' + esc(r.docNo) + '</td>' +
              '<td style="font-size:11.5px">' + esc(r.summary) + '</td>' +
              '<td class="center in">' + (r.amount > 0 ? money(r.amount) : "—") + '</td>' +
              '<td class="center out">' + (r.amount < 0 ? money(-r.amount) : "—") + '</td>' +
              '<td class="center bal-cell">' + money(r.balance) + '</td>' +
              '<td class="center">' + (r.refId ? '<span class="link" data-doc="' + esc(r.refId) + '">查看</span>' : '<span class="muted">—</span>') + '</td></tr>';
          }).join("") + '</tbody></table></div>'
          : '<div class="hint-text">暂无流水，' + esc(T.name) + '申请审批通过后自动入账。</div>') +
        '</div>';

      CJ.openDrawer({
        title: esc(acc.owner) + ' · ' + esc(cfg.page),
        width: "min(980px, 92vw)",
        html: body,
        footer: '<button class="btn" data-close="1">关闭</button>' +
          '<button class="btn" id="dExport">导出流水</button>' +
          (acc.status === "normal" ? '<button class="btn btn-danger" id="dFreeze">停用账户</button>' : '<button class="btn btn-primary" id="dUnfreeze">启用账户</button>'),
        onMount: function (root, close) {
          root.querySelectorAll("[data-doc]").forEach(function (b) {
            b.onclick = function () { location.href = cfg.detailFile + "?id=" + encodeURIComponent(b.dataset.doc) + "&mode=view"; };
          });
          root.querySelector("#dExport").onclick = function () {
            var head = ["日期", "类型", "单号", "摘要", "增加（元）", "减少（元）", "余额（元）"];
            var arr = [head].concat(rows.map(function (r) {
              return [r.date, r.kindText, r.docNo, r.summary, r.amount > 0 ? num(r.amount) : "", r.amount < 0 ? -num(r.amount) : "", num(r.balance)];
            }));
            FM.exportRows(arr, "流水记录", acc.owner + "-" + cfg.page + "-" + FM.today() + ".xlsx");
            CJ.toast("流水已导出");
          };
          var fz = root.querySelector("#dFreeze");
          if (fz) fz.onclick = function () {
            CJ.confirm("停用后「" + acc.owner + "」不能再发起新的" + T.name + "申请，已发生的流水保留。确认停用？", function () {
              acc.status = "frozen"; FM.updateAccount(acc); close(); render(); CJ.toast("账户已停用");
            }, "停用");
          };
          var uf = root.querySelector("#dUnfreeze");
          if (uf) uf.onclick = function () {
            acc.status = "normal"; FM.updateAccount(acc); close(); render(); CJ.toast("账户已启用");
          };
        }
      });
    }

    function bind() {
      document.getElementById("btnOpen").onclick = function () { openForm(null); };
      document.getElementById("btnExport").onclick = function () {
        var arr = filtered();
        if (!arr.length) { CJ.toast("暂无数据可导出"); return; }
        var head = ["申请人", "申请部门", BAL_LABEL, APPLY_LABEL, BACK_LABEL, "开户日期", "说明", "状态"];
        var rows2 = [head].concat(arr.map(function (a) {
          var s = FM.ledgerStats(a);
          return [a.owner, a.dept, num(s.balance), num(s.apply), num(s.back), a.openDate, a.note, a.status === "normal" ? "正常" : "已停用"];
        }));
        FM.exportRows(rows2, cfg.page, cfg.page + "-" + FM.today() + ".xlsx");
        CJ.toast("台账已导出");
      };
      document.getElementById("btnQuery").onclick = function () {
        q.owner = document.getElementById("qOwner").value;
        q.dept = document.getElementById("qDept").value;
        q.status = document.getElementById("qStatus").value;
        q.page = 1; render();
      };
      document.getElementById("btnReset").onclick = function () {
        q = { owner: "", dept: "", status: "", page: 1, size: q.size }; render();
      };
      content.querySelectorAll("[data-open]").forEach(function (b) { b.onclick = function () { openDetail(b.dataset.open); }; });
      content.querySelectorAll("[data-edit]").forEach(function (b) {
        b.onclick = function () { openForm(FM.accountByOwner(type, b.dataset.edit)); };
      });
      content.querySelectorAll("[data-freeze]").forEach(function (b) {
        b.onclick = function () {
          var acc = FM.accountByOwner(type, b.dataset.freeze);
          CJ.confirm("停用后「" + acc.owner + "」不能再发起新的" + T.name + "申请，确认停用？", function () {
            acc.status = "frozen"; FM.updateAccount(acc); render(); CJ.toast("账户已停用");
          }, "停用");
        };
      });
      content.querySelectorAll("[data-unfreeze]").forEach(function (b) {
        b.onclick = function () {
          var acc = FM.accountByOwner(type, b.dataset.unfreeze);
          acc.status = "normal"; FM.updateAccount(acc); render(); CJ.toast("账户已启用");
        };
      });
      document.getElementById("pgSize").onchange = function () { q.size = +this.value; q.page = 1; render(); };
      var pre = document.getElementById("pgPrev"), next = document.getElementById("pgNext");
      if (pre) pre.onclick = function () { if (q.page > 1) { q.page--; render(); } };
      if (next) next.onclick = function () { q.page++; render(); };
      content.querySelectorAll("[data-page]").forEach(function (p) {
        p.onclick = function () { q.page = +p.dataset.page; render(); };
      });
    }

    render();
    if (AUTO_OWNER && FM.accountByOwner(type, AUTO_OWNER)) {
      setTimeout(function () { openDetail(AUTO_OWNER); }, 260);
    }
  };
})();