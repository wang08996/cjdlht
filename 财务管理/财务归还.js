/* =============================================================
   财务管理 · 备用金归还 / 借款归还（归还单，走 OA 审批）
   用法：FMRenderReturn({ type:'advance', page:'备用金归还', detailFile, listFile })
   参数：?id=申请单号&rid=归还单号&mode=new|edit|view
   ============================================================= */
(function () {
  "use strict";

  var esc = FM.esc, money = FM.money, num = FM.num;

  window.FMRenderReturn = function (cfg) {
    var type = cfg.type, T = FM.TYPES[type];
    var content = CJ.init({ module: cfg.module || "财务管理", page: cfg.page });
    var params = new URLSearchParams(location.search);
    var ID = params.get("id") || "";
    var RID = params.get("rid") || "";
    var doc = ID ? FM.byId(type, ID) : null;

    if (!doc) {
      content.innerHTML = '<div class="card"><div class="empty" style="padding:60px 0"><p>未找到对应的' + esc(T.doc) + '单据</p>' +
        '<p class="hint-text">请从' + esc(T.doc) + '列表进入归还</p></div></div>';
      return;
    }

    var ret = RID ? FM.returnById(doc, RID) : null;
    if (RID && !ret) {
      content.innerHTML = '<div class="card"><div class="empty" style="padding:60px 0"><p>未找到归还单「' + esc(RID) + '」</p></div></div>';
      return;
    }

    var st = FM.statusKey(doc);
    var allowed = ["approved", "partial"].indexOf(st) > -1;
    var MODE = params.get("mode") || (ret ? "view" : "new");
    if (MODE === "new" && !allowed) MODE = "view";
    if (ret && MODE === "edit" && ["draft", "rejected", "withdrawn"].indexOf(ret.status) < 0) MODE = "view";
    var EDIT = MODE === "new" || MODE === "edit";

    var FORM = ret ? {
      date: ret.applyDate || ret.date, company: ret.company,
      amount: num(ret.amount), payeeName: ret.payeeName, account: ret.account,
      bank: ret.bank, note: ret.note || ""
    } : {
      date: FM.today(), company: doc.payCompany,
      amount: Math.max(0, FM.unpaid(doc) - FM.pendingReturnAmount(doc)),
      payeeName: doc.payeeName, account: doc.payeeAccount, bank: doc.payeeBank, note: ""
    };

    function tag(t, cls) { return '<span class="tag ' + cls + '">' + esc(t) + '</span>'; }
    function statusTag(d) { var s = FM.statusOf(d); return tag(s.text, s.cls); }
    function retTag(r) { var s = FM.returnStatusOf(r); return tag(s.text, s.cls); }
    function optList(arr, sel, ph) {
      return '<option value="">' + ph + '</option>' + arr.map(function (v) {
        return '<option value="' + esc(v) + '"' + (sel === v ? " selected" : "") + '>' + esc(v) + '</option>';
      }).join("");
    }
    function field(label, id, inner, req, hint) {
      return '<div class="field"><label>' + (req ? '<span class="req">*</span> ' : '') + esc(label) + '</label>' + inner +
        (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>';
    }
    function kv(k, v, mono) {
      return '<div class="kv"><div class="k">' + esc(k) + '</div><div class="v' + (mono ? " mono" : "") + '">' +
        (v === "" || v === null || v === undefined ? '<span class="muted">—</span>' : esc(v)) + '</div></div>';
    }

    function head() {
      var acts = '<button class="btn" id="btnBack">返回</button>';
      if (EDIT) {
        acts = '<button class="btn" id="btnBack">返回</button><button class="btn" id="btnCancel">取消</button>' +
          '<button class="btn" id="btnDraft">' + (ret && ret.status === "rejected" ? "保存修改" : "保存草稿") + '</button>' +
          '<button class="btn btn-primary" id="btnSubmit">' + (ret && ret.status === "rejected" ? "重新提交" : "提交审批") + '</button>';
      } else if (ret) {
        var rs = ret.status;
        if (rs === "draft" || rs === "withdrawn") {
          acts += '<button class="btn" id="btnEdit">修改</button><button class="btn btn-primary" id="btnSubmit">提交审批</button>' +
            '<button class="btn btn-danger" id="btnDel">删除</button>';
        } else if (rs === "pending" || rs === "reviewing") {
          acts += '<button class="btn btn-primary" id="btnSim">模拟审批结果</button><button class="btn" id="btnWithdraw">撤回</button>';
        } else if (rs === "rejected") {
          acts += '<button class="btn" id="btnEdit">修改</button><button class="btn btn-primary" id="btnSubmit">重新提交</button>' +
            '<button class="btn btn-danger" id="btnDel">删除</button>';
        }
        acts += '<button class="btn" id="btnPrint">打印</button>';
      }
      var title = ret ? "归还单 " + ret.id : "发起归还";
      var sub = ret ? retTag(ret) : (allowed ? "" : "");
      return '<div class="pg-head"><div>' +
        '<div class="bc">财务管理 / <b>' + esc(cfg.page) + '</b>' + (ret ? ' / <b>' + esc(ret.id) + '</b>' : '') + '</div>' +
        '<h1>' + esc(title) + ' ' + sub + '</h1>' +
        '<div class="desc">' + esc(T.doc) + ' ' + esc(doc.id) + ' · 申请人 ' + esc(doc.applicant) + ' · ' + esc(T.amountLabel) + ' ¥' + money(doc.amount) +
        ' · 已归还 ¥' + money(FM.returned(doc)) + ' · 未还 ¥' + money(FM.unpaid(doc)) +
        (FM.pendingReturnAmount(doc) ? '（另有 ¥' + money(FM.pendingReturnAmount(doc)) + ' 审批中）' : '') + '</div></div>' +
        '<div class="acts">' + acts + '</div></div>';
    }

    function summary() {
      return '<div class="sum five">' +
        '<div class="it"><div class="k">申请人 / 部门</div><div class="v" style="font-family:var(--font);font-size:12.5px">' + esc(doc.applicant) + '<small>' + esc(doc.dept) + '</small></div></div>' +
        '<div class="it"><div class="k">' + esc(T.amountLabel) + '</div><div class="v">¥' + money(doc.amount) + '</div></div>' +
        '<div class="it"><div class="k">已归还</div><div class="v green">¥' + money(FM.returned(doc)) + '</div></div>' +
        '<div class="it"><div class="k">未还余额</div><div class="v" style="color:#d64545">¥' + money(FM.unpaid(doc)) + '</div></div>' +
        '<div class="it"><div class="k">审批中归还</div><div class="v orange">¥' + money(FM.pendingReturnAmount(doc)) + '</div></div>' +
        '</div>';
    }

    function editBody() {
      return '<div class="sec"><div class="sec-title">归还信息<span class="spacer"></span>' +
        '<span class="hint">提交后进入 OA 审批，审批通过才冲减余额；单次不超过未还余额</span></div>' +
        '<div class="form-grid">' +
        field("归还日期", "rDate", '<input type="date" id="rDate" value="' + esc(FORM.date) + '">', true) +
        field("归还公司", "rCompany", '<select id="rCompany">' + optList(FM.COMPANIES, FORM.company, "请选择归还公司") + '</select>', true) +
        field("归还金额", "rAmount", '<input type="number" id="rAmount" min="0" step="0.01" value="' + (FORM.amount ? num(FORM.amount).toFixed(2) : "0.00") + '" placeholder="0.00">', true,
          "本次最多可归还 ¥" + money(Math.max(0, FM.unpaid(doc) - pendingOthers()))) +
        field("金额大写", "rWords", '<div class="money-word" id="rWords">' + esc(FM.amountInWords(FORM.amount) || "—") + '</div>') +
        field("归还户名", "rPayee", '<input id="rPayee" value="' + esc(FORM.payeeName) + '" placeholder="归还人 / 单位名称">', true) +
        field("归还账号", "rAccount", '<input id="rAccount" value="' + esc(FORM.account) + '" placeholder="银行账号">', true) +
        field("开户行", "rBank", '<input id="rBank" value="' + esc(FORM.bank) + '" placeholder="开户行全称">', true) +
        field("备注", "rNote", '<input id="rNote" value="' + esc(FORM.note) + '" placeholder="如：项目结算后部分归还">', false) +
        '</div>' +
        '<div class="warn-row">归还审批节点：部门负责人审核 → 财务经理审核 → 出纳确认收款 → 归档。审批通过后单据状态与' + esc(T.ledger) + '余额同步回写。</div>' +
        '</div>';
    }

    function pendingOthers() {
      return (doc.returns || []).filter(function (r) {
        return r.id !== (ret ? ret.id : "") && (r.status === "pending" || r.status === "reviewing");
      }).reduce(function (a, r) { return a + num(r.amount); }, 0);
    }

    function viewBody() {
      if (!ret) {
        return '<div class="sec"><div class="warn-row" style="margin:0">' + esc(T.name) + '尚未审批完成或已全部归还，当前不可发起归还。' +
          (st === "returned" ? '该单据已全部归还。' : '请等待审批通过后再归还。') + '</div></div>' + returnsTable();
      }
      var h = '<div class="sec"><div class="sec-title">归还信息<span class="spacer"></span><span class="hint">归还单号 ' + esc(ret.id) + '</span></div>' +
        '<div class="kv-grid">' +
        kv("归还单号", ret.id, true) + kv("状态", FM.returnStatusOf(ret).text) +
        kv("申请人", ret.applicant) + kv("申请部门", ret.dept) +
        kv("申请日期", ret.applyDate || ret.date) + kv("归还公司", ret.company) +
        kv("归还金额", "¥" + money(ret.amount)) + kv("金额大写", FM.amountInWords(ret.amount)) +
        kv("归还户名", ret.payeeName) + kv("归还账号", ret.account, true) + kv("开户行", ret.bank) +
        kv("创建人 / 创建时间", (ret.creator || ret.applicant) + " · " + (ret.createdAt || "")) +
        '<div class="kv full"><div class="k">备注</div><div class="v">' + (ret.note ? esc(ret.note) : '<span class="muted">—</span>') + '</div></div>' +
        '</div></div>';
      h += flowHtml(ret);
      h += approvalTable(ret);
      h += logTable(ret);
      h += returnsTable();
      return h;
    }

    function flowHtml(r) {
      var status = r.status;
      var idx = { draft: -1, withdrawn: -1, pending: 1, reviewing: 2, rejected: 1, approved: 5 }[status];
      var rejectedNode = "";
      (r.approvals || []).forEach(function (a) { if (a.action === "驳回") rejectedNode = a.node; });
      return '<div class="sec"><div class="sec-title">审批流程<span class="spacer"></span><span class="hint">节点由流程中心配置</span></div>' +
        '<div class="flow">' + FM.RETURN_NODES.map(function (n, i) {
          var cls = i < idx ? "done" : (i === idx ? "cur" : "");
          if (rejectedNode === n) cls = "reject";
          var meta = "";
          var rec = (r.approvals || []).filter(function (a) { return a.node === n; }).pop();
          if (rec) meta = esc(rec.handler) + " · " + esc(String(rec.time).slice(5, 16));
          else if (i === idx && r.currentApprover && r.currentApprover !== "—") meta = "待 " + esc(r.currentApprover);
          return '<div class="flow-node ' + cls + '"><span class="dot"></span><div class="nm">' + esc(n) + '</div><div class="meta">' + meta + '</div></div>';
        }).join("") + '</div></div>';
    }

    function approvalTable(r) {
      var arr = (r.approvals || []).slice().reverse();
      if (!arr.length) return '<div class="sec"><div class="sec-title">审批记录</div><div class="hint-text">尚无审批记录，提交后生成。</div></div>';
      return '<div class="sec"><div class="sec-title">审批记录<span class="spacer"></span><span class="hint">共 ' + arr.length + ' 条</span></div>' +
        '<div class="approval"><table><thead><tr><th style="width:20%">审批节点</th><th style="width:14%">审批人</th>' +
        '<th style="width:10%">结果</th><th style="width:16%">时间</th><th>意见</th></tr></thead><tbody>' +
        arr.map(function (a) {
          var cls = a.action === "驳回" ? "rej" : "";
          return '<tr class="' + cls + '"><td>' + esc(a.node) + '</td><td>' + esc(a.handler) + '</td>' +
            '<td>' + esc(a.action) + '</td><td style="font-family:var(--mono);font-size:11.5px">' + esc(a.time) + '</td>' +
            '<td>' + esc(a.comment || "—") + '</td></tr>';
        }).join("") + '</tbody></table></div></div>';
    }

    function logTable(r) {
      var arr = (r.logs || []).slice().reverse();
      if (!arr.length) return "";
      return '<div class="sec"><div class="sec-title">操作日志</div><div class="timeline">' +
        arr.map(function (l) {
          return '<div class="tl-item ok"><div class="t">' + esc(l.time) + ' · ' + esc(l.user) + '</div><div class="c">' + esc(l.action) + '</div></div>';
        }).join("") + '</div></div>';
    }

    function returnsTable() {
      var arr = FM.returnsOf(doc);
      var h = '<div class="sec"><div class="sec-title">全部归还记录<span class="spacer"></span>' +
        '<span class="hint">共 ' + arr.length + ' 笔 · 已通过 ¥' + money(FM.returned(doc)) + '</span></div>';
      if (!arr.length) return h + '<div class="hint-text">暂无归还记录</div></div>';
      return h + '<div class="approval"><table><thead><tr><th style="width:14%">归还单号</th><th style="width:11%">申请日期</th>' +
        '<th style="width:12%">归还金额</th><th style="width:9%">状态</th><th style="width:11%">当前审批人</th>' +
        '<th style="width:14%">归还户名</th><th>备注</th><th style="width:9%">操作</th></tr></thead><tbody>' +
        arr.map(function (r) {
          return '<tr><td style="font-family:var(--mono);font-size:11.5px">' + esc(r.id) + '</td><td>' + esc(r.applyDate || r.date) + '</td>' +
            '<td style="font-family:var(--mono);color:#d64545">¥' + money(r.amount) + '</td><td>' + retTag(r) + '</td>' +
            '<td style="font-size:11.5px">' + esc(r.currentApprover || "—") + '</td>' +
            '<td>' + esc(r.payeeName) + '</td><td>' + esc(r.note || "—") + '</td>' +
            '<td><span class="plink" data-goret="' + esc(r.id) + '">查看</span></td></tr>';
        }).join("") + '</tbody></table></div></div>';
    }

    function render() {
      content.innerHTML = '<div class="card flush">' + head() + summary() + (EDIT ? editBody() : viewBody()) + '</div>';
      bind();
    }

    function mark(errs) {
      errs.forEach(function (e) {
        var el = document.getElementById(e.id);
        if (el) { el.style.borderColor = "#d64545"; el.oninput = el.onchange = function () { el.style.borderColor = ""; }; }
      });
    }

    function collect() {
      return {
        date: document.getElementById("rDate").value,
        company: document.getElementById("rCompany").value,
        amount: num(document.getElementById("rAmount").value),
        payeeName: document.getElementById("rPayee").value.trim(),
        account: document.getElementById("rAccount").value.trim(),
        bank: document.getElementById("rBank").value.trim(),
        note: document.getElementById("rNote").value.trim()
      };
    }

    function persist(submit) {
      var data = collect();
      var errs = FM.validateReturn(doc, data, ret ? ret.id : "");
      if (errs.length) { mark(errs); CJ.toast(errs[0].msg); return false; }
      var target = ret || FM.newReturn(doc);
      target.applyDate = data.date;
      target.date = data.date;
      target.company = data.company;
      target.amount = data.amount;
      target.payeeName = data.payeeName;
      target.account = data.account;
      target.bank = data.bank;
      target.note = data.note;
      if (!ret) target.logs.push({ time: FM.now(), user: target.creator, action: "填写归还信息" });
      FM.saveReturn(doc, target);
      if (submit) {
        if (["draft", "rejected", "withdrawn"].indexOf(target.status) < 0) { CJ.toast("当前状态不可提交"); return false; }
        FM.submitReturn(doc, target);
        CJ.toast("已提交审批，等待部门负责人审核");
      } else {
        CJ.toast(target.status === "rejected" ? "修改已保存，可重新提交审批" : "已保存草稿，可稍后提交审批");
      }
      setTimeout(function () { location.href = cfg.listFile + "?tab=mine"; }, 420);
      return true;
    }

    function openApprove() {
      CJ.openModal({
        title: "模拟审批结果",
        width: "520px",
        html: '<div class="warn-row">原型不做真实流程，直接录入本节点结果：通过推进到下一节点，驳回需填写意见。</div>' +
          '<div class="field"><label>当前节点</label><input value="' + esc(ret.currentNode + "（" + (ret.currentApprover || "—") + "）") + '" readonly class="ro"></div>' +
          '<div class="field" style="margin-top:12px"><label>审批意见</label><textarea id="apComment" placeholder="通过可不填；驳回必填"></textarea></div>',
        footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-danger" id="apRej">驳回</button><button class="btn btn-primary" id="apPass">通过</button>',
        onMount: function (root, close) {
          root.querySelector("#apPass").onclick = function () {
            var c = root.querySelector("#apComment").value.trim();
            close();
            FM.approveReturn(doc, ret, true, c);
            CJ.toast("审批已通过"); setTimeout(function () { location.reload(); }, 350);
          };
          root.querySelector("#apRej").onclick = function () {
            var c = root.querySelector("#apComment").value.trim();
            if (!c) { CJ.toast("驳回须填写审批意见"); return; }
            close();
            FM.approveReturn(doc, ret, false, c);
            CJ.toast("已驳回"); setTimeout(function () { location.reload(); }, 350);
          };
        }
      });
    }

    function bind() {
      var back = document.getElementById("btnBack");
      if (back) back.onclick = function () { location.href = cfg.listFile + "?tab=mine"; };
      var cancel = document.getElementById("btnCancel");
      if (cancel) cancel.onclick = function () { location.href = cfg.listFile + "?tab=mine"; };
      var draft = document.getElementById("btnDraft");
      if (draft) draft.onclick = function () { persist(false); };
      var submit = document.getElementById("btnSubmit");
      if (submit) submit.onclick = function () {
        var errs = FM.validateReturn(doc, collect(), ret ? ret.id : "");
        if (errs.length) { mark(errs); CJ.toast(errs[0].msg); return; }
        CJ.confirm("确认提交归还申请？提交后进入 OA 审批，审批通过才冲减余额。", function () { persist(true); }, "提交审批");
      };
      var amt = document.getElementById("rAmount");
      if (amt) amt.oninput = function () { document.getElementById("rWords").textContent = this.value === "" ? "—" : FM.amountInWords(this.value); };

      var ed = document.getElementById("btnEdit");
      if (ed) ed.onclick = function () {
        location.href = location.pathname + "?id=" + encodeURIComponent(doc.id) + "&rid=" + encodeURIComponent(ret.id) + "&mode=edit";
      };
      var sim = document.getElementById("btnSim");
      if (sim) sim.onclick = openApprove;
      var wd = document.getElementById("btnWithdraw");
      if (wd) wd.onclick = function () {
        CJ.confirm("确认撤回归还申请「" + ret.id + "」？", function () {
          FM.withdrawReturn(doc, ret); CJ.toast("已撤回"); setTimeout(function () { location.reload(); }, 300);
        }, "撤回");
      };
      var del = document.getElementById("btnDel");
      if (del) del.onclick = function () {
        CJ.confirm("确认删除归还申请「" + ret.id + "」？", function () {
          FM.removeReturn(doc, ret.id); CJ.toast("已删除");
          setTimeout(function () { location.href = cfg.listFile + "?tab=mine"; }, 300);
        }, "删除");
      };
      var pr = document.getElementById("btnPrint");
      if (pr) pr.onclick = function () { window.print(); };
      content.querySelectorAll("[data-goret]").forEach(function (b) {
        b.onclick = function () {
          if (ret && b.dataset.goret === ret.id) return;
          location.href = location.pathname + "?id=" + encodeURIComponent(doc.id) + "&rid=" + encodeURIComponent(b.dataset.goret) + "&mode=view";
        };
      });
    }

    render();
  };
})();