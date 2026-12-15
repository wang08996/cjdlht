/* =============================================================
   人事档案 · 共享演示数据与业务规则
   口径取自演示系统 demo.cjdlkj.com/ahres/humanres/employee-archive：
   部门树、列表字段、状态、职称/资格证书、入职/转岗/离职审批、导入导出。
   人员姓名 / 工号 / 部门 / 身份证与「人员证件资质维护」保持一致；
   数据存 localStorage，首次进入自动铺 40 条演示档案。
   ============================================================= */
(function () {
  'use strict';

  var KEY = 'cjdl_hr_archive_v1';

  /* ---------------- 日期工具 ---------------- */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmt(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fmtTime(d) { return fmt(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function parse(s) {
    var p = String(s || '').split('-');
    if (p.length < 3) return null;
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(d.getTime()) ? null : d;
  }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function addMonths(d, n) { var x = new Date(d.getTime()); x.setMonth(x.getMonth() + n); return x; }
  function addYears(d, n) { var x = new Date(d.getTime()); x.setFullYear(x.getFullYear() + n); return x; }
  function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function diffDays(a, b) { return Math.round((b.getTime() - a.getTime()) / 86400000); }

  /* ---------------- 身份证 ---------------- */
  var IDW = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  var IDC = '10X98765432';
  function idCheck(pre17) {
    var s = 0;
    for (var i = 0; i < 17; i++) s += (+pre17.charAt(i)) * IDW[i];
    return pre17 + IDC.charAt(s % 11);
  }
  function idValid(id) {
    id = String(id || '').toUpperCase();
    if (!/^\d{17}[\dX]$/.test(id)) return false;
    return idCheck(id.slice(0, 17)) === id;
  }
  function idBirth(id) {
    var s = String(id || '');
    if (s.length < 14) return '';
    return s.slice(6, 10) + '-' + s.slice(10, 12) + '-' + s.slice(12, 14);
  }
  function idGender(id) {
    var s = String(id || '');
    if (s.length < 17) return '';
    return (+s.charAt(16)) % 2 === 1 ? '男' : '女';
  }
  function ageOf(id) {
    var b = parse(idBirth(id));
    if (!b) return '';
    var t = today(), a = t.getFullYear() - b.getFullYear();
    if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) a--;
    return a;
  }

  /* ---------------- 组织 / 字典 ---------------- */
  var DEPTS = [
    { name: '集团总部', children: [{ name: '财务部' }, { name: '行政人事部' }, { name: '经营管理中心' }] },
    { name: '郴州公司', children: [
      { name: '电网建设运维管理中心' }, { name: '新能源管理中心' }, { name: '设计管理中心' },
      { name: '工程管理中心' }, { name: '综合管理中心' }
    ] },
    { name: '娄底公司', children: [{ name: '综合管理中心' }] },
    { name: '常德公司', children: [{ name: '综合管理中心' }] },
    { name: '长沙公司', children: [{ name: '电网建设运维管理中心' }, { name: '设计管理中心' }] }
  ];

  var DEPT_LIST = [];
  DEPTS.forEach(function (r) {
    DEPT_LIST.push({ path: r.name, name: r.name, level: 1 });
    (r.children || []).forEach(function (c) {
      DEPT_LIST.push({ path: r.name + '/' + c.name, name: c.name, level: 2, parent: r.name });
    });
  });

  var POSTS = ['部门负责人', '区域公司负责人', '项目经理', '项目总工', '财务负责人', '财务人员', '会计', '出纳',
    '人力资源专员', '行政专员', '信息化管理员', '经营管理专员', '采购专员', '预算员', '安全员', '安全总监',
    '质检员', '施工员', '资料员', '电工', '登高作业人员', '焊工', '电气试验员', '设计员', '综合管理员', '客服专员'];

  var EDUS = ['博士研究生', '硕士研究生', '本科', '专科', '中专', '高中及以下'];
  var BANKS = ['中国建设银行郴州北湖支行', '中国工商银行郴州分行营业部', '中国农业银行郴州苏仙支行',
    '中国银行郴州分行', '长沙银行郴州分行', '中国邮政储蓄银行郴州五岭支行', '湖南农商银行郴州支行'];

  var STATUS = {
    pending: { text: '待入职', cls: 'tag-orange' },
    probation: { text: '试用期', cls: 'tag-blue' },
    active: { text: '在职', cls: 'tag-green' },
    leaving: { text: '离职审批中', cls: 'tag-orange' },
    left: { text: '离职', cls: 'tag-gray' }
  };

  var HEADS = {
    '集团总部': '王鑫',
    '集团总部/财务部': '吕群艳',
    '集团总部/行政人事部': '王鑫',
    '集团总部/经营管理中心': '王艳',
    '郴州公司': '刘洋',
    '郴州公司/电网建设运维管理中心': '王五',
    '郴州公司/新能源管理中心': '刘洋',
    '郴州公司/设计管理中心': '何伟',
    '郴州公司/工程管理中心': '唐勇',
    '郴州公司/综合管理中心': '肖敏',
    '娄底公司/综合管理中心': '赵磊',
    '常德公司/综合管理中心': '李强',
    '长沙公司/电网建设运维管理中心': '郑浩',
    '长沙公司/设计管理中心': '陈晨'
  };

  var HR_APPROVERS = ['王鑫', '叶安', '龚丽娟'];

  /* 系统账号（绑定账号下拉）：account / 昵称 */
  var USERS = [
    { account: 'admin', name: '郴江管理员2' }, { account: 'wangch', name: '王春海' },
    { account: 'liuchp', name: '刘楚攀' }, { account: 'zhangsan', name: '张三' },
    { account: 'lvyq', name: '吕群艳' }, { account: 'chenxh', name: '陈旭红' },
    { account: 'tanlz', name: '谭丽珍' }, { account: 'yantl', name: '颜铁丽' },
    { account: 'wangxin', name: '王鑫' }, { account: 'yean', name: '叶安' },
    { account: 'gonglj', name: '龚丽娟' }, { account: 'wangyan', name: '王艳' },
    { account: 'liaojie', name: '廖洁' }, { account: 'lizl', name: '李宗霖' },
    { account: 'liuyang', name: '刘洋' }, { account: 'wangwu', name: '王五' },
    { account: 'yanpeng', name: '颜鹏' }, { account: 'caozp', name: '曹张平' },
    { account: 'pengqian', name: '彭倩' }, { account: 'yangjia', name: '杨佳' },
    { account: 'huangxi', name: '黄曦' }, { account: 'liumei', name: '刘媚' },
    { account: 'zhoukai', name: '周凯' }, { account: 'dengchao', name: '邓超' },
    { account: 'luojing', name: '罗静' }, { account: 'hewei', name: '何伟' },
    { account: 'tangyong', name: '唐勇' }, { account: 'jiangtao', name: '蒋涛' },
    { account: 'xiaomin', name: '肖敏' }, { account: 'zhaolei', name: '赵磊' },
    { account: 'sunqian', name: '孙倩' }, { account: 'liqiang', name: '李强' },
    { account: 'wufang', name: '吴芳' }, { account: 'zhenghao', name: '郑浩' },
    { account: 'fengmin', name: '冯敏' }, { account: 'chenchen', name: '陈晨' },
    { account: 'zhaogq', name: '赵国庆' }, { account: 'zhouwb', name: '周文博' },
    { account: 'dengyx', name: '邓雨欣' }, { account: 'hujianguo', name: '胡建国' },
    { account: 'luoxy', name: '罗小燕' }
  ];

  /* ---------------- 演示档案（no, 姓名, 部门, 岗位, 身份证前17位, 手机, 入职, 状态, 学历, 账号） ---------------- */
  var RAW = [
    ['E1000', '郴江管理员2', '集团总部', '信息化管理员', '43100219880203001', '18818260272', '2015-05-06', 'active', '本科', 'admin'],
    ['E1012', '刘楚攀', '集团总部', '综合管理员', '43100219910516002', '13975512901', '2017-03-20', 'active', '本科', 'liuchp'],
    ['E1010', '张三', '集团总部/财务部', '采购专员', '43102219900920460', '15899659678', '2022-04-11', 'active', '专科', 'zhangsan'],
    ['E1001', '吕群艳', '集团总部/财务部', '财务负责人', '43100219900112002', '13875522106', '2019-03-11', 'active', '本科', 'lvyq'],
    ['E1002', '陈旭红', '集团总部/财务部', '会计', '43100219871205004', '13907351278', '2018-07-02', 'active', '本科', 'chenxh'],
    ['E1003', '谭丽珍', '集团总部/财务部', '出纳', '43100219920318002', '18975587320', '2020-05-19', 'active', '专科', 'tanlz'],
    ['E1011', '颜铁丽', '集团总部/财务部', '会计', '43100219940812006', '13787359901', '2021-03-08', 'active', '本科', 'yantl'],
    ['E1004', '王鑫', '集团总部/行政人事部', '部门负责人', '43100219850620001', '13907359218', '2016-09-01', 'active', '本科', 'wangxin'],
    ['E1005', '叶安', '集团总部/行政人事部', '人力资源专员', '43100219940822001', '15873586172', '2021-04-06', 'active', '本科', 'yean'],
    ['E1006', '龚丽娟', '集团总部/行政人事部', '行政专员', '43100219951102002', '18975572635', '2022-02-14', 'active', '专科', 'gonglj'],
    ['E1013', '邓雨欣', '集团总部/行政人事部', '人力资源专员', '43100219990512002', '15773518829', '2026-12-15', 'pending', '本科', 'dengyx'],
    ['E1007', '王艳', '集团总部/经营管理中心', '部门负责人', '43100219831109002', '13875589216', '2015-11-23', 'active', '本科', 'wangyan'],
    ['E1008', '廖洁', '集团总部/经营管理中心', '采购专员', '43100219960214004', '15173580276', '2021-08-16', 'active', '本科', 'liaojie'],
    ['E1009', '李宗霖', '集团总部/经营管理中心', '经营管理专员', '43100219910527001', '18607359827', '2019-10-08', 'active', '硕士', 'lizl'],
    ['E1201', '刘洋', '郴州公司/新能源管理中心', '区域公司负责人', '43100219890406003', '13907350168', '2017-02-20', 'active', '本科', 'liuyang'],
    ['E1202', '周凯', '郴州公司/新能源管理中心', '电气试验员', '43100219951019004', '13975533876', '2020-11-02', 'active', '专科', 'zhoukai'],
    ['E1203', '邓超', '郴州公司/新能源管理中心', '电工', '43100219960924001', '18711587621', '2023-03-06', 'active', '专科', 'dengchao'],
    ['E1204', '周文博', '郴州公司/新能源管理中心', '电气试验员', '43100219980605001', '18973526718', '2026-12-01', 'pending', '本科', 'zhouwb'],
    ['E1101', '王五', '郴州公司/电网建设运维管理中心', '部门负责人', '43100219800913001', '13707355289', '2026-09-01', 'probation', '本科', 'wangwu'],
    ['E1102', '颜鹏', '郴州公司/电网建设运维管理中心', '项目经理', '43100219860721003', '15807353320', '2016-03-21', 'active', '本科', 'yanpeng'],
    ['E1103', '曹张平', '郴州公司/电网建设运维管理中心', '安全员', '43100219900105003', '13907352176', '2018-05-14', 'active', '专科', 'caozp'],
    ['E1104', '彭倩', '郴州公司/电网建设运维管理中心', '电工', '43100219970716002', '18907351269', '2020-09-07', 'active', '专科', 'pengqian'],
    ['E1105', '杨佳', '郴州公司/电网建设运维管理中心', '电工', '43100219920928001', '15107350861', '2019-04-15', 'active', '专科', 'yangjia'],
    ['E1106', '黄曦', '郴州公司/电网建设运维管理中心', '登高作业人员', '43100219931211003', '15907353672', '2021-06-28', 'active', '中专', 'huangxi'],
    ['E1107', '刘媚', '郴州公司/电网建设运维管理中心', '资料员', '43100219980803002', '13786582790', '2022-07-11', 'active', '专科', 'liumei'],
    ['E1301', '罗静', '郴州公司/设计管理中心', '设计员', '43100219920307004', '13873550627', '2018-09-17', 'active', '本科', 'luojing'],
    ['E1302', '何伟', '郴州公司/设计管理中心', '项目经理', '43100219850815003', '13907355118', '2015-07-06', 'active', '本科', 'hewei'],
    ['E1401', '唐勇', '郴州公司/工程管理中心', '部门负责人', '43100219871023003', '13807359376', '2016-12-05', 'active', '本科', 'tangyong'],
    ['E1402', '蒋涛', '郴州公司/工程管理中心', '焊工', '43100219910729005', '15115558792', '2019-08-26', 'active', '中专', 'jiangtao'],
    ['E1403', '胡建国', '郴州公司/工程管理中心', '施工员', '43100219850918004', '13907355627', '2017-09-12', 'active', '专科', 'hujianguo'],
    ['E1501', '肖敏', '郴州公司/综合管理中心', '部门负责人', '43100219940612004', '18873561126', '2021-05-10', 'active', '本科', 'xiaomin'],
    ['E1601', '赵磊', '娄底公司/综合管理中心', '部门负责人', '43130219840315001', '13907388625', '2013-10-21', 'active', '本科', 'zhaolei'],
    ['E1602', '孙倩', '娄底公司/综合管理中心', '资料员', '43130219971108002', '15115887230', '2022-04-18', 'active', '专科', 'sunqian'],
    ['E1701', '李强', '常德公司/综合管理中心', '部门负责人', '43070219880520003', '13907368721', '2017-06-12', 'active', '本科', 'liqiang'],
    ['E1702', '吴芳', '常德公司/综合管理中心', '安全员', '43070219931026004', '13873662715', '2020-08-03', 'active', '本科', 'wufang'],
    ['E1703', '罗小燕', '常德公司/综合管理中心', '综合管理员', '43070219971120002', '13873629915', '2026-09-15', 'probation', '本科', 'luoxy'],
    ['E1801', '郑浩', '长沙公司/电网建设运维管理中心', '部门负责人', '43010219861201003', '13907312385', '2016-04-25', 'active', '本科', 'zhenghao'],
    ['E1802', '冯敏', '长沙公司/电网建设运维管理中心', '电工', '43010219950517002', '15807491263', '2021-11-08', 'active', '专科', 'fengmin'],
    ['E1803', '陈晨', '长沙公司/设计管理中心', '设计员', '43010219980214004', '13574852231', '2023-07-03', 'active', '本科', 'chenchen'],
    ['E1901', '赵国庆', '郴州公司/工程管理中心', '电工', '43100219821001003', '13975512608', '2012-05-08', 'left', '中专', 'zhaogq']
  ];

  /* ---------------- 证书种子 ---------------- */
  var CERT_SEED = {
    '郴江管理员2': [['title', '工程师']],
    '张三': [['title', '工程师'], ['cert', '中级会计师']],
    '吕群艳': [['title', '高级会计师'], ['cert', '注册会计师']],
    '陈旭红': [['title', '会计师'], ['cert', '中级经济师']],
    '谭丽珍': [['title', '助理会计师']],
    '颜铁丽': [['title', '会计师']],
    '王鑫': [['title', '高级人力资源管理师'], ['cert', '一级企业人力资源管理师']],
    '叶安': [['title', '人力资源管理师'], ['cert', '劳动关系协调员']],
    '王艳': [['title', '高级经济师'], ['cert', '招标师']],
    '廖洁': [['title', '经济师'], ['cert', '采购与供应管理师']],
    '李宗霖': [['title', '经济师']],
    '王五': [['title', '高级工程师'], ['cert', '一级建造师（机电工程）']],
    '颜鹏': [['title', '工程师'], ['cert', '二级建造师（机电工程）']],
    '曹张平': [['title', '工程师'], ['cert', '安全生产考核合格证（C类）']],
    '彭倩': [['cert', '特种作业操作证（高压电工作业）']],
    '杨佳': [['cert', '特种作业操作证（低压电工作业）']],
    '黄曦': [['cert', '特种作业操作证（高处作业）']],
    '刘媚': [['title', '助理工程师'], ['cert', '资料员岗位证']],
    '周凯': [['title', '工程师'], ['cert', '电气试验专项资格']],
    '邓超': [['cert', '特种作业操作证（低压电工作业）']],
    '罗静': [['title', '工程师'], ['cert', '注册电气工程师（供配电）']],
    '何伟': [['title', '高级工程师'], ['cert', '一级建造师（机电工程）']],
    '唐勇': [['title', '高级工程师'], ['cert', '一级建造师（建筑工程）']],
    '蒋涛': [['cert', '特种作业操作证（焊接与热切割）']],
    '胡建国': [['title', '工程师'], ['cert', '施工员岗位证']],
    '肖敏': [['title', '经济师']],
    '赵磊': [['title', '高级工程师']],
    '李强': [['title', '工程师'], ['cert', '二级建造师（市政公用工程）']],
    '吴芳': [['cert', '安全生产考核合格证（C类）']],
    '郑浩': [['title', '高级工程师'], ['cert', '一级建造师（机电工程）']],
    '冯敏': [['cert', '特种作业操作证（高压电工作业）']],
    '陈晨': [['title', '助理工程师']],
    '赵国庆': [['cert', '特种作业操作证（低压电工作业）']],
    '罗小燕': [['title', '助理经济师']]
  };

  var EMERGENCY = {
    '郴江管理员2': ['王春海', '13907350011'], '刘楚攀': ['刘建国', '13907350012'],
    '张三': ['张德明', '13707350013'], '吕群艳': ['李慧', '13807350014'],
    '陈旭红': ['陈立新', '13907350015'], '谭丽珍': ['谭志强', '13807350016'],
    '颜铁丽': ['颜国庆', '13907350017'], '王鑫': ['周敏', '13807350018'],
    '叶安': ['叶长青', '13907350019'], '龚丽娟': ['龚建平', '13807350020'],
    '邓雨欣': ['邓志刚', '13907350021'], '王艳': ['刘志远', '13807350022'],
    '廖洁': ['廖文斌', '13907350023'], '李宗霖': ['李国华', '13807350024'],
    '刘洋': ['周婷', '13907350025'], '周凯': ['周振华', '13807350026'],
    '邓超': ['邓海军', '13907350027'], '周文博': ['周立群', '13807350028'],
    '王五': ['王芳', '13907350029'], '颜鹏': ['颜晓东', '13807350030'],
    '曹张平': ['曹丽', '13907350031'], '彭倩': ['彭志刚', '13807350032'],
    '杨佳': ['杨树林', '13907350033'], '黄曦': ['黄建国', '13807350034'],
    '刘媚': ['刘志强', '13907350035'], '罗静': ['罗永红', '13807350036'],
    '何伟': ['何小林', '13907350037'], '唐勇': ['唐丽华', '13807350038'],
    '蒋涛': ['蒋国庆', '13907350039'], '胡建国': ['胡小梅', '13807350040'],
    '肖敏': ['肖志刚', '13907350041'], '赵磊': ['赵敏', '13807350042'],
    '孙倩': ['孙国平', '13907350043'], '李强': ['李慧', '13807350044'],
    '吴芳': ['吴建平', '13907350045'], '罗小燕': ['罗志强', '13907350046'],
    '郑浩': ['郑丽', '13907350047'], '冯敏': ['冯建国', '13807350048'],
    '陈晨': ['陈志远', '13907350049'], '赵国庆': ['赵小兰', '13807350050']
  };

  /* ---------------- 流程节点 ---------------- */
  function nodesFor(type, emp, data) {
    var head = HEADS[emp.dept] || '王鑫';
    if (type === 'hire') return [
      { name: '发起入职', approver: '王春海' },
      { name: '部门负责人审批', approver: head },
      { name: '集团HR审批', approver: HR_APPROVERS.join('、') },
      { name: '结束', approver: '—' }
    ];
    if (type === 'transfer') return [
      { name: '发起转岗', approver: '王春海' },
      { name: '现部门负责人审批', approver: head },
      { name: '待转部门负责人审批', approver: HEADS[data.toDept] || '王鑫' },
      { name: '集团HR审批', approver: HR_APPROVERS.join('、') },
      { name: '结束', approver: '—' }
    ];
    return [
      { name: '发起离职', approver: '王春海' },
      { name: '部门负责人审批', approver: head },
      { name: '集团HR审批', approver: HR_APPROVERS.join('、') },
      { name: '结束', approver: '—' }
    ];
  }

  var flowSeq = 0;
  function flowId(type) {
    var d = today();
    var prefix = 'SP-' + d.getFullYear() + pad(d.getMonth() + 1) + '-';
    var max = 0;
    ((typeof DB !== 'undefined' && DB.employees) || []).forEach(function (e) {
      (e.flows || []).forEach(function (f) {
        if (f.id && f.id.indexOf(prefix) === 0) {
          var n = parseInt(f.id.slice(prefix.length), 10);
          if (!isNaN(n) && n > max) max = n;
        }
      });
    });
    if (max > flowSeq) flowSeq = max;
    flowSeq++;
    return prefix + ('000' + flowSeq).slice(-4);
  }

  function mkFlow(emp, type, opt) {
    opt = opt || {};
    var nodes = nodesFor(type, emp, opt.data || {});
    var approved = opt.approved == null ? 0 : opt.approved;
    var status = opt.status || 'running';
    var base = opt.submitAt ? new Date(opt.submitAt) : new Date();
    var stepMs = 36 * 3600000;
    nodes.forEach(function (n, i) {
      if (status === 'approved') {
        n.state = 'done';
        n.at = fmtTime(new Date(base.getTime() + (i + 1) * stepMs));
        n.by = n.approver.split('、')[0];
        n.opinion = i === nodes.length - 1 ? '' : '同意';
      } else if (i < approved) {
        n.state = 'done';
        n.at = fmtTime(new Date(base.getTime() + (i + 1) * stepMs));
        n.by = n.approver.split('、')[0];
        n.opinion = '同意';
      } else if (i === approved && status === 'running') {
        n.state = 'cur';
      } else if (i === approved && status === 'rejected') {
        n.state = 'reject';
        n.at = fmtTime(new Date(base.getTime() + (i + 1) * stepMs));
        n.by = n.approver.split('、')[0];
        n.opinion = opt.opinion || '资料不齐，退回补充';
      } else {
        n.state = 'wait';
      }
    });
    return {
      id: opt.id || flowId(type), type: type, status: status,
      submitBy: '王春海', submitAt: opt.submitAt ? fmtTime(new Date(opt.submitAt)) : fmtTime(new Date()),
      nodes: nodes, data: opt.data || {}, logs: []
    };
  }

  /* ---------------- 生成档案 ---------------- */
  function buildEmployee(row, idx) {
    var t = today();
    var hired = parse(row[6]);
    var status = row[7];
    var contractStart = hired, contractEnd = addYears(hired, 3);
    var guard = 0;
    while (contractEnd < t && guard++ < 8) { contractStart = contractEnd; contractEnd = addYears(contractStart, 3); }
    if (status === 'left') contractEnd = parse('2026-06-30');

    var em = {
      id: row[0], no: row[0], name: row[1], dept: row[2], post: row[3],
      phone: row[5], account: row[9], idcard: idCheck(row[4]), edu: row[8],
      hired: fmt(hired), status: status,
      contractStart: fmt(contractStart), contractEnd: fmt(contractEnd),
      bankName: BANKS[idx % BANKS.length],
      bankNo: '6217' + String(100000000000000 + idx * 7919).slice(0, 15),
      emergency: '', emergencyPhone: '', remark: '',
      certs: [], flows: [], logs: [],
      createdBy: '王春海', createdAt: fmtTime(addDays(hired, -7)), updatedAt: fmtTime(addDays(hired, -7))
    };
    var ec = EMERGENCY[em.name];
    if (ec) { em.emergency = ec[0]; em.emergencyPhone = ec[1]; }
    if (em.name === '张三') em.phone = '15899659678';

    var cs = CERT_SEED[em.name] || [];
    cs.forEach(function (c, i) {
      em.certs.push({
        id: 'C' + row[0] + '-' + (i + 1), type: c[0], name: c[1],
        file: i === 0 ? c[1] + '.pdf' : '', at: em.hired, by: '王春海'
      });
    });

    /* 入职审批：在职 / 试用期 / 离职均有已通过的入职审批 */
    if (status !== 'pending') {
      em.flows.push(mkFlow(em, 'hire', {
        status: 'approved', approved: 9,
        submitAt: addDays(hired, -7), data: { hireDate: em.hired }
      }));
    }
    if (em.name === '周文博') {
      em.flows = [mkFlow(em, 'hire', {
        status: 'running', approved: 2,
        submitAt: addDays(parse('2026-12-08'), 0), data: { hireDate: '2026-12-01' }
      })];
    }
    if (em.name === '胡建国') {
      em.flows.push(mkFlow(em, 'transfer', {
        status: 'running', approved: 2, submitAt: addDays(t, -2),
        data: { fromDept: em.dept, fromPost: em.post, toDept: '郴州公司/新能源管理中心', toPost: '项目经理', date: fmt(addDays(t, 10)), reason: '新能源业务扩编，抽调工程管理骨干担任项目经理', remark: '' }
      }));
    }
    if (status === 'left') {
      em.flows.push(mkFlow(em, 'leave', {
        status: 'approved', approved: 9, submitAt: addDays(parse('2026-06-01'), 0),
        data: { leaveDate: '2026-06-30', reason: '个人原因离职', prevStatus: 'active' }
      }));
      em.leaveDate = '2026-06-30';
    }

    em.logs.push({ at: em.createdAt, by: '王春海', text: '创建人事档案，员工编号 ' + em.no });
    if (status !== 'pending') em.logs.push({ at: fmt(addDays(hired, -3)) + ' 09:30', by: '王春海', text: '入职审批通过，档案生效' });
    if (em.name === '周文博') em.logs.push({ at: fmtTime(addDays(t, -3)), by: '王春海', text: '提交入职审批，当前待集团HR审批' });
    if (status === 'left') em.logs.push({ at: '2026-06-30 17:10', by: '王春海', text: '离职审批通过，档案转为离职状态' });

    return em;
  }

  /* 合同到期预警：让两份合同落在 60 天内，便于演示 */
  function tweakContracts(list) {
    var t = today();
    list.forEach(function (e) {
      if (e.name === '杨佳') e.contractEnd = fmt(addDays(t, 18));
      if (e.name === '肖敏') e.contractEnd = fmt(addDays(t, 52));
    });
  }

  function seed() {
    var list = RAW.map(buildEmployee);
    tweakContracts(list);
    return list;
  }

  /* ---------------- 持久化 ---------------- */
  var DB = { version: 1, employees: [] };
  function load() {
    try {
      var s = localStorage.getItem(KEY);
      if (s) {
        var o = JSON.parse(s);
        if (o && o.version === 1 && o.employees && o.employees.length) { DB = o; return; }
      }
    } catch (e) { }
    DB = { version: 1, employees: seed() };
    save();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { }
  }

  /* ---------------- 查询工具 ---------------- */
  function empById(id) {
    return DB.employees.filter(function (e) { return e.id === id; })[0] || null;
  }
  function empByNo(no) {
    no = String(no || '').toUpperCase();
    return DB.employees.filter(function (e) { return String(e.no).toUpperCase() === no; })[0] || null;
  }
  function empByName(name) {
    return DB.employees.filter(function (e) { return e.name === name; })[0] || null;
  }
  function statusOf(emp) { return STATUS[emp.status] || { text: emp.status, cls: 'tag-gray' }; }
  function leaf(dept) { var p = String(dept || '').split('/'); return p[p.length - 1]; }
  function company(dept) { return String(dept || '').split('/')[0]; }
  function inDept(emp, dept) {
    if (!dept) return true;
    return emp.dept === dept || emp.dept.indexOf(dept + '/') === 0;
  }
  function countIn(dept) {
    return DB.employees.filter(function (e) { return inDept(e, dept); }).length;
  }
  function titles(emp) {
    return emp.certs.filter(function (c) { return c.type === 'title'; }).map(function (c) { return c.name; });
  }
  function certs(emp) {
    return emp.certs.filter(function (c) { return c.type === 'cert'; }).map(function (c) { return c.name; });
  }
  function tenure(hired) {
    var h = parse(hired);
    if (!h) return '—';
    var t = today();
    var m = (t.getFullYear() - h.getFullYear()) * 12 + (t.getMonth() - h.getMonth());
    if (t.getDate() < h.getDate()) m--;
    if (m < 0) return '未入职';
    var y = Math.floor(m / 12), mm = m % 12;
    return (y ? y + ' 年 ' : '') + (mm ? mm + ' 个月' : (y ? '' : '不足 1 个月'));
  }
  function contractDays(emp) {
    var d = parse(emp.contractEnd);
    if (!d) return null;
    return diffDays(today(), d);
  }
  function maskPhone(p) {
    p = String(p || '');
    return p.length === 11 ? p.slice(0, 3) + '****' + p.slice(7) : (p || '-');
  }
  function maskId(id) {
    id = String(id || '');
    return id.length === 18 ? id.slice(0, 6) + '********' + id.slice(14) : (id || '-');
  }
  function runningFlow(emp, type) {
    return emp.flows.filter(function (f) {
      return f.status === 'running' && (!type || f.type === type);
    })[0] || null;
  }
  function lastFlow(emp, type) {
    var arr = emp.flows.filter(function (f) { return !type || f.type === type; });
    return arr.length ? arr[arr.length - 1] : null;
  }
  function flowTypeText(t) { return t === 'hire' ? '入职审批' : t === 'transfer' ? '转岗申请' : '离职审批'; }
  function flowStatusText(s) {
    return s === 'running' ? ['审批中', 'tag-orange'] : s === 'approved' ? ['已通过', 'tag-green']
      : s === 'rejected' ? ['已驳回', 'tag-red'] : ['已撤回', 'tag-gray'];
  }

  /* ---------------- 档案写操作 ---------------- */
  function touch(emp, text) {
    emp.updatedAt = fmtTime(new Date());
    emp.logs.push({ at: emp.updatedAt, by: '王春海', text: text });
  }

  function addEmployee(data) {
    var no = String(data.no || '').trim().toUpperCase();
    var em = {
      id: no, no: no, name: data.name, dept: data.dept, post: data.post,
      phone: data.phone || '', account: data.account || '', idcard: String(data.idcard || '').toUpperCase(),
      edu: data.edu || '', hired: data.hired, status: data.status || 'pending',
      contractStart: data.contractStart || '', contractEnd: data.contractEnd || '',
      bankName: data.bankName || '', bankNo: data.bankNo || '',
      emergency: data.emergency || '', emergencyPhone: data.emergencyPhone || '',
      remark: data.remark || '', certs: [], flows: [], logs: [],
      createdBy: '王春海', createdAt: fmtTime(new Date()), updatedAt: fmtTime(new Date())
    };
    DB.employees.unshift(em);
    touch(em, '创建人事档案，员工编号 ' + no);
    save();
    return em;
  }

  function updateEmployee(emp, data) {
    ['post', 'phone', 'account', 'edu', 'contractStart', 'contractEnd', 'bankName', 'bankNo',
      'emergency', 'emergencyPhone', 'remark'].forEach(function (k) {
      if (data[k] !== undefined) emp[k] = data[k];
    });
    touch(emp, '修改档案信息');
    save();
  }

  function addCert(emp, type, name, file) {
    emp.certs.push({ id: 'C' + Date.now() + '-' + Math.floor(Math.random() * 90 + 10), type: type, name: name, file: file || '', at: fmt(new Date()), by: '王春海' });
    touch(emp, '新增' + (type === 'title' ? '职称' : '资格证书') + '：' + name);
    save();
  }
  function updateCert(emp, id, type, name, file) {
    var c = emp.certs.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    c.type = type; c.name = name; c.file = file || c.file;
    touch(emp, '修改' + (type === 'title' ? '职称' : '资格证书') + '：' + name);
    save();
  }
  function removeCert(emp, id) {
    var c = emp.certs.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    emp.certs = emp.certs.filter(function (x) { return x.id !== id; });
    touch(emp, '删除' + (c.type === 'title' ? '职称' : '资格证书') + '：' + c.name);
    save();
  }

  /* 提交审批 */
  function submitHire(emp) {
    if (runningFlow(emp, 'hire')) return null;
    var f = mkFlow(emp, 'hire', { status: 'running', approved: 1, data: { hireDate: emp.hired } });
    emp.flows.push(f);
    touch(emp, '提交入职审批，审批单号 ' + f.id);
    save();
    return f;
  }

  function submitTransfer(emp, data) {
    if (runningFlow(emp, 'transfer')) return null;
    var f = mkFlow(emp, 'transfer', {
      status: 'running', approved: 1,
      data: {
        fromDept: emp.dept, fromPost: emp.post, toDept: data.toDept, toPost: data.toPost,
        date: data.date, reason: data.reason, remark: data.remark || ''
      }
    });
    emp.flows.push(f);
    touch(emp, '提交转岗申请：' + emp.dept + ' → ' + data.toDept + '，审批单号 ' + f.id);
    save();
    return f;
  }

  function submitLeave(emp, data) {
    if (runningFlow(emp, 'leave')) return null;
    var prev = emp.status;
    var f = mkFlow(emp, 'leave', {
      status: 'running', approved: 1,
      data: { leaveDate: data.leaveDate, reason: data.reason || '', prevStatus: prev }
    });
    emp.flows.push(f);
    emp.status = 'leaving';
    touch(emp, '提交离职审批，预计离职日期 ' + data.leaveDate + '，审批单号 ' + f.id);
    save();
    return f;
  }

  /* 审批推进（原型演示：一次点击过一个节点） */
  function approve(emp, flowId, opinion) {
    var f = emp.flows.filter(function (x) { return x.id === flowId && x.status === 'running'; })[0];
    if (!f) return null;
    var cur = f.nodes.filter(function (n) { return n.state === 'cur'; })[0];
    if (!cur) return null;
    cur.state = 'done';
    cur.at = fmtTime(new Date());
    cur.by = cur.approver.split('、')[0];
    cur.opinion = opinion || '同意';
    var next = f.nodes[f.nodes.indexOf(cur) + 1];
    if (!next) {
      finishFlow(emp, f);
    } else if (next.name === '结束') {
      next.state = 'done';
      next.at = fmtTime(new Date());
      next.by = '系统';
      finishFlow(emp, f);
    } else {
      next.state = 'cur';
    }
    save();
    return { done: f.status === 'approved', node: next ? next.name : '' };
  }

  function finishFlow(emp, f) {
    f.status = 'approved';
    f.logs.push({ at: fmtTime(new Date()), by: '系统', text: '审批通过' });
    if (f.type === 'hire') {
      var hired = parse(emp.hired);
      emp.status = hired && diffDays(hired, today()) <= 90 ? 'probation' : 'active';
      if (!emp.contractStart) emp.contractStart = emp.hired;
      if (!emp.contractEnd && emp.hired) emp.contractEnd = fmt(addYears(parse(emp.hired), 3));
      touch(emp, '入职审批通过，档案状态更新为「' + STATUS[emp.status].text + '」');
    } else if (f.type === 'transfer') {
      var d = f.data;
      emp.dept = d.toDept;
      emp.post = d.toPost;
      touch(emp, '转岗审批通过：' + d.fromDept + ' / ' + d.fromPost + ' → ' + d.toDept + ' / ' + d.toPost + '，生效日期 ' + d.date);
    } else if (f.type === 'leave') {
      emp.status = 'left';
      emp.leaveDate = f.data.leaveDate;
      emp.contractEnd = f.data.leaveDate;
      touch(emp, '离职审批通过，档案转为离职状态，离职日期 ' + f.data.leaveDate);
    }
  }

  function reject(emp, flowId, opinion) {
    var f = emp.flows.filter(function (x) { return x.id === flowId; })[0];
    if (!f || f.status !== 'running') return false;
    var cur = f.nodes.filter(function (n) { return n.state === 'cur'; })[0];
    if (!cur) return false;
    cur.state = 'reject';
    cur.at = fmtTime(new Date());
    cur.by = cur.approver.split('、')[0];
    cur.opinion = opinion || '不同意';
    f.status = 'rejected';
    f.logs.push({ at: fmtTime(new Date()), by: cur.by, text: '审批驳回：' + (opinion || '不同意') });
    if (f.type === 'leave' && emp.status === 'leaving') {
      emp.status = f.data.prevStatus && f.data.prevStatus !== 'leaving' ? f.data.prevStatus : 'active';
    }
    touch(emp, flowTypeText(f.type) + '被驳回：' + (opinion || '不同意'));
    save();
    return true;
  }

  function withdraw(emp, flowId) {
    var f = emp.flows.filter(function (x) { return x.id === flowId; })[0];
    if (!f || f.status !== 'running' || f.submitBy !== '王春海') return false;
    f.status = 'withdrawn';
    f.nodes.forEach(function (n) { if (n.state === 'cur') n.state = 'wait'; });
    f.logs.push({ at: fmtTime(new Date()), by: '王春海', text: '发起人撤回申请' });
    if (f.type === 'leave' && emp.status === 'leaving') {
      emp.status = f.data.prevStatus && f.data.prevStatus !== 'leaving' ? f.data.prevStatus : 'active';
    }
    touch(emp, '撤回' + flowTypeText(f.type) + '（' + f.id + '）');
    save();
    return true;
  }

  /* 统计 */
  function stat() {
    var s = { total: DB.employees.length, active: 0, probation: 0, pending: 0, leaving: 0, left: 0, running: 0, expiring: 0 };
    DB.employees.forEach(function (e) {
      s[e.status] = (s[e.status] || 0) + 1;
      if (runningFlow(e)) s.running++;
      var d = contractDays(e);
      if (e.status !== 'left' && d !== null && d >= 0 && d <= 60) s.expiring++;
    });
    return s;
  }

  function nextNo() {
    var max = 1000;
    DB.employees.forEach(function (e) {
      var m = /^E(\d+)$/.exec(String(e.no));
      if (m) max = Math.max(max, +m[1]);
    });
    return 'E' + (max + 1);
  }

  /* ---------------- 对外 ---------------- */
  var HR = {
    KEY: KEY,
    DEPTS: DEPTS, DEPT_LIST: DEPT_LIST, POSTS: POSTS, EDUS: EDUS, BANKS: BANKS,
    STATUS: STATUS, HEADS: HEADS, HR_APPROVERS: HR_APPROVERS, USERS: USERS,
    get EMPLOYEES() { return DB.employees; },
    save: save,
    reset: function () { try { localStorage.removeItem(KEY); } catch (e) { } DB = { version: 1, employees: seed() }; save(); },
    loadAgain: function () { DB = { version: 1, employees: seed() }; save(); return DB.employees; },
    emp: empById, byNo: empByNo, byName: empByName,
    statusOf: statusOf, leaf: leaf, company: company, inDept: inDept, countIn: countIn,
    titles: titles, certs: certs, tenure: tenure, contractDays: contractDays,
    maskPhone: maskPhone, maskId: maskId,
    ageOf: ageOf, idBirth: idBirth, idGender: idGender, idValid: idValid, idCheck: idCheck,
    runningFlow: runningFlow, lastFlow: lastFlow,
    flowTypeText: flowTypeText, flowStatusText: flowStatusText,
    addEmployee: addEmployee, updateEmployee: updateEmployee,
    addCert: addCert, updateCert: updateCert, removeCert: removeCert,
    submitHire: submitHire, submitTransfer: submitTransfer, submitLeave: submitLeave,
    approve: approve, reject: reject, withdraw: withdraw,
    stat: stat, nextNo: nextNo,
    fmt: fmt, fmtTime: fmtTime, parse: parse, addDays: addDays, addYears: addYears, diffDays: diffDays,
    today: today, deptOptions: function () { return DEPT_LIST.map(function (d) { return d.path; }); },
    deptHead: function (dept) { return HEADS[dept] || '王鑫'; }
  };

  load();
  window.HR = HR;
})();
