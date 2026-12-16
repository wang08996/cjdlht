/* =============================================================
   支出合同 · 演示数据与公共方法
   对齐演示系统 demo.cjdlkj.com 项目管理 → 项目查询 → 支出合同
   localStorage: cjdl_expense_contract_v2；数据被改乱执行 CJEC.reset()
   ============================================================= */
(function () {
  "use strict";

  var STORE = "cjdl_expense_contract_v2";

  var TYPES = ["劳务合同", "专业分包合同", "机械租赁合同", "材料采购合同", "咨询服务合同", "其他"];
  var TYPE_TAG = { "劳务合同": "tag-blue", "专业分包合同": "tag-orange", "机械租赁合同": "tag-gray", "材料采购合同": "tag-green", "咨询服务合同": "tag-plain", "其他": "tag-plain" };
  var STATUS = { "草稿": "tag-gray", "审核中": "tag-orange", "已完成": "tag-green", "已驳回": "tag-red", "已作废": "tag-gray" };
  var SETTLE_TYPES = ["月结", "季结", "货到付款", "现结", "预付款", "按进度结算", "其他"];
  var INVOICE_TYPES = ["专用发票", "普通发票", "无发票"];
  var TAX_RATES = ["0%", "3%", "6%", "9%", "13%"];
  var PREFIX = { "劳务合同": "LW", "专业分包合同": "FB", "机械租赁合同": "JX", "材料采购合同": "CL", "咨询服务合同": "ZX", "其他": "HT" };

  var PARTY_AS = [
    "湖南郴江电力科技有限公司",
    "湖南郴江智慧能源有限公司",
    "湖南郴江电力勘测设计咨询有限公司",
    "湖南郴江电力科技有限公司郴州分公司"
  ];

  var PARTY_BS = [
    { name: "湖南湘能电力建设有限公司", code: "DW0002", contact: "刘斌", phone: "133****5521", kind: "专业分包" },
    { name: "郴州宏达劳务有限公司", code: "LW0011", contact: "邓队", phone: "131****6620", kind: "劳务公司" },
    { name: "郴州湘筑建筑劳务有限公司", code: "LW0007", contact: "周勇", phone: "139****2210", kind: "劳务公司" },
    { name: "郴州市郴安劳务有限公司", code: "LW0015", contact: "李海", phone: "137****3388", kind: "劳务公司" },
    { name: "郴州市郴城劳务服务有限公司", code: "LW0018", contact: "王芳", phone: "136****1145", kind: "劳务公司" },
    { name: "湖南新能电力工程有限公司", code: "DW0009", contact: "张伟", phone: "135****9087", kind: "专业分包" },
    { name: "郴州正泰机电设备有限公司", code: "SB0007", contact: "黄磊", phone: "132****7710", kind: "设备租赁" },
    { name: "长沙恒飞电缆有限公司", code: "CL0003", contact: "王经理", phone: "136****2211", kind: "材料供应" },
    { name: "湖南中邦电检科技有限公司", code: "FW0008", contact: "李工", phone: "139****6621", kind: "咨询服务" },
    { name: "湖南郴江电力勘测设计咨询有限公司", code: "FW0001", contact: "陈总", phone: "150****3021", kind: "咨询服务" }
  ];

  var PROJECTS = [
    { name: "测试项目", code: "XM20261101000001", owner: "刘奕彤", contract: "测试项目主合同", company: "集团总部" },
    { name: "电网项目102", code: "XM20261026000002", owner: "邓邝新", contract: "国网资兴配电项目合同", company: "郴州公司" },
    { name: "郴州市林邑大厦新能源项目1023", code: "XM20261023000003", owner: "刘洋", contract: "林邑大厦新能源项目合同", company: "郴州公司" },
    { name: "嘉禾县裕丰铸业有限公司光储项目", code: "XM20261008000010", owner: "刘奕彤", contract: "嘉禾裕丰铸业光储项目施工合同", company: "郴州公司" },
    { name: "郴州北湖机场分布式光伏发电项目", code: "XM20261111000010", owner: "邓邝新", contract: "北湖机场分布式光伏发电项目合同", company: "郴州公司" },
    { name: "桂阳本力电子能源管理协议（一期储能）", code: "XM20261112000002", owner: "张君彦", contract: "本力电子能源管理合同", company: "郴州公司" },
    { name: "格瑞普物资贸易配电工程", code: "XM20261016000001", owner: "刘洋", contract: "格瑞普物资贸易配电合同", company: "郴州公司" },
    { name: "苏仙区10kV及以下杆线搬迁工程", code: "XM20261013000001", owner: "张君彦", contract: "国网苏仙杆线搬迁合同", company: "郴州公司" }
  ];

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function fmtDate(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function fmtTime(d) { return fmtDate(d) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()); }
  function addMin(ts, m) {
    var d = new Date(String(ts).replace(/-/g, "/"));
    d.setMinutes(d.getMinutes() + m);
    return fmtTime(d);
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

  function auditText(c) {
    if (c.status === "草稿") return "-";
    if (c.status === "审核中") return c.auditStep === "项目经理" ? "项目经理审批（张君彦）" : "总经理审批（刘楚攀）";
    if (c.status === "已完成") return "流程已完成";
    if (c.status === "已驳回") return "已驳回（" + (c.rejectBy || "王春海") + "）";
    return "-";
  }

  /* ---------- 多项目分摊（支出合同表头开关，选「是」后可多选关联项目） ---------- */
  function isMulti(c) { return !!c && c.multiProject === "是"; }
  function projList(c) {
    if (!c) return [];
    if (isMulti(c)) {
      if (c.projects && c.projects.length) return c.projects;
      if (c.projectName) return [{ name: c.projectName, code: c.projectCode || "", contract: c.projectContract || "" }];
      return [];
    }
    return c.projectName ? [{ name: c.projectName, code: c.projectCode || "", contract: c.projectContract || "" }] : [];
  }
  function projNames(c) { return projList(c).map(function (p) { return p.name; }); }
  function projContracts(c) {
    var arr = [];
    projList(c).forEach(function (p) { if (p.contract && arr.indexOf(p.contract) < 0) arr.push(p.contract); });
    return arr;
  }

  function recalc(c) {
    if (c.multiProject === undefined || c.multiProject === null || c.multiProject === "") c.multiProject = "否";
    c.multiProject = c.multiProject === "是" ? "是" : "否";
    if (c.multiProject === "是") {
      if (!(c.projects && c.projects.length) && c.projectName) {
        c.projects = [{ name: c.projectName, code: c.projectCode || "", contract: c.projectContract || "" }];
      }
      if (c.projects && c.projects.length) {
        c.projectName = c.projects[0].name;
        c.projectCode = c.projects[0].code || "";
        c.projectContract = c.projects[0].contract || "";
      }
    } else {
      c.projects = [];
    }
    c.amount = Math.round(Number(c.amount || 0) * 100) / 100;
    c.paid = Math.round(Number(c.paid || 0) * 100) / 100;
    c.invoiced = Math.round(Number(c.invoiced === undefined || c.invoiced === "" ? c.amount : c.invoiced) * 100) / 100;
    c.auditNode = auditText(c);
    (c.paymentPlan || []).forEach(function (p) {
      p.amount = Math.round(Number(p.ratio || 0) / 100 * c.amount * 100) / 100;
    });
    return c;
  }

  function autoPlan(c) {
    var rows = [
      { phase: "第1期", condition: "合同签订后 7 日内", ratio: 30, date: c.signDate, status: c.paid > 0 ? "已付款" : "待付款" },
      { phase: "第2期", condition: "形象进度 50%", ratio: 40, date: addMin(c.signDate + " 09:00:00", 30 * 24 * 60).slice(0, 10), status: "待付款" },
      { phase: "第3期", condition: "验收合格后 15 日内", ratio: 30, date: addMin(c.signDate + " 09:00:00", 60 * 24 * 60).slice(0, 10), status: "待付款" }
    ];
    return rows.map(function (r) {
      r.amount = Math.round(r.ratio / 100 * c.amount * 100) / 100;
      return r;
    });
  }

  var FLOW_NODES = ["创建合同", "提交申请", "项目经理审批", "总经理审批", "流程结束"];

  function autoApprovals(c) {
    var t0 = c.createdAt;
    var list = [{ node: "创建合同", user: c.creator, result: "创建", time: t0, note: "支出合同登记" }];
    if (c.status === "草稿") return list;
    list.push({ node: "提交申请", user: c.creator, result: "提交", time: addMin(t0, 5), note: "提交至项目经理审批" });
    if (c.status === "已驳回") {
      list.push({ node: "项目经理审批", user: "张君彦", result: "驳回", time: addMin(t0, 140), note: "乙方资质附件缺失，请补充后重新提交" });
      return list;
    }
    list.push({ node: "项目经理审批", user: "张君彦", result: "通过", time: addMin(t0, 140), note: "合同范围与项目工程量清单一致" });
    if (c.status === "审核中") {
      return list;
    }
    list.push({ node: "总经理审批", user: "刘楚攀", result: "通过", time: addMin(t0, 380), note: "同意" });
    list.push({ node: "流程结束", user: "系统", result: "完成", time: addMin(t0, 382), note: "审批完成，合同生效" });
    return list;
  }

  function defaultLogs(c) {
    var arr = [{ time: c.createdAt, user: c.creator, action: "创建合同", note: "支出合同登记" }];
    if (c.status !== "草稿") arr.push({ time: addMin(c.createdAt, 5), user: c.creator, action: "提交审批", note: "提交至项目经理" });
    if (c.status === "已完成") arr.push({ time: addMin(c.createdAt, 382), user: "系统", action: "审批完成", note: "合同生效" });
    if (c.status === "已驳回") arr.push({ time: addMin(c.createdAt, 140), user: "张君彦", action: "审批驳回", note: "乙方资质附件缺失" });
    return arr;
  }

  function make(o) {
    var c = {
      no: "", type: "劳务合同", name: "", partyB: "", projectName: "", projectCode: "", projectContract: "",
      multiProject: "否", projects: [],
      partyA: "湖南郴江电力科技有限公司", signDate: "", status: "草稿", auditNode: "-", auditStep: "总经理",
      amount: 0, invoiced: undefined, paid: 0, creator: "王艳", createdAt: "",
      settleType: "月结", invoiceType: "专用发票", taxRate: "3%", remark: "",
      attachments: [], paymentPlan: [], invoices: [], payments: [], approvals: [], logs: [], flowNo: "",
      rejectBy: ""
    };
    Object.keys(o).forEach(function (k) { if (o[k] !== undefined) c[k] = o[k]; });
    if (!c.createdAt) c.createdAt = fmtTime(new Date());
    if (!c.signDate) c.signDate = c.createdAt.slice(0, 10);
    if (!c.flowNo) c.flowNo = "FL-" + c.no.replace(/^[A-Z]+/, "");
    if (!c.paymentPlan.length) c.paymentPlan = autoPlan(c);
    recalc(c);
    if (!c.approvals.length) c.approvals = autoApprovals(c);
    if (!c.logs.length) c.logs = defaultLogs(c);
    return c;
  }

  var SEED = [
    make({
      no: "LW202611090001", type: "劳务合同", name: "测试劳务合同（一期）", partyB: "郴州宏达劳务有限公司",
      projectName: "测试项目", projectCode: "XM20261101000001", projectContract: "测试项目主合同",
      partyA: "湖南郴江电力科技有限公司", signDate: "2026-11-09", status: "审核中", auditStep: "总经理",
      amount: 10000, invoiced: 10000, paid: 0, creator: "王春海", createdAt: "2026-11-09 08:27:54",
      settleType: "月结", invoiceType: "专用发票", taxRate: "3%", remark: "现场配合用工，按实结算。"
    }),
    make({
      no: "LW202610290001", type: "劳务合同", name: "郴州大道10kV电缆敷设劳务合同", partyB: "郴州湘筑建筑劳务有限公司",
      projectName: "郴州市林邑大厦新能源项目1023", projectCode: "XM20261023000003", projectContract: "林邑大厦新能源项目合同",
      partyA: "湖南郴江智慧能源有限公司", signDate: "2026-10-29", status: "已完成",
      amount: 20000, invoiced: 20000, paid: 12000, creator: "刘媛", createdAt: "2026-10-29 14:52:45",
      settleType: "按进度结算", invoiceType: "专用发票", taxRate: "3%",
      payments: [{ no: "FK202611050001", amount: 12000, date: "2026-11-05", way: "银行转账", status: "已付款" }]
    }),
    make({
      no: "LW202610220001", type: "劳务合同", name: "郴州国际大酒店配电房改造劳务", partyB: "郴州湘筑建筑劳务有限公司",
      projectName: "郴州市林邑大厦新能源项目1023", projectCode: "XM20261023000003", projectContract: "林邑大厦新能源项目合同",
      partyA: "湖南郴江电力科技有限公司", signDate: "2026-10-22", status: "草稿",
      amount: 5999, invoiced: 5999, paid: 0, creator: "赵佩娥", createdAt: "2026-10-22 23:36:55",
      settleType: "月结", invoiceType: "普通发票", taxRate: "3%", remark: "二期配电房改造，待补充乙方资质后提交。"
    }),
    make({
      no: "LW202609280001", type: "劳务合同", name: "新能源项目土建劳务分包合同", partyB: "郴州宏达劳务有限公司",
      projectName: "桂阳本力电子能源管理协议（一期储能）", projectCode: "XM20261112000002", projectContract: "本力电子能源管理合同",
      partyA: "湖南郴江智慧能源有限公司", signDate: "2026-09-28", status: "已完成",
      amount: 60000, invoiced: 60000, paid: 0, creator: "赵佩娥", createdAt: "2026-09-28 18:24:11",
      settleType: "按进度结算", invoiceType: "专用发票", taxRate: "3%", remark: "基础及设备基础施工，已验收。"
    }),
    make({
      no: "LW202609270001", type: "劳务合同", name: "国网苏仙配网改造劳务合同", partyB: "郴州市郴安劳务有限公司",
      projectName: "苏仙区10kV及以下杆线搬迁工程", projectCode: "XM20261013000001", projectContract: "国网苏仙杆线搬迁合同",
      partyA: "湖南郴江电力科技有限公司", signDate: "2026-09-27", status: "草稿",
      amount: 0, invoiced: 0, paid: 0, creator: "郴江管理员2", createdAt: "2026-09-27 09:46:56",
      settleType: "月结", invoiceType: "无发票", taxRate: "0%", remark: "暂未确定合同金额。"
    }),
    make({
      no: "LW202609260001", type: "劳务合同", name: "北湖机场光伏组件安装劳务", partyB: "郴州市郴城劳务服务有限公司",
      projectName: "郴州北湖机场分布式光伏发电项目", projectCode: "XM20261111000010", projectContract: "北湖机场分布式光伏发电项目合同",
      partyA: "湖南郴江智慧能源有限公司", signDate: "2026-09-26", status: "草稿",
      amount: 100, invoiced: 100, paid: 0, creator: "李博", createdAt: "2026-09-26 17:04:24",
      settleType: "月结", invoiceType: "普通发票", taxRate: "3%"
    }),
    make({
      no: "LW202609240001", type: "劳务合同", name: "国网资兴10kV线路运维劳务", partyB: "郴州市郴安劳务有限公司",
      projectName: "电网项目102", projectCode: "XM20261026000002", projectContract: "国网资兴配电项目合同",
      partyA: "湖南郴江电力科技有限公司", signDate: "2026-09-24", status: "草稿",
      amount: 0, invoiced: 0, paid: 0, creator: "王艳", createdAt: "2026-09-24 11:06:46",
      settleType: "季结", invoiceType: "无发票", taxRate: "0%"
    }),
    make({
      no: "LW202609160001", type: "劳务合同", name: "新能大厦配电房安装劳务", partyB: "郴州市郴安劳务有限公司",
      projectName: "桂阳本力电子能源管理协议（一期储能）", projectCode: "XM20261112000002", projectContract: "本力电子能源管理合同",
      partyA: "湖南郴江智慧能源有限公司", signDate: "2026-09-16", status: "已完成",
      amount: 0, invoiced: 0, paid: 0, creator: "郴江管理员2", createdAt: "2026-09-16 09:28:02",
      settleType: "月结", invoiceType: "无发票", taxRate: "0%", remark: "清包工，结算金额为 0 的占位合同。"
    }),
    make({
      no: "LW202609150001", type: "劳务合同", name: "郴安小区配电工程劳务", partyB: "郴州市郴城劳务服务有限公司",
      projectName: "桂阳本力电子能源管理协议（一期储能）", projectCode: "XM20261112000002", projectContract: "本力电子能源管理合同",
      partyA: "湖南郴江电力科技有限公司", signDate: "2026-09-15", status: "已完成",
      amount: 0, invoiced: 0, paid: 0, creator: "郴江管理员2", createdAt: "2026-09-15 10:03:00",
      settleType: "月结", invoiceType: "无发票", taxRate: "0%"
    }),
    make({
      no: "FB202612080001", type: "专业分包合同", name: "北湖机场光伏支架安装专业分包合同", partyB: "湖南湘能电力建设有限公司",
      projectName: "郴州北湖机场分布式光伏发电项目", projectCode: "XM20261111000010", projectContract: "北湖机场分布式光伏发电项目合同",
      partyA: "湖南郴江智慧能源有限公司", signDate: "2026-12-08", status: "审核中",
      amount: 250000, invoiced: 250000, paid: 0, creator: "邓邝新", createdAt: "2026-12-08 09:18:33",
      settleType: "按进度结算", invoiceType: "专用发票", taxRate: "9%", remark: "含支架、组件安装及电气连接。"
    }),
    make({
      no: "JX202612010001", type: "机械租赁合同", name: "项目部汽车吊租赁合同", partyB: "郴州正泰机电设备有限公司",
      projectName: "嘉禾县裕丰铸业有限公司光储项目", projectCode: "XM20261008000010", projectContract: "嘉禾裕丰铸业光储项目施工合同",
      partyA: "湖南郴江电力科技有限公司", signDate: "2026-12-01", status: "已完成",
      amount: 48000, invoiced: 0, paid: 48000, creator: "刘奕彤", createdAt: "2026-12-01 11:20:08",
      settleType: "月结", invoiceType: "专用发票", taxRate: "13%",
      payments: [{ no: "FK202612050003", amount: 48000, date: "2026-12-05", way: "银行转账", status: "已付款" }],
      invoices: [{ no: "FP202612060001", type: "专用发票", amount: 48000, date: "2026-12-06" }],
      remark: "25 吨汽车吊，含司机与燃油。"
    }),
    make({
      no: "CL202611200001", type: "材料采购合同", name: "林邑大厦项目电缆采购支出合同", partyB: "长沙恒飞电缆有限公司",
      projectName: "郴州市林邑大厦新能源项目1023", projectCode: "XM20261023000003", projectContract: "林邑大厦新能源项目合同",
      partyA: "湖南郴江智慧能源有限公司", signDate: "2026-11-20", status: "已完成",
      amount: 128000, invoiced: 28000, paid: 100000, creator: "刘洋", createdAt: "2026-11-20 15:06:12",
      settleType: "货到付款", invoiceType: "专用发票", taxRate: "13%",
      payments: [
        { no: "FK202611260004", amount: 60000, date: "2026-11-26", way: "银行转账", status: "已付款" },
        { no: "FK202612100005", amount: 40000, date: "2026-12-10", way: "银行转账", status: "已付款" }
      ],
      invoices: [{ no: "FP202611280001", type: "专用发票", amount: 100000, date: "2026-11-28" }]
    }),
    make({
      no: "LW202612100001", type: "劳务合同", name: "项目部临建劳务合同", partyB: "郴州宏达劳务有限公司",
      projectName: "嘉禾县裕丰铸业有限公司光储项目", projectCode: "XM20261008000010", projectContract: "嘉禾裕丰铸业光储项目施工合同",
      multiProject: "是",
      projects: [
        { name: "嘉禾县裕丰铸业有限公司光储项目", code: "XM20261008000010", contract: "嘉禾裕丰铸业光储项目施工合同" },
        { name: "桂阳本力电子能源管理协议（一期储能）", code: "XM20261112000002", contract: "本力电子能源管理合同" },
        { name: "郴州北湖机场分布式光伏发电项目", code: "XM20261111000010", contract: "北湖机场分布式光伏发电项目合同" }
      ],
      partyA: "湖南郴江电力科技有限公司", signDate: "2026-12-10", status: "草稿",
      amount: 38000, invoiced: 38000, paid: 0, creator: "王艳", createdAt: "2026-12-10 14:22:51",
      settleType: "月结", invoiceType: "普通发票", taxRate: "3%", remark: "临建板房搭设与拆除。"
    }),
    make({
      no: "LW202611250001", type: "劳务合同", name: "嘉禾光储项目劳务分包合同", partyB: "郴州湘筑建筑劳务有限公司",
      projectName: "嘉禾县裕丰铸业有限公司光储项目", projectCode: "XM20261008000010", projectContract: "嘉禾裕丰铸业光储项目施工合同",
      partyA: "湖南郴江智慧能源有限公司", signDate: "2026-11-25", status: "已驳回", rejectBy: "张君彦",
      amount: 96000, invoiced: 96000, paid: 0, creator: "刘奕彤", createdAt: "2026-11-25 10:40:09",
      settleType: "按进度结算", invoiceType: "专用发票", taxRate: "3%", remark: "待补充劳务资质与保险凭证。"
    }),
    make({
      no: "ZX202611150001", type: "咨询服务合同", name: "北湖机场光伏接入系统咨询服务合同", partyB: "湖南郴江电力勘测设计咨询有限公司",
      projectName: "郴州北湖机场分布式光伏发电项目", projectCode: "XM20261111000010", projectContract: "北湖机场分布式光伏发电项目合同",
      partyA: "湖南郴江智慧能源有限公司", signDate: "2026-11-15", status: "已完成",
      amount: 50000, invoiced: 0, paid: 30000, creator: "邓邝新", createdAt: "2026-11-15 09:05:00",
      settleType: "按进度结算", invoiceType: "专用发票", taxRate: "6%",
      payments: [{ no: "FK202611200006", amount: 30000, date: "2026-11-20", way: "银行转账", status: "已付款" }],
      invoices: [{ no: "FP202611220001", type: "专用发票", amount: 50000, date: "2026-11-22" }]
    })
  ];

  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) {
        var arr = JSON.parse(raw);
        if (arr && arr.length) return arr;
      }
    } catch (e) { }
    localStorage.setItem(STORE, JSON.stringify(SEED));
    return clone(SEED);
  }
  function save(arr) { localStorage.setItem(STORE, JSON.stringify(arr)); }

  var D = {
    STORE: STORE, TYPES: TYPES, TYPE_TAG: TYPE_TAG, STATUS: STATUS,
    SETTLE_TYPES: SETTLE_TYPES, INVOICE_TYPES: INVOICE_TYPES, TAX_RATES: TAX_RATES, PREFIX: PREFIX,
    PARTY_AS: PARTY_AS, PARTY_BS: PARTY_BS, PROJECTS: PROJECTS,
    money: money, esc: esc, clone: clone, recalc: recalc, auditText: auditText,
    isMulti: isMulti, projList: projList, projNames: projNames, projContracts: projContracts,
    today: function () { return fmtDate(new Date()); },
    now: function () { return fmtTime(new Date()); },
    addMin: addMin,
    list: function () { return load(); },
    save: save,
    find: function (no) {
      var arr = load();
      for (var i = 0; i < arr.length; i++) if (arr[i].no === no) return arr[i];
      return null;
    },
    update: function (c) {
      var arr = load();
      for (var i = 0; i < arr.length; i++) if (arr[i].no === c.no) { arr[i] = c; save(arr); return c; }
      arr.unshift(c); save(arr); return c;
    },
    remove: function (no) { save(load().filter(function (x) { return x.no !== no; })); },
    nextNo: function (type) {
      var arr = load(), day = fmtDate(new Date()).replace(/-/g, ""), prefix = PREFIX[type] || "HT", max = 0;
      arr.forEach(function (x) {
        var m = String(x.no).match(/(\d{12})$/);
        if (m && m[1].slice(0, 8) === day && String(x.no).indexOf(prefix) === 0) max = Math.max(max, parseInt(m[1].slice(8), 10));
      });
      return prefix + day + ("000" + (max + 1)).slice(-4);
    },
    initFlow: function (c) {
      c.approvals = [{ node: "创建合同", user: c.creator, result: "创建", time: c.createdAt, note: "支出合同登记" }];
      c.logs = [{ time: c.createdAt, user: c.creator, action: "创建合同", note: "支出合同登记" }];
      return c;
    },
    log: function (c, action, note, user) {
      c.logs = c.logs || [];
      c.logs.push({ time: fmtTime(new Date()), user: user || "王春海", action: action, note: note || "" });
      return c;
    },
    statusTag: function (s) { return '<span class="tag ' + (STATUS[s] || "tag-gray") + '">' + esc(s) + "</span>"; },
    typeTag: function (t) { return '<span class="tag ' + (TYPE_TAG[t] || "tag-plain") + '">' + esc(t) + "</span>"; },
    flowSteps: function (c) {
      var done = {};
      (c.approvals || []).forEach(function (a) { done[a.node] = a; });
      var steps = [], pendingMarked = false;
      FLOW_NODES.forEach(function (n) {
        var a = done[n], st;
        if (a) st = /驳回/.test(a.result) ? "reject" : (/作废/.test(a.result) ? "withdraw" : "done");
        else if (c.status === "已完成" || c.status === "已作废") st = "wait";
        else if (!pendingMarked) { st = "cur"; pendingMarked = true; }
        else st = "wait";
        steps.push({ name: n, state: st, user: a ? a.user : "", time: a ? a.time : "", note: a ? a.note : "", result: a ? a.result : "" });
      });
      if (c.status === "已作废") {
        steps.push({ name: "作废合同", state: "withdraw", user: c.voidBy || "王春海", time: c.voidTime || "", note: c.voidReason || "合同作废", result: "作废" });
      }
      return steps;
    },
    flowHtml: function (c) {
      var steps = D.flowSteps(c);
      var ico = { done: "✓", cur: "…", reject: "✕", withdraw: "撤", wait: "" };
      return '<div class="tl">' + steps.map(function (s, i) {
        return '<div class="tl-item">' + (i < steps.length - 1 ? '<span class="tl-line"></span>' : "") +
          '<span class="tl-dot ' + s.state + '">' + (ico[s.state] || (i + 1)) + "</span>" +
          '<div class="tl-body"><div class="tl-name">' + esc(s.name) +
          (s.result ? '<span class="tag ' + (s.state === "reject" ? "tag-red" : s.state === "cur" ? "tag-orange" : "tag-green") + '">' + esc(s.result) + "</span>" : "") +
          "</div>" +
          '<div class="tl-meta">' + (s.user || "待处理") + (s.time ? " · " + s.time : "") + "</div>" +
          (s.note ? '<div class="tl-note">' + esc(s.note) + "</div>" : "") +
          "</div></div>";
      }).join("") + "</div>";
    },
    flowDrawer: function (c) {
      CJ.openDrawer({
        title: "审批流程 · " + c.no,
        width: "min(720px,94vw)",
        html: '<div class="form-group"><h4>流程信息</h4><div class="kv-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
          '<div class="kv"><span class="k">流程编号</span><span class="v">' + esc(c.flowNo) + "</span></div>" +
          '<div class="kv"><span class="k">流程名称</span><span class="v">支出合同审批</span></div>' +
          '<div class="kv"><span class="k">发起人</span><span class="v">' + esc(c.creator) + "</span></div>" +
          '<div class="kv"><span class="k">当前状态</span><span class="v">' + D.statusTag(c.status) + "</span></div>" +
          '<div class="kv"><span class="k">发起时间</span><span class="v">' + esc(c.createdAt) + "</span></div>" +
          '<div class="kv"><span class="k">审核节点</span><span class="v">' + esc(c.auditNode || "-") + "</span></div>" +
          "</div></div>" +
          '<div class="form-group"><h4>审批节点</h4>' + D.flowHtml(c) + "</div>",
        footer: '<button class="btn" data-close="1">关闭</button>'
      });
    }
  };

  window.CJEC = D;
})();
