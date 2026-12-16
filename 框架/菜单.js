/* =============================================================
   郴江电力内部管理系统 · 菜单配置
   真实系统菜单结构（2026-11-18 读取）
   built: true 的二级菜单已生成本地页面，其余为占位（点击提示后续批次）
   ============================================================= */
window.CJ_MENU = [
  {
    name: "首页", icon: "home", built: true, folder: "", file: "index.html"
  },
  {
    name: "协同办公", icon: "doc", built: false, children: []
  },
  {
    name: "待办事情", icon: "todo", built: false, children: []
  },
  {
    name: "项目管理", icon: "project", built: true, folder: "项目管理",
    children: [
      { name: "项目开发", file: "项目开发.html", built: true, children: [] },
      { name: "项目立项", file: "项目立项.html", built: true, children: [] },
      {
        name: "项目实施准备", file: "项目实施准备.html", built: true,
        children: [
          { name: "实施成本编制", folder: "项目预算", file: "项目预算.html", built: true },
          { name: "工期计划及人员安排" },
          { name: "保险购买申请" }
        ]
      },
      {
        name: "项目实施过程", file: "项目实施过程.html", built: true,
        children: [{ name: "材料计划申请审批" }, { name: "项目实施" }]
      },
      {
        name: "项目结算与决算", file: "项目结算与决算.html", built: true,
        children: [
          { name: "项目非发票收入" }, { name: "项目结算申请" }, { name: "项目结算定案" },
          { name: "项目清算" }, { name: "项目收款核销" }, { name: "开票申请" }
        ]
      },
      {
        name: "项目查询", file: "项目查询.html", built: true,
        children: [
          { name: "项目工程量管理", file: "项目工程量管理.html", folder: "项目查询", built: true },
          { name: "项目主合同" }, { name: "项目状态查询" }, { name: "项目资料查询" },
          { name: "支出合同", folder: "项目查询/支出合同", file: "支出合同.html", built: true },
          { name: "管理体系/服务认证合同管理" }
        ]
      }
    ]
  },
  {
    name: "现场管理", icon: "project", built: true, folder: "现场管理",
    children: [
      { name: "劳务库", file: "劳务库.html", folder: "劳务库", built: true },
      { name: "班组设置", file: "班组设置.html", folder: "劳务库", built: true },
      { name: "月计划", file: "月计划/月计划.html", built: true },
      { name: "周计划", file: "周计划/周计划.html", built: true },
      { name: "日计划", file: "日计划/日计划.html", built: true },
      { name: "日完工", file: "日完工/日完工.html", built: true },
      { name: "机械申请", file: "机械申请/机械申请.html", built: true },
      { name: "机械安排", file: "机械安排/机械安排.html", built: true },
      { name: "履职打卡", file: "履职打卡/履职打卡.html", built: true },
      { name: "隐蔽工程", file: "隐蔽工程/隐蔽工程.html", built: true },
      { name: "整改单", file: "整改单/整改单.html", built: true },
      { name: "项目考勤表", file: "项目考勤表.html", folder: "项目考勤表", built: true },
      { name: "自营队工资", file: "自营队工资.html", folder: "自营队工资", built: true },
      { name: "考核罚款", file: "扣款登记.html", folder: "自营队工资", built: true }
    ]
  },
  {
    name: "报表", icon: "chart", built: true, folder: "报表",
    children: [
      { name: "日点工查询", file: "日点工查询.html", folder: "日点工查询", built: true },
      { name: "考勤表查询", file: "考勤表查询.html", folder: "考勤表查询", built: true },
      { name: "项目工时查询", file: "项目工时查询.html", folder: "项目工时查询", built: true },
      { name: "自营队工资查询", file: "自营队工资查询.html", folder: "自营队工资查询", built: true },
      { name: "机械租赁查询", file: "机械租赁查询.html", folder: "机械租赁查询", built: true }
    ]
  },
  {
    name: "供应链管理", icon: "supply", built: true, folder: "供应链管理",
    children: [
      {
        name: "采购管理", built: true, folder: "采购管理",
        children: [
          { name: "材料需求计划" },
          { name: "待采购物料" },
          { name: "采购比价单" },
          { name: "采购合同管理", file: "采购合同管理.html", folder: "采购合同管理", built: true },
          { name: "经营采购合同" },
          { name: "采购退货" },
          { name: "报价单" }
        ]
      },
      {
        name: "库存管理", built: false,
        children: [{ name: "仓库管理" }, { name: "库存台账" }, { name: "出入库单" }]
      },
      {
        name: "材料管理", built: false,
        children: [{ name: "材料档案" }, { name: "材料分类" }, { name: "材料价格" }]
      }
    ]
  },
  {
    name: "行政人事管理", icon: "hr", built: true, folder: "行政人事管理",
    children: [
      { name: "资产管理", built: false },
      {
        name: "人力资源管理", folder: "人力资源管理", built: true,
        children: [
          { name: "入职申请", file: "入职申请/入职申请.html", built: true },
          { name: "人事档案", file: "人事档案/人事档案.html", built: true },
          { name: "用户管理", built: false },
          { name: "部门管理", built: false },
          { name: "岗位管理", built: false },
          { name: "证件资质", file: "人员证件资质维护/人员证件资质维护.html", built: true }
        ]
      },
      { name: "考勤管理", built: false },
      { name: "保险管理", built: false },
      { name: "保险查看", built: false },
      { name: "通知公告", built: false },
      { name: "我的消息", built: false }
    ]
  },
  {
    name: "客户管理", icon: "customer", built: false, children: [{ name: "客户管理" }]
  },
  {
    name: "供应商管理", icon: "supplier", built: false, children: [{ name: "供应商管理" }]
  },
  {
    name: "综合管理", icon: "general", built: true, folder: "综合管理",
    children: [
      { name: "发起流程" },
      { name: "用车申请" },
      { name: "车辆管理", file: "车辆管理/车辆管理.html", built: true, children: [] }
    ]
  },
  {
    name: "财务管理", icon: "finance", built: true, folder: "财务管理", file: "财务管理.html",
    children: [
      { name: "财务概览", file: "财务管理.html", built: true },
      { name: "全部付款申请" }, { name: "日常付款申请" }, { name: "项目付款申请" },
      { name: "备用金申请", folder: "备用金申请", file: "备用金申请.html", built: true },
      { name: "借款申请", folder: "借款申请", file: "借款申请.html", built: true },
      { name: "备用金台账", folder: "备用金台账", file: "备用金台账.html", built: true },
      { name: "借款台账", folder: "借款台账", file: "借款台账.html", built: true },
      { name: "项目开票" }, { name: "发票管理" }, { name: "出纳付款" }, { name: "项目收款流水" }
    ]
  },
  {
    name: "系统管理", icon: "system", built: false,
    children: [
      { name: "租户管理" }, { name: "角色管理" }, { name: "菜单管理" }, { name: "字典管理" },
      { name: "消息中心" }, { name: "审计日志" }, { name: "OAuth 2.0" }, { name: "三方登录" },
      { name: "待办事项" }, { name: "地区管理" }, { name: "资料模板配置" },
      { name: "郴江工作流配置" }, { name: "数据权限资源配置" }
    ]
  },
  {
    name: "基础设施", icon: "infra", built: false,
    children: [
      { name: "代码生成" }, { name: "代码生成案例" }, { name: "数据源配置" }, { name: "表单构建" },
      { name: "API 接口" }, { name: "API 日志" }, { name: "WebSocket" }, { name: "文件管理" },
      { name: "定时任务" }, { name: "配置管理" }, { name: "监控中心" }
    ]
  },
  {
    name: "信息维护", icon: "info", built: false,
    children: [
      { name: "劳务人员管理" }, { name: "收货地址维护" }, { name: "银行账户管理" }, { name: "车型维护" }
    ]
  }
];

/* 顶部标签栏默认常驻标签 */
window.CJ_HOME_TAB = { name: "首页", href: "index.html" };
