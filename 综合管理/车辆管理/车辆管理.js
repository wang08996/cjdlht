/* =============================================================
   郴江电力 · 综合管理 / 车辆管理
   八个页签：车辆台账、加油记录、油卡管理、充值记录、出险记录、违章记录、年检记录、车险记录
   交互：查询、重置、新增、查看、编辑、删除、导入、导出、分页、油卡状态流转
   ============================================================= */
(function () {
  'use strict';

  var SEED = window.CJ_VEHICLE_DB;
  var KEY = 'cjdl_vehicle_mgmt_v1';
  var DB = loadDB();
  var DICTS = SEED.dicts;
  var TAB = 'ledger';
  var PAGE = { ledger: 1, fuel: 1, card: 1, recharge: 1, accident: 1, violation: 1, inspection: 1, insurance: 1 };
  var SIZE = { ledger: 10, fuel: 10, card: 10, recharge: 10, accident: 10, violation: 10, inspection: 10, insurance: 10 };
  var SEL = { ledger: [], fuel: [], card: [], recharge: [], accident: [], violation: [], inspection: [], insurance: [] };
  var TAB_KEY = { ledger: 'vehicles', fuel: 'fuels', card: 'cards', recharge: 'recharges', accident: 'accidents', violation: 'violations', inspection: 'inspections', insurance: 'insurances' };
  var Q = defaultQAll();
  var ROOT = null;
  var CURRENT_USER = (window.CJ && CJ.user && CJ.user.name) || '王春海';
  var USERS = ['周炳强', '李雄斌', '王小荣', '雷小国', '成柳', '陈海平', '胡斌宇', '严钦梅', '周声鹏', '颜鹏', '朱莉思'];
  if (USERS.indexOf(CURRENT_USER) < 0) USERS.unshift(CURRENT_USER);

  /* ---------------- 基础工具 ---------------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function normalizeDB(d) {
    d.inspections = d.inspections || [];
    d.insurances = d.insurances || [];
    return d;
  }
  function migrateDB(d) {
    var hadInsp = Object.prototype.hasOwnProperty.call(d, 'inspections');
    var hadIns = Object.prototype.hasOwnProperty.call(d, 'insurances');
    normalizeDB(d);
    if (!hadInsp && SEED.inspections) {
      var vids = {};
      d.vehicles.forEach(function (v) { vids[Number(v.id)] = 1; });
      d.inspections = clone(SEED.inspections).filter(function (r) { return vids[Number(r.vehicleId)]; });
    }
    if (!hadIns && SEED.insurances) {
      var vids2 = {};
      d.vehicles.forEach(function (v) { vids2[Number(v.id)] = 1; });
      d.insurances = clone(SEED.insurances).filter(function (r) { return vids2[Number(r.vehicleId)]; });
    }
    d.vehicles.forEach(function (v) {
      if (!v.vehicleType) {
        var sv = null;
        (SEED.vehicles || []).forEach(function (x) { if (x.plateNo === v.plateNo) sv = x; });
        v.vehicleType = sv && sv.vehicleType ? sv.vehicleType : '小轿车';
      }
      if (!v.inspectionSpecial) v.inspectionSpecial = '无';
    });
    return d;
  }
  function loadDB() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && d.vehicles && d.fuels && d.cards) return migrateDB(d);
      }
    } catch (e) { }
    return normalizeDB(clone(SEED));
  }
  function saveDB() {
    try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { }
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function money(n) {
    if (n === null || n === undefined || n === '' || isNaN(n)) return '-';
    return Number(n).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function amount(n) {
    if (n === null || n === undefined || n === '' || isNaN(n)) return '-';
    return Number(n).toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function nowStr() {
    var d = new Date();
    return today() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }
  function toLocalInput(v) {
    if (!v) return '';
    return String(v).replace(' ', 'T').slice(0, 16);
  }
  function fromLocalInput(v) {
    if (!v) return '';
    return String(v).replace('T', ' ').slice(0, 16);
  }
  function byId(list, id) {
    id = Number(id);
    for (var i = 0; i < list.length; i++) if (Number(list[i].id) === id) return list[i];
    return null;
  }
  function nextId(list) {
    var m = 0;
    list.forEach(function (x) { var n = Number(x.id); if (n > m) m = n; });
    return m + 1;
  }
  function nextVehicleNo() {
    var m = 0;
    DB.vehicles.forEach(function (v) { var n = parseInt(v.vehicleNo, 10); if (!isNaN(n) && n > m) m = n; });
    return String(m + 1);
  }
  function dictLabel(type, value) {
    var arr = DICTS[type] || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].value === value) return arr[i].label;
    return value || '-';
  }
  function optsOf(type) {
    return (DICTS[type] || []).map(function (x) { return { value: x.value, label: x.label }; });
  }
  function optionsHtml(list, value, placeholder) {
    var h = '<option value="">' + esc(placeholder || '请选择') + '</option>';
    list.forEach(function (o) {
      h += '<option value="' + esc(o.value) + '"' + (String(value) === String(o.value) ? ' selected' : '') + '>' + esc(o.label) + '</option>';
    });
    return h;
  }
  function tag(text, cls) {
    if (!text) return '<span class="muted">-</span>';
    return '<span class="tag ' + cls + '">' + esc(text) + '</span>';
  }
  function vehicleTypeTag(v) {
    var t = dictLabel('vehicleType', v);
    return tag(t, v === 'PUBLIC' ? 'tag-green' : (v === 'PRIVATE_PUBLIC' ? 'tag-orange' : 'tag-blue'));
  }
  function vehicleStatusTag(v) {
    var map = { IDLE: 'tag-green', IN_USE: 'tag-orange', MAINTENANCE: 'tag-red', STOPPED: 'tag-gray' };
    return tag(dictLabel('vehicleStatus', v), map[v] || 'tag-gray');
  }
  function cardStatusTag(v) {
    var map = { Active: 'tag-green', Frozen: 'tag-orange', Lost: 'tag-red', Cancelled: 'tag-gray' };
    return tag(dictLabel('cardStatus', v), map[v] || 'tag-gray');
  }
  function accidentStatusTag(v) {
    var map = { '待处理': 'tag-red', '处理中': 'tag-orange', '已理赔': 'tag-green', '已结案': 'tag-gray' };
    return tag(v, map[v] || 'tag-gray');
  }
  function violationStatusTag(v) {
    var map = { '未处理': 'tag-red', '已处理': 'tag-green', '已申诉': 'tag-orange', '已撤销': 'tag-gray' };
    return tag(v, map[v] || 'tag-gray');
  }
  function appealStatusTag(v) {
    var map = { '未申诉': 'tag-gray', '申诉中': 'tag-orange', '申诉成功': 'tag-green', '申诉失败': 'tag-red' };
    return tag(v, map[v] || 'tag-gray');
  }
  function plateOptions() {
    var seen = {}, out = [];
    DB.vehicles.forEach(function (v) {
      if (!v.plateNo || seen[v.plateNo]) return;
      seen[v.plateNo] = 1;
      out.push({ value: v.plateNo, label: v.plateNo });
    });
    return out;
  }
  function deptOptions() {
    return SEED.depts.map(function (d) { return { value: d, label: d }; });
  }
  function toast(msg) { CJ.toast(msg); }
  function confirmBox(msg, onOk) {
    CJ.confirm(msg, onOk);
  }
  function noticeBox(title, msg) {
    openForm({
      title: title,
      width: '520px',
      html: '<div style="padding:6px 2px 10px;line-height:1.9;color:#333">' + msg + '</div>',
      footer: '<button class="btn btn-primary" data-close="1">知道了</button>'
    });
  }
  function findVehicleByPlate(plate) {
    for (var i = 0; i < DB.vehicles.length; i++) if (DB.vehicles[i].plateNo === plate) return DB.vehicles[i];
    return null;
  }
  function findCardByNo(no) {
    for (var i = 0; i < DB.cards.length; i++) if (DB.cards[i].cardNo === no) return DB.cards[i];
    return null;
  }

  /* ---------------- 年检规则与日期计算 ---------------- */
  var VEHICLE_MODELS = ['小轿车', '越野车', '面包车', '货车', '皮卡', '工程车'];
  var INSPECTION_SPECIALS = ['无', '发生伤人事故', '非法改装被处罚', '营转非', '出厂超4年未注册'];
  function modelOptions() {
    return VEHICLE_MODELS.map(function (x) { return { value: x, label: x }; });
  }
  function specialOptions() {
    return INSPECTION_SPECIALS.map(function (x) { return { value: x, label: x }; });
  }
  function vehicleKind(v) {
    var t = String((v && v.vehicleType) || '');
    if (t.indexOf('面包') >= 0) return 'VAN';
    if (t.indexOf('货') >= 0 || t.indexOf('皮卡') >= 0 || t.indexOf('工程') >= 0) return 'TRUCK';
    return 'CAR';
  }
  function ruleKind(v) {
    if (vehicleKind(v) !== 'CAR') return vehicleKind(v);
    var s = String((v && v.inspectionSpecial) || '无');
    if (!s || s === '无') return 'CAR';
    if (s === '出厂超4年未注册') return 'LATE';
    return 'SPECIAL';
  }
  function kindLabel(v) {
    var k = vehicleKind(v);
    return k === 'VAN' ? '面包车' : (k === 'TRUCK' ? '货车' : '小汽车');
  }
  function inspectionRuleText(v) {
    var k = ruleKind(v);
    if (k === 'SPECIAL') {
      return '该车存在“' + (v.inspectionSpecial || '特殊情形') + '”，不适用优化检验周期：第2、4、6、8、10年上线检验；超过10年每年检验1次；超过15年每6个月检验1次。';
    }
    if (k === 'LATE') {
      return '该车出厂超过4年未办理注册登记，不享受6年免检：第2、4、6年上线检验，第8年申领免检标志，第10年上线检验；超过10年每年检验1次；超过15年每6个月检验1次。';
    }
    if (k === 'VAN') return '面包车：6年内每2年上线检验1次；超过6年每年检验1次；超过15年每6个月检验1次。';
    if (k === 'TRUCK') return '货车：10年内每年检验1次；超过10年每6个月检验1次。';
    return '非营运小汽车（9座及以下、不含面包车）：第6年、第10年上线检验；10年内每2年申领检验标志；超过10年每年检验1次。';
  }
  function parseDate(s) {
    var p = String(s || '').slice(0, 10).split('-');
    if (p.length < 3) return null;
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return isNaN(d.getTime()) ? null : d;
  }
  function fmtDate(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function endOfMonth(year, monthIndex) {
    return new Date(year, monthIndex + 1, 0);
  }
  function dayDiff(a, b) {
    return Math.round((a.getTime() - b.getTime()) / 86400000);
  }
  function buildInspectionSchedule(v) {
    var reg = parseDate((v && (v.registerDate || v.recordDate)) || '');
    if (!reg) return [];
    var ry = reg.getFullYear(), rm = reg.getMonth();
    var out = [];
    function add(y, m, online, label) {
      var d = endOfMonth(y, m);
      var date = fmtDate(d);
      if (out.some(function (x) { return x.date === date; })) return;
      out.push({ date: date, online: online, label: label, age: y - ry });
    }
    var k = ruleKind(v);
    if (k === 'CAR') {
      [2, 4, 6, 8, 10].forEach(function (y) {
        add(ry + y, rm, y === 6 || y === 10, y === 6 ? '第6年上线检验' : (y === 10 ? '第10年上线检验' : '第' + y + '年免检标志申领'));
      });
      for (var y = 11; y <= 40; y++) add(ry + y, rm, true, '满10年后年度检验');
    } else if (k === 'SPECIAL') {
      [2, 4, 6, 8, 10].forEach(function (yy) { add(ry + yy, rm, true, '第' + yy + '年上线检验'); });
      for (var sy = 11; sy <= 15; sy++) add(ry + sy, rm, true, '超过10年年度检验');
      var sd = endOfMonth(ry + 15, rm + 6);
      var send = endOfMonth(ry + 25, rm);
      while (sd <= send) {
        add(sd.getFullYear(), sd.getMonth(), true, '15年以上半年检验');
        sd = endOfMonth(sd.getFullYear(), sd.getMonth() + 6);
      }
    } else if (k === 'LATE') {
      [2, 4, 6].forEach(function (yy) { add(ry + yy, rm, true, '第' + yy + '年上线检验'); });
      add(ry + 8, rm, false, '第8年免检标志申领');
      add(ry + 10, rm, true, '第10年上线检验');
      for (var ly = 11; ly <= 15; ly++) add(ry + ly, rm, true, '超过10年年度检验');
      var ld = endOfMonth(ry + 15, rm + 6);
      var lend = endOfMonth(ry + 25, rm);
      while (ld <= lend) {
        add(ld.getFullYear(), ld.getMonth(), true, '15年以上半年检验');
        ld = endOfMonth(ld.getFullYear(), ld.getMonth() + 6);
      }
    } else if (k === 'VAN') {
      [2, 4, 6].forEach(function (yy) { add(ry + yy, rm, true, '6年内每2年上线检验'); });
      for (var vy = 7; vy <= 15; vy++) add(ry + vy, rm, true, '年度检验');
      var vd = endOfMonth(ry + 15, rm + 6);
      var vend = endOfMonth(ry + 25, rm);
      while (vd <= vend) {
        add(vd.getFullYear(), vd.getMonth(), true, '15年以上半年检验');
        vd = endOfMonth(vd.getFullYear(), vd.getMonth() + 6);
      }
    } else if (k === 'TRUCK') {
      for (var ty = 1; ty <= 10; ty++) add(ry + ty, rm, true, '10年内年度检验');
      var td = endOfMonth(ry + 10, rm + 6);
      var tend = endOfMonth(ry + 25, rm);
      while (td <= tend) {
        add(td.getFullYear(), td.getMonth(), true, '超过10年半年检验');
        td = endOfMonth(td.getFullYear(), td.getMonth() + 6);
      }
    } else {
      for (var oy = 1; oy <= 40; oy++) add(ry + oy, rm, true, '年度检验');
    }
    out.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    return out;
  }
  function cycleIndex(events, dateStr) {
    var d = parseDate(dateStr);
    if (!d || !events.length) return -1;
    var upcoming = -1, last = -1;
    for (var i = 0; i < events.length; i++) {
      var ed = parseDate(events[i].date);
      if (!ed) continue;
      if (ed.getTime() >= d.getTime()) { upcoming = i; break; }
      last = i;
    }
    if (upcoming >= 0 && dayDiff(parseDate(events[upcoming].date), d) <= 90) return upcoming;
    if (last >= 0) return last;
    return -1;
  }
  function calcInspection(v, dateStr) {
    var events = buildInspectionSchedule(v);
    var idx = cycleIndex(events, dateStr);
    if (idx < 0) {
      var first = events[0] || null;
      var firstOnline = null;
      for (var i0 = 0; i0 < events.length; i0++) { if (events[i0].online) { firstOnline = events[i0]; break; } }
      return { events: events, event: null, next: first, nextOnline: firstOnline, beforeFirst: !!first };
    }
    var event = events[idx];
    var next = events[idx + 1] || null;
    var nextOnline = null;
    for (var i = idx + 1; i < events.length; i++) {
      if (events[i].online) { nextOnline = events[i]; break; }
    }
    return { events: events, event: event, next: next, nextOnline: nextOnline };
  }
  function inspectionStatus(dateStr) {
    var d = parseDate(dateStr);
    if (!d) return { label: '-', cls: 'tag-gray' };
    var t = parseDate(today());
    var n = dayDiff(d, t);
    if (n < 0) return { label: '已逾期', cls: 'tag-red' };
    if (n <= 30) return { label: '即将到期', cls: 'tag-orange' };
    return { label: '有效', cls: 'tag-green' };
  }
  function insuranceStatus(dateStr) {
    var st = inspectionStatus(dateStr);
    if (st.label === '已逾期') st.label = '已过期';
    return st;
  }

  /* ---------------- 筛选与分页状态 ---------------- */
  function defaultQ(tab) {
    if (tab === 'ledger') return { vehicleNo: '', plateNo: '', vehicleBrand: '', useDeptName: '', publicPrivateType: '', vehicleStatus: '' };
    if (tab === 'fuel') return { plateNo: '', dateStart: '', dateEnd: '' };
    if (tab === 'card') return { plateNo: '', oilCardNo: '', status: '' };
    if (tab === 'recharge') return { cardNo: '', dateStart: '', dateEnd: '', status: '' };
    if (tab === 'accident') return { plateNo: '', dateStart: '', dateEnd: '', status: '' };
    if (tab === 'inspection') return { plateNo: '', vehicleType: '', dateStart: '', dateEnd: '', result: '' };
    if (tab === 'insurance') return { plateNo: '', insuranceType: '', dateStart: '', dateEnd: '', status: '' };
    return { plateNo: '', dateStart: '', dateEnd: '', status: '' };
  }
  function defaultQAll() {
    return {
      ledger: defaultQ('ledger'), fuel: defaultQ('fuel'), card: defaultQ('card'),
      recharge: defaultQ('recharge'), accident: defaultQ('accident'), violation: defaultQ('violation'),
      inspection: defaultQ('inspection'), insurance: defaultQ('insurance')
    };
  }

  function filterDefs() {
    if (TAB === 'ledger') return [
      { k: 'vehicleNo', label: '车辆编号', type: 'text', ph: '输入编号' },
      { k: 'plateNo', label: '车牌号', type: 'select', ph: '请选择车牌号', options: plateOptions },
      { k: 'vehicleBrand', label: '车辆品牌', type: 'text', ph: '输入品牌' },
      { k: 'useDeptName', label: '使用部门', type: 'select', ph: '请选择使用部门', options: deptOptions },
      { k: 'publicPrivateType', label: '车辆类型', type: 'select', ph: '请选择', options: function () { return optsOf('vehicleType'); } },
      { k: 'vehicleStatus', label: '车辆状态', type: 'select', ph: '请选择', options: function () { return optsOf('vehicleStatus'); } }
    ];
    if (TAB === 'fuel') return [
      { k: 'plateNo', label: '车牌号', type: 'select', ph: '请选择车牌号', options: plateOptions },
      { k: 'dateStart', label: '加油日期', type: 'date' },
      { k: 'dateEnd', label: '至', type: 'date' }
    ];
    if (TAB === 'card') return [
      { k: 'plateNo', label: '车牌号', type: 'select', ph: '请选择车牌号', options: plateOptions },
      { k: 'oilCardNo', label: '油卡号', type: 'text', ph: '输入油卡号', wide: true },
      { k: 'status', label: '卡片状态', type: 'select', ph: '全部', options: function () { return optsOf('cardStatus'); } }
    ];
    if (TAB === 'recharge') return [
      { k: 'cardNo', label: '油卡号', type: 'text', ph: '输入油卡号', wide: true },
      { k: 'dateStart', label: '充值时间', type: 'date' },
      { k: 'dateEnd', label: '至', type: 'date' },
      { k: 'status', label: '状态', type: 'select', ph: '请选择', options: function () { return optsOf('bpmStatus'); } }
    ];
    if (TAB === 'inspection') return [
      { k: 'plateNo', label: '车牌号', type: 'select', ph: '请选择车牌号', options: plateOptions },
      { k: 'vehicleType', label: '车型', type: 'select', ph: '全部', options: modelOptions },
      { k: 'dateStart', label: '年检日期', type: 'date' },
      { k: 'dateEnd', label: '至', type: 'date' },
      { k: 'result', label: '检验结果', type: 'select', ph: '全部', options: function () { return ['合格', '不合格', '复检合格'].map(function (x) { return { value: x, label: x }; }); } }
    ];
    if (TAB === 'insurance') return [
      { k: 'plateNo', label: '车牌号', type: 'select', ph: '请选择车牌号', options: plateOptions },
      { k: 'insuranceType', label: '险种', type: 'select', ph: '全部', options: function () { return [{ value: '交强险', label: '交强险' }, { value: '商业险', label: '商业险' }]; } },
      { k: 'dateStart', label: '到期日期', type: 'date' },
      { k: 'dateEnd', label: '至', type: 'date' },
      { k: 'status', label: '状态', type: 'select', ph: '全部', options: function () { return [{ value: '有效', label: '有效' }, { value: '即将到期', label: '即将到期' }, { value: '已过期', label: '已过期' }]; } }
    ];
    if (TAB === 'accident') return [
      { k: 'dateStart', label: '出险时间', type: 'date' },
      { k: 'dateEnd', label: '至', type: 'date' },
      { k: 'plateNo', label: '车牌号', type: 'select', ph: '请选择车牌号', options: plateOptions },
      { k: 'status', label: '处理状态', type: 'select', ph: '请选择', options: function () { return DICTS.accidentStatus.map(function (x) { return { value: x, label: x }; }); } }
    ];
    return [
      { k: 'dateStart', label: '违章日期', type: 'date' },
      { k: 'dateEnd', label: '至', type: 'date' },
      { k: 'plateNo', label: '车牌号', type: 'select', ph: '请选择车牌号', options: plateOptions },
      { k: 'status', label: '处理状态', type: 'select', ph: '请选择', options: function () { return DICTS.violationStatus.map(function (x) { return { value: x, label: x }; }); } }
    ];
  }

  function controlHtml(f) {
    var v = Q[TAB][f.k] || '';
    if (f.type === 'text') {
      return '<input class="' + (f.wide ? 'vm-w-lg' : '') + '" data-q="' + f.k + '" value="' + esc(v) + '" placeholder="' + esc(f.ph || '') + '">';
    }
    if (f.type === 'date') {
      return '<input type="date" data-q="' + f.k + '" value="' + esc(v) + '">';
    }
    var list = typeof f.options === 'function' ? f.options() : f.options;
    return '<select data-q="' + f.k + '">' + optionsHtml(list, v, f.ph || '全部') + '</select>';
  }

  function actionButtons() {
    var b = '<button class="btn" data-act="search"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>搜索</button>' +
      '<button class="btn" data-act="reset"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>重置</button>';
    if (TAB === 'ledger') {
      b += '<button class="btn vm-btn-soft" data-act="new">+ 新增车辆</button>' +
        '<button class="btn vm-btn-green" data-act="import"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/></svg>导入车辆</button>' +
        '<button class="btn" data-act="export"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M4 15v4h16v-4"/></svg>导出车辆</button>';
    } else if (TAB === 'fuel') {
      b += '<button class="btn vm-btn-soft" data-act="new">+ 新增加油记录</button>' +
        '<button class="btn vm-btn-green" data-act="import">导入加油记录</button>' +
        '<button class="btn" data-act="export">导出加油记录</button>';
    } else if (TAB === 'card') {
      b += '<button class="btn vm-btn-soft" data-act="new">+ 新增油卡</button>' +
        '<button class="btn vm-btn-green" data-act="import">导入油卡</button>' +
        '<button class="btn" data-act="export">导出油卡</button>';
    } else if (TAB === 'recharge') {
      b += '<button class="btn vm-btn-soft" data-act="new">+ 油卡充值</button>' +
        '<button class="btn vm-btn-green" data-act="import">导入充值记录</button>' +
        '<button class="btn" data-act="export">导出充值记录</button>';
    } else if (TAB === 'accident') {
      b += '<button class="btn vm-btn-soft" data-act="new">+ 新增</button>' +
        '<button class="btn vm-btn-orange" data-act="import">导入</button>' +
        '<button class="btn vm-btn-green" data-act="export">导出</button>' +
        '<button class="btn vm-btn-danger" data-act="batchDel" disabled>批量删除</button>';
    } else if (TAB === 'inspection') {
      b += '<button class="btn vm-btn-soft" data-act="new">+ 新增年检记录</button>' +
        '<button class="btn vm-btn-orange" data-act="import">导入年检记录</button>' +
        '<button class="btn vm-btn-green" data-act="export">导出年检记录</button>' +
        '<button class="btn" data-act="ruleHelp">年检规则</button>' +
        '<button class="btn vm-btn-danger" data-act="batchDel" disabled>批量删除</button>';
    } else if (TAB === 'insurance') {
      b += '<button class="btn vm-btn-soft" data-act="new">+ 新增车险记录</button>' +
        '<button class="btn vm-btn-orange" data-act="import">导入车险记录</button>' +
        '<button class="btn vm-btn-green" data-act="export">导出车险记录</button>' +
        '<button class="btn vm-btn-danger" data-act="batchDel" disabled>批量删除</button>';
    } else {
      b += '<button class="btn vm-btn-soft" data-act="new">+ 新增</button>' +
        '<button class="btn vm-btn-orange" data-act="import">导入</button>' +
        '<button class="btn vm-btn-green" data-act="export">导出</button>' +
        '<button class="btn vm-btn-danger" data-act="batchDel" disabled>批量删除</button>';
    }
    return b;
  }

  /* ---------------- 数据过滤 ---------------- */
  function filtered(tab) {
    var q = Q[tab];
    if (tab === 'ledger') {
      return DB.vehicles.filter(function (v) {
        if (q.vehicleNo && String(v.vehicleNo).indexOf(q.vehicleNo) < 0) return false;
        if (q.plateNo && v.plateNo !== q.plateNo) return false;
        if (q.vehicleBrand && (v.vehicleBrand || '').indexOf(q.vehicleBrand) < 0) return false;
        if (q.useDeptName && v.useDeptName !== q.useDeptName) return false;
        if (q.publicPrivateType && v.publicPrivateType !== q.publicPrivateType) return false;
        if (q.vehicleStatus && v.vehicleStatus !== q.vehicleStatus) return false;
        return true;
      });
    }
    if (tab === 'fuel') {
      return DB.fuels.filter(function (f) {
        if (q.plateNo && f.plateNo !== q.plateNo) return false;
        if (q.dateStart && f.fuelDate < q.dateStart) return false;
        if (q.dateEnd && f.fuelDate > q.dateEnd) return false;
        return true;
      }).sort(function (a, b) { return (b.fuelDate + ' ' + b.id) < (a.fuelDate + ' ' + a.id) ? -1 : 1; });
    }
    if (tab === 'card') {
      return DB.cards.filter(function (c) {
        if (q.plateNo && c.plateNo !== q.plateNo) return false;
        if (q.oilCardNo && c.cardNo.indexOf(q.oilCardNo) < 0) return false;
        if (q.status && c.status !== q.status) return false;
        return true;
      });
    }
    if (tab === 'recharge') {
      return DB.recharges.filter(function (r) {
        if (q.cardNo && (r.cardNo || '').indexOf(q.cardNo) < 0) return false;
        if (q.dateStart && r.rechargeTime < q.dateStart) return false;
        if (q.dateEnd && r.rechargeTime > q.dateEnd) return false;
        if (q.status && r.status !== q.status) return false;
        return true;
      }).sort(function (a, b) { return (b.rechargeTime + ' ' + b.id) < (a.rechargeTime + ' ' + a.id) ? -1 : 1; });
    }
    if (tab === 'accident') {
      return DB.accidents.filter(function (a) {
        if (q.plateNo && a.plateNo !== q.plateNo) return false;
        if (q.dateStart && a.accidentTime.slice(0, 10) < q.dateStart) return false;
        if (q.dateEnd && a.accidentTime.slice(0, 10) > q.dateEnd) return false;
        if (q.status && a.dealStatus !== q.status) return false;
        return true;
      }).sort(function (a, b) { return a.accidentTime < b.accidentTime ? 1 : -1; });
    }
    if (tab === 'inspection') {
      return DB.inspections.filter(function (r) {
        if (q.plateNo && r.plateNo !== q.plateNo) return false;
        if (q.vehicleType && r.vehicleType !== q.vehicleType) return false;
        if (q.dateStart && r.inspectionDate < q.dateStart) return false;
        if (q.dateEnd && r.inspectionDate > q.dateEnd) return false;
        if (q.result && r.result !== q.result) return false;
        return true;
      }).sort(function (a, b) { return (b.inspectionDate + ' ' + b.id) < (a.inspectionDate + ' ' + a.id) ? -1 : 1; });
    }
    if (tab === 'insurance') {
      return DB.insurances.filter(function (r) {
        if (q.plateNo && r.plateNo !== q.plateNo) return false;
        if (q.insuranceType && r.insuranceType !== q.insuranceType) return false;
        if (q.dateStart && r.endDate < q.dateStart) return false;
        if (q.dateEnd && r.endDate > q.dateEnd) return false;
        if (q.status && insuranceStatus(r.endDate).label !== q.status) return false;
        return true;
      }).sort(function (a, b) { return (b.endDate + ' ' + b.id) < (a.endDate + ' ' + a.id) ? -1 : 1; });
    }
    return DB.violations.filter(function (v) {
      if (q.plateNo && v.plateNo !== q.plateNo) return false;
      if (q.dateStart && v.violationDate < q.dateStart) return false;
      if (q.dateEnd && v.violationDate > q.dateEnd) return false;
      if (q.status && v.dealStatus !== q.status) return false;
      return true;
    }).sort(function (a, b) { return a.violationDate < b.violationDate ? 1 : -1; });
  }

  /* ---------------- 页面骨架 ---------------- */
  function mount(content) {
    ROOT = content;
    ROOT.innerHTML = '<div class="card flush vm-head"><div class="subtabs" id="vmTabs">' +
      tabHtml('ledger', '车辆台账') + tabHtml('fuel', '加油记录') + tabHtml('card', '油卡管理') +
      tabHtml('recharge', '充值记录') + tabHtml('accident', '出险记录') + tabHtml('violation', '违章记录') +
      tabHtml('inspection', '年检记录') + tabHtml('insurance', '车险记录') +
      '</div><div id="vmFilter" class="vm-filter"></div></div>' +
      '<div class="card flush" id="vmTableCard"></div>';
    bindTabs();
    renderFilter();
    renderTable();
  }
  function tabHtml(k, label) {
    return '<div class="subtab' + (TAB === k ? ' on' : '') + '" data-tab="' + k + '">' + label + '</div>';
  }
  function bindTabs() {
    document.querySelectorAll('#vmTabs [data-tab]').forEach(function (el) {
      el.onclick = function () {
        var k = el.dataset.tab;
        if (k === TAB) return;
        TAB = k;
        document.querySelectorAll('#vmTabs .subtab').forEach(function (x) { x.classList.toggle('on', x.dataset.tab === TAB); });
        renderFilter();
        renderTable();
      };
    });
  }

  function renderFilter() {
    var defs = filterDefs();
    var h = '<div class="filter-panel"><div class="f-row">';
    defs.forEach(function (f) {
      h += '<div class="f-item"><label>' + f.label + '</label>' + controlHtml(f) + '</div>';
    });
    h += '</div><div class="f-actions">' + actionButtons() + '</div></div>';
    document.getElementById('vmFilter').innerHTML = h;
    document.querySelectorAll('#vmFilter [data-q]').forEach(function (el) {
      var ev = (el.tagName === 'SELECT' || el.type === 'date') ? 'change' : 'input';
      el.addEventListener(ev, function () { Q[TAB][el.dataset.q] = el.value; });
      if (el.type === 'date') {
        el.addEventListener('input', function () { Q[TAB][el.dataset.q] = el.value; });
      }
    });
    document.querySelectorAll('#vmFilter [data-act]').forEach(function (btn) {
      btn.onclick = function () { onAction(btn.dataset.act, btn); };
    });
  }

  function onAction(act, btn) {
    if (act === 'search') { PAGE[TAB] = 1; renderTable(); toast('查询完成'); return; }
    if (act === 'reset') { Q[TAB] = defaultQ(TAB); PAGE[TAB] = 1; renderFilter(); renderTable(); return; }
    if (act === 'new') {
      if (TAB === 'ledger') openVehicleForm('new');
      else if (TAB === 'fuel') openFuelForm('new');
      else if (TAB === 'card') openCardForm('new');
      else if (TAB === 'recharge') openRechargeForm('new');
      else if (TAB === 'accident') openAccidentForm('new');
      else if (TAB === 'inspection') openInspectionForm('new');
      else if (TAB === 'insurance') openInsuranceForm('new');
      else openViolationForm('new');
      return;
    }
    if (act === 'ruleHelp') { openInspectionRuleHelp(); return; }
    if (act === 'import') { openImport(TAB); return; }
    if (act === 'export') { exportTab(TAB); return; }
    if (act === 'batchDel') {
      if (!SEL[TAB].length) return;
      var n = SEL[TAB].length;
      confirmBox('确定删除选中的 ' + n + ' 条记录吗？删除后不可恢复。', function () {
        var key = TAB_KEY[TAB];
        var removed = DB[key].filter(function (x) { return SEL[TAB].indexOf(Number(x.id)) >= 0; });
        DB[key] = DB[key].filter(function (x) { return SEL[TAB].indexOf(Number(x.id)) < 0; });
        removed.forEach(function (r) {
          if (TAB === 'inspection') syncVehicleInspection(r.vehicleId);
          if (TAB === 'insurance') syncVehicleInsurance(r.vehicleId, r.insuranceType);
        });
        SEL[TAB] = [];
        saveDB();
        renderTable();
        toast('已删除 ' + n + ' 条记录');
      });
    }
  }

  /* ---------------- 表格渲染 ---------------- */
  function renderTable() {
    var list = filtered(TAB);
    var total = list.length;
    var size = SIZE[TAB];
    var pages = Math.max(1, Math.ceil(total / size));
    if (PAGE[TAB] > pages) PAGE[TAB] = pages;
    var start = (PAGE[TAB] - 1) * size;
    var rows = list.slice(start, start + size);
    var html = '';
    if (TAB === 'ledger') html = vehicleTable(rows, total);
    else if (TAB === 'fuel') html = fuelTable(rows, total);
    else if (TAB === 'card') html = cardTable(rows, total);
    else if (TAB === 'recharge') html = rechargeTable(rows, total);
    else if (TAB === 'accident') html = accidentTable(rows, total);
    else if (TAB === 'inspection') html = inspectionTable(rows, total);
    else if (TAB === 'insurance') html = insuranceTable(rows, total);
    else html = violationTable(rows, total);
    document.getElementById('vmTableCard').innerHTML = html;
    bindTable(rows);
  }

  function emptyRow(cols, text) {
    return '<tr><td colspan="' + cols + '" class="table-empty">' + (text || '没有符合条件的数据') + '</td></tr>';
  }

  function vehicleTable(rows, total) {
    var h = '<div class="table-wrap"><table class="table vm-table" style="min-width:2600px"><thead><tr>' +
      '<th class="center" style="width:42px"><span class="vm-checkall"><input type="checkbox" data-checkall' + (rows.length && rows.every(function (r) { return SEL[TAB].indexOf(Number(r.id)) >= 0; }) ? ' checked' : '') + '></span></th>' +
      '<th style="width:86px">车辆编号</th><th style="width:112px">车牌号</th><th style="width:128px">品牌</th><th style="width:88px">车型</th>' +
      '<th style="width:108px">车辆使用部门</th><th style="width:96px">车辆类型</th><th style="width:92px">车辆状态</th>' +
      '<th style="width:120px">当前位置</th><th style="width:188px">油卡号</th><th style="width:100px">油卡归属</th>' +
      '<th style="width:132px">注册公司</th><th style="width:102px">注册日期</th><th style="width:102px">登记日期</th>' +
      '<th style="width:102px">年检到期</th><th style="width:142px">交强险公司</th><th style="width:102px">交强险到期</th>' +
      '<th style="width:142px">商业险公司</th><th style="width:102px">商业险到期</th>' +
      '<th style="width:168px">创建人</th><th style="width:168px">修改人</th><th class="center" style="width:218px">操作</th>' +
      '</tr></thead><tbody>';
    if (!rows.length) h += emptyRow(22, '没有符合条件的车辆');
    rows.forEach(function (v) {
      var sel = SEL[TAB].indexOf(Number(v.id)) >= 0;
      h += '<tr data-id="' + v.id + '" class="' + (sel ? 'sel' : '') + '">' +
        '<td class="center"><input type="checkbox" data-check="' + v.id + '"' + (sel ? ' checked' : '') + '></td>' +
        '<td class="num">' + esc(v.vehicleNo) + '</td>' +
        '<td><span class="link" data-act="view" data-id="' + v.id + '">' + esc(v.plateNo) + '</span></td>' +
        '<td>' + (v.vehicleBrand ? esc(v.vehicleBrand) : '<span class="muted">-</span>') + '</td>' +
        '<td>' + tag(v.vehicleType || '-', 'tag-gray') + '</td>' +
        '<td>' + tag(v.useDeptName, 'tag-blue') + '</td>' +
        '<td>' + vehicleTypeTag(v.publicPrivateType) + '</td>' +
        '<td>' + vehicleStatusTag(v.vehicleStatus) + '</td>' +
        '<td>' + (v.parkingLocation ? esc(v.parkingLocation) : '<span class="muted">-</span>') + '</td>' +
        '<td class="num">' + (v.oilCardNo ? esc(v.oilCardNo) : '<span class="muted">-</span>') + '</td>' +
        '<td>' + (v.oilCardOwner ? tag(v.oilCardOwner, 'tag-blue') : '<span class="muted">-</span>') + '</td>' +
        '<td>' + (v.registeredCompany ? esc(v.registeredCompany) : '<span class="muted">-</span>') + '</td>' +
        '<td class="center">' + (v.registerDate || '<span class="muted">-</span>') + '</td>' +
        '<td class="center">' + (v.recordDate || '<span class="muted">-</span>') + '</td>' +
        '<td class="center">' + (v.annualInspectionExpireDate || '<span class="muted">-</span>') + '</td>' +
        '<td>' + (v.compulsoryInsuranceCompany ? esc(v.compulsoryInsuranceCompany) : '<span class="muted">-</span>') + '</td>' +
        '<td class="center">' + (v.compulsoryInsuranceExpireDate || '<span class="muted">-</span>') + '</td>' +
        '<td>' + (v.commercialInsuranceCompany ? esc(v.commercialInsuranceCompany) : '<span class="muted">-</span>') + '</td>' +
        '<td class="center">' + (v.commercialInsuranceExpireDate || '<span class="muted">-</span>') + '</td>' +
        '<td><div class="vm-who">' + esc(v.creator || '-') + '</div><div class="vm-time">' + esc(v.createTime || '') + '</div></td>' +
        '<td><div class="vm-who">' + esc(v.updater || '-') + '</div><div class="vm-time">' + esc(v.updateTime || '') + '</div></td>' +
        '<td class="center"><div class="vm-op" style="justify-content:center">' +
        '<span class="plink" data-act="view" data-id="' + v.id + '">查看</span>' +
        '<span class="plink" data-act="edit" data-id="' + v.id + '">编辑</span>' +
        '<span class="plink" data-act="fuel" data-id="' + v.id + '">加油</span>' +
        '<span class="plink danger" data-act="del" data-id="' + v.id + '">删除</span>' +
        '<span class="plink" data-more="' + v.id + '">更多</span>' +
        '</div></td></tr>';
    });
    h += '</tbody></table></div>' + pagerHtml(total);
    return h;
  }

  function fuelTable(rows, total) {
    var h = '<div class="table-wrap"><table class="table vm-table" style="min-width:1320px"><thead><tr>' +
      '<th class="center" style="width:42px"><input type="checkbox" data-checkall></th>' +
      '<th style="width:112px">车牌号</th><th style="width:106px">加油日期</th><th style="width:96px">加油人员</th>' +
      '<th style="width:92px">加油方式</th><th style="width:188px">油卡号</th><th class="right" style="width:118px">已有里程(公里)</th>' +
      '<th class="right" style="width:118px">现在里程(公里)</th><th class="right" style="width:112px">加油金额(元)</th>' +
      '<th class="right" style="width:118px">每公里油费(元)</th><th class="right" style="width:100px">尿素金额</th>' +
      '<th class="center" style="width:132px">操作</th></tr></thead><tbody>';
    if (!rows.length) h += emptyRow(12, '没有符合条件的加油记录');
    rows.forEach(function (f) {
      var sel = SEL[TAB].indexOf(Number(f.id)) >= 0;
      h += '<tr data-id="' + f.id + '" class="' + (sel ? 'sel' : '') + '">' +
        '<td class="center"><input type="checkbox" data-check="' + f.id + '"' + (sel ? ' checked' : '') + '></td>' +
        '<td><span class="link" data-act="view" data-id="' + f.id + '">' + esc(f.plateNo) + '</span></td>' +
        '<td class="center">' + esc(f.fuelDate) + '</td>' +
        '<td>' + esc(f.fuelPerson || '-') + '</td>' +
        '<td class="center">' + esc(f.fuelMethod || '-') + '</td>' +
        '<td class="num">' + (f.oilCardNo ? esc(f.oilCardNo) : '<span class="muted">-</span>') + '</td>' +
        '<td class="right num">' + money(f.lastMileage) + '</td>' +
        '<td class="right num">' + money(f.currentMileage) + '</td>' +
        '<td class="right vm-money">' + money(f.fuelAmount) + '</td>' +
        '<td class="right vm-money">' + money(f.estimatedConsumption) + '</td>' +
        '<td class="right vm-money">' + money(f.ureaAmount) + '</td>' +
        '<td class="center"><div class="vm-op" style="justify-content:center">' +
        '<span class="plink" data-act="view" data-id="' + f.id + '">查看</span>' +
        '<span class="plink" data-act="edit" data-id="' + f.id + '">编辑</span>' +
        '<span class="plink danger" data-act="del" data-id="' + f.id + '">删除</span>' +
        '</div></td></tr>';
    });
    h += '</tbody></table></div>' + pagerHtml(total);
    return h;
  }

  function cardTable(rows, total) {
    var h = '<div class="table-wrap"><table class="table vm-table" style="min-width:1260px"><thead><tr>' +
      '<th class="center" style="width:42px"><input type="checkbox" data-checkall></th>' +
      '<th style="width:188px">油卡卡号</th><th style="width:112px">卡片类型</th><th style="width:92px">运营商</th>' +
      '<th style="width:116px">车牌号</th><th style="width:104px">归属部门</th><th style="width:96px">保管人</th>' +
      '<th class="right" style="width:110px">当前余额</th><th style="width:86px">状态</th><th style="width:104px">有效期</th>' +
      '<th class="center" style="width:190px">操作</th></tr></thead><tbody>';
    if (!rows.length) h += emptyRow(11, '没有符合条件的油卡');
    rows.forEach(function (c) {
      var sel = SEL[TAB].indexOf(Number(c.id)) >= 0;
      h += '<tr data-id="' + c.id + '" class="' + (sel ? 'sel' : '') + '">' +
        '<td class="center"><input type="checkbox" data-check="' + c.id + '"' + (sel ? ' checked' : '') + '></td>' +
        '<td class="num"><span class="link" data-act="view" data-id="' + c.id + '">' + esc(c.cardNo) + '</span></td>' +
        '<td>' + esc(dictLabel('cardType', c.cardType)) + '</td>' +
        '<td>' + esc(dictLabel('provider', c.provider)) + '</td>' +
        '<td>' + (c.plateNo ? esc(c.plateNo) : '<span class="muted">-</span>') + '</td>' +
        '<td>' + (c.departmentName ? tag(c.departmentName, 'tag-blue') : '<span class="muted">-</span>') + '</td>' +
        '<td>' + esc(c.keeperUserName || '-') + '</td>' +
        '<td class="right vm-money">' + money(c.balance) + '</td>' +
        '<td>' + cardStatusTag(c.status) + '</td>' +
        '<td class="center">' + (c.expireDate || '<span class="muted">-</span>') + '</td>' +
        '<td class="center"><div class="vm-op" style="justify-content:center">' +
        '<span class="plink" data-act="view" data-id="' + c.id + '">查看</span>' +
        (c.status === 'Cancelled' ? '' :
          '<span class="plink" data-act="edit" data-id="' + c.id + '">编辑</span>' +
          '<span class="plink" data-act="recharge" data-id="' + c.id + '">充值</span>' +
          '<span class="plink" data-more="' + c.id + '">更多</span>') +
        '</div></td></tr>';
    });
    h += '</tbody></table></div>' + pagerHtml(total);
    return h;
  }

  function rechargeTable(rows, total) {
    var h = '<div class="table-wrap"><table class="table vm-table" style="min-width:1180px"><thead><tr>' +
      '<th class="center" style="width:42px"><input type="checkbox" data-checkall></th>' +
      '<th style="width:188px">油卡号</th><th style="width:146px">充值时间</th><th class="right" style="width:104px">原余额</th>' +
      '<th class="right" style="width:112px">充值金额</th><th style="width:104px">支付方式</th><th style="width:150px">交易流水号</th>' +
      '<th style="width:92px">经办人</th><th style="width:180px">备注</th><th class="center" style="width:86px">操作</th>' +
      '</tr></thead><tbody>';
    if (!rows.length) h += emptyRow(10, '没有符合条件的充值记录');
    rows.forEach(function (r) {
      var sel = SEL[TAB].indexOf(Number(r.id)) >= 0;
      h += '<tr data-id="' + r.id + '" class="' + (sel ? 'sel' : '') + '">' +
        '<td class="center"><input type="checkbox" data-check="' + r.id + '"' + (sel ? ' checked' : '') + '></td>' +
        '<td class="num">' + (r.cardNo ? '<span class="link" data-act="view" data-id="' + r.id + '">' + esc(r.cardNo) + '</span>' : '<span class="muted">-</span>') + '</td>' +
        '<td class="center">' + esc(r.rechargeTime) + '</td>' +
        '<td class="right vm-money">' + money(r.originalBalance) + '</td>' +
        '<td class="right vm-money red">' + money(r.rechargeAmount) + '</td>' +
        '<td>' + esc(dictLabel('payMethod', r.paymentMethod)) + '</td>' +
        '<td class="num">' + (r.voucherNo ? esc(r.voucherNo) : '<span class="muted">-</span>') + '</td>' +
        '<td>' + esc(r.operatorName || '-') + '</td>' +
        '<td class="vm-ellipsis" title="' + esc(r.remark || '') + '">' + (r.remark ? esc(r.remark) : '<span class="muted">-</span>') + '</td>' +
        '<td class="center"><span class="plink" data-act="view" data-id="' + r.id + '">查看</span></td></tr>';
    });
    h += '</tbody></table></div>' + pagerHtml(total);
    return h;
  }

  function accidentTable(rows, total) {
    var h = '<div class="table-wrap"><table class="table vm-table" style="min-width:1780px"><thead><tr>' +
      '<th class="center" style="width:42px"><input type="checkbox" data-checkall></th>' +
      '<th style="width:110px">车牌号</th><th style="width:138px">出险时间</th><th style="width:250px">事故地点</th>' +
      '<th style="width:86px">事故等级</th><th style="width:92px">使用人员</th><th style="width:128px">保险公司</th>' +
      '<th style="width:122px">保险电话</th><th style="width:150px">保险报案号</th><th style="width:92px">处理状态</th>' +
      '<th class="right" style="width:120px">维修费用（元）</th><th style="width:200px">备注</th>' +
      '<th class="center" style="width:150px">操作</th></tr></thead><tbody>';
    if (!rows.length) h += emptyRow(13, '暂无出险记录，可点击“新增”或“导入”添加');
    rows.forEach(function (a) {
      var sel = SEL[TAB].indexOf(Number(a.id)) >= 0;
      h += '<tr data-id="' + a.id + '" class="' + (sel ? 'sel' : '') + '">' +
        '<td class="center"><input type="checkbox" data-check="' + a.id + '"' + (sel ? ' checked' : '') + '></td>' +
        '<td><span class="link" data-act="view" data-id="' + a.id + '">' + esc(a.plateNo) + '</span></td>' +
        '<td class="center">' + esc(a.accidentTime) + '</td>' +
        '<td class="vm-ellipsis" title="' + esc(a.accidentLocation) + '">' + esc(a.accidentLocation || '-') + '</td>' +
        '<td>' + tag(a.accidentLevel, a.accidentLevel === '重大' ? 'tag-red' : (a.accidentLevel === '特大' ? 'tag-red' : 'tag-orange')) + '</td>' +
        '<td>' + esc(a.userName || '-') + '</td>' +
        '<td>' + esc(a.insuranceCompany || '-') + '</td>' +
        '<td class="num">' + esc(a.insurancePhone || '-') + '</td>' +
        '<td class="num">' + esc(a.reportNo || '-') + '</td>' +
        '<td>' + accidentStatusTag(a.dealStatus) + '</td>' +
        '<td class="right vm-money">' + money(a.repairCost) + '</td>' +
        '<td class="vm-ellipsis" title="' + esc(a.remark || '') + '">' + (a.remark ? esc(a.remark) : '<span class="muted">-</span>') + '</td>' +
        '<td class="center"><div class="vm-op" style="justify-content:center">' +
        '<span class="plink" data-act="view" data-id="' + a.id + '">查看</span>' +
        '<span class="plink" data-act="edit" data-id="' + a.id + '">编辑</span>' +
        '<span class="plink danger" data-act="del" data-id="' + a.id + '">删除</span>' +
        '</div></td></tr>';
    });
    h += '</tbody></table></div>' + pagerHtml(total);
    return h;
  }

  function violationTable(rows, total) {
    var h = '<div class="table-wrap"><table class="table vm-table" style="min-width:1960px"><thead><tr>' +
      '<th class="center" style="width:42px"><input type="checkbox" data-checkall></th>' +
      '<th style="width:110px">车牌号</th><th style="width:104px">违章日期</th><th style="width:84px">违章代码</th>' +
      '<th style="width:230px">违章事项</th><th style="width:84px">使用人</th><th class="right" style="width:112px">罚款金额（元）</th>' +
      '<th class="center" style="width:66px">扣分</th><th style="width:176px">处理部门</th><th style="width:88px">处理状态</th>' +
      '<th style="width:88px">申诉状态</th><th style="width:170px">申诉备注</th><th style="width:160px">备注</th>' +
      '<th class="center" style="width:150px">操作</th></tr></thead><tbody>';
    if (!rows.length) h += emptyRow(14, '暂无违章记录，可点击“新增”或“导入”添加');
    rows.forEach(function (v) {
      var sel = SEL[TAB].indexOf(Number(v.id)) >= 0;
      h += '<tr data-id="' + v.id + '" class="' + (sel ? 'sel' : '') + '">' +
        '<td class="center"><input type="checkbox" data-check="' + v.id + '"' + (sel ? ' checked' : '') + '></td>' +
        '<td><span class="link" data-act="view" data-id="' + v.id + '">' + esc(v.plateNo) + '</span></td>' +
        '<td class="center">' + esc(v.violationDate) + '</td>' +
        '<td class="num center">' + esc(v.violationCode || '-') + '</td>' +
        '<td class="vm-ellipsis" title="' + esc(v.violationItem) + '">' + esc(v.violationItem || '-') + '</td>' +
        '<td>' + esc(v.userName || '-') + '</td>' +
        '<td class="right vm-money red">' + money(v.fineAmount) + '</td>' +
        '<td class="center num">' + (v.points == null ? '-' : v.points) + '</td>' +
        '<td>' + esc(v.handleDept || '-') + '</td>' +
        '<td>' + violationStatusTag(v.dealStatus) + '</td>' +
        '<td>' + appealStatusTag(v.appealStatus) + '</td>' +
        '<td class="vm-ellipsis" title="' + esc(v.appealRemark || '') + '">' + (v.appealRemark ? esc(v.appealRemark) : '<span class="muted">-</span>') + '</td>' +
        '<td class="vm-ellipsis" title="' + esc(v.remark || '') + '">' + (v.remark ? esc(v.remark) : '<span class="muted">-</span>') + '</td>' +
        '<td class="center"><div class="vm-op" style="justify-content:center">' +
        '<span class="plink" data-act="view" data-id="' + v.id + '">查看</span>' +
        '<span class="plink" data-act="edit" data-id="' + v.id + '">编辑</span>' +
        '<span class="plink danger" data-act="del" data-id="' + v.id + '">删除</span>' +
        '</div></td></tr>';
    });
    h += '</tbody></table></div>' + pagerHtml(total);
    return h;
  }

  function inspectionTable(rows, total) {
    var h = '<div class="table-wrap"><table class="table vm-table" style="min-width:1540px"><thead><tr>' +
      '<th class="center" style="width:42px"><input type="checkbox" data-checkall></th>' +
      '<th style="width:110px">车牌号</th><th style="width:86px">车型</th><th style="width:112px">本次年检日期</th>' +
      '<th style="width:96px">年检类型</th><th style="width:220px">检测站</th><th style="width:92px">检验结果</th>' +
      '<th style="width:112px">下次年检日期</th><th style="width:120px">下次上线检验</th><th style="width:92px">经办人</th>' +
      '<th class="right" style="width:92px">费用（元）</th><th class="center" style="width:150px">操作</th>' +
      '</tr></thead><tbody>';
    if (!rows.length) h += emptyRow(12, '暂无年检记录，可点击“新增年检记录”或从车辆列表“更多 → 车辆年检”添加');
    rows.forEach(function (r) {
      var sel = SEL[TAB].indexOf(Number(r.id)) >= 0;
      var st = inspectionStatus(r.nextInspectionDate);
      var sameOnline = r.nextOnlineDate && r.nextOnlineDate === r.nextInspectionDate;
      h += '<tr data-id="' + r.id + '" class="' + (sel ? 'sel' : '') + '">' +
        '<td class="center"><input type="checkbox" data-check="' + r.id + '"' + (sel ? ' checked' : '') + '></td>' +
        '<td><span class="link" data-act="view" data-id="' + r.id + '">' + esc(r.plateNo) + '</span></td>' +
        '<td>' + tag(r.vehicleType || '-', 'tag-gray') + '</td>' +
        '<td class="center">' + esc(r.inspectionDate) + '</td>' +
        '<td>' + tag(r.inspectionType || '上线检验', r.inspectionType === '免检标志' ? 'tag-gray' : 'tag-blue') + '</td>' +
        '<td class="vm-ellipsis" title="' + esc(r.station || '') + '">' + (r.station ? esc(r.station) : '<span class="muted">-</span>') + '</td>' +
        '<td>' + tag(r.result || '-', r.result === '不合格' ? 'tag-red' : (r.result === '复检合格' ? 'tag-orange' : 'tag-green')) + '</td>' +
        '<td class="center">' + (r.nextInspectionDate ? '<div>' + esc(r.nextInspectionDate) + '</div><div class="vm-time">' + st.label + '</div>' : '<span class="muted">-</span>') + '</td>' +
        '<td class="center">' + (r.nextOnlineDate ? (sameOnline ? '<span class="muted">同上</span>' : esc(r.nextOnlineDate)) : '<span class="muted">-</span>') + '</td>' +
        '<td>' + esc(r.operatorName || '-') + '</td>' +
        '<td class="right vm-money">' + money(r.cost) + '</td>' +
        '<td class="center"><div class="vm-op" style="justify-content:center">' +
        '<span class="plink" data-act="view" data-id="' + r.id + '">查看</span>' +
        '<span class="plink" data-act="edit" data-id="' + r.id + '">编辑</span>' +
        '<span class="plink danger" data-act="del" data-id="' + r.id + '">删除</span>' +
        '</div></td></tr>';
    });
    h += '</tbody></table></div>' + pagerHtml(total);
    return h;
  }

  function insuranceTable(rows, total) {
    var h = '<div class="table-wrap"><table class="table vm-table" style="min-width:1320px"><thead><tr>' +
      '<th class="center" style="width:42px"><input type="checkbox" data-checkall></th>' +
      '<th style="width:110px">车牌号</th><th style="width:86px">险种</th><th style="width:150px">保险公司</th>' +
      '<th style="width:188px">保单号</th><th style="width:108px">起保日期</th><th style="width:108px">到期日期</th>' +
      '<th class="right" style="width:100px">保费（元）</th><th style="width:92px">状态</th><th class="center" style="width:150px">操作</th>' +
      '</tr></thead><tbody>';
    if (!rows.length) h += emptyRow(10, '暂无车险记录，可点击“新增车险记录”或从车辆列表“更多 → 车辆保险”添加');
    rows.forEach(function (r) {
      var sel = SEL[TAB].indexOf(Number(r.id)) >= 0;
      var st = insuranceStatus(r.endDate);
      h += '<tr data-id="' + r.id + '" class="' + (sel ? 'sel' : '') + '">' +
        '<td class="center"><input type="checkbox" data-check="' + r.id + '"' + (sel ? ' checked' : '') + '></td>' +
        '<td><span class="link" data-act="view" data-id="' + r.id + '">' + esc(r.plateNo) + '</span></td>' +
        '<td>' + tag(r.insuranceType || '-', r.insuranceType === '交强险' ? 'tag-blue' : 'tag-orange') + '</td>' +
        '<td>' + esc(r.company || '-') + '</td>' +
        '<td class="num">' + (r.policyNo ? esc(r.policyNo) : '<span class="muted">-</span>') + '</td>' +
        '<td class="center">' + esc(r.startDate || '-') + '</td>' +
        '<td class="center">' + esc(r.endDate || '-') + '</td>' +
        '<td class="right vm-money">' + money(r.premium) + '</td>' +
        '<td>' + tag(st.label, st.cls) + '</td>' +
        '<td class="center"><div class="vm-op" style="justify-content:center">' +
        '<span class="plink" data-act="view" data-id="' + r.id + '">查看</span>' +
        '<span class="plink" data-act="edit" data-id="' + r.id + '">编辑</span>' +
        '<span class="plink danger" data-act="del" data-id="' + r.id + '">删除</span>' +
        '</div></td></tr>';
    });
    h += '</tbody></table></div>' + pagerHtml(total);
    return h;
  }

  function pagerHtml(total) {
    var size = SIZE[TAB], page = PAGE[TAB], pages = Math.max(1, Math.ceil(total / size));
    var start = Math.max(1, page - 2), end = Math.min(pages, start + 4);
    start = Math.max(1, end - 4);
    var nums = '';
    for (var i = start; i <= end; i++) {
      nums += '<span class="pg' + (i === page ? ' on' : '') + '" data-p="' + i + '">' + i + '</span>';
    }
    var sizes = [10, 20, 50].map(function (n) {
      return '<option value="' + n + '"' + (n === size ? ' selected' : '') + '>' + n + ' 条/页</option>';
    }).join('');
    return '<div class="pager vm-pager">' +
      '<span class="vm-total">共 ' + total + ' 条</span>' +
      '<select data-size style="height:28px;border:1px solid var(--line-strong);border-radius:3px;color:#4d5c70;outline:none;padding:0 4px">' + sizes + '</select>' +
      '<span class="pg' + (page <= 1 ? ' disabled' : '') + '" data-prev' + (page <= 1 ? ' data-disabled' : '') + '>上一页</span>' +
      nums +
      '<span class="pg' + (page >= pages ? ' disabled' : '') + '" data-next' + (page >= pages ? ' data-disabled' : '') + '>下一页</span>' +
      '<span class="vm-jump">前往<input type="number" min="1" max="' + pages + '" value="' + page + '" data-jump>页</span>' +
      '</div>';
  }

  function bindTable(rows) {
    var table = document.querySelector('#vmTableCard table');
    if (!table) return;

    var checkAll = table.querySelector('[data-checkall]');
    if (checkAll) checkAll.onchange = function () {
      var ids = rows.map(function (r) { return Number(r.id); });
      if (checkAll.checked) {
        ids.forEach(function (id) { if (SEL[TAB].indexOf(id) < 0) SEL[TAB].push(id); });
      } else {
        SEL[TAB] = SEL[TAB].filter(function (id) { return ids.indexOf(id) < 0; });
      }
      document.querySelectorAll('#vmTableCard tbody tr[data-id]').forEach(function (tr) {
        tr.classList.toggle('sel', checkAll.checked);
        var cb = tr.querySelector('[data-check]');
        if (cb) cb.checked = checkAll.checked;
      });
      syncBatch();
    };

    table.querySelectorAll('[data-check]').forEach(function (cb) {
      cb.onchange = function () {
        var id = Number(cb.dataset.check);
        if (cb.checked) { if (SEL[TAB].indexOf(id) < 0) SEL[TAB].push(id); }
        else SEL[TAB] = SEL[TAB].filter(function (x) { return x !== id; });
        var tr = cb.closest('tr');
        if (tr) tr.classList.toggle('sel', cb.checked);
        syncBatch();
      };
    });

    table.querySelectorAll('.plink[data-act], .link[data-act]').forEach(function (el) {
      el.onclick = function () {
        var id = Number(el.dataset.id);
        var act = el.dataset.act;
        if (TAB === 'ledger') {
          if (act === 'view') openVehicleForm('view', id);
          else if (act === 'edit') openVehicleForm('edit', id);
          else if (act === 'fuel') openFuelForm('new', null, id);
          else if (act === 'del') deleteVehicle(id);
        } else if (TAB === 'fuel') {
          if (act === 'view') openFuelForm('view', id);
          else if (act === 'edit') openFuelForm('edit', id);
          else if (act === 'del') deleteFuel(id);
        } else if (TAB === 'card') {
          if (act === 'view') openCardForm('view', id);
          else if (act === 'edit') openCardForm('edit', id);
          else if (act === 'recharge') openRechargeForm('new', null, id);
        } else if (TAB === 'recharge') {
          if (act === 'view') openRechargeForm('view', id);
        } else if (TAB === 'accident') {
          if (act === 'view') openAccidentForm('view', id);
          else if (act === 'edit') openAccidentForm('edit', id);
          else if (act === 'del') deleteAccident(id);
        } else if (TAB === 'inspection') {
          if (act === 'view') openInspectionForm('view', id);
          else if (act === 'edit') openInspectionForm('edit', id);
          else if (act === 'del') deleteInspection(id);
        } else if (TAB === 'insurance') {
          if (act === 'view') openInsuranceForm('view', id);
          else if (act === 'edit') openInsuranceForm('edit', id);
          else if (act === 'del') deleteInsurance(id);
        } else {
          if (act === 'view') openViolationForm('view', id);
          else if (act === 'edit') openViolationForm('edit', id);
          else if (act === 'del') deleteViolation(id);
        }
      };
    });

    table.querySelectorAll('[data-more]').forEach(function (el) {
      el.onclick = function (e) {
        e.stopPropagation();
        var id = Number(el.dataset.more);
        if (TAB === 'ledger') showVehicleMore(el, id);
        else showCardMore(el, id);
      };
    });

    var sizeSel = document.querySelector('#vmTableCard [data-size]');
    if (sizeSel) sizeSel.onchange = function () { SIZE[TAB] = Number(sizeSel.value); PAGE[TAB] = 1; renderTable(); };
    document.querySelectorAll('#vmTableCard [data-p]').forEach(function (el) {
      el.onclick = function () { PAGE[TAB] = Number(el.dataset.p); renderTable(); };
    });
    var prev = document.querySelector('#vmTableCard [data-prev]');
    if (prev) prev.onclick = function () { if (PAGE[TAB] > 1) { PAGE[TAB]--; renderTable(); } };
    var next = document.querySelector('#vmTableCard [data-next]');
    if (next) next.onclick = function () { PAGE[TAB]++; renderTable(); };
    var jump = document.querySelector('#vmTableCard [data-jump]');
    if (jump) {
      jump.onkeydown = function (e) {
        if (e.key !== 'Enter') return;
        var n = parseInt(jump.value, 10);
        var pages = Math.max(1, Math.ceil(filtered(TAB).length / SIZE[TAB]));
        if (!isNaN(n) && n >= 1 && n <= pages) { PAGE[TAB] = n; renderTable(); }
      };
    }
    syncBatch();
  }

  function syncBatch() {
    var btn = document.querySelector('#vmFilter [data-act="batchDel"]');
    if (btn) {
      btn.disabled = SEL[TAB].length === 0;
      btn.textContent = SEL[TAB].length ? '批量删除（' + SEL[TAB].length + '）' : '批量删除';
    }
  }

  /* ---------------- 删除 ---------------- */
  function deleteVehicle(id) {
    var v = byId(DB.vehicles, id);
    if (!v) return;
    confirmBox('确定删除车辆「' + v.plateNo + '」吗？删除后不可恢复。', function () {
      DB.vehicles = DB.vehicles.filter(function (x) { return Number(x.id) !== Number(id); });
      saveDB();
      renderTable();
      toast('车辆已删除');
    });
  }
  function deleteFuel(id) {
    var f = byId(DB.fuels, id);
    if (!f) return;
    confirmBox('确定删除「' + f.plateNo + '」' + f.fuelDate + ' 的加油记录吗？', function () {
      DB.fuels = DB.fuels.filter(function (x) { return Number(x.id) !== Number(id); });
      saveDB();
      renderTable();
      toast('加油记录已删除');
    });
  }
  function deleteAccident(id) {
    var a = byId(DB.accidents, id);
    if (!a) return;
    confirmBox('确定删除「' + a.plateNo + '」' + a.accidentTime + ' 的出险记录吗？', function () {
      DB.accidents = DB.accidents.filter(function (x) { return Number(x.id) !== Number(id); });
      SEL.accident = SEL.accident.filter(function (x) { return x !== Number(id); });
      saveDB();
      renderTable();
      toast('出险记录已删除');
    });
  }
  function deleteViolation(id) {
    var v = byId(DB.violations, id);
    if (!v) return;
    confirmBox('确定删除「' + v.plateNo + '」' + v.violationDate + ' 的违章记录吗？', function () {
      DB.violations = DB.violations.filter(function (x) { return Number(x.id) !== Number(id); });
      SEL.violation = SEL.violation.filter(function (x) { return x !== Number(id); });
      saveDB();
      renderTable();
      toast('违章记录已删除');
    });
  }
  function deleteInspection(id) {
    var r = byId(DB.inspections, id);
    if (!r) return;
    confirmBox('确定删除「' + r.plateNo + '」' + r.inspectionDate + ' 的年检记录吗？', function () {
      DB.inspections = DB.inspections.filter(function (x) { return Number(x.id) !== Number(id); });
      SEL.inspection = SEL.inspection.filter(function (x) { return x !== Number(id); });
      syncVehicleInspection(r.vehicleId, true);
      saveDB();
      renderTable();
      toast('年检记录已删除');
    });
  }
  function deleteInsurance(id) {
    var r = byId(DB.insurances, id);
    if (!r) return;
    confirmBox('确定删除「' + r.plateNo + '」' + r.insuranceType + '（' + r.endDate + ' 到期）的车险记录吗？', function () {
      DB.insurances = DB.insurances.filter(function (x) { return Number(x.id) !== Number(id); });
      SEL.insurance = SEL.insurance.filter(function (x) { return x !== Number(id); });
      syncVehicleInsurance(r.vehicleId, r.insuranceType);
      saveDB();
      renderTable();
      toast('车险记录已删除');
    });
  }

  /* ---------------- 表单通用 ---------------- */
  function field(label, inner, o) {
    o = o || {};
    return '<div class="field' + (o.full ? ' full' : '') + (o.span2 ? ' span2' : '') + '">' +
      '<label>' + label + (o.req ? '<i>*</i>' : '') + '</label>' + inner + '</div>';
  }
  function inputHtml(id, value, o) {
    o = o || {};
    return '<input' + (o.type ? ' type="' + o.type + '"' : '') + ' id="' + id + '" value="' + esc(value == null ? '' : value) + '"' +
      (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.disabled ? ' disabled' : '') +
      (o.step ? ' step="' + o.step + '"' : '') + (o.min != null ? ' min="' + o.min + '"' : '') + '>';
  }
  function selectHtml(id, value, options, o) {
    o = o || {};
    var h = '<select id="' + id + '"' + (o.disabled ? ' disabled' : '') + '>';
    h += '<option value="">' + esc(o.ph || '请选择') + '</option>';
    (options || []).forEach(function (x) {
      h += '<option value="' + esc(x.value) + '"' + (String(value == null ? '' : value) === String(x.value) ? ' selected' : '') + '>' + esc(x.label) + '</option>';
    });
    return h + '</select>';
  }
  function textareaHtml(id, value, o) {
    o = o || {};
    return '<textarea id="' + id + '" rows="' + (o.rows || 3) + '" placeholder="' + esc(o.ph || '') + '"' + (o.disabled ? ' disabled' : '') + '>' + esc(value || '') + '</textarea>';
  }
  function unit(inner, text) { return '<div class="unit">' + inner + '<em>' + text + '</em></div>'; }
  function v(root, id) { var e = root.querySelector('#' + id); return e ? e.value : ''; }
  function nv(root, id) { var x = parseFloat(v(root, id)); return isNaN(x) ? 0 : x; }
  function openForm(opt) {
    return CJ.openModal({
      title: opt.title, width: opt.width || '760px',
      html: '<div class="vm-form">' + opt.html + '</div>',
      footer: opt.footer, onMount: opt.onMount
    });
  }
  function uploadHtml(id, initial, readonly) {
    var files = String(initial || '').split(',').filter(Boolean);
    var chips = files.map(function (f, i) {
      return '<span class="vm-file"><b>' + esc(f) + '</b>' + (readonly ? '' : '<i data-rm="' + i + '">×</i>') + '</span>';
    }).join('');
    return '<div class="vm-upload"><div class="vm-file-tools">' +
      (readonly ? '' : '<button type="button" class="btn btn-sm vm-btn-soft" id="' + id + 'Btn">选择文件</button><input type="file" id="' + id + '" multiple hidden>') +
      '<span class="hint" style="margin:0">支持常用文档、图纸、图片和压缩包，单个文件不超过 200MB</span></div>' +
      '<div class="vm-files" id="' + id + 'Files">' + chips + '</div></div>';
  }
  function bindUpload(root, id, initial, readonly) {
    var files = String(initial || '').split(',').filter(Boolean);
    var box = root.querySelector('#' + id + 'Files');
    function paint() {
      box.innerHTML = files.map(function (f, i) {
        return '<span class="vm-file"><b>' + esc(f) + '</b>' + (readonly ? '' : '<i data-rm="' + i + '">×</i>') + '</span>';
      }).join('');
      if (!readonly) {
        box.querySelectorAll('[data-rm]').forEach(function (x) {
          x.onclick = function () { files.splice(Number(x.dataset.rm), 1); paint(); };
        });
      }
    }
    var btn = root.querySelector('#' + id + 'Btn');
    var input = root.querySelector('#' + id);
    if (btn && input) {
      btn.onclick = function () { input.click(); };
      input.onchange = function () {
        Array.prototype.forEach.call(input.files, function (f) { files.push(f.name); });
        input.value = '';
        paint();
      };
    }
    paint();
    return { get: function () { return files.join(','); } };
  }

  /* ---------------- 车辆台账表单 ---------------- */
  function defaultVehicle() {
    return {
      id: null, vehicleNo: '', plateNo: '', vehicleBrand: '', vehicleType: '小轿车', useDeptName: '', useDeptCode: '',
      publicPrivateType: 'PUBLIC', vehicleStatus: 'IDLE', status: 'ENABLE', parkingLocation: '',
      oilCardId: null, oilCardNo: '', oilCardOwner: '', oilCardHolder: '',
      registeredCompany: '', registerDate: '', recordDate: '', annualInspectionExpireDate: '', inspectionSpecial: '无',
      inspectionRemindEnabled: true, compulsoryInsuranceCompany: '', compulsoryInsuranceExpireDate: '',
      commercialInsuranceCompany: '', commercialInsuranceExpireDate: '', insuranceRemindEnabled: true,
      currentUserName: '', remark: '', attachmentUrls: '', createTime: '', creator: '', updateTime: '', updater: ''
    };
  }

  function openVehicleForm(mode, id) {
    var isNew = mode === 'new';
    var isView = mode === 'view';
    var rec = isNew ? defaultVehicle() : byId(DB.vehicles, id);
    if (!rec) return;
    if (!isNew && !rec.oilCardId && rec.oilCardNo) {
      var boundCard = findCardByNo(rec.oilCardNo);
      if (boundCard) rec.oilCardId = boundCard.id;
    }
    var title = isNew ? '新增车辆' : (isView ? '车辆详情' : '编辑车辆');

    var cardList = DB.cards.filter(function (c) { return c.status !== 'Cancelled'; }).map(function (c) {
      return { value: c.id, label: c.cardNo + '（余额 ' + money(c.balance) + '）' };
    });
    if (rec.oilCardNo && !cardList.some(function (x) { return String(x.value) === String(rec.oilCardId); })) {
      var bound = findCardByNo(rec.oilCardNo);
      if (bound) cardList.unshift({ value: bound.id, label: bound.cardNo + '（余额 ' + money(bound.balance) + '）' });
    }

    var h = '<div class="vm-sec">基本信息</div><div class="form-grid">';
    h += field('车辆编号', inputHtml('vVehicleNo', rec.vehicleNo, { ph: '保存后自动生成', disabled: true }));
    h += field('车牌号', inputHtml('vPlateNo', rec.plateNo, { ph: '请输入车牌号', disabled: isView }), { req: true });
    h += field('车辆品牌', inputHtml('vVehicleBrand', rec.vehicleBrand, { ph: '请输入车辆品牌', disabled: isView }));
    h += field('车型', selectHtml('vVehicleType', rec.vehicleType || '小轿车', modelOptions(), { ph: '请选择车型', disabled: isView }), { req: true });
    h += field('车辆使用部门', selectHtml('vUseDept', rec.useDeptName, deptOptions(), { ph: '请选择使用部门', disabled: isView }), { req: true });
    h += field('车辆类型', selectHtml('vType', rec.publicPrivateType, optsOf('vehicleType'), { ph: '请选择', disabled: isView }), { req: true });
    h += field('车辆状态', selectHtml('vStatus', rec.vehicleStatus, optsOf('vehicleStatus'), { ph: '请选择', disabled: isView }), { req: true });
    if (isView) {
      h += field('启停状态', selectHtml('vEnable', rec.status, optsOf('enableStatus'), { ph: '请选择', disabled: true }));
      h += field('当前使用人', inputHtml('vCurrentUser', rec.currentUserName, { ph: '暂无', disabled: true }));
    }
    h += field('车辆停放位置', inputHtml('vParking', rec.parkingLocation, { ph: '请输入车辆停放位置', disabled: isView }));
    h += '</div>';

    h += '<div class="vm-sec">油卡信息</div><div class="form-grid">';
    h += field('绑定油卡', selectHtml('vOilCard', rec.oilCardId, cardList, { ph: '请选择绑定油卡', disabled: isView }));
    h += field('油卡归属部门', inputHtml('vCardOwner', rec.oilCardOwner, { ph: '选择油卡后自动带出', disabled: true }));
    h += field('油卡持卡人', inputHtml('vCardHolder', rec.oilCardHolder, { ph: '选择油卡后自动带出', disabled: true }));
    h += '</div>';

    h += '<div class="vm-sec">证照与保险</div><div class="form-grid">';
    h += field('行驶证注册公司', inputHtml('vRegCompany', rec.registeredCompany, { ph: '请输入行驶证注册公司', disabled: isView }));
    h += field('注册日期', inputHtml('vRegisterDate', rec.registerDate, { type: 'date', disabled: isView }));
    h += field('登记日期', inputHtml('vRecordDate', rec.recordDate, { type: 'date', disabled: isView }));
    h += field('年检到期', inputHtml('vAnnualDate', rec.annualInspectionExpireDate, { type: 'date', disabled: isView }));
    h += field('年检特殊情形', selectHtml('vInspectionSpecial', rec.inspectionSpecial || '无', specialOptions(), { ph: '无', disabled: isView }) +
      '<div class="hint" style="margin-top:4px">伤人事故、非法改装、营转非等情形不适用优化检验周期</div>');
    h += field('交强险公司', inputHtml('vCompulsoryCompany', rec.compulsoryInsuranceCompany, { ph: '请输入交强险公司', disabled: isView }));
    h += field('交强险到期', inputHtml('vCompulsoryDate', rec.compulsoryInsuranceExpireDate, { type: 'date', disabled: isView }));
    h += field('商业险公司', inputHtml('vCommercialCompany', rec.commercialInsuranceCompany, { ph: '请输入商业险公司', disabled: isView }));
    h += field('商业险到期', inputHtml('vCommercialDate', rec.commercialInsuranceExpireDate, { type: 'date', disabled: isView }));
    h += field('到期提醒', '<div class="vm-checkline">' +
      '<label><input type="checkbox" id="vInsuranceRemind"' + (rec.insuranceRemindEnabled !== false ? ' checked' : '') + (isView ? ' disabled' : '') + '>车险到期提醒</label>' +
      '<label><input type="checkbox" id="vInspectionRemind"' + (rec.inspectionRemindEnabled !== false ? ' checked' : '') + (isView ? ' disabled' : '') + '>年检到期提醒</label></div>');
    h += '</div>';

    h += '<div class="vm-sec">备注与附件</div><div class="form-grid">';
    h += field('备注', textareaHtml('vRemark', rec.remark, { ph: '请输入备注信息', disabled: isView, rows: 2 }), { full: true });
    h += field('附件', uploadHtml('vAttach', rec.attachmentUrls, isView), { full: true });
    h += '</div>';

    var footer = '<button class="btn" data-close="1">' + (isView ? '关闭' : '取消') + '</button>' +
      (isView ? '' : '<button class="btn btn-primary" id="vmSave">保存</button>');

    openForm({
      title: title, width: '1040px', html: h, footer: footer,
      onMount: function (root, close) {
        var attach = bindUpload(root, 'vAttach', rec.attachmentUrls, isView);
        var cardSel = root.querySelector('#vOilCard');
        function applyCard() {
          var c = cardSel.value ? byId(DB.cards, cardSel.value) : null;
          root.querySelector('#vCardOwner').value = c ? c.departmentName : '';
          root.querySelector('#vCardHolder').value = c ? c.keeperUserName : '';
        }
        if (cardSel) cardSel.onchange = applyCard;

        if (isView) return;
        root.querySelector('#vmSave').onclick = function () {
          var plate = v(root, 'vPlateNo').trim();
          var dept = v(root, 'vUseDept');
          var model = v(root, 'vVehicleType');
          var type = v(root, 'vType');
          var status = v(root, 'vStatus');
          if (!plate) { toast('请填写车牌号'); root.querySelector('#vPlateNo').focus(); return; }
          if (!model) { toast('请选择车型'); return; }
          if (!dept) { toast('请选择车辆使用部门'); return; }
          if (!type) { toast('请选择车辆类型'); return; }
          if (!status) { toast('请选择车辆状态'); return; }
          var dup = DB.vehicles.some(function (x) { return x.plateNo === plate && (!rec.id || Number(x.id) !== Number(rec.id)); });
          if (dup) { toast('车牌号「' + plate + '」已存在'); return; }

          var card = cardSel.value ? byId(DB.cards, cardSel.value) : null;
          var obj;
          if (isNew) {
            obj = defaultVehicle();
            obj.id = nextId(DB.vehicles);
            obj.vehicleNo = nextVehicleNo();
            obj.createTime = nowStr();
            obj.creator = CURRENT_USER;
            DB.vehicles.unshift(obj);
          } else {
            obj = rec;
          }
          obj.plateNo = plate;
          obj.vehicleBrand = v(root, 'vVehicleBrand').trim();
          obj.vehicleType = model;
          obj.useDeptName = dept;
          obj.publicPrivateType = type;
          obj.vehicleStatus = status;
          obj.parkingLocation = v(root, 'vParking').trim();
          obj.oilCardId = card ? card.id : null;
          obj.oilCardNo = card ? card.cardNo : '';
          obj.oilCardOwner = card ? card.departmentName : '';
          obj.oilCardHolder = card ? card.keeperUserName : '';
          obj.registeredCompany = v(root, 'vRegCompany').trim();
          obj.registerDate = v(root, 'vRegisterDate');
          obj.recordDate = v(root, 'vRecordDate');
          obj.annualInspectionExpireDate = v(root, 'vAnnualDate');
          obj.inspectionSpecial = v(root, 'vInspectionSpecial') || '无';
          obj.inspectionRemindEnabled = root.querySelector('#vInspectionRemind').checked;
          obj.compulsoryInsuranceCompany = v(root, 'vCompulsoryCompany').trim();
          obj.compulsoryInsuranceExpireDate = v(root, 'vCompulsoryDate');
          obj.commercialInsuranceCompany = v(root, 'vCommercialCompany').trim();
          obj.commercialInsuranceExpireDate = v(root, 'vCommercialDate');
          obj.insuranceRemindEnabled = root.querySelector('#vInsuranceRemind').checked;
          obj.remark = v(root, 'vRemark').trim();
          obj.attachmentUrls = attach.get();
          obj.updateTime = nowStr();
          obj.updater = CURRENT_USER;

          if (card) {
            card.bindVehicleId = obj.id;
            card.plateNo = plate;
          }
          saveDB();
          close();
          renderTable();
          toast(isNew ? '车辆已新增' : '车辆信息已保存');
        };
      }
    });
  }

  /* ---------------- 加油记录表单 ---------------- */
  function latestFuel(vehicleId, excludeId) {
    var arr = DB.fuels.filter(function (f) {
      return Number(f.vehicleId) === Number(vehicleId) && Number(f.id) !== Number(excludeId);
    });
    arr.sort(function (a, b) { return (b.fuelDate + '-' + pad(b.id)) < (a.fuelDate + '-' + pad(a.id)) ? -1 : 1; });
    return arr[0] || null;
  }

  function openFuelForm(mode, id, presetVehicleId) {
    var isNew = mode === 'new';
    var isView = mode === 'view';
    var rec = isNew ? {
      id: null, vehicleId: presetVehicleId || null, plateNo: '', fuelDate: today(), fuelPerson: CURRENT_USER,
      fuelMethod: '油卡', oilCardNo: '', lastMileage: 0, currentMileage: 0, fuelAmount: 0,
      estimatedConsumption: 0, ureaAmount: 0, attachmentUrls: '', remark: '', lastFuelDate: '', lastFuelAmount: 0
    } : byId(DB.fuels, id);
    if (!rec) return;
    if (isNew) {
      var pv = presetVehicleId ? byId(DB.vehicles, presetVehicleId) : null;
      if (pv) rec.plateNo = pv.plateNo;
    }
    var title = isNew ? '新增加油记录' : (isView ? '加油记录详情' : '编辑加油记录');

    var vehicleOpts = DB.vehicles.map(function (x) { return { value: x.id, label: x.plateNo + '（' + x.useDeptName + '）' }; });
    var cardOpts = DB.cards.filter(function (c) { return c.status !== 'Cancelled'; }).map(function (c) {
      return { value: c.cardNo, label: c.cardNo };
    });
    var vehicleId = rec.vehicleId;
    if (!vehicleId && rec.plateNo) {
      var fv = findVehicleByPlate(rec.plateNo);
      if (fv) vehicleId = fv.id;
    }

    var h = '<div class="form-grid cols2">';
    h += field('车牌号', selectHtml('fVehicle', vehicleId, vehicleOpts, { ph: '请选择车牌号', disabled: isView }), { req: true });
    h += field('加油人员', inputHtml('fPerson', rec.fuelPerson, { ph: '请输入加油人员', disabled: isView }));
    h += field('加油方式', selectHtml('fMethod', rec.fuelMethod || '油卡', [{ value: '油卡', label: '油卡' }, { value: '现金', label: '现金' }], { ph: '请选择加油方式', disabled: isView }), { req: true });
    h += field('油卡号', selectHtml('fCard', rec.oilCardNo, cardOpts, { ph: '请选择油卡号', disabled: isView }), { req: true });
    h += field('上次加油日期', inputHtml('fLastDate', rec.lastFuelDate, { ph: '自动获取', disabled: true }));
    h += field('本次加油日期', inputHtml('fDate', rec.fuelDate, { type: 'date', disabled: isView }), { req: true });
    h += field('已有里程', unit(inputHtml('fLastMileage', rec.lastMileage, { type: 'number', step: '0.01', disabled: isView }), '公里'), { req: true });
    h += field('现在里程', unit(inputHtml('fCurrentMileage', rec.currentMileage, { type: 'number', step: '0.01', disabled: isView }), '公里'), { req: true });
    h += field('上次加油金额', unit(inputHtml('fLastAmount', rec.lastFuelAmount, { ph: '自动获取', disabled: true }), '元'));
    h += field('本次加油金额', unit(inputHtml('fAmount', rec.fuelAmount, { type: 'number', step: '0.01', disabled: isView }), '元'), { req: true });
    h += field('每公里油费', unit(inputHtml('fPer', rec.estimatedConsumption, { disabled: true }), '元/公里'));
    h += field('尿素金额', unit(inputHtml('fUrea', rec.ureaAmount, { type: 'number', step: '0.01', disabled: isView }), '元'));
    h += field('图片/附件', uploadHtml('fAttach', rec.attachmentUrls, isView), { full: true });
    h += field('备注', textareaHtml('fRemark', rec.remark, { ph: '请输入备注信息', disabled: isView, rows: 2 }), { full: true });
    h += '</div>';

    var footer = '<button class="btn" data-close="1">' + (isView ? '关闭' : '取消') + '</button>' +
      (isView ? '' : '<button class="btn btn-primary" id="vmSave">保存</button>');

    openForm({
      title: title, width: '780px', html: h, footer: footer,
      onMount: function (root, close) {
        var attach = bindUpload(root, 'fAttach', rec.attachmentUrls, isView);
        if (isView) return;

        var vehicleSel = root.querySelector('#fVehicle');
        var methodSel = root.querySelector('#fMethod');
        var cardSel = root.querySelector('#fCard');

        function calc() {
          var diff = nv(root, 'fCurrentMileage') - nv(root, 'fLastMileage');
          var per = diff > 0 ? nv(root, 'fAmount') / diff : 0;
          root.querySelector('#fPer').value = per.toFixed(2);
        }
        function syncMethod() {
          var cash = methodSel.value === '现金';
          cardSel.disabled = cash;
          if (cash) cardSel.value = '';
        }
        function syncVehicle() {
          var vehicle = vehicleSel.value ? byId(DB.vehicles, vehicleSel.value) : null;
          var last = vehicle ? latestFuel(vehicle.id, rec.id) : null;
          root.querySelector('#fLastDate').value = last ? last.fuelDate : '';
          root.querySelector('#fLastMileage').value = last ? last.lastMileage : 0;
          root.querySelector('#fLastAmount').value = last ? last.lastFuelAmount : 0;
          if (vehicle) {
            if (last && last.currentMileage) root.querySelector('#fLastMileage').value = last.currentMileage;
            if (last && last.fuelAmount) root.querySelector('#fLastAmount').value = last.fuelAmount;
            var no = vehicle.oilCardNo || '';
            var exists = Array.prototype.some.call(cardSel.options, function (o) { return o.value === no; });
            cardSel.value = exists ? no : '';
          }
          calc();
        }
        vehicleSel.onchange = syncVehicle;
        methodSel.onchange = syncMethod;
        ['fLastMileage', 'fCurrentMileage', 'fAmount'].forEach(function (k) {
          root.querySelector('#' + k).addEventListener('input', calc);
        });
        syncMethod();
        if (isNew) syncVehicle(); else calc();

        root.querySelector('#vmSave').onclick = function () {
          var vehicle = vehicleSel.value ? byId(DB.vehicles, vehicleSel.value) : null;
          var date = v(root, 'fDate');
          if (!vehicle) { toast('请选择车牌号'); return; }
          if (!date) { toast('请选择本次加油日期'); return; }
          if (methodSel.value === '油卡' && !cardSel.value) { toast('请选择油卡号'); return; }
          var diff = nv(root, 'fCurrentMileage') - nv(root, 'fLastMileage');
          var per = diff > 0 ? nv(root, 'fAmount') / diff : 0;

          var obj;
          if (isNew) {
            obj = {};
            obj.id = nextId(DB.fuels);
            obj.createTime = nowStr();
            DB.fuels.unshift(obj);
          } else {
            obj = rec;
          }
          obj.vehicleId = vehicle.id;
          obj.plateNo = vehicle.plateNo;
          obj.fuelDate = date;
          obj.fuelPerson = v(root, 'fPerson').trim();
          obj.fuelMethod = methodSel.value;
          obj.oilCardNo = methodSel.value === '现金' ? '' : cardSel.value;
          obj.lastMileage = nv(root, 'fLastMileage');
          obj.currentMileage = nv(root, 'fCurrentMileage');
          obj.fuelAmount = nv(root, 'fAmount');
          obj.estimatedConsumption = Number(per.toFixed(2));
          obj.ureaAmount = nv(root, 'fUrea');
          obj.lastFuelDate = v(root, 'fLastDate');
          obj.lastFuelAmount = nv(root, 'fLastAmount');
          obj.attachmentUrls = attach.get();
          obj.remark = v(root, 'fRemark').trim();
          saveDB();
          close();
          renderTable();
          toast(isNew ? '加油记录已新增' : '加油记录已保存');
        };
      }
    });
  }

  /* ---------------- 油卡管理表单 ---------------- */
  function openCardForm(mode, id) {
    var isNew = mode === 'new';
    var isView = mode === 'view';
    var rec = isNew ? {
      id: null, cardNo: '', cardType: 'Main', provider: 'PetroChina', bindVehicleId: null, plateNo: '',
      departmentName: '', keeperUserName: '', balance: 0, password: '123456', status: 'Active',
      issueDate: today(), expireDate: '', remark: ''
    } : byId(DB.cards, id);
    if (!rec) return;
    var title = isNew ? '新增油卡' : (isView ? '查看油卡' : '编辑油卡');
    var vehicleOpts = DB.vehicles.map(function (x) { return { value: x.id, label: x.plateNo }; });

    var h = '<div class="form-grid cols2">';
    h += field('油卡卡号', inputHtml('cNo', rec.cardNo, { ph: '请输入油卡卡号', disabled: isView || !isNew }), { req: true });
    h += field('卡片类型', selectHtml('cType', rec.cardType, optsOf('cardType'), { ph: '请选择卡片类型', disabled: isView }), { req: true });
    h += field('发卡运营商', selectHtml('cProvider', rec.provider, optsOf('provider'), { ph: '请选择发卡运营商', disabled: isView }), { req: true });
    h += field('绑定车辆', selectHtml('cVehicle', rec.bindVehicleId, vehicleOpts, { ph: '请选择绑定车辆', disabled: isView }));
    h += field('归属部门', selectHtml('cDept', rec.departmentName, deptOptions(), { ph: '请选择归属部门', disabled: isView }), { req: true });
    h += field('保管人', inputHtml('cKeeper', rec.keeperUserName, { ph: '请输入保管人', disabled: isView }), { req: true });
    h += field('当前余额', unit(inputHtml('cBalance', Number(rec.balance || 0).toFixed(2), { type: 'number', step: '0.01', disabled: isView }), '元'), { req: true });
    h += field('密码', inputHtml('cPassword', rec.password, { type: 'password', ph: '请输入油卡密码', disabled: isView }), { req: true });
    h += field('发卡日期', inputHtml('cIssueDate', rec.issueDate, { type: 'date', disabled: isView }), { req: true });
    h += field('有效期', inputHtml('cExpireDate', rec.expireDate, { type: 'date', disabled: isView }));
    h += field('备注', textareaHtml('cRemark', rec.remark, { ph: '请输入备注信息', disabled: isView, rows: 2 }), { full: true });
    h += '</div>';

    var footer = '<button class="btn" data-close="1">' + (isView ? '关闭' : '取消') + '</button>' +
      (isView ? '' : '<button class="btn btn-primary" id="vmSave">保存</button>');

    openForm({
      title: title, width: '760px', html: h, footer: footer,
      onMount: function (root, close) {
        if (isView) return;
        root.querySelector('#vmSave').onclick = function () {
          var no = v(root, 'cNo').trim();
          var dept = v(root, 'cDept');
          var keeper = v(root, 'cKeeper').trim();
          var issue = v(root, 'cIssueDate');
          if (!no) { toast('请填写油卡卡号'); return; }
          if (!v(root, 'cType')) { toast('请选择卡片类型'); return; }
          if (!v(root, 'cProvider')) { toast('请选择发卡运营商'); return; }
          if (!dept) { toast('请选择归属部门'); return; }
          if (!keeper) { toast('请填写保管人'); return; }
          if (!issue) { toast('请选择发卡日期'); return; }
          var dup = DB.cards.some(function (x) { return x.cardNo === no && (!rec.id || Number(x.id) !== Number(rec.id)); });
          if (dup) { toast('油卡卡号「' + no + '」已存在'); return; }

          var obj;
          if (isNew) {
            obj = {};
            obj.id = nextId(DB.cards);
            obj.status = 'Active';
            obj.createTime = nowStr();
            DB.cards.unshift(obj);
          } else {
            obj = rec;
          }
          obj.cardNo = no;
          obj.cardType = v(root, 'cType');
          obj.provider = v(root, 'cProvider');
          obj.bindVehicleId = v(root, 'cVehicle') ? Number(v(root, 'cVehicle')) : null;
          obj.plateNo = '';
          if (obj.bindVehicleId) {
            var veh = byId(DB.vehicles, obj.bindVehicleId);
            obj.plateNo = veh ? veh.plateNo : '';
          }
          obj.departmentName = dept;
          obj.keeperUserName = keeper;
          obj.balance = nv(root, 'cBalance');
          obj.password = v(root, 'cPassword') || '123456';
          obj.issueDate = issue;
          obj.expireDate = v(root, 'cExpireDate');
          obj.remark = v(root, 'cRemark').trim();

          DB.vehicles.forEach(function (x) {
            if (Number(x.oilCardId) === Number(obj.id) && Number(x.id) !== Number(obj.bindVehicleId)) {
              x.oilCardId = null; x.oilCardNo = ''; x.oilCardOwner = ''; x.oilCardHolder = '';
            }
          });
          if (obj.bindVehicleId) {
            var veh2 = byId(DB.vehicles, obj.bindVehicleId);
            if (veh2) {
              veh2.oilCardId = obj.id;
              veh2.oilCardNo = obj.cardNo;
              veh2.oilCardOwner = obj.departmentName;
              veh2.oilCardHolder = obj.keeperUserName;
            }
          }
          saveDB();
          close();
          renderTable();
          toast(isNew ? '油卡已新增' : '油卡信息已保存');
        };
      }
    });
  }

  /* ---------------- 充值记录表单 ---------------- */
  function openRechargeForm(mode, id, presetCardId) {
    var isNew = mode === 'new';
    var isView = mode === 'view';
    var rec = isNew ? {
      id: null, cardId: presetCardId || null, cardNo: '', rechargeTime: today(), paymentMethod: 'PrimaryCardTransfer',
      originalBalance: 0, rechargeAmount: 0, voucherNo: '', voucherImage: '', operatorName: CURRENT_USER,
      status: 'APPROVED', remark: ''
    } : byId(DB.recharges, id);
    if (!rec) return;
    if (isNew && presetCardId) {
      var pc = byId(DB.cards, presetCardId);
      if (pc) { rec.cardNo = pc.cardNo; rec.originalBalance = pc.balance; }
    }
    var title = isNew ? '油卡充值' : '充值记录详情';
    var cardOpts = DB.cards.filter(function (c) { return c.status === 'Active'; }).map(function (c) {
      return { value: c.id, label: c.cardNo + '（' + (c.plateNo || c.departmentName) + '）' };
    });
    var cardId = rec.cardId;
    if (!cardId && rec.cardNo) {
      var fc = findCardByNo(rec.cardNo);
      if (fc) cardId = fc.id;
    }

    var h = '<div class="form-grid cols2">';
    h += field('油卡', selectHtml('rCard', cardId, cardOpts, { ph: '请选择油卡', disabled: isView || !isNew }), { req: true });
    h += field('绑定车辆', inputHtml('rVehicle', '', { ph: '选择油卡后自动带出', disabled: true }));
    h += field('充值时间', inputHtml('rTime', rec.rechargeTime, { type: 'date', disabled: isView }), { req: true });
    h += field('支付方式', selectHtml('rPay', rec.paymentMethod, optsOf('payMethod'), { ph: '请选择支付方式', disabled: isView }), { req: true });
    h += field('原余额', unit(inputHtml('rOld', Number(rec.originalBalance || 0).toFixed(2), { disabled: true }), '元'));
    h += field('充值金额', unit(inputHtml('rAmount', Number(rec.rechargeAmount || 0).toFixed(2), { type: 'number', step: '0.01', disabled: isView }), '元'), { req: true });
    h += field('充值后余额', unit(inputHtml('rNew', (Number(rec.originalBalance || 0) + Number(rec.rechargeAmount || 0)).toFixed(2), { disabled: true }), '元'));
    h += field('交易流水号', inputHtml('rVoucher', rec.voucherNo, { ph: '请输入交易流水号', disabled: isView }));
    h += field('充值凭证', uploadHtml('rAttach', rec.voucherImage, isView), { full: true });
    h += field('备注', textareaHtml('rRemark', rec.remark, { ph: '请输入备注信息', disabled: isView, rows: 2 }), { full: true });
    h += '</div>';

    var footer = '<button class="btn" data-close="1">' + (isView ? '关闭' : '取消') + '</button>' +
      (isView ? '' : '<button class="btn btn-primary" id="vmSave">保存</button>');

    openForm({
      title: title, width: '760px', html: h, footer: footer,
      onMount: function (root, close) {
        var attach = bindUpload(root, 'rAttach', rec.voucherImage, isView);
        if (isView) return;
        var cardSel = root.querySelector('#rCard');
        var amount = root.querySelector('#rAmount');
        function syncCard() {
          var c = cardSel.value ? byId(DB.cards, cardSel.value) : null;
          root.querySelector('#rVehicle').value = c ? (c.plateNo || '-') : '';
          root.querySelector('#rOld').value = c ? Number(c.balance).toFixed(2) : '0.00';
          calc();
        }
        function calc() {
          var old = nv(root, 'rOld');
          var add = nv(root, 'rAmount');
          root.querySelector('#rNew').value = (old + add).toFixed(2);
        }
        cardSel.onchange = syncCard;
        amount.addEventListener('input', calc);
        syncCard();

        root.querySelector('#vmSave').onclick = function () {
          var c = cardSel.value ? byId(DB.cards, cardSel.value) : null;
          var time = v(root, 'rTime');
          var pay = v(root, 'rPay');
          var add = nv(root, 'rAmount');
          if (!c) { toast('请选择油卡'); return; }
          if (!time) { toast('请选择充值时间'); return; }
          if (!pay) { toast('请选择支付方式'); return; }
          if (add <= 0) { toast('充值金额必须大于 0'); return; }
          var rec2 = {
            id: nextId(DB.recharges), cardId: c.id, cardNo: c.cardNo, rechargeAmount: add,
            rechargeTime: time, paymentMethod: pay, voucherNo: v(root, 'rVoucher').trim(),
            voucherImage: attach.get(), operatorName: CURRENT_USER, originalBalance: Number(c.balance),
            status: 'APPROVED', remark: v(root, 'rRemark').trim(), createTime: nowStr()
          };
          DB.recharges.unshift(rec2);
          c.balance = Number((Number(c.balance) + add).toFixed(2));
          saveDB();
          close();
          renderTable();
          toast('充值成功，油卡余额已更新为 ' + money(c.balance) + ' 元');
        };
      }
    });
  }

  /* ---------------- 出险记录表单 ---------------- */
  function openAccidentForm(mode, id) {
    var isNew = mode === 'new';
    var isView = mode === 'view';
    var rec = isNew ? {
      id: null, plateNo: '', accidentTime: '', accidentLocation: '', accidentLevel: '一般', userName: '',
      insuranceCompany: '', insurancePhone: '', reportNo: '', dealStatus: '待处理', repairCost: 0,
      remark: '', attachmentUrls: ''
    } : byId(DB.accidents, id);
    if (!rec) return;
    var title = isNew ? '新增出险记录' : (isView ? '出险记录详情' : '编辑出险记录');

    var h = '<div class="form-grid cols2">';
    h += field('车牌号', selectHtml('aPlate', rec.plateNo, plateOptions(), { ph: '请选择车牌号', disabled: isView }), { req: true });
    h += field('出险时间', inputHtml('aTime', toLocalInput(rec.accidentTime), { type: 'datetime-local', disabled: isView }));
    h += field('事故地点', inputHtml('aLocation', rec.accidentLocation, { ph: '请输入事故地点', disabled: isView }));
    h += field('事故等级', selectHtml('aLevel', rec.accidentLevel, DICTS.accidentLevel.map(function (x) { return { value: x, label: x }; }), { ph: '请选择事故等级', disabled: isView }));
    h += field('使用人员', selectHtml('aUser', rec.userName, USERS.map(function (x) { return { value: x, label: x }; }), { ph: '请选择使用人员', disabled: isView }));
    h += field('处理状态', selectHtml('aStatus', rec.dealStatus, DICTS.accidentStatus.map(function (x) { return { value: x, label: x }; }), { ph: '请选择处理状态', disabled: isView }), { req: true });
    h += field('保险公司', inputHtml('aCompany', rec.insuranceCompany, { ph: '请输入保险公司', disabled: isView }));
    h += field('保险电话', inputHtml('aPhone', rec.insurancePhone, { ph: '请输入保险电话', disabled: isView }));
    h += field('保险报案号', inputHtml('aReport', rec.reportNo, { ph: '请输入保险报案号', disabled: isView }));
    h += field('维修费用', unit(inputHtml('aCost', rec.repairCost, { type: 'number', step: '0.01', disabled: isView }), '元'));
    h += field('备注', textareaHtml('aRemark', rec.remark, { ph: '请输入备注信息', disabled: isView, rows: 2 }), { full: true });
    h += field('附件', uploadHtml('aAttach', rec.attachmentUrls, isView), { full: true });
    h += '</div>';

    var footer = '<button class="btn" data-close="1">' + (isView ? '关闭' : '取消') + '</button>' +
      (isView ? '' : '<button class="btn btn-primary" id="vmSave">确定</button>');

    openForm({
      title: title, width: '800px', html: h, footer: footer,
      onMount: function (root, close) {
        var attach = bindUpload(root, 'aAttach', rec.attachmentUrls, isView);
        if (isView) return;
        root.querySelector('#vmSave').onclick = function () {
          var plate = v(root, 'aPlate');
          var status = v(root, 'aStatus');
          if (!plate) { toast('请选择车牌号'); return; }
          if (!status) { toast('请选择处理状态'); return; }
          var obj;
          if (isNew) { obj = {}; obj.id = nextId(DB.accidents); DB.accidents.unshift(obj); }
          else obj = rec;
          obj.plateNo = plate;
          obj.accidentTime = fromLocalInput(v(root, 'aTime'));
          obj.accidentLocation = v(root, 'aLocation').trim();
          obj.accidentLevel = v(root, 'aLevel');
          obj.userName = v(root, 'aUser');
          obj.insuranceCompany = v(root, 'aCompany').trim();
          obj.insurancePhone = v(root, 'aPhone').trim();
          obj.reportNo = v(root, 'aReport').trim();
          obj.dealStatus = status;
          obj.repairCost = nv(root, 'aCost');
          obj.remark = v(root, 'aRemark').trim();
          obj.attachmentUrls = attach.get();
          saveDB();
          close();
          renderTable();
          toast(isNew ? '出险记录已新增' : '出险记录已保存');
        };
      }
    });
  }

  /* ---------------- 违章记录表单 ---------------- */
  function openViolationForm(mode, id) {
    var isNew = mode === 'new';
    var isView = mode === 'view';
    var rec = isNew ? {
      id: null, plateNo: '', violationDate: today(), violationCode: '', violationItem: '', userName: '',
      fineAmount: 0, points: 0, handleDept: '郴州市公安局交警支队', dealStatus: '未处理',
      appealStatus: '未申诉', appealRemark: '', remark: '', attachmentUrls: ''
    } : byId(DB.violations, id);
    if (!rec) return;
    var title = isNew ? '新增违章记录' : (isView ? '违章记录详情' : '编辑违章记录');

    var h = '<div class="form-grid cols2">';
    h += field('车牌号', selectHtml('wPlate', rec.plateNo, plateOptions(), { ph: '请选择车牌号', disabled: isView }), { req: true });
    h += field('违章日期', inputHtml('wDate', rec.violationDate, { type: 'date', disabled: isView }));
    h += field('违章代码', inputHtml('wCode', rec.violationCode, { ph: '请输入违章代码', disabled: isView }));
    h += field('使用人', selectHtml('wUser', rec.userName, USERS.map(function (x) { return { value: x, label: x }; }), { ph: '请选择使用人', disabled: isView }));
    h += field('罚款金额', unit(inputHtml('wFine', rec.fineAmount, { type: 'number', step: '0.01', disabled: isView }), '元'));
    h += field('扣分', unit(inputHtml('wPoints', rec.points, { type: 'number', step: '1', disabled: isView }), '分'));
    h += field('处理部门', inputHtml('wDept', rec.handleDept, { ph: '请输入处理部门', disabled: isView }));
    h += field('处理状态', selectHtml('wStatus', rec.dealStatus, DICTS.violationStatus.map(function (x) { return { value: x, label: x }; }), { ph: '请选择处理状态', disabled: isView }));
    h += field('申诉状态', selectHtml('wAppeal', rec.appealStatus, DICTS.appealStatus.map(function (x) { return { value: x, label: x }; }), { ph: '请选择申诉状态', disabled: isView }));
    h += field('违章事项', textareaHtml('wItem', rec.violationItem, { ph: '请输入违章事项', disabled: isView, rows: 2 }), { full: true });
    h += field('申诉备注', textareaHtml('wAppealRemark', rec.appealRemark, { ph: '请输入申诉备注', disabled: isView, rows: 2 }), { full: true });
    h += field('备注', textareaHtml('wRemark', rec.remark, { ph: '请输入备注信息', disabled: isView, rows: 2 }), { full: true });
    h += field('附件', uploadHtml('wAttach', rec.attachmentUrls, isView), { full: true });
    h += '</div>';

    var footer = '<button class="btn" data-close="1">' + (isView ? '关闭' : '取消') + '</button>' +
      (isView ? '' : '<button class="btn btn-primary" id="vmSave">确定</button>');

    openForm({
      title: title, width: '820px', html: h, footer: footer,
      onMount: function (root, close) {
        var attach = bindUpload(root, 'wAttach', rec.attachmentUrls, isView);
        if (isView) return;
        root.querySelector('#vmSave').onclick = function () {
          var plate = v(root, 'wPlate');
          if (!plate) { toast('请选择车牌号'); return; }
          var obj;
          if (isNew) { obj = {}; obj.id = nextId(DB.violations); DB.violations.unshift(obj); }
          else obj = rec;
          obj.plateNo = plate;
          obj.violationDate = v(root, 'wDate');
          obj.violationCode = v(root, 'wCode').trim();
          obj.violationItem = v(root, 'wItem').trim();
          obj.userName = v(root, 'wUser');
          obj.fineAmount = nv(root, 'wFine');
          obj.points = nv(root, 'wPoints');
          obj.handleDept = v(root, 'wDept').trim();
          obj.dealStatus = v(root, 'wStatus');
          obj.appealStatus = v(root, 'wAppeal');
          obj.appealRemark = v(root, 'wAppealRemark').trim();
          obj.remark = v(root, 'wRemark').trim();
          obj.attachmentUrls = attach.get();
          saveDB();
          close();
          renderTable();
          toast(isNew ? '违章记录已新增' : '违章记录已保存');
        };
      }
    });
  }

  /* ---------------- 年检记录表单 ---------------- */
  function nextYearMinusDay(start) {
    var d = parseDate(start);
    if (!d) return '';
    d.setFullYear(d.getFullYear() + 1);
    d.setDate(d.getDate() - 1);
    return fmtDate(d);
  }
  function syncVehicleInspection(vehicleId, clearIfEmpty) {
    var veh = byId(DB.vehicles, vehicleId);
    if (!veh) return;
    var list = DB.inspections.filter(function (r) {
      return Number(r.vehicleId) === Number(vehicleId) && r.nextInspectionDate && (r.result === '合格' || r.result === '复检合格');
    });
    list.sort(function (a, b) {
      var ka = (a.nextInspectionDate || '') + ' ' + a.inspectionDate + ' ' + String(a.id).padStart(6, '0');
      var kb = (b.nextInspectionDate || '') + ' ' + b.inspectionDate + ' ' + String(b.id).padStart(6, '0');
      return kb < ka ? -1 : 1;
    });
    if (list.length) {
      veh.annualInspectionExpireDate = list[0].nextInspectionDate;
      veh.lastInspectionDate = list[0].inspectionDate;
    } else if (clearIfEmpty) {
      veh.annualInspectionExpireDate = '';
      veh.lastInspectionDate = '';
    }
  }
  function syncVehicleInsurance(vehicleId, type) {
    var veh = byId(DB.vehicles, vehicleId);
    if (!veh) return;
    var list = DB.insurances.filter(function (r) {
      return Number(r.vehicleId) === Number(vehicleId) && r.insuranceType === type && r.endDate;
    });
    list.sort(function (a, b) { return (b.endDate + ' ' + String(b.id).padStart(6, '0')) < (a.endDate + ' ' + String(a.id).padStart(6, '0')) ? -1 : 1; });
    if (type === '交强险') {
      veh.compulsoryInsuranceCompany = list.length ? list[0].company : '';
      veh.compulsoryInsuranceExpireDate = list.length ? list[0].endDate : '';
    } else {
      veh.commercialInsuranceCompany = list.length ? list[0].company : '';
      veh.commercialInsuranceExpireDate = list.length ? list[0].endDate : '';
    }
  }
  function openInspectionForm(mode, id, presetVehicleId) {
    var isNew = mode === 'new';
    var isView = mode === 'view';
    var rec = isNew ? {
      id: null, vehicleId: presetVehicleId || null, plateNo: '', vehicleType: '', inspectionDate: today(),
      inspectionType: '上线检验', station: '', result: '合格', nextInspectionDate: '', nextOnlineDate: '',
      mileage: 0, cost: 0, reportNo: '', operatorName: CURRENT_USER, remark: '', attachmentUrls: ''
    } : byId(DB.inspections, id);
    if (!rec) return;
    if (isNew && presetVehicleId) {
      var pv = byId(DB.vehicles, presetVehicleId);
      if (pv) { rec.plateNo = pv.plateNo; rec.vehicleType = pv.vehicleType || ''; }
    }
    if (!isNew && !rec.vehicleId) {
      var rv = findVehicleByPlate(rec.plateNo);
      if (rv) rec.vehicleId = rv.id;
    }
    var title = isNew ? '车辆年检登记' : (isView ? '年检记录详情' : '编辑年检记录');

    var h = '<div class="vm-sec">车辆信息</div><div class="form-grid">';
    h += field('车牌号', selectHtml('iVehicle', rec.vehicleId, DB.vehicles.map(function (x) { return { value: x.id, label: x.plateNo + '（' + (x.vehicleType || '未设置车型') + '）' }; }), { ph: '请选择车牌号', disabled: isView }), { req: true });
    h += field('车型', inputHtml('iModel', rec.vehicleType, { ph: '选择车辆后带出', disabled: true }));
    h += field('注册日期', inputHtml('iRegDate', '', { ph: '-', disabled: true }));
    h += field('当前年检到期', inputHtml('iCurrentDue', '', { ph: '-', disabled: true }));
    h += '</div>';

    h += '<div class="vm-sec">本次年检</div><div class="form-grid">';
    h += field('本次年检日期', inputHtml('iDate', rec.inspectionDate, { type: 'date', disabled: isView }), { req: true });
    h += field('年检类型', inputHtml('iType', rec.inspectionType, { ph: '自动判断', disabled: true }));
    h += field('检验结果', selectHtml('iResult', rec.result, ['合格', '不合格', '复检合格'].map(function (x) { return { value: x, label: x }; }), { ph: '请选择检验结果', disabled: isView }), { req: true });
    h += field('检测站', inputHtml('iStation', rec.station, { ph: '上线检验时填写检测站', disabled: isView }));
    h += field('报告编号', inputHtml('iReportNo', rec.reportNo, { ph: '请输入检验报告编号', disabled: isView }));
    h += field('本次里程', unit(inputHtml('iMileage', rec.mileage, { type: 'number', step: '1', disabled: isView }), '公里'));
    h += field('费用', unit(inputHtml('iCost', rec.cost, { type: 'number', step: '0.01', disabled: isView }), '元'));
    h += field('经办人', selectHtml('iOperator', rec.operatorName, USERS.map(function (x) { return { value: x, label: x }; }), { ph: '请选择经办人', disabled: isView }));
    h += '</div>';

    h += '<div class="vm-sec">下次年检</div><div class="form-grid">';
    h += field('下次年检日期', inputHtml('iNext', rec.nextInspectionDate, { ph: '自动计算', disabled: true }));
    h += field('下次上线检验日期', inputHtml('iNextOnline', rec.nextOnlineDate, { ph: '自动计算', disabled: true }));
    h += field('规则说明', '<div class="vm-rule-box" id="iRule">请选择车辆和本次年检日期</div>', { full: true });
    h += field('备注', textareaHtml('iRemark', rec.remark, { ph: '请输入备注信息', disabled: isView, rows: 2 }), { full: true });
    h += field('附件', uploadHtml('iAttach', rec.attachmentUrls, isView), { full: true });
    h += '</div>';

    var footer = '<button class="btn" data-close="1">' + (isView ? '关闭' : '取消') + '</button>' +
      (isView ? '' : '<button class="btn btn-primary" id="vmSave">确定</button>');

    openForm({
      title: title, width: '980px', html: h, footer: footer,
      onMount: function (root, close) {
        var attach = bindUpload(root, 'iAttach', rec.attachmentUrls, isView);
        var calcState = { next: '', nextOnline: '', type: '上线检验', eventLabel: '' };

        function syncInspection() {
          var veh = byId(DB.vehicles, root.querySelector('#iVehicle').value);
          if (!veh) {
            root.querySelector('#iModel').value = '';
            root.querySelector('#iRegDate').value = '';
            root.querySelector('#iCurrentDue').value = '';
            root.querySelector('#iType').value = '';
            root.querySelector('#iNext').value = '';
            root.querySelector('#iNextOnline').value = '';
            root.querySelector('#iRule').innerHTML = '<span class="warn">请选择车辆</span>';
            calcState = { next: '', nextOnline: '', type: '上线检验', eventLabel: '' };
            return;
          }
          root.querySelector('#iModel').value = veh.vehicleType || '未设置';
          root.querySelector('#iRegDate').value = veh.registerDate || veh.recordDate || '未填写';
          root.querySelector('#iCurrentDue').value = veh.annualInspectionExpireDate || '-';
          var date = v(root, 'iDate');
          var result = v(root, 'iResult');
          var calc = calcInspection(veh, date);
          var type = calc.event ? (calc.event.online ? '上线检验' : '免检标志') : '上线检验';
          root.querySelector('#iType').value = type;
          var qualified = result === '合格' || result === '复检合格';
          var next = qualified && calc.next ? calc.next.date : '';
          var nextOnline = qualified && calc.nextOnline ? calc.nextOnline.date : '';
          root.querySelector('#iNext').value = next || (qualified ? '无法计算' : '不合格不更新');
          root.querySelector('#iNextOnline').value = nextOnline || (qualified ? '无' : '不合格不更新');
          calcState = { next: next, nextOnline: nextOnline, type: type, eventLabel: calc.event ? calc.event.label : '' };
          var rule = '<b>适用规则：</b>' + esc(inspectionRuleText(veh));
          if (!veh.registerDate && !veh.recordDate) rule += '<br><span class="warn">该车未填写注册日期，无法按登记年份推算，请先在车辆编辑中补全。</span>';
          else if (calc.event) {
            rule += '<br><b>本次对应：</b>' + esc(calc.event.label) + '（' + esc(calc.event.date) + '）';
            if (calc.next) rule += '<br><b>下次年检：</b>' + esc(calc.next.date) + '（' + esc(calc.next.label) + '）';
            if (calc.nextOnline) rule += '<br><b>下次上线检验：</b>' + esc(calc.nextOnline.date);
          } else if (calc.beforeFirst && calc.next) {
            rule += '<br><b>本次为提前检验：</b>不计入法定检验周期，下次年检仍为 ' + esc(calc.next.date) + '（' + esc(calc.next.label) + '）';
            if (calc.nextOnline) rule += '<br><b>下次上线检验：</b>' + esc(calc.nextOnline.date);
          }
          if (!qualified) rule += '<br><span class="warn">检验结果不是“合格/复检合格”，不会更新车辆年检到期日期，请复检合格后重新登记。</span>';
          rule += '<br><span class="muted">可在检验有效期满前3个月内办理；逾期未检验不得上道路行驶。</span>';
          root.querySelector('#iRule').innerHTML = rule;
        }

        var plateSel = root.querySelector('#iVehicle');
        if (plateSel) plateSel.onchange = syncInspection;
        ['#iDate', '#iResult'].forEach(function (sel) {
          var el = root.querySelector(sel);
          if (el) { el.onchange = syncInspection; el.oninput = syncInspection; }
        });
        syncInspection();

        if (isView) return;
        root.querySelector('#vmSave').onclick = function () {
          var veh = byId(DB.vehicles, root.querySelector('#iVehicle').value);
          if (!veh) { toast('请选择车牌号'); return; }
          var date = v(root, 'iDate');
          if (!date) { toast('请选择本次年检日期'); return; }
          var result = v(root, 'iResult');
          if (!result) { toast('请选择检验结果'); return; }
          if (!veh.registerDate && !veh.recordDate) { toast('该车未填写注册日期，无法计算下次年检时间'); return; }
          if (calcState.type === '上线检验' && !v(root, 'iStation').trim()) { toast('上线检验请填写检测站'); return; }

          var obj;
          if (isNew) { obj = {}; obj.id = nextId(DB.inspections); obj.createTime = nowStr(); obj.creator = CURRENT_USER; DB.inspections.unshift(obj); }
          else obj = rec;
          var wasQualified = !isNew && (rec.result === '合格' || rec.result === '复检合格');
          var nowQualified = result === '合格' || result === '复检合格';
          obj.vehicleId = veh.id;
          obj.plateNo = veh.plateNo;
          obj.vehicleType = veh.vehicleType || '';
          obj.inspectionDate = date;
          obj.inspectionType = calcState.type;
          obj.station = v(root, 'iStation').trim();
          obj.result = result;
          obj.nextInspectionDate = calcState.next;
          obj.nextOnlineDate = calcState.nextOnline;
          obj.mileage = nv(root, 'iMileage');
          obj.cost = nv(root, 'iCost');
          obj.reportNo = v(root, 'iReportNo').trim();
          obj.operatorName = v(root, 'iOperator') || CURRENT_USER;
          obj.remark = v(root, 'iRemark').trim();
          obj.attachmentUrls = attach.get();
          obj.updateTime = nowStr();
          obj.updater = CURRENT_USER;
          syncVehicleInspection(veh.id, wasQualified && !nowQualified);
          saveDB();
          close();
          renderTable();
          toast(calcState.next ? '年检记录已保存，下次年检 ' + calcState.next : '年检记录已保存');
        };
      }
    });
  }

  function openInspectionRuleHelp() {
    var rows = [
      ['非营运小汽车（9座及以下、不含面包车，无特殊情形）', '第2、4、8年申领免检标志；第6年、第10年上线检验；超过10年每年检验1次'],
      ['面包车', '6年内每2年上线检验1次；超过6年每年1次；超过15年每6个月1次'],
      ['货车', '10年内每年检验1次；超过10年每6个月1次'],
      ['小汽车：发生伤人事故、非法改装被处罚、营转非', '第2、4、6、8、10年上线检验；超过10年每年1次；超过15年每6个月1次'],
      ['小汽车：出厂超4年未注册', '第2、4、6年上线检验；第8年申领免检标志；第10年上线检验；超过10年每年1次；超过15年每6个月1次']
    ];
    var h = '<div class="vm-rule-box"><b>适用前提：</b>车辆均为自用、非营运。以下为现行检验周期（依据《机动车登记规定》公安部令第164号及2022年10月1日起实施的深化车检改革措施）。</div>' +
      '<table class="vm-rule-table"><thead><tr><th>车辆类别</th><th>检验周期</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') +
      '</tbody></table>' +
      '<div class="vm-rule-box" style="margin-top:12px"><b>不适用优化周期的情形：</b>面包车；发生过造成人员伤亡的交通事故；因非法改装被依法处罚；营运车辆变更为非营运；自出厂之日起超过4年未办理注册登记。存在上述情形时，不享受免检，按上表相应周期上线检验。</div>' +
      '<div class="vm-rule-box" style="margin-top:8px"><b>办理时间：</b>可在检验有效期满前3个月内办理；逾期未检验的车辆不得上道路行驶。连续3个检验周期未取得检验合格标志的，按《机动车强制报废标准规定》处理。</div>';
    openForm({
      title: '车辆年检规则说明', width: '760px', html: h,
      footer: '<button class="btn" data-close="1">关闭</button>'
    });
  }

  /* ---------------- 车险记录表单 ---------------- */
  function openInsuranceForm(mode, id, presetVehicleId, presetType) {
    var isNew = mode === 'new';
    var isView = mode === 'view';
    var rec = isNew ? {
      id: null, vehicleId: presetVehicleId || null, plateNo: '', insuranceType: presetType || '交强险', company: '', policyNo: '',
      startDate: today(), endDate: '', premium: 0, insuredAmount: 0, remark: '', attachmentUrls: ''
    } : byId(DB.insurances, id);
    if (!rec) return;
    if (isNew && presetVehicleId) {
      var pv = byId(DB.vehicles, presetVehicleId);
      if (pv) rec.plateNo = pv.plateNo;
    }
    if (!isNew && !rec.vehicleId) {
      var rv = findVehicleByPlate(rec.plateNo);
      if (rv) rec.vehicleId = rv.id;
    }
    var title = isNew ? '车辆保险登记' : (isView ? '车险记录详情' : '编辑车险记录');

    var h = '<div class="form-grid cols2">';
    h += field('车牌号', selectHtml('nVehicle', rec.vehicleId, DB.vehicles.map(function (x) { return { value: x.id, label: x.plateNo }; }), { ph: '请选择车牌号', disabled: isView }), { req: true });
    h += field('险种', selectHtml('nType', rec.insuranceType, [{ value: '交强险', label: '交强险' }, { value: '商业险', label: '商业险' }], { ph: '请选择险种', disabled: isView }), { req: true });
    h += field('保险公司', inputHtml('nCompany', rec.company, { ph: '请输入保险公司', disabled: isView }), { req: true });
    h += field('保单号', inputHtml('nPolicy', rec.policyNo, { ph: '请输入保单号', disabled: isView }));
    h += field('起保日期', inputHtml('nStart', rec.startDate, { type: 'date', disabled: isView }), { req: true });
    h += field('到期日期', inputHtml('nEnd', rec.endDate, { type: 'date', disabled: isView }), { req: true });
    h += field('保费', unit(inputHtml('nPremium', rec.premium, { type: 'number', step: '0.01', disabled: isView }), '元'));
    h += field('保额', unit(inputHtml('nAmount', rec.insuredAmount, { type: 'number', step: '0.01', disabled: isView }), '万元'));
    h += field('备注', textareaHtml('nRemark', rec.remark, { ph: '请输入备注信息', disabled: isView, rows: 2 }), { full: true });
    h += field('附件', uploadHtml('nAttach', rec.attachmentUrls, isView), { full: true });
    h += '</div>';

    var footer = '<button class="btn" data-close="1">' + (isView ? '关闭' : '取消') + '</button>' +
      (isView ? '' : '<button class="btn btn-primary" id="vmSave">确定</button>');

    openForm({
      title: title, width: '860px', html: h, footer: footer,
      onMount: function (root, close) {
        var attach = bindUpload(root, 'nAttach', rec.attachmentUrls, isView);
        function fillVehicle() {
          var veh = byId(DB.vehicles, root.querySelector('#nVehicle').value);
          if (!veh) return;
          var type = v(root, 'nType');
          if (!v(root, 'nCompany')) {
            root.querySelector('#nCompany').value = type === '交强险' ? (veh.compulsoryInsuranceCompany || '') : (veh.commercialInsuranceCompany || '');
          }
          if (!v(root, 'nEnd') && v(root, 'nStart')) root.querySelector('#nEnd').value = nextYearMinusDay(v(root, 'nStart'));
        }
        var vs = root.querySelector('#nVehicle');
        if (vs) vs.onchange = fillVehicle;
        var ts = root.querySelector('#nType');
        if (ts) ts.onchange = fillVehicle;
        var ss = root.querySelector('#nStart');
        if (ss) ss.onchange = function () { if (!v(root, 'nEnd')) root.querySelector('#nEnd').value = nextYearMinusDay(v(root, 'nStart')); };
        fillVehicle();
        if (isView) return;
        root.querySelector('#vmSave').onclick = function () {
          var veh = byId(DB.vehicles, root.querySelector('#nVehicle').value);
          if (!veh) { toast('请选择车牌号'); return; }
          var type = v(root, 'nType');
          var company = v(root, 'nCompany').trim();
          var start = v(root, 'nStart'), end = v(root, 'nEnd');
          if (!type) { toast('请选择险种'); return; }
          if (!company) { toast('请填写保险公司'); return; }
          if (!start || !end) { toast('请填写起保日期和到期日期'); return; }
          if (end <= start) { toast('到期日期必须晚于起保日期'); return; }
          var obj;
          var previousType = rec.insuranceType;
          if (isNew) { obj = {}; obj.id = nextId(DB.insurances); obj.createTime = nowStr(); obj.creator = CURRENT_USER; DB.insurances.unshift(obj); }
          else obj = rec;
          obj.vehicleId = veh.id;
          obj.plateNo = veh.plateNo;
          obj.insuranceType = type;
          obj.company = company;
          obj.policyNo = v(root, 'nPolicy').trim();
          obj.startDate = start;
          obj.endDate = end;
          obj.premium = nv(root, 'nPremium');
          obj.insuredAmount = nv(root, 'nAmount');
          obj.remark = v(root, 'nRemark').trim();
          obj.attachmentUrls = attach.get();
          obj.updateTime = nowStr();
          obj.updater = CURRENT_USER;
          syncVehicleInsurance(veh.id, type);
          if (previousType && previousType !== type) syncVehicleInsurance(veh.id, previousType);
          saveDB();
          close();
          renderTable();
          toast(isNew ? '车险记录已新增' : '车险记录已保存');
        };
      }
    });
  }

  /* ---------------- 油卡状态流转 ---------------- */
  function closeMore() {
    var m = document.getElementById('vmMoreMenu');
    if (m) m.remove();
  }
  function latestInspectionRecord(vehicleId) {
    var list = DB.inspections.filter(function (r) { return Number(r.vehicleId) === Number(vehicleId); });
    list.sort(function (a, b) {
      var ka = (a.inspectionDate || '') + ' ' + String(a.id).padStart(6, '0');
      var kb = (b.inspectionDate || '') + ' ' + String(b.id).padStart(6, '0');
      return kb < ka ? -1 : 1;
    });
    return list[0] || null;
  }
  function latestInsuranceRecord(vehicleId, type) {
    var list = DB.insurances.filter(function (r) {
      return Number(r.vehicleId) === Number(vehicleId) && r.insuranceType === type;
    });
    list.sort(function (a, b) {
      var ka = (a.endDate || '') + ' ' + String(a.id).padStart(6, '0');
      var kb = (b.endDate || '') + ' ' + String(b.id).padStart(6, '0');
      return kb < ka ? -1 : 1;
    });
    return list[0] || null;
  }
  function inspectionNeedInfo(veh) {
    var latest = latestInspectionRecord(veh.id);
    if (latest && latest.result === '不合格') {
      return { blocked: false, reason: '上次检验不合格，需复检', due: veh.annualInspectionExpireDate || '' };
    }
    var due = veh.annualInspectionExpireDate || (latest && latest.nextInspectionDate) || '';
    var d = due ? parseDate(due) : null;
    if (!d) return { blocked: false, due: '', days: null };
    var days = dayDiff(d, parseDate(today()));
    return { blocked: days > 90, due: due, days: days };
  }
  function insuranceNeedInfo(veh) {
    var cRec = latestInsuranceRecord(veh.id, '交强险');
    var bRec = latestInsuranceRecord(veh.id, '商业险');
    var cDate = veh.compulsoryInsuranceExpireDate || (cRec && cRec.endDate) || '';
    var bDate = veh.commercialInsuranceExpireDate || (bRec && bRec.endDate) || '';
    var cDay = cDate ? parseDate(cDate) : null;
    var bDay = bDate ? parseDate(bDate) : null;
    var cDays = cDay ? dayDiff(cDay, parseDate(today())) : null;
    var bDays = bDay ? dayDiff(bDay, parseDate(today())) : null;
    // 交强险为必须投保；商业险为可选，只在已有商业险且临近/超过到期日时提醒续保
    var cDue = !cDay || (cDays !== null && cDays <= 30);
    var bDue = !!bDay && bDays !== null && bDays <= 30;
    var dueTypes = [];
    if (cDue) dueTypes.push({ type: '交强险', date: cDate, days: cDays });
    if (bDue) dueTypes.push({ type: '商业险', date: bDate, days: bDays });
    return {
      blocked: dueTypes.length === 0,
      dueTypes: dueTypes,
      compulsory: { date: cDate, days: cDays },
      commercial: { date: bDate, days: bDays }
    };
  }
  function showVehicleMore(anchor, id) {
    closeMore();
    var vv = byId(DB.vehicles, id);
    if (!vv) return;
    var menu = document.createElement('div');
    menu.className = 'vm-menu';
    menu.id = 'vmMoreMenu';
    menu.innerHTML = '<div data-vehicle-act="inspection">车辆年检</div><div data-vehicle-act="insurance">车辆保险</div>';
    document.body.appendChild(menu);
    var r = anchor.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(r.left - 82, window.innerWidth - 140)) + 'px';
    menu.style.top = Math.min(r.bottom + 4, window.innerHeight - 110) + 'px';
    menu.querySelectorAll('[data-vehicle-act]').forEach(function (el) {
      el.onclick = function (e) {
        e.stopPropagation();
        closeMore();
        if (el.dataset.vehicleAct === 'inspection') {
          var insNeed = inspectionNeedInfo(vv);
          if (insNeed.blocked) {
            noticeBox('暂不需要年检',
              '车辆「' + esc(vv.plateNo) + '」年检已办理，下次年检日期为 <b>' + esc(insNeed.due) + '</b>' +
              (insNeed.days > 0 ? '，剩余 ' + insNeed.days + ' 天' : '') + '。<br>' +
              '按现行规定可在检验有效期满前 3 个月内办理，当前日期未到办理时间，暂不需要重复登记。');
            return;
          }
          openInspectionForm('new', null, id);
        } else {
          var insInfo = insuranceNeedInfo(vv);
          if (insInfo.blocked) {
            var parts = [];
            if (insInfo.compulsory.date) parts.push('交强险有效期至 ' + esc(insInfo.compulsory.date));
            if (insInfo.commercial.date) parts.push('商业险有效期至 ' + esc(insInfo.commercial.date));
            noticeBox('暂不需要投保',
              '车辆「' + esc(vv.plateNo) + '」保险已购买' +
              (parts.length ? '（' + parts.join('；') + '）' : '') + '。<br>' +
              '当前日期未到续保时间，暂不需要重复投保。');
            return;
          }
          var presetType = insInfo.dueTypes.length ? insInfo.dueTypes[0].type : '交强险';
          openInsuranceForm('new', null, id, presetType);
        }
      };
    });
    setTimeout(function () {
      document.addEventListener('click', closeMore, { once: true });
    }, 0);
  }
  function showCardMore(anchor, id) {
    closeMore();
    var c = byId(DB.cards, id);
    if (!c) return;
    var items = [];
    if (c.status === 'Active') items = [['freeze', '冻结'], ['lost', '挂失'], ['cancel', '注销']];
    else if (c.status === 'Frozen' || c.status === 'Lost') items = [['enable', '启用'], ['cancel', '注销']];
    if (!items.length) return;
    var menu = document.createElement('div');
    menu.className = 'vm-menu';
    menu.id = 'vmMoreMenu';
    menu.innerHTML = items.map(function (x) {
      return '<div data-card-act="' + x[0] + '" class="' + (x[0] === 'cancel' ? 'danger' : '') + '">' + x[1] + '</div>';
    }).join('');
    document.body.appendChild(menu);
    var r = anchor.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(r.left - 36, window.innerWidth - 120)) + 'px';
    menu.style.top = Math.min(r.bottom + 4, window.innerHeight - 120) + 'px';
    menu.querySelectorAll('[data-card-act]').forEach(function (el) {
      el.onclick = function (e) {
        e.stopPropagation();
        closeMore();
        cardStatusAction(id, el.dataset.cardAct);
      };
    });
    setTimeout(function () {
      document.addEventListener('click', closeMore, { once: true });
    }, 0);
  }
  function cardStatusAction(id, act) {
    var c = byId(DB.cards, id);
    if (!c) return;
    var map = {
      freeze: ['Frozen', '冻结', '冻结后该油卡将暂停使用'],
      lost: ['Lost', '挂失', '挂失后该油卡将停止消费'],
      cancel: ['Cancelled', '注销', '注销后该油卡不可恢复使用'],
      enable: ['Active', '启用', '启用后该油卡可正常消费']
    };
    var cfg = map[act];
    if (!cfg) return;
    confirmBox('确定将油卡「' + c.cardNo + '」' + cfg[1] + '吗？' + cfg[2] + '。', function () {
      c.status = cfg[0];
      saveDB();
      renderTable();
      toast('油卡已' + cfg[1]);
    });
  }

  /* ---------------- 导入 ---------------- */
  function cellText(x) { return String(x == null ? '' : x).trim(); }
  function cellDate(x) {
    if (x == null || x === '') return '';
    if (x instanceof Date) {
      return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
    }
    if (typeof x === 'number' && window.XLSX && XLSX.SSF) {
      var d = XLSX.SSF.parse_date_code(x);
      if (d) return d.y + '-' + pad(d.m) + '-' + pad(d.d);
    }
    var s = String(x).trim();
    if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(s)) {
      var p = s.split(/[ T]/)[0].split(/[-/]/);
      return p[0] + '-' + pad(parseInt(p[1], 10)) + '-' + pad(parseInt(p[2], 10));
    }
    return s;
  }
  function cellNum(x) {
    var n = parseFloat(String(x == null ? '' : x).replace(/,/g, ''));
    return isNaN(n) ? 0 : n;
  }
  function payLabelToValue(label) {
    var arr = DICTS.payMethod;
    for (var i = 0; i < arr.length; i++) if (arr[i].label === label) return arr[i].value;
    return label || 'PrimaryCardTransfer';
  }
  function cardTypeLabelToValue(label) {
    if (label === '副卡/消费卡' || label === '副卡' || label === '消费卡') return 'Sub';
    return 'Main';
  }
  function providerLabelToValue(label) {
    var arr = DICTS.provider;
    for (var i = 0; i < arr.length; i++) if (arr[i].label === label) return arr[i].value;
    return label || 'Other';
  }

  var IMPORT_CFG = {
    ledger: {
      title: '导入车辆', key: 'vehicles',
      notes: ['必填字段：车牌号、车辆使用部门', '车辆使用部门只能填：' + SEED.depts.join(' / '), '请先下载导入模板，按照模板格式填写数据', '支持 .xlsx 和 .xls 格式文件，大小不超过 10MB', '导入后会自动校验数据完整性，请确保数据格式正确'],
      headers: ['车牌号', '车辆使用部门', '车辆品牌', '车辆类型', '车辆状态', '车辆停放位置', '行驶证注册公司', '注册日期', '登记日期', '年检到期', '交强险公司', '交强险到期', '商业险公司', '商业险到期', '备注'],
      example: ['湘L12345', '综合部', '大众', '公车', '空闲', '公司停车场', '郴江电力', '2024-01-01', '2024-01-01', '2027-01-01', '人保', '2027-01-01', '人保', '2027-01-01', '示例数据'],
      map: function (row, i) {
        var plate = cellText(row['车牌号']);
        var dept = cellText(row['车辆使用部门']);
        if (!plate) throw '第' + i + '行：缺少车牌号';
        if (!dept) throw '第' + i + '行：缺少车辆使用部门';
        if (SEED.depts.indexOf(dept) < 0) throw '第' + i + '行：使用部门「' + dept + '」不在字典中';
        if (DB.vehicles.some(function (x) { return x.plateNo === plate; })) throw '第' + i + '行：车牌号「' + plate + '」已存在';
        var typeText = cellText(row['车辆类型']) || '公车';
        var type = typeText === '私车公用' ? 'PRIVATE_PUBLIC' : (typeText === '私车' ? 'PRIVATE_VEHICLE' : 'PUBLIC');
        var statusText = cellText(row['车辆状态']) || '空闲';
        var status = statusText === '使用中' ? 'IN_USE' : (statusText === '维修中' ? 'MAINTENANCE' : (statusText === '停用' ? 'STOPPED' : 'IDLE'));
        return {
          id: null, vehicleNo: nextVehicleNo(), plateNo: plate, vehicleBrand: cellText(row['车辆品牌']),
          vehicleType: '', useDeptName: dept, useDeptCode: '', publicPrivateType: type, vehicleStatus: status,
          status: 'ENABLE', parkingLocation: cellText(row['车辆停放位置']), oilCardId: null, oilCardNo: '',
          oilCardOwner: '', oilCardHolder: '', registeredCompany: cellText(row['行驶证注册公司']),
          registerDate: cellDate(row['注册日期']), recordDate: cellDate(row['登记日期']),
          annualInspectionExpireDate: cellDate(row['年检到期']), inspectionRemindEnabled: true,
          compulsoryInsuranceCompany: cellText(row['交强险公司']), compulsoryInsuranceExpireDate: cellDate(row['交强险到期']),
          commercialInsuranceCompany: cellText(row['商业险公司']), commercialInsuranceExpireDate: cellDate(row['商业险到期']),
          insuranceRemindEnabled: true, currentUserName: '', remark: cellText(row['备注']), attachmentUrls: '',
          createTime: nowStr(), creator: CURRENT_USER, updateTime: nowStr(), updater: CURRENT_USER
        };
      }
    },
    fuel: {
      title: '导入加油记录', key: 'fuels',
      notes: ['必填字段：车牌号、本次加油日期、本次加油金额', '车牌号必须是车辆台账中已存在的车牌号', '已有里程、现在里程用于自动计算每公里油费', '支持 .xlsx 和 .xls 格式文件，大小不超过 10MB'],
      headers: ['车牌号', '加油日期', '加油人员', '加油方式', '油卡号', '已有里程', '现在里程', '加油金额', '尿素金额', '备注'],
      example: ['湘L12345', '2026-12-01', '王春海', '油卡', '', 10000, 10450, 300, 0, '示例数据'],
      map: function (row, i) {
        var plate = cellText(row['车牌号']);
        var date = cellDate(row['加油日期']);
        if (!plate) throw '第' + i + '行：缺少车牌号';
        var veh = findVehicleByPlate(plate);
        if (!veh) throw '第' + i + '行：车牌号「' + plate + '」不在车辆台账中';
        if (!date) throw '第' + i + '行：缺少加油日期';
        var last = latestFuel(veh.id);
        var lastMileage = cellNum(row['已有里程']);
        var currentMileage = cellNum(row['现在里程']);
        var fuelAmount = cellNum(row['加油金额']);
        var diff = currentMileage - lastMileage;
        return {
          id: null, vehicleId: veh.id, plateNo: plate, fuelDate: date, fuelPerson: cellText(row['加油人员']),
          fuelMethod: cellText(row['加油方式']) || '油卡', oilCardNo: cellText(row['油卡号']),
          lastMileage: lastMileage, currentMileage: currentMileage, fuelAmount: fuelAmount,
          estimatedConsumption: diff > 0 ? Number((fuelAmount / diff).toFixed(2)) : 0,
          ureaAmount: cellNum(row['尿素金额']), attachmentUrls: '', remark: cellText(row['备注']),
          createTime: nowStr(), lastFuelDate: last ? last.fuelDate : '', lastFuelAmount: last ? last.lastFuelAmount : 0
        };
      }
    },
    card: {
      title: '导入油卡', key: 'cards',
      notes: ['必填字段：油卡卡号、发卡运营商、归属部门、保管人、当前余额、密码、发卡日期', '油卡卡号不能与已有油卡重复', '绑定车辆可填车牌号，不填则作为部门公用卡', '支持 .xlsx 和 .xls 格式文件，大小不超过 10MB'],
      headers: ['油卡卡号', '卡片类型', '发卡运营商', '绑定车辆', '归属部门', '保管人', '当前余额', '密码', '发卡日期', '有效期', '备注'],
      example: ['1000114300000000001', '主卡/管理卡', '中石油', '湘L12345', '综合部', '王春海', 500, '123456', '2026-01-01', '2029-01-01', '示例数据'],
      map: function (row, i) {
        var no = cellText(row['油卡卡号']);
        if (!no) throw '第' + i + '行：缺少油卡卡号';
        if (DB.cards.some(function (x) { return x.cardNo === no; })) throw '第' + i + '行：油卡卡号「' + no + '」已存在';
        var dept = cellText(row['归属部门']);
        if (!dept) throw '第' + i + '行：缺少归属部门';
        var keeper = cellText(row['保管人']);
        if (!keeper) throw '第' + i + '行：缺少保管人';
        var issue = cellDate(row['发卡日期']);
        if (!issue) throw '第' + i + '行：缺少发卡日期';
        var plate = cellText(row['绑定车辆']);
        var veh = plate ? findVehicleByPlate(plate) : null;
        return {
          id: null, cardNo: no, cardType: cardTypeLabelToValue(cellText(row['卡片类型'])),
          provider: providerLabelToValue(cellText(row['发卡运营商'])),
          bindVehicleId: veh ? veh.id : null, plateNo: veh ? veh.plateNo : '',
          departmentName: dept, keeperUserName: keeper, balance: cellNum(row['当前余额']),
          password: cellText(row['密码']) || '123456', status: 'Active', issueDate: issue,
          expireDate: cellDate(row['有效期']), remark: cellText(row['备注']), createTime: nowStr()
        };
      }
    },
    recharge: {
      title: '导入充值记录', key: 'recharges',
      notes: ['必填字段：油卡号、充值时间、支付方式、充值金额', '油卡号必须是油卡管理中已存在的油卡', '导入成功后会自动累加油卡余额', '支持 .xlsx 和 .xls 格式文件，大小不超过 10MB'],
      headers: ['油卡号', '充值时间', '支付方式', '充值金额', '交易流水号', '备注'],
      example: ['1000114300000000001', '2026-12-01', '主卡划拨', 500, 'LS202612010001', '示例数据'],
      map: function (row, i) {
        var no = cellText(row['油卡号']);
        var time = cellDate(row['充值时间']);
        if (!no) throw '第' + i + '行：缺少油卡号';
        var c = findCardByNo(no);
        if (!c) throw '第' + i + '行：油卡号「' + no + '」不存在';
        if (!time) throw '第' + i + '行：缺少充值时间';
        var amount = cellNum(row['充值金额']);
        if (amount <= 0) throw '第' + i + '行：充值金额必须大于 0';
        return {
          id: null, cardId: c.id, cardNo: no, rechargeAmount: amount, rechargeTime: time,
          paymentMethod: payLabelToValue(cellText(row['支付方式'])), voucherNo: cellText(row['交易流水号']),
          voucherImage: '', operatorName: CURRENT_USER, originalBalance: Number(c.balance), status: 'APPROVED',
          remark: cellText(row['备注']), createTime: nowStr()
        };
      },
      after: function (rows) {
        rows.forEach(function (r) {
          var c = byId(DB.cards, r.cardId);
          if (c) c.balance = Number((Number(c.balance) + Number(r.rechargeAmount)).toFixed(2));
        });
      }
    },
    accident: {
      title: '导入出险记录', key: 'accidents',
      notes: ['必填字段：车牌号、处理状态', '出险时间格式：2026-12-01 09:30', '支持 .xlsx 和 .xls 格式文件，大小不超过 10MB'],
      headers: ['车牌号', '出险时间', '事故地点', '事故等级', '使用人员', '处理状态', '保险公司', '保险电话', '保险报案号', '维修费用', '备注'],
      example: ['湘L12345', '2026-12-01 09:30', '郴州市北湖区', '一般', '王春海', '待处理', '人保', '95518', 'PA202612010001', 2000, '示例数据'],
      map: function (row, i) {
        var plate = cellText(row['车牌号']);
        if (!plate) throw '第' + i + '行：缺少车牌号';
        var status = cellText(row['处理状态']) || '待处理';
        if (DICTS.accidentStatus.indexOf(status) < 0) throw '第' + i + '行：处理状态「' + status + '」不正确';
        return {
          id: null, plateNo: plate, accidentTime: cellText(row['出险时间']), accidentLocation: cellText(row['事故地点']),
          accidentLevel: cellText(row['事故等级']) || '一般', userName: cellText(row['使用人员']),
          insuranceCompany: cellText(row['保险公司']), insurancePhone: cellText(row['保险电话']),
          reportNo: cellText(row['保险报案号']), dealStatus: status, repairCost: cellNum(row['维修费用']),
          remark: cellText(row['备注']), attachmentUrls: ''
        };
      }
    },
    violation: {
      title: '导入违章记录', key: 'violations',
      notes: ['必填字段：车牌号、违章日期', '处理状态：' + DICTS.violationStatus.join(' / '), '申诉状态：' + DICTS.appealStatus.join(' / '), '支持 .xlsx 和 .xls 格式文件，大小不超过 10MB'],
      headers: ['车牌号', '违章日期', '违章代码', '违章事项', '使用人', '罚款金额', '扣分', '处理部门', '处理状态', '申诉状态', '申诉备注', '备注'],
      example: ['湘L12345', '2026-12-01', '1345', '机动车违反禁止标线指示', '王春海', 200, 3, '郴州市公安局交警支队', '未处理', '未申诉', '', '示例数据'],
      map: function (row, i) {
        var plate = cellText(row['车牌号']);
        var date = cellDate(row['违章日期']);
        if (!plate) throw '第' + i + '行：缺少车牌号';
        if (!date) throw '第' + i + '行：缺少违章日期';
        return {
          id: null, plateNo: plate, violationDate: date, violationCode: cellText(row['违章代码']),
          violationItem: cellText(row['违章事项']), userName: cellText(row['使用人']),
          fineAmount: cellNum(row['罚款金额']), points: cellNum(row['扣分']),
          handleDept: cellText(row['处理部门']), dealStatus: cellText(row['处理状态']) || '未处理',
          appealStatus: cellText(row['申诉状态']) || '未申诉', appealRemark: cellText(row['申诉备注']),
          remark: cellText(row['备注']), attachmentUrls: ''
        };
      }
    },
    inspection: {
      title: '导入年检记录', key: 'inspections',
      notes: ['必填字段：车牌号、本次年检日期、检验结果', '检验结果：合格 / 不合格 / 复检合格', '下次年检日期由系统按车型和注册日期自动计算，无需填写', '上线检验需填写检测站；免检标志可不填', '支持 .xlsx 和 .xls 格式文件，大小不超过 10MB'],
      headers: ['车牌号', '本次年检日期', '检测站', '检验结果', '本次里程', '费用', '报告编号', '经办人', '备注'],
      example: ['湘L12345', '2026-12-01', '郴州市顺安机动车检测站', '合格', 50000, 280, 'JY20261201001', '王春海', '示例数据'],
      map: function (row, i) {
        var plate = cellText(row['车牌号']);
        var date = cellDate(row['本次年检日期']);
        if (!plate) throw '第' + i + '行：缺少车牌号';
        var veh = findVehicleByPlate(plate);
        if (!veh) throw '第' + i + '行：车牌号「' + plate + '」不在车辆台账中';
        if (!date) throw '第' + i + '行：缺少本次年检日期';
        if (!veh.registerDate && !veh.recordDate) throw '第' + i + '行：车辆「' + plate + '」未填写注册日期，无法计算下次年检';
        var result = cellText(row['检验结果']) || '合格';
        if (['合格', '不合格', '复检合格'].indexOf(result) < 0) throw '第' + i + '行：检验结果「' + result + '」不正确';
        var calc = calcInspection(veh, date);
        var qualified = result === '合格' || result === '复检合格';
        return {
          id: null, vehicleId: veh.id, plateNo: veh.plateNo, vehicleType: veh.vehicleType || '',
          inspectionDate: date, inspectionType: calc.event ? (calc.event.online ? '上线检验' : '免检标志') : '上线检验',
          station: cellText(row['检测站']), result: result,
          nextInspectionDate: qualified && calc.next ? calc.next.date : '',
          nextOnlineDate: qualified && calc.nextOnline ? calc.nextOnline.date : '',
          mileage: cellNum(row['本次里程']), cost: cellNum(row['费用']), reportNo: cellText(row['报告编号']),
          operatorName: cellText(row['经办人']) || CURRENT_USER, remark: cellText(row['备注']), attachmentUrls: '',
          createTime: nowStr(), creator: CURRENT_USER, updateTime: nowStr(), updater: CURRENT_USER
        };
      },
      after: function (rows) {
        var seen = {};
        rows.forEach(function (r) { if (!seen[r.vehicleId]) { seen[r.vehicleId] = 1; syncVehicleInspection(r.vehicleId); } });
      }
    },
    insurance: {
      title: '导入车险记录', key: 'insurances',
      notes: ['必填字段：车牌号、险种、保险公司、起保日期、到期日期', '险种：交强险 / 商业险', '到期日期必须晚于起保日期', '导入后会同步更新车辆台账对应的保险到期信息', '支持 .xlsx 和 .xls 格式文件，大小不超过 10MB'],
      headers: ['车牌号', '险种', '保险公司', '保单号', '起保日期', '到期日期', '保费', '保额', '备注'],
      example: ['湘L12345', '交强险', '人保', 'PICC20261201001', '2026-12-01', '2027-11-30', 950, 20, '示例数据'],
      map: function (row, i) {
        var plate = cellText(row['车牌号']);
        var type = cellText(row['险种']) || '交强险';
        var company = cellText(row['保险公司']);
        var start = cellDate(row['起保日期']);
        var end = cellDate(row['到期日期']);
        if (!plate) throw '第' + i + '行：缺少车牌号';
        var veh = findVehicleByPlate(plate);
        if (!veh) throw '第' + i + '行：车牌号「' + plate + '」不在车辆台账中';
        if (['交强险', '商业险'].indexOf(type) < 0) throw '第' + i + '行：险种「' + type + '」不正确';
        if (!company) throw '第' + i + '行：缺少保险公司';
        if (!start || !end) throw '第' + i + '行：缺少起保日期或到期日期';
        if (end <= start) throw '第' + i + '行：到期日期必须晚于起保日期';
        return {
          id: null, vehicleId: veh.id, plateNo: veh.plateNo, insuranceType: type, company: company,
          policyNo: cellText(row['保单号']), startDate: start, endDate: end,
          premium: cellNum(row['保费']), insuredAmount: cellNum(row['保额']), remark: cellText(row['备注']),
          attachmentUrls: '', createTime: nowStr(), creator: CURRENT_USER, updateTime: nowStr(), updater: CURRENT_USER
        };
      },
      after: function (rows) {
        var seen = {};
        rows.forEach(function (r) {
          var k = r.vehicleId + '|' + r.insuranceType;
          if (!seen[k]) { seen[k] = 1; syncVehicleInsurance(r.vehicleId, r.insuranceType); }
        });
      }
    }
  };

  function openImport(tab) {
    var cfg = IMPORT_CFG[tab];
    var note = '<div class="vm-import-note"><b>导入说明</b><ul>' +
      cfg.notes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    var body = note +
      '<div style="margin-top:14px">' +
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px"><span style="font-size:12.5px;color:#4d5c70;width:70px">下载模板</span>' +
      '<button class="btn btn-sm vm-btn-soft" id="impTpl">下载导入模板</button><span class="hint">（点击下载 Excel 模板文件）</span></div>' +
      '<div style="display:flex;align-items:flex-start;gap:10px"><span style="font-size:12.5px;color:#4d5c70;width:70px;padding-top:8px"><i style="color:#e35d5d;font-style:normal">*</i> 选择文件</span>' +
      '<div style="flex:1"><div class="vm-drop" id="impDrop">' +
      '<div class="ico"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M24 32V12"/><path d="M15 21l9-9 9 9"/><path d="M8 34v6h32v-6"/></svg></div>' +
      '<div class="t1">拖拽文件到这里，或 <em>点击上传</em></div><div class="t2">仅支持 .xlsx、.xls 格式，单个文件不超过 10MB</div>' +
      '<input type="file" id="impFile" accept=".xlsx,.xls" hidden></div><div class="vm-import-stat" id="impStat"></div><div class="vm-preview" id="impPreview"></div></div></div></div>';

    var footer = '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" id="impOk" disabled>确认导入</button>';
    var pending = [];

    openForm({
      title: cfg.title, width: '760px', html: body, footer: footer,
      onMount: function (root, close) {
        var drop = root.querySelector('#impDrop');
        var fileInput = root.querySelector('#impFile');
        var okBtn = root.querySelector('#impOk');
        var stat = root.querySelector('#impStat');
        var preview = root.querySelector('#impPreview');

        root.querySelector('#impTpl').onclick = function () {
          if (!window.XLSX) { toast('导入组件未加载，请检查框架文件'); return; }
          var ws = XLSX.utils.aoa_to_sheet([cfg.headers, cfg.example]);
          var wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, '模板');
          XLSX.writeFile(wb, cfg.title.replace('导入', '') + '导入模板.xlsx');
        };
        drop.onclick = function () { fileInput.click(); };
        drop.ondragover = function (e) { e.preventDefault(); drop.style.borderColor = '#1a70d6'; drop.style.background = '#f6faff'; };
        drop.ondragleave = function () { drop.style.borderColor = ''; drop.style.background = ''; };
        drop.ondrop = function (e) {
          e.preventDefault();
          drop.style.borderColor = ''; drop.style.background = '';
          if (e.dataTransfer.files && e.dataTransfer.files[0]) readFile(e.dataTransfer.files[0]);
        };
        fileInput.onchange = function () { if (fileInput.files[0]) readFile(fileInput.files[0]); };

        function readFile(file) {
          if (!window.XLSX) { toast('导入组件未加载，请检查框架文件'); return; }
          if (!/\.(xlsx|xls)$/i.test(file.name)) { toast('仅支持 .xlsx、.xls 格式文件'); return; }
          if (file.size > 10 * 1024 * 1024) { toast('文件大小不能超过 10MB'); return; }
          var reader = new FileReader();
          reader.onload = function (e) {
            try {
              var wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
              var sheet = wb.Sheets[wb.SheetNames[0]];
              var rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
              pending = [];
              var errors = [];
              if (!rows.length) { toast('文件中没有可导入的数据'); return; }
              rows.forEach(function (row, idx) {
                try { pending.push(cfg.map(row, idx + 2)); }
                catch (msg) { errors.push(String(msg)); }
              });
              stat.innerHTML = '<span>共解析 <b>' + rows.length + '</b> 行</span><span>可导入 <b>' + pending.length + '</b> 条</span>' +
                (errors.length ? '<span class="err">异常 ' + errors.length + ' 条</span>' : '');
              var heads = cfg.headers.slice(0, 6);
              var ph = '<table><thead><tr>' + heads.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '<th>校验</th></tr></thead><tbody>';
              rows.slice(0, 5).forEach(function (row) {
                ph += '<tr>' + heads.map(function (h) { return '<td>' + esc(cellText(row[h])) + '</td>'; }).join('') + '<td style="color:#12a05c">通过</td></tr>';
              });
              if (errors.length) {
                ph += '<tr><td colspan="' + (heads.length + 1) + '" style="color:#d9534f;white-space:normal">' + errors.slice(0, 3).map(esc).join('<br>') + '</td></tr>';
              }
              ph += '</tbody></table>';
              preview.innerHTML = ph;
              okBtn.disabled = pending.length === 0;
            } catch (err) {
              toast('文件解析失败，请检查文件格式');
            }
          };
          reader.readAsArrayBuffer(file);
        }

        okBtn.onclick = function () {
          if (!pending.length) return;
          var key = cfg.key;
          var n = pending.length;
          var vno = parseInt(nextVehicleNo(), 10);
          pending.forEach(function (row) {
            row.id = nextId(DB[key]);
            if (key === 'vehicles') row.vehicleNo = String(vno++);
            DB[key].unshift(row);
          });
          if (cfg.after) cfg.after(pending);
          saveDB();
          close();
          renderTable();
          toast('成功导入 ' + n + ' 条记录');
        };
      }
    });
  }

  /* ---------------- 导出 ---------------- */
  var EXPORT_CFG = {
    ledger: {
      name: '车辆台账', sheet: '车辆台账',
      headers: ['车辆编号', '车牌号', '品牌', '车辆使用部门', '车辆类型', '车辆状态', '当前位置', '油卡号', '油卡归属', '注册公司', '注册日期', '登记日期', '年检到期', '交强险公司', '交强险到期', '商业险公司', '商业险到期', '创建人', '创建时间', '修改人', '修改时间'],
      row: function (v) {
        return [v.vehicleNo, v.plateNo, v.vehicleBrand, v.useDeptName, dictLabel('vehicleType', v.publicPrivateType), dictLabel('vehicleStatus', v.vehicleStatus), v.parkingLocation, v.oilCardNo, v.oilCardOwner, v.registeredCompany, v.registerDate, v.recordDate, v.annualInspectionExpireDate, v.compulsoryInsuranceCompany, v.compulsoryInsuranceExpireDate, v.commercialInsuranceCompany, v.commercialInsuranceExpireDate, v.creator, v.createTime, v.updater, v.updateTime];
      }
    },
    fuel: {
      name: '加油记录', sheet: '加油记录',
      headers: ['车牌号', '加油日期', '加油人员', '加油方式', '油卡号', '已有里程(公里)', '现在里程(公里)', '加油金额(元)', '每公里油费(元)', '尿素金额', '备注'],
      row: function (f) {
        return [f.plateNo, f.fuelDate, f.fuelPerson, f.fuelMethod, f.oilCardNo, f.lastMileage, f.currentMileage, f.fuelAmount, f.estimatedConsumption, f.ureaAmount, f.remark];
      }
    },
    card: {
      name: '油卡管理', sheet: '油卡管理',
      headers: ['油卡卡号', '卡片类型', '运营商', '车牌号', '归属部门', '保管人', '当前余额', '状态', '发卡日期', '有效期', '备注'],
      row: function (c) {
        return [c.cardNo, dictLabel('cardType', c.cardType), dictLabel('provider', c.provider), c.plateNo, c.departmentName, c.keeperUserName, c.balance, dictLabel('cardStatus', c.status), c.issueDate, c.expireDate, c.remark];
      }
    },
    recharge: {
      name: '充值记录', sheet: '充值记录',
      headers: ['油卡号', '充值时间', '原余额', '充值金额', '支付方式', '交易流水号', '经办人', '状态', '备注'],
      row: function (r) {
        return [r.cardNo, r.rechargeTime, r.originalBalance, r.rechargeAmount, dictLabel('payMethod', r.paymentMethod), r.voucherNo, r.operatorName, dictLabel('bpmStatus', r.status), r.remark];
      }
    },
    accident: {
      name: '出险记录', sheet: '出险记录',
      headers: ['车牌号', '出险时间', '事故地点', '事故等级', '使用人员', '保险公司', '保险电话', '保险报案号', '处理状态', '维修费用（元）', '备注'],
      row: function (a) {
        return [a.plateNo, a.accidentTime, a.accidentLocation, a.accidentLevel, a.userName, a.insuranceCompany, a.insurancePhone, a.reportNo, a.dealStatus, a.repairCost, a.remark];
      }
    },
    violation: {
      name: '违章记录', sheet: '违章记录',
      headers: ['车牌号', '违章日期', '违章代码', '违章事项', '使用人', '罚款金额（元）', '扣分', '处理部门', '处理状态', '申诉状态', '申诉备注', '备注'],
      row: function (v) {
        return [v.plateNo, v.violationDate, v.violationCode, v.violationItem, v.userName, v.fineAmount, v.points, v.handleDept, v.dealStatus, v.appealStatus, v.appealRemark, v.remark];
      }
    },
    inspection: {
      name: '年检记录', sheet: '年检记录',
      headers: ['车牌号', '车型', '本次年检日期', '年检类型', '检测站', '检验结果', '下次年检日期', '下次上线检验日期', '本次里程', '费用（元）', '报告编号', '经办人', '备注'],
      row: function (r) {
        return [r.plateNo, r.vehicleType, r.inspectionDate, r.inspectionType, r.station, r.result, r.nextInspectionDate, r.nextOnlineDate, r.mileage, r.cost, r.reportNo, r.operatorName, r.remark];
      }
    },
    insurance: {
      name: '车险记录', sheet: '车险记录',
      headers: ['车牌号', '险种', '保险公司', '保单号', '起保日期', '到期日期', '保费（元）', '保额（万元）', '状态', '备注'],
      row: function (r) {
        return [r.plateNo, r.insuranceType, r.company, r.policyNo, r.startDate, r.endDate, r.premium, r.insuredAmount, insuranceStatus(r.endDate).label, r.remark];
      }
    }
  };

  function exportTab(tab) {
    var cfg = EXPORT_CFG[tab];
    var list = filtered(tab);
    if (!list.length) { toast('当前没有可导出的数据'); return; }
    if (!window.XLSX) { toast('导出组件未加载，请检查框架文件'); return; }
    var aoa = [cfg.headers];
    list.forEach(function (x) { aoa.push(cfg.row(x)); });
    var ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = cfg.headers.map(function (h) { return { wch: Math.max(10, Math.min(28, String(h).length * 2 + 4)) }; });
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, cfg.sheet);
    XLSX.writeFile(wb, cfg.name + '_' + today() + '.xlsx');
    toast('已导出 ' + list.length + ' 条记录');
  }

  window.VM = { mount: mount };
})();
