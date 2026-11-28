/* =============================================================
   人员证件资质维护 · 共享演示数据
   人员、部门取自人事档案（demo.cjdlkj.com）现有口径，
   证件与预警数据为演示构造，日期一律相对“今天”生成，
   保证预警页、统计页长期可用。
   ============================================================= */
(function () {
  "use strict";

  var TODAY = new Date();
  TODAY.setHours(0, 0, 0, 0);

  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function fmt(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function addDays(base, n) {
    var d = new Date(base.getTime());
    d.setDate(d.getDate() + n);
    return d;
  }
  function addYears(base, n) {
    var d = new Date(base.getTime());
    d.setFullYear(d.getFullYear() + n);
    return d;
  }
  function addMonths(base, n) {
    var d = new Date(base.getTime());
    d.setMonth(d.getMonth() + n);
    return d;
  }
  function parse(s) {
    var p = String(s).split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  /* ---------------- 组织与人员 ---------------- */
  var DEPTS = [
    { name: "集团总部", children: [
      { name: "财务部" }, { name: "行政人事部" }, { name: "经营管理中心" }
    ] },
    { name: "郴州公司", children: [
      { name: "电网建设运维管理中心" }, { name: "新能源管理中心" }, { name: "设计管理中心" },
      { name: "工程管理中心" }, { name: "综合管理中心" }
    ] },
    { name: "娄底公司", children: [{ name: "综合管理中心" }] },
    { name: "常德公司", children: [{ name: "综合管理中心" }] },
    { name: "长沙公司", children: [{ name: "电网建设运维管理中心" }, { name: "设计管理中心" }] }
  ];

  var EMPLOYEES = [
    { no: "E1001", name: "吕群艳", dept: "集团总部/财务部", post: "财务人员", idcard: "431002199001120024", hired: "2019-03-11", state: "在职" },
    { no: "E1002", name: "陈旭红", dept: "集团总部/财务部", post: "财务人员", idcard: "431002198712050046", hired: "2018-07-02", state: "在职" },
    { no: "E1003", name: "谭丽珍", dept: "集团总部/财务部", post: "财务人员", idcard: "431002199203180027", hired: "2020-05-19", state: "在职" },
    { no: "E1004", name: "王鑫", dept: "集团总部/行政人事部", post: "部门负责人", idcard: "431002198506200013", hired: "2016-09-01", state: "在职" },
    { no: "E1005", name: "叶安", dept: "集团总部/行政人事部", post: "人力资源专员", idcard: "431002199408220015", hired: "2021-04-06", state: "在职" },
    { no: "E1006", name: "龚丽娟", dept: "集团总部/行政人事部", post: "行政专员", idcard: "431002199511020020", hired: "2022-02-14", state: "在职" },
    { no: "E1007", name: "王艳", dept: "集团总部/经营管理中心", post: "部门负责人", idcard: "431002198311090028", hired: "2015-11-23", state: "在职" },
    { no: "E1008", name: "廖洁", dept: "集团总部/经营管理中心", post: "采购专员", idcard: "431002199602140042", hired: "2021-08-16", state: "在职" },
    { no: "E1009", name: "李宗霖", dept: "集团总部/经营管理中心", post: "经营管理专员", idcard: "431002199105270017", hired: "2019-10-08", state: "在职" },

    { no: "E1101", name: "王五", dept: "郴州公司/电网建设运维管理中心", post: "部门负责人", idcard: "431002198009130011", hired: "2014-06-03", state: "在职" },
    { no: "E1102", name: "颜鹏", dept: "郴州公司/电网建设运维管理中心", post: "项目经理", idcard: "431002198607210035", hired: "2016-03-21", state: "在职" },
    { no: "E1103", name: "曹张平", dept: "郴州公司/电网建设运维管理中心", post: "安全员", idcard: "431002199001050038", hired: "2018-05-14", state: "在职" },
    { no: "E1104", name: "彭倩", dept: "郴州公司/电网建设运维管理中心", post: "电工", idcard: "431002199707160026", hired: "2020-09-07", state: "在职" },
    { no: "E1105", name: "杨佳", dept: "郴州公司/电网建设运维管理中心", post: "电工", idcard: "431002199209280019", hired: "2019-04-15", state: "在职" },
    { no: "E1106", name: "黄曦", dept: "郴州公司/电网建设运维管理中心", post: "登高作业人员", idcard: "431002199312110033", hired: "2021-06-28", state: "在职" },
    { no: "E1107", name: "刘媚", dept: "郴州公司/电网建设运维管理中心", post: "资料员", idcard: "431002199808030025", hired: "2022-07-11", state: "在职" },

    { no: "E1201", name: "刘洋", dept: "郴州公司/新能源管理中心", post: "项目经理", idcard: "431002198904060039", hired: "2017-02-20", state: "在职" },
    { no: "E1202", name: "周凯", dept: "郴州公司/新能源管理中心", post: "电气试验员", idcard: "431002199510190041", hired: "2020-11-02", state: "在职" },
    { no: "E1203", name: "邓超", dept: "郴州公司/新能源管理中心", post: "电工", idcard: "431002199609240014", hired: "2023-03-06", state: "在职" },

    { no: "E1301", name: "罗静", dept: "郴州公司/设计管理中心", post: "设计员", idcard: "431002199203070048", hired: "2018-09-17", state: "在职" },
    { no: "E1302", name: "何伟", dept: "郴州公司/设计管理中心", post: "项目经理", idcard: "431002198508150036", hired: "2015-07-06", state: "在职" },

    { no: "E1401", name: "唐勇", dept: "郴州公司/工程管理中心", post: "项目经理", idcard: "431002198710230031", hired: "2016-12-05", state: "在职" },
    { no: "E1402", name: "蒋涛", dept: "郴州公司/工程管理中心", post: "焊工", idcard: "431002199107290053", hired: "2019-08-26", state: "在职" },

    { no: "E1501", name: "肖敏", dept: "郴州公司/综合管理中心", post: "综合管理员", idcard: "431002199406120047", hired: "2021-05-10", state: "在职" },

    { no: "E1601", name: "赵磊", dept: "娄底公司/综合管理中心", post: "部门负责人", idcard: "431302198403150018", hired: "2013-10-21", state: "在职" },
    { no: "E1602", name: "孙倩", dept: "娄底公司/综合管理中心", post: "资料员", idcard: "431302199711080022", hired: "2022-04-18", state: "在职" },

    { no: "E1701", name: "李强", dept: "常德公司/综合管理中心", post: "项目经理", idcard: "430702198805200037", hired: "2017-06-12", state: "在职" },
    { no: "E1702", name: "吴芳", dept: "常德公司/综合管理中心", post: "安全员", idcard: "430702199310260040", hired: "2020-08-03", state: "在职" },

    { no: "E1801", name: "郑浩", dept: "长沙公司/电网建设运维管理中心", post: "项目经理", idcard: "430102198612010035", hired: "2016-04-25", state: "在职" },
    { no: "E1802", name: "冯敏", dept: "长沙公司/电网建设运维管理中心", post: "电工", idcard: "430102199505170028", hired: "2021-11-08", state: "在职" },
    { no: "E1803", name: "陈晨", dept: "长沙公司/设计管理中心", post: "设计员", idcard: "430102199802140043", hired: "2023-07-03", state: "在职" },

    { no: "E1901", name: "赵国庆", dept: "郴州公司/工程管理中心", post: "电工", idcard: "431002198210010037", hired: "2012-05-08", state: "离职" }
  ];

  /* ---------------- 证件类型字典 ---------------- */
  var TYPES = [
    { code: "DG", name: "特种作业操作证（电工作业）", short: "电工证", tag: "tag-blue", years: 6, review: 36, scope: ["高压电工作业", "低压电工作业"] },
    { code: "GC", name: "特种作业操作证（高处作业）", short: "高处证", tag: "tag-blue", years: 6, review: 36, scope: ["高处安装、维护、拆除作业", "登高架设作业"] },
    { code: "HG", name: "特种作业操作证（焊接与热切割）", short: "焊工证", tag: "tag-blue", years: 6, review: 36, scope: ["熔化焊接与热切割作业"] },
    { code: "QZ", name: "特种设备作业人员证", short: "特种设备证", tag: "tag-blue", years: 4, review: 48, scope: ["起重机械指挥", "起重机司机", "叉车司机"] },
    { code: "AQ", name: "安全生产考核合格证", short: "安全考核证", tag: "tag-orange", years: 3, review: 36, scope: ["A类（企业负责人）", "B类（项目负责人）", "C类（专职安全员）"] },
    { code: "ZY", name: "职业技能等级证书", short: "技能证", tag: "tag-gray", years: 0, review: 0, scope: ["初级工", "中级工", "高级工", "技师"] },
    { code: "ZC", name: "专业技术职称证书", short: "职称证", tag: "tag-gray", years: 0, review: 0, scope: ["助理工程师", "工程师", "高级工程师"] },
    { code: "JX", name: "电气试验/继保专项资格", short: "专项资格", tag: "tag-blue", years: 4, review: 24, scope: ["电气试验", "继电保护"] }
  ];

  /* ---------------- 证件台账 ---------------- */
  var seq = {};
  function zzid(code) {
    seq[code] = (seq[code] || 0) + 1;
    var m = TODAY.getFullYear() + pad(TODAY.getMonth() + 1);
    return "ZZ-" + code + "-" + m + "-" + ("000" + seq[code]).slice(-4);
  }
  function spid(n) {
    var m = TODAY.getFullYear() + pad(TODAY.getMonth() + 1);
    return "SP-" + m + "-" + ("000" + n).slice(-4);
  }

  var spSeq = 0;

  /* o: { to:距离今天到期天数(-为已过期), state, scope, verify, origin, files, remark,
           reviewAt, submitBy, submitAt, dept, hr, reject, multi } */
  function mk(empName, typeCode, certNo, opts) {
    opts = opts || {};
    var emp = EMPLOYEES.filter(function (e) { return e.name === empName; })[0];
    var t = TYPES.filter(function (x) { return x.code === typeCode; })[0];
    var to = opts.to === null || opts.to === undefined ? null : addDays(TODAY, opts.to);
    var from, issue, review;
    if (to) {
      from = addYears(to, -(t.years || 3));
      issue = new Date(from.getTime());
      if (t.review) {
        review = addMonths(from, t.review);
        while (review < TODAY && addMonths(review, t.review) <= to) review = addMonths(review, t.review);
        if (review > to) review = new Date(to.getTime());
      }
    } else {
      issue = addYears(TODAY, -(opts.age || 6));
      from = new Date(issue.getTime());
    }
    var id = zzid(typeCode);
    spSeq++;
    return {
      id: id,
      spNo: spid(spSeq),
      empNo: emp ? emp.no : "",
      name: empName,
      dept: emp ? emp.dept : "",
      post: emp ? emp.post : "",
      type: typeCode,
      typeName: t.name,
      certName: t.name.replace("（电工作业）", "").replace("（高处作业）", "").replace("（焊接与热切割）", "") + "（" + (opts.scope || t.scope[0]) + "）",
      scope: opts.scope || t.scope[0],
      certNo: certNo,
      issuer: opts.issuer || (["ZC", "ZY"].indexOf(typeCode) > -1 ? "湖南省人力资源和社会保障厅" : (typeCode === "AQ" ? "湖南省住房和城乡建设厅" : "湖南省应急管理厅")),
      issueDate: issue ? fmt(issue) : "",
      from: from ? fmt(from) : "",
      to: to ? fmt(to) : "长期",
      reviewDate: review ? fmt(review) : "",
      longTerm: !to,
      state: opts.state || "valid",
      verify: opts.verify || ((opts.state && opts.state !== "valid" && opts.state !== "reviewing") ? "未核验" : "已核验"),
      verifyWay: opts.verifyWay || "发证机关官网查询",
      origin: opts.origin || "HR档案柜",
      files: opts.files === undefined ? 3 : opts.files,
      remark: opts.remark || "",
      multi: !!opts.multi,
      submittedBy: opts.submitBy || "王春海",
      submittedAt: opts.submitAt || (fmt(addDays(TODAY, -3)) + " 09:20"),
      deptAudit: opts.dept || null,
      hrAudit: opts.hr || null,
      reject: opts.reject || "",
      reviewLog: opts.reviewLog || [],
      logs: [{ at: fmt(addDays(TODAY, -3)) + " 09:20", by: "王春海", text: "创建证件记录并提交审批" }]
    };
  }

  function auditDept(by, at, opinion) { return { by: by, at: at, opinion: opinion }; }
  function auditHr(by, at, opinion) { return { by: by, at: at, opinion: opinion }; }

  var CERTS = [
    /* 7 天内 */
    mk("彭倩", "DG", "T430102199707160026", { to: 5, scope: "高压电工作业", origin: "本人保管", remark: "复审培训已报名，11 月 28 日考试" }),
    mk("黄曦", "GC", "T430102199312110033", { to: 3, scope: "高处安装、维护、拆除作业" }),

    /* 30 天内 */
    mk("杨佳", "DG", "T430102199209280019", { to: 22, scope: "低压电工作业" }),
    mk("曹张平", "AQ", "湘建安C(2023)4300121", { to: 28, scope: "C类（专职安全员）", issuer: "湖南省住房和城乡建设厅" }),

    /* 30-60 天 */
    mk("蒋涛", "HG", "T430102199107290053", { to: 35, scope: "熔化焊接与热切割作业" }),
    mk("周凯", "JX", "JX430102199510190041", { to: 40, scope: "电气试验", issuer: "国网湖南省电力有限公司" }),
    mk("颜鹏", "AQ", "湘建安B(2023)4300087", { to: 48, scope: "B类（项目负责人）", issuer: "湖南省住房和城乡建设厅" }),
    mk("冯敏", "DG", "T430102199505170028", { to: 55, scope: "高压电工作业" }),

    /* 60-120 天 */
    mk("李强", "AQ", "湘建安B(2023)4300152", { to: 66, scope: "B类（项目负责人）", issuer: "湖南省住房和城乡建设厅" }),
    mk("刘洋", "DG", "T430102198904060039", { to: 75, scope: "高压电工作业" }),
    mk("王五", "AQ", "湘建安A(2023)4300033", { to: 88, scope: "A类（企业负责人）", issuer: "湖南省住房和城乡建设厅" }),
    mk("邓超", "DG", "T430102199609240014", { to: 95, scope: "低压电工作业" }),
    mk("唐勇", "AQ", "湘建安B(2023)4300118", { to: 105, scope: "B类（项目负责人）", issuer: "湖南省住房和城乡建设厅" }),
    mk("郑浩", "DG", "T430102198612010035", { to: 110, scope: "高压电工作业" }),

    /* 已过期 */
    mk("何伟", "DG", "T430102198508150036", { to: -12, scope: "高压电工作业" }),
    mk("吴芳", "AQ", "湘建安C(2022)4300209", { to: -40, scope: "C类（专职安全员）", issuer: "湖南省住房和城乡建设厅" }),
    mk("赵国庆", "DG", "T430102198210010037", { to: -90, scope: "低压电工作业", state: "revoked", remark: "2026-08 离职，证件随离职注销" }),

    /* 正常有效 */
    mk("颜鹏", "DG", "T430102198607210035", { to: 680, scope: "高压电工作业" }),
    mk("何伟", "AQ", "湘建安B(2023)4300102", { to: 560, scope: "B类（项目负责人）", issuer: "湖南省住房和城乡建设厅" }),
    mk("刘洋", "AQ", "湘建安B(2023)4300067", { to: 420, scope: "B类（项目负责人）", issuer: "湖南省住房和城乡建设厅" }),
    mk("杨佳", "GC", "T430102199209280018", { to: 1500, scope: "登高架设作业" }),
    mk("蒋涛", "GC", "T430102199107290054", { to: 980, scope: "高处安装、维护、拆除作业" }),
    mk("周凯", "JX", "JX430102199510190042", { to: 900, scope: "继电保护", issuer: "国网湖南省电力有限公司" }),
    mk("曹张平", "DG", "T430102199001050038", { to: 1200, scope: "高压电工作业" }),
    mk("王五", "ZC", "ZC430102198009130011", { to: null, scope: "高级工程师", issuer: "湖南省人力资源和社会保障厅" }),
    mk("颜鹏", "ZC", "ZC430102198607210035", { to: null, scope: "工程师", issuer: "湖南省人力资源和社会保障厅" }),
    mk("李宗霖", "ZC", "ZC430102199105270017", { to: null, scope: "助理工程师", issuer: "湖南省人力资源和社会保障厅" }),
    mk("罗静", "ZC", "ZC430102199203070048", { to: null, scope: "工程师", issuer: "湖南省人力资源和社会保障厅" }),
    mk("陈晨", "ZC", "ZC430102199802140043", { to: null, scope: "助理工程师", issuer: "湖南省人力资源和社会保障厅" }),
    mk("彭倩", "ZY", "ZY430102199707160026", { to: null, scope: "高级工", issuer: "湖南省人力资源和社会保障厅" }),
    mk("杨佳", "ZY", "ZY430102199209280019", { to: null, scope: "中级工", issuer: "湖南省人力资源和社会保障厅" }),
    mk("赵磊", "AQ", "湘建安A(2024)4300021", { to: 700, scope: "A类（企业负责人）", issuer: "湖南省住房和城乡建设厅" }),
    mk("孙倩", "ZC", "ZC431302199711080022", { to: null, scope: "助理工程师" }),

    /* 审批中 / 驳回 / 复审中 */
    mk("刘媚", "ZC", "ZC430102199808030025", {
      to: null, scope: "助理工程师", issuer: "湖南省人力资源和社会保障厅", state: "pending_dept",
      files: 2, submitBy: "叶安", submitAt: fmt(addDays(TODAY, -1)) + " 16:40"
    }),
    mk("肖敏", "ZY", "ZY430102199406120047", {
      to: null, scope: "中级工", state: "pending_dept", files: 2,
      submitBy: "叶安", submitAt: fmt(TODAY) + " 09:05"
    }),
    mk("邓超", "GC", "T430102199609240015", {
      to: 2100, scope: "高处安装、维护、拆除作业", state: "pending_hr", files: 3,
      submitBy: "王春海", submitAt: fmt(addDays(TODAY, -2)) + " 14:20",
      dept: auditDept("王五", fmt(addDays(TODAY, -1)) + " 10:12", "人证一致，扫描件清晰，同意")
    }),
    mk("吴芳", "DG", "T430102199310260040", {
      to: 1600, scope: "低压电工作业", state: "pending_hr", files: 3,
      submitBy: "王春海", submitAt: fmt(addDays(TODAY, -4)) + " 10:35",
      dept: auditDept("李强", fmt(addDays(TODAY, -3)) + " 16:05", "已核对原件，同意提交")
    }),
    mk("罗静", "DG", "T430102199203070049", {
      to: 100, scope: "低压电工作业", state: "rejected", files: 1,
      submitBy: "罗静", submitAt: fmt(addDays(TODAY, -6)) + " 11:10",
      dept: auditDept("何伟", fmt(addDays(TODAY, -5)) + " 09:40", "扫描件缺复审页"),
      reject: "扫描件缺复审页，且证书编号与证件照片不一致，请重新上传后提交"
    }),
    mk("彭倩", "GC", "T430102199707160027", {
      to: 1400, scope: "高处安装、维护、拆除作业", state: "reviewing", files: 2,
      remark: "2026-11-18 已预约复审培训，12 月 5 日考试"
    })
  ];

  /* 已生效证件补齐两级审批痕迹，保证流程条完整 */
  CERTS.forEach(function (c) {
    if ((c.state === "valid" || c.state === "reviewing") && !c.deptAudit) {
      c.deptAudit = { by: "王五", at: c.submittedAt, opinion: "人证一致，同意提交终审" };
      c.hrAudit = { by: "王春海", at: c.submittedAt, opinion: "证书编号与发证机关核验一致，同意生效" };
    }
  });

  /* ---------------- 复审 / 换证记录 ---------------- */
  CERTS.forEach(function (c, i) {
    if (i === 0) {
      c.reviewLog = [
        { date: "2025-08-12", type: "复审", oldNo: c.certNo, newNo: c.certNo, by: "王春海", result: "通过", memo: "第 1 次复审，有效期延续至 2028-08-14" }
      ];
    }
  });

  /* ---------------- 岗位必备证件矩阵 ---------------- */
  var POST_REQ = [
    { post: "部门负责人", type: "AQ", scope: "A类（企业负责人）", force: "强制", memo: "安全管理第一责任人" },
    { post: "项目经理", type: "AQ", scope: "B类（项目负责人）", force: "强制", memo: "" },
    { post: "项目经理", type: "DG", scope: "高压电工作业", force: "建议", memo: "具备现场用电组织能力更佳" },
    { post: "安全员", type: "AQ", scope: "C类（专职安全员）", force: "强制", memo: "" },
    { post: "电工", type: "DG", scope: "高压电工作业", force: "强制", memo: "以高压为主，低压证需补高压" },
    { post: "电气试验员", type: "JX", scope: "电气试验", force: "强制", memo: "" },
    { post: "登高作业人员", type: "GC", scope: "高处安装、维护、拆除作业", force: "强制", memo: "" },
    { post: "焊工", type: "HG", scope: "熔化焊接与热切割作业", force: "强制", memo: "" },
    { post: "起重指挥", type: "QZ", scope: "起重机械指挥", force: "强制", memo: "" },
    { post: "机械管理专员", type: "QZ", scope: "起重机司机", force: "建议", memo: "" },
    { post: "资料员", type: "ZC", scope: "助理工程师", force: "建议", memo: "建议持工程类职称" }
  ];

  var POSTS = ["部门负责人", "项目经理", "项目总工", "安全员", "电工", "电气试验员", "登高作业人员",
    "焊工", "起重指挥", "机械管理专员", "资料员", "财务人员", "采购专员", "经营管理专员",
    "区域负责人", "仓库管理员", "车辆调度员", "设计员", "综合管理员", "人力资源专员", "行政专员"];

  /* ---------------- 工具方法 ---------------- */
  function daysLeft(c) {
    if (!c.to || c.to === "长期") return null;
    return Math.round((parse(c.to) - TODAY) / 86400000);
  }

  function alertOf(c) {
    var d = daysLeft(c);
    if (d === null) return { key: "long", text: "长期有效", cls: "tag-gray", days: null };
    if (c.state === "revoked" || c.state === "void") return { key: "off", text: "已失效", cls: "tag-gray", days: d };
    if (d < 0) return { key: "expired", text: "已过期 " + (-d) + " 天", cls: "tag-red", days: d };
    if (d <= 7) return { key: "d7", text: "紧急 · 剩 " + d + " 天", cls: "tag-red", days: d };
    if (d <= 30) return { key: "d30", text: "临近 · 剩 " + d + " 天", cls: "tag-red", days: d };
    if (d <= 60) return { key: "d60", text: "待办理 · 剩 " + d + " 天", cls: "tag-orange", days: d };
    if (d <= 120) return { key: "d120", text: "即将到期 · 剩 " + d + " 天", cls: "tag-orange", days: d };
    return { key: "ok", text: "剩 " + d + " 天", cls: "tag-green", days: d };
  }

  var STATE_MAP = {
    draft: ["草稿", "tag-gray"],
    pending_dept: ["待部门初审", "tag-orange"],
    pending_hr: ["待HR终审", "tag-orange"],
    rejected: ["已驳回", "tag-red"],
    valid: ["有效", "tag-green"],
    reviewing: ["复审中", "tag-blue"],
    revoked: ["已注销", "tag-gray"],
    void: ["已作废", "tag-gray"]
  };

  function stateOf(c) { return STATE_MAP[c.state] || STATE_MAP.valid; }

  /* 列表展示用：有效但已过期时，状态直接显示“已过期” */
  function displayState(c) {
    if ((c.state === "valid" || c.state === "reviewing") && daysLeft(c) !== null && daysLeft(c) < 0) {
      return ["已过期", "tag-red"];
    }
    return stateOf(c);
  }

  function isActive(c) { return c.state === "valid" || c.state === "reviewing"; }

  function emp(name) { return EMPLOYEES.filter(function (e) { return e.name === name; })[0]; }

  function typeOf(code) { return TYPES.filter(function (t) { return t.code === code; })[0]; }

  function deptName(full) {
    var parts = full.split("/");
    return parts[parts.length - 1];
  }

  /* ---------------- 本地持久化（让演示操作可留存） ---------------- */
  var KEY_CERT = "zz_certs_v1";
  var KEY_REQ = "zz_post_req_v1";

  function load() {
    try {
      var s = localStorage.getItem(KEY_CERT);
      if (s) {
        var arr = JSON.parse(s);
        if (arr && arr.length) CERTS = arr;
      }
    } catch (e) { }
  }
  function save() {
    try { localStorage.setItem(KEY_CERT, JSON.stringify(CERTS)); } catch (e) { }
  }
  function loadReq() {
    try {
      var s = localStorage.getItem(KEY_REQ);
      if (s) {
        var arr = JSON.parse(s);
        if (arr && arr.length) POST_REQ = arr;
      }
    } catch (e) { }
  }
  function saveReq() {
    try { localStorage.setItem(KEY_REQ, JSON.stringify(POST_REQ)); } catch (e) { }
  }
  function reset() {
    try { localStorage.removeItem(KEY_CERT); localStorage.removeItem(KEY_REQ); } catch (e) { }
    location.reload();
  }

  load();
  loadReq();

  window.ZZ = {
    TODAY: TODAY,
    DEPTS: DEPTS,
    EMPLOYEES: EMPLOYEES,
    TYPES: TYPES,
    POSTS: POSTS,
    POST_REQ: POST_REQ,
    CERTS: CERTS,
    daysLeft: daysLeft,
    alertOf: alertOf,
    stateOf: stateOf,
    displayState: displayState,
    isActive: isActive,
    emp: emp,
    typeOf: typeOf,
    deptName: deptName,
    fmt: fmt,
    addDays: addDays,
    save: save,
    saveReq: saveReq,
    reset: reset
  };
})();
