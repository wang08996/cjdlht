/* =============================================================
   郴江电力 · 现场管理 · 劳务库数据层
   localStorage: cj_labor_v1（人员）、cj_teams_v1（班组）
   人员主数据优先取框架/现场数据.js 的 CJS.WORKERS，保证与日完工、
   项目考勤表里的姓名、工种、保险口径一致。
   ============================================================= */
(function () {
  "use strict";
  var LW = window.LW = window.LW || {};

  var PERSON_KEY = "cj_labor_v1";
  var TEAM_KEY = "cj_teams_v1";

  var DEPTS = [
    "郴州公司/新能源管理中心",
    "郴州公司/电网建设运维中心",
    "郴州公司/项目一部",
    "郴州公司/项目二部",
    "郴州公司/运维部",
    "娄底公司/项目一部",
    "常德公司/项目一部",
    "常德公司/电网建设运维中心",
    "长沙公司/项目一部",
    "衡阳公司/项目一部"
  ];

  var TRADES = [
    "现场负责人", "队长", "技工", "副工", "电工", "焊工", "高处作业工",
    "起重司索", "挖掘机手", "汽车驾驶员", "普工", "安全员"
  ];

  var BANKS = [
    "工商银行", "农业银行", "中国银行", "建设银行", "交通银行", "邮储银行",
    "招商银行", "农商行", "兴业银行", "长沙银行"
  ];

  var TEAMS = [
    { name: "顺达劳务·一班", company: "湖南顺达劳务有限公司", leader: "张强" },
    { name: "宏达建筑·二班", company: "郴州宏达建筑劳务有限公司", leader: "唐良辉" },
    { name: "众力劳务·三班", company: "湘南众力劳务有限公司", leader: "黄勇" },
    { name: "项目一部自有队", company: "郴江电力（自有）", leader: "刘建国" },
    { name: "项目二部自有队", company: "郴江电力（自有）", leader: "陈立军" }
  ];

  var ORGS = ["郴州公司", "娄底公司", "常德公司", "长沙公司", "衡阳公司"];

  var STATUS_TEXT = { draft: "草稿", effective: "有效", sealed: "封存", rejected: "已驳回" };
  var STATUS_CLS = { draft: "tag-gray", effective: "tag-green", sealed: "tag-red", rejected: "tag-orange" };
  var INS_TEXT = { ok: "保险有效", warn: "7天到期", bad: "保险过期" };
  var INS_CLS = { ok: "tag-green", warn: "tag-orange", bad: "tag-red" };
  var TYPE_CLS = { "自有": "tag-blue", "外包": "tag-orange", "临时": "tag-gray" };
  var TEAM_STATUS_TEXT = { effective: "生效", disabled: "禁用", pending: "待提交", submitted: "已提交待批准", approved: "已批准", rejected: "未批准" };
  var TEAM_STATUS_CLS = { effective: "tag-green", disabled: "tag-gray", pending: "tag-gray", submitted: "tag-blue", approved: "tag-green", rejected: "tag-orange" };

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function pad(n, len) { return String(n).padStart(len || 2, "0"); }

  function todayStamp() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) +
      " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function addDays(base, days) {
    var d = base ? new Date(base.replace(/-/g, "/")) : new Date();
    d.setDate(d.getDate() + days);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  /* 18 位身份证校验位 */
  function idCheck(base17) {
    var w = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
    var m = ["1", "0", "X", "9", "8", "7", "6", "5", "4", "3", "2"];
    var s = 0;
    for (var i = 0; i < 17; i++) s += parseInt(base17.charAt(i), 10) * w[i];
    return m[s % 11];
  }

  function makeId(area, birth, seq) {
    var base = area + birth.replace(/-/g, "") + pad(seq, 3);
    return base + idCheck(base);
  }

  function idInfo(id) {
    var s = String(id || "").replace(/\s/g, "").toUpperCase();
    if (!/^\d{17}[\dX]$/.test(s)) return { valid: false, birth: "", gender: "", age: "" };
    var birth = s.slice(6, 10) + "-" + s.slice(10, 12) + "-" + s.slice(12, 14);
    var bd = new Date(birth.replace(/-/g, "/"));
    if (isNaN(bd.getTime())) return { valid: false, birth: "", gender: "", age: "" };
    var now = new Date();
    var age = now.getFullYear() - bd.getFullYear();
    if (now.getMonth() < bd.getMonth() || (now.getMonth() === bd.getMonth() && now.getDate() < bd.getDate())) age--;
    return {
      valid: idCheck(s.slice(0, 17)) === s.charAt(17),
      birth: birth,
      gender: parseInt(s.charAt(16), 10) % 2 ? "男" : "女",
      age: age
    };
  }

  function maskId(id) {
    var s = String(id || "");
    if (s.length < 12) return s;
    return s.slice(0, 4) + "********" + s.slice(-4);
  }

  function maskPhone(p) {
    var s = String(p || "");
    return s.length === 11 ? s.slice(0, 3) + "****" + s.slice(-4) : s;
  }

  function insuranceInfo(r) {
    var expire = r && r.insuranceExpire ? r.insuranceExpire : "";
    if (!expire) return { code: "ok", text: INS_TEXT.ok, cls: INS_CLS.ok, days: null };
    var exp = new Date(expire.replace(/-/g, "/"));
    var now = new Date();
    now.setHours(0, 0, 0, 0);
    var days = Math.floor((exp - now) / 86400000);
    var code = days < 0 ? "bad" : (days <= 7 ? "warn" : "ok");
    return { code: code, text: INS_TEXT[code], cls: INS_CLS[code], days: days };
  }

  function teamInfo(name) {
    for (var i = 0; i < TEAMS.length; i++) if (TEAMS[i].name === name) return TEAMS[i];
    return { name: name || "", company: "", leader: "" };
  }

  function orgOfDept(dept) {
    return String(dept || "").split("/")[0] || "郴州公司";
  }

  function seedPeople() {
    var base = (window.CJS && Array.isArray(window.CJS.WORKERS)) ? window.CJS.WORKERS : [];
    var fallback = [
      { name: "黄志远", type: "自有", role: "现场负责人", ins: "ok" },
      { name: "刘建国", type: "自有", role: "队长", ins: "ok" },
      { name: "陈立军", type: "自有", role: "队长", ins: "ok" },
      { name: "张强", type: "外包", role: "队长", ins: "ok" },
      { name: "唐良辉", type: "外包", role: "队长", ins: "warn" },
      { name: "王大伟", type: "自有", role: "技工", ins: "ok" },
      { name: "李军", type: "自有", role: "技工", ins: "ok" },
      { name: "刘文兵", type: "自有", role: "技工", ins: "ok" },
      { name: "张喜明", type: "自有", role: "技工", ins: "ok" },
      { name: "周正权", type: "外包", role: "技工", ins: "ok" },
      { name: "朱伟林", type: "自有", role: "技工", ins: "ok" },
      { name: "黄勇", type: "外包", role: "技工", ins: "ok" },
      { name: "何文波", type: "自有", role: "技工", ins: "ok" },
      { name: "廖贵东", type: "自有", role: "技工", ins: "ok" },
      { name: "李铁牛", type: "外包", role: "副工", ins: "ok" },
      { name: "刘海", type: "自有", role: "副工", ins: "ok" },
      { name: "陈小兵", type: "外包", role: "副工", ins: "ok" },
      { name: "张二狗", type: "外包", role: "副工", ins: "bad" },
      { name: "胡教成", type: "外包", role: "副工", ins: "ok" },
      { name: "李维见", type: "外包", role: "副工", ins: "ok" },
      { name: "杨再建", type: "外包", role: "副工", ins: "ok" }
    ];
    if (!base.length) base = fallback;

    var seen = {}, names = [];
    base.forEach(function (w) {
      if (w && w.name && !seen[w.name]) { seen[w.name] = true; names.push(w); }
    });
    if (!names.length) names = fallback;

    var creators = ["邝嘉敏", "王春海", "李婷"];
    var areas = { "郴州公司": "431002", "娄底公司": "431302", "常德公司": "430702", "长沙公司": "430102", "衡阳公司": "430405" };

    var people = names.map(function (w, i) {
      var org = orgOfDept(DEPTS[i % DEPTS.length]);
      var deptIndex = i % DEPTS.length;
      var dept = DEPTS[deptIndex];
      var type = w.type || (i % 3 === 0 ? "外包" : "自有");
      var staffType = i < Math.ceil(names.length * 0.72) ? "long" : "temp";
      var teamName = type === "自有" ? (i % 2 ? "项目二部自有队" : "项目一部自有队") : TEAMS[i % 3].name;
      var ti = teamInfo(teamName);
      var birth = (1968 + (i * 3) % 27) + "-" + pad(((i * 5) % 12) + 1) + "-" + pad(((i * 7) % 27) + 1);
      var id = makeId(areas[org] || "431002", birth, 101 + i * 2);
      var phone = "137" + String(69880000 + i * 11).slice(-8);
      var wage = 260 + (i % 5) * 20;
      var status = i === 0 ? "draft" : (i === names.length - 1 ? "sealed" : "effective");
      var insCode = w.ins || "ok";
      var expire = insCode === "bad" ? "2026-10-31" : (insCode === "warn" ? "2026-12-01" : "2027-08-31");
      var createdAt = "2026-11-" + pad(1 + (i % 20)) + " " + pad(9 + (i % 8)) + ":" + pad((i * 7) % 60);
      var access = i === 0 ? "未准入" : (i % 9 === 0 ? "未准入" : "已准入");
      var remark = i === 0 ? "准入资料已提交，等待劳务专员核验保险与银行卡。" :
        (i === names.length - 1 ? "保险过期，暂时封存，补办保险后解封。" : "");

      return {
        id: "LW-" + pad(i + 1, 4),
        name: w.name,
        phone: phone,
        idCard: id,
        gender: idInfo(id).gender,
        age: idInfo(id).age,
        dept: dept,
        org: org,
        trade: i % 4 === 2 ? "电工" : (w.role || "普工"),
        type: type,
        staffType: staffType,
        team: teamName,
        laborCompany: ti.company,
        teamLeader: ti.leader,
        accessStatus: access,
        comprehensive: '否',
        status: status,
        source: (i === 0 || i % 4 === 0) ? "准入申请" : "手动录入",
        creator: creators[i % creators.length],
        createdAt: createdAt,
        accessTime: status === "draft" ? "" : "2026-11-" + pad(2 + (i % 20)),
        wage: wage,
        insuranceExpire: expire,
        bankName: BANKS[i % BANKS.length],
        bankBranch: org + "分行营业部",
        bankAccount: "622202" + String(1000000000000 + i * 13579).slice(-13),
        accountName: w.name,
        attachments: i < 2 ? [
          { name: "身份证正面.jpg", size: 820000 },
          { name: "保险单.pdf", size: 1260000 }
        ] : [],
        remark: remark,
        sealedAt: status === "sealed" ? "2026-11-25 16:20" : "",
        priceLog: [{
          date: createdAt.slice(0, 10),
          operator: creators[i % creators.length],
          oldWage: "—",
          newWage: wage,
          note: "初始工价"
        }]
      };
    });
    people.forEach(function (p) {
      if (p.name === "王大伟") p.comprehensive = "是";
    });
    return people;
  }

  function seedTeams() {
    return [
      {
        id: "TD-0001", name: "郴州配网组", dept: "郴州公司/电网建设运维中心",
        members: ["黄志远", "刘建国", "陈立军"], laborCompany: "郴江电力（自有）",
        leader: "刘建国", insurance: "项目险", status: "effective", creator: "邝嘉敏",
        createdAt: "2026-11-05 09:00", remark: "郴州配网日常抢修与技改作业。"
      },
      {
        id: "TD-0002", name: "郴州营销组", dept: "郴州公司/项目一部",
        members: ["张强", "王大伟", "李军", "刘文兵"], laborCompany: "湖南顺达劳务有限公司",
        leader: "张强", insurance: "雇主责任险", status: "effective", creator: "王春海",
        createdAt: "2026-11-08 10:20", remark: "城区营销项目计量与表计更换。"
      },
      {
        id: "TD-0003", name: "常德配网", dept: "常德公司/项目一部",
        members: ["唐良辉", "周正权", "黄勇"], laborCompany: "郴州宏达建筑劳务有限公司",
        leader: "唐良辉", insurance: "工伤险", status: "effective", creator: "李婷",
        createdAt: "2026-11-12 14:10", remark: "常德配网改造驻点班组。"
      },
      {
        id: "TD-0004", name: "娄底配网", dept: "娄底公司/项目一部",
        members: ["李铁牛", "陈小兵", "张二狗"], laborCompany: "湘南众力劳务有限公司",
        leader: "黄勇", insurance: "项目险", status: "disabled", creator: "A经理",
        createdAt: "2026-11-18 11:00", remark: "保险到期，班组暂时禁用。"
      }
    ];
  }

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      var val = JSON.parse(raw);
      return val == null ? null : val;
    } catch (e) { return null; }
  }

  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { return false; }
  }

  LW.DEPTS = DEPTS;
  LW.TRADES = TRADES;
  LW.BANKS = BANKS;
  LW.TEAMS = TEAMS;
  LW.ORGS = ORGS;
  LW.STATUS_TEXT = STATUS_TEXT;
  LW.STATUS_CLS = STATUS_CLS;
  LW.INS_TEXT = INS_TEXT;
  LW.INS_CLS = INS_CLS;
  LW.TYPE_CLS = TYPE_CLS;
  LW.TEAM_STATUS_TEXT = TEAM_STATUS_TEXT;
  LW.TEAM_STATUS_CLS = TEAM_STATUS_CLS;

  LW.esc = esc;
  LW.pad = pad;
  LW.todayStamp = todayStamp;
  LW.todayStr = todayStr;
  LW.addDays = addDays;
  LW.idCheck = idCheck;
  LW.makeId = makeId;
  LW.idInfo = idInfo;
  LW.maskId = maskId;
  LW.maskPhone = maskPhone;
  LW.insuranceInfo = insuranceInfo;
  LW.teamInfo = teamInfo;
  LW.orgOfDept = orgOfDept;

  LW.load = function () {
    var list = read(PERSON_KEY);
    if (!Array.isArray(list) || !list.length) {
      list = seedPeople();
      write(PERSON_KEY, list);
    }
    list.forEach(function (r) {
      if (r.comprehensive !== '是') r.comprehensive = '否';
    });
    return list;
  };

  LW.save = function (list) { return write(PERSON_KEY, list); };

  LW.loadTeams = function () {
    var list = read(TEAM_KEY);
    if (!Array.isArray(list) || !list.length) {
      list = seedTeams();
      write(TEAM_KEY, list);
    }
    return list;
  };

  LW.saveTeams = function (list) { return write(TEAM_KEY, list); };

  LW.nextId = function (list) {
    var max = 0;
    (list || []).forEach(function (r) {
      var m = /LW-(\d{4})/.exec(r.id || "");
      if (m) max = Math.max(max, +m[1]);
    });
    return "LW-" + pad(max + 1, 4);
  };

  LW.nextTeamId = function (list) {
    var max = 0;
    (list || []).forEach(function (r) {
      var m = /TD-(\d{4})/.exec(r.id || "");
      if (m) max = Math.max(max, +m[1]);
    });
    return "TD-" + pad(max + 1, 4);
  };

  LW.wageText = function (v) {
    var n = Number(v);
    if (!isFinite(n)) return "—";
    return n.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " 元/天";
  };

  LW.peopleByName = function (list, names) {
    var map = {};
    (list || []).forEach(function (p) { map[p.name] = p; });
    return (names || []).map(function (n) { return map[n]; }).filter(Boolean);
  };
})();
