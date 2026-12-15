/* 入职申请 · 数据层（window.OB）
   依赖：人事档案数据.js 的 window.HR（部门 / 岗位 / 身份证 / 编号 / 建档）
   口径：审批通过才写人事档案；员工类型决定档案状态（正式=在职，试用=试用期）
*/
(function () {
  'use strict';

  var KEY = 'cjdl_hr_onboard_v1';
  var VERSION = 1;

  var STATUS = {
    draft: { text: '草稿', cls: 'tag-gray' },
    running: { text: '审批中', cls: 'tag-blue' },
    approved: { text: '已通过', cls: 'tag-green' },
    rejected: { text: '已驳回', cls: 'tag-red' },
    withdrawn: { text: '已撤回', cls: 'tag-gray' }
  };

  var TYPES = {
    formal: { text: '正式员工', cls: 'tag-blue', archive: 'active' },
    probation: { text: '试用员工', cls: 'tag-orange', archive: 'probation' }
  };

  var SOURCES = ['社招', '校招', '内部推荐', '猎头', '其他'];
  var YEAR_OPTS = [1, 3, 5];

  var DB = { version: VERSION, offers: [] };

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmt(d) { return HR.fmt(d); }
  function fmtTime(d) { return HR.fmtTime(d); }
  function today() { return HR.today(); }
  function parse(s) { return HR.parse(s); }
  function addYears(d, n) { return HR.addYears(d, n); }
  function diffDays(a, b) { return HR.diffDays(a, b); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function num(v) {
    if (v === '' || v === null || v === undefined) return null;
    var n = Number(v);
    return isNaN(n) ? null : n;
  }

  /* ---------------- 存取 ---------------- */
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && d.offers) { DB = d; return; }
      }
    } catch (e) { }
    DB = { version: VERSION, offers: seed() };
    save();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { }
  }

  function nextNo() {
    var d = today();
    var prefix = 'RZ-' + d.getFullYear() + pad(d.getMonth() + 1) + '-';
    var max = 0;
    DB.offers.forEach(function (o) {
      if (o.id && o.id.indexOf(prefix) === 0) {
        var n = parseInt(o.id.slice(prefix.length), 10);
        if (!isNaN(n) && n > max) max = n;
      }
    });
    return prefix + ('000' + (max + 1)).slice(-4);
  }

  function byId(id) {
    return DB.offers.filter(function (o) { return o.id === id; })[0] || null;
  }

  function statusOf(o) { return STATUS[o.status] || STATUS.draft; }
  function typeOf(o) { return TYPES[o.empType] || TYPES.formal; }

  function flowNo() {
    var d = today();
    return 'LC-' + d.getFullYear() + pad(d.getMonth() + 1) + '-' + ('000' + (Math.floor(Math.random() * 900) + 100)).slice(-4);
  }

  /* ---------------- 校验 ---------------- */
  function validate(data, excludeId) {
    var errs = [];
    var name = String(data.name || '').trim();
    var idcard = String(data.idcard || '').toUpperCase().trim();
    var phone = String(data.phone || '').trim();
    var dept = String(data.dept || '').trim();
    var post = String(data.post || '').trim();
    var empType = data.empType;
    var source = String(data.source || '').trim();
    var hire = String(data.hireDate || '').trim();
    var years = +data.contractYears;
    var empNo = String(data.empNo || '').trim().toUpperCase();
    var sal = data.salary || {};

    if (!name) errs.push({ id: 'fName', msg: '请填写候选人姓名' });
    if (!idcard) errs.push({ id: 'fIdcard', msg: '请填写身份证号' });
    else if (!HR.idValid(idcard)) errs.push({ id: 'fIdcard', msg: '身份证号校验不通过' });
    else {
      var sameEmp = HR.EMPLOYEES.filter(function (e) { return e.idcard === idcard; })[0];
      if (sameEmp) errs.push({ id: 'fIdcard', msg: '该身份证已有员工档案（' + sameEmp.no + '）' });
      var sameOffer = DB.offers.filter(function (o) {
        return o.id !== excludeId && o.idcard === idcard && (o.status === 'draft' || o.status === 'running');
      })[0];
      if (sameOffer) errs.push({ id: 'fIdcard', msg: '该候选人已有在途入职申请（' + sameOffer.id + '）' });
    }
    if (!phone) errs.push({ id: 'fPhone', msg: '请填写手机号' });
    else if (!/^1[3-9]\d{9}$/.test(phone)) errs.push({ id: 'fPhone', msg: '手机号格式不正确' });
    if (!dept) errs.push({ id: 'fDept', msg: '请选择用人部门' });
    else if (HR.deptOptions().indexOf(dept) < 0) errs.push({ id: 'fDept', msg: '用人部门不在组织字典' });
    if (!post) errs.push({ id: 'fPost', msg: '请选择任职岗位' });
    else if (HR.POSTS.indexOf(post) < 0) errs.push({ id: 'fPost', msg: '岗位不在岗位字典' });
    if (!TYPES[empType]) errs.push({ id: 'fType', msg: '请选择员工类型' });
    if (!source) errs.push({ id: 'fSource', msg: '请选择招聘来源' });
    else if (SOURCES.indexOf(source) < 0) errs.push({ id: 'fSource', msg: '招聘来源不正确' });
    if (!hire) errs.push({ id: 'fHire', msg: '请选择拟入职日期' });
    else if (!parse(hire)) errs.push({ id: 'fHire', msg: '拟入职日期格式应为 YYYY-MM-DD' });
    else if (diffDays(today(), parse(hire)) < -30) errs.push({ id: 'fHire', msg: '拟入职日期不得早于今天 30 天以上' });
    if (YEAR_OPTS.indexOf(years) < 0) errs.push({ id: 'fYears', msg: '合同期限应为 1 / 3 / 5 年' });
    if (empNo) {
      if (HR.byNo(empNo)) errs.push({ id: 'fEmpNo', msg: '员工编号已存在于人事档案' });
      var used = DB.offers.filter(function (o) {
        return o.id !== excludeId && o.empNo === empNo && o.status !== 'withdrawn' && o.status !== 'rejected';
      })[0];
      if (used) errs.push({ id: 'fEmpNo', msg: '员工编号已被申请单 ' + used.id + ' 占用' });
    }
    if (!String(sal.joinDept || '').trim()) errs.push({ id: 'fJoinDept', msg: '请选择入职部门' });
    if (!String(sal.joinPost || '').trim()) errs.push({ id: 'fJoinPost', msg: '请选择任职岗位' });
    if (!String(sal.base || '').trim()) errs.push({ id: 'fBase', msg: '请填写基本工资' });
    else if (num(sal.base) === null || num(sal.base) < 0) errs.push({ id: 'fBase', msg: '基本工资应为不小于 0 的数字' });
    var intern = sal.internMonths === '' || sal.internMonths === undefined ? 0 : num(sal.internMonths);
    if (intern === null || intern < 0 || intern > 12) errs.push({ id: 'fIntern', msg: '实习期应为 0–12 个月' });
    if (empType === 'probation') {
      var pm = num(sal.probationMonths);
      if (pm === null || pm <= 0) errs.push({ id: 'fProbM', msg: '试用员工需填写试用期（月）' });
      if (String(sal.probationSalary || '').trim() === '') errs.push({ id: 'fProbPay', msg: '试用员工需填写试用期基本工资' });
      else if (num(sal.probationSalary) === null || num(sal.probationSalary) < 0) errs.push({ id: 'fProbPay', msg: '试用期基本工资应为不小于 0 的数字' });
    }
    if (String(sal.perf || '').trim() !== '' && (num(sal.perf) === null || num(sal.perf) < 0)) errs.push({ id: 'fPerf', msg: '绩效工资应为不小于 0 的数字' });
    if (!String(sal.start || '').trim()) errs.push({ id: 'fStart', msg: '请选择入职起薪日' });
    else if (!parse(sal.start)) errs.push({ id: 'fStart', msg: '入职起薪日格式应为 YYYY-MM-DD' });
    var baseN = num(sal.base), probN = num(sal.probationSalary);
    if (empType === 'probation' && baseN !== null && probN !== null && probN > baseN) {
      errs.push({ id: 'fProbPay', msg: '试用期基本工资高于基本工资，请确认', warn: true });
    }
    return errs;
  }

  function hasBlocking(errs) {
    return errs.filter(function (e) { return !e.warn; }).length > 0;
  }

  /* ---------------- 增删改 ---------------- */
  function add(data) {
    var id = nextNo();
    var o = {
      id: id, status: 'draft',
      name: data.name, idcard: String(data.idcard || '').toUpperCase(), phone: data.phone,
      edu: data.edu || '', school: data.school || '', major: data.major || '',
      workYears: data.workYears || '', address: data.address || '',
      emergency: data.emergency || '', emergencyPhone: data.emergencyPhone || '',
      dept: data.dept, post: data.post, empType: data.empType, source: data.source,
      hireDate: data.hireDate, contractYears: +data.contractYears || 3,
      empNo: String(data.empNo || '').toUpperCase(), remark: data.remark || '',
      salary: normalizeSalary(data.salary),
      attachments: data.attachments || [],
      applicant: '王春海', appliedAt: fmt(new Date()),
      submittedAt: '', flowNo: '', approvals: [],
      archiveNo: '', approvedAt: '', rejectedAt: '', withdrawnAt: '',
      logs: []
    };
    log(o, '创建入职申请');
    DB.offers.unshift(o);
    save();
    return o;
  }

  function normalizeSalary(s) {
    s = s || {};
    return {
      internMonths: s.internMonths === '' || s.internMonths === undefined ? 0 : +s.internMonths,
      base: s.base === '' || s.base === undefined ? '' : +s.base,
      probationMonths: s.probationMonths === '' || s.probationMonths === undefined ? 0 : +s.probationMonths,
      probationSalary: s.probationSalary === '' || s.probationSalary === undefined ? '' : +s.probationSalary,
      perf: s.perf === '' || s.perf === undefined ? '' : +s.perf,
      plan: s.plan || '', start: s.start || '', joinDept: s.joinDept || '', joinPost: s.joinPost || '',
      note: s.note || ''
    };
  }

  function update(o, data) {
    ['name', 'phone', 'edu', 'school', 'major', 'workYears', 'address', 'emergency', 'emergencyPhone',
      'dept', 'post', 'empType', 'source', 'hireDate', 'remark'].forEach(function (k) {
      if (data[k] !== undefined) o[k] = data[k];
    });
    o.idcard = String(data.idcard || '').toUpperCase();
    o.contractYears = +data.contractYears || o.contractYears;
    o.empNo = String(data.empNo || '').toUpperCase();
    o.salary = normalizeSalary(data.salary);
    if (data.attachments) o.attachments = data.attachments;
    log(o, '修改申请信息');
    save();
  }

  function remove(o) {
    DB.offers = DB.offers.filter(function (x) { return x.id !== o.id; });
    save();
  }

  function submit(o) {
    var errs = validate(o, o.id);
    if (hasBlocking(errs)) return { ok: false, errs: errs };
    o.status = 'running';
    o.submittedAt = fmtTime(new Date());
    o.flowNo = flowNo();
    o.rejectedAt = '';
    o.withdrawnAt = '';
    log(o, '提交入职申请，发起审批（流程实例 ' + o.flowNo + '）');
    save();
    return { ok: true, errs: errs };
  }

  function withdraw(o) {
    if (o.status !== 'running') return false;
    o.status = 'withdrawn';
    o.withdrawnAt = fmtTime(new Date());
    log(o, '发起人撤回申请，流程实例终止');
    save();
    return true;
  }

  function reject(o, opinion) {
    if (o.status !== 'running') return false;
    var by = '王鑫';
    o.approvals.push({ node: '流程中心审批', by: by, result: 'reject', opinion: opinion || '不同意', at: fmtTime(new Date()) });
    o.status = 'rejected';
    o.rejectedAt = fmtTime(new Date());
    log(o, '审批驳回：' + (opinion || '不同意') + '（' + by + '）');
    save();
    return true;
  }

  function approve(o) {
    if (o.status !== 'running') return { ok: false, msg: '该申请已结束，无法重复审批' };
    var empNo = o.empNo || HR.nextNo();
    if (HR.byNo(empNo)) return { ok: false, msg: '员工编号 ' + empNo + ' 已被占用，请修改后重试' };

    var dept = o.salary.joinDept || o.dept;
    var post = o.salary.joinPost || o.post;
    var contractStart = o.hireDate;
    var horse = parse(o.hireDate);
    var contractEnd = horse ? fmt(addYears(horse, o.contractYears)) : '';
    var emp = HR.addEmployee({
      no: empNo, name: o.name, dept: dept, post: post, phone: o.phone,
      idcard: o.idcard, edu: o.edu, hired: o.hireDate,
      status: TYPES[o.empType] ? TYPES[o.empType].archive : 'active',
      contractStart: contractStart, contractEnd: contractEnd,
      emergency: o.emergency, emergencyPhone: o.emergencyPhone,
      remark: '入职申请 ' + o.id + ' 转入；入职起薪日 ' + (o.salary.start || o.hireDate)
    });
    emp.sourceOfferId = o.id;
    emp.offerType = o.empType;
    emp.logs.push({ at: fmtTime(new Date()), by: '系统', text: '入职申请 ' + o.id + ' 审批通过，自动创建档案，状态' + (TYPES[o.empType] ? TYPES[o.empType].text : '') });

    var nodes = [{ name: '发起入职', approver: o.applicant, state: 'done', at: o.submittedAt, by: o.applicant, opinion: '提交入职申请' }];
    o.approvals.filter(function (a) { return a.result === 'pass'; }).forEach(function (a) {
      nodes.push({ name: a.node, approver: a.by, state: 'done', at: a.at, by: a.by, opinion: a.opinion || '同意' });
    });
    nodes.push({ name: '结束', approver: '—', state: 'done', at: fmtTime(new Date()), by: '系统' });
    emp.flows.push({
      id: 'SP-' + o.id.slice(3) + '-R', type: 'hire', status: 'approved',
      submitBy: o.applicant, submitAt: o.submittedAt, nodes: nodes,
      data: { hireDate: o.hireDate, offerId: o.id }, logs: []
    });
    HR.save();

    o.status = 'approved';
    o.archiveNo = empNo;
    o.approvedAt = fmtTime(new Date());
    o.approvals.push({ node: '建档', by: '系统', result: 'pass', opinion: '自动写入人事档案 ' + empNo, at: o.approvedAt });
    log(o, '审批通过，自动建档：' + empNo + '（档案状态' + (TYPES[o.empType] ? TYPES[o.empType].text : '') + '）');
    save();
    return { ok: true, emp: emp };
  }

  function log(o, text) {
    o.logs = o.logs || [];
    o.logs.push({ at: fmtTime(new Date()), by: '王春海', text: text });
  }

  /* ---------------- 统计 ---------------- */
  function stat() {
    var d = today();
    var prefix = d.getFullYear() + '-' + pad(d.getMonth() + 1);
    var s = { total: DB.offers.length, month: 0, running: 0, approved: 0, draft: 0, rejected: 0, withdrawn: 0 };
    DB.offers.forEach(function (o) {
      if (String(o.appliedAt || '').indexOf(prefix) === 0) s.month++;
      if (s[o.status] !== undefined) s[o.status]++;
    });
    return s;
  }

  /* ---------------- 种子 ---------------- */
  function seed() {
    var out = [];
    var t = today();

    function empByNo(no) {
      return HR.EMPLOYEES.filter(function (e) { return e.no === no; })[0];
    }
    function base(o) {
      o.applicant = '王春海';
      o.attachments = o.attachments || [];
      o.approvals = o.approvals || [];
      o.logs = [{ at: (o.submittedAt || o.appliedAt || fmtTime(t)), by: '王春海', text: '创建入职申请' }];
      return o;
    }
    function fromEmp(no, seq, type, salary, applied) {
      var e = empByNo(no);
      if (!e) return null;
      var o = base({
        id: 'RZ-202612-' + ('000' + seq).slice(-4), status: 'approved',
        name: e.name, idcard: e.idcard, phone: e.phone, edu: e.edu, school: '', major: '', workYears: '',
        address: '', emergency: e.emergency || '', emergencyPhone: e.emergencyPhone || '',
        dept: e.dept, post: e.post, empType: type, source: '社招',
        hireDate: e.hired, contractYears: 3, empNo: e.no, remark: '',
        salary: salary, applicant: '王春海', appliedAt: applied, submittedAt: applied + ' 09:20',
        flowNo: 'LC-202612-0' + (100 + seq), approvals: [
          { node: '部门负责人审批', by: HR.deptHead(e.dept), result: 'pass', opinion: '同意录用', at: applied + ' 15:10' },
          { node: '集团HR审批', by: '王鑫', result: 'pass', opinion: '同意', at: applied + ' 17:30' }
        ],
        archiveNo: e.no, approvedAt: applied + ' 17:31'
      });
      o.logs.push({ at: applied + ' 17:31', by: '系统', text: '审批通过，自动建档：' + e.no });
      e.sourceOfferId = o.id;
      e.offerType = type;
      return o;
    }

    var a1 = fromEmp('E1703', 1, 'probation', {
      internMonths: 0, base: 5200, probationMonths: 3, probationSalary: 4600, perf: 800,
      plan: '综合管理', start: '2026-09-15', joinDept: '常德公司/综合管理中心', joinPost: '综合管理员', note: '试用期三个月，转正后按绩效方案执行'
    }, '2026-09-05');
    var a2 = fromEmp('E1102', 2, 'formal', {
      internMonths: 0, base: 6800, probationMonths: 0, probationSalary: '', perf: 1200,
      plan: '新能源', start: '2025-03-10', joinDept: '郴州公司/新能源管理中心', joinPost: '安全员', note: ''
    }, '2025-02-20');
    var a3 = fromEmp('E1803', 3, 'formal', {
      internMonths: 0, base: 7200, probationMonths: 0, probationSalary: '', perf: 1500,
      plan: '设计管理', start: '2024-07-01', joinDept: '长沙公司/设计管理中心', joinPost: '设计员', note: ''
    }, '2024-06-12');
    if (a1) out.push(a1);
    if (a2) out.push(a2);
    if (a3) out.push(a3);

    out.push(base({
      id: 'RZ-202612-0004', status: 'running',
      name: '周子豪', idcard: HR.idCheck('43100219980506001'), phone: '13807350061',
      edu: '本科', school: '长沙理工大学', major: '电气工程及其自动化', workYears: '4', address: '郴州市北湖区',
      emergency: '周建国', emergencyPhone: '13907350062',
      dept: '长沙公司/电网建设运维管理中心', post: '电工', empType: 'formal', source: '社招',
      hireDate: fmt(new Date(t.getTime() + 12 * 86400000)), contractYears: 3, empNo: '', remark: '',
      salary: { internMonths: 0, base: 7500, probationMonths: 0, probationSalary: '', perf: 1000, plan: '电网建设运维', start: fmt(new Date(t.getTime() + 12 * 86400000)), joinDept: '长沙公司/电网建设运维管理中心', joinPost: '电工', note: '' },
      appliedAt: fmt(new Date(t.getTime() - 3 * 86400000)), submittedAt: fmtTime(new Date(t.getTime() - 2 * 86400000)),
      flowNo: 'LC-202612-0104',
      approvals: [{ node: '部门负责人审批', by: '郑浩', result: 'pass', opinion: '同意，按电工岗定薪', at: fmtTime(new Date(t.getTime() - 86400000)) }]
    }));

    out.push(base({
      id: 'RZ-202612-0005', status: 'running',
      name: '唐雨欣', idcard: HR.idCheck('43100219960412002'), phone: '13707350063',
      edu: '本科', school: '湖南大学', major: '会计学', workYears: '3', address: '郴州市苏仙区',
      emergency: '唐志刚', emergencyPhone: '13807350064',
      dept: '集团总部/财务部', post: '会计', empType: 'probation', source: '内部推荐',
      hireDate: fmt(new Date(t.getTime() + 20 * 86400000)), contractYears: 3, empNo: '', remark: '',
      salary: { internMonths: 0, base: 6000, probationMonths: 3, probationSalary: 5200, perf: 600, plan: '财务', start: fmt(new Date(t.getTime() + 20 * 86400000)), joinDept: '集团总部/财务部', joinPost: '会计', note: '内部推荐，试用期三个月' },
      appliedAt: fmt(new Date(t.getTime() - 86400000)), submittedAt: fmtTime(new Date(t.getTime() - 7200000)),
      flowNo: 'LC-202612-0105', approvals: []
    }));

    out.push(base({
      id: 'RZ-202612-0006', status: 'draft',
      name: '李思远', idcard: HR.idCheck('43100219970923003'), phone: '13607350065',
      edu: '专科', school: '湖南电力职业技术学院', major: '发电厂及电力系统', workYears: '2', address: '郴州市桂阳县',
      emergency: '李国平', emergencyPhone: '13907350066',
      dept: '郴州公司/新能源管理中心', post: '安全员', empType: 'formal', source: '校招',
      hireDate: fmt(new Date(t.getTime() + 25 * 86400000)), contractYears: 3, empNo: '', remark: '待补齐体检报告',
      salary: { internMonths: 0, base: 5600, probationMonths: 0, probationSalary: '', perf: 800, plan: '新能源', start: fmt(new Date(t.getTime() + 25 * 86400000)), joinDept: '郴州公司/新能源管理中心', joinPost: '安全员', note: '' },
      appliedAt: fmt(t), submittedAt: '', flowNo: '', approvals: []
    }));

    out.push(base({
      id: 'RZ-202612-0007', status: 'rejected',
      name: '王倩', idcard: HR.idCheck('43100219950518004'), phone: '13507350067',
      edu: '本科', school: '湘潭大学', major: '档案学', workYears: '5', address: '常德市武陵区',
      emergency: '王建军', emergencyPhone: '13807350068',
      dept: '常德公司/综合管理中心', post: '资料员', empType: 'probation', source: '社招',
      hireDate: fmt(new Date(t.getTime() + 10 * 86400000)), contractYears: 3, empNo: '', remark: '',
      salary: { internMonths: 0, base: 5000, probationMonths: 3, probationSalary: 4400, perf: 500, plan: '综合管理', start: fmt(new Date(t.getTime() + 10 * 86400000)), joinDept: '常德公司/综合管理中心', joinPost: '资料员', note: '' },
      appliedAt: fmt(new Date(t.getTime() - 8 * 86400000)), submittedAt: fmtTime(new Date(t.getTime() - 7 * 86400000)),
      flowNo: 'LC-202612-0107',
      approvals: [{ node: '部门负责人审批', by: '李强', result: 'reject', opinion: '岗位编制已满，暂不补员', at: fmtTime(new Date(t.getTime() - 6 * 86400000)) }],
      rejectedAt: fmtTime(new Date(t.getTime() - 6 * 86400000))
    }));

    out.push(base({
      id: 'RZ-202612-0008', status: 'withdrawn',
      name: '赵子涵', idcard: HR.idCheck('43100219981202005'), phone: '13407350069',
      edu: '本科', school: '南华大学', major: '工商管理', workYears: '1', address: '娄底市娄星区',
      emergency: '赵敏', emergencyPhone: '13707350070',
      dept: '娄底公司/综合管理中心', post: '综合管理员', empType: 'formal', source: '社招',
      hireDate: fmt(new Date(t.getTime() + 15 * 86400000)), contractYears: 3, empNo: '', remark: '候选人薪酬未达成一致',
      salary: { internMonths: 0, base: 4800, probationMonths: 0, probationSalary: '', perf: 600, plan: '综合管理', start: fmt(new Date(t.getTime() + 15 * 86400000)), joinDept: '娄底公司/综合管理中心', joinPost: '综合管理员', note: '' },
      appliedAt: fmt(new Date(t.getTime() - 5 * 86400000)), submittedAt: fmtTime(new Date(t.getTime() - 4 * 86400000)),
      flowNo: 'LC-202612-0108', approvals: [],
      withdrawnAt: fmtTime(new Date(t.getTime() - 3 * 86400000))
    }));

    HR.save();
    return out;
  }

  /* ---------------- 对外 ---------------- */
  var OB = {
    KEY: KEY, STATUS: STATUS, TYPES: TYPES, SOURCES: SOURCES, YEAR_OPTS: YEAR_OPTS,
    get OFFERS() { return DB.offers; },
    list: function () { return DB.offers; },
    byId: byId, statusOf: statusOf, typeOf: typeOf,
    validate: validate, hasBlocking: hasBlocking,
    add: add, update: update, remove: remove,
    submit: submit, approve: approve, reject: reject, withdraw: withdraw,
    stat: stat, nextNo: nextNo,
    reset: function () {
      try { localStorage.removeItem(KEY); } catch (e) { }
      DB = { version: VERSION, offers: seed() };
      save();
    },
    esc: esc,
    fmt: fmt, fmtTime: fmtTime, parse: parse, addYears: addYears, diffDays: diffDays, today: today,
    salaryText: function (o) {
      var s = o.salary || {};
      var parts = [];
      if (+s.internMonths > 0) parts.push('实习期 ' + s.internMonths + ' 个月，基本工资 ' + s.base + ' 元/月');
      else parts.push('基本工资 ' + s.base + ' 元/月');
      if (o.empType === 'probation') parts.push('试用期 ' + s.probationMonths + ' 个月，试用期基本工资 ' + s.probationSalary + ' 元/月');
      if (s.perf !== '' && s.perf !== undefined) parts.push('绩效工资 ' + s.perf + ' 元/月，按 ' + (s.plan || '—') + ' 部门绩效提成方案执行');
      parts.push('入职起薪日 ' + (s.start || '—'));
      return parts.join('；');
    }
  };

  load();
  window.OB = OB;
})();
