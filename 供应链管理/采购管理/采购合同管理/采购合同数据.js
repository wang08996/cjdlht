/* =============================================================
   采购合同管理 · 演示数据与公共方法
   结构对齐演示系统 demo.cjdlkj.com/chain/procurement/purchase-contract
   localStorage: cjdl_purchase_contract_v2；数据被改乱执行 CJPC.reset()
   ============================================================= */
(function () {
  "use strict";

  var STORE = "cjdl_purchase_contract_v2";

  var TYPES = ["材料采购", "办公用品", "劳务费", "材料+施工", "车辆", "其他"];
  var SOURCES = ["手动创建", "比价确认"];
  var INVOICE_TYPES = ["专用发票", "普通发票", "无发票"];
  var SETTLE_TYPES = ["月结", "季结", "货到付款", "现结", "预付款", "其他"];
  var TAX_RATES = ["0%", "3%", "6%", "9%", "13%"];
  var STATUS = {
    "草稿": "tag-gray",
    "已提交审核": "tag-orange",
    "审核中": "tag-blue",
    "已完成": "tag-green",
    "已驳回": "tag-red",
    "已作废": "tag-gray"
  };
  var PAY_STATUS = {
    "待付款": "tag-orange",
    "部分付款": "tag-blue",
    "已付款": "tag-green"
  };

  var SUPPLIERS = [
    { name: "湖南省日晶照明科技有限责任公司", code: "GYS00012", contact: "周明", phone: "138****2210", category: "照明灯具" },
    { name: "湖南中邦电检科技有限公司", code: "GYS00008", contact: "李工", phone: "139****6621", category: "检测服务" },
    { name: "湖南健晟新能源科技有限公司", code: "GYS00015", contact: "陈总", phone: "137****3388", category: "新能源设备" },
    { name: "长沙恒飞电缆有限公司", code: "GYS00003", contact: "王经理", phone: "136****1145", category: "电线电缆" },
    { name: "河北鑫普源线缆有限公司", code: "GYS00021", contact: "张伟", phone: "135****9087", category: "电线电缆" },
    { name: "湖南湘能电力建设有限公司", code: "GYS00002", contact: "刘斌", phone: "133****5521", category: "电力施工" },
    { name: "郴州正泰机电设备有限公司", code: "GYS00007", contact: "黄磊", phone: "132****7710", category: "机电设备" },
    { name: "郴州宏达劳务有限公司", code: "GYS00011", contact: "邓队", phone: "131****6620", category: "劳务分包" },
    { name: "湖南瑞驰电气设备有限公司", code: "GYS00018", contact: "孙工", phone: "150****3021", category: "成套设备" },
    { name: "郴州市顺达办公用品商行", code: "GYS00025", contact: "曹敏", phone: "151****8802", category: "办公用品" }
  ];

  var PARTY_BS = [
    "湖南郴江电力科技有限公司",
    "湖南郴江智慧能源有限公司",
    "湖南郴江电力勘测设计咨询有限公司湘中分公司",
    "湖南郴江电力科技有限公司郴州分公司"
  ];

  var PROJECTS = [
    { name: "测试项目1029", code: "XM20261029000001", owner: "刘奕彤", contract: "测试项目1029合同", company: "集团总部" },
    { name: "电网项目102", code: "XM20261026000002", owner: "邓邝新", contract: "国网资兴配电项目合同", company: "郴州公司" },
    { name: "郴州市林邑大厦新能源项目1023", code: "XM20261023000003", owner: "刘洋", contract: "林邑大厦新能源项目合同", company: "郴州公司" },
    { name: "嘉禾县裕丰铸业有限公司光储项目", code: "XM20261008000010", owner: "刘奕彤", contract: "嘉禾裕丰铸业光储项目施工合同", company: "郴州公司" },
    { name: "郴州北湖机场分布式光伏发电项目", code: "XM20261111000010", owner: "邓邝新", contract: "北湖机场分布式光伏发电项目合同", company: "郴州公司" },
    { name: "桂阳本力电子能源管理协议（一期储能）", code: "XM20261112000002", owner: "张君彦", contract: "本力电子能源管理合同", company: "郴州公司" },
    { name: "格瑞普物资贸易配电工程", code: "XM20261016000001", owner: "刘洋", contract: "格瑞普物资贸易配电合同", company: "郴州公司" },
    { name: "苏仙区10kV及以下杆线搬迁工程", code: "XM20261013000001", owner: "张君彦", contract: "国网苏仙杆线搬迁合同", company: "郴州公司" }
  ];

  var PRODUCTS = [
    { name: "LED投光灯", brand: "日晶", spec: "100W 6500K IP66", unit: "套", price: 380, taxRate: "13%" },
    { name: "电力电缆", brand: "恒飞", spec: "YJV22-0.6/1kV-4×95", unit: "米", price: 185, taxRate: "13%" },
    { name: "低压配电箱", brand: "正泰", spec: "XL-21 600×400×200", unit: "台", price: 1680, taxRate: "13%" },
    { name: "镀锌钢管", brand: "鑫普源", spec: "DN100 × 6m", unit: "根", price: 320, taxRate: "13%" },
    { name: "预应力混凝土杆", brand: "中邦", spec: "Φ190 × 12m", unit: "根", price: 1150, taxRate: "13%" },
    { name: "劳务用工（技工）", brand: "宏达", spec: "持证电工 / 工日", unit: "工日", price: 420, taxRate: "3%" },
    { name: "A4复印纸", brand: "顺达", spec: "70g 500张/包", unit: "箱", price: 180, taxRate: "13%" },
    { name: "绝缘子", brand: "瑞驰", spec: "XP-70 瓷绝缘子", unit: "只", price: 68, taxRate: "13%" }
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
  function rateNum(r) { return parseFloat(String(r || "0").replace("%", "")) / 100; }

  /* 采购明细：含税金额 = 数量 × 含税单价；不含税单价 = 含税单价 / (1+税率) */
  function calcRow(r) {
    var qty = Number(r.qty || 0), price = Number(r.price || 0);
    r.amount = Math.round(qty * price * 100) / 100;
    r.priceNoTax = Math.round((price / (1 + rateNum(r.taxRate))) * 100) / 100;
    return r;
  }

  /* ---------- 项目分摊 ---------- */
  function normAlloc(a) {
    return {
      projectName: String(a.projectName || "").trim(),
      projectCode: String(a.projectCode || "").trim(),
      projectContract: String(a.projectContract || ""),
      qty: Math.round(Number(a.qty || 0) * 1000) / 1000,
      amount: Math.round(Number(a.amount || 0) * 100) / 100,
      note: String(a.note || "")
    };
  }
  function isMulti(c) {
    if (!c) return false;
    if (c.multiProject === "是") return true;
    if (c.multiProject === "否") return false;
    return hasAlloc(c); /* 旧数据无该字段：有分摊的按「是」处理 */
  }
  function allocOf(r) { return (r && r.allocations) || []; }
  function allocSum(r) {
    return allocOf(r).reduce(function (o, a) {
      o.qty += Number(a.qty || 0); o.amount += Number(a.amount || 0); return o;
    }, { qty: 0, amount: 0 });
  }
  /* 按项目汇总整个合同的分摊结果 */
  function allocSummary(c) {
    var map = {}, order = [];
    (c.details || []).forEach(function (r) {
      allocOf(r).forEach(function (a) {
        var k = a.projectName || "未指定项目";
        if (!map[k]) { map[k] = { projectName: k, projectCode: a.projectCode || "", projectContract: a.projectContract || "", qty: 0, amount: 0 }; order.push(k); }
        map[k].qty += Number(a.qty || 0);
        map[k].amount += Number(a.amount || 0);
        if (!map[k].projectContract && a.projectContract) map[k].projectContract = a.projectContract;
      });
    });
    return order.map(function (k) {
      var it = map[k];
      it.qty = Math.round(it.qty * 1000) / 1000;
      it.amount = Math.round(it.amount * 100) / 100;
      return it;
    });
  }
  function allocProjectNames(c) {
    return allocSummary(c).map(function (x) { return x.projectName; }).filter(function (n) { return n !== "未指定项目"; });
  }
  function hasAlloc(c) {
    return (c.details || []).some(function (r) { return allocOf(r).length > 0; });
  }

  function recalc(c) {
    /* 多项目分摊开关：历史数据无该字段时，有分摊明细的按「是」处理，其余默认「否」 */
    if (c.multiProject === undefined || c.multiProject === null || c.multiProject === "") {
      c.multiProject = (c.details || []).some(function (r) { return allocOf(r).length > 0; }) ? "是" : "否";
    }
    if (c.multiProject !== "是") {
      c.multiProject = "否";
      (c.details || []).forEach(function (r) { r.allocations = []; });
    }
    c.details = (c.details || []).map(function (r) {
      return calcRow({
        product: r.product, brand: r.brand, spec: r.spec, source: r.source || "采购",
        unit: r.unit, qty: r.qty, price: r.price, taxRate: r.taxRate, note: r.note || "",
        allocations: (r.allocations || []).map(normAlloc)
      });
    });
    c.amount = Math.round(c.details.reduce(function (a, r) { return a + Number(r.amount || 0); }, 0) * 100) / 100;
    c.paid = Math.round(Number(c.paid || 0) * 100) / 100;
    c.invoiced = Math.round(Number(c.invoiced === undefined || c.invoiced === "" ? c.amount : c.invoiced) * 100) / 100;
    c.unpaid = Math.round((c.amount - c.paid) * 100) / 100;
    c.payStatus = c.paid <= 0 ? "待付款" : (c.paid >= c.amount ? "已付款" : "部分付款");
    return c;
  }

  /* 审批节点：发起 → 采购部负责人 → 总经理 → 结束 */
  var FLOW_NODES = ["创建合同", "提交申请", "采购部负责人审批", "总经理审批", "流程结束"];

  function autoApprovals(c) {
    var t0 = c.createdAt;
    var list = [{ node: "创建合同", user: c.creator, result: "创建", time: t0, note: "来源：" + c.source }];
    var st = c.status;
    if (st === "草稿") return list;
    list.push({ node: "提交申请", user: c.creator, result: "提交", time: addMin(t0, 3), note: "提交至采购部负责人" });
    if (st === "已提交审核") return list;
    if (st === "已驳回") {
      list.push({ node: "采购部负责人审批", user: (c.auditor && c.auditor !== "-") ? c.auditor : "刘楚攀", result: "驳回", time: addMin(t0, 95), note: "合同金额与比价单不一致，请核实后再提交" });
      return list;
    }
    list.push({ node: "采购部负责人审批", user: (c.auditor && c.auditor !== "-") ? c.auditor : "刘楚攀", result: "通过", time: addMin(t0, 95), note: "采购内容与比价结果一致" });
    if (st === "审核中") return list;
    if (st === "已作废") {
      list.push({ node: "总经理审批", user: "王春海", result: "作废", time: addMin(t0, 260), note: "供应商无法供货，合同作废" });
      return list;
    }
    list.push({ node: "总经理审批", user: "王春海", result: "通过", time: addMin(t0, 260), note: "同意" });
    list.push({ node: "流程结束", user: "系统", result: "完成", time: addMin(t0, 262), note: "审批完成，合同生效" });
    return list;
  }

  function defaultLogs(c) {
    var arr = [{ time: c.createdAt, user: c.creator, action: "创建合同", note: "来源：" + c.source }];
    if (c.status !== "草稿") arr.push({ time: addMin(c.createdAt, 3), user: c.creator, action: "提交审批", note: "提交至采购部负责人" });
    if (c.status === "已完成") arr.push({ time: addMin(c.createdAt, 262), user: "系统", action: "审批完成", note: "合同生效" });
    if (c.status === "已作废") arr.push({ time: addMin(c.createdAt, 260), user: "王春海", action: "作废合同", note: "供应商无法供货" });
    if (c.status === "已驳回") arr.push({ time: addMin(c.createdAt, 95), user: (c.auditor && c.auditor !== "-") ? c.auditor : "刘楚攀", action: "审批驳回", note: "合同金额与比价单不一致" });
    return arr;
  }

  function make(o) {
    var c = {
      no: "", name: "", type: "材料采购", supplier: "", supplierCode: "", partyB: "",
      projectName: "", projectCode: "", projectContract: "", signDate: "", source: "手动创建",
      status: "草稿", auditor: "-", creator: "邝嘉勉", createdAt: "",
      remind: false, remindCycle: "-", remindDate: "", remindWays: [],
      invoiceType: "专用发票", settleType: "月结", taxRate: "13%",
      remark: "", attachments: [], details: [], payments: [], invoices: [],
      approvals: [], logs: [], flowNo: ""
    };
    Object.keys(o).forEach(function (k) { if (o[k] !== undefined) c[k] = o[k]; });
    if (!c.createdAt) c.createdAt = fmtTime(new Date());
    if (!c.signDate) c.signDate = c.createdAt.slice(0, 10);
    if (!c.flowNo) c.flowNo = "FL-" + c.no.replace(/^CGHT/, "");
    if (!c.details.length) {
      c.details = [{ product: c.type === "办公用品" ? "A4复印纸" : "电力电缆", brand: c.type === "办公用品" ? "顺达" : "恒飞",
        spec: c.type === "办公用品" ? "70g 500张/包" : "YJV22-0.6/1kV-4×95", source: c.source, unit: c.type === "办公用品" ? "箱" : "米",
        qty: 1, price: c.amount || 0, taxRate: c.taxRate }];
    }
    recalc(c);
    if (!c.approvals.length) c.approvals = autoApprovals(c);
    if (!c.logs.length) c.logs = defaultLogs(c);
    if (c.status === "已提交审核") c.auditor = "刘楚攀";
    else if (c.status === "审核中") c.auditor = "王春海";
    else if (c.status === "已驳回" && c.auditor === "-") c.auditor = "刘楚攀";
    return c;
  }

  var SEED = [
    make({
      no: "CGHT20261214000029", name: "caiddddd", type: "材料采购", supplier: "湖南省日晶照明科技有限责任公司",
      supplierCode: "GYS00012", partyB: "", projectName: "", projectContract: "", signDate: "2026-12-14",
      source: "手动创建", status: "已完成", creator: "邝嘉勉", createdAt: "2026-12-14 10:07:35",
      invoiceType: "专用发票", settleType: "月结", taxRate: "13%", paid: 0, invoiced: 1000,
      details: [{ product: "LED投光灯", brand: "日晶", spec: "100W 6500K IP66", source: "手动创建", unit: "套", qty: 2, price: 500, taxRate: "13%" }],
      remark: "现场临时补料，含运费。"
    }),
    make({
      no: "CGHT20261128000028", name: "2255", type: "材料采购", supplier: "湖南省日晶照明科技有限责任公司",
      supplierCode: "GYS00012", signDate: "2026-11-28", source: "手动创建", status: "已提交审核",
      creator: "郴江管理员2", createdAt: "2026-11-28 10:51:25", paid: 0,
      details: [{ product: "LED投光灯", brand: "日晶", spec: "50W 4000K", source: "手动创建", unit: "套", qty: 1, price: 200, taxRate: "13%" }]
    }),
    make({
      no: "CGHT20261127000027", name: "test", type: "材料采购", supplier: "湖南省日晶照明科技有限责任公司",
      supplierCode: "GYS00012", signDate: "2026-11-27", source: "手动创建", status: "已提交审核",
      creator: "郴江管理员2", createdAt: "2026-11-27 20:38:03", paid: 0,
      details: [{ product: "LED投光灯", brand: "日晶", spec: "100W 6500K", source: "手动创建", unit: "套", qty: 4, price: 550, taxRate: "13%" }]
    }),
    make({
      no: "CGHT20261126000026", name: "test", type: "材料采购", supplier: "湖南省日晶照明科技有限责任公司",
      supplierCode: "GYS00012", signDate: "2026-11-26", source: "手动创建", status: "已提交审核",
      creator: "郴江管理员2", createdAt: "2026-11-26 20:13:01", paid: 0,
      details: [{ product: "LED投光灯", brand: "日晶", spec: "200W 投光灯", source: "手动创建", unit: "套", qty: 2, price: 500, taxRate: "13%" }]
    }),
    make({
      no: "CGHT20261029000024", name: "测试项目1029采购合同", type: "材料采购", supplier: "湖南中邦电检科技有限公司",
      supplierCode: "GYS00008", partyB: "湖南郴江电力勘测设计咨询有限公司湘中分公司",
      projectName: "测试项目1029", projectCode: "XM20261029000001", projectContract: "测试项目1029合同",
      signDate: "2026-10-29", source: "比价确认", status: "已完成", creator: "邝嘉勉", createdAt: "2026-10-29 14:41:19",
      paid: 10600, invoiced: 0, invoiceType: "专用发票", settleType: "货到付款", taxRate: "6%",
      details: [{ product: "检测服务费", brand: "中邦", spec: "配电设备交接试验", source: "比价确认", unit: "项", qty: 1, price: 10600, taxRate: "6%" }],
      payments: [{ no: "FK202611020001", amount: 10600, date: "2026-11-02", status: "已付款", way: "银行转账" }],
      invoices: [{ no: "FP202611030001", type: "专用发票", amount: 10600, date: "2026-11-03" }],
      remark: "比价单 BJ20261028000003 确认。"
    }),
    make({
      no: "CGHT20261026000023", name: "电网项目102采购合同", type: "材料采购", supplier: "湖南健晟新能源科技有限公司",
      supplierCode: "GYS00015", partyB: "湖南郴江电力科技有限公司",
      projectName: "电网项目102", projectCode: "XM20261026000002", projectContract: "国网资兴配电项目合同",
      signDate: "2026-10-29", source: "比价确认", status: "已提交审核", creator: "邝嘉勉", createdAt: "2026-10-26 17:17:00",
      paid: 0, invoiced: 120, auditor: "刘楚攀",
      details: [{ product: "绝缘子", brand: "瑞驰", spec: "XP-70 瓷绝缘子", source: "比价确认", unit: "只", qty: 1, price: 120, taxRate: "13%" }]
    }),
    make({
      no: "CGHT20261023000022", name: "郴州市林邑大厦新能源项目1023采购合同", type: "材料采购",
      supplier: "长沙恒飞电缆有限公司", supplierCode: "GYS00003", partyB: "湖南郴江智慧能源有限公司",
      projectName: "郴州市林邑大厦新能源项目1023", projectCode: "XM20261023000003", projectContract: "林邑大厦新能源项目合同",
      signDate: "2026-10-23", source: "比价确认", status: "已完成", creator: "邝嘉勉", createdAt: "2026-10-23 11:53:27",
      paid: 0, invoiced: 4800, invoiceType: "专用发票", settleType: "预付款", taxRate: "13%",
      details: [{ product: "电力电缆", brand: "恒飞", spec: "YJV22-0.6/1kV-4×95", source: "比价确认", unit: "米", qty: 24, price: 200, taxRate: "13%" }],
      remind: true, remindCycle: "每周", remindDate: "2026-12-18",
      remark: "预付 30%，货到验收后付清。"
    }),
    make({
      no: "CGHT20261013000021", name: "电网项目102采购合同", type: "材料采购", supplier: "河北鑫普源线缆有限公司",
      supplierCode: "GYS00021", partyB: "电网项目102", projectName: "电网项目102", projectCode: "XM20261026000002",
      projectContract: "国网资兴配电项目合同", signDate: "2026-10-13", source: "比价确认", status: "已完成",
      creator: "邝嘉勉", createdAt: "2026-10-13 15:49:38", paid: 0, invoiced: 320,
      details: [{ product: "镀锌钢管", brand: "鑫普源", spec: "DN100 × 6m", source: "比价确认", unit: "根", qty: 1, price: 320, taxRate: "13%" }]
    }),
    make({
      no: "CGHT20261013000020", name: "电网项目102采购合同", type: "材料采购", supplier: "湖南健晟新能源科技有限公司",
      supplierCode: "GYS00015", partyB: "电网项目102", projectName: "电网项目102", projectCode: "XM20261026000002",
      projectContract: "国网资兴配电项目合同", signDate: "2026-10-13", source: "比价确认", status: "已作废",
      creator: "邝嘉勉", createdAt: "2026-10-13 15:48:00", paid: 0, invoiced: 120, amount: 120, remark: "重复录入，已作废。"
    }),
    make({
      no: "CGHT20261012000019", name: "日晶照明采购合同", type: "材料采购", supplier: "湖南省日晶照明科技有限责任公司",
      supplierCode: "GYS00012", partyB: "湖南郴江电力科技有限公司郴州分公司", projectName: "嘉禾县裕丰铸业有限公司光储项目",
      projectCode: "XM20261008000010", projectContract: "嘉禾裕丰铸业光储项目施工合同", signDate: "2026-10-12",
      source: "手动创建", status: "已完成", creator: "邝嘉勉", createdAt: "2026-10-12 20:28:34", paid: 0, invoiced: 50,
      details: [{ product: "LED投光灯", brand: "日晶", spec: "50W 4000K", source: "手动创建", unit: "套", qty: 1, price: 50, taxRate: "13%" }]
    }),
    make({
      no: "CGHT20261118000032", name: "项目部办公用车采购合同", type: "车辆", supplier: "郴州正泰机电设备有限公司",
      supplierCode: "GYS00007", partyB: "湖南郴江电力科技有限公司", signDate: "2026-11-18", source: "手动创建",
      status: "已完成", creator: "王艳", createdAt: "2026-11-18 09:12:40", amount: 45800, paid: 30000,
      invoiced: 20000,
      invoiceType: "专用发票", settleType: "预付款", taxRate: "13%",
      details: [
        { product: "工程皮卡", brand: "长城", spec: "2.0T 四驱", source: "手动创建", unit: "台", qty: 1, price: 39800, taxRate: "13%" },
        { product: "车辆上牌及保险", brand: "-", spec: "-", source: "手动创建", unit: "项", qty: 1, price: 6000, taxRate: "6%" }
      ],
      payments: [{ no: "FK202611220002", amount: 30000, date: "2026-11-22", status: "已付款", way: "银行转账" }],
      invoices: [{ no: "FP202611250001", type: "专用发票", amount: 25800, date: "2026-11-25" }],
      remark: "首付 30,000 元，余款验收后支付。"
    }),
    make({
      no: "CGHT20261212000030", name: "项目部办公用品采购", type: "办公用品", supplier: "郴州市顺达办公用品商行",
      supplierCode: "GYS00025", partyB: "湖南郴江电力科技有限公司", projectName: "嘉禾县裕丰铸业有限公司光储项目",
      projectCode: "XM20261008000010", signDate: "2026-12-12", source: "手动创建", status: "草稿",
      creator: "王艳", createdAt: "2026-12-12 16:20:11", amount: 3600, paid: 0, invoiced: 3600,
      multiProject: "是",
      details: [
        { product: "A4复印纸", brand: "顺达", spec: "70g 500张/包", source: "手动创建", unit: "箱", qty: 15, price: 180, taxRate: "13%",
          allocations: [
            { projectName: "嘉禾县裕丰铸业有限公司光储项目", projectCode: "XM20261008000010", projectContract: "嘉禾裕丰铸业光储项目施工合同", qty: 9, amount: 1620, note: "项目部" },
            { projectName: "桂阳本力电子能源管理协议（一期储能）", projectCode: "XM20261112000002", projectContract: "本力电子能源管理合同", qty: 4, amount: 720, note: "" }
          ] },
        { product: "档案盒", brand: "顺达", spec: "A4 加厚", source: "手动创建", unit: "个", qty: 50, price: 18, taxRate: "13%" }
      ],
      remark: "项目部日常办公耗材。"
    }),
    make({
      no: "CGHT20261205000031", name: "北湖机场光伏劳务分包合同", type: "劳务费", supplier: "郴州宏达劳务有限公司",
      supplierCode: "GYS00011", partyB: "湖南郴江智慧能源有限公司", projectName: "郴州北湖机场分布式光伏发电项目",
      projectCode: "XM20261111000010", projectContract: "北湖机场分布式光伏发电项目合同", signDate: "2026-12-05",
      source: "手动创建", status: "已驳回", creator: "刘洋", createdAt: "2026-12-05 10:32:00", amount: 150000, paid: 0,
      auditor: "刘楚攀", settleType: "月结", taxRate: "3%",
      details: [{ product: "劳务用工（技工）", brand: "宏达", spec: "持证电工 / 工日", source: "手动创建", unit: "工日", qty: 357, price: 420, taxRate: "3%" }],
      remark: "按实结算，月度计量。"
    }),
    make({
      no: "CGHT20261124000033", name: "配电箱及成套设备采购合同", type: "材料采购", supplier: "湖南瑞驰电气设备有限公司",
      supplierCode: "GYS00018", partyB: "湖南郴江电力科技有限公司", projectName: "苏仙区10kV及以下杆线搬迁工程",
      projectCode: "XM20261013000001", projectContract: "国网苏仙杆线搬迁合同", signDate: "2026-11-24",
      source: "比价确认", status: "审核中", creator: "张君彦", createdAt: "2026-11-24 14:08:22", amount: 128600, paid: 0,
      multiProject: "是",
      auditor: "刘楚攀", settleType: "月结", taxRate: "13%",
      details: [
        { product: "低压配电箱", brand: "正泰", spec: "XL-21 600×400×200", source: "比价确认", unit: "台", qty: 12, price: 1680, taxRate: "13%",
          allocations: [
            { projectName: "苏仙区10kV及以下杆线搬迁工程", projectCode: "XM20261013000001", projectContract: "国网苏仙杆线搬迁合同", qty: 7, amount: 11760, note: "主线杆位设备" },
            { projectName: "郴州北湖机场分布式光伏发电项目", projectCode: "XM20261111000010", projectContract: "北湖机场分布式光伏发电项目合同", qty: 3, amount: 5040, note: "" },
            { projectName: "郴州市林邑大厦新能源项目1023", projectCode: "XM20261023000003", projectContract: "林邑大厦新能源项目合同", qty: 2, amount: 3360, note: "" }
          ] },
        { product: "电力电缆", brand: "恒飞", spec: "YJV22-0.6/1kV-4×95", source: "比价确认", unit: "米", qty: 488, price: 185, taxRate: "13%",
          allocations: [
            { projectName: "苏仙区10kV及以下杆线搬迁工程", projectCode: "XM20261013000001", projectContract: "国网苏仙杆线搬迁合同", qty: 300, amount: 55500, note: "第一批 300 米" },
            { projectName: "格瑞普物资贸易配电工程", projectCode: "XM20261016000001", projectContract: "格瑞普物资贸易配电合同", qty: 100, amount: 18500, note: "" }
          ] }
      ],
      remark: "比价单 BJ20261122000006，含运输与卸货。"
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
    STORE: STORE,
    TYPES: TYPES, SOURCES: SOURCES, INVOICE_TYPES: INVOICE_TYPES, SETTLE_TYPES: SETTLE_TYPES,
    TAX_RATES: TAX_RATES, STATUS: STATUS, PAY_STATUS: PAY_STATUS,
    SUPPLIERS: SUPPLIERS, PARTY_BS: PARTY_BS, PROJECTS: PROJECTS, PRODUCTS: PRODUCTS,
    money: money, esc: esc, clone: clone, recalc: recalc, calcRow: calcRow,
    normAlloc: normAlloc, allocOf: allocOf, allocSum: allocSum,
    allocSummary: allocSummary, allocProjectNames: allocProjectNames, hasAlloc: hasAlloc, isMulti: isMulti,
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
    remove: function (no) {
      var arr = load().filter(function (x) { return x.no !== no; });
      save(arr);
    },
    nextNo: function () {
      var arr = load(), day = fmtDate(new Date()).replace(/-/g, ""), max = 0;
      arr.forEach(function (x) {
        var m = String(x.no).match(/(\d{14})$/);
        if (m && m[1].slice(0, 8) === day) max = Math.max(max, parseInt(m[1].slice(8), 10));
      });
      return "CGHT" + day + ("00000" + (max + 1)).slice(-6);
    },
    initFlow: function (c) {
      c.approvals = [{ node: "创建合同", user: c.creator, result: "创建", time: c.createdAt, note: "来源：" + c.source }];
      c.logs = [{ time: c.createdAt, user: c.creator, action: "创建合同", note: "来源：" + c.source }];
      return c;
    },
    log: function (c, action, note, user) {
      c.logs = c.logs || [];
      c.logs.push({ time: fmtTime(new Date()), user: user || "王春海", action: action, note: note || "" });
      return c;
    },
    statusTag: function (s) { return '<span class="tag ' + (STATUS[s] || "tag-gray") + '">' + esc(s) + "</span>"; },
    payTag: function (s) { return '<span class="tag ' + (PAY_STATUS[s] || "tag-gray") + '">' + esc(s) + "</span>"; },
    flowSteps: function (c) {
      var done = {};
      (c.approvals || []).forEach(function (a) { done[a.node] = a; });
      var steps = [], pendingMarked = false;
      FLOW_NODES.forEach(function (n) {
        var a = done[n];
        var st;
        if (a) {
          st = /驳回/.test(a.result) ? "reject" : (/作废/.test(a.result) ? "withdraw" : "done");
        } else if (c.status === "已完成" || c.status === "已作废") {
          st = "wait";
        } else if (!pendingMarked) {
          st = "cur"; pendingMarked = true;
        } else {
          st = "wait";
        }
        steps.push({ name: n, state: st, user: a ? a.user : "", time: a ? a.time : "", note: a ? a.note : "", result: a ? a.result : "" });
      });
      if (c.status === "已作废" && !done["作废合同"]) {
        steps.push({ name: "作废合同", state: "withdraw", user: c.voidBy || "王春海", time: c.voidTime || "", note: c.voidReason || "合同作废", result: "作废" });
      }
      return steps;
    },
    flowHtml: function (c) {
      var steps = D.flowSteps(c);
      var ico = { done: "✓", cur: "…", reject: "✕", withdraw: "撤", wait: "" };
      return '<div class="tl">' + steps.map(function (s, i) {
        return '<div class="tl-item">' +
          (i < steps.length - 1 ? '<span class="tl-line"></span>' : "") +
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
          '<div class="kv"><span class="k">流程名称</span><span class="v">采购合同审批</span></div>' +
          '<div class="kv"><span class="k">发起人</span><span class="v">' + esc(c.creator) + "</span></div>" +
          '<div class="kv"><span class="k">当前状态</span><span class="v">' + D.statusTag(c.status) + "</span></div>" +
          '<div class="kv"><span class="k">发起时间</span><span class="v">' + esc(c.createdAt) + "</span></div>" +
          '<div class="kv"><span class="k">审核人</span><span class="v">' + esc(c.auditor || "-") + "</span></div>" +
          "</div></div>" +
          '<div class="form-group"><h4>审批节点</h4>' + D.flowHtml(c) + "</div>",
        footer: '<button class="btn" data-close="1">关闭</button>'
      });
    }
  };

  window.CJPC = D;
})();
