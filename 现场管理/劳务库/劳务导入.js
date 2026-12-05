/* =============================================================
   郴江电力 · 现场管理 · 劳务库 Excel 导入
   - 生成带下拉选项的导入模板（原生 xlsx + dataValidation，不依赖专业版组件）
   - 解析上传文件、逐行校验、生成可直接入库的人员记录
   依赖：劳务库数据.js（window.LW）、框架/lib/xlsx-js-style.min.js（读取用 window.XLSX）
   ============================================================= */
(function () {
  "use strict";
  var LW = window.LW || {};
  var IMP = window.LWIMP = window.LWIMP || {};

  var MAX_ROWS = 500;

  function pad(n) { return String(n).padStart(2, "0"); }
  function pad4(n) { return String(n).padStart(4, "0"); }
  function escXml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function colName(i) {
    var s = "";
    i = i + 1;
    while (i > 0) {
      var m = (i - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      i = Math.floor((i - 1) / 26);
    }
    return s;
  }

  var TYPE_OPTS = ["自有", "外包", "临时"];
  var CYCLE_OPTS = ["长期工", "临时工"];
  var ACCESS_OPTS = ["已准入", "未准入"];
  var YESNO_OPTS = ["是", "否"];
  var STATUS_OPTS = ["草稿", "有效", "封存"];

  /* 列定义：h 表头、key 字段、req 必填、text 文本格式、options 下拉、w 列宽 */
  var COLS = [
    { h: "姓名", key: "name", w: 12, req: true },
    { h: "手机号码", key: "phone", w: 15, req: true },
    { h: "身份证号", key: "idCard", w: 22, req: true, text: true },
    { h: "归属部门", key: "dept", w: 26, req: true, options: LW.DEPTS || [], tip: "从下拉列表选择归属部门" },
    { h: "工种", key: "trade", w: 14, req: true, options: LW.TRADES || [], tip: "从下拉列表选择工种" },
    { h: "类型", key: "type", w: 10, req: true, options: TYPE_OPTS, tip: "自有 / 外包 / 临时" },
    { h: "用工周期", key: "cycle", w: 11, options: CYCLE_OPTS, tip: "长期工 / 临时工，留空按类型自动判断" },
    { h: "所属施工队", key: "team", w: 18, options: (LW.TEAMS || []).map(function (t) { return t.name; }), tip: "外包 / 临时工必填" },
    { h: "国网准入", key: "accessStatus", w: 11, req: true, options: ACCESS_OPTS, tip: "已准入 / 未准入" },
    { h: "是否综合岗", key: "comprehensive", w: 12, options: YESNO_OPTS, tip: "是 / 否，留空按否" },
    { h: "状态", key: "status", w: 10, req: true, options: STATUS_OPTS, tip: "草稿 / 有效 / 封存" },
    { h: "工价（元/天）", key: "wage", w: 13 },
    { h: "保险到期日", key: "insuranceExpire", w: 14, text: true },
    { h: "户名", key: "accountName", w: 12 },
    { h: "银行卡号", key: "bankAccount", w: 24, text: true },
    { h: "开户支行", key: "bankBranch", w: 18 },
    { h: "备注", key: "remark", w: 34 }
  ];

  IMP.COLS = COLS;
  IMP.MAX_ROWS = MAX_ROWS;

  /* ---------------- 通用工具 ---------------- */
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  /* 仅存储（不压缩）的 zip 写入，满足 xlsx 包结构即可 */
  function zipStore(files) {
    var enc = new TextEncoder();
    var parts = [], central = [], offset = 0;
    files.forEach(function (f) {
      var nameBytes = enc.encode(f.name);
      var data = enc.encode(f.xml);
      var crc = crc32(data);

      var lh = new Uint8Array(30 + nameBytes.length);
      var dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(6, 0x0800, true);
      dv.setUint16(8, 0, true);
      dv.setUint16(10, 0x6000, true);
      dv.setUint16(12, 0x5821, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, data.length, true);
      dv.setUint32(22, data.length, true);
      dv.setUint16(26, nameBytes.length, true);
      dv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);
      parts.push(lh, data);

      var ch = new Uint8Array(46 + nameBytes.length);
      var cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0x6000, true);
      cv.setUint16(14, 0x5821, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      central.push(ch);

      offset += lh.length + data.length;
    });

    var cdSize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);

    return new Blob(parts.concat(central, [eocd]), {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    });
  }

  /* ---------------- 模板 XML ---------------- */
  function stylesXml() {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="4">' +
        '<font><sz val="10.5"/><color rgb="FF1D2733"/><name val="微软雅黑"/><charset val="134"/></font>' +
        '<font><b/><sz val="10.5"/><color rgb="FFFFFFFF"/><name val="微软雅黑"/><charset val="134"/></font>' +
        '<font><b/><sz val="14"/><color rgb="FF1F3864"/><name val="微软雅黑"/><charset val="134"/></font>' +
        '<font><sz val="10"/><color rgb="FF6B7A8C"/><name val="微软雅黑"/><charset val="134"/></font>' +
      '</fonts>' +
      '<fills count="4">' +
        '<fill><patternFill patternType="none"/></fill>' +
        '<fill><patternFill patternType="gray125"/></fill>' +
        '<fill><patternFill patternType="solid"><fgColor rgb="FF1F6FD0"/><bgColor indexed="64"/></patternFill></fill>' +
        '<fill><patternFill patternType="solid"><fgColor rgb="FFF6F9FD"/><bgColor indexed="64"/></patternFill></fill>' +
      '</fills>' +
      '<borders count="2">' +
        '<border><left/><right/><top/><bottom/><diagonal/></border>' +
        '<border>' +
          '<left style="thin"><color rgb="FFD6DEE9"/></left>' +
          '<right style="thin"><color rgb="FFD6DEE9"/></right>' +
          '<top style="thin"><color rgb="FFD6DEE9"/></top>' +
          '<bottom style="thin"><color rgb="FFD6DEE9"/></bottom>' +
          '<diagonal/>' +
        '</border>' +
      '</borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="8">' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
        '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">' +
          '<alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1">' +
          '<alignment vertical="center"/></xf>' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1">' +
          '<alignment horizontal="center" vertical="center"/></xf>' +
        '<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1">' +
          '<alignment horizontal="left" vertical="center"/></xf>' +
        '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1">' +
          '<alignment vertical="center"/></xf>' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1">' +
          '<alignment vertical="top" wrapText="1"/></xf>' +
        '<xf numFmtId="2" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1">' +
          '<alignment horizontal="right" vertical="center"/></xf>' +
      '</cellXfs>' +
      '<cellStyles count="1"><cellStyle name="常规" xfId="0" builtinId="0"/></cellStyles>' +
      '</styleSheet>';
  }

  function sheet1Xml() {
    var cols = '<cols>' + COLS.map(function (c, i) {
      return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + c.w + '" customWidth="1"/>';
    }).join('') + '</cols>';

    var rows = [];
    rows.push('<row r="1" ht="36" customHeight="1">' + COLS.map(function (c, i) {
      return '<c r="' + colName(i) + '1" s="1" t="inlineStr"><is><t>' + escXml(c.h) + '</t></is></c>';
    }).join('') + '</row>');

    for (var r = 2; r <= 31; r++) {
      rows.push('<row r="' + r + '" ht="22" customHeight="1">' + COLS.map(function (c, i) {
        return '<c r="' + colName(i) + r + '" s="' + (c.text ? 4 : (c.options ? 3 : 2)) + '"/>';
      }).join('') + '</row>');
    }

    var dv = COLS.map(function (c, i) {
      if (!c.options || !c.options.length) return "";
      var letter = colName(i);
      return '<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="1"' +
        ' promptTitle="' + escXml(c.h) + '" prompt="' + escXml(c.tip || "请从下拉列表中选择") + '"' +
        ' errorTitle="取值不符合要求" error="' + escXml("请点击单元格右侧箭头，从下拉列表中选择「" + c.h + "」") + '"' +
        ' sqref="' + letter + '2:' + letter + (MAX_ROWS + 1) + '">' +
        '<formula1>"' + escXml(c.options.join(",")) + '"</formula1>' +
        '</dataValidation>';
    }).join("");

    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<dimension ref="A1:' + colName(COLS.length - 1) + '31"/>' +
      '<sheetViews><sheetView tabSelected="1" workbookViewId="0">' +
        '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' +
        '<selection pane="bottomLeft" activeCell="A2" sqref="A2"/>' +
      '</sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="20"/>' +
      cols +
      '<sheetData>' + rows.join("") + '</sheetData>' +
      (dv ? '<dataValidations count="' + COLS.filter(function (c) { return c.options && c.options.length; }).length + '">' + dv + '</dataValidations>' : '') +
      '<pageMargins left="0.6" right="0.6" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>' +
      '</worksheet>';
  }

  var NOTES = [
    ["劳务库人员导入 · 填写说明", 5],
    ["一、填写范围", 0],
    ["1. 只在「劳务人员导入模板」工作表填写，首行表头不要修改、不要增删列，否则无法识别。", 6],
    ["2. 带下拉箭头的列（归属部门 / 工种 / 类型 / 用工周期 / 所属施工队 / 国网准入 / 是否综合岗 / 状态）请点击单元格右侧箭头选择，手工输入无效值会被拒绝导入。", 6],
    ["3. 单次最多导入 500 行，超过请分批导入；空行自动跳过。", 6],
    ["二、字段规则", 0],
    ["· 姓名（必填）：2–20 个字。", 6],
    ["· 手机号码（必填）：11 位手机号，同一号码允许家庭共用，导入时会提示确认。", 6],
    ["· 身份证号（必填）：18 位，末位可为 X；系统自动解析性别与年龄；与库内已有人身份证重复的行不能导入。", 6],
    ["· 归属部门（必填）：从下拉列表选择，决定人员归属公司（集团总部 / 郴州 / 娄底 / 常德 / 长沙 / 衡阳）。", 6],
    ["· 工种（必填）：从下拉列表选择。", 6],
    ["· 类型（必填）：自有 / 外包 / 临时；选「外包」或「临时」时所属施工队必填。", 6],
    ["· 用工周期：长期工 / 临时工，决定导入后进入哪个页签；留空时按类型自动判断（临时 → 临时工，其余 → 长期工）。", 6],
    ["· 所属施工队：从下拉列表选择；选「自有」时可留空。", 6],
    ["· 国网准入（必填）：已准入 / 未准入。", 6],
    ["· 是否综合岗：是 / 否，留空按「否」。", 6],
    ["· 状态（必填）：草稿 / 有效 / 封存；草稿不参与排班，封存需解封后才能选用。", 6],
    ["· 工价（元/天）：大于 0 的数字，留空按 260.00；导入后可在列表「更改工价」调整。", 6],
    ["· 保险到期日：格式 2027-08-31，留空按入库后一年；过期人员不能排班。", 6],
    ["· 户名：留空默认同姓名；与姓名不一致时请在备注说明代领原因。", 6],
    ["· 银行卡号：16–19 位纯数字，单元格已设为文本格式，请勿加空格；可留空，入库后在人员档案补录。", 6],
    ["· 开户支行、备注：选填。", 6],
    ["三、示例（以下仅为格式示例，不要直接导入）", 0],
    ["姓名｜手机号码｜身份证号｜归属部门｜工种｜类型｜用工周期｜所属施工队｜国网准入｜是否综合岗｜状态｜工价｜保险到期日｜户名｜银行卡号｜开户支行｜备注", 6],
    ["张伟｜13800001234｜43100219900307123X｜郴州公司/项目一部｜技工｜外包｜长期工｜顺达劳务·一班｜已准入｜否｜有效｜280｜2027-08-31｜张伟｜6222021234567890123｜郴州分行营业部｜持证电工", 6],
    ["导入后可在「劳务库」列表逐条查看 / 修改；工价变动、保险与准入时间由系统记录。", 3]
  ];

  function sheet2Xml() {
    var rows = NOTES.map(function (n, i) {
      var r = i + 1;
      var style = n[1];
      var h = "16";
      if (style === 5) h = "26";
      else if (style === 6) h = "1";
      return '<row r="' + r + '"' + (h === "1" ? "" : ' ht="' + h + '" customHeight="1"') + '>' +
        '<c r="A' + r + '" s="' + style + '" t="inlineStr"><is><t>' + escXml(n[0]) + '</t></is></c></row>';
    }).join("");

    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<dimension ref="A1:A' + NOTES.length + '"/>' +
      '<sheetViews><sheetView workbookViewId="0"/></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="18"/>' +
      '<cols><col min="1" max="1" width="128" customWidth="1"/></cols>' +
      '<sheetData>' + rows + '</sheetData>' +
      '<pageMargins left="0.7" right="0.7" top="0.7" bottom="0.7" header="0.3" footer="0.3"/>' +
      '</worksheet>';
  }

  function buildPackage() {
    return [
      {
        name: "[Content_Types].xml",
        xml: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
          '<Default Extension="xml" ContentType="application/xml"/>' +
          '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
          '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
          '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
          '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
          '</Types>'
      },
      {
        name: "_rels/.rels",
        xml: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
          '</Relationships>'
      },
      {
        name: "xl/workbook.xml",
        xml: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
          'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
          '<sheets>' +
          '<sheet name="劳务人员导入模板" sheetId="1" r:id="rId1"/>' +
          '<sheet name="填写说明" sheetId="2" r:id="rId2"/>' +
          '</sheets>' +
          '<calcPr calcId="0"/>' +
          '</workbook>'
      },
      {
        name: "xl/_rels/workbook.xml.rels",
        xml: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
          '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>' +
          '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
          '</Relationships>'
      },
      { name: "xl/styles.xml", xml: stylesXml() },
      { name: "xl/worksheets/sheet1.xml", xml: sheet1Xml() },
      { name: "xl/worksheets/sheet2.xml", xml: sheet2Xml() }
    ];
  }

  IMP.buildTemplate = function () { return zipStore(buildPackage()); };

  IMP.downloadTemplate = function () {
    var blob = IMP.buildTemplate();
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "劳务人员导入模板.xlsx";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  };

  /* ---------------- 解析与校验 ---------------- */
  function normHead(s) {
    return String(s == null ? "" : s).replace(/\s/g, "").replace(/[*＊]/g, "").replace(/[（(].*?[)）]/g, "");
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function toDateStr(v) {
    if (v == null || v === "") return "";
    if (v instanceof Date && !isNaN(v.getTime())) {
      return v.getFullYear() + "-" + pad2(v.getMonth() + 1) + "-" + pad2(v.getDate());
    }
    if (typeof v === "number" && isFinite(v)) {
      var d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000);
      return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
    }
    var s = String(v).trim().replace(/[年月.]/g, "-").replace(/日/g, "").replace(/\//g, "-");
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
    if (!m) return "";
    return m[1] + "-" + pad2(+m[2]) + "-" + pad2(+m[3]);
  }

  function cellText(v) {
    if (v == null) return "";
    if (v instanceof Date) return toDateStr(v);
    return String(v).replace(/[\u00a0\u3000]/g, " ").trim();
  }

  IMP.parse = function (arrayBuffer, list) {
    var XLSX = window.XLSX;
    if (!XLSX) return { ok: false, message: "Excel 组件未加载，请刷新页面重试" };

    var wb;
    try {
      wb = XLSX.read(new Uint8Array(arrayBuffer), { type: "array", cellDates: true });
    } catch (e) {
      return { ok: false, message: "文件无法解析，请确认是 .xlsx / .xls 格式的 Excel 文件" };
    }
    var ws = wb.Sheets[wb.SheetNames[0]];
    if (!ws) return { ok: false, message: "文件里没有可读取的工作表" };

    var aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: "" });

    var headRow = -1;
    for (var i = 0; i < Math.min(aoa.length, 8); i++) {
      var line = (aoa[i] || []).map(normHead);
      var hasName = line.some(function (h) { return h === "姓名"; });
      var hasId = line.some(function (h) { return h.indexOf("身份证") === 0; });
      if (hasName && hasId) { headRow = i; break; }
    }
    if (headRow < 0) return { ok: false, message: "没有找到表头，请使用下载的「劳务人员导入模板」填写后上传" };

    var head = (aoa[headRow] || []).map(normHead);
    var index = {};
    var missing = [];
    COLS.forEach(function (c) {
      var k = normHead(c.h);
      var at = head.indexOf(k);
      if (at < 0) at = head.findIndex(function (h) { return h && (h.indexOf(k) > -1 || k.indexOf(h) > -1); });
      index[c.key] = at;
      if (c.req && at < 0) missing.push(c.h);
    });
    if (missing.length) {
      return { ok: false, message: "模板缺少必要列：" + missing.join("、") + "，请重新下载模板" };
    }

    var byId = {};
    (list || []).forEach(function (r) { if (r.idCard) byId[String(r.idCard).toUpperCase()] = r; });

    var rows = [];
    var seenId = {};
    var blank = 0;

    for (var r = headRow + 1; r < aoa.length; r++) {
      var raw = aoa[r] || [];
      var obj = {};
      COLS.forEach(function (c) {
        var at = index[c.key];
        obj[c.key] = at >= 0 ? cellText(raw[at]) : "";
      });
      var hasValue = Object.keys(obj).some(function (k) { return obj[k] !== ""; });
      if (!hasValue) { blank++; continue; }

      var errors = [];
      var item = { excelRow: r + 1, errors: errors, data: obj };

      if (!obj.name) errors.push("姓名为空");
      else if (obj.name.length < 2 || obj.name.length > 20) errors.push("姓名需 2–20 个字");

      if (!obj.phone) errors.push("手机号为空");
      else if (!/^1[3-9]\d{9}$/.test(obj.phone.replace(/[\s-]/g, ""))) errors.push("手机号不是 11 位");

      var idc = String(obj.idCard || "").replace(/\s/g, "").toUpperCase();
      obj.idCard = idc;
      if (!idc) errors.push("身份证号为空");
      else if (!/^\d{17}[\dX]$/.test(idc)) errors.push("身份证号不是 18 位");
      else if (LW.idInfo && !LW.idInfo(idc).valid) errors.push("身份证校验位不正确");
      else if (byId[idc]) errors.push("库内已存在（" + byId[idc].name + " · " + byId[idc].id + "）");
      else if (seenId[idc]) errors.push("文件内身份证重复（第 " + seenId[idc] + " 行）");
      if (idc && !seenId[idc]) seenId[idc] = item.excelRow;

      if (!obj.dept) errors.push("归属部门为空");
      else if ((LW.DEPTS || []).indexOf(obj.dept) < 0) errors.push("归属部门不在下拉选项内");
      if (!obj.trade) errors.push("工种为空");
      else if ((LW.TRADES || []).indexOf(obj.trade) < 0) errors.push("工种不在下拉选项内");

      if (!obj.type) errors.push("类型为空");
      else if (TYPE_OPTS.indexOf(obj.type) < 0) errors.push("类型只能选 自有 / 外包 / 临时");

      if (obj.cycle && CYCLE_OPTS.indexOf(obj.cycle) < 0) errors.push("用工周期只能选 长期工 / 临时工");

      if (obj.team) {
        var teamNames = (LW.TEAMS || []).map(function (t) { return t.name; });
        if (teamNames.indexOf(obj.team) < 0) errors.push("所属施工队不在下拉选项内");
      } else if (obj.type === "外包" || obj.type === "临时") {
        errors.push("外包 / 临时工必须选择施工队");
      }

      if (!obj.accessStatus) errors.push("国网准入为空");
      else if (ACCESS_OPTS.indexOf(obj.accessStatus) < 0) errors.push("国网准入只能选 已准入 / 未准入");

      if (obj.comprehensive && YESNO_OPTS.indexOf(obj.comprehensive) < 0) errors.push("是否综合岗只能选 是 / 否");

      if (!obj.status) errors.push("状态为空");
      else if (STATUS_OPTS.indexOf(obj.status) < 0) errors.push("状态只能选 草稿 / 有效 / 封存");

      if (obj.wage !== "") {
        var wage = Number(String(obj.wage).replace(/[,，\s]/g, ""));
        if (!isFinite(wage) || wage <= 0 || wage > 100000) errors.push("工价需为 0–100000 之间的数字");
        else obj.wageNum = Math.round(wage * 100) / 100;
      }

      if (obj.insuranceExpire !== "") {
        var dstr = toDateStr(obj.insuranceExpire);
        if (!dstr) errors.push("保险到期日格式应为 2027-08-31");
        else obj.insuranceDate = dstr;
      }

      if (obj.bankAccount !== "") {
        var bank = obj.bankAccount.replace(/[\s-]/g, "");
        if (!/^\d{16,19}$/.test(bank)) errors.push("银行卡号需 16–19 位纯数字");
        else obj.bankAccount = bank;
      }

      var accountName = obj.accountName || obj.name;
      if (accountName && obj.name && accountName !== obj.name && !obj.remark) {
        errors.push("户名与姓名不一致时需在备注说明");
      }

      rows.push(item);
    }

    if (!rows.length) return { ok: false, message: "文件里没有可导入的数据行" };
    if (rows.length > MAX_ROWS) return { ok: false, message: "单次最多导入 " + MAX_ROWS + " 行，当前 " + rows.length + " 行，请分批导入" };

    var okCount = rows.filter(function (x) { return !x.errors.length; }).length;
    return { ok: true, rows: rows, total: rows.length, okCount: okCount, errorCount: rows.length - okCount, blank: blank, headRow: headRow };
  };

  /* ---------------- 生成入库记录 ---------------- */
  IMP.buildRecords = function (parsedRows, startId) {
    var today = LW.todayStr ? LW.todayStr() : "";
    var stamp = LW.todayStamp ? LW.todayStamp() : today;
    var seq = 0;
    var m = /LW-(\d{4})/.exec(String(startId || "LW-0000"));
    var base = m ? +m[1] : 0;

    return parsedRows.filter(function (x) { return !x.errors.length; }).map(function (x) {
      var d = x.data;
      var info = LW.idInfo ? LW.idInfo(d.idCard) : { gender: "", age: "", birth: "" };
      var ti = LW.teamInfo ? LW.teamInfo(d.team) : { company: "", leader: "" };
      var cycle = d.cycle || (d.type === "临时" ? "临时工" : "长期工");
      var status = d.status || "有效";
      var wage = d.wageNum || 260;
      seq++;
      return {
        id: "LW-" + pad4(base + seq),
        name: d.name,
        phone: d.phone,
        idCard: d.idCard,
        gender: info.gender,
        age: info.age,
        birth: info.birth,
        dept: d.dept,
        org: LW.orgOfDept ? LW.orgOfDept(d.dept) : String(d.dept).split("/")[0],
        trade: d.trade,
        type: d.type,
        staffType: cycle === "临时工" ? "temp" : "long",
        team: d.team,
        laborCompany: ti.company || "",
        teamLeader: ti.leader || "",
        accessStatus: d.accessStatus,
        comprehensive: d.comprehensive === "是" ? "是" : "否",
        status: status === "有效" ? "effective" : (status === "封存" ? "sealed" : "draft"),
        source: "Excel导入",
        creator: "王春海",
        createdAt: stamp,
        accessTime: status === "草稿" ? "" : today,
        wage: wage,
        insuranceExpire: d.insuranceDate || (LW.addDays ? LW.addDays(today, 365) : ""),
        bankName: "",
        bankBranch: d.bankBranch || "",
        bankAccount: d.bankAccount || "",
        accountName: d.accountName || d.name,
        attachments: [],
        remark: d.remark || "",
        sealedAt: status === "封存" ? stamp : "",
        priceLog: [{ date: today, operator: "王春海", oldWage: "—", newWage: wage, note: "Excel 导入初始工价" }]
      };
    });
  };
})();
