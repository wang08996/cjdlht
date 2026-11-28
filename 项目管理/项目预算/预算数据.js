/* =============================================================
   项目预算 · 演示数据与公共方法
   结构参考 斗拱云工程「项目预算」（2026-11-24 读取）
   localStorage: ys_budgets_v1；演示数据被改乱执行 YS.reset()
   ============================================================= */
(function () {
  var TODAY = new Date();
  var STORE = 'ys_budgets_v1';

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(base, n) { var d = new Date(base.getTime()); d.setDate(d.getDate() + n); return fmt(d); }
  function money(n) {
    if (n === null || n === undefined || n === '' || isNaN(n)) return '0.00';
    return Number(n).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  var TYPES = [
    { key: 'labor', name: '人工预算', desc: '人工总预算' },
    { key: 'mat', name: '材料预算', desc: '材料总预算' },
    { key: 'equ', name: '机械预算', desc: '机械总预算' },
    { key: 'exp', name: '费用预算', desc: '费用总预算' }
  ];

  var SUBTYPES = {
    labor: [
      { code: 'LAB-001', name: '土建劳务分包' },
      { code: 'LAB-002', name: '电气安装劳务分包' },
      { code: 'LAB-003', name: '线路架设劳务分包' },
      { code: 'LAB-004', name: '电力安装劳务分包' },
      { code: 'LAB-005', name: '调试及试验劳务' }
    ],
    mat: [
      { code: 'MAT-001', name: '建筑工程主材' },
      { code: 'MAT-002', name: '安装工程辅材' },
      { code: 'MAT-003', name: '电缆及导线' },
      { code: 'MAT-004', name: '钢结构及支架' },
      { code: 'MAT-005', name: '安装工程主材' },
      { code: 'MAT-006', name: '管材及阀门' }
    ],
    equ: [
      { code: 'EQU-001', name: '塔吊及施工机械租赁' },
      { code: 'EQU-002', name: '施工机具租赁' },
      { code: 'EQU-003', name: '试验检测设备' },
      { code: 'EQU-004', name: '运输及吊装设备' }
    ],
    exp: [
      { code: 'EXP-001', name: '安全文明施工费' },
      { code: 'EXP-002', name: '现场管理费' },
      { code: 'EXP-003', name: '临时设施费' },
      { code: 'EXP-004', name: '保险费' },
      { code: 'EXP-005', name: '差旅及办公费' },
      { code: 'EXP-006', name: '其他费用' }
    ]
  };

  var SUB_STORE = 'ys_subtypes_v1';
  var PREFIX = { labor: 'LAB', mat: 'MAT', equ: 'EQU', exp: 'EXP' };

  function loadSubtypes() {
    try {
      var raw = localStorage.getItem(SUB_STORE);
      if (!raw) return;
      var arr = JSON.parse(raw);
      (arr || []).forEach(function (x) {
        var list = SUBTYPES[x.type];
        if (!list || list.some(function (s) { return s.code === x.code; })) return;
        list.push({ code: x.code, name: x.name, custom: true, status: '未封存' });
      });
    } catch (e) { }
  }

  function saveSubtypes() {
    var out = [];
    Object.keys(SUBTYPES).forEach(function (k) {
      SUBTYPES[k].forEach(function (s) {
        if (s.custom) out.push({ type: k, code: s.code, name: s.name });
      });
    });
    localStorage.setItem(SUB_STORE, JSON.stringify(out));
  }

  function nextSubtypeCode(type) {
    var prefix = PREFIX[type] || 'SUB';
    var max = 0;
    (SUBTYPES[type] || []).forEach(function (s) {
      var n = parseInt((s.code || '').split('-')[1], 10);
      if (n > max) max = n;
    });
    return prefix + '-' + ('000' + (max + 1)).slice(-3);
  }

  function addSubtype(type, name) {
    if (!SUBTYPES[type]) return null;
    var item = { code: nextSubtypeCode(type), name: name, custom: true, status: '未封存' };
    SUBTYPES[type].push(item);
    saveSubtypes();
    return item;
  }

  loadSubtypes();

  var STATUS = {
    '草稿': ['草稿', 'tag-gray'],
    '待审批': ['待审批', 'tag-orange'],
    '审批中': ['审批中', 'tag-blue'],
    '审批通过': ['审批通过', 'tag-green'],
    '已驳回': ['已驳回', 'tag-red'],
    '已撤销': ['已撤销', 'tag-gray']
  };

  var PROJECTS = [
    { name: '测试项目', code: 'XM20261101000001', company: '集团总部', owner: '内部测试' },
    { name: '城北万象商业广场机电安装工程', code: 'XM20261009000012', company: '郴州公司', owner: '郴州万象置业有限公司' },
    { name: '云麓华府住宅小区供配电工程', code: 'XM20261008000010', company: '郴州公司', owner: '湖南云麓房地产开发有限公司' },
    { name: '国际大酒店室内装饰机电安装', code: 'XM20260922000008', company: '郴州公司', owner: '郴州国际大酒店有限公司' },
    { name: '滨江新区市政道路照明及配电', code: 'XM20260915000006', company: '郴州公司', owner: '郴州市滨江新区管委会' },
    { name: '高新区110kV输变电工程', code: 'XM20260828000003', company: '郴州公司', owner: '国网湖南省电力有限公司郴州分公司' },
    { name: '郴州北湖机场分布式光伏发电项目', code: 'XM20261111000010', company: '郴州公司', owner: '郴州北湖机场有限责任公司' },
    { name: '常德临澧10kV七赵线低电压改造', code: 'XM20261112000001', company: '常德公司', owner: '国网湖南省电力有限公司常德分公司' }
  ];

  var SEEDS = [
    { id: 'YS-202611-0001', project: PROJECTS[0], amounts: { labor: 20000, mat: 35000, equ: 10000, exp: 8000, sub: 0, other: 0 },
      status: '审批通过', created: addDays(TODAY, -23) + ' 10:10:18', creator: '张生', version: 1, revision: '--' },
    { id: 'YS-202610-0002', project: PROJECTS[1], amounts: { labor: 5482300, mat: 12578400, equ: 2580000, exp: 1960000, sub: 8558000, other: 383700 },
      status: '审批通过', created: addDays(TODAY, -46) + ' 15:42:07', creator: '张生', version: 1, revision: '--' },
    { id: 'YS-202610-0003', project: PROJECTS[2], amounts: { labor: 9576000, mat: 16399900, equ: 3580000, exp: 2153500, sub: 7324800, other: 385600 },
      status: '审批通过', created: addDays(TODAY, -58) + ' 09:18:33', creator: '邝嘉勉', version: 1, revision: '--' },
    { id: 'YS-202609-0004', project: PROJECTS[3], amounts: { labor: 5750000, mat: 9592600, equ: 2000000, exp: 1365000, sub: 6700000, other: 343600 },
      status: '审批通过', created: addDays(TODAY, -75) + ' 16:05:12', creator: '高诗琼', version: 1, revision: '--' },
    { id: 'YS-202609-0005', project: PROJECTS[4], amounts: { labor: 1930000, mat: 3468500, equ: 670000, exp: 574000, sub: 2710000, other: 175400 },
      status: '审批通过', created: addDays(TODAY, -82) + ' 10:22:45', creator: '张生', version: 1, revision: '--' },
    { id: 'YS-202608-0006', project: PROJECTS[5], amounts: { labor: 3640000, mat: 6056800, equ: 1170000, exp: 918000, sub: 4800000, other: 243200 },
      status: '审批通过', created: addDays(TODAY, -102) + ' 14:31:08', creator: '曹张平', version: 1, revision: '--' },
    { id: 'YS-202611-0007', project: PROJECTS[6], amounts: { labor: 680000, mat: 1250000, equ: 320000, exp: 210000, sub: 100000, other: 20000 },
      status: '待审批', created: addDays(TODAY, -6) + ' 09:47:51', creator: '邓邝新', version: 1, revision: '--',
      approval: [{ node: '编制提交', by: '邓邝新', at: addDays(TODAY, -6) + ' 09:47', result: '已提交', opinion: '项目中标后首次编制预算，请审核。' }] },
    { id: 'YS-202611-0008', project: PROJECTS[7], amounts: { labor: 320000, mat: 560000, equ: 120000, exp: 90000, sub: 140000, other: 20000 },
      status: '已驳回', created: addDays(TODAY, -9) + ' 11:08:19', creator: '曹张平', version: 1, revision: '--',
      rejectReason: '材料预算中电缆单价高于当期信息价 8%，请复核后重新提交。',
      approval: [
        { node: '编制提交', by: '曹张平', at: addDays(TODAY, -9) + ' 11:08', result: '已提交', opinion: '按施工图预算量编制。' },
        { node: '成本中心审核', by: '王春海', at: addDays(TODAY, -8) + ' 15:30', result: '驳回', opinion: '电缆单价偏高，退回调整。' }
      ] }
  ];

  function genItems(amounts, budgetId, creator, created) {
    var items = [];
    var seq = 0;
    var NAME = { labor: '人工费', mat: '材料费', equ: '机械费', exp: '费用' };
    // 原「分包」并入人工、「其他」并入费用，保持项目预算总额不变
    var merged = {
      labor: (amounts.labor || 0) + (amounts.sub || 0),
      mat: amounts.mat || 0,
      equ: amounts.equ || 0,
      exp: (amounts.exp || 0) + (amounts.other || 0)
    };
    TYPES.forEach(function (t) {
      var total = merged[t.key] || 0;
      if (!total) return;
      var pool = SUBTYPES[t.key];
      var picks = t.key === 'exp' ? [0, 1, 3] : [0, 1];
      var ratios = t.key === 'exp' ? [0.45, 0.3, 0.25] : [0.6, 1];
      var allocated = 0;
      picks.forEach(function (idx, i) {
        var amt = i === picks.length - 1 ? +(total - allocated).toFixed(2) : +(total * ratios[i]).toFixed(2);
        allocated = +(allocated + amt).toFixed(2);
        seq++;
        items.push({
          id: budgetId + '-' + pad(seq),
          name: NAME[t.key] + (i === 0 ? '' : '（补充）'),
          type: t.key,
          subCode: pool[idx].code,
          subName: pool[idx].name,
          amount: amt,
          memo: i % 2 === 0 ? '按施工图预算量计取，含税综合单价' : '参照同期信息价及市场询价'
        });
      });
    });
    return items;
  }

  var BUDGETS = SEEDS.map(function (s) {
    var items = genItems(s.amounts, s.id, s.creator, s.created);
    return {
      id: s.id,
      project: s.project.name,
      projectCode: s.project.code,
      company: s.project.company,
      owner: s.project.owner,
      status: s.status,
      revision: s.revision || '--',
      version: s.version || 1,
      createdAt: s.created,
      creator: s.creator,
      updatedAt: s.created,
      reviseDate: '',
      reviseReason: '',
      remark: s.status === '已驳回' ? '按成本中心意见调整材料单价后重新提交。' : '',
      images: 2,
      files: 1,
      items: items,
      versions: s.version > 1 ? [{ version: 1, at: s.created, by: s.creator, total: sumItems(items) * 0.96, reason: '首次编制' }] : [],
      approval: s.approval || [
        { node: '编制提交', by: s.creator, at: s.created, result: '已提交', opinion: '按合同范围编制项目预算。' },
        { node: '成本中心审核', by: '王春海', at: s.created, result: '通过', opinion: '科目齐全，量价合理，同意。' },
        { node: '总经理审批', by: '张生', at: s.created, result: '通过', opinion: '同意执行，作为成本控制依据。' }
      ],
      rejectReason: s.rejectReason || ''
    };
  });

  function sumItems(items) {
    var t = 0;
    (items || []).forEach(function (it) { t += Number(it.amount) || 0; });
    return +t.toFixed(2);
  }

  function typeTotal(b, key) {
    var t = 0;
    (b.items || []).forEach(function (it) { if (it.type === key) t += Number(it.amount) || 0; });
    return +t.toFixed(2);
  }

  function totals(b) {
    var out = { labor: 0, mat: 0, equ: 0, exp: 0, total: 0 };
    TYPES.forEach(function (t) { out[t.key] = typeTotal(b, t.key); });
    out.total = sumItems(b.items);
    return out;
  }

  // 兼容旧版六类数据：分包并入人工、其他并入费用，保持金额不变
  function migrate(arr) {
    var changed = false;
    (arr || []).forEach(function (b) {
      (b.items || []).forEach(function (it) {
        if (it.type === 'sub') {
          it.type = 'labor'; it.subCode = 'LAB-004'; it.subName = '电力安装劳务分包'; changed = true;
        } else if (it.type === 'other') {
          it.type = 'exp'; it.subCode = 'EXP-006'; it.subName = '其他费用'; changed = true;
        }
      });
    });
    return changed;
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) {
        var arr = JSON.parse(raw);
        if (arr && arr.length) {
          if (migrate(arr)) localStorage.setItem(STORE, JSON.stringify(arr));
          return arr;
        }
      }
    } catch (e) { }
    return null;
  }

  var current = load();
  if (!current) { current = BUDGETS; localStorage.setItem(STORE, JSON.stringify(current)); }

  function save() { localStorage.setItem(STORE, JSON.stringify(window.YS.BUDGETS)); }

  function reset() {
    localStorage.removeItem(STORE);
    window.YS.BUDGETS = BUDGETS;
    localStorage.setItem(STORE, JSON.stringify(BUDGETS));
  }

  function find(id) { return window.YS.BUDGETS.filter(function (b) { return b.id === id; })[0]; }

  window.YS = {
    TODAY: TODAY,
    TODAY_STR: fmt(TODAY),
    TYPES: TYPES,
    SUBTYPES: SUBTYPES,
    addSubtype: addSubtype,
    nextSubtypeCode: nextSubtypeCode,
    STATUS: STATUS,
    PROJECTS: PROJECTS,
    BUDGETS: current,
    money: money,
    fmt: fmt,
    addDays: addDays,
    typeTotal: typeTotal,
    totals: totals,
    sumItems: sumItems,
    find: find,
    save: save,
    reset: reset,
    genItems: genItems
  };
})();
