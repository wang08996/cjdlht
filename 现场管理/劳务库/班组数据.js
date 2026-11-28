/* 郴江电力 · 现场管理 · 班组设置数据层 */
(function () {
  var KEY = 'cj_teams_v2';
  var INSURANCE_TYPES = ['项目险', '雇主责任险', '工伤险'];
  var APPROVAL_TEXT = { draft: '待提交', pending: '已提交待批准', approved: '已批准', rejected: '未批准' };
  var APPROVAL_CLS = { draft: 'tag-gray', pending: 'tag-orange', approved: 'tag-green', rejected: 'tag-red' };
  var STATE_TEXT = { active: '生效', disabled: '禁用' };
  var STATE_CLS = { active: 'tag-green', disabled: 'tag-gray' };

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function todayStr() {
    var d = new Date();
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function todayStamp() { return todayStr() + ' ' + new Date().toTimeString().slice(0, 5); }

  function seed() {
    return [
      { id: 'BZ-0001', name: '郴州配网组', dept: '郴州公司/电网运维中心', org: '郴州公司', leader: '刘建国', insurance: '项目险', members: ['刘建国', '陈立军'], labors: ['张强', '唐良辉'], approval: 'approved', state: 'active', applicant: '颜鹏', creator: 'A经理', createdAt: '2026-06-01 09:00', submittedAt: '2026-06-01 09:20', remark: '郴州城区 10kV 配网日常检修固定班组。' },
      { id: 'BZ-0002', name: '郴州营销组', dept: '郴州公司/营销部', org: '郴州公司', leader: '王大伟', insurance: '雇主责任险', members: ['王大伟', '李军'], labors: ['张二狗'], approval: 'approved', state: 'active', applicant: '颜鹏', creator: 'A经理', createdAt: '2026-06-01 09:00', submittedAt: '2026-06-01 09:25', remark: '城区营销与表计更换作业。' },
      { id: 'BZ-0003', name: '娄底配网', dept: '娄底公司/项目一部', org: '娄底公司', leader: '周正权', insurance: '工伤险', members: ['周正权'], labors: ['杨再建'], approval: 'approved', state: 'active', applicant: '周敏', creator: 'B经理', createdAt: '2026-06-01 09:00', submittedAt: '2026-06-02 10:10', remark: '娄底城区配网抢修。' },
      { id: 'BZ-0004', name: '常德配网', dept: '常德公司/项目一部', org: '常德公司', leader: '黄勇', insurance: '项目险', members: ['黄勇', '何文波'], labors: ['胡教成'], approval: 'approved', state: 'active', applicant: '周敏', creator: 'B经理', createdAt: '2026-06-01 09:00', submittedAt: '2026-06-03 08:40', remark: '常德配网改造项目驻点班组。' },
      { id: 'BZ-0005', name: '长沙配网', dept: '长沙公司/项目一部', org: '长沙公司', leader: '刘文兵', insurance: '雇主责任险', members: ['刘文兵'], labors: ['李维见'], approval: 'approved', state: 'active', applicant: '王春海', creator: '王春海', createdAt: '2026-06-01 09:00', submittedAt: '2026-06-04 14:00', remark: '' },
      { id: 'BZ-0006', name: '衡阳运检', dept: '衡阳公司/项目一部', org: '衡阳公司', leader: '张喜明', insurance: '工伤险', members: ['张喜明'], labors: ['刘海'], approval: 'approved', state: 'active', applicant: '王春海', creator: '王春海', createdAt: '2026-06-01 09:00', submittedAt: '2026-06-05 11:30', remark: '' },
      { id: 'BZ-0007', name: '郴州新能源一班', dept: '郴州公司/新能源管理中心', org: '郴州公司', leader: '朱伟林', insurance: '项目险', members: ['朱伟林'], labors: ['陈小兵'], approval: 'approved', state: 'disabled', applicant: '颜鹏', creator: 'A经理', createdAt: '2026-07-12 16:20', submittedAt: '2026-07-13 09:00', remark: '光伏项目收尾，班组暂时禁用。' },
      { id: 'BZ-0008', name: '常德营销组', dept: '常德公司/电网建设运维中心', org: '常德公司', leader: '何文波', insurance: '项目险', members: ['何文波'], labors: [], approval: 'draft', state: 'active', applicant: '周敏', creator: 'B经理', createdAt: '2026-11-20 10:00', submittedAt: '', remark: '草稿，待补充劳务人员后提交。' },
      { id: 'BZ-0009', name: '娄底运检组', dept: '娄底公司/项目一部', org: '娄底公司', leader: '周正权', insurance: '雇主责任险', members: ['周正权'], labors: ['杨再建'], approval: 'pending', state: 'active', applicant: '周敏', creator: 'B经理', createdAt: '2026-11-24 14:30', submittedAt: '2026-11-24 15:00', remark: '等待现场管理部批准。' },
      { id: 'BZ-0010', name: '长沙营销组', dept: '长沙公司/项目一部', org: '长沙公司', leader: '刘文兵', insurance: '工伤险', members: ['刘文兵'], labors: ['李维见'], approval: 'rejected', state: 'disabled', applicant: '王春海', creator: '王春海', createdAt: '2026-11-10 09:10', submittedAt: '2026-11-10 09:30', remark: '保险类型与作业风险不匹配，被驳回。' }
    ];
  }

  function load() {
    var list = null;
    try { var raw = localStorage.getItem(KEY); if (raw) list = JSON.parse(raw); } catch (e) { list = null; }
    if (!Array.isArray(list) || !list.length) {
      list = seed();
      save(list);
    }
    list.forEach(function (t) {
      t.members = Array.isArray(t.members) ? t.members : [];
      t.labors = Array.isArray(t.labors) ? t.labors : [];
      if (t.approval == null) t.approval = 'approved';
      if (t.state == null) t.state = 'active';
    });
    return list;
  }

  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  }

  function nextId(list) {
    var max = 0;
    (list || []).forEach(function (t) {
      var m = /^BZ-(\d+)$/.exec(t.id || '');
      if (m && +m[1] > max) max = +m[1];
    });
    return 'BZ-' + String(max + 1).padStart(4, '0');
  }

  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function countPeople(team) { return (team.members || []).length + (team.labors || []).length; }

  function namesText(arr, max) {
    max = max || 99;
    var a = Array.isArray(arr) ? arr : [];
    if (!a.length) return '';
    var t = a.slice(0, max).join('、');
    return a.length > max ? t + ' 等 ' + a.length + ' 人' : t;
  }

  function personInfo(name) {
    var list = (window.LW && LW.load) ? LW.load() : [];
    for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i];
    return null;
  }

  window.TEAM = {
    KEY: KEY,
    load: load,
    save: save,
    nextId: nextId,
    byId: byId,
    seed: seed,
    countPeople: countPeople,
    namesText: namesText,
    personInfo: personInfo,
    todayStr: todayStr,
    todayStamp: todayStamp,
    esc: esc,
    INSURANCE_TYPES: INSURANCE_TYPES,
    APPROVAL_TEXT: APPROVAL_TEXT,
    APPROVAL_CLS: APPROVAL_CLS,
    STATE_TEXT: STATE_TEXT,
    STATE_CLS: STATE_CLS
  };
})();
