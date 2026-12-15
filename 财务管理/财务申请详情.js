/* =============================================================
   财务管理 · 备用金申请 / 借款申请 详情（新建 / 修改 / 查看）
   用法：FMRenderDetail({ type:'advance', page:'备用金申请', ... })
   ============================================================= */
(function () {
  "use strict";

  var esc = FM.esc, money = FM.money, num = FM.num;

  window.FMRenderDetail = function (cfg) {
    var type = cfg.type, T = FM.TYPES[type];
    var content = CJ.init({ module: cfg.module || "财务管理", page: cfg.page });
    var params = new URLSearchParams(location.search);
    var ID = params.get("id") || "";
    var MODE = params.get("mode") || (ID ? "view" : "new");
    var doc = ID ? FM.byId(type, ID) : null;
    if (ID && !doc) {
      content.innerHTML = '<div class="card"><div class="empty" style="padding:60px 0"><p>单据不存在或已删除</p><p class="hint-text">请返回列表重新选择</p></div></div>';
      return;
    }
    if (MODE === "edit" && doc && !FM.canEdit(doc)) MODE = "view";
    if (MODE === "new") doc = FM.newDoc(type);

    var FORM = FM.clone(doc);
    if (!FORM.attachments) FORM.attachments = [];
    var ATTACH = FORM.attachments.slice();

    /* ---------------- 小件 ---------------- */
    function tag(t, cls) { return '<span class="tag ' + cls + '">' + esc(t) + '</span>'; }
    function val(v) { return v === undefined || v === null || v === "" ? '<span class="muted">—</span>' : esc(v); }
    function vv(v) { return v === undefined || v === null ? "" : String(v); }
    function kv(k, v, cls) { return '<div class="kv' + (cls ? " " + cls : "") + '"><div class="k">' + esc(k) + '</div><div class="v' + (cls === "mono" ? " mono" : "") + '">' + v + '</div></div>'; }
    function statusTag(d) { var s = FM.statusOf(d); return tag(s.text, s.cls); }
    function empOptions(sel) {
      return FM.EMPLOYEES.map(function (e) {
        return '<option value="' + esc(e.name) + '"' + (sel === e.name ? " selected" : "") + '>' + esc(e.name) + '（' + esc(e.dept) + '）</option>';
      }).join("");
    }
    function optList(arr, sel, ph) {
      return '<option value="">' + ph + '</option>' + arr.map(function (v) {
        return '<option value="' + esc(v) + '"' + (sel === v ? " selected" : "") + '>' + esc(v) + '</option>';
      }).join("");
    }
    function companyOptions(sel) { return optList(FM.COMPANIES, sel, "请选择付款公司"); }
    function deptOptions(sel) { return optList(FM.DEPTS, sel, "请选择部门"); }

    /* ---------------- 头部 ---------------- */
    function head() {
      var title = MODE === "new" ? "新增" + T.doc : (MODE === "edit" ? "修改" + T.doc : T.doc + "详情");
      var acts = "";
      if (MODE === "view") {
        acts += '<button class="btn" id="btnBack">返回列表</button>';
        var st = FM.statusKey(FORM);
        if (["draft", "withdrawn", "rejected"].indexOf(st) > -1) {
          acts += '<button class="btn" id="btnEdit">修改</button>' +
            '<button class="btn btn-primary" id="btnSubmit2">' + (st === "rejected" ? "重新提交" : "提交审批") + '</button>' +
            '<button class="btn btn-danger" id="btnDel">删除</button>';
        }
        if (["pending", "reviewing"].indexOf(st) > -1) {
          acts += '<button class="btn btn-primary" id="btnSim">模拟审批结果</button><button class="btn" id="btnWithdraw">撤回</button>';
        }
        if (["approved", "partial"].indexOf(st) > -1) {
          acts += '<button class="btn btn-primary" id="btnReturn">' + T.name + '归还</button>';
        }
        acts += '<button class="btn" id="btnPrint">打印</button>';
      } else {
        acts += '<button class="btn" id="btnCancel">取消</button>' +
          '<button class="btn" id="btnDraft">保存草稿</button>' +
          '<button class="btn btn-primary" id="btnSubmit">提交审批</button>';
      }
      return '<div class="pg-head"><div>' +
        '<div class="bc">财务管理 / <b>' + esc(cfg.page) + '</b>' + (FORM.id && ID ? ' / <b>' + esc(FORM.id) + '</b>' : '') + '</div>' +
        '<h1>' + esc(title) + ' ' + (ID ? statusTag(FORM) : tag("待提交", "tag-gray")) + '</h1>' +
        '<div class="desc">' + (ID
          ? '申请单号 ' + esc(FORM.id) + ' · 申请人 ' + esc(FORM.applicant) + ' · 申请日期 ' + esc(FORM.applyDate) +
            (FORM.paidAt ? ' · 付款时间 ' + esc(FORM.paidAt) : '')
          : '保存草稿可稍后继续填写；提交后进入「部门负责人 → 财务经理 → 出纳付款」审批，通过后自动计入' + esc(T.ledger) + '。') +
        '</div></div><div class="acts">' + acts + '</div></div>';
    }

    function sum() {
      return '<div class="sum">' +
        '<div class="it"><div class="k">' + esc(T.amountLabel) + '</div><div class="v">¥' + money(FORM.amount || 0) + '</div></div>' +
        '<div class="it"><div class="k">累计已归还</div><div class="v green">¥' + money(FM.returned(FORM)) +
        (FM.pendingReturnAmount(FORM) ? '<small>审批中 ¥' + money(FM.pendingReturnAmount(FORM)) + '</small>' : '') + '</div></div>' +
        '<div class="it"><div class="k">未还余额</div><div class="v" style="color:#d64545">¥' + money(FM.unpaid(FORM)) + '</div></div>' +
        '<div class="it"><div class="k">当前审批人</div><div class="v" style="font-family:var(--font);font-size:12.5px">' + esc(FORM.currentApprover || "—") +
        '<small>' + esc(FORM.currentNode || "") + '</small></div></div>' +
        '</div>';
    }

    /* ---------------- 查看态 ---------------- */
    function viewBody() {
      var h = '<div class="sec"><div class="sec-title">申请信息<span class="spacer"></span><span class="hint">' + esc(T.doc) + '</span></div>' +
        '<div class="kv-grid">' +
        kv("申请编号", val(FORM.id)) +
        kv("状态", statusTag(FORM)) +
        kv("申请人", val(FORM.applicant)) +
        kv("申请人部门", val(FORM.dept)) +
        kv("申请日期", val(FORM.applyDate)) +
        kv("付款公司", val(FORM.payCompany)) +
        kv(T.amountLabel, '<b style="color:#d64545;font-family:var(--mono)">¥' + money(FORM.amount || 0) + '</b>') +
        kv("金额大写", val(FM.amountInWords(FORM.amount))) +
        kv("创建人 / 时间", val(FORM.creator) + ' <span class="muted">' + val(FORM.createdAt) + '</span>') +
        kv("收款人名称", val(FORM.payeeName)) +
        kv("收款人账号", val(FORM.payeeAccount), "mono") +
        kv("收款人开户行", val(FORM.payeeBank)) +
        kv(T.purposeLabel, val(FORM.purpose), "full") +
        '</div></div>';

      h += '<div class="sec"><div class="sec-title">附件<span class="spacer"></span><span class="hint">共 ' + ATTACH.length + ' 个</span></div>' +
        (ATTACH.length ? '<div class="files">' + ATTACH.map(function (f) {
          return '<div class="filechip"><span class="ft">' + esc(f.type || "附件") + '</span><span>' + esc(f.name) + '</span>' +
            '<span class="link" data-preview="' + esc(f.name) + '">预览</span>' +
            '<span class="link" data-download="' + esc(f.name) + '">下载</span></div>';
        }).join("") + '</div>' : '<div class="hint-text">暂无附件</div>') + '</div>';

      /* 台账 */
      var acc = FM.accountByOwner(type, FORM.applicant);
      h += '<div class="sec"><div class="sec-title">' + esc(T.ledger) + '<span class="spacer"></span>' +
        (acc ? '<span class="link" data-ledger="' + esc(FORM.applicant) + '">查看台账明细 ›</span>' : '') + '</div>';
      if (acc) {
        var st = FM.ledgerStats(acc);
        h += '<div class="acc-sum" style="padding:0;border:0;background:transparent">' +
          '<div class="it"><div class="k">账户状态</div><div class="v" style="font-size:13px">' + (acc.status === "normal" ? tag("正常", "tag-green") : tag("已停用", "tag-gray")) + '</div></div>' +
          '<div class="it"><div class="k">当前余额</div><div class="v blue">¥' + money(st.balance) + '</div></div>' +
          '<div class="it"><div class="k">累计' + esc(T.name) + '</div><div class="v" style="font-size:14px">¥' + money(st.apply) + '</div></div>' +
          '<div class="it"><div class="k">累计归还 / 冲减</div><div class="v green" style="font-size:14px">¥' + money(st.back) + '<small>抵扣 ¥' + money(st.offset) + '</small></div></div>' +
          '</div>';
      } else {
        h += '<div class="warn-row">申请人「' + esc(FORM.applicant) + '」尚未开立' + esc(T.ledger) + '账户，付款后余额无法入账。请到「财务管理 → ' + esc(T.ledger) + '」开户后再付款。</div>';
      }
      h += '</div>';

      /* 归还记录 */
      var rets = FM.returnsOf(FORM);
      h += '<div class="sec" id="secReturns"><div class="sec-title">归还记录<span class="spacer"></span><span class="hint">已通过 ' + money(FM.returned(FORM)) + ' 元' +
        (FM.pendingReturnAmount(FORM) ? ' · 审批中 ' + money(FM.pendingReturnAmount(FORM)) + ' 元' : '') + '</span></div>';
      if (rets.length) {
        h += '<div class="approval"><table><thead><tr><th style="width:13%">归还单号</th><th style="width:11%">申请日期</th><th style="width:12%">归还金额</th>' +
          '<th style="width:9%">状态</th><th style="width:10%">当前审批人</th><th style="width:14%">归还户名</th><th>摘要</th><th style="width:8%">操作</th></tr></thead><tbody>' +
          rets.map(function (r) {
            var rs = FM.returnStatusOf(r);
            return '<tr><td style="font-family:var(--mono);font-size:11.5px">' + esc(r.id) + '</td><td>' + esc(r.applyDate || r.date) + '</td>' +
              '<td style="font-family:var(--mono);color:#d64545">¥' + money(r.amount) + '</td>' +
              '<td><span class="tag ' + rs.cls + '">' + esc(rs.text) + '</span></td>' +
              '<td style="font-size:11.5px">' + esc(r.currentApprover || "—") + '</td>' +
              '<td>' + esc(r.payeeName) + '</td><td>' + esc(r.note || "—") + '</td>' +
              '<td><span class="plink" data-goret="' + esc(r.id) + '">查看</span></td></tr>';
          }).join("") + '</tbody></table></div>';
      } else {
        h += '<div class="hint-text">尚未归还。通过审批后可在此发起归还，归还须经 OA 审批，审批通过后冲减余额。</div>';
      }
      h += '</div>';

      /* 审批流程 */
      h += '<div class="sec"><div class="sec-title">审批流程<span class="spacer"></span><span class="hint">节点由流程中心配置</span></div>' + flowHtml() + approvalTable() + '</div>';

      /* 日志 */
      h += '<div class="sec"><div class="sec-title">操作日志</div><div class="tl">' +
        (FORM.logs || []).slice().reverse().map(function (l) {
          return '<div class="tl-item ok"><div class="t">' + esc(l.time) + ' · ' + esc(l.user) + '</div><div class="c">' + esc(l.action) + '</div></div>';
        }).join("") + '</div></div>';
      return h;
    }

    function flowHtml() {
      var st = FM.statusKey(FORM);
      var idx = { draft: -1, withdrawn: -1, pending: 1, reviewing: 2, rejected: 1, approved: 5, partial: 5, returned: 5 }[st];
      var rejectedNode = "";
      (FORM.approvals || []).forEach(function (a) { if (a.action === "驳回") rejectedNode = a.node; });
      var nodes = FM.NODES;
      return '<div class="flow">' + nodes.map(function (n, i) {
        var cls = "";
        if (idx > i) cls = "done";
        if (idx === i) cls = "cur";
        if (rejectedNode && n === rejectedNode) cls = "rej";
        var rec = (FORM.approvals || []).filter(function (a) { return a.node === n; }).pop();
        var meta = rec ? esc(rec.handler) + '<br>' + esc(String(rec.time).slice(5, 16)) : (i === 0 && st === "draft" ? "待提交" : "—");
        return '<div class="flow-node ' + cls + '"><span class="dot"></span><div class="nm">' + esc(n) + '</div><div class="meta">' + meta + '</div></div>';
      }).join("") + '</div>';
    }

    function approvalTable() {
      var arr = (FORM.approvals || []).slice();
      if (!arr.length) return '<div class="hint-text" style="margin-top:10px">尚无审批记录，提交后生成。</div>';
      return '<div class="approval" style="margin-top:10px"><table><thead><tr><th style="width:22%">审批节点</th><th style="width:16%">审批人</th>' +
        '<th style="width:12%">结果</th><th style="width:18%">时间</th><th>意见</th></tr></thead><tbody>' +
        arr.map(function (a) {
          var cls = a.action === "驳回" ? "rej" : (a.action === "通过" || a.action === "付款完成" ? "pass" : "");
          return '<tr><td>' + esc(a.node) + '</td><td>' + esc(a.handler) + '</td>' +
            '<td class="' + cls + '">' + esc(a.action) + '</td><td>' + esc(a.time) + '</td><td>' + esc(a.comment || "—") + '</td></tr>';
        }).join("") + '</tbody></table></div>';
    }

    /* ---------------- 表单 ---------------- */
    function field(label, id, inner, req, hint, span) {
      return '<div class="field' + (span ? " full" : "") + '"><label' + (req ? ' class="req-label"' : '') + '>' +
        (req ? '<span class="req">*</span> ' : '') + esc(label) + '</label>' + inner +
        (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>';
    }

    function formBody() {
      var ro = ' class="ro" readonly';
      var h = '<div class="sec"><div class="sec-title">申请信息<span class="spacer"></span><span class="hint">带 <span class="req">*</span> 为必填</span></div>' +
        '<div class="form-grid">' +
        field("申请编号", "fId", '<input id="fId" value="' + esc(FORM.id) + '"' + ro + '>', false, "提交后不可修改") +
        field("状态", "fStatusText", '<input id="fStatusText" value="' + esc(FM.statusOf(FORM).text) + '"' + ro + '>') +
        field("申请人", "fApplicant", '<select id="fApplicant">' + empOptions(FORM.applicant) + '</select>', true) +
        field("申请人部门", "fDept", '<select id="fDept">' + deptOptions(FORM.dept) + '</select>', true) +
        field("申请日期", "fDate", '<input type="date" id="fDate" value="' + esc(FORM.applyDate) + '">', true) +
        field("付款公司", "fCompany", '<select id="fCompany">' + companyOptions(FORM.payCompany) + '</select>', true) +
        field(T.amountLabel, "fAmount", '<input type="number" id="fAmount" min="0" step="0.01" value="' + esc(FORM.amount) + '" placeholder="0.00">', true, "单笔上限 1,000,000.00 元") +
        field("金额大写", "fWords", '<div class="money-word" id="fWords">' + esc(FM.amountInWords(FORM.amount) || "—") + '</div>', false, "按金额自动生成") +
        field("收款人名称", "fPayee", '<input id="fPayee" list="payeeList" value="' + esc(FORM.payeeName) + '" placeholder="选择或输入收款人">' +
          '<datalist id="payeeList">' + FM.EMPLOYEES.map(function (e) { return '<option value="' + esc(e.name) + '">'; }).join("") + '</datalist>', true, "可从员工或往来单位中选择") +
        field("收款人账号", "fAccount", '<input id="fAccount" value="' + esc(FORM.payeeAccount) + '" placeholder="银行账号">', true) +
        field("收款人开户行", "fBank", '<input id="fBank" value="' + esc(FORM.payeeBank) + '" placeholder="开户行全称">', true) +
        field(T.purposeLabel, "fPurpose", '<textarea id="fPurpose" placeholder="请输入' + esc(T.purposeLabel) + '，如用途、使用范围、预计归还时间">' + esc(FORM.purpose) + '</textarea>', true, "", true) +
        '</div></div>';

      h += '<div class="sec"><div class="sec-title">附件</div>' +
        '<div class="upload-zone" id="upZone">点击选择文件，或把文件拖到此处<br><b>支持 pdf / doc / xls / jpg / png，单个不超过 10MB</b></div>' +
        '<input type="file" id="fFiles" multiple style="display:none">' +
        '<div class="files" id="fileList"></div></div>';
      return h;
    }

    function paintFiles() {
      var box = document.getElementById("fileList");
      if (!box) return;
      box.innerHTML = ATTACH.length ? ATTACH.map(function (f, i) {
        return '<div class="filechip"><span class="ft">' + esc(f.type || "附件") + '</span><span>' + esc(f.name) + '</span>' +
          '<span class="rm" data-rm="' + i + '">删除</span></div>';
      }).join("") : '<div class="hint-text">暂无附件</div>';
      box.querySelectorAll("[data-rm]").forEach(function (b) {
        b.onclick = function () { ATTACH.splice(+b.dataset.rm, 1); paintFiles(); };
      });
    }

    /* ---------------- 校验标记 ---------------- */
    function mark(errs) {
      errs.forEach(function (e) {
        var el = document.getElementById(e.id);
        if (el) {
          el.style.borderColor = "#d64545";
          el.oninput = el.onchange = function () { el.style.borderColor = ""; };
        }
      });
      if (errs.length) {
        var el = document.getElementById(errs[0].id);
        if (el && el.scrollIntoView) el.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    }

    function collect() {
      function v(id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; }
      var o = FM.clone(FORM);
      o.applicant = v("fApplicant");
      o.dept = v("fDept");
      o.applyDate = v("fDate");
      o.payCompany = v("fCompany");
      o.amount = v("fAmount") === "" ? "" : num(v("fAmount"));
      o.payeeName = v("fPayee");
      o.payeeAccount = v("fAccount");
      o.payeeBank = v("fBank");
      o.purpose = v("fPurpose");
      o.attachments = ATTACH.slice();
      return o;
    }

    /* ---------------- 业务动作 ---------------- */
    function saveDraft(afterSubmit) {
      var o = collect();
      var errs = afterSubmit ? FM.validate(o) : [];
      if (errs.length) { mark(errs); CJ.toast(errs[0].msg); return; }
      var isNew = !ID;
      if (isNew) o.logs = [{ time: FM.now(), user: o.applicant || CJ.user.name, action: "创建单据" }];
      else o.logs = (o.logs || []).concat([{ time: FM.now(), user: CJ.user.name, action: "保存草稿" }]);
      o.status = "draft";
      o.currentNode = "提交申请";
      o.currentApprover = "—";
      o.creator = o.creator || CJ.user.name;
      o.createdAt = o.createdAt || FM.now();
      FM.upsert(o);
      if (afterSubmit) {
        FM.submit(FM.byId(type, o.id));
        CJ.toast("已提交审批");
      } else {
        CJ.toast("草稿已保存");
      }
      setTimeout(function () {
        location.replace(cfg.detailFile + "?id=" + encodeURIComponent(o.id) + "&mode=view");
      }, 300);
    }

    function openApprove() {
      var m = CJ.openModal({
        title: "模拟审批结果（原型演示）",
        width: "520px",
        html: '<div class="warn-row" style="margin:0 0 10px">正式环境由流程中心审批，原型提供模拟入口用于走通状态流转。</div>' +
          '<div class="form-grid" style="grid-template-columns:1fr">' +
          '<div class="field"><label>当前节点</label><input value="' + esc(FORM.currentNode || "") + '" readonly class="ro"></div>' +
          '<div class="field"><label>审批意见</label><textarea id="apComment" placeholder="通过可留空，驳回须填写原因"></textarea></div></div>',
        footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-danger" id="apRej">驳回</button><button class="btn btn-primary" id="apPass">通过</button>',
        onMount: function (root, close) {
          root.querySelector("#apPass").onclick = function () {
            FM.approve(FORM, true, root.querySelector("#apComment").value.trim());
            close(); CJ.toast("审批已通过"); setTimeout(function () { location.reload(); }, 350);
          };
          root.querySelector("#apRej").onclick = function () {
            var c = root.querySelector("#apComment").value.trim();
            if (!c) { CJ.toast("驳回须填写审批意见"); return; }
            FM.approve(FORM, false, c);
            close(); CJ.toast("已驳回"); setTimeout(function () { location.reload(); }, 350);
          };
        }
      });
    }

    function deleteDoc() {
      CJ.confirm("确认删除单据「" + FORM.id + "」？删除后不可恢复。", function () {
        FM.remove(type, FORM.id);
        location.href = cfg.listFile;
      }, "删除");
    }

    /* ---------------- 渲染 ---------------- */
    function render() {
      var body = MODE === "view" ? viewBody() : formBody();
      var bar = MODE === "view" ? "" :
        '<div class="act-bar"><span class="hint-text">保存草稿不校验必填；提交审批前会校验全部必填项。</span><span class="grow"></span>' +
        '<button class="btn" id="btnDraft2">保存草稿</button><button class="btn btn-primary" id="btnSubmit2">提交审批</button></div>';
      content.innerHTML = '<div class="card flush">' + head() + (ID ? sum() : "") + body + bar + '</div>';
      if (MODE === "view") bindView(); else bindForm();
    }

    function bindView() {
      var b = document.getElementById("btnBack"); if (b) b.onclick = function () { location.href = cfg.listFile; };
      var e = document.getElementById("btnEdit"); if (e) e.onclick = function () { location.href = cfg.detailFile + "?id=" + encodeURIComponent(FORM.id) + "&mode=edit"; };
      var s = document.getElementById("btnSubmit2");
      if (s) s.onclick = function () {
        var errs = FM.validate(FORM);
        if (errs.length) { CJ.toast(errs[0].msg); location.href = cfg.detailFile + "?id=" + encodeURIComponent(FORM.id) + "&mode=edit"; return; }
        CJ.confirm("确认提交审批？提交后将进入部门负责人审核，期间不可修改。", function () {
          FM.submit(FORM); CJ.toast("已提交审批"); setTimeout(function () { location.reload(); }, 300);
        }, "提交");
      };
      var w = document.getElementById("btnWithdraw");
      if (w) w.onclick = function () {
        CJ.confirm("确认撤回「" + FORM.id + "」？撤回后可修改资料重新提交。", function () {
          FM.withdraw(FORM); CJ.toast("已撤回"); setTimeout(function () { location.reload(); }, 300);
        }, "撤回");
      };
      var sim = document.getElementById("btnSim"); if (sim) sim.onclick = openApprove;
      var del = document.getElementById("btnDel"); if (del) del.onclick = deleteDoc;
      var r = document.getElementById("btnReturn");
      if (r) r.onclick = function () { location.href = cfg.returnFile + "?id=" + encodeURIComponent(FORM.id) + "&mode=new"; };
      var p = document.getElementById("btnPrint"); if (p) p.onclick = function () { window.print(); };
      content.querySelectorAll("[data-ledger]").forEach(function (b2) {
        b2.onclick = function () { location.href = cfg.ledgerPath + "?owner=" + encodeURIComponent(b2.dataset.ledger) + "&drawer=1"; };
      });
      content.querySelectorAll("[data-goret]").forEach(function (b2) {
        b2.onclick = function () {
          location.href = cfg.returnFile + "?id=" + encodeURIComponent(FORM.id) + "&rid=" + encodeURIComponent(b2.dataset.goret) + "&mode=view";
        };
      });
      content.querySelectorAll("[data-preview]").forEach(function (b2) {
        b2.onclick = function () { CJ.toast("原型不加载真实文件，正式环境在此预览「" + b2.dataset.preview + "」"); };
      });
      content.querySelectorAll("[data-download]").forEach(function (b2) {
        b2.onclick = function () { CJ.toast("原型不提供真实下载，正式环境下载「" + b2.dataset.download + "」"); };
      });
    }

    function bindForm() {
      function syncWords() {
        var v = document.getElementById("fAmount").value;
        document.getElementById("fWords").textContent = v === "" ? "—" : FM.amountInWords(v);
      }
      document.getElementById("fAmount").oninput = syncWords;

      function syncApplicant() {
        var name = document.getElementById("fApplicant").value;
        var emp = FM.empOf(name);
        if (emp) {
          document.getElementById("fDept").value = emp.dept;
          if (!document.getElementById("fPayee").value || !FORM.id) {
            document.getElementById("fPayee").value = emp.name;
            document.getElementById("fAccount").value = emp.account;
            document.getElementById("fBank").value = emp.bank;
          }
        }
      }
      document.getElementById("fApplicant").onchange = syncApplicant;

      document.getElementById("fPayee").onchange = function () {
        var emp = FM.empOf(this.value.trim());
        if (emp) {
          document.getElementById("fAccount").value = emp.account;
          document.getElementById("fBank").value = emp.bank;
        }
      };

      var up = document.getElementById("upZone");
      var fi = document.getElementById("fFiles");
      up.onclick = function () { fi.click(); };
      fi.onchange = function () {
        [].slice.call(this.files).forEach(function (f) {
          if (f.size > 10 * 1024 * 1024) { CJ.toast("「" + f.name + "」超过 10MB，未上传"); return; }
          ATTACH.push({ name: f.name, type: /\.(jpg|jpeg|png)$/i.test(f.name) ? "发票" : "申请单", time: FM.now() });
        });
        paintFiles();
        this.value = "";
      };

      ["btnDraft", "btnDraft2"].forEach(function (id) {
        var b = document.getElementById(id); if (b) b.onclick = function () { saveDraft(false); };
      });
      ["btnSubmit", "btnSubmit2"].forEach(function (id) {
        var b = document.getElementById(id); if (b) b.onclick = function () {
          processSubmit();
        };
      });
      ["btnCancel"].forEach(function (id) {
        var b = document.getElementById(id); if (b) b.onclick = function () { location.href = cfg.listFile; };
      });
      paintFiles();
    }

    function processSubmit() {
      var o = collect();
      var errs = FM.validate(o);
      if (errs.length) { mark(errs); CJ.toast(errs[0].msg); return; }
      var isNew = !ID;
      if (isNew) {
        o.logs = [{ time: FM.now(), user: o.applicant, action: "创建单据" }];
        o.creator = o.applicant;
        o.createdAt = FM.now();
      } else {
        o.logs = (o.logs || []).concat([{ time: FM.now(), user: CJ.user.name, action: "保存并提交" }]);
      }
      o.status = "draft";
      FM.upsert(o);
      FM.submit(FM.byId(type, o.id));
      CJ.toast("已提交审批");
      setTimeout(function () {
        location.replace(cfg.detailFile + "?id=" + encodeURIComponent(o.id) + "&mode=view");
      }, 320);
    }

    render();
  };
})();