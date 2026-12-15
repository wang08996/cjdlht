/* =============================================================
   财务管理 · 备用金 / 借款 四支程序公共数据层
   覆盖：备用金申请、借款申请、备用金台账、借款台账
   localStorage: cjdl_finance_v2；数据被改乱在控制台执行 FM.reset()
   归还为独立单据（GH 号），须走 OA 审批，审批通过后才冲减余额
   ============================================================= */
(function () {
  "use strict";

  var STORE = "cjdl_finance_v2";

  /* ---------------- 字典 ---------------- */
  var TYPES = {
    advance: {
      key: "advance", name: "备用金", doc: "备用金申请", ledger: "备用金台账",
      prefix: "BJ", amountLabel: "备用金额", purposeLabel: "备用金说明",
      returnPage: "备用金归还.html", ledgerFolder: "备用金台账"
    },
    loan: {
      key: "loan", name: "借款", doc: "借款申请", ledger: "借款台账",
      prefix: "JK", amountLabel: "借款金额", purposeLabel: "借款说明",
      returnPage: "借款归还.html", ledgerFolder: "借款台账"
    }
  };

  /* 申请单状态：两套程序共用 key，文案按单据类型区分 */
  var STATUS = {
    draft:     { text: "待提交", cls: "tag-gray" },
    pending:   { text: "待审核", cls: "tag-orange" },
    reviewing: { text: "审核中", cls: "tag-blue" },
    rejected:  { text: "被驳回", cls: "tag-red" },
    approved:  { text: "已通过", cls: "tag-green" },
    partial:   { text: "部分归还", cls: "tag-blue" },
    returned:  { text: "已归还", cls: "tag-gray" },
    withdrawn: { text: "已撤回", cls: "tag-gray" }
  };

  var STATUS_TEXT = {
    loan: { returned: "已还清", partial: "部分还款" }
  };

  /* 归还单状态（独立单据，走 OA 审批） */
  var RETURN_STATUS = {
    draft:     { text: "待提交", cls: "tag-gray" },
    pending:   { text: "待审核", cls: "tag-orange" },
    reviewing: { text: "审核中", cls: "tag-blue" },
    approved:  { text: "已通过", cls: "tag-green" },
    rejected:  { text: "被驳回", cls: "tag-red" },
    withdrawn: { text: "已撤回", cls: "tag-gray" }
  };

  /* 审批节点（流程由流程中心配置，原型只演示节点与结果） */
  var NODES = ["提交申请", "部门负责人审核", "财务经理审核", "出纳付款", "归档"];
  var RETURN_NODES = ["提交申请", "部门负责人审核", "财务经理审核", "出纳确认收款", "归档"];

  var DEPTS = [
    "郴州公司/采购部",
    "郴州公司/工程部",
    "郴州公司/新能源管理中心",
    "郴州公司/综合管理中心",
    "集团总部/财务部",
    "常德公司/项目部"
  ];

  var COMPANIES = [
    "郴江电力科技有限公司",
    "郴江电力安装设备有限公司",
    "湖南郴江智慧能源有限公司",
    "郴江电力勘测设计咨询有限公司"
  ];

  /* 人员：申请人 / 收款人共用，带默认开户行与账号 */
  var EMPLOYEES = [
    { name: "王春海", dept: "郴州公司/新能源管理中心", bank: "中国建设银行郴州分行营业部", account: "6217002920012345678" },
    { name: "张三", dept: "郴州公司/采购部", bank: "中国建设银行郴州分行", account: "42365636500001" },
    { name: "李四", dept: "郴州公司/工程部", bank: "中国农业银行郴州苏仙支行", account: "6228480402567890123" },
    { name: "王五", dept: "郴州公司/采购部", bank: "长沙银行郴州分行", account: "800123456789012" },
    { name: "赵六", dept: "郴州公司/综合管理中心", bank: "中国银行郴州分行", account: "6217858000012345678" },
    { name: "周敏", dept: "集团总部/财务部", bank: "中国工商银行郴州分行", account: "6222021910001234567" },
    { name: "陈立", dept: "常德公司/项目部", bank: "中国邮政储蓄银行常德分行", account: "6217995610001234567" },
    { name: "李建国", dept: "郴州公司/采购部", bank: "中国建设银行郴州分行", account: "6217002920087654321" }
  ];

  var APPROVERS = {
    dept: "李建国",
    finance: "周敏",
    cashier: "陈立"
  };

  var ATTACH_TYPES = ["申请单", "委托书", "发票", "银行回单", "其他"];

  /* ---------------- 工具 ---------------- */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function fmtDate(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function fmtTime(d) { return fmtDate(d) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()); }
  function today() { return fmtDate(new Date()); }
  function now() { return fmtTime(new Date()); }
  function addDays(str, n) {
    var d = new Date(String(str).replace(/-/g, "/")); d.setDate(d.getDate() + (n || 0)); return fmtDate(d);
  }
  function money(n) {
    if (n === null || n === undefined || n === "" || isNaN(n)) return "0.00";
    return Number(n).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function esc(s) {
    return String(s === null || s === undefined ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function num(v) { var n = parseFloat(String(v === null || v === undefined ? "" : v).replace(/,/g, "")); return isNaN(n) ? 0 : n; }
  function currentUser() { return (window.CJ && CJ.user) ? CJ.user : { name: "王春海", dept: "郴州公司/新能源管理中心" }; }

  /* 人民币大写 */
  function amountInWords(v) {
    if (v === "" || v === null || v === undefined || isNaN(v)) return "";
    var n = Math.round(Number(v) * 100) / 100;
    if (n === 0) return "零元整";
    var neg = n < 0; n = Math.abs(n);
    var D = "零壹贰叁肆伍陆柒捌玖", U = ["", "拾", "佰", "仟"], B = ["", "万", "亿", "兆"];
    var intPart = Math.floor(n);
    var cents = Math.round((n - intPart) * 100);
    var str = String(intPart), parts = [];
    while (str.length) { parts.unshift(str.slice(-4)); str = str.slice(0, -4); }
    var out = "";
    for (var i = 0; i < parts.length; i++) {
      var g = parts[i], gs = "", zero = false;
      for (var j = 0; j < g.length; j++) {
        var d = +g[j], pos = g.length - 1 - j;
        if (d === 0) { zero = true; }
        else {
          if (zero && gs) gs += "零";
          zero = false;
          gs += D[d] + U[pos];
        }
      }
      if (gs) {
        if (out && Number(g) < 1000) out += "零";
        out += gs + B[parts.length - 1 - i];
      }
    }
    out = out.replace(/零+/g, "零").replace(/零$/, "");
    if (!out) out = "零";
    var tail;
    if (cents === 0) tail = "整";
    else {
      var jiao = Math.floor(cents / 10), fen = cents % 10;
      tail = "";
      if (jiao) tail += D[jiao] + "角";
      else if (fen) tail += "零";
      if (fen) tail += D[fen] + "分";
      else tail += "整";
    }
    return (neg ? "负" : "") + out + "元" + tail;
  }

  /* ---------------- 演示数据 ---------------- */
  function mk(id, type, st, applicant, date, amount, payee, payCompany, purpose, extra) {
    var emp = EMPLOYEES.filter(function (e) { return e.name === applicant; })[0] || EMPLOYEES[0];
    var per = payee || applicant;
    var pemp = EMPLOYEES.filter(function (e) { return e.name === per; })[0];
    var doc = {
      id: id, type: type, status: st,
      applicant: applicant, dept: emp.dept,
      applyDate: date, payCompany: payCompany || COMPANIES[0],
      amount: amount,
      payeeName: per,
      payeeAccount: pemp ? pemp.account : "42365636500001",
      payeeBank: pemp ? pemp.bank : "中国建设银行郴州分行",
      purpose: purpose || (type === "advance" ? "项目零星支出备用金" : "临时资金周转"),
      attachments: [{ name: "委托申请确认书.doc", type: "申请单", time: date + " 09:20" }],
      returns: [],
      creator: applicant,
      createdAt: date + " 09:20",
      approvals: [],
      logs: [{ time: date + " 09:20", user: applicant, action: "创建单据" }]
    };
    if (extra) Object.keys(extra).forEach(function (k) { doc[k] = extra[k]; });
    if (st !== "draft") {
      doc.approvals.push({ node: "提交申请", handler: applicant, action: "提交", time: date + " 10:05", comment: "" });
      doc.logs.push({ time: date + " 10:05", user: applicant, action: "提交审批" });
    }
    if (st === "pending") {
      doc.currentNode = "部门负责人审核";
      doc.currentApprover = APPROVERS.dept;
    } else if (st === "reviewing") {
      doc.approvals.push({ node: "部门负责人审核", handler: APPROVERS.dept, action: "通过", time: addDays(date, 1) + " 09:40", comment: "同意" });
      doc.logs.push({ time: addDays(date, 1) + " 09:40", user: APPROVERS.dept, action: "部门负责人审核通过" });
      doc.currentNode = "财务经理审核";
      doc.currentApprover = APPROVERS.finance;
    } else if (st === "rejected") {
      doc.approvals.push({ node: "部门负责人审核", handler: APPROVERS.dept, action: "驳回", time: addDays(date, 1) + " 10:10", comment: "金额超出部门额度，请拆分后重新提交" });
      doc.logs.push({ time: addDays(date, 1) + " 10:10", user: APPROVERS.dept, action: "部门负责人驳回" });
      doc.currentNode = "部门负责人审核";
      doc.currentApprover = "—";
    } else if (st === "approved" || st === "partial" || st === "returned") {
      doc.approvals.push({ node: "部门负责人审核", handler: APPROVERS.dept, action: "通过", time: addDays(date, 1) + " 09:40", comment: "同意" });
      doc.approvals.push({ node: "财务经理审核", handler: APPROVERS.finance, action: "通过", time: addDays(date, 1) + " 15:20", comment: "同意支付" });
      doc.approvals.push({ node: "出纳付款", handler: APPROVERS.cashier, action: "付款完成", time: addDays(date, 2) + " 11:00", comment: "已转入收款账户" });
      doc.currentNode = "归档";
      doc.currentApprover = "—";
      doc.paidAt = addDays(date, 2) + " 11:00";
      doc.logs.push({ time: addDays(date, 2) + " 11:00", user: APPROVERS.cashier, action: "出纳付款完成" });
    } else if (st === "withdrawn") {
      doc.approvals.push({ node: "部门负责人审核", handler: applicant, action: "撤回", time: addDays(date, 1) + " 08:30", comment: "资料填写有误" });
      doc.logs.push({ time: addDays(date, 1) + " 08:30", user: applicant, action: "撤回审批" });
      doc.currentNode = "提交申请";
      doc.currentApprover = "—";
    }
    return doc;
  }

  /* 归还单据：status = approved 才计入已归还与台账 */
  function mkRet(doc, id, date, amount, note, status) {
    status = status || "approved";
    var emp = EMPLOYEES.filter(function (e) { return e.name === doc.applicant; })[0] || {};
    var r = {
      id: id, docId: doc.id, docType: doc.type,
      applicant: doc.applicant, dept: doc.dept,
      applyDate: date, date: date,
      company: doc.payCompany,
      payeeName: doc.payeeName, account: doc.payeeAccount, bank: doc.payeeBank,
      amount: amount, note: note || "",
      status: status,
      creator: doc.applicant, createdAt: date + " 14:30",
      currentNode: "归档", currentApprover: "—",
      approvals: [], logs: [{ time: date + " 14:30", user: doc.applicant, action: "创建归还单" }]
    };
    if (status !== "draft") {
      r.approvals.push({ node: "提交申请", handler: doc.applicant, action: "提交", time: date + " 14:35", comment: "" });
      r.logs.push({ time: date + " 14:35", user: doc.applicant, action: "提交审批" });
    }
    if (status === "pending") {
      r.currentNode = "部门负责人审核"; r.currentApprover = APPROVERS.dept;
    } else if (status === "reviewing") {
      r.approvals.push({ node: "部门负责人审核", handler: APPROVERS.dept, action: "通过", time: date + " 16:10", comment: "同意归还" });
      r.logs.push({ time: date + " 16:10", user: APPROVERS.dept, action: "部门负责人审核通过" });
      r.currentNode = "财务经理审核"; r.currentApprover = APPROVERS.finance;
    } else if (status === "approved") {
      r.approvals.push({ node: "部门负责人审核", handler: APPROVERS.dept, action: "通过", time: date + " 16:10", comment: "同意归还" });
      r.approvals.push({ node: "财务经理审核", handler: APPROVERS.finance, action: "通过", time: addDays(date, 1) + " 09:15", comment: "核对到账" });
      r.approvals.push({ node: "出纳确认收款", handler: APPROVERS.cashier, action: "收款确认", time: addDays(date, 1) + " 10:40", comment: "已收到归还资金" });
      r.logs.push({ time: addDays(date, 1) + " 10:40", user: APPROVERS.cashier, action: "出纳确认收款" });
      r.approvedAt = addDays(date, 1) + " 10:40";
      r.currentNode = "归档"; r.currentApprover = "—";
    } else if (status === "rejected") {
      r.approvals.push({ node: "部门负责人审核", handler: APPROVERS.dept, action: "驳回", time: date + " 16:30", comment: "归还账号与收款账号不一致，请修改" });
      r.logs.push({ time: date + " 16:30", user: APPROVERS.dept, action: "部门负责人驳回" });
      r.currentNode = "部门负责人审核"; r.currentApprover = "—";
    }
    doc.returns.push(r);
    doc.logs.push({ time: date + " 14:30", user: doc.applicant, action: "发起归还申请 " + id + "（" + money(amount) + " 元）" });
    if (status === "approved") doc.logs.push({ time: addDays(date, 1) + " 10:40", user: APPROVERS.cashier, action: "归还审批通过，" + money(amount) + " 元已冲减" });
    return r;
  }

  function seed() {
    var adv = [], loan = [];

    adv.push(mk("BJ2026120001", "advance", "draft", "王春海", "2026-12-15", 8000, "王春海", COMPANIES[0], "新能源中心现场招待与零星采购备用"));
    adv.push(mk("BJ2026120002", "advance", "pending", "张三", "2026-12-14", 10000, "张三", COMPANIES[1], "采购部零星材料采购备用金"));
    adv.push(mk("BJ2026120003", "advance", "reviewing", "李四", "2026-12-12", 5000, "李四", COMPANIES[2], "工程部现场协调备用金"));
    adv.push(mk("BJ2026120004", "advance", "rejected", "王五", "2026-12-10", 3000, "王五", COMPANIES[0], "采购部差旅备用金"));
    adv.push(mk("BJ2026120005", "advance", "partial", "张三", "2026-12-05", 20000, "张三", COMPANIES[1], "苏仙区杆线搬迁项目备用金"));
    mkRet(adv[4], "GH2026120001", "2026-12-10", 5000, "项目结算后部分归还", "approved");
    adv.push(mk("BJ2026120006", "advance", "returned", "李四", "2026-12-03", 9500, "李四", COMPANIES[2], "桂阳储能项目前期备用金"));
    mkRet(adv[5], "GH2026120002", "2026-12-08", 9500, "项目结束全额归还", "approved");
    adv.push(mk("BJ2026120007", "advance", "approved", "王五", "2026-11-28", 12000, "王五", COMPANIES[0], "林邑大厦项目现场备用金"));
    adv.push(mk("BJ2026120008", "advance", "withdrawn", "周敏", "2026-11-25", 6000, "周敏", COMPANIES[3], "财务部年审资料备用金"));
    adv.push(mk("BJ2026120009", "advance", "approved", "王春海", "2026-11-20", 15000, "王春海", COMPANIES[1], "北湖机场光伏项目备用金"));
    mkRet(adv[8], "GH2026120005", "2026-12-15", 5000, "项目阶段性结算，先归还一部分", "draft");
    adv.push(mk("BJ2026120010", "advance", "draft", "陈立", "2026-12-15", 4500, "陈立", COMPANIES[3], "常德项目部日常开销备用"));

    loan.push(mk("JK2026120001", "loan", "draft", "张三", "2026-12-15", 30000, "张三", COMPANIES[1], "供应商预付货款临时周转"));
    loan.push(mk("JK2026120002", "loan", "pending", "王春海", "2026-12-13", 50000, "王春海", COMPANIES[0], "项目投标保证金周转"));
    loan.push(mk("JK2026120003", "loan", "reviewing", "王五", "2026-12-09", 20000, "王五", COMPANIES[2], "材料集中采购资金周转"));
    loan.push(mk("JK2026120004", "loan", "rejected", "李四", "2026-12-06", 15000, "李四", COMPANIES[2], "工程部临时借款"));
    loan.push(mk("JK2026120005", "loan", "partial", "张三", "2026-11-30", 40000, "张三", COMPANIES[1], "国网资兴配电项目材料周转"));
    mkRet(loan[4], "GH2026120003", "2026-12-09", 10000, "第一笔回款后归还", "approved");
    mkRet(loan[4], "GH2026120006", "2026-12-14", 5000, "第二笔回款，提交归还审批", "pending");
    loan.push(mk("JK2026120006", "loan", "returned", "王五", "2026-11-18", 25000, "王五", COMPANIES[2], "备用金不足时短期借款"));
    mkRet(loan[5], "GH2026120004", "2026-12-05", 25000, "已全额还清", "approved");
    loan.push(mk("JK2026120007", "loan", "approved", "赵六", "2026-11-12", 8000, "赵六", COMPANIES[0], "综合管理部临时借款"));
    loan.push(mk("JK2026120008", "loan", "approved", "王春海", "2026-11-25", 30000, "王春海", COMPANIES[0], "北湖机场光伏项目材料周转"));
    mkRet(loan[7], "GH2026120007", "2026-12-14", 10000, "回款后先归还一部分", "pending");

    var accounts = [
      { id: "TZ-BJ-001", type: "advance", owner: "张三", dept: "郴州公司/采购部", openDate: "2026-11-11", opening: 0, note: "期初说明", status: "normal", extra: [{ date: "2026-12-12", kind: "offset", docNo: "FK2026120003", summary: "招待费用报销抵扣", amount: -500 }] },
      { id: "TZ-BJ-002", type: "advance", owner: "李四", dept: "郴州公司/工程部", openDate: "2026-11-15", opening: 0, note: "期初说明", status: "normal", extra: [] },
      { id: "TZ-BJ-003", type: "advance", owner: "王五", dept: "郴州公司/采购部", openDate: "2026-11-18", opening: 0, note: "期初说明", status: "normal", extra: [] },
      { id: "TZ-BJ-004", type: "advance", owner: "王春海", dept: "郴州公司/新能源管理中心", openDate: "2026-11-20", opening: 0, note: "期初说明", status: "normal", extra: [] },
      { id: "TZ-JK-001", type: "loan", owner: "张三", dept: "郴州公司/采购部", openDate: "2026-11-12", opening: 0, note: "期初说明", status: "normal", extra: [] },
      { id: "TZ-JK-002", type: "loan", owner: "王五", dept: "郴州公司/采购部", openDate: "2026-11-20", opening: 0, note: "期初说明", status: "normal", extra: [] },
      { id: "TZ-JK-003", type: "loan", owner: "王春海", dept: "郴州公司/新能源管理中心", openDate: "2026-12-01", opening: 0, note: "期初说明", status: "normal", extra: [] }
    ];

    return { docs: adv.concat(loan), accounts: accounts };
  }

  /* 兼容旧结构：把"已确认"归还转为 approved 并补齐字段 */
  function normalize(state) {
    (state.docs || []).forEach(function (d) {
      (d.returns || []).forEach(function (r) {
        if (!r.status || r.status === "已确认") r.status = "approved";
        if (r.docId === undefined) r.docId = d.id;
        if (!r.docType) r.docType = d.type;
        if (!r.applicant) r.applicant = d.applicant;
        if (!r.dept) r.dept = d.dept;
        if (!r.applyDate) r.applyDate = r.date;
        if (!r.creator) r.creator = r.operator || d.applicant;
        if (!r.approvals) r.approvals = [];
        if (!r.logs) r.logs = [];
        if (!r.currentApprover) r.currentApprover = "—";
        if (!r.currentNode) r.currentNode = "归档";
        if (r.status === "approved" && !r.approvals.length) {
          r.approvals.push({ node: "部门负责人审核", handler: APPROVERS.dept, action: "通过", time: r.createdAt || r.date, comment: "" });
          r.approvals.push({ node: "财务经理审核", handler: APPROVERS.finance, action: "通过", time: r.createdAt || r.date, comment: "" });
        }
      });
    });
    return state;
  }

  /* ---------------- 存取 ---------------- */
  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj && obj.docs && obj.docs.length && obj.accounts) return normalize(obj);
      }
    } catch (e) { }
    var s = seed();
    localStorage.setItem(STORE, JSON.stringify(s));
    return clone(s);
  }
  function save(state) { localStorage.setItem(STORE, JSON.stringify(state)); }

  var STATE = load();

  function list(type) {
    return STATE.docs.filter(function (d) { return d.type === type; });
  }
  function byId(type, id) { return list(type).filter(function (d) { return d.id === id; })[0] || null; }
  function persist() { save(STATE); }

  function upsert(doc) {
    var i = STATE.docs.findIndex(function (d) { return d.id === doc.id; });
    if (i < 0) STATE.docs.push(doc); else STATE.docs[i] = clone(doc);
    persist();
  }
  function remove(type, id) {
    STATE.docs = STATE.docs.filter(function (d) { return !(d.type === type && d.id === id); });
    persist();
  }

  function newNo(type) {
    var p = TYPES[type].prefix;
    var d = new Date();
    var ym = d.getFullYear() + pad(d.getMonth() + 1);
    var max = 0;
    list(type).forEach(function (x) {
      var m = String(x.id).match(new RegExp("^" + p + "(\\d{6})(\\d{4})$"));
      if (m && m[1] === ym) max = Math.max(max, +m[2]);
    });
    return p + ym + ("000" + (max + 1)).slice(-4);
  }
  function newReturnNo() {
    var p = "GH";
    var d = new Date();
    var ym = d.getFullYear() + pad(d.getMonth() + 1);
    var max = 0;
    STATE.docs.forEach(function (x) {
      (x.returns || []).forEach(function (r) {
        var m = String(r.id).match(/^GH(\d{6})(\d{4})$/);
        if (m && m[1] === ym) max = Math.max(max, +m[2]);
      });
    });
    return p + ym + ("000" + (max + 1)).slice(-4);
  }

  function newDoc(type) {
    var u = currentUser();
    var emp = EMPLOYEES.filter(function (e) { return e.name === u.name; })[0];
    return {
      id: newNo(type), type: type, status: "draft",
      applicant: u.name, dept: emp ? emp.dept : u.dept,
      applyDate: today(), payCompany: COMPANIES[0],
      amount: "", payeeName: u.name,
      payeeAccount: emp ? emp.account : "", payeeBank: emp ? emp.bank : "",
      purpose: "", attachments: [], returns: [],
      creator: u.name, createdAt: now(), approvals: [],
      logs: [{ time: now(), user: u.name, action: "创建单据" }],
      currentNode: "提交申请", currentApprover: "—"
    };
  }

  /* ---------------- 状态 ---------------- */
  function approvedReturns(doc) {
    return (doc.returns || []).filter(function (r) { return r.status === "approved"; });
  }
  function pendingReturns(doc) {
    return (doc.returns || []).filter(function (r) { return r.status === "pending" || r.status === "reviewing"; });
  }
  function returned(doc) { return approvedReturns(doc).reduce(function (a, r) { return a + num(r.amount); }, 0); }
  function pendingReturnAmount(doc) { return pendingReturns(doc).reduce(function (a, r) { return a + num(r.amount); }, 0); }
  function unpaid(doc) { return Math.max(0, num(doc.amount) - returned(doc)); }

  function statusKey(doc) {
    if (!doc) return "draft";
    if (["approved", "partial", "returned"].indexOf(doc.status) > -1) {
      var paid = returned(doc);
      if (num(doc.amount) > 0 && paid >= num(doc.amount) - 0.005) return "returned";
      if (paid > 0) return "partial";
      return "approved";
    }
    return doc.status || "draft";
  }
  function statusOf(doc) {
    var k = statusKey(doc);
    var s = STATUS[k] || STATUS.draft;
    var text = (STATUS_TEXT[doc && doc.type] && STATUS_TEXT[doc.type][k]) || s.text;
    return { key: k, text: text, cls: s.cls };
  }
  function canEdit(doc) { return ["draft", "rejected", "withdrawn"].indexOf(doc.status) > -1; }

  /* 审批推进 */
  function submit(doc) {
    doc.status = "pending";
    doc.currentNode = "部门负责人审核";
    doc.currentApprover = APPROVERS.dept;
    doc.approvals = doc.approvals || [];
    doc.approvals.push({ node: "提交申请", handler: doc.applicant, action: "提交", time: now(), comment: "" });
    doc.logs.push({ time: now(), user: doc.applicant, action: "提交审批" });
    upsert(doc);
  }
  function withdraw(doc) {
    doc.status = "withdrawn";
    doc.currentNode = "提交申请";
    doc.currentApprover = "—";
    doc.approvals.push({ node: "部门负责人审核", handler: doc.applicant, action: "撤回", time: now(), comment: "" });
    doc.logs.push({ time: now(), user: doc.applicant, action: "撤回审批" });
    upsert(doc);
  }
  function approve(doc, pass, comment) {
    var operator = doc.currentApprover && doc.currentApprover !== "—" ? doc.currentApprover : APPROVERS.dept;
    var nodeName = doc.currentNode;
    doc.approvals.push({ node: nodeName, handler: operator, action: pass ? "通过" : "驳回", time: now(), comment: comment || "" });
    doc.logs.push({ time: now(), user: operator, action: nodeName + (pass ? "通过" : "驳回") });
    if (!pass) {
      doc.status = "rejected";
      doc.currentNode = nodeName;
      doc.currentApprover = "—";
      upsert(doc);
      return doc;
    }
    if (doc.status === "pending") {
      doc.status = "reviewing";
      doc.currentNode = "财务经理审核";
      doc.currentApprover = APPROVERS.finance;
    } else if (doc.status === "reviewing") {
      doc.approvals.push({ node: "出纳付款", handler: APPROVERS.cashier, action: "付款完成", time: now(), comment: "已转入收款账户" });
      doc.logs.push({ time: now(), user: APPROVERS.cashier, action: "出纳付款完成" });
      doc.status = "approved";
      doc.currentNode = "归档";
      doc.currentApprover = "—";
      doc.paidAt = now();
    }
    upsert(doc);
    return doc;
  }

  /* ---------------- 归还单据（走 OA 审批） ---------------- */
  function returnsOf(doc) {
    return (doc.returns || []).slice().sort(function (a, b) {
      return String(b.applyDate || b.date).localeCompare(String(a.applyDate || a.date)) ||
        String(b.createdAt).localeCompare(String(a.createdAt));
    });
  }
  function returnById(doc, rid) {
    return (doc.returns || []).filter(function (r) { return r.id === rid; })[0] || null;
  }
  function returnStatusOf(r) {
    var s = RETURN_STATUS[r && r.status] || RETURN_STATUS.draft;
    return { key: (r && r.status) || "draft", text: s.text, cls: s.cls };
  }
  function newReturn(doc) {
    var u = currentUser();
    var emp = empsOf(doc.applicant)[0] || {};
    return {
      id: newReturnNo(), docId: doc.id, docType: doc.type,
      applicant: doc.applicant, dept: doc.dept,
      applyDate: today(), date: today(),
      company: doc.payCompany,
      payeeName: doc.payeeName, account: doc.payeeAccount, bank: doc.payeeBank,
      amount: unpaid(doc), note: "",
      status: "draft", creator: u.name, createdAt: now(),
      currentNode: "提交申请", currentApprover: "—",
      approvals: [], logs: [{ time: now(), user: u.name, action: "创建归还单" }]
    };
  }
  function saveReturn(doc, ret) {
    var i = (doc.returns || []).findIndex(function (r) { return r.id === ret.id; });
    if (i < 0) doc.returns.push(ret); else doc.returns[i] = ret;
    doc.logs.push({ time: now(), user: ret.creator || doc.applicant, action: "保存归还单 " + ret.id });
    upsert(doc);
    return ret;
  }
  function submitReturn(doc, ret) {
    ret.status = "pending";
    ret.currentNode = "部门负责人审核";
    ret.currentApprover = APPROVERS.dept;
    ret.approvals.push({ node: "提交申请", handler: ret.applicant, action: "提交", time: now(), comment: "" });
    ret.logs.push({ time: now(), user: ret.applicant, action: "提交审批" });
    doc.logs.push({ time: now(), user: ret.applicant, action: "提交归还审批 " + ret.id });
    upsert(doc);
  }
  function withdrawReturn(doc, ret) {
    var node = ret.currentNode || "部门负责人审核";
    ret.status = "withdrawn";
    ret.currentNode = "提交申请";
    ret.currentApprover = "—";
    ret.approvals.push({ node: node, handler: ret.applicant, action: "撤回", time: now(), comment: "" });
    ret.logs.push({ time: now(), user: ret.applicant, action: "撤回审批" });
    upsert(doc);
  }
  function approveReturn(doc, ret, pass, comment) {
    var operator = ret.currentApprover && ret.currentApprover !== "—" ? ret.currentApprover : APPROVERS.dept;
    var nodeName = ret.currentNode;
    ret.approvals.push({ node: nodeName, handler: operator, action: pass ? "通过" : "驳回", time: now(), comment: comment || "" });
    ret.logs.push({ time: now(), user: operator, action: nodeName + (pass ? "通过" : "驳回") });
    if (!pass) {
      ret.status = "rejected";
      ret.currentApprover = "—";
      upsert(doc);
      return ret;
    }
    if (ret.status === "pending") {
      ret.status = "reviewing";
      ret.currentNode = "财务经理审核";
      ret.currentApprover = APPROVERS.finance;
    } else if (ret.status === "reviewing") {
      ret.approvals.push({ node: "出纳确认收款", handler: APPROVERS.cashier, action: "收款确认", time: now(), comment: "已收到归还资金" });
      ret.logs.push({ time: now(), user: APPROVERS.cashier, action: "出纳确认收款" });
      ret.status = "approved";
      ret.approvedAt = now();
      ret.currentNode = "归档";
      ret.currentApprover = "—";
      var sum = returned(doc);
      doc.status = sum >= num(doc.amount) - 0.005 ? "returned" : "partial";
      doc.logs.push({ time: now(), user: APPROVERS.cashier, action: "归还审批通过，" + money(ret.amount) + " 元已冲减" });
    }
    upsert(doc);
    return ret;
  }
  function removeReturn(doc, rid) {
    var r = returnById(doc, rid);
    doc.returns = (doc.returns || []).filter(function (x) { return x.id !== rid; });
    doc.logs.push({ time: now(), user: currentUser().name, action: "删除归还单 " + rid });
    upsert(doc);
    return r;
  }

  /* ---------------- 台账 ---------------- */
  function accounts(type) {
    return STATE.accounts.filter(function (a) { return a.type === type; });
  }
  function accountByOwner(type, owner) {
    return accounts(type).filter(function (a) { return a.owner === owner; })[0] || null;
  }
  /* 账户流水：期初 + 已通过申请的入账 + 已通过归还 + 付款抵扣 */
  function ledgerEntries(acc) {
    var rows = [];
    if (num(acc.opening)) {
      rows.push({ date: acc.openDate, kind: "opening", kindText: "期初", docNo: "—", summary: acc.note || "期初余额", amount: num(acc.opening), refType: "", refId: "" });
    }
    list(acc.type).forEach(function (d) {
      if (d.applicant !== acc.owner) return;
      if (["approved", "partial", "returned"].indexOf(d.status) < 0) return;
      rows.push({
        date: d.applyDate, kind: "apply", kindText: TYPES[acc.type].name + "申请", docNo: d.id,
        summary: d.purpose || TYPES[acc.type].name + "申请", amount: num(d.amount),
        refType: acc.type, refId: d.id
      });
      approvedReturns(d).forEach(function (r) {
        rows.push({
          date: r.applyDate || r.date, kind: "return", kindText: "归还", docNo: r.id,
          summary: r.note || "归还" + TYPES[acc.type].name, amount: -num(r.amount),
          refType: acc.type, refId: d.id
        });
      });
    });
    (acc.extra || []).forEach(function (x) {
      rows.push({
        date: x.date, kind: x.kind || "offset", kindText: x.kind === "offset" ? "付款申请抵扣" : (x.kind === "adjust" ? "余额调整" : "其他"),
        docNo: x.docNo || "—", summary: x.summary || "", amount: num(x.amount), refType: "", refId: ""
      });
    });
    rows.sort(function (a, b) {
      var c = String(a.date).localeCompare(String(b.date));
      return c !== 0 ? c : String(a.docNo).localeCompare(String(b.docNo));
    });
    var bal = 0;
    rows.forEach(function (r) { bal += r.amount; r.balance = bal; });
    return rows;
  }
  function balanceOf(acc) {
    var rows = ledgerEntries(acc);
    return rows.length ? rows[rows.length - 1].balance : num(acc.opening);
  }
  function ledgerStats(acc) {
    var rows = ledgerEntries(acc);
    var apply = 0, back = 0, offset = 0;
    rows.forEach(function (r) {
      if (r.kind === "apply") apply += r.amount;
      if (r.kind === "return") back += -r.amount;
      if (r.kind === "offset") offset += -r.amount;
    });
    return { balance: balanceOf(acc), apply: apply, back: back, offset: offset, count: rows.length };
  }
  function openAccount(type, data) {
    var acc = {
      id: "TZ-" + (type === "advance" ? "BJ" : "JK") + "-" + ("00" + (accounts(type).length + 1)).slice(-3),
      type: type, owner: data.owner, dept: data.dept,
      openDate: data.openDate || today(), opening: num(data.opening),
      note: data.note || "", status: "normal", extra: []
    };
    STATE.accounts.push(acc);
    persist();
    return acc;
  }
  function updateAccount(acc) {
    var i = STATE.accounts.findIndex(function (a) { return a.id === acc.id; });
    if (i > -1) STATE.accounts[i] = clone(acc);
    persist();
  }
  function reset() {
    localStorage.removeItem(STORE);
    STATE = load();
    return "财务管理演示数据已重置";
  }

  /* ---------------- 我的备用金 / 我的借款 ---------------- */
  function empsOf(name) { return EMPLOYEES.filter(function (e) { return e.name === name; }); }

  function myDocs(type, name) {
    return list(type).filter(function (d) { return d.applicant === name || d.creator === name; });
  }
  /* 个人汇总：未还、已借、已还、待审批归还 */
  function mySummary(type, name) {
    name = name || currentUser().name;
    var docs = myDocs(type, name);
    var active = docs.filter(function (d) { return ["approved", "partial", "returned"].indexOf(d.status) > -1; });
    var borrowed = active.reduce(function (a, d) { return a + num(d.amount); }, 0);
    var repaid = active.reduce(function (a, d) { return a + returned(d); }, 0);
    var outstanding = active.reduce(function (a, d) {
      return a + (["approved", "partial"].indexOf(statusKey(d)) > -1 ? unpaid(d) : 0);
    }, 0);
    var pendingBack = 0, pendingCount = 0;
    active.forEach(function (d) {
      var ps = pendingReturns(d);
      pendingCount += ps.length;
      pendingBack += ps.reduce(function (a, r) { return a + num(r.amount); }, 0);
    });
    var myReturns = [];
    docs.forEach(function (d) { (d.returns || []).forEach(function (r) { myReturns.push(r); }); });
    myReturns.sort(function (a, b) {
      return String(b.applyDate || b.date).localeCompare(String(a.applyDate || a.date)) ||
        String(b.createdAt).localeCompare(String(a.createdAt));
    });
    return {
      docs: docs, active: active, borrowed: borrowed, repaid: repaid, outstanding: outstanding,
      pendingReturn: pendingBack, pendingReturnCount: pendingCount,
      returns: myReturns, account: accountByOwner(type, name)
    };
  }
  /* 使用记录：优先取本人台账流水，无台账时按单据与已通过归还现场拼 */
  function myEntries(type, name) {
    name = name || currentUser().name;
    var acc = accountByOwner(type, name);
    if (acc) return ledgerEntries(acc);
    var rows = [];
    myDocs(type, name).forEach(function (d) {
      if (["approved", "partial", "returned"].indexOf(d.status) < 0) return;
      rows.push({ date: d.applyDate, kind: "apply", kindText: TYPES[type].name + "申请", docNo: d.id, summary: d.purpose, amount: num(d.amount), refType: type, refId: d.id });
      approvedReturns(d).forEach(function (r) {
        rows.push({ date: r.applyDate || r.date, kind: "return", kindText: "归还", docNo: r.id, summary: r.note, amount: -num(r.amount), refType: type, refId: d.id });
      });
    });
    rows.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var bal = 0;
    rows.forEach(function (r) { bal += r.amount; r.balance = bal; });
    return rows;
  }

  /* 全局概览（财务入口页用） */
  function overview() {
    var out = { advance: { docs: 0, amount: 0, outstanding: 0, pending: 0, draft: 0 }, loan: { docs: 0, amount: 0, outstanding: 0, pending: 0, draft: 0 } };
    ["advance", "loan"].forEach(function (t) {
      var docs = list(t);
      out[t].docs = docs.length;
      out[t].amount = docs.reduce(function (a, d) { return a + num(d.amount); }, 0);
      out[t].outstanding = docs.reduce(function (a, d) {
        return a + (["approved", "partial"].indexOf(statusKey(d)) > -1 ? unpaid(d) : 0);
      }, 0);
      out[t].pending = docs.filter(function (d) { return d.status === "pending" || d.status === "reviewing"; }).length;
      out[t].draft = docs.filter(function (d) { return d.status === "draft"; }).length;
    });
    out.ledgerBalance = STATE.accounts.reduce(function (a, acc) { return a + balanceOf(acc); }, 0);
    out.returnPending = STATE.docs.reduce(function (a, d) { return a + pendingReturns(d).length; }, 0);
    return out;
  }

  /* ---------------- 校验 ---------------- */
  function validate(doc) {
    var errs = [];
    function must(id, v, msg) { if (!String(v === undefined || v === null ? "" : v).trim()) errs.push({ id: id, msg: msg }); }
    must("fApplicant", doc.applicant, "请选择申请人");
    must("fDept", doc.dept, "请选择申请人部门");
    must("fDate", doc.applyDate, "请选择申请日期");
    must("fCompany", doc.payCompany, "请选择付款公司");
    if (!doc.amount || num(doc.amount) <= 0) errs.push({ id: "fAmount", msg: "请输入大于 0 的申请金额" });
    if (num(doc.amount) > 1000000) errs.push({ id: "fAmount", msg: "单笔申请金额不得超过 1,000,000.00 元" });
    must("fPayee", doc.payeeName, "请填写收款人名称");
    must("fAccount", doc.payeeAccount, "请填写收款人账号");
    must("fBank", doc.payeeBank, "请填写收款人开户行");
    must("fPurpose", doc.purpose, "请填写" + TYPES[doc.type].purposeLabel);
    var acc = accountByOwner(doc.type, doc.applicant);
    if (acc && acc.status === "frozen") errs.push({ id: "fApplicant", msg: "该申请人的" + TYPES[doc.type].name + "账户已停用，请先在" + TYPES[doc.type].ledger + "启用后再申请" });
    return errs;
  }
  /* excludeRid：编辑归还单时排除自身，避免自己的金额占用额度 */
  function validateReturn(doc, data, excludeRid) {
    var errs = [];
    if (!data.date) errs.push({ id: "rDate", msg: "请选择归还日期" });
    if (!data.company) errs.push({ id: "rCompany", msg: "请选择归还公司" });
    var others = (doc.returns || []).filter(function (r) {
      return r.id !== excludeRid && (r.status === "pending" || r.status === "reviewing");
    }).reduce(function (a, r) { return a + num(r.amount); }, 0);
    var max = Math.max(0, unpaid(doc) - others);
    if (!data.amount || num(data.amount) <= 0) errs.push({ id: "rAmount", msg: "请输入大于 0 的归还金额" });
    else if (num(data.amount) > max + 0.005) {
      errs.push({ id: "rAmount", msg: "本次可归还金额为 " + money(max) + " 元" + (others ? "（已有 " + money(others) + " 元正在审批中）" : "") });
    }
    if (!data.payeeName) errs.push({ id: "rPayee", msg: "请填写归还户名" });
    if (!data.account) errs.push({ id: "rAccount", msg: "请填写归还账号" });
    if (!data.bank) errs.push({ id: "rBank", msg: "请填写开户行" });
    return errs;
  }

  /* ---------------- 导出 ---------------- */
  function exportRows(rows, sheetName, fileName) {
    if (!window.XLSX) { return false; }
    var ws = XLSX.utils.aoa_to_sheet(rows);
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName || "Sheet1");
    XLSX.writeFile(wb, fileName || "导出.xlsx");
    return true;
  }

  window.FM = {
    TYPES: TYPES, STATUS: STATUS, RETURN_STATUS: RETURN_STATUS, NODES: NODES, RETURN_NODES: RETURN_NODES,
    DEPTS: DEPTS, COMPANIES: COMPANIES,
    EMPLOYEES: EMPLOYEES, APPROVERS: APPROVERS, ATTACH_TYPES: ATTACH_TYPES,
    esc: esc, money: money, num: num, clone: clone,
    pad: pad, fmtDate: fmtDate, fmtTime: fmtTime, today: today, now: now, addDays: addDays,
    amountInWords: amountInWords,
    list: list, byId: byId, upsert: upsert, remove: remove, newDoc: newDoc, newNo: newNo,
    newReturnNo: newReturnNo, persist: persist,
    statusOf: statusOf, statusKey: statusKey, returned: returned, unpaid: unpaid, canEdit: canEdit,
    approvedReturns: approvedReturns, pendingReturns: pendingReturns, pendingReturnAmount: pendingReturnAmount,
    submit: submit, withdraw: withdraw, approve: approve,
    returnsOf: returnsOf, returnById: returnById, returnStatusOf: returnStatusOf,
    newReturn: newReturn, saveReturn: saveReturn, submitReturn: submitReturn,
    withdrawReturn: withdrawReturn, approveReturn: approveReturn, removeReturn: removeReturn,
    accounts: accounts, accountByOwner: accountByOwner, ledgerEntries: ledgerEntries,
    balanceOf: balanceOf, ledgerStats: ledgerStats, openAccount: openAccount, updateAccount: updateAccount,
    validate: validate, validateReturn: validateReturn,
    mySummary: mySummary, myEntries: myEntries, myDocs: myDocs, overview: overview,
    exportRows: exportRows, reset: reset,
    empOf: function (name) { return EMPLOYEES.filter(function (e) { return e.name === name; })[0] || null; },
    deptOptions: function () { return DEPTS.slice(); }
  };
})();