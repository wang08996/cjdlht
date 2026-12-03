/* =============================================================
   郴江电力 · 项目考勤表数据层
   状态口径：待提交审核 → 已提交待审核 → 审核中 → 审核通过 / 提交被驳回 → 已完成
   提交审核前可增、删、改；提交后只能查看或撤回。
   ============================================================= */
(function () {
  "use strict";

  var KEY = "cj_attendance_v3";
  var WD = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

  var STATUS = {
    pending: "待提交审核",
    submitted: "已提交待审核",
    reviewing: "审核中",
    approved: "审核通过",
    rejected: "提交被驳回",
    completed: "已完成"
  };

  var STATUS_CLS = {
    pending: "tag-gray",
    submitted: "tag-blue",
    reviewing: "tag-orange",
    approved: "tag-green",
    rejected: "tag-red",
    completed: "tag-plain"
  };

  var DEPTS = [
    "郴州公司/新能源管理中心",
    "郴州公司/电网建设运维中心",
    "郴州公司/电网建设",
    "常德公司/新能源管理中心",
    "常德公司/电网建设运维中心"
  ];

  /* 劳务人员与「日完工 · 日点工」使用同一套人员姓名，保证考勤可自动回带 */
  var PEOPLE = (function () {
    var src = (window.CJS && window.CJS.WORKERS) || [];
    var seen = {}, out = [];
    src.forEach(function (w) {
      if (!w || seen[w.name]) return;
      seen[w.name] = 1;
      var i = out.length;
      var role = w.role || "技工";
      out.push({
        id: "P" + String(i + 1).padStart(3, "0"),
        name: w.name,
        phone: "137" + String(69000000 + i * 37).slice(-8),
        idcard: "4309*************" + String(1600 + i),
        company: "郴州公司",
        dept: i < 16 ? "电网建设运维中心" : "新能源管理中心",
        trade: role === "副工" ? "普工" : "电工",
        kind: role,
        employ: w.type || "自有",
        baseDays: 0,
        baseOt: 0
      });
    });
    if (!out.length) {
      out = [
        { id: "P001", name: "黄志远", phone: "13706990001", idcard: "4309*************1601", company: "郴州公司", dept: "电网建设运维中心", trade: "电工", kind: "现场负责人", employ: "自有", baseDays: 0, baseOt: 0 },
        { id: "P002", name: "刘建国", phone: "13706990002", idcard: "4309*************1602", company: "郴州公司", dept: "电网建设运维中心", trade: "电工", kind: "队长", employ: "自有", baseDays: 0, baseOt: 0 },
        { id: "P003", name: "陈立军", phone: "13706990003", idcard: "4309*************1603", company: "郴州公司", dept: "电网建设运维中心", trade: "电工", kind: "队长", employ: "自有", baseDays: 0, baseOt: 0 }
      ];
    }
    return out;
  })();

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function monthDates(month) {
    var p = /^(\d{4})-(\d{1,2})$/.exec(month || "");
    var y = p ? +p[1] : new Date().getFullYear();
    var m = p ? +p[2] : new Date().getMonth() + 1;
    var n = new Date(y, m, 0).getDate();
    var out = [];
    for (var d = 1; d <= n; d++) {
      var dt = new Date(y, m - 1, d);
      out.push({ day: d, week: WD[dt.getDay()], weekend: dt.getDay() === 0 || dt.getDay() === 6, sunday: dt.getDay() === 0 });
    }
    return out;
  }

  function blankCells(month) {
    return monthDates(month).map(function (d) { return { d: d.day, a: "", o: "" }; });
  }

  function sampleCells(month) {
    var cells = blankCells(month);
    var sat = 0;
    monthDates(month).forEach(function (d) {
      var c = cells[d.day - 1];
      if (d.week !== "周日" && d.week !== "周六") c.a = 1;
      if (d.week === "周六" && sat < 2) { c.a = 1; sat++; }
      if ([5, 6, 17, 26].indexOf(d.day) > -1) c.o = 1.5;
    });
    return cells;
  }

  function dailyAttendance(name, month) {
    var map = {}, records = 0;
    var done = (window.CJS && window.CJS.DAY_DONE) || {};
    Object.keys(done).forEach(function (date) {
      if (!month || date.slice(0, 7) !== month) return;
      var day = +date.slice(8, 10);
      (done[date].point || []).forEach(function (p) {
        if (p.name !== name) return;
        if (!map[day]) map[day] = { a: 0, o: 0, n: 0 };
        map[day].a += Number(p.days) || 0;
        map[day].o += Number(p.ot) || 0;
        map[day].n++;
        records++;
      });
    });

    var cells = monthDates(month).map(function (d) {
      var x = map[d.day];
      return {
        d: d.day,
        a: x ? Math.round(Math.min(1, x.a) * 10) / 10 : "",
        o: x && x.o ? Math.round(x.o * 10) / 10 : ""
      };
    });

    var filled = cells.filter(function (c) { return c.a !== "" || c.o !== ""; });
    var days = 0, ot = 0;
    filled.forEach(function (c) { days += Number(c.a) || 0; ot += Number(c.o) || 0; });

    return {
      cells: cells,
      dates: filled.map(function (c) { return c.d; }),
      days: Math.round(days * 10) / 10,
      ot: Math.round(ot * 10) / 10,
      records: records
    };
  }

  function seedCells(name, month) {
    var daily = dailyAttendance(name, month);
    return daily.records ? daily.cells : sampleCells(month);
  }

  function personById(id) {
    for (var i = 0; i < PEOPLE.length; i++) if (PEOPLE[i].id === id) return PEOPLE[i];
    return null;
  }

  function peopleOf(rec) {
    return (rec.people || []).map(personById).filter(Boolean);
  }

  function stats(rec, pid) {
    var cells = (rec.cells || {})[pid] || [];
    var a = 0, o = 0;
    cells.forEach(function (c) { a += Number(c.a) || 0; o += Number(c.o) || 0; });
    return { days: a, ot: o };
  }

  /* 演示用项目分摊：仅给 4 张已审核/已完成的历史考勤补项目，便于「项目工时查询」开箱可见。
     真实数据只要考勤表已维护 projectRows，就以 projectRows 为准。 */
  var DEMO_PROJECT_IDS = ["RK160600001", "RK160600002", "RK160600005", "RK160600006"];
  var DEMO_PID_PROJECT = {
    P001: "园垄线10kV改造工程",
    P002: "园垄线10kV改造工程",
    P003: "园垄线10kV改造工程",
    P005: "珠东线配电自动化改造",
    P008: "园垄线10kV改造工程",
    P009: "高速杆迁瓦窑坪支线工程",
    P012: "嘉禾县农网巩固提升工程"
  };

  function round1(n) { return Math.round((Number(n) || 0) * 10) / 10; }

  function demoProjectRows(rec) {
    var out = {};
    (rec.people || []).forEach(function (pid) {
      var proj = DEMO_PID_PROJECT[pid];
      if (!proj) return;
      var s = stats(rec, pid);
      if (!s.days && !s.ot) return;
      out[pid] = [{ proj: proj, days: round1(s.days), ot: round1(s.ot) }];
    });
    return out;
  }

  function totalStats(rec) {
    var a = 0, o = 0;
    peopleOf(rec).forEach(function (p) {
      var s = stats(rec, p.id); a += s.days; o += s.ot;
    });
    return { days: a, ot: o };
  }

  function record(o) {
    var r = {
      id: o.id,
      name: o.name,
      type: o.type || "自有",
      month: o.month,
      dept: o.dept,
      team: o.team || "",
      status: o.status || "pending",
      node: o.node || "项目负责人",
      creator: o.creator || "王春海",
      createdAt: o.createdAt || "",
      submittedAt: o.submittedAt || "",
      remark: o.remark || "",
      file: o.file || "",
      fileSize: o.fileSize || "",
      fileData: o.fileData || "",
      people: (o.people || []).slice(),
      cells: o.cells || {},
      dailyPull: o.dailyPull || {},
      projectRows: o.projectRows || {}
    };
    r.people.forEach(function (pid) {
      if (!r.cells[pid]) {
        var p = personById(pid);
        r.cells[pid] = p ? seedCells(p.name, r.month) : sampleCells(r.month);
      }
    });
    return r;
  }

  function seed() {
    var m11 = "2026-11", m10 = "2026-10", m09 = "2026-09", m08 = "2026-08", m07 = "2026-07";
    function r(id, name, month, dept, type, status, ids, creator, createdAt, node, submittedAt) {
      var cells = {};
      ids.forEach(function (pid) {
        var p = personById(pid);
        cells[pid] = p ? seedCells(p.name, month) : sampleCells(month);
      });
      return record({
        id: id, name: name, month: month, dept: dept, type: type, status: status,
        node: node || "项目负责人", creator: creator, createdAt: createdAt,
        submittedAt: submittedAt || "", file: "考勤表.xls", fileSize: "18.6 KB",
        people: ids, cells: cells
      });
    }
    var list = [
      r("RK160600010", "2026-11 郴州公司_新能源管理中心_自有考勤表", m11, "郴州公司/新能源管理中心", "自有", "pending",
        ["P001", "P002", "P003", "P005"], "邝嘉敏", "2026-11-24 09:00"),
      r("RK160600009", "2026-11 郴州公司_电网建设_自有考勤表", m11, "郴州公司/电网建设", "自有", "submitted",
        ["P006", "P007", "P008", "P009", "P001", "P002"], "李工", "2026-11-20 14:20", "项目负责人", "2026-11-21 08:40"),
      r("RK160600008", "2026-10 郴州公司_新能源管理中心_外包考勤表", m10, "郴州公司/新能源管理中心", "外包", "rejected",
        ["P006", "P008", "P009", "P010", "P012"], "邝嘉敏", "2026-10-27 10:10"),
      r("RK160600007", "2026-11 郴州公司_电网建设运维中心_自有考勤表", m11, "郴州公司/电网建设运维中心", "自有", "reviewing",
        ["P001", "P002", "P003", "P004", "P005", "P007", "P008", "P009"], "周主管", "2026-11-18 16:30", "分公司经理", "2026-11-19 09:10"),
      r("RK160600006", "2026-10 郴州公司_新能源管理中心_自有考勤表", m10, "郴州公司/新能源管理中心", "自有", "approved",
        ["P001", "P002", "P003", "P005"], "邝嘉敏", "2026-10-25 08:50", "财务审核", "2026-10-25 11:00"),
      r("RK160600005", "2026-09 郴州公司_电网建设_外包考勤表", m09, "郴州公司/电网建设", "外包", "completed",
        ["P006", "P008", "P009", "P012"], "李工", "2026-09-28 15:10", "—", "2026-09-29 09:20"),
      r("RK160600004", "2026-11 常德公司_新能源管理中心_自有考勤表", m11, "常德公司/新能源管理中心", "自有", "pending",
        ["P010", "P011", "P012", "P001", "P002", "P003", "P005", "P007", "P009"], "常德-王工", "2026-11-22 11:30"),
      r("RK160600003", "2026-10 常德公司_电网建设运维中心_外包考勤表", m10, "常德公司/电网建设运维中心", "外包", "submitted",
        ["P006", "P008", "P010", "P012", "P011", "P009", "P007"], "常德-王工", "2026-10-30 13:00", "项目负责人", "2026-10-30 17:30"),
      r("RK160600002", "2026-09 郴州公司_新能源管理中心_自有考勤表", m09, "郴州公司/新能源管理中心", "自有", "approved",
        ["P001", "P002", "P003", "P005"], "邝嘉敏", "2026-09-26 09:30", "财务审核", "2026-09-26 14:10"),
      r("RK160600001", "2026-08 郴州公司_电网建设_外包考勤表", m08, "郴州公司/电网建设", "外包", "completed",
        ["P006", "P008", "P009", "P012"], "李工", "2026-08-29 10:20", "—", "2026-08-29 16:40"),
      r("RK160500012", "2026-08 常德公司_新能源管理中心_自有考勤表", m08, "常德公司/新能源管理中心", "自有", "pending",
        ["P010", "P011", "P012", "P001", "P002"], "常德-王工", "2026-08-24 09:00"),
      r("RK160500011", "2026-07 郴州公司_电网建设_自有考勤表", m07, "郴州公司/电网建设", "自有", "rejected",
        ["P007", "P008", "P009", "P006", "P001"], "李工", "2026-07-28 15:20"),
      r("RK160500010", "2026-07 郴州公司_新能源管理中心_外包考勤表", m07, "郴州公司/新能源管理中心", "外包", "submitted",
        ["P006", "P008", "P010", "P012", "P009", "P011"], "邝嘉敏", "2026-07-25 09:40", "项目负责人", "2026-07-26 08:30")
    ];
    list.forEach(function (rec) {
      if (DEMO_PROJECT_IDS.indexOf(rec.id) > -1) rec.projectRows = demoProjectRows(rec);
    });
    return list;
  }

  function normalize(rec) {
    if (rec.type === "自营队") rec.type = "自有";
    if (rec.name) rec.name = String(rec.name).replace(/自营队/g, "自有");
    if (rec.team == null) rec.team = "";
    if (!rec.cells) rec.cells = {};
    if (!rec.people) rec.people = [];
    rec.people.forEach(function (pid) {
      if (!rec.cells[pid] || !rec.cells[pid].length) {
        var p = personById(pid);
        rec.cells[pid] = p ? seedCells(p.name, rec.month) : sampleCells(rec.month);
      }
    });
    if (DEMO_PROJECT_IDS.indexOf(rec.id) > -1) {
      rec.projectRows = rec.projectRows || {};
      rec.people.forEach(function (pid) {
        var proj = DEMO_PID_PROJECT[pid];
        if (!proj) return;
        var old = rec.projectRows[pid];
        if (Array.isArray(old) && old.length) {
          var hasProject = old.some(function (r) {
            var p = String((r && r.proj) || "").trim();
            return p && p !== "未分配项目";
          });
          if (hasProject) return;
        }
        var s = stats(rec, pid);
        if (!s.days && !s.ot) return;
        rec.projectRows[pid] = [{ proj: proj, days: round1(s.days), ot: round1(s.ot) }];
      });
    }
    return rec;
  }

  function load() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { raw = null; }
    if (!raw || !raw.length) {
      raw = seed();
      save(raw);
      return clone(raw);
    }
    return raw.map(normalize);
  }

  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  }

  function reset() {
    var list = seed();
    save(list);
    return clone(list);
  }

  function nextId(list) {
    var max = 160600010;
    list.forEach(function (r) {
      var n = parseInt(String(r.id || "").replace(/^RK/, ""), 10);
      if (!isNaN(n) && n > max) max = n;
    });
    return "RK" + (max + 1);
  }

  function todayStamp() {
    var d = new Date();
    function p(n) { return n < 10 ? "0" + n : "" + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  function autoName(month, dept, type) {
    return (month || "") + "_" + String(dept || "").replace(/\//g, "_") + "_" + (type || "") + "_考勤表";
  }

  function peopleSummary(rec) {
    var ps = peopleOf(rec);
    if (!ps.length) return "—";
    var names = ps.slice(0, 4).map(function (p) { return p.name; }).join("、");
    return ps.length + "人 " + names + (ps.length > 4 ? "..." : "");
  }

  window.KQ = {
    KEY: KEY,
    STATUS: STATUS,
    STATUS_CLS: STATUS_CLS,
    DEPTS: DEPTS,
    PEOPLE: PEOPLE,
    esc: esc,
    clone: clone,
    monthDates: monthDates,
    blankCells: blankCells,
    sampleCells: sampleCells,
    dailyAttendance: dailyAttendance,
    personById: personById,
    peopleOf: peopleOf,
    stats: stats,
    totalStats: totalStats,
    load: load,
    save: save,
    reset: reset,
    nextId: nextId,
    todayStamp: todayStamp,
    autoName: autoName,
    peopleSummary: peopleSummary,
    statusText: function (s) { return STATUS[s] || s; },
    statusCls: function (s) { return STATUS_CLS[s] || "tag-plain"; }
  };
})();
