/* =============================================================
   郴江电力 · 现场管理 · 自营队工资数据层
   依赖：现场数据.js（CJS）、劳务库数据.js（LW）、考勤数据.js（KQ）
   localStorage：
     cj_pay_apps_v1        工资申请单
     cj_pay_ledger_v1      考勤审核后生成的工资底账
     cj_pay_deds_v1        考核罚款台账
     cj_pay_pen_photos_v1  考核罚款现场照片（按批次共享）
   口径：
     月度预支只发正常出勤工资，不结加班费、不扣考核罚款；
     年底/离职清算 = 未结出勤工资 + 加班费 + 其他补助 - 待扣款 - 其他扣款 - 未扣预支；
     审核通过即视为发放，不再有财务环节。
   ============================================================= */
(function () {
  "use strict";
  var PAY = window.PAY = window.PAY || {};

  var APP_KEY = "cj_pay_apps_v1";
  var LEDGER_KEY = "cj_pay_ledger_v1";
  var DED_KEY = "cj_pay_deds_v1";
  var DED_PHOTO_KEY = "cj_pay_pen_photos_v1";
  var MIGRATE_KEY = "cj_pay_penalty_migrated_v1";
  var CLEAN_KEY = "cj_pay_penalty_clean_v2";
  var SEEDING = false;

  var TYPE_TEXT = { advance: "月度预支", yearEnd: "年底清算", resign: "离职清算" };
  var STATUS_TEXT = { draft: "草稿", submitted: "提交审核", approved: "已审核", rejected: "审核被拒" };
  var STATUS_CLS = { draft: "tag-gray", submitted: "tag-blue", approved: "tag-green", rejected: "tag-red" };
  var DED_TYPES = ["安全违章", "质量考核", "进度考核", "文明施工", "其他罚款"];
  var DED_STATUS = { pending: "待扣款", used: "已扣款" };
  var DED_STATUS_CLS = { pending: "tag-orange", used: "tag-green" };

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function pad(n, l) { return String(n).padStart(l || 2, "0"); }
  function round2(n) { n = Number(n); return isFinite(n) ? Math.round(n * 100) / 100 : 0; }
  function num(n) { n = Number(n); return isFinite(n) ? n : 0; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function todayStamp() {
    var d = new Date();
    return todayStr() + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }
  function moneyText(n) {
    return round2(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function monthText(m) {
    var p = /^(\d{4})-(\d{1,2})$/.exec(String(m || ""));
    return p ? p[1] + "年" + (+p[2]) + "月" : (m || "—");
  }
  function monthEnd(m) {
    var p = /^(\d{4})-(\d{1,2})$/.exec(String(m || ""));
    if (!p) return m || "";
    return p[1] + "-" + pad(p[2]) + "-" + pad(new Date(+p[1], +p[2], 0).getDate());
  }
  function deptCompany(dept) { return String(dept || "").split("/")[0] || ""; }
  function typeText(t) { return TYPE_TEXT[t] || t || "—"; }
  function statusText(s) { return STATUS_TEXT[s] || s || "—"; }
  function statusCls(s) { return STATUS_CLS[s] || "tag-plain"; }

  function loadRaw(key) {
    try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { return null; }
  }
  function saveRaw(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; }
  }

  function lwList() {
    try { return (window.LW && LW.load()) || []; } catch (e) { return []; }
  }
  function lwByName() {
    var map = {}, list = lwList();
    list.forEach(function (p) { map[p.name] = p; });
    return map;
  }

  /* ---------------- 工资底账：由审核通过的考勤生成 ---------------- */
  function ledgerFromAttendance(rec) {
    if (!rec || rec.status !== "approved" || !window.KQ) return [];
    if (rec.type && rec.type !== "自有" && rec.type !== "自营队") return [];
    var map = lwByName();
    return KQ.peopleOf(rec).map(function (p) {
      var lw = map[p.name] || {};
      var st = KQ.stats(rec, p.id);
      var wage = num(lw.wage) || 260;
      var days = round2(st.days);
      var ot = round2(st.ot);
      return {
        id: rec.id + "|" + p.id,
        attendanceId: rec.id,
        month: rec.month,
        dept: rec.dept,
        name: p.name,
        laborId: lw.id || "",
        idCard: lw.idCard || "",
        trade: lw.trade || p.trade || "",
        employType: lw.type || p.employ || "",
        team: lw.team || "",
        company: lw.laborCompany || "",
        bankName: lw.bankName || "",
        bankBranch: lw.bankBranch || "",
        wage: wage,
        days: days,
        normalWage: round2(days * wage),
        ot: ot,
        overtimeHourly: round2(wage / 8),
        overtimePay: round2(ot * wage / 8),
        approvedAt: rec.approvedAt || rec.submittedAt || todayStamp(),
        settled: false,
        settledBy: ""
      };
    });
  }

  function loadLedger() {
    var raw = loadRaw(LEDGER_KEY);
    return Array.isArray(raw) ? raw : [];
  }
  function saveLedger(list) { saveRaw(LEDGER_KEY, list || []); }

  function ensureLedger() {
    var list = loadLedger();
    var seen = {};
    list.forEach(function (e) { seen[e.id] = 1; });
    (window.KQ ? KQ.load() : []).forEach(function (rec) {
      if (rec.status !== "approved") return;
      ledgerFromAttendance(rec).forEach(function (e) {
        if (!seen[e.id]) { list.push(e); seen[e.id] = 1; }
      });
    });
    saveLedger(list);
    return list;
  }

  function syncAttendance(rec) {
    if (!rec || rec.status !== "approved") return [];
    var list = loadLedger();
    var seen = {};
    list.forEach(function (e) { seen[e.id] = 1; });
    var changed = [];
    ledgerFromAttendance(rec).forEach(function (e) {
      var idx = -1;
      list.forEach(function (x, i) { if (x.id === e.id) idx = i; });
      if (idx > -1) {
        if (list[idx].settled) return;
        list[idx] = e;
        changed.push(e);
      } else {
        list.push(e); seen[e.id] = 1; changed.push(e);
      }
    });
    saveLedger(list);
    return changed;
  }

  function ledgerOfPerson(name, dept, month) {
    return ensureLedger().filter(function (e) {
      return e.name === name && (!dept || e.dept === dept) && (!month || e.month === month) && !e.settled;
    });
  }

  /* ---------------- 考核罚款台账 ---------------- */
  function isPenaltyType(t) {
    return DED_TYPES.indexOf(t) > -1;
  }

  function nextDedId(list) {
    var max = 0;
    (list || []).forEach(function (d) {
      var n = parseInt(String(d.id || "").replace(/^KK-/, ""), 10);
      if (!isNaN(n) && n > max) max = n;
    });
    return "KK-" + pad(max + 1, 4);
  }

  function nextPhotoBatch(list) {
    var max = 0;
    (list || []).forEach(function (d) {
      var m = /^PB-(\d+)$/.exec(String(d.photoBatch || ""));
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    return "PB-" + pad(max + 1, 4);
  }

  function loadDedPhotos() {
    var raw = loadRaw(DED_PHOTO_KEY);
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  }
  function saveDedPhotos(map) { return saveRaw(DED_PHOTO_KEY, map || {}); }
  function putDedPhotos(batchId, photos) {
    if (!batchId) return false;
    var map = loadDedPhotos();
    if (photos && photos.length) map[batchId] = photos.slice();
    else delete map[batchId];
    return saveDedPhotos(map);
  }
  function removeDedPhotos(batchId) {
    if (!batchId) return true;
    var map = loadDedPhotos();
    delete map[batchId];
    return saveDedPhotos(map);
  }
  function photosOfDed(d) {
    if (!d) return [];
    var map = loadDedPhotos();
    if (d.photoBatch && Array.isArray(map[d.photoBatch])) return map[d.photoBatch];
    return Array.isArray(d.photos) ? d.photos : [];
  }

  function seedDeductions() {
    var map = lwByName();
    function d(name, type, amount, date, month, remark, status) {
      var lw = map[name] || {};
      return {
        id: "", laborId: lw.id || "", name: name, idCard: lw.idCard || "",
        employType: lw.type || "", dept: lw.dept || "",
        type: type, amount: round2(amount), date: date, month: month, remark: remark,
        photoBatch: "", creator: "邝嘉敏", createdAt: date + " 10:20",
        status: status || "pending", usedBy: "", usedAt: ""
      };
    }
    var list = [
      d("刘建国", "安全违章", 120, "2026-10-12", "2026-10", "现场未按规定佩戴安全帽", "pending"),
      d("陈立军", "质量考核", 200, "2026-10-18", "2026-10", "电缆接头压接不规范，返工处理", "pending"),
      d("唐良辉", "进度考核", 500, "2026-09-20", "2026-09", "班组进度滞后，按考核办法处罚", "pending"),
      d("黄志远", "文明施工", 120, "2026-08-15", "2026-08", "材料堆放不整齐，已在9月清算扣款", "used")
    ];
    list.forEach(function (x, i) { x.id = "KK-" + pad(i + 1, 4); });
    return list;
  }

  /* 旧“工服/借款/其他”扣款迁移：罚款类转考核类型，非罚款类从台账移除，
     并在未审核的年底/离职清算单里转为可手填的【其他扣款】，保证金额不被吞掉。 */
  function migrateLegacyPenalties() {
    if (loadRaw(MIGRATE_KEY)) {
      cleanupLegacyDeductions();
      return;
    }
    var deds = loadRaw(DED_KEY);
    var apps = loadRaw(APP_KEY);
    var dropped = {};

    if (Array.isArray(deds)) {
      var kept = [];
      deds.forEach(function (d) {
        var type = String(d.type || "");
        if (isPenaltyType(type)) { kept.push(d); return; }
        if (type === "罚款") {
          d.type = String(d.remark || "").indexOf("安全") > -1 ? "安全违章" : "质量考核";
          kept.push(d);
          return;
        }
        if (d.status === "used") {
          d.type = "其他罚款";
          d.remark = (d.remark ? d.remark + "；" : "") + "历史" + type + "（已扣款）";
          kept.push(d);
          return;
        }
        if (!dropped[d.name]) dropped[d.name] = { amount: 0, notes: [] };
        dropped[d.name].amount += num(d.amount);
        dropped[d.name].notes.push(type + (d.remark ? "：" + d.remark : ""));
      });
      saveRaw(DED_KEY, kept);
    }

    if (Array.isArray(apps)) {
      var appChanged = false;
      apps.forEach(function (a) {
        if (a.type === "advance" || a.status === "approved") return;
        var changed = false;
        (a.items || []).forEach(function (it) {
          var drop = dropped[it.name];
          if (!drop) return;
          it.otherDeduction = round2(num(it.otherDeduction) + drop.amount);
          it.otherRemark = [it.otherRemark, drop.notes.join("；")].filter(Boolean).join("；");
          recalcSettlementItem(it);
          changed = true;
        });
        if (changed) { a.total = appTotal(a); appChanged = true; }
      });
      if (appChanged) saveRaw(APP_KEY, apps);
    }
    saveRaw(MIGRATE_KEY, true);
    cleanupLegacyDeductions();
  }

  /* 旧工服/借款历史记录不属于考核罚款，清掉；
     待扣的这类费用已在上面的迁移中转为清算单【其他扣款】。 */
  function cleanupLegacyDeductions() {
    if (loadRaw(CLEAN_KEY)) return;
    var deds = loadRaw(DED_KEY);
    if (Array.isArray(deds)) {
      var kept = deds.filter(function (d) {
        var type = String(d.type || "");
        var remark = String(d.remark || "");
        if (DED_TYPES.indexOf(type) === -1) return false;
        if (remark.indexOf("历史工服") > -1 || remark.indexOf("历史借款") > -1 || remark.indexOf("历史其他") > -1) return false;
        return true;
      });
      if (kept.length !== deds.length) saveRaw(DED_KEY, kept);
    }
    saveRaw(CLEAN_KEY, true);
  }

  function loadDeductions() {
    migrateLegacyPenalties();
    var raw = loadRaw(DED_KEY);
    if (raw === null) {
      var seed = seedDeductions();
      saveRaw(DED_KEY, seed);
      return clone(seed);
    }
    return Array.isArray(raw) ? raw : [];
  }
  function saveDeductions(list) { return saveRaw(DED_KEY, list || []); }
  function deductionTypeText(t) { return t || "其他罚款"; }

  function pendingDeductions(name, cutoff) {
    return loadDeductions().filter(function (d) {
      return d.name === name && d.status === "pending" && isPenaltyType(d.type) && (!cutoff || d.date <= cutoff);
    });
  }

  /* ---------------- 工资申请单 ---------------- */
  function appTotal(app) {
    var total = 0;
    (app.items || []).forEach(function (i) {
      total += num(app.type === "advance" ? i.amount : i.payable);
    });
    return round2(total);
  }

  /* 按当前考核罚款台账重算未提交清算单的“待扣款”，
     防止旧工服/借款迁移成其他扣款后仍残留原扣款金额。 */
  function reconcileSettlementDeductions(apps) {
    var deds = loadRaw(DED_KEY);
    if (!Array.isArray(deds) || !Array.isArray(apps)) return false;
    var changed = false;
    apps.forEach(function (app) {
      if (app.type === "advance" || app.status === "approved" || app.status === "submitted") return;
      var cutoff = app.leaveDate || app.periodEnd || monthEnd(app.month);
      var appChanged = false;
      (app.items || []).forEach(function (item) {
        var deduction = 0, ids = [];
        deds.forEach(function (d) {
          if (d.name !== item.name || d.status !== "pending" || !isPenaltyType(d.type)) return;
          if (cutoff && d.date > cutoff) return;
          deduction += num(d.amount);
          ids.push(d.id);
        });
        deduction = round2(deduction);
        if (round2(item.deduction) !== deduction || (item.deductionIds || []).join("|") !== ids.join("|")) {
          item.deduction = deduction;
          item.deductionIds = ids;
          appChanged = true;
        }
        recalcSettlementItem(item);
      });
      if (appChanged) {
        app.total = appTotal(app);
        changed = true;
      }
    });
    if (changed) saveRaw(APP_KEY, apps);
    return changed;
  }

  function appPeople(app) { return (app.items || []).length; }

  function periodText(app) {
    if (!app) return "—";
    if (app.type === "advance") return monthText(app.month);
    if (app.type === "resign") return (app.periodStart || "—") + " 至 " + (app.leaveDate || app.periodEnd || "—");
    return (app.periodStart || "—") + " 至 " + (app.periodEnd || "—");
  }

  function autoName(type, dept, month, leaveDate) {
    var company = deptCompany(dept) || "公司";
    if (type === "advance") return company + "-" + monthText(month) + "-自营队工资月度预支";
    if (type === "yearEnd") {
      var y = String(month || todayStr()).slice(0, 4);
      return company + "-" + y + "年度-自营队工资年底清算";
    }
    var ym = String(leaveDate || todayStr()).slice(0, 7);
    return company + "-" + monthText(ym) + "-自营队离职工资清算";
  }

  function nextAppId(list) {
    var ym = todayStr().slice(0, 7).replace("-", "");
    var prefix = "ZG-" + ym + "-";
    var max = 0;
    (list || []).forEach(function (a) {
      var m = new RegExp("^" + prefix + "(\\d+)$").exec(a.id || "");
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    return prefix + pad(max + 1, 3);
  }

  function advancesFor(name, dept, month) {
    if (SEEDING) return 0;
    var list = loadApps();
    var total = 0;
    list.forEach(function (a) {
      if (a.type !== "advance" || a.status !== "approved") return;
      if (a.dept !== dept || a.month !== month) return;
      (a.items || []).forEach(function (i) {
        if (i.name === name) total += num(i.amount);
      });
    });
    return round2(total);
  }

  function outstandingAdvances(name, dept, cutoff) {
    if (SEEDING) return { total: 0, ids: [], byMonth: {} };
    var list = loadApps();
    var total = 0, ids = [], byMonth = {};
    list.forEach(function (a) {
      if (a.type !== "advance" || a.status !== "approved") return;
      if (a.dept !== dept || (a.month && a.month > cutoff)) return;
      (a.items || []).forEach(function (i) {
        if (i.name === name && !i.offset) {
          var amt = num(i.amount);
          total += amt;
          ids.push(a.id + "|" + i.name);
          if (a.month) byMonth[a.month] = round2((byMonth[a.month] || 0) + amt);
        }
      });
    });
    return { total: round2(total), ids: ids, byMonth: byMonth };
  }

  function advanceByMonth(name, dept, cutoff) {
    return outstandingAdvances(name, dept, cutoff).byMonth || {};
  }


  function advanceRows(month, dept) {
    var groups = {};
    ensureLedger().forEach(function (e) {
      if (e.month !== month || e.dept !== dept || e.settled) return;
      if (!groups[e.name]) {
        groups[e.name] = {
          name: e.name, laborId: e.laborId, idCard: e.idCard, trade: e.trade,
          employType: e.employType, team: e.team, company: e.company, wage: e.wage,
          days: 0, normalWage: 0, paidAdvance: 0, available: 0, month: month, dept: dept
        };
      }
      groups[e.name].days += num(e.days);
      groups[e.name].normalWage += num(e.normalWage);
    });
    var rows = Object.keys(groups).map(function (k) {
      var g = groups[k];
      g.days = round2(g.days);
      g.normalWage = round2(g.normalWage);
      g.paidAdvance = advancesFor(g.name, dept, month);
      g.available = round2(Math.max(0, g.normalWage - g.paidAdvance));
      return g;
    });
    return rows.filter(function (r) { return r.normalWage > 0; });
  }

  function settlementRows(dept, cutoff) {
    var groups = {};
    ensureLedger().forEach(function (e) {
      if (e.dept !== dept || e.settled || !e.month || e.month > cutoff) return;
      if (!groups[e.name]) {
        groups[e.name] = {
          name: e.name, laborId: e.laborId, idCard: e.idCard, trade: e.trade,
          employType: e.employType, team: e.team, company: e.company,
          periodStart: e.month + "-01", periodEnd: cutoff,
          days: 0, normalWage: 0, ot: 0, overtimePay: 0, overtimeHourly: num(e.overtimeHourly),
          deduction: 0, deductionIds: [], otherSubsidy: 0, otherDeduction: 0, otherRemark: "",
          paidAdvance: 0, advanceIds: [],
          payable: 0, carry: 0,
          months: {}
        };
      }
      var g = groups[e.name];
      if (e.month + "-01" < g.periodStart) g.periodStart = e.month + "-01";
      g.days += num(e.days);
      g.normalWage += num(e.normalWage);
      g.ot += num(e.ot);
      g.overtimePay += num(e.overtimePay);
      if (!g.months[e.month]) g.months[e.month] = { month: e.month, days: 0, normalWage: 0, ot: 0, overtimePay: 0, wage: num(e.wage) };
      var gm = g.months[e.month];
      gm.days += num(e.days);
      gm.normalWage += num(e.normalWage);
      gm.ot += num(e.ot);
      gm.overtimePay += num(e.overtimePay);
    });

    var deds = loadDeductions();
    var rows = Object.keys(groups).map(function (k) {
      var g = groups[k];
      g.days = round2(g.days);
      g.normalWage = round2(g.normalWage);
      g.ot = round2(g.ot);
      g.overtimePay = round2(g.overtimePay);
      g.overtimeHourly = g.ot ? round2(g.overtimePay / g.ot) : g.overtimeHourly;
      g.monthRows = Object.keys(g.months).sort().map(function (m) {
        var x = g.months[m];
        return {
          month: m, days: round2(x.days), wage: round2(x.wage),
          normalWage: round2(x.normalWage), ot: round2(x.ot),
          overtimePay: round2(x.overtimePay)
        };
      });
      delete g.months;

      deds.forEach(function (d) {
        if (d.name === g.name && d.status === "pending" && isPenaltyType(d.type) && d.date <= cutoff) {
          g.deduction += num(d.amount);
          g.deductionIds.push(d.id);
        }
      });
      g.deduction = round2(g.deduction);

      var adv = outstandingAdvances(g.name, dept, cutoff);
      g.paidAdvance = adv.total;
      g.advanceIds = adv.ids;
      g.monthRows.forEach(function (mr) {
        mr.advance = round2((adv.byMonth || {})[mr.month] || 0);
      });

      var gross = round2(g.normalWage + g.overtimePay + g.otherSubsidy - g.deduction - g.otherDeduction - g.paidAdvance);
      g.payable = round2(Math.max(0, gross));
      g.carry = round2(Math.max(0, -gross));
      return g;
    });
    return rows.filter(function (r) { return r.normalWage > 0 || r.overtimePay > 0; });
  }

  function buildItemFromRow(row, amount) {
    return {
      name: row.name, laborId: row.laborId, idCard: row.idCard, trade: row.trade,
      employType: row.employType, team: row.team, company: row.company,
      wage: row.wage || 0, days: row.days, normalWage: row.normalWage,
      paidAdvance: row.paidAdvance, available: row.available,
      amount: round2(amount || 0), remark: "",
      month: row.month, dept: row.dept
    };
  }

  function recalcSettlementItem(it) {
    if (!it) return it;
    var gross = round2(
      num(it.normalWage) + num(it.overtimePay) + num(it.otherSubsidy) -
      num(it.deduction) - num(it.otherDeduction) - num(it.paidAdvance)
    );
    it.otherSubsidy = round2(num(it.otherSubsidy));
    it.otherDeduction = round2(num(it.otherDeduction));
    it.payable = round2(Math.max(0, gross));
    it.carry = round2(Math.max(0, -gross));
    return it;
  }

  function buildSettlementItem(row) {
    var item = {
      name: row.name, laborId: row.laborId, idCard: row.idCard, trade: row.trade,
      employType: row.employType, team: row.team, company: row.company,
      periodStart: row.periodStart, periodEnd: row.periodEnd,
      days: row.days, normalWage: row.normalWage, ot: row.ot,
      wage: row.wage || (row.days ? round2(row.normalWage / row.days) : 0),
      overtimeHourly: row.overtimeHourly, overtimePay: row.overtimePay,
      monthRows: (row.monthRows || []).slice(),
      deduction: row.deduction, deductionIds: (row.deductionIds || []).slice(),
      otherSubsidy: num(row.otherSubsidy), otherDeduction: num(row.otherDeduction), otherRemark: row.otherRemark || "",
      paidAdvance: row.paidAdvance, advanceIds: (row.advanceIds || []).slice(),
      payable: row.payable, carry: row.carry, remark: ""
    };
    return recalcSettlementItem(item);
  }

  function appRecord(o) {
    var app = {
      id: o.id || "",
      name: o.name || "",
      type: o.type || "advance",
      laborType: o.laborType || "",
      group: o.group || "",
      dept: o.dept || "",
      applicant: o.applicant || "王春海",
      applyAt: o.applyAt || todayStamp(),
      month: o.month || "",
      periodStart: o.periodStart || "",
      periodEnd: o.periodEnd || "",
      leaveDate: o.leaveDate || "",
      leaveReason: o.leaveReason || "",
      remark: o.remark || "",
      attachments: (o.attachments || []).slice(),
      status: o.status || "draft",
      submittedAt: o.submittedAt || "",
      reviewer: o.reviewer || "",
      reviewAt: o.reviewAt || "",
      reviewNote: o.reviewNote || "",
      items: (o.items || []).slice(),
      settledAt: o.settledAt || ""
    };
    app.total = appTotal(app);
    return app;
  }

  function seedApps() {
    SEEDING = true;
    var led = ensureLedger();
    var dept = "郴州公司/新能源管理中心";
    var oct = led.filter(function (e) { return e.month === "2026-10" && e.dept === dept && !e.settled; });
    var octRows = advanceRows("2026-10", dept);
    var byName = {};
    octRows.forEach(function (r) { byName[r.name] = r; });

    var apps = [];
    function advRow(name, amount) {
      var r = byName[name];
      return r ? buildItemFromRow(r, amount) : null;
    }

    var a1items = [advRow("黄志远", 3000), advRow("刘建国", 3000)].filter(Boolean);
    if (a1items.length) {
      apps.push(appRecord({
        id: "ZG-202610-001",
        name: "郴州公司-2026年10月-自营队工资月度预支",
        type: "advance", dept: dept, month: "2026-10",
        applicant: "邝嘉敏", applyAt: "2026-11-10 09:20",
        status: "approved", submittedAt: "2026-11-11 08:50",
        reviewer: "王春海", reviewAt: "2026-11-11 15:20",
        reviewNote: "同意预支，按标准生活费发放。",
        items: a1items
      }));
    }

    var a2 = advRow("陈立军", 1000);
    if (a2) {
      apps.push(appRecord({
        id: "ZG-202610-002",
        name: "郴州公司-2026年10月-自营队工资月度预支",
        type: "advance", dept: dept, month: "2026-10",
        applicant: "邝嘉敏", applyAt: "2026-11-12 14:10",
        status: "draft",
        items: [a2]
      }));
    }

    var a3 = advRow("唐良辉", 800);
    if (a3) {
      apps.push(appRecord({
        id: "ZG-202610-003",
        name: "郴州公司-2026年10月-自营队工资月度预支",
        type: "advance", dept: dept, month: "2026-10",
        applicant: "邝嘉敏", applyAt: "2026-11-09 10:10",
        status: "rejected", submittedAt: "2026-11-09 11:00",
        reviewer: "王春海", reviewAt: "2026-11-09 16:40",
        reviewNote: "本月出勤偏少，先按实际余额重新核定。",
        items: [a3]
      }));
    }

    var yRows = settlementRows(dept, "2026-12-31").filter(function (r) {
      return ["黄志远", "刘建国", "陈立军"].indexOf(r.name) > -1;
    });
    var leaveRows = settlementRows(dept, "2026-10-20").filter(function (r) { return r.name === "唐良辉"; });

    // seedApps 阶段 loadApps 尚不可用，settlementRows 里的已预支为 0；
    // 这里用已经构造好的已审核预支单回填，避免种子清算金额漏扣预支。
    function seedAdvances(name) {
      var amount = 0, ids = [];
      apps.forEach(function (a) {
        if (a.type !== "advance" || a.status !== "approved" || a.dept !== dept) return;
        (a.items || []).forEach(function (i) {
          if (i.name !== name) return;
          amount += Number(i.amount) || 0;
          if (ids.indexOf(a.id) === -1) ids.push(a.id);
        });
      });
      return { amount: round2(amount), ids: ids };
    }
    function applySeedAdvances(rows) {
      rows.forEach(function (r) {
        var adv = seedAdvances(r.name);
        r.paidAdvance = adv.amount;
        r.advanceIds = adv.ids;
        r.payable = round2(Math.max(0, r.normalWage + r.overtimePay - r.deduction - adv.amount));
        r.carry = round2(Math.max(0, r.deduction + adv.amount - (r.normalWage + r.overtimePay)));
      });
    }
    applySeedAdvances(yRows);
    applySeedAdvances(leaveRows);

    if (yRows.length) {
      apps.push(appRecord({
        id: "ZG-202612-001",
        name: "郴州公司-2026年度-自营队工资年底清算",
        type: "yearEnd", dept: dept,
        periodStart: "2026-01-01", periodEnd: "2026-12-31",
        applicant: "邝嘉敏", applyAt: "2026-11-25 10:30",
        status: "draft",
        items: yRows.map(buildSettlementItem)
      }));
    }

    if (leaveRows.length) {
      apps.push(appRecord({
        id: "ZG-202610-004",
        name: "郴州公司-2026年10月-自营队离职工资清算",
        type: "resign", dept: dept,
        periodStart: "2026-01-01", periodEnd: "2026-10-20", leaveDate: "2026-10-20",
        leaveReason: "个人原因离职",
        applicant: "邝嘉敏", applyAt: "2026-10-21 09:00",
        status: "rejected", submittedAt: "2026-10-21 09:30",
        reviewer: "王春海", reviewAt: "2026-10-21 17:10",
        reviewNote: "离职日期需与班组确认后重提。",
        items: leaveRows.map(buildSettlementItem)
      }));
    }
    SEEDING = false;
    return apps;
  }

  function loadApps() {
    migrateLegacyPenalties();
    var raw = loadRaw(APP_KEY);
    if (raw === null) {
      var seed = seedApps();
      saveRaw(APP_KEY, seed);
      return clone(seed);
    }
    var list = Array.isArray(raw) ? raw : [];
    reconcileSettlementDeductions(list);
    return list;
  }
  function saveApps(list) { return saveRaw(APP_KEY, list || []); }

  function findApp(id) {
    var list = loadApps();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function approveApp(id, reviewer, note) {
    var apps = loadApps();
    var app = null;
    apps.forEach(function (a) { if (a.id === id) app = a; });
    if (!app) return null;
    app.status = "approved";
    app.reviewer = reviewer || "王春海";
    app.reviewAt = todayStamp();
    app.reviewNote = note || "同意";
    app.settledAt = app.type === "advance" ? "" : app.reviewAt;
    app.total = appTotal(app);

    if (app.type !== "advance") {
      var ledger = loadLedger();
      var deds = loadDeductions();
      var cutoff = app.leaveDate || app.periodEnd || monthEnd(app.month);
      (app.items || []).forEach(function (item) {
        ledger.forEach(function (e) {
          if (e.name === item.name && e.dept === app.dept && !e.settled && e.month <= cutoff) {
            e.settled = true;
            e.settledBy = app.id;
          }
        });
        (item.deductionIds || []).forEach(function (id) {
          deds.forEach(function (d) { if (d.id === id && d.status === "pending") { d.status = "used"; d.usedBy = app.id; d.usedAt = app.reviewAt; } });
        });
        apps.forEach(function (a) {
          if (a.type !== "advance" || a.status !== "approved" || a.dept !== app.dept) return;
          if (a.month && a.month > cutoff) return;
          (a.items || []).forEach(function (i) {
            if (i.name === item.name && !i.offset) { i.offset = true; i.offsetBy = app.id; i.offsetAt = app.reviewAt; }
          });
        });
      });
      saveLedger(ledger);
      saveDeductions(deds);
    }
    saveApps(apps);
    return app;
  }

  function rejectApp(id, reviewer, note) {
    var apps = loadApps();
    var app = null;
    apps.forEach(function (a) { if (a.id === id) app = a; });
    if (!app) return null;
    app.status = "rejected";
    app.reviewer = reviewer || "王春海";
    app.reviewAt = todayStamp();
    app.reviewNote = note || "驳回";
    app.settledAt = "";
    saveApps(apps);
    return app;
  }

  function deptOptions() {
    var set = {}, out = [];
    function add(d) { if (d && !set[d]) { set[d] = 1; out.push(d); } }
    (lwList()).forEach(function (p) { add(p.dept); });
    ensureLedger().forEach(function (e) { add(e.dept); });
    (window.KQ ? KQ.load() : []).forEach(function (r) { add(r.dept); });
    return out;
  }

  PAY.APP_KEY = APP_KEY;
  PAY.LEDGER_KEY = LEDGER_KEY;
  PAY.DED_KEY = DED_KEY;
  PAY.DED_PHOTO_KEY = DED_PHOTO_KEY;
  PAY.TYPE_TEXT = TYPE_TEXT;
  PAY.STATUS_TEXT = STATUS_TEXT;
  PAY.STATUS_CLS = STATUS_CLS;
  PAY.DED_TYPES = DED_TYPES;
  PAY.DED_STATUS = DED_STATUS;
  PAY.DED_STATUS_CLS = DED_STATUS_CLS;
  PAY.esc = esc;
  PAY.round2 = round2;
  PAY.moneyText = moneyText;
  PAY.todayStr = todayStr;
  PAY.todayStamp = todayStamp;
  PAY.monthText = monthText;
  PAY.monthEnd = monthEnd;
  PAY.typeText = typeText;
  PAY.statusText = statusText;
  PAY.statusCls = statusCls;
  PAY.deptCompany = deptCompany;
  PAY.loadApps = loadApps;
  PAY.saveApps = saveApps;
  PAY.findApp = findApp;
  PAY.nextAppId = nextAppId;
  PAY.autoName = autoName;
  PAY.appTotal = appTotal;
  PAY.appPeople = appPeople;
  PAY.periodText = periodText;
  PAY.ensureLedger = ensureLedger;
  PAY.loadLedger = loadLedger;
  PAY.syncAttendance = syncAttendance;
  PAY.advanceRows = advanceRows;
  PAY.settlementRows = settlementRows;
  PAY.advancesFor = advancesFor;
  PAY.outstandingAdvances = outstandingAdvances;
  PAY.advanceByMonth = advanceByMonth;
  PAY.buildItemFromRow = buildItemFromRow;
  PAY.buildSettlementItem = buildSettlementItem;
  PAY.recalcSettlementItem = recalcSettlementItem;
  PAY.appRecord = appRecord;
  PAY.approveApp = approveApp;
  PAY.rejectApp = rejectApp;
  PAY.loadDeductions = loadDeductions;
  PAY.saveDeductions = saveDeductions;
  PAY.nextDedId = nextDedId;
  PAY.nextPhotoBatch = nextPhotoBatch;
  PAY.isPenaltyType = isPenaltyType;
  PAY.loadDedPhotos = loadDedPhotos;
  PAY.saveDedPhotos = saveDedPhotos;
  PAY.putDedPhotos = putDedPhotos;
  PAY.removeDedPhotos = removeDedPhotos;
  PAY.photosOfDed = photosOfDed;
  PAY.deductionTypeText = deductionTypeText;
  PAY.pendingDeductions = pendingDeductions;
  PAY.deptOptions = deptOptions;
})();
