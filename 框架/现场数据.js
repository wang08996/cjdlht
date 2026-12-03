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

  var ME = "王春海";
  var DEPT = "郴州公司/项目一部";
  var GROUPS = [{ id: "pw", name: "配网组" }, { id: "yx", name: "营销组" }];

  var TEAMS = ["配网施工一队", "配网施工二队", "营销施工队", "带电作业队"];
  var WORKERS = [
    { name: "黄志远", type: "自有", role: "现场负责人", ins: "ok", insText: "保险有效", dept: "郴州公司/项目一部", grid: "是", team: "配网施工一队" },
    { name: "刘建国", type: "自有", role: "队长", ins: "ok", insText: "保险有效", dept: "郴州公司/项目一部", grid: "是", team: "配网施工一队" },
    { name: "陈立军", type: "自有", role: "队长", ins: "ok", insText: "保险有效", dept: "郴州公司/项目一部", grid: "是", team: "配网施工一队" },
    { name: "张强", type: "外包", role: "队长", ins: "ok", insText: "保险有效", dept: "郴州公司/项目二部", grid: "是", team: "配网施工二队" },
    { name: "唐良辉", type: "外包", role: "队长", ins: "warn", insText: "保险11/18到期", dept: "郴州公司/项目二部", grid: "否", team: "配网施工二队" },
    { name: "王大伟", type: "自有", role: "技工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目一部", grid: "是", team: "配网施工一队" },
    { name: "李军", type: "自有", role: "技工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目一部", grid: "是", team: "配网施工一队" },
    { name: "刘文兵", type: "自有", role: "技工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目一部", grid: "是", team: "配网施工二队" },
    { name: "张喜明", type: "自有", role: "技工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目二部", grid: "是", team: "营销施工队" },
    { name: "周正权", type: "外包", role: "技工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目二部", grid: "是", team: "配网施工二队" },
    { name: "朱伟林", type: "自有", role: "技工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目一部", grid: "是", team: "带电作业队" },
    { name: "黄勇", type: "外包", role: "技工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目三部", grid: "否", team: "营销施工队" },
    { name: "何文波", type: "自有", role: "技工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目一部", grid: "是", team: "配网施工一队" },
    { name: "廖贵东", type: "自有", role: "技工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目二部", grid: "是", team: "营销施工队" },
    { name: "李铁牛", type: "外包", role: "副工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目二部", grid: "是", team: "配网施工二队" },
    { name: "刘海", type: "自有", role: "副工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目一部", grid: "是", team: "配网施工一队" },
    { name: "陈小兵", type: "外包", role: "副工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目二部", grid: "否", team: "配网施工二队" },
    { name: "张二狗", type: "外包", role: "副工", ins: "bad", insText: "保险过期", dept: "郴州公司/项目三部", grid: "否", team: "营销施工队" },
    { name: "胡教成", type: "外包", role: "副工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目二部", grid: "是", team: "配网施工二队" },
    { name: "李维见", type: "外包", role: "副工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目三部", grid: "是", team: "营销施工队" },
    { name: "杨再建", type: "外包", role: "副工", ins: "ok", insText: "保险有效", dept: "郴州公司/项目三部", grid: "是", team: "带电作业队" }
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

  var MACHINE_OPTIONS = [
    { name: "挖机", usage: "土方开挖、基坑", aliases: ["挖机", "挖掘机"] },
    { name: "炮机", usage: "破除混凝土 / 岩石", aliases: ["炮机"] },
    { name: "吊车", usage: "立杆、吊装", aliases: ["吊车", "汽车吊"] },
    { name: "随车吊", usage: "运输 + 吊装", aliases: ["随车吊"] },
    { name: "渣土车", usage: "土方外运", aliases: ["渣土车"] },
    { name: "铲车", usage: "场地平整、装料", aliases: ["铲车"] }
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

  function splitTextList(v) {
    return String(v || "").split(/[、，,；;／/]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function machineBaseName(name) {
    var n = String(name || "");
    for (var i = 0; i < MACHINE_OPTIONS.length; i++) {
      if (MACHINE_OPTIONS[i].aliases.some(function (a) { return n.indexOf(a) > -1; })) return MACHINE_OPTIONS[i].name;
    }
    return n.replace(/[①②③④⑤⑥⑦⑧⑨⑩\d\s台]/g, "").trim() || n;
  }
  function parseMachineMap(str) {
    var map = {};
    if (!str || str === "无") return map;
    splitTextList(str).forEach(function (seg) {
      var m = seg.match(/^(.+?)(\d+)\s*台$/);
      var label = m ? m[1].trim() : seg;
      var qty = m ? parseInt(m[2], 10) : 1;
      var opt = MACHINE_OPTIONS.filter(function (o) { return o.aliases.indexOf(label) > -1; })[0];
      var base = opt ? opt.name : label;
      map[base] = (map[base] || 0) + qty;
    });
    return map;
  }
  function machineMapText(map) {
    return Object.keys(map).filter(function (k) { return map[k] > 0; }).map(function (k) { return k + map[k] + "台"; }).join("、");
  }
  function buildSubs(map, existing) {
    var out = [];
    Object.keys(map || {}).forEach(function (base) {
      var q = map[base] || 0;
      var olds = (existing || []).filter(function (x) { return machineBaseName(x.type || x.name) === base; });
      for (var i = 0; i < q; i++) {
        var o = olds[i];
        out.push({
          type: base, plate: (o && o.plate) || "", rental: (o && o.rental) || "",
          leaders: (o && o.leaders || []).slice(), captains: (o && o.captains || []).slice(),
          workers: (o && o.workers || []).slice(), helpers: (o && o.helpers || []).slice()
        });
      }
    });
    (existing || []).forEach(function (x) {
      if (MACHINE_OPTIONS.map(function (o) { return o.name; }).indexOf(machineBaseName(x.type || x.name)) < 0) {
        out.push({
          type: x.type || x.name || "机械", plate: x.plate || "", rental: x.rental || "",
          leaders: (x.leaders || []).slice(), captains: (x.captains || []).slice(),
          workers: (x.workers || []).slice(), helpers: (x.helpers || []).slice()
        });
      }
    });
    return out;
  }
  function normalizeDayTask(t, opts) {
    opts = opts || {};
    var cars = Array.isArray(t.cars) ? t.cars.slice() : splitTextList(t.car || t.cars);
    var tools = Array.isArray(t.tools) ? t.tools.slice() : splitTextList(t.tool || t.tools);
    var leaders = (t.leaders && t.leaders.length) ? t.leaders.slice() : (t.leader ? [t.leader] : []);
    var captains = (t.captains && t.captains.length) ? t.captains.slice() : (t.captain ? [t.captain] : []);
    var workers = (t.workers || []).slice();
    var helpers = (t.helpers || []).slice();
    var machineRef = t.machineRef || t.machine || "";
    var machineMap = parseMachineMap(machineRef);
    var subs = (t.subs || []).length ? t.subs.map(function (s) {
      return {
        type: s.type || s.name || "", plate: s.plate || "", rental: s.rental || "",
        leaders: (s.leaders || []).slice(), captains: (s.captains || []).slice(),
        workers: (s.workers || []).slice(), helpers: (s.helpers || []).slice()
      };
    }) : buildSubs(machineMap, []);
    var subMap = {};
    subs.forEach(function (s) { subMap[s.type] = (subMap[s.type] || 0) + 1; });
    if (subs.length && (leaders.length || captains.length || workers.length || helpers.length)) {
      subs[0].leaders = leaders.slice();
      subs[0].captains = captains.slice();
      subs[0].workers = workers.slice();
      subs[0].helpers = helpers.slice();
      leaders = []; captains = []; workers = []; helpers = [];
    }
    var machine = subs.length ? machineMapText(subMap) : (machineRef === "无" ? "" : machineRef);
    return {
      proj: t.proj || "", task: t.task || t.name || "", risk: t.risk || "I",
      req: t.note || t.req || "", loc: t.loc || "",
      leaders: leaders, captains: captains, workers: workers, helpers: helpers,
      leader: leaders[0] || "", captain: captains[0] || "",
      cars: cars, car: cars.join("、"), tools: tools, tool: tools.join("、"),
      subs: subs, machine: machine, machineRef: machineRef === "无" ? "" : machineRef,
      techRef: t.techRef || t.tech || 0, helperRef: t.helperRef || t.labor || t.helper || 0,
      mr: t.mr || null, fromWeek: !!opts.fromWeek
    };
  }
  function dayOffsetOf(dateStr) {
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var d = new Date(dateStr.replace(/-/g, "/"));
    return Math.round((d - now) / 86400000);
  }
  function inCurrentWeek(dateStr) {
    var now = mondayOf(new Date());
    var end = new Date(now); end.setDate(end.getDate() + 6);
    var d = new Date(dateStr.replace(/-/g, "/"));
    return d >= now && d <= end;
  }
  function projGroupName(name) {
    var p = projByName(name);
    if (p && p.dept && p.dept.indexOf("项目二") > -1) return "营销组";
    return "配网组";
  }

  function dayPlanOf(dateStr) {
    var d = new Date(dateStr.replace(/-/g, "/"));
    var idx = (d.getDay() + 6) % 7;
    var offset = dayOffsetOf(dateStr);
    var wp = null;
    WEEK_PLANS.forEach(function (w) {
      var s = new Date(w.start.replace(/-/g, "/")), e = new Date(w.end.replace(/-/g, "/"));
      if (d >= s && d <= e) wp = w;
    });
    var extra = !!DAY_EXTRA[dateStr];
    var inheritAllowed = offset !== 3 && (inCurrentWeek(dateStr) || offset === 1 || offset === 2);
    var raw = DAY_EXTRA[dateStr] ? DAY_EXTRA[dateStr] : [];
    if (!extra && wp && wp.status === "published" && inheritAllowed) {
      raw = wp.tasks.filter(function (t) { return t.day === idx; });
    }
    var tasks = raw.map(function (t) { return normalizeDayTask(t, { fromWeek: !extra }); });
    if (!extra && tasks.length && offset === 0) {
      tasks.forEach(function (t, i) {
        if (t.subs.length && t.proj === "珠东线配电自动化改造") t.mr = { no: "JX-20261202-001", status: "wait", assigns: [] };
        if (t.subs.length && t.proj === "高速杆迁瓦窑坪支线工程") t.mr = { no: "JX-20261202-002", status: "part", assigns: [{ type: "挖机", plate: "湘L·E6666", rental: "顺达机械", driver: "何师傅" }] };
      });
    }
    var team = wp ? wp.team : (tasks[0] ? projGroupName(tasks[0].proj) : "");
    var dept = wp ? wp.dept : (tasks[0] ? (projByName(tasks[0].proj) || {}).dept || DEPT : DEPT);
    return {
      date: dateStr, weekNo: wp ? wp.week : "",
      team: team, dept: dept, tasks: tasks,
      status: tasks.length ? (extra ? "published" : "draft") : "none",
      fromWeek: !extra && tasks.length > 0
    };
  }

  function dayCounts(p) {
    var projN = {}, people = {}, machN = 0;
    function addPeople(arr) { (arr || []).forEach(function (w) { if (w) people[w] = 1; }); }
    p.tasks.forEach(function (t) {
      projN[t.proj] = 1;
      addPeople(t.leaders); addPeople(t.captains); addPeople(t.workers); addPeople(t.helpers);
      (t.subs || []).forEach(function (s) {
        addPeople(s.leaders); addPeople(s.captains); addPeople(s.workers); addPeople(s.helpers);
      });
      machN += (t.subs || []).length;
      if (!machN && t.machine && t.machine !== "无") {
        t.machine.split("、").forEach(function (seg) {
          seg = seg.trim(); if (!seg) return;
          var m = seg.match(/^(.+?)(\d+)\s*台$/);
          machN += m ? parseInt(m[2], 10) : 1;
        });
      }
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
  var DONE_RECORD_KEY = "cj_done_records_v1";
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

  var DONE_STATUS = {
    draft: { t: "草稿", cls: "tag-orange" },
    wait: { t: "待审核", cls: "tag-blue" },
    pass: { t: "已审核", cls: "tag-green" },
    rej: { t: "已驳回", cls: "tag-red" }
  };

  var DONE_VENDORS = [
    { name: "湖南顺达劳务有限公司", cat: "劳务分包" },
    { name: "宏达吊装服务有限公司", cat: "吊装分包" },
    { name: "顺丰设备租赁有限公司", cat: "机械租赁" },
    { name: "城东机械租赁站", cat: "机械租赁" },
    { name: "郴州湘南电力工程有限公司", cat: "专业分包" },
    { name: "嘉禾县建安劳务有限公司", cat: "劳务分包" },
    { name: "苏仙区众力劳务有限公司", cat: "劳务分包" }
  ];

  var DONE_QTY_LIB = [
    { proj: "园垄线10kV改造工程", qid: "Q1-01", name: "10kV 水泥杆组立", unit: "基", totalQty: 30, price: 1280 },
    { proj: "园垄线10kV改造工程", qid: "Q1-02", name: "基坑开挖（土方）", unit: "方", totalQty: 600, price: 65 },
    { proj: "园垄线10kV改造工程", qid: "Q1-03", name: "10kV 线路架设（含金具安装）", unit: "km", totalQty: 3, price: 86000 },
    { proj: "珠东线配电自动化改造", qid: "Q2-01", name: "配电自动化终端安装调试", unit: "台", totalQty: 12, price: 9800 },
    { proj: "珠东线配电自动化改造", qid: "Q2-02", name: "顶管施工（DN200）", unit: "米", totalQty: 200, price: 120 },
    { proj: "高速杆迁瓦窑坪支线工程", qid: "Q3-01", name: "砖砌检查井", unit: "座", totalQty: 20, price: 1650 },
    { proj: "高速杆迁瓦窑坪支线工程", qid: "Q3-02", name: "基础开挖及回填", unit: "方", totalQty: 300, price: 60 },
    { proj: "高速杆迁瓦窑坪支线工程", qid: "Q3-03", name: "杆塔组立", unit: "基", totalQty: 8, price: 42000 },
    { proj: "湘南物流园屋顶分布式光伏及充电桩项目", qid: "Q4-01", name: "光伏组件支架安装", unit: "组", totalQty: 120, price: 380 },
    { proj: "湘南物流园屋顶分布式光伏及充电桩项目", qid: "Q4-02", name: "屋面预埋件安装", unit: "套", totalQty: 30, price: 260 }
  ];

  /* 旧版日完工记录没有租赁公司/备注字段，按来源申请单补齐演示口径 */
  var LEGACY_MACH_META = {
    "机械申请 JX-20261118-001": { rental: "郴州宏基机械租赁", remark: "含司机、燃油另计" },
    "机械申请 JX-20261118-002": { rental: "郴州三和机械", remark: "含破碎锤" },
    "机械申请 JX-20261117-004": { rental: "郴州宏基机械租赁", remark: "含司机" },
    "机械申请 JX-20261117-005": { rental: "郴州三和机械", remark: "含破碎锤" },
    "机械申请 JX-20261116-003": { rental: "郴州宏基机械租赁", remark: "含司机" },
    "机械申请 JX-20261201-003": { rental: "顺丰设备租赁有限公司", remark: "含顶管设备及操作手" }
  };

  function legacyRentalOf(m) {
    var meta = LEGACY_MACH_META[m && m.from] || {};
    return (m && m.rental) || meta.rental || "";
  }
  function legacyRemarkOf(m) {
    var meta = LEGACY_MACH_META[m && m.from] || {};
    return (m && m.remark !== undefined && m.remark !== null) ? m.remark : (meta.remark || "");
  }
  function normalizeDoneMachLog(data) {
    (data && data.machLog || []).forEach(function (m) {
      if (!m.rental) m.rental = legacyRentalOf(m);
      if (m.remark === undefined || m.remark === null) m.remark = legacyRemarkOf(m);
    });
  }

  var DEMO_MACH_FILE = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="420">' +
    '<rect width="720" height="420" fill="#ffffff"/>' +
    '<text x="32" y="58" font-size="26" font-family="Microsoft YaHei" fill="#16283c">机械台班签认单</text>' +
    '<text x="32" y="104" font-size="18" font-family="Microsoft YaHei" fill="#333333">项目：珠东线配电自动化改造</text>' +
    '<text x="32" y="140" font-size="18" font-family="Microsoft YaHei" fill="#333333">机械：顶管机 湘L·T5678</text>' +
    '<text x="32" y="176" font-size="18" font-family="Microsoft YaHei" fill="#333333">租赁公司：顺丰设备租赁有限公司</text>' +
    '<text x="32" y="212" font-size="18" font-family="Microsoft YaHei" fill="#333333">工时：6 小时</text>' +
    '<text x="32" y="290" font-size="16" font-family="Microsoft YaHei" fill="#555555">施工负责人：________________</text>' +
    '<text x="360" y="290" font-size="16" font-family="Microsoft YaHei" fill="#555555">机械方：________________</text>' +
    '</svg>'
  );


  function emptyDoneData() {
    return {
      status: "draft", photos: 0, note: "",
      workLog: [], machLog: [], subLog: [], output: [], hideLog: []
    };
  }

  function doneDataFromLegacy(d) {
    var data = emptyDoneData();
    data.photos = d.photos || 0;
    data.note = d.note || "";
    data.workLog = (d.point || []).map(function (x) {
      return { name: x.name, proj: x.proj, days: +x.days || 0, ot: +x.ot || 0, remark: x.note || "" };
    });
    data.machLog = (d.machine || []).map(function (x) {
      return { proj: x.proj, type: x.machine, plate: x.plate || "", rental: legacyRentalOf(x), start: x.start || "", end: x.end || "", hours: +x.hours || 0, price: +x.price || 0, from: x.from || "临时补录", remark: legacyRemarkOf(x) };
    });
    data.subLog = (d.sub || []).map(function (x) {
      return { proj: x.proj, vendor: x.unit, qty: +x.qty || 0, unit: x.unitName || "项", amount: +x.amount || 0, note: x.note || "" };
    });
    data.output = (d.output || []).map(function (x) {
      return { proj: x.proj, name: x.item, unit: x.unit, qty: +x.qty || 0, price: +x.price || 0 };
    });
    data.hideLog = (d.hidden || []).map(function (x) {
      return { proj: x.proj, note: x.note || "", photos: +x.photos || 0 };
    });
    return data;
  }

  function doneRecordId(date, group) { return date + "-" + group; }

  function doneGroupOfProj(proj) { return projGroupName(proj); }

  function doneRecordOf(date, group, create) {
    var hit = DONE_RECORDS.filter(function (r) { return r.date === date && r.group === group; })[0];
    if (hit) return hit;
    if (!create) return null;
      var rec = {
        id: doneRecordId(date, group), date: date, group: group,
        status: "draft", owner: ME, dept: DEPT, reject: "",
        filled: fmtStamp(new Date()),
        submitted: "", audit: "", data: emptyDoneData()
      };
    DONE_RECORDS.unshift(rec);
    return rec;
  }

  function doneProjectSet(data) {
    var names = {};
    ["workLog", "machLog", "subLog", "output", "hideLog"].forEach(function (k) {
      (data[k] || []).forEach(function (x) { if (x.proj) names[x.proj] = 1; });
    });
    return Object.keys(names);
  }

  function doneTotals(data) {
    var head = {}, days = 0, sub = 0, output = 0;
    (data.workLog || []).forEach(function (w) {
      if (+w.days > 0) { head[w.name] = 1; days += +w.days || 0; }
    });
    (data.subLog || []).forEach(function (s) { sub += +s.amount || 0; });
    (data.output || []).forEach(function (o) { output += (+o.price || 0) * (+o.qty || 0); });
    return { proj: doneProjectSet(data).length, head: Object.keys(head).length, days: round2(days), sub: sub, output: output };
  }

  function round2(n) { return Math.round((+n || 0) * 100) / 100; }

  function donePlanDraft(date, group) {
    var plan = dayPlanOf(date);
    var data = emptyDoneData();
    var seen = {};
    var groupMeta = GROUPS.filter(function (g) { return g.id === group; })[0];
    var groupName = groupMeta ? groupMeta.name : "";

    function pushPerson(proj, name, role) {
      if (!name) return;
      var key = proj + "|" + name;
      if (seen[key]) return;
      seen[key] = 1;
      data.workLog.push({ name: name, proj: proj, role: role || "", days: 1, ot: 0, remark: "" });
    }
    function pushSubPeople(proj, sub) {
      (sub.leaders || []).forEach(function (n) { pushPerson(proj, n, "现场负责人"); });
      (sub.captains || []).forEach(function (n) { pushPerson(proj, n, "队长"); });
      (sub.workers || []).forEach(function (n) { pushPerson(proj, n, "技工"); });
      (sub.helpers || []).forEach(function (n) { pushPerson(proj, n, "副工"); });
    }

    (plan.tasks || []).forEach(function (t) {
      if (groupName && plan.team !== groupName) return;
      (t.leaders || []).forEach(function (n) { pushPerson(t.proj, n, "现场负责人"); });
      (t.captains || []).forEach(function (n) { pushPerson(t.proj, n, "队长"); });
      (t.workers || []).forEach(function (n) { pushPerson(t.proj, n, "技工"); });
      (t.helpers || []).forEach(function (n) { pushPerson(t.proj, n, "副工"); });
      (t.subs || []).forEach(function (s) {
        pushSubPeople(t.proj, s);
        data.machLog.push({ proj: t.proj, type: s.type, plate: s.plate || "", rental: s.rental || "", hours: 0, price: 0, from: "日计划安排" });
      });
    });
    return data;
  }

  var DONE_RECORDS = [];
  (function initDoneRecords() {
    var stored = null;
    try { stored = JSON.parse(localStorage.getItem(DONE_RECORD_KEY) || "null"); } catch (e) {}
    if (Array.isArray(stored) && stored.length) {
      DONE_RECORDS = stored;
      DONE_RECORDS.forEach(function (r) {
        if (!r.filled) r.filled = r.submitted || (r.date + " 16:20");
        normalizeDoneMachLog(r.data);
      });
      return;
    }
    Object.keys(DAY_DONE).forEach(function (date) {
      var d = DAY_DONE[date];
      var projs = doneProjects(date);
      var group = projs.length ? doneGroupOfProj(projs[0]) : "pw";
      DONE_RECORDS.push({
        id: doneRecordId(date, group), date: date, group: group,
        status: d.submitted ? "pass" : "draft", owner: ME, dept: DEPT, reject: "",
        filled: date + (d.submitted ? " 16:48" : " 16:20"),
        submitted: d.submitted ? date + " 17:05" : "", audit: d.submitted ? "王敏 " + date.slice(5) + " 18:02" : "",
        data: doneDataFromLegacy(d)
      });
    });
    var wait = DONE_RECORDS.filter(function (r) { return r.date === "2026-11-23"; })[0];
    if (wait) { wait.status = "wait"; wait.data.status = "wait"; wait.audit = ""; wait.submitted = "11/23 17:20"; }
    var rej = DONE_RECORDS.filter(function (r) { return r.date === "2026-11-22"; })[0];
    if (rej) { rej.status = "rej"; rej.data.status = "rej"; rej.reject = "机械工时漏填挖机台班，补充后重新提交"; rej.audit = ""; }
    if (!DONE_RECORDS.some(function (r) { return r.date === "2026-12-01" && r.group === "yx"; })) {
      DONE_RECORDS.unshift({
        id: "2026-12-01-yx", date: "2026-12-01", group: "yx", status: "pass", owner: ME, dept: "郴州公司/项目二部", reject: "",
        filled: "2026-12-01 16:42",
        submitted: "12/01 17:18", audit: "王敏 12/01 18:05",
        data: {
          photos: 1, note: "珠东线配电自动化终端就位调试，顶管沟槽回填完成。",
          workLog: [
            { name: "陈立军", proj: "珠东线配电自动化改造", days: 1, ot: 0, remark: "带队调试" },
            { name: "周正权", proj: "珠东线配电自动化改造", days: 1, ot: 0, remark: "" },
            { name: "黄勇", proj: "珠东线配电自动化改造", days: 1, ot: 1, remark: "夜间看护" },
            { name: "刘海", proj: "珠东线配电自动化改造", days: 1, ot: 0, remark: "" }
          ],
          machLog: [{ proj: "珠东线配电自动化改造", type: "顶管机", plate: "湘L·T5678", rental: "顺丰设备租赁有限公司", start: "08:30", end: "15:30", hours: 6, price: 1200, from: "机械申请 JX-20261201-003", remark: "含顶管设备及操作手", files: [{ name: "机械台班签认单.svg", size: 486, type: "image/svg+xml", data: DEMO_MACH_FILE }] }],
          subLog: [{ proj: "珠东线配电自动化改造", vendor: "城东机械租赁站", qty: 3, unit: "人天", amount: 1800, note: "沟槽配合回填" }],
          output: [{ proj: "珠东线配电自动化改造", name: "配电自动化终端安装调试", unit: "台", qty: 2, price: 9800 }],
          hideLog: []
        }
      });
    }
  })();

  function syncDoneBridge() {
    var bridge = {};
    DONE_RECORDS.forEach(function (rec) {
      var d = rec.data;
      if (!bridge[rec.date]) {
        bridge[rec.date] = { submitted: rec.status === "pass", photos: d.photos || 0, note: d.note || "", point: [], machine: [], sub: [], output: [], hidden: [] };
      }
      var b = bridge[rec.date];
      (d.workLog || []).forEach(function (w) {
        b.point.push({ proj: w.proj, name: w.name, days: w.days, ot: w.ot || 0, note: w.remark || "" });
      });
      (d.machLog || []).forEach(function (m) {
        b.machine.push({ proj: m.proj, machine: m.type, plate: m.plate, start: m.start || "", end: m.end || "", hours: m.hours, price: m.price || 0, from: m.from || "临时补录" });
      });
      (d.subLog || []).forEach(function (s) {
        b.sub.push({ proj: s.proj, unit: s.vendor, qty: s.qty, unitName: s.unit, amount: s.amount, note: s.note });
      });
      (d.output || []).forEach(function (o) {
        b.output.push({ proj: o.proj, item: o.name, unit: o.unit, qty: o.qty, price: o.price });
      });
      (d.hideLog || []).forEach(function (h) {
        b.hidden.push({ proj: h.proj, note: h.note, photos: h.photos || 0 });
      });
    });
    DAY_DONE = bridge;
  }

  function saveDayDoneRecords() {
    syncDoneBridge();
    saveDayDone();
    try { localStorage.setItem(DONE_RECORD_KEY, JSON.stringify(DONE_RECORDS)); } catch (e) {}
  }

  syncDoneBridge();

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
    { no: "AP-20261202-011", reqNo: "JX-20261202-011", proj: "珠东线配电自动化改造", machine: "挖掘机", qty: 1, date: "2026-12-02", slot: "08:00–17:00", lessor: "郴州三和机械", plate: "湘L·K3456", price: 1500, note: "含破碎锤", state: "arranged" },
    { no: "AP-20261124-010", reqNo: "JX-20261124-010", proj: "园垄线10kV改造工程", machine: "汽车吊", qty: 1, date: "2026-11-24", slot: "09:00–16:00", lessor: "郴州宏基机械租赁", plate: "湘L·E9012", price: 1800, note: "含司机", state: "arranged" },
    { no: "AP-20261124-009", reqNo: "JX-20261124-009", proj: "珠东线配电自动化改造", machine: "挖掘机", qty: 1, date: "2026-11-24", slot: "08:00–17:00", lessor: "郴州三和机械", plate: "湘L·K3456", price: 1500, note: "含破碎锤", state: "arranged" },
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
  var FIX_KEY = "cj_fix_orders_v1";
  var FIX_ORDERS = (function () {
    try {
      var stored = JSON.parse(localStorage.getItem(FIX_KEY) || "null");
      if (Array.isArray(stored) && stored.length) return stored;
    } catch (e) {}
    return [
    {
      no: "ZG-20261118-001", type: "安全整改", proj: "高速杆迁瓦窑坪支线工程", place: "瓦窑坪村 3# 检查井",
      issue: "3# 井临边未及时回填围挡，夜间存在坠落风险", req: "当日完成围挡并回填至设计标高，加设警示灯",
      due: "2026-11-18", fixer: "刘建国", reporter: "王春海", level: "较大", photos: 2, state: "fixing",
      source: "项目日报 · RB-20261118-01", reply: null,
      steps: [{ name: "填报", time: "2026-11-18 09:20", by: "王春海", note: "巡检发现" }]
    },
    {
      no: "ZG-20261117-002", type: "质量整改", proj: "园垄线10kV改造工程", place: "苏仙区园垄线 K2+300",
      issue: "杆坑回填土未分层夯实，局部沉降 5cm", req: "分层回填夯实，每层不超过 300mm，复测标高",
      due: "2026-11-19", fixer: "王大伟", reporter: "王春海", level: "一般", photos: 1, state: "checking",
      source: "隐蔽验收 · HG-20261117-001",
      reply: { by: "王大伟", at: "2026-11-18 08:10", note: "已分层回填夯实，每层控制在 300mm 以内，复测标高合格，附整改后照片。", photos: 2 },
      steps: [
        { name: "填报", time: "2026-11-17 16:40", by: "王春海", note: "隐蔽验收不合格" },
        { name: "提交整改回复", time: "2026-11-18 08:10", by: "王大伟", note: "已分层回填夯实" }
      ]
    },
    {
      no: "ZG-20261116-003", type: "安全整改", proj: "湘南物流园屋顶分布式光伏及充电桩项目", place: "A3 仓屋面西侧",
      issue: "屋面安全绳固定点松动，未设置生命线", req: "重新固定安全绳锚点，增设水平生命线",
      due: "2026-11-17", fixer: "张强", reporter: "王春海", level: "重大", photos: 3, state: "closed",
      source: "项目日报 · RB-20261116-01",
      reply: { by: "张强", at: "2026-11-16 15:30", note: "锚点重新固定并做拉拔试验，已挂设水平生命线。", photos: 3 },
      confirmedAt: "2026-11-17 09:10", confirmedBy: "王春海",
      steps: [
        { name: "填报", time: "2026-11-16 10:05", by: "王春海", note: "班前检查发现" },
        { name: "提交整改回复", time: "2026-11-16 15:30", by: "张强", note: "锚点重新固定，已挂设生命线" },
        { name: "确认闭环", time: "2026-11-17 09:10", by: "王春海", note: "现场复查合格" }
      ]
    },
    {
      no: "ZG-20261115-004", type: "质量整改", proj: "高速杆迁瓦窑坪支线工程", place: "K1+000 电缆沟",
      issue: "垫层局部蜂窝、露石，厚度不足 100mm", req: "凿除蜂窝部位，重新浇筑 C15 垫层",
      due: "2026-11-18", fixer: "王春海", reporter: "李国强", level: "一般", photos: 2, state: "fixing",
      source: "隐蔽工程 · HG-20261115-001", reply: null,
      steps: [{ name: "填报", time: "2026-11-15 17:20", by: "李国强", note: "隐蔽验收提出" }]
    }
    ];
  })();

  function saveFixOrders() {
    try { localStorage.setItem(FIX_KEY, JSON.stringify(FIX_ORDERS)); } catch (e) {}
  }

  function fixByNo(no) {
    var hit = null;
    FIX_ORDERS.forEach(function (r) { if (r.no === no) hit = r; });
    return hit || FIX_ORDERS[0];
  }

  /* ---------- 月计划台账（月计划列表页 / 详情页共享） ---------- */
  var MONTH_KEY = "cj_month_plans_v1";
  function monthPlanName(month, dept) {
    var areaMap = { "郴州公司": "郴州区域", "常德公司": "常德区域", "常德分公司": "常德区域" };
    var seg = String(dept || "").split("/");
    var area = areaMap[seg[0]] || seg[0];
    return month + " " + area + "_" + (seg[1] || dept) + "_月度计划";
  }
  var MONTH_PLANS = (function () {
    try {
      var stored = JSON.parse(localStorage.getItem(MONTH_KEY) || "null");
      if (Array.isArray(stored) && stored.length) return stored;
    } catch (e) {}
    return [
      {
        id: "MP-202611-01", month: "2026-11", dept: "郴州公司/项目一部", owner: "王春海", status: "pass",
        auditor: "王敏", name: monthPlanName("2026-11", "郴州公司/项目一部"),
        note: "11 月以园垄线立杆、珠东线顶管为主，注意高处作业与吊装配合。", updated: "2026-11-04",
        items: [
          { title: "园垄线 3#—8# 杆塔基础开挖", project: "园垄线10kV改造工程", projectCode: "XM2026-041",
            workItems: [{ qid: "Q1-02", name: "基坑开挖（土方）", unit: "方", price: 65, qty: 120 }],
            note: "开挖前确认地下管线，做好围挡", prio: "high", staff: "技工 3 人、副工 2 人、挖机 1 台", start: "2026-11-02", end: "2026-11-08" },
          { title: "园垄线立杆及金具安装", project: "园垄线10kV改造工程", projectCode: "XM2026-041",
            workItems: [{ qid: "Q1-01", name: "10kV 水泥杆组立", unit: "基", price: 1280, qty: 6 }],
            note: "吊装作业需专人指挥，风力≥6 级停止", prio: "high", staff: "技工 3 人、副工 2 人、吊车 1 台", start: "2026-11-09", end: "2026-11-15" },
          { title: "珠东线顶管施工", project: "珠东线配电自动化改造", projectCode: "XM2026-042",
            workItems: [{ qid: "Q2-02", name: "顶管施工（DN200）", unit: "米", price: 120, qty: 120 }],
            note: "顶管机进场前完成路面探测", prio: "high", staff: "技工 4 人、副工 1 人、顶管机 1 台", start: "2026-11-05", end: "2026-11-14" },
          { title: "珠东线终端安装调试", project: "珠东线配电自动化改造", projectCode: "XM2026-042",
            workItems: [{ qid: "Q2-01", name: "配电自动化终端安装调试", unit: "台", price: 9800, qty: 2 }],
            note: "调试需配合调度停电窗口", prio: "mid", staff: "技工 2 人、副工 1 人", start: "2026-11-16", end: "2026-11-20" },
          { title: "月度安全交底与培训", project: "", projectCode: "", workItems: [],
            note: "全员参加，签到留档", prio: "low", staff: "全体 12 人", start: "2026-11-01", end: "2026-11-01" }
        ],
        logs: [
          { t: "提交审核", s: "王春海 · 2026-11-02 09:12", on: true },
          { t: "审核通过", s: "王敏 · 2026-11-02 16:40", on: true }
        ]
      },
      {
        id: "MP-202611-02", month: "2026-11", dept: "郴州公司/项目二部", owner: "周国华", status: "wait",
        auditor: "王敏", name: monthPlanName("2026-11", "郴州公司/项目二部"),
        note: "项目二部 11 月计划，重点小区供配电改造。", updated: "2026-11-05",
        items: [
          { title: "苏仙区 5 个小区供配电改造", project: "苏仙区小区供配电改造", projectCode: "XM2026-035",
            workItems: [], note: "停电计划提前 3 天报批", prio: "high", staff: "技工 4 人、副工 3 人", start: "2026-11-03", end: "2026-11-12" },
          { title: "碧桂园配电房设备安装", project: "碧桂园配电房新建工程", projectCode: "XM2026-058",
            workItems: [], note: "设备到场后核对型号", prio: "mid", staff: "技工 2 人、副工 1 人", start: "2026-11-08", end: "2026-11-18" },
          { title: "表箱更换及户表校验", project: "苏仙区小区供配电改造", projectCode: "XM2026-035",
            workItems: [], note: "逐户签字确认", prio: "mid", staff: "技工 2 人、副工 2 人", start: "2026-11-15", end: "2026-11-24" },
          { title: "材料进场验收", project: "", projectCode: "", workItems: [],
            note: "核对型号数量", prio: "low", staff: "材料员 1 人、技工 1 人", start: "2026-11-01", end: "2026-11-01" }
        ],
        logs: [{ t: "提交审核", s: "周国华 · 2026-11-05 10:20", on: true }]
      },
      {
        id: "MP-202612-01", month: "2026-12", dept: "郴州公司/项目一部", owner: "王春海", status: "draft",
        auditor: "王敏", name: monthPlanName("2026-12", "郴州公司/项目一部"),
        note: "12 月计划草稿，待补充人员与机械。", updated: "2026-12-01",
        items: [
          { title: "园垄线 9#—14# 杆塔组立", project: "园垄线10kV改造工程", projectCode: "XM2026-041",
            workItems: [{ qid: "Q1-01", name: "10kV 水泥杆组立", unit: "基", price: 1280, qty: 5 }],
            note: "", prio: "high", staff: "技工 3 人、副工 2 人、吊车 1 台", start: "2026-12-01", end: "2026-12-10" },
          { title: "高速杆迁检查井砌筑", project: "高速杆迁瓦窑坪支线工程", projectCode: "XM2026-023",
            workItems: [{ qid: "Q3-01", name: "砖砌检查井", unit: "座", price: 1650, qty: 4 }],
            note: "", prio: "mid", staff: "技工 2 人、副工 2 人", start: "2026-12-05", end: "2026-12-15" },
          { title: "冬季安全防护物资发放", project: "", projectCode: "", workItems: [],
            note: "", prio: "low", staff: "安全员 1 人", start: "2026-12-01", end: "2026-12-01" }
        ],
        logs: []
      },
      {
        id: "MP-202610-01", month: "2026-10", dept: "郴州公司/项目一部", owner: "王春海", status: "rej",
        auditor: "王敏", name: monthPlanName("2026-10", "郴州公司/项目一部"),
        note: "10 月计划（已驳回）。", updated: "2026-10-28",
        rejectReason: "8 号事项人员安排不足，请补充技工后再提交。",
        items: [
          { title: "嘉禾县 10kV 线路改造基础施工", project: "嘉禾县农网巩固提升工程", projectCode: "XM2026-018",
            workItems: [], note: "", prio: "high", staff: "技工 3 人、副工 2 人", start: "2026-10-06", end: "2026-10-14" },
          { title: "嘉禾县变压器安装", project: "嘉禾县农网巩固提升工程", projectCode: "XM2026-018",
            workItems: [], note: "", prio: "high", staff: "技工 2 人、副工 1 人", start: "2026-10-15", end: "2026-10-20" },
          { title: "临武县配网消缺", project: "", projectCode: "", workItems: [],
            note: "", prio: "mid", staff: "技工 2 人、副工 1 人", start: "2026-10-18", end: "2026-10-26" },
          { title: "材料盘点与退库", project: "", projectCode: "", workItems: [],
            note: "", prio: "low", staff: "材料员 1 人", start: "2026-10-30", end: "2026-10-31" }
        ],
        logs: [
          { t: "提交审核", s: "王春海 · 2026-10-26 09:00", on: true },
          { t: "审核驳回：8 号事项人员安排不足", s: "王敏 · 2026-10-28 15:30", on: true }
        ]
      },
      {
        id: "MP-202612-02", month: "2026-12", dept: "常德公司/项目一部", owner: "刘建国", status: "wait",
        auditor: "王敏", name: monthPlanName("2026-12", "常德公司/项目一部"),
        note: "常德 12 月计划，屋面光伏安装为主。", updated: "2026-12-01",
        items: [
          { title: "湘南物流园光伏支架安装", project: "湘南物流园屋顶分布式光伏及充电桩项目", projectCode: "XM2026-052",
            workItems: [{ qid: "Q4-01", name: "光伏组件支架安装", unit: "组", price: 380, qty: 20 }],
            note: "屋面作业系挂安全带", prio: "high", staff: "技工 3 人、副工 2 人", start: "2026-12-02", end: "2026-12-12" },
          { title: "屋面预埋件安装", project: "湘南物流园屋顶分布式光伏及充电桩项目", projectCode: "XM2026-052",
            workItems: [{ qid: "Q4-02", name: "屋面预埋件安装", unit: "套", price: 260, qty: 8 }],
            note: "", prio: "mid", staff: "技工 2 人、副工 1 人", start: "2026-12-13", end: "2026-12-20" }
        ],
        logs: [{ t: "提交审核", s: "刘建国 · 2026-12-01 14:05", on: true }]
      }
    ];
  })();

  function saveMonthPlans() {
    try { localStorage.setItem(MONTH_KEY, JSON.stringify(MONTH_PLANS)); } catch (e) {}
  }
  function monthPlanById(id) {
    var hit = null;
    MONTH_PLANS.forEach(function (p) { if (p.id === id) hit = p; });
    return hit;
  }

  /* ---------- 周计划台账（周计划列表页 / 详情页共享） ---------- */
  var WEEK_PLANS = [
    {
      id: "W49", name: "第49周施工计划", week: 49, start: "2026-11-30", end: "2026-12-06",
      dept: "郴州公司/项目一部", team: "配网组", creator: "王春海", createdAt: "2026-11-29 18:40",
      status: "published", remark: "本周已审核通过：周一现场勘查、周三顶管作业、周四基础开挖；日计划按周计划自动带出。",
      tasks: [
        { day: 0, proj: "园垄线10kV改造工程", task: "现场勘查", risk: "II", note: "核对杆位与地下管线，标记危险点", leader: "黄志远", tech: 2, labor: 1, workers: ["王大伟", "李军"], helpers: ["李铁牛"], car: "湘L·D1234", tools: "铁锹、管线检测仪", machine: "无" },
        { day: 2, proj: "珠东线配电自动化改造", task: "顶管作业", risk: "IV", note: "作业前通风检测，基坑防护到位", leader: "陈立军", tech: 3, labor: 2, workers: ["周正权", "黄勇", "朱伟林"], helpers: ["刘海", "陈小兵"], car: "湘L·T5678", tools: "通风检测仪、支护材料", machine: "挖机1台" },
        { day: 3, proj: "高速杆迁瓦窑坪支线工程", task: "基础开挖", risk: "IV", note: "放坡开挖，坑边禁止堆土", leader: "陈立军", tech: 2, labor: 3, workers: ["刘文兵", "张喜明"], helpers: ["胡教成", "李维见", "杨再建"], car: "未派车", tools: "铁锹、镐头、安全围栏", machine: "挖机1台" }
      ]
    },
    {
      id: "W48", name: "第48周施工计划", week: 48, start: "2026-11-23", end: "2026-11-29",
      dept: "郴州公司/项目一部", team: "配网组", creator: "王春海", createdAt: "2026-11-18 19:20",
      status: "draft", remark: "", tasks: []
    },
    {
      id: "W47", name: "第47周施工计划", week: 47, start: "2026-11-16", end: "2026-11-22",
      dept: "郴州公司/项目一部", team: "配网组", creator: "王春海", createdAt: "2026-11-18 19:00",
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
      dept: "郴州公司/项目一部", team: "配网组", creator: "王春海", createdAt: "2026-11-08 18:30",
      status: "published", remark: "园垄线立杆 3 基完成，瓦窑坪基础开挖完成 1 基。",
      tasks: [
        { day: 0, proj: "园垄线10kV改造工程", task: "立杆", risk: "III", note: "吊装统一指挥", leader: "黄志远", tech: 2, labor: 4, car: "湘L·D1234", machine: "汽车吊1台" },
        { day: 2, proj: "高速杆迁瓦窑坪支线工程", task: "基础开挖", risk: "IV", note: "放坡，雨后排水", leader: "陈立军", tech: 1, labor: 3, car: "未派车", machine: "挖掘机1台" },
        { day: 4, proj: "园垄线10kV改造工程", task: "架线", risk: "IV", note: "邻近带电体作业，专人监护", leader: "黄志远", tech: 3, labor: 2, car: "湘L·E9012", machine: "无" }
      ]
    },
    {
      id: "W45", name: "第45周施工计划", week: 45, start: "2026-11-02", end: "2026-11-08",
      dept: "郴州公司/项目一部", team: "营销组", creator: "黄志远", createdAt: "2026-11-01 17:40",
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
      dept: "郴州公司/项目二部", team: "营销组", creator: "杨小波", createdAt: "2026-10-25 16:10",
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
      dept: "郴州公司/项目一部", team: "配网组", creator: "王春海", createdAt: "2026-10-18 17:00",
      status: "published", remark: "按计划完成，作为结算工程量核对依据。",
      tasks: [
        { day: 1, proj: "园垄线10kV改造工程", task: "杆坑开挖", risk: "III", note: "放坡与排水", leader: "黄志远", tech: 1, labor: 4, car: "未派车", machine: "挖掘机1台" },
        { day: 3, proj: "高速杆迁瓦窑坪支线工程", task: "基础浇筑", risk: "II", note: "养护 7 天", leader: "陈立军", tech: 2, labor: 2, car: "湘L·D1234", machine: "无" },
        { day: 5, proj: "园垄线10kV改造工程", task: "立杆", risk: "III", note: "汽车吊统一指挥", leader: "黄志远", tech: 2, labor: 4, car: "湘L·D1234", machine: "汽车吊1台" }
      ]
    },
    {
      id: "W42", name: "第42周施工计划", week: 42, start: "2026-10-12", end: "2026-10-18",
      dept: "郴州公司/项目二部", team: "营销组", creator: "何建明", createdAt: "2026-10-11 16:20",
      status: "published", remark: "按计划完成。",
      tasks: [
        { day: 2, proj: "苏仙区小区供配电改造", task: "现场勘查", risk: "I", note: "核对箱变位置", leader: "何建明", tech: 1, labor: 1, car: "湘L·E9012", machine: "无" },
        { day: 4, proj: "苏仙区小区供配电改造", task: "电缆敷设", risk: "II", note: "弯曲半径符合规范", leader: "李军", tech: 3, labor: 2, car: "湘L·E9012", machine: "无" }
      ]
    },
    {
      id: "W41", name: "第41周施工计划", week: 41, start: "2026-10-05", end: "2026-10-11",
      dept: "郴州公司/项目一部", team: "配网组", creator: "王春海", createdAt: "2026-10-04 15:40",
      status: "published", remark: "按计划完成。",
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

  function normalizePeopleItem(it) {
    return {
      v: it.v || it.name || "",
      t: it.t || it.name || "",
      sub: it.sub || (it.type ? it.type + " · " + it.role : (it.role || "")),
      type: it.type || "",
      role: it.role || "",
      grid: it.grid || "",
      team: it.team || "",
      dept: it.dept || "",
      ins: it.ins || "",
      insText: it.insText || ""
    };
  }

  function ppOptions(list, cur) {
    return '<option value="">' + cur + '</option>' + list.map(function (x) {
      return '<option value="' + esc(x) + '">' + esc(x) + "</option>";
    }).join("");
  }

  function openPeoplePicker(opts) {
    var items = (opts.items || WORKERS.map(function (w) {
      return { v: w.name, t: w.name, name: w.name, type: w.type, role: w.role, grid: w.grid, team: w.team, dept: w.dept, ins: w.ins, insText: w.insText };
    })).map(normalizePeopleItem).map(function (it) {
      /* 调用方只传部分字段时，按姓名回填劳务档案，保证各页面选择器数据一致 */
      if (it.t) {
        for (var i = 0; i < WORKERS.length; i++) {
          if (WORKERS[i].name === it.t || WORKERS[i].name === it.v) {
            it.type = it.type || WORKERS[i].type;
            it.role = it.role || WORKERS[i].role;
            it.grid = it.grid || WORKERS[i].grid;
            it.team = it.team || WORKERS[i].team;
            it.dept = it.dept || WORKERS[i].dept;
            if (!it.ins) { it.ins = WORKERS[i].ins; it.insText = WORKERS[i].insText; }
            break;
          }
        }
      }
      return it;
    });
    var sel = (opts.selected || []).slice();
    var single = !!opts.single;
    var f = { kw: "", role: "", type: "", grid: "", ins: "", team: "", dept: "" };
    var roles = [], teams = [], depts = [];
    items.forEach(function (it) {
      if (it.role && roles.indexOf(it.role) < 0) roles.push(it.role);
      if (it.team && teams.indexOf(it.team) < 0) teams.push(it.team);
      if (it.dept && depts.indexOf(it.dept) < 0) depts.push(it.dept);
    });
    CJ.openModal({
      title: opts.title || "选择人员", width: "min(1000px,96vw)",
      html: '<div class="pp-bar">' +
        '<input id="ppkw" class="pp-kw" placeholder="搜索姓名/工种/队伍">' +
        '<select id="ppRole" class="pp-sel">' + ppOptions(roles, "全部工种") + "</select>" +
        '<select id="ppType" class="pp-sel">' + ppOptions(["自有", "外包"], "全部用工性质") + "</select>" +
        '<select id="ppGrid" class="pp-sel">' + ppOptions(["是", "否"], "国网准入：全部") + "</select>" +
        '<select id="ppIns" class="pp-sel"><option value="">保险状态：全部</option><option value="ok">保险有效</option><option value="warn">即将到期</option><option value="bad">保险过期</option></select>' +
        '<select id="ppTeam" class="pp-sel">' + ppOptions(teams, "全部劳务队伍") + "</select>" +
        '<select id="ppDept" class="pp-sel">' + ppOptions(depts, "全部部门") + "</select>" +
        "</div>" +
        '<div class="pp-toolbar"><span class="pp-count" id="ppCount"></span><span class="spacer"></span>' +
        (single ? "" : '<button type="button" class="btn" id="ppAll">全选当前结果</button><button type="button" class="btn" id="ppClear">清空已选</button>') +
        "</div>" +
        '<div class="pp-hd"><span></span><span>姓名</span><span>性质</span><span>工种</span><span>所属部门</span><span>所属施工队</span><span>国网准入</span><span>保险状态</span></div>' +
        '<div id="ppList" class="pp-list"></div>',
      footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" id="ppOk">确定</button>',
      onMount: function (root, close) {
        var insLabels = { ok: "保险有效", warn: "即将到期", bad: "保险过期" };
        function filtered() {
          return items.filter(function (it) {
            if (f.kw) {
              var hay = [it.t, it.role, it.team, it.dept, it.sub].join(" ");
              if (hay.indexOf(f.kw) < 0) return false;
            }
            if (f.role && it.role !== f.role) return false;
            if (f.type && it.type !== f.type) return false;
            if (f.grid && it.grid !== f.grid) return false;
            if (f.ins && it.ins !== f.ins) return false;
            if (f.team && it.team !== f.team) return false;
            if (f.dept && it.dept !== f.dept) return false;
            return true;
          });
        }
        function list() {
          var rows = filtered();
          var cnt = root.querySelector("#ppCount");
          if (cnt) cnt.textContent = "共 " + rows.length + " 人 · 已选 " + sel.length + " 人";
          root.querySelector("#ppList").innerHTML = rows.length ? rows.map(function (it) {
            var on = sel.indexOf(it.v) > -1;
            return '<div class="pp-row' + (on ? " on" : "") + '" data-v="' + esc(it.v) + '">' +
              '<input type="' + (single ? "radio" : "checkbox") + '" class="pp-check"' + (on ? " checked" : "") + '>' +
              '<span class="pp-nm">' + esc(it.t) + "</span>" +
              '<span class="pp-tag ' + (it.type === "自有" ? "own" : "out") + '">' + esc(it.type || "—") + "</span>" +
              '<span class="pp-role">' + esc(it.role || "—") + "</span>" +
              '<span class="pp-dept" title="' + esc(it.dept) + '">' + esc(it.dept || "—") + "</span>" +
              '<span class="pp-team" title="' + esc(it.team) + '">' + esc(it.team || "—") + "</span>" +
              '<span class="pp-badge ' + (it.grid === "是" ? "ok" : "na") + '">国网' + (it.grid === "是" ? "已准入" : "未准入") + "</span>" +
              '<span class="pp-badge ' + (it.ins === "ok" ? "ok" : it.ins === "warn" ? "warn" : "bad") + '">' + esc(it.insText || insLabels[it.ins] || "") + "</span>" +
              "</div>";
          }).join("") : '<div class="pp-empty">没有匹配的人员，换个筛选条件试试</div>';
          root.querySelectorAll("#ppList .pp-row").forEach(function (r) {
            r.onclick = function () {
              var v = r.dataset.v;
              if (single) { sel = [v]; }
              else { var i = sel.indexOf(v); if (i > -1) sel.splice(i, 1); else sel.push(v); }
              list();
            };
          });
        }
        root.querySelector("#ppkw").oninput = function () { f.kw = this.value.trim(); list(); };
        [["ppRole", "role"], ["ppType", "type"], ["ppGrid", "grid"], ["ppIns", "ins"], ["ppTeam", "team"], ["ppDept", "dept"]].forEach(function (p) {
          root.querySelector("#" + p[0]).onchange = function () { f[p[1]] = this.value; list(); };
        });
        var all = root.querySelector("#ppAll");
        if (all) all.onclick = function () {
          filtered().forEach(function (it) { if (sel.indexOf(it.v) < 0) sel.push(it.v); });
          list();
        };
        var clear = root.querySelector("#ppClear");
        if (clear) clear.onclick = function () { sel = []; list(); };
        list();
        root.querySelector("#ppOk").onclick = function () { close(); opts.cb(sel); };
      }
    });
  }

  function pickWorker(cb, title) {
    openPeoplePicker({ single: true, title: title || "选择负责人", selected: [], cb: function (sel) { cb(sel[0] || ""); } });
  }

  function pickMulti(items, selected, cb, title) {
    openPeoplePicker({ items: items, selected: selected, title: title || "选择（可多选）", cb: cb });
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
    PROJECTS: PROJECTS, WORKERS: WORKERS, TEAMS: TEAMS, CARS: CARS, MACHINES: MACHINES, MACHINE_OPTIONS: MACHINE_OPTIONS,
    GROUPS: GROUPS, TASK_HISTORY: TASK_HISTORY, SUB_UNITS: SUB_UNITS, WD: WD,
    splitTextList: splitTextList, parseMachineMap: parseMachineMap, machineMapText: machineMapText, buildSubs: buildSubs, projGroupName: projGroupName,
    pad2: pad2, fmtMD: fmtMD, fmtDate: fmtDate, fmtStamp: fmtStamp,
    dayOf: dayOf, weekNoOf: weekNoOf, mondayOf: mondayOf,
    projByCode: projByCode, projByName: projByName,
    money: money, trimNum: trimNum, riskTag: riskTag, weekRough: weekRough,
    esc: esc, pickWorker: pickWorker, pickMulti: pickMulti, photoEditor: photoEditor,
    MONTH_PLANS: MONTH_PLANS, monthPlanById: monthPlanById, saveMonthPlans: saveMonthPlans, monthPlanName: monthPlanName,
    WEEK_PLANS: WEEK_PLANS, weekPlanById: weekPlanById,
    dayPlanOf: dayPlanOf, dayCounts: dayCounts,
    DAY_DONE: DAY_DONE, dayDoneOf: dayDoneOf, doneProjects: doneProjects, doneRow: doneRow,
    saveDayDone: saveDayDone, DONE_STATUS: DONE_STATUS, DONE_VENDORS: DONE_VENDORS, DONE_QTY_LIB: DONE_QTY_LIB,
    DONE_RECORDS: DONE_RECORDS, doneRecordOf: doneRecordOf, doneTotals: doneTotals, donePlanDraft: donePlanDraft,
    saveDayDoneRecords: saveDayDoneRecords, doneProjectSet: doneProjectSet,
    DAILY_REPORTS: DAILY_REPORTS, reportById: reportById, reportValue: reportValue,
    MACH_REQS: MACH_REQS, MACH_ARRS: MACH_ARRS, reqByNo: reqByNo, arrByNo: arrByNo,
    DUTY_TASKS: DUTY_TASKS, dutyById: dutyById,
    HIDDEN_WORKS: HIDDEN_WORKS, hiddenById: hiddenById,
    FIX_ORDERS: FIX_ORDERS, fixByNo: fixByNo, saveFixOrders: saveFixOrders,
    ME: ME, DEPT: DEPT
  };
})();
