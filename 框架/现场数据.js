/* =============================================================
   现场管理 · 演示数据与公共工具（PC 原型）
   数据口径与小程序原型一致：项目名、人员、车辆、机械、周计划示例
   ============================================================= */
window.CJS = (function () {
  "use strict";

  var PROJECTS = [
    { code: "XM2026-041", name: "园垄线10kV改造工程", manager: "刘德海", dept: "郴州公司/项目一部", area: "苏仙区" },
    { code: "XM2026-042", name: "珠东线配电自动化改造", manager: "杨小波", dept: "郴州公司/项目二部", area: "苏仙区" },
    { code: "XM2026-023", name: "高速杆迁瓦窑坪支线工程", manager: "李志强", dept: "郴州公司/项目一部", area: "北湖区" },
    { code: "XM2026-018", name: "嘉禾县农网巩固提升工程", manager: "王建国", dept: "郴州公司/项目三部", area: "嘉禾县" },
    { code: "XM2026-035", name: "苏仙区小区供配电改造", manager: "何建明", dept: "郴州公司/项目二部", area: "苏仙区" },
    { code: "XM2026-047", name: "10kV白露塘线迁改工程", manager: "黄政", dept: "郴州公司/项目一部", area: "北湖区" },
    { code: "XM2026-052", name: "湘南物流园屋顶分布式光伏及充电桩项目", manager: "王建国", dept: "常德公司/项目一部", area: "北湖区" },
    { code: "XM2026-058", name: "碧桂园配电房新建工程", manager: "刘洋", dept: "郴州公司/项目二部", area: "苏仙区" }
  ];

  var WORKERS = [
    { name: "黄志远", type: "自有", role: "现场负责人", ins: "ok", insText: "保险有效" },
    { name: "刘建国", type: "自有", role: "队长", ins: "ok", insText: "保险有效" },
    { name: "陈立军", type: "自有", role: "队长", ins: "ok", insText: "保险有效" },
    { name: "张强", type: "外包", role: "队长", ins: "ok", insText: "保险有效" },
    { name: "唐良辉", type: "外包", role: "队长", ins: "warn", insText: "保险11/18到期" },
    { name: "王大伟", type: "自有", role: "技工", ins: "ok", insText: "保险有效" },
    { name: "李军", type: "自有", role: "技工", ins: "ok", insText: "保险有效" },
    { name: "刘文兵", type: "自有", role: "技工", ins: "ok", insText: "保险有效" },
    { name: "张喜明", type: "自有", role: "技工", ins: "ok", insText: "保险有效" },
    { name: "周正权", type: "外包", role: "技工", ins: "ok", insText: "保险有效" },
    { name: "朱伟林", type: "自有", role: "技工", ins: "ok", insText: "保险有效" },
    { name: "黄勇", type: "外包", role: "技工", ins: "ok", insText: "保险有效" },
    { name: "唐良辉", type: "外包", role: "技工", ins: "warn", insText: "保险11/18到期" },
    { name: "何文波", type: "自有", role: "技工", ins: "ok", insText: "保险有效" },
    { name: "廖贵东", type: "自有", role: "技工", ins: "ok", insText: "保险有效" },
    { name: "李铁牛", type: "外包", role: "副工", ins: "ok", insText: "保险有效" },
    { name: "刘海", type: "自有", role: "副工", ins: "ok", insText: "保险有效" },
    { name: "陈小兵", type: "外包", role: "副工", ins: "ok", insText: "保险有效" },
    { name: "张二狗", type: "外包", role: "副工", ins: "bad", insText: "保险过期" },
    { name: "胡教成", type: "外包", role: "副工", ins: "ok", insText: "保险有效" },
    { name: "李维见", type: "外包", role: "副工", ins: "ok", insText: "保险有效" },
    { name: "杨再建", type: "外包", role: "副工", ins: "ok", insText: "保险有效" }
  ];

  var CARS = [
    { plate: "湘L·D1234", type: "皮卡车" },
    { plate: "湘L·T5678", type: "工程车" },
    { plate: "湘L·E9012", type: "面包车" },
    { plate: "湘L·K3456", type: "货车" }
  ];

  var MACHINES = [
    { name: "汽车吊", unit: "台", price: 1800, vendor: "郴州正泰机械租赁有限公司", plate: "湘L·D8888", driver: "王师傅" },
    { name: "挖掘机", unit: "台", price: 1500, vendor: "郴州宏达工程机械有限公司", plate: "湘L·E6666", driver: "何师傅" },
    { name: "炮机", unit: "台", price: 1600, vendor: "郴州宏达工程机械有限公司", plate: "湘L·E6688", driver: "李师傅" },
    { name: "顶管机", unit: "台", price: 2200, vendor: "湖南湘能非开挖工程有限公司", plate: "无", driver: "—" },
    { name: "随车吊", unit: "台", price: 1700, vendor: "郴州正泰机械租赁有限公司", plate: "湘L·D8866", driver: "张师傅" },
    { name: "渣土车", unit: "台", price: 1200, vendor: "郴州顺达运输有限公司", plate: "湘L·K7788", driver: "刘师傅" },
    { name: "压路机", unit: "台", price: 1400, vendor: "郴州宏达工程机械有限公司", plate: "无", driver: "—" }
  ];

  var TASK_HISTORY = ["放线", "顶管", "基础开挖", "立杆", "架线", "放线撤线", "砌井", "电缆敷设", "设备安装"];
  var SUB_UNITS = ["米", "方", "项", "人天", "台班"];

  var WD = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function fmtMD(d) { return (d.getMonth() + 1) + "/" + d.getDate(); }
  function fmtDate(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function fmtStamp(d) { return fmtDate(d) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()); }
  function dayOf(off) { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + off); return d; }
  function weekNoOf(d) {
    var onejan = new Date(d.getFullYear(), 0, 1);
    return Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
  }
  function mondayOf(d) {
    var x = new Date(d); var day = x.getDay() || 7;
    x.setDate(x.getDate() - day + 1); return x;
  }
  function projByCode(c) { return PROJECTS.filter(function (p) { return p.code === c; })[0]; }
  function projByName(n) { return PROJECTS.filter(function (p) { return p.name === n; })[0]; }
  function money(n) { return "¥" + (Math.round(n * 100) / 100).toLocaleString("zh-CN"); }
  function trimNum(n) { return Math.round(n * 100) / 100; }
  function riskTag(r) {
    var cls = r === "V" || r === "IV" ? "tag-red" : r === "III" ? "tag-orange" : "tag-blue";
    return '<span class="tag ' + cls + '">风险 ' + r + '</span>';
  }

  /* 本周概排（供日计划继承） */
  function weekRough() {
    return {
      "0": [
        { proj: "湘南物流园屋顶分布式光伏及充电桩项目", task: "放线", risk: "IV", req: "戴好安全带，注意邻近带电体", leader: "黄志远", tech: 12, helper: 4, car: "湘L·D1234", machine: "汽车吊1台、挖掘机1台" },
        { proj: "高速杆迁瓦窑坪支线工程", task: "基础开挖、砌井", risk: "I", req: "注意基坑坍塌", leader: "陈立军", tech: 4, helper: 2, car: "", machine: "无" }
      ],
      "2": [
        { proj: "园垄线10kV改造工程", task: "立杆", risk: "III", req: "立杆前确认基础强度，坑边禁止站人", leader: "黄志远", tech: 3, helper: 2, car: "湘L·D1234", machine: "挖掘机1台、汽车吊1台" },
        { proj: "珠东线配电自动化改造", task: "顶管", risk: "IV", req: "注意基坑防护，作业前通风检测", leader: "陈立军", tech: 4, helper: 1, car: "湘L·T5678", machine: "顶管机1台" }
      ],
      "4": [
        { proj: "高速杆迁瓦窑坪支线工程", task: "基础开挖", risk: "IV", req: "放坡", leader: "陈立军", tech: 4, helper: 1, car: "", machine: "挖掘机1台" }
      ]
    };
  }

  /* ---------- 日计划：按日期取当日作业任务（日计划列表 / 详情共用） ---------- */
  var DAY_EXTRA = {
    "2026-11-18": [
      { proj: "湘南物流园屋顶分布式光伏及充电桩项目", task: "放线", risk: "IV", req: "戴好安全带，注意邻近带电体，屋面作业挂设安全绳", loc: "郴州市北湖区湘南物流园A3仓屋面", leader: "黄志远", captain: "张强", workers: ["王大伟", "李军", "刘文兵", "朱伟林"], helpers: ["李铁牛", "胡教成"], machine: "汽车吊1台、挖掘机1台" },
      { proj: "高速杆迁瓦窑坪支线工程", task: "基础开挖、砌井", risk: "II", req: "注意基坑坍塌，雨后及时排水", loc: "郴州市北湖区瓦窑坪村", leader: "陈立军", captain: "刘建国", workers: ["周正权", "黄勇"], helpers: ["陈小兵"], machine: "挖掘机1台" }
    ]
  };

  var WD = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

  function toDayTask(t) {
    return {
      proj: t.proj, task: t.task, risk: t.risk || "I",
      req: t.note || t.req || "", loc: t.loc || (t.fromWeek ? "由周计划带出，未填写作业地点" : "现场"),
      leader: t.leader || "", captain: t.captain || "",
      workers: t.workers || [], helpers: t.helpers || [],
      machine: t.machine || "无", car: t.car || "未派车"
    };
  }

  function dayPlanOf(dateStr) {
    var d = new Date(dateStr.replace(/-/g, "/"));
    var idx = (d.getDay() + 6) % 7;
    var wp = null;
    WEEK_PLANS.forEach(function (w) {
      var s = new Date(w.start.replace(/-/g, "/")), e = new Date(w.end.replace(/-/g, "/"));
      if (d >= s && d <= e) wp = w;
    });
    var raw = DAY_EXTRA[dateStr] ? DAY_EXTRA[dateStr] : (wp ? wp.tasks.filter(function (t) { return t.day === idx; }) : []);
    var tasks = raw.map(toDayTask);
    if (!DAY_EXTRA[dateStr] && raw.length) tasks.forEach(function (t) { t.fromWeek = true; });
    var today = new Date();
    var isPast = d < new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return {
      date: dateStr, weekNo: wp ? wp.week : "", tasks: tasks,
      status: tasks.length ? (isPast ? "published" : "draft") : "none",
      fromWeek: !DAY_EXTRA[dateStr] && raw.length > 0
    };
  }

  function dayCounts(p) {
    var projN = {}, people = {}, machN = 0;
    p.tasks.forEach(function (t) {
      projN[t.proj] = 1;
      if (t.leader) people[t.leader] = 1;
      if (t.captain) people[t.captain] = 1;
      (t.workers || []).forEach(function (w) { people[w] = 1; });
      (t.helpers || []).forEach(function (w) { people[w] = 1; });
      if (t.machine && t.machine !== "无") machN += (t.machine.match(/、/g) || []).length + 1;
    });
    return { proj: Object.keys(projN).length, work: p.tasks.length, people: Object.keys(people).length, mach: machN };
  }

  /* ---------- 日完工：按日期存 5 类明细（点工 / 机械工时 / 外协 / 产值 / 隐蔽） ---------- */
  var DAY_DONE = {
    "2026-11-18": {
      submitted: false, photos: 2,
      note: "屋面放线完成 A3 仓西侧 1/2 区域；瓦窑坪基础开挖至设计标高，已砌井 2 座。",
      point: [
        { proj: "湘南物流园屋顶分布式光伏及充电桩项目", name: "黄志远", days: 1, ot: 0, note: "带队放线" },
        { proj: "湘南物流园屋顶分布式光伏及充电桩项目", name: "张强", days: 1, ot: 2, note: "屋面安全监护" },
        { proj: "湘南物流园屋顶分布式光伏及充电桩项目", name: "王大伟", days: 1, ot: 0, note: "" },
        { proj: "湘南物流园屋顶分布式光伏及充电桩项目", name: "李军", days: 1, ot: 0, note: "" },
        { proj: "湘南物流园屋顶分布式光伏及充电桩项目", name: "刘文兵", days: 1, ot: 0, note: "" },
        { proj: "湘南物流园屋顶分布式光伏及充电桩项目", name: "朱伟林", days: 0.5, ot: 0, note: "上午撤线" },
        { proj: "高速杆迁瓦窑坪支线工程", name: "陈立军", days: 1, ot: 0, note: "带队开挖" },
        { proj: "高速杆迁瓦窑坪支线工程", name: "刘建国", days: 1, ot: 0, note: "" },
        { proj: "高速杆迁瓦窑坪支线工程", name: "周正权", days: 1, ot: 0, note: "" },
        { proj: "高速杆迁瓦窑坪支线工程", name: "黄勇", days: 1, ot: 1, note: "夜间排水看护" },
        { proj: "高速杆迁瓦窑坪支线工程", name: "李铁牛", days: 1, ot: 0, note: "" },
        { proj: "高速杆迁瓦窑坪支线工程", name: "陈小兵", days: 1, ot: 0, note: "" },
        { proj: "高速杆迁瓦窑坪支线工程", name: "胡教成", days: 1, ot: 0, note: "" }
      ],
      machine: [
        { proj: "湘南物流园屋顶分布式光伏及充电桩项目", machine: "汽车吊", plate: "湘L·E9012", start: "08:00", end: "12:00", hours: 4, price: 1800, from: "机械申请 JX-20261118-001" },
        { proj: "高速杆迁瓦窑坪支线工程", machine: "挖掘机", plate: "湘L·K3456", start: "08:30", end: "17:30", hours: 8, price: 1500, from: "机械申请 JX-20261118-002" }
      ],
      sub: [
        { proj: "高速杆迁瓦窑坪支线工程", unit: "郴州宏基建工队", qty: 26, unitName: "方", amount: 2340, note: "基础开挖土方外运" }
      ],
      output: [
        { proj: "湘南物流园屋顶分布式光伏及充电桩项目", item: "光伏组件支架安装", unit: "组", qty: 42, price: 380 },
        { proj: "高速杆迁瓦窑坪支线工程", item: "砖砌检查井", unit: "座", qty: 2, price: 1650 }
      ],
      hidden: [
        { proj: "高速杆迁瓦窑坪支线工程", note: "3#井基础钢筋隐蔽，钢筋间距 200mm，保护层 40mm，验收合格", photos: 3 }
      ]
    },
    "2026-11-17": {
      submitted: true, photos: 1,
      note: "园垄线 K2+300 立杆 3 基，瓦窑坪基础开挖完成 1 基。",
      point: [
        { proj: "园垄线10kV改造工程", name: "黄志远", days: 1, ot: 0, note: "" },
        { proj: "园垄线10kV改造工程", name: "王大伟", days: 1, ot: 0, note: "" },
        { proj: "园垄线10kV改造工程", name: "李军", days: 1, ot: 0, note: "" },
        { proj: "园垄线10kV改造工程", name: "张喜明", days: 1, ot: 0, note: "" },
        { proj: "园垄线10kV改造工程", name: "李铁牛", days: 1, ot: 2, note: "吊装配合" },
        { proj: "高速杆迁瓦窑坪支线工程", name: "陈立军", days: 1, ot: 0, note: "" },
        { proj: "高速杆迁瓦窑坪支线工程", name: "周正权", days: 1, ot: 0, note: "" }
      ],
      machine: [
        { proj: "园垄线10kV改造工程", machine: "汽车吊", plate: "湘L·E9012", start: "08:00", end: "16:00", hours: 8, price: 1800, from: "机械申请 JX-20261117-004" },
        { proj: "高速杆迁瓦窑坪支线工程", machine: "挖掘机", plate: "湘L·K3456", start: "09:00", end: "17:00", hours: 8, price: 1500, from: "机械申请 JX-20261117-005" }
      ],
      sub: [],
      output: [
        { proj: "园垄线10kV改造工程", item: "10kV 水泥杆组立", unit: "基", qty: 3, price: 1280 }
      ],
      hidden: [
        { proj: "园垄线10kV改造工程", note: "K2+300 杆坑基础隐蔽，坑深 2.1m，底盘安装到位", photos: 2 }
      ]
    },
    "2026-11-16": {
      submitted: true, photos: 1,
      note: "瓦窑坪支线材料进场，园垄线基坑开挖。",
      point: [
        { proj: "园垄线10kV改造工程", name: "李军", days: 1, ot: 0, note: "" },
        { proj: "园垄线10kV改造工程", name: "张喜明", days: 1, ot: 0, note: "" },
        { proj: "园垄线10kV改造工程", name: "刘海", days: 1, ot: 0, note: "" },
        { proj: "高速杆迁瓦窑坪支线工程", name: "陈立军", days: 1, ot: 0, note: "" },
        { proj: "高速杆迁瓦窑坪支线工程", name: "陈小兵", days: 1, ot: 0, note: "" }
      ],
      machine: [
        { proj: "高速杆迁瓦窑坪支线工程", machine: "挖掘机", plate: "湘L·K3456", start: "08:00", end: "17:00", hours: 9, price: 1500, from: "机械申请 JX-20261116-003" }
      ],
      sub: [],
      output: [
        { proj: "园垄线10kV改造工程", item: "基坑开挖（土方）", unit: "方", qty: 48, price: 65 }
      ],
      hidden: []
    }
  };

  /* 近期点工种子：让「日完工」与「项目考勤表」在当月有可回带的真实数据 */
  (function () {
    var seeds = {
      "2026-11-24": {
        submitted: false, photos: 1, note: "园垄线立杆、瓦窑坪支线基础砌筑；光伏屋面支架安装。",
        point: [
          { proj: "园垄线10kV改造工程", name: "黄志远", days: 1, ot: 0, note: "带队立杆" },
          { proj: "园垄线10kV改造工程", name: "张强", days: 1, ot: 0, note: "" },
          { proj: "园垄线10kV改造工程", name: "王大伟", days: 1, ot: 1, note: "夜间收尾" },
          { proj: "高速杆迁瓦窑坪支线工程", name: "陈立军", days: 1, ot: 0, note: "" },
          { proj: "高速杆迁瓦窑坪支线工程", name: "周正权", days: 1, ot: 0, note: "" },
          { proj: "湘南物流园屋顶分布式光伏及充电桩项目", name: "朱伟林", days: 1, ot: 0, note: "" },
          { proj: "湘南物流园屋顶分布式光伏及充电桩项目", name: "黄勇", days: 1, ot: 0, note: "" },
          { proj: "湘南物流园屋顶分布式光伏及充电桩项目", name: "胡教成", days: 1, ot: 0, note: "" }
        ],
        machine: [], sub: [], output: [], hidden: []
      },
      "2026-11-23": {
        submitted: true, photos: 2, note: "瓦窑坪支线 2#井砌筑；园垄线基坑验收。",
        point: [
          { proj: "高速杆迁瓦窑坪支线工程", name: "刘建国", days: 1, ot: 0, note: "" },
          { proj: "高速杆迁瓦窑坪支线工程", name: "陈立军", days: 1, ot: 1, note: "夜间看护" },
          { proj: "园垄线10kV改造工程", name: "李军", days: 1, ot: 0, note: "" },
          { proj: "园垄线10kV改造工程", name: "刘文兵", days: 1, ot: 0, note: "" },
          { proj: "园垄线10kV改造工程", name: "李铁牛", days: 0.5, ot: 2, note: "吊装配合" },
          { proj: "园垄线10kV改造工程", name: "张喜明", days: 1, ot: 0, note: "" }
        ],
        machine: [], sub: [], output: [], hidden: []
      },
      "2026-11-22": {
        submitted: true, photos: 1, note: "光伏屋面放线；园垄线材料转运。",
        point: [
          { proj: "湘南物流园屋顶分布式光伏及充电桩项目", name: "黄志远", days: 1, ot: 0, note: "带队放线" },
          { proj: "湘南物流园屋顶分布式光伏及充电桩项目", name: "王大伟", days: 1, ot: 2, note: "材料转运" },
          { proj: "湘南物流园屋顶分布式光伏及充电桩项目", name: "李军", days: 1, ot: 0, note: "" },
          { proj: "湘南物流园屋顶分布式光伏及充电桩项目", name: "张喜明", days: 0.5, ot: 0, note: "下午请假" },
          { proj: "高速杆迁瓦窑坪支线工程", name: "刘建国", days: 1, ot: 0, note: "" }
        ],
        machine: [], sub: [], output: [], hidden: []
      }
    };
    Object.keys(seeds).forEach(function (date) {
      if (!DAY_DONE[date]) DAY_DONE[date] = seeds[date];
    });
  })();

  /* 日完工点工跨页持久化：项目考勤表按人员读取的就是这里保存后的最新数据 */
  var DAY_KEY = "cj_day_done_v1";
  (function () {
    try {
      var raw = JSON.parse(localStorage.getItem(DAY_KEY) || "null");
      if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        Object.keys(raw).forEach(function (k) {
          if (raw[k] && Array.isArray(raw[k].point)) DAY_DONE[k] = raw[k];
        });
      }
    } catch (e) {}
  })();

  function saveDayDone() {
    try { localStorage.setItem(DAY_KEY, JSON.stringify(DAY_DONE)); } catch (e) {}
  }

  function dayDoneOf(dateStr) {
    if (!DAY_DONE[dateStr]) {
      DAY_DONE[dateStr] = { submitted: false, photos: 0, note: "", point: [], machine: [], sub: [], output: [], hidden: [] };
    }
    return DAY_DONE[dateStr];
  }

  function doneProjects(dateStr) {
    var d = dayDoneOf(dateStr), names = {};
    ["point", "machine", "sub", "output", "hidden"].forEach(function (k) {
      d[k].forEach(function (x) { if (x.proj) names[x.proj] = 1; });
    });
    return Object.keys(names);
  }

  /* 按项目汇总一天的数据（列表页一行 = 一天一个项目） */
  function doneRow(dateStr, proj) {
    var d = dayDoneOf(dateStr);
    var pick = function (k) { return d[k].filter(function (x) { return x.proj === proj; }); };
    var pt = pick("point"), mc = pick("machine"), sb = pick("sub"), op = pick("output"), hd = pick("hidden");
    var man = pt.reduce(function (a, p) { return a + (+p.days || 0); }, 0);
    var machFee = mc.reduce(function (a, m) { return a + m.hours * m.price; }, 0);
    var subFee = sb.reduce(function (a, s) { return a + (+s.amount || 0); }, 0);
    var outVal = op.reduce(function (a, o) { return a + o.qty * o.price; }, 0);
    return {
      date: dateStr, proj: proj, people: pt.length, man: man,
      machines: mc.length, machFee: machFee, subCount: sb.length, subFee: subFee,
      outputVal: outVal, hidden: hd.length, status: d.submitted ? "submitted" : "draft"
    };
  }

  /* ---------- 项目日报台账 ---------- */
  var DAILY_REPORTS = [
    {
      id: "RB-20261118-01", date: "2026-11-18", proj: "湘南物流园屋顶分布式光伏及充电桩项目", weather: "晴", people: 13,
      content: "A3 仓屋面放线完成西侧 1/2 区域，完成支架点位复核 42 组；瓦窑坪支线基础开挖至设计标高，砌筑检查井 2 座，现场排水通畅。",
      safe: "瓦窑坪 3# 井临边未及时回填围挡，已要求班组长当日整改；其余作业面无违章。",
      photos: 3, status: "draft",
      output: [{ item: "光伏组件支架安装", unit: "组", qty: 42, price: 380 }, { item: "砖砌检查井", unit: "座", qty: 2, price: 1650 }]
    },
    {
      id: "RB-20261117-01", date: "2026-11-17", proj: "园垄线10kV改造工程", weather: "晴", people: 12,
      content: "园垄线 K2+300 立杆 3 基，完成基坑回填与底盘安装；瓦窑坪支线材料进场。",
      safe: "发现 1 处杆坑未设置围挡，已现场整改。",
      photos: 4, status: "submitted",
      output: [{ item: "10kV 水泥杆组立", unit: "基", qty: 3, price: 1280 }]
    },
    {
      id: "RB-20261116-01", date: "2026-11-16", proj: "高速杆迁瓦窑坪支线工程", weather: "小雨", people: 8,
      content: "瓦窑坪支线材料进场，园垄线基坑开挖 48 方，雨后完成排水沟疏通。",
      safe: "无",
      photos: 2, status: "submitted",
      output: [{ item: "基坑开挖（土方）", unit: "方", qty: 48, price: 65 }]
    },
    {
      id: "RB-20261115-01", date: "2026-11-15", proj: "湘南物流园屋顶分布式光伏及充电桩项目", weather: "多云", people: 6,
      content: "屋面安全技术交底，完成支架测量放线准备。",
      safe: "屋面安全绳固定点需整改。",
      photos: 1, status: "draft",
      output: []
    }
  ];

  function reportById(id) {
    var hit = null;
    DAILY_REPORTS.forEach(function (r) { if (r.id === id) hit = r; });
    return hit || DAILY_REPORTS[0];
  }

  function reportValue(r) {
    return (r.output || []).reduce(function (a, o) { return a + o.qty * o.price; }, 0);
  }

  /* ---------- 机械申请 / 机械安排 ---------- */
  var MACH_REQS = [
    { no: "JX-20261118-002", proj: "高速杆迁瓦窑坪支线工程", machines: "挖掘机 × 1", date: "2026-11-18", slot: "08:00–17:30", place: "北湖区瓦窑坪村 K1+200", state: "pending", applicant: "王春海", reason: "基础开挖及土方外运", photos: 2, time: "2026-11-18 06:52" },
    { no: "JX-20261118-001", proj: "湘南物流园屋顶分布式光伏及充电桩项目", machines: "汽车吊 × 1", date: "2026-11-18", slot: "08:00–12:00", place: "北湖区湘南物流园 A3 仓", state: "arranged", applicant: "王春海", reason: "屋面支架吊运", photos: 1, time: "2026-11-18 06:40", arrange: "汽车吊 湘L·E9012 · 1800 元/台班" },
    { no: "JX-20261117-005", proj: "高速杆迁瓦窑坪支线工程", machines: "挖掘机 × 1", date: "2026-11-17", slot: "09:00–17:00", place: "北湖区瓦窑坪村 K1+000", state: "arranged", applicant: "王春海", reason: "基坑开挖", photos: 1, time: "2026-11-17 07:05", arrange: "挖掘机 湘L·K3456 · 1500 元/台班" },
    { no: "JX-20261116-003", proj: "园垄线10kV改造工程", machines: "汽车吊 × 1", date: "2026-11-16", slot: "08:00–16:00", place: "苏仙区园垄线 K2+300", state: "done", applicant: "王春海", reason: "立杆吊装", photos: 2, time: "2026-11-16 06:58", arrange: "汽车吊 湘L·E9012 · 1800 元/台班" }
  ];

  var MACH_ARRS = [
    { no: "AP-20261118-001", reqNo: "JX-20261118-001", proj: "湘南物流园屋顶分布式光伏及充电桩项目", machine: "汽车吊", qty: 1, date: "2026-11-18", slot: "08:00–12:00", lessor: "郴州宏基机械租赁", plate: "湘L·E9012", price: 1800, note: "含司机、燃油另计", state: "arranged" },
    { no: "AP-20261117-004", reqNo: "JX-20261117-005", proj: "高速杆迁瓦窑坪支线工程", machine: "挖掘机", qty: 1, date: "2026-11-17", slot: "09:00–17:00", lessor: "郴州三和机械", plate: "湘L·K3456", price: 1500, note: "含破碎锤", state: "done" },
    { no: "AP-20261116-003", reqNo: "JX-20261116-003", proj: "园垄线10kV改造工程", machine: "汽车吊", qty: 1, date: "2026-11-16", slot: "08:00–16:00", lessor: "郴州宏基机械租赁", plate: "湘L·E9012", price: 1800, note: "含司机", state: "done" }
  ];

  function reqByNo(no) {
    var hit = null;
    MACH_REQS.forEach(function (r) { if (r.no === no) hit = r; });
    return hit;
  }

  function arrByNo(no) {
    var hit = null;
    MACH_ARRS.forEach(function (r) { if (r.no === no) hit = r; });
    return hit;
  }

  /* ---------- 履职打卡 ---------- */
  var DUTY_TASKS = [
    {
      id: "DK-01", date: "2026-11-18", proj: "湘南物流园屋顶分布式光伏及充电桩项目", task: "放线", risk: "IV",
      note: "戴好安全带，注意邻近带电体，屋面作业挂设安全绳", loc: "北湖区湘南物流园 A3 仓屋面",
      leader: "黄志远", captain: "张强", required: 6, status: "partial",
      records: [
        { name: "黄志远", role: "负责人", time: "07:58", place: "A3 仓东门 · 定位偏差 12m", photos: 2 },
        { name: "张强", role: "队长", time: "07:55", place: "A3 仓东门 · 定位偏差 8m", photos: 2 },
        { name: "王大伟", role: "技工", time: "08:02", place: "A3 仓东门 · 定位偏差 15m", photos: 1 },
        { name: "李军", role: "技工", time: "08:05", place: "A3 仓东门 · 定位偏差 18m", photos: 1 }
      ]
    },
    {
      id: "DK-02", date: "2026-11-18", proj: "高速杆迁瓦窑坪支线工程", task: "基础开挖、砌井", risk: "II",
      note: "注意基坑坍塌，雨后及时排水", loc: "北湖区瓦窑坪村",
      leader: "陈立军", captain: "刘建国", required: 5, status: "done",
      records: [
        { name: "陈立军", role: "负责人", time: "07:45", place: "瓦窑坪村 K1+200 · 定位偏差 6m", photos: 2 },
        { name: "刘建国", role: "队长", time: "07:48", place: "瓦窑坪村 K1+200 · 定位偏差 5m", photos: 2 },
        { name: "周正权", role: "技工", time: "07:52", place: "瓦窑坪村 K1+200 · 定位偏差 9m", photos: 1 },
        { name: "黄勇", role: "技工", time: "07:56", place: "瓦窑坪村 K1+200 · 定位偏差 11m", photos: 1 },
        { name: "陈小兵", role: "副工", time: "07:59", place: "瓦窑坪村 K1+200 · 定位偏差 10m", photos: 1 }
      ]
    },
    {
      id: "DK-03", date: "2026-11-17", proj: "园垄线10kV改造工程", task: "立杆", risk: "III",
      note: "立杆前确认基础强度，坑边2m内禁止站人", loc: "苏仙区园垄线 K2+300",
      leader: "黄志远", captain: "刘建国", required: 5, status: "done",
      records: [
        { name: "黄志远", role: "负责人", time: "07:40", place: "园垄线 K2+300 · 定位偏差 7m", photos: 2 },
        { name: "刘建国", role: "队长", time: "07:42", place: "园垄线 K2+300 · 定位偏差 6m", photos: 2 },
        { name: "王大伟", role: "技工", time: "07:50", place: "园垄线 K2+300 · 定位偏差 9m", photos: 1 },
        { name: "李军", role: "技工", time: "07:53", place: "园垄线 K2+300 · 定位偏差 8m", photos: 1 },
        { name: "张喜明", role: "技工", time: "07:58", place: "园垄线 K2+300 · 定位偏差 12m", photos: 1 }
      ]
    },
    {
      id: "DK-04", date: "2026-11-17", proj: "高速杆迁瓦窑坪支线工程", task: "基础开挖", risk: "II",
      note: "注意基坑坍塌", loc: "北湖区瓦窑坪村 K1+000",
      leader: "陈立军", captain: "刘建国", required: 2, status: "partial",
      records: [
        { name: "陈立军", role: "负责人", time: "07:44", place: "瓦窑坪村 K1+000 · 定位偏差 8m", photos: 2 },
        { name: "周正权", role: "技工", time: "07:51", place: "瓦窑坪村 K1+000 · 定位偏差 7m", photos: 1 }
      ]
    }
  ];

  function dutyById(id) {
    var hit = null;
    DUTY_TASKS.forEach(function (r) { if (r.id === id) hit = r; });
    return hit || DUTY_TASKS[0];
  }

  /* ---------- 隐蔽工程台账 ---------- */
  var HIDDEN_WORKS = [
    { id: "HG-20261118-001", proj: "高速杆迁瓦窑坪支线工程", date: "2026-11-18", part: "3# 检查井基础", process: "钢筋绑扎、模板安装", spec: "HRB400 φ12@200，保护层 40mm", conclusion: "验收合格，可进入下道工序", photos: 3, source: "日完工 · 2026-11-18", checker: "监理 李国强", state: "done" },
    { id: "HG-20261117-001", proj: "园垄线10kV改造工程", date: "2026-11-17", part: "K2+300 杆坑基础", process: "基坑开挖、底盘安装", spec: "坑深 2.1m，底盘 800×800", conclusion: "验收合格", photos: 2, source: "日完工 · 2026-11-17", checker: "监理 李国强", state: "done" },
    { id: "HG-20261116-001", proj: "湘南物流园屋顶分布式光伏及充电桩项目", date: "2026-11-16", part: "A3 仓屋面支架预埋件", process: "预埋件定位、焊接", spec: "Q235B，埋件 200×200×8", conclusion: "验收合格，焊缝已做防锈", photos: 4, source: "隐蔽验收单", checker: "监理 李国强", state: "done" },
    { id: "HG-20261115-001", proj: "高速杆迁瓦窑坪支线工程", date: "2026-11-15", part: "K1+000 电缆沟", process: "沟槽开挖、垫层浇筑", spec: "沟宽 600mm，垫层 C15 厚 100mm", conclusion: "待复验（垫层局部蜂窝）", photos: 2, source: "整改复验", checker: "监理 李国强", state: "pending" }
  ];

  function hiddenById(id) {
    var hit = null;
    HIDDEN_WORKS.forEach(function (r) { if (r.id === id) hit = r; });
    return hit || HIDDEN_WORKS[0];
  }

  /* ---------- 整改单台账 ---------- */
  var FIX_ORDERS = [
    {
      no: "ZG-20261118-001", type: "安全整改", proj: "高速杆迁瓦窑坪支线工程", place: "瓦窑坪村 3# 检查井",
      issue: "3# 井临边未及时回填围挡，夜间存在坠落风险", req: "当日完成围挡并回填至设计标高，加设警示灯",
      due: "2026-11-18", fixer: "刘建国", level: "较大", photos: 2, state: "fixing", source: "项目日报 · RB-20261118-01",
      steps: [{ name: "填报", time: "2026-11-18 09:20", by: "王春海", note: "巡检发现" }]
    },
    {
      no: "ZG-20261117-002", type: "质量整改", proj: "园垄线10kV改造工程", place: "苏仙区园垄线 K2+300",
      issue: "杆坑回填土未分层夯实，局部沉降 5cm", req: "分层回填夯实，每层不超过 300mm，复测标高",
      due: "2026-11-19", fixer: "王大伟", level: "一般", photos: 1, state: "checking", source: "隐蔽验收 · HG-20261117-001",
      steps: [
        { name: "填报", time: "2026-11-17 16:40", by: "王春海", note: "隐蔽验收不合格" },
        { name: "整改完成", time: "2026-11-18 08:10", by: "王大伟", note: "已分层回填夯实，附照片" }
      ]
    },
    {
      no: "ZG-20261116-003", type: "安全整改", proj: "湘南物流园屋顶分布式光伏及充电桩项目", place: "A3 仓屋面西侧",
      issue: "屋面安全绳固定点松动，未设置生命线", req: "重新固定安全绳锚点，增设水平生命线",
      due: "2026-11-17", fixer: "张强", level: "重大", photos: 3, state: "closed", source: "项目日报 · RB-20261116-01",
      steps: [
        { name: "填报", time: "2026-11-16 10:05", by: "王春海", note: "班前检查发现" },
        { name: "整改完成", time: "2026-11-16 15:30", by: "张强", note: "锚点重新固定，已挂设生命线" },
        { name: "验收闭环", time: "2026-11-17 09:10", by: "监理 李国强", note: "现场复查合格" }
      ]
    },
    {
      no: "ZG-20261115-004", type: "质量整改", proj: "高速杆迁瓦窑坪支线工程", place: "K1+000 电缆沟",
      issue: "垫层局部蜂窝、露石，厚度不足 100mm", req: "凿除蜂窝部位，重新浇筑 C15 垫层",
      due: "2026-11-18", fixer: "周正权", level: "一般", photos: 2, state: "fixing", source: "隐蔽工程 · HG-20261115-001",
      steps: [{ name: "填报", time: "2026-11-15 17:20", by: "监理 李国强", note: "隐蔽验收提出" }]
    }
  ];

  function fixByNo(no) {
    var hit = null;
    FIX_ORDERS.forEach(function (r) { if (r.no === no) hit = r; });
    return hit || FIX_ORDERS[0];
  }

  /* ---------- 周计划台账（周计划列表页 / 详情页共享） ---------- */
  var WEEK_PLANS = [
    {
      id: "W48", name: "第48周施工计划", week: 48, start: "2026-11-23", end: "2026-11-29",
      dept: "郴州公司/项目一部", creator: "王春海", createdAt: "2026-11-18 19:20",
      status: "draft", remark: "", tasks: []
    },
    {
      id: "W47", name: "第47周施工计划", week: 47, start: "2026-11-16", end: "2026-11-22",
      dept: "郴州公司/项目一部", creator: "王春海", createdAt: "2026-11-18 19:00",
      status: "draft", remark: "本周整体安排：园垄线立杆与放线、珠东线顶管、瓦窑坪基础开挖；周四有停电计划，注意提前通知客户。",
      tasks: [
        { day: 0, proj: "园垄线10kV改造工程", task: "现场勘查", risk: "II", note: "核对杆位与地下管线", leader: "黄志远", tech: 1, labor: 2, car: "湘L·D1234", machine: "无" },
        { day: 3, proj: "珠东线配电自动化改造", task: "顶管作业", risk: "IV", note: "作业前通风检测，基坑防护", leader: "陈立军", tech: 4, labor: 1, car: "湘L·T5678", machine: "顶管机1台" },
        { day: 4, proj: "园垄线10kV改造工程", task: "放线", risk: "III", note: "验电接地", leader: "黄志远", tech: 2, labor: 3, car: "湘L·D1234、湘L·T5678", machine: "无" },
        { day: 5, proj: "高速杆迁瓦窑坪支线工程", task: "基础开挖", risk: "IV", note: "放坡，坑边禁止堆土", leader: "陈立军", tech: 1, labor: 4, car: "未派车", machine: "挖掘机1台" },
        { day: 6, proj: "湘南物流园屋顶分布式光伏及充电桩项目", task: "支架安装", risk: "II", note: "屋面作业挂设安全绳", leader: "张强", tech: 2, labor: 2, car: "湘L·E9012", machine: "无" }
      ]
    },
    {
      id: "W46", name: "第46周施工计划", week: 46, start: "2026-11-09", end: "2026-11-15",
      dept: "郴州公司/项目一部", creator: "王春海", createdAt: "2026-11-08 18:30",
      status: "published", remark: "园垄线立杆 3 基完成，瓦窑坪基础开挖完成 1 基。",
      tasks: [
        { day: 0, proj: "园垄线10kV改造工程", task: "立杆", risk: "III", note: "吊装统一指挥", leader: "黄志远", tech: 2, labor: 4, car: "湘L·D1234", machine: "汽车吊1台" },
        { day: 2, proj: "高速杆迁瓦窑坪支线工程", task: "基础开挖", risk: "IV", note: "放坡，雨后排水", leader: "陈立军", tech: 1, labor: 3, car: "未派车", machine: "挖掘机1台" },
        { day: 4, proj: "园垄线10kV改造工程", task: "架线", risk: "IV", note: "邻近带电体作业，专人监护", leader: "黄志远", tech: 3, labor: 2, car: "湘L·E9012", machine: "无" }
      ]
    },
    {
      id: "W45", name: "第45周施工计划", week: 45, start: "2026-11-02", end: "2026-11-08",
      dept: "郴州公司/项目一部", creator: "黄志远", createdAt: "2026-11-01 17:40",
      status: "review", remark: "本周以电缆敷设为主，配合停电窗口施工。",
      tasks: [
        { day: 1, proj: "珠东线配电自动化改造", task: "电缆敷设", risk: "II", note: "弯曲半径符合规范", leader: "陈立军", tech: 4, labor: 2, car: "湘L·T5678", machine: "无" },
        { day: 3, proj: "10kV白露塘线迁改工程", task: "杆坑开挖", risk: "III", note: "深度超 1.5m 须放坡", leader: "李军", tech: 1, labor: 4, car: "未派车", machine: "挖掘机1台" },
        { day: 5, proj: "苏仙区小区供配电改造", task: "设备安装", risk: "II", note: "停电作业，验电接地", leader: "张强", tech: 3, labor: 1, car: "湘L·E9012", machine: "无" },
        { day: 6, proj: "珠东线配电自动化改造", task: "砌井", risk: "I", note: "井口防护与盖板", leader: "陈立军", tech: 2, labor: 3, car: "未派车", machine: "无" }
      ]
    },
    {
      id: "W44", name: "第44周施工计划", week: 44, start: "2026-10-26", end: "2026-11-01",
      dept: "郴州公司/项目二部", creator: "杨小波", createdAt: "2026-10-25 16:10",
      status: "published", remark: "珠东线顶管穿越国道段全部完成。",
      tasks: [
        { day: 0, proj: "珠东线配电自动化改造", task: "顶管准备", risk: "III", note: "探明地下管线", leader: "陈立军", tech: 3, labor: 2, car: "湘L·T5678", machine: "顶管机1台" },
        { day: 2, proj: "珠东线配电自动化改造", task: "顶管作业", risk: "IV", note: "通风检测，专人监护", leader: "陈立军", tech: 4, labor: 1, car: "湘L·T5678", machine: "顶管机1台" },
        { day: 4, proj: "碧桂园配电房新建工程", task: "设备安装", risk: "II", note: "停电作业", leader: "刘洋", tech: 2, labor: 2, car: "湘L·E9012", machine: "无" },
        { day: 5, proj: "嘉禾县农网巩固提升工程", task: "接地装置施工", risk: "II", note: "接地电阻实测", leader: "王建国", tech: 2, labor: 3, car: "未派车", machine: "无" }
      ]
    },
    {
      id: "W43", name: "第43周施工计划", week: 43, start: "2026-10-19", end: "2026-10-25",
      dept: "郴州公司/项目一部", creator: "王春海", createdAt: "2026-10-18 17:00",
      status: "archived", remark: "已归档，作为结算工程量核对依据。",
      tasks: [
        { day: 1, proj: "园垄线10kV改造工程", task: "杆坑开挖", risk: "III", note: "放坡与排水", leader: "黄志远", tech: 1, labor: 4, car: "未派车", machine: "挖掘机1台" },
        { day: 3, proj: "高速杆迁瓦窑坪支线工程", task: "基础浇筑", risk: "II", note: "养护 7 天", leader: "陈立军", tech: 2, labor: 2, car: "湘L·D1234", machine: "无" },
        { day: 5, proj: "园垄线10kV改造工程", task: "立杆", risk: "III", note: "汽车吊统一指挥", leader: "黄志远", tech: 2, labor: 4, car: "湘L·D1234", machine: "汽车吊1台" }
      ]
    },
    {
      id: "W42", name: "第42周施工计划", week: 42, start: "2026-10-12", end: "2026-10-18",
      dept: "郴州公司/项目二部", creator: "何建明", createdAt: "2026-10-11 16:20",
      status: "archived", remark: "已归档。",
      tasks: [
        { day: 2, proj: "苏仙区小区供配电改造", task: "现场勘查", risk: "I", note: "核对箱变位置", leader: "何建明", tech: 1, labor: 1, car: "湘L·E9012", machine: "无" },
        { day: 4, proj: "苏仙区小区供配电改造", task: "电缆敷设", risk: "II", note: "弯曲半径符合规范", leader: "李军", tech: 3, labor: 2, car: "湘L·E9012", machine: "无" }
      ]
    },
    {
      id: "W41", name: "第41周施工计划", week: 41, start: "2026-10-05", end: "2026-10-11",
      dept: "郴州公司/项目一部", creator: "王春海", createdAt: "2026-10-04 15:40",
      status: "archived", remark: "已归档。",
      tasks: [
        { day: 3, proj: "湘南物流园屋顶分布式光伏及充电桩项目", task: "支架安装", risk: "II", note: "屋面安全绳", leader: "张强", tech: 2, labor: 2, car: "湘L·E9012", machine: "无" }
      ]
    }
  ];

  function weekPlanById(id) {
    return WEEK_PLANS.filter(function (w) { return w.id === id; })[0] || WEEK_PLANS[1];
  }

  /* ---------- 通用 UI 助手（依赖 CJ 框架） ---------- */  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  }

  function pickWorker(cb, title) {
    var kw = "";
    CJ.openModal({
      title: title || "选择人员", width: "520px",
      html: '<div style="padding-bottom:10px"><input id="wkw" placeholder="搜索姓名 / 工种" style="width:100%;height:30px;border:1px solid #dbe4ef;border-radius:4px;padding:0 9px;font-size:12.5px"></div>' +
        '<div id="wl" style="max-height:320px;overflow:auto;border:1px solid #e8edf4;border-radius:4px"></div>',
      footer: '<button class="btn" data-close="1">取消</button>',
      onMount: function (root, close) {
        function list() {
          var rows = WORKERS.filter(function (w) { return !kw || w.name.indexOf(kw) > -1 || w.role.indexOf(kw) > -1; });
          root.querySelector("#wl").innerHTML = rows.map(function (w) {
            return '<div class="pick-row" style="display:flex;gap:10px;align-items:center;padding:8px 12px;border-bottom:1px solid #f0f3f8;font-size:12.5px;cursor:pointer" data-n="' + w.name + '">' +
              '<span style="font-weight:600">' + w.name + '</span><span style="color:#8795a8">' + w.type + ' · ' + w.role + '</span>' +
              '<span style="margin-left:auto;color:' + (w.ins === "ok" ? "#18a058" : "#e0883a") + '">' + w.insText + '</span></div>';
          }).join("") || '<div style="padding:14px;color:#a9b5c4;font-size:12.5px">没有匹配的人员</div>';
          root.querySelectorAll("#wl .pick-row").forEach(function (r) {
            r.onclick = function () { close(); cb(r.dataset.n); };
          });
        }
        root.querySelector("#wkw").oninput = function () { kw = this.value.trim(); list(); };
        list();
      }
    });
  }

  function pickMulti(items, selected, cb, title) {
    var sel = selected.slice();
    CJ.openModal({
      title: title || "选择（可多选）", width: "560px",
      html: '<div id="ml" style="max-height:340px;overflow:auto;border:1px solid #e8edf4;border-radius:4px">' + items.map(function (it) {
        var on = sel.indexOf(it.v) > -1;
        return '<div class="pick-row" data-v="' + esc(it.v) + '" style="display:flex;gap:10px;align-items:center;padding:8px 12px;border-bottom:1px solid #f0f3f8;font-size:12.5px;cursor:pointer' + (on ? ';background:#eef4ff' : '') + '">' +
          '<span style="font-weight:600">' + it.t + '</span><span class="mk" style="margin-left:auto;color:#8795a8">' + (on ? "已选" : "") + '</span></div>';
      }).join("") + "</div>",
      footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" id="ok">确定</button>',
      onMount: function (root, close) {
        root.querySelectorAll("#ml .pick-row").forEach(function (r) {
          r.onclick = function () {
            var v = r.dataset.v, i = sel.indexOf(v);
            if (i > -1) sel.splice(i, 1); else sel.push(v);
            var on = sel.indexOf(v) > -1;
            r.style.background = on ? "#eef4ff" : "";
            r.querySelector(".mk").textContent = on ? "已选" : "";
          };
        });
        root.querySelector("#ok").onclick = function () { close(); cb(sel); };
      }
    });
  }

  /* 照片占位编辑：在 root 内渲染 #phGrid */
  function photoEditor(root, count, max, onChange) {
    function render() {
      var g = root.querySelector("#phGrid");
      if (!g) return;
      var s = "";
      for (var i = 0; i < count; i++) {
        s += '<div class="ph" data-i="' + i + '" style="width:78px;height:60px;border-radius:3px;background:#eef2f7;border:1px solid #dfe6f0;display:flex;align-items:center;justify-content:center;font-size:11.5px;color:#8394a8;cursor:pointer">照片 ' + (i + 1) + '</div>';
      }
      if (count < max) s += '<div class="ph-add" style="width:78px;height:60px;border:1px dashed #c9d6e6;border-radius:3px;display:flex;align-items:center;justify-content:center;color:#5f7fa6;font-size:20px;cursor:pointer">+</div>';
      g.innerHTML = s;
      g.querySelectorAll(".ph").forEach(function (p) {
        p.onclick = function () { count--; render(); if (onChange) onChange(count); CJ.toast("已移除 1 张照片（演示）"); };
      });
      g.querySelectorAll(".ph-add").forEach(function (p) {
        p.onclick = function () { count++; render(); if (onChange) onChange(count); CJ.toast("已添加 1 张照片（演示）"); };
      });
    }
    render();
    return { render: render, get: function () { return count; } };
  }

  return {
    PROJECTS: PROJECTS, WORKERS: WORKERS, CARS: CARS, MACHINES: MACHINES,
    TASK_HISTORY: TASK_HISTORY, SUB_UNITS: SUB_UNITS, WD: WD,
    pad2: pad2, fmtMD: fmtMD, fmtDate: fmtDate, fmtStamp: fmtStamp,
    dayOf: dayOf, weekNoOf: weekNoOf, mondayOf: mondayOf,
    projByCode: projByCode, projByName: projByName,
    money: money, trimNum: trimNum, riskTag: riskTag, weekRough: weekRough,
    esc: esc, pickWorker: pickWorker, pickMulti: pickMulti, photoEditor: photoEditor,
    WEEK_PLANS: WEEK_PLANS, weekPlanById: weekPlanById,
    dayPlanOf: dayPlanOf, dayCounts: dayCounts,
    DAY_DONE: DAY_DONE, dayDoneOf: dayDoneOf, doneProjects: doneProjects, doneRow: doneRow,
    saveDayDone: saveDayDone,
    DAILY_REPORTS: DAILY_REPORTS, reportById: reportById, reportValue: reportValue,
    MACH_REQS: MACH_REQS, MACH_ARRS: MACH_ARRS, reqByNo: reqByNo, arrByNo: arrByNo,
    DUTY_TASKS: DUTY_TASKS, dutyById: dutyById,
    HIDDEN_WORKS: HIDDEN_WORKS, hiddenById: hiddenById,
    FIX_ORDERS: FIX_ORDERS, fixByNo: fixByNo,
    ME: "王春海", DEPT: "郴州公司/项目一部"
  };
})();
