/* =============================================================
   采购合同 · 新增/编辑表单、供应商与项目查询、提交与审批动作
   页面内调用 CJPCF.openForm('new'|'edit', no, afterSave)
   ============================================================= */
(function () {
  "use strict";
  var D = window.CJPC;

  function h(v) { return String(v === null || v === undefined ? "" : v).replace(/"/g, "&quot;"); }

  function supplierPicker(cb) {
    var list = D.SUPPLIERS.slice();
    var m = CJ.openModal({
      title: "供应商查询",
      width: "min(820px,94vw)",
      html: '<div class="search-box" style="margin-bottom:10px"><input id="spKw" placeholder="输入供应商名称 / 编码 / 联系人"></div>' +
        '<div class="pick-list" id="spList" style="max-height:420px;overflow:auto"></div>',
      footer: '<button class="btn" data-close="1">取消</button>',
      onMount: function (root, close) {
        function render() {
          var kw = root.querySelector("#spKw").value.trim();
          var arr = list.filter(function (s) { return !kw || s.name.indexOf(kw) > -1 || s.code.indexOf(kw) > -1 || s.contact.indexOf(kw) > -1; });
          root.querySelector("#spList").innerHTML = arr.length ? arr.map(function (s, i) {
            return '<div class="pick-row" data-i="' + i + '"><div><div class="pname">' + D.esc(s.name) + "</div>" +
              '<div class="pmeta">' + s.code + " · " + D.esc(s.contact) + " · " + s.phone + "</div></div>" +
              '<span class="pmoney">' + D.esc(s.category) + "</span></div>";
          }).join("") : '<div class="pp-empty">未找到匹配供应商</div>';
          root.querySelectorAll("#spList .pick-row").forEach(function (row) {
            row.addEventListener("click", function () {
              var s = arr[+row.dataset.i];
              close();
              cb(s);
            });
          });
        }
        root.querySelector("#spKw").addEventListener("input", render);
        render();
      }
    });
    return m;
  }

  function projectPicker(cb) {
    var list = D.PROJECTS.slice();
    var m = CJ.openModal({
      title: "项目查询",
      width: "min(860px,94vw)",
      html: '<div class="search-box" style="margin-bottom:10px"><input id="pjKw" placeholder="输入项目名称 / 编号"></div>' +
        '<div class="pick-list" id="pjList" style="max-height:420px;overflow:auto"></div>',
      footer: '<button class="btn" data-close="1">取消</button>',
      onMount: function (root, close) {
        function render() {
          var kw = root.querySelector("#pjKw").value.trim();
          var arr = list.filter(function (p) { return !kw || p.name.indexOf(kw) > -1 || p.code.indexOf(kw) > -1; });
          root.querySelector("#pjList").innerHTML = arr.length ? arr.map(function (p, i) {
            return '<div class="pick-row" data-i="' + i + '"><div><div class="pname">' + D.esc(p.name) + "</div>" +
              '<div class="pmeta">' + p.code + " · " + D.esc(p.owner) + " · " + D.esc(p.company) + "</div></div>" +
              '<span class="pmoney">' + D.esc(p.contract) + "</span></div>";
          }).join("") : '<div class="pp-empty">未找到匹配项目</div>';
          root.querySelectorAll("#pjList .pick-row").forEach(function (row) {
            row.addEventListener("click", function () {
              var p = arr[+row.dataset.i];
              close();
              cb(p);
            });
          });
        }
        root.querySelector("#pjKw").addEventListener("input", render);
        render();
      }
    });
    return m;
  }

  function allocCell(r) {
    var list = D.allocOf(r);
    if (!list.length) return '<span class="al-none">未分摊</span>';
    var tip = list.map(function (a) {
      return (a.projectName || "-") + "　" + D.money(a.qty) + (r.unit || "") + "　¥" + D.money(a.amount);
    }).join("\n");
    return '<span class="al-badge" title="' + h(tip) + '">已分摊 ' + list.length + ' 个</span>';
  }

  function detailRowHtml(r, i, multi) {
    return '<tr data-row="' + i + '">' +
      '<td class="center">' + (i + 1) + "</td>" +
      '<td><input data-i="' + i + '" data-k="product" value="' + h(r.product) + '" placeholder="产品名称"></td>' +
      '<td><input data-i="' + i + '" data-k="brand" value="' + h(r.brand) + '" placeholder="品牌"></td>' +
      '<td><input data-i="' + i + '" data-k="spec" value="' + h(r.spec) + '" placeholder="规格型号"></td>' +
      '<td><input data-i="' + i + '" data-k="source" value="' + h(r.source) + '" placeholder="来源"></td>' +
      '<td><input data-i="' + i + '" data-k="unit" value="' + h(r.unit) + '" placeholder="单位"></td>' +
      '<td><input class="num" data-i="' + i + '" data-k="qty" value="' + h(r.qty) + '" placeholder="0"></td>' +
      '<td><input class="num money-input" data-i="' + i + '" data-k="price" value="' + h(r.price) + '" placeholder="0.00"></td>' +
      '<td><input class="num" data-i="' + i + '" data-k="taxRate" value="' + h(r.taxRate) + '" placeholder="13%"></td>' +
      '<td class="right mono" data-cell="noTax">' + D.money(r.priceNoTax) + "</td>" +
      '<td class="right mono money-input" data-cell="amount">' + D.money(r.amount) + "</td>" +
      '<td><input data-i="' + i + '" data-k="note" value="' + h(r.note) + '" placeholder="备注"></td>' +
      (multi
        ? '<td class="center" data-cell="alloc">' + allocCell(r) + "</td>" +
          '<td class="center nowrap"><span class="lnk" data-alloc="' + i + '">分摊</span><span class="sep">/</span>' +
          '<span class="lnk danger" data-del="' + i + '">删除</span></td>'
        : '<td class="center nowrap"><span class="lnk danger" data-del="' + i + '">删除</span></td>') +
      "</tr>";
  }

  function openForm(mode, no, after, demoAlloc) {
    var old = no ? D.find(no) : null;
    if (mode === "edit" && old && (old.status === "已完成" || old.status === "已作废")) {
      CJ.toast("已完成 / 已作废的合同请使用「审批后修改」");
      return;
    }
    var form = {
      no: old ? old.no : "",
      name: old ? old.name : "",
      type: old ? old.type : "材料采购",
      supplier: old ? old.supplier : "",
      supplierCode: old ? old.supplierCode : "",
      partyB: old ? old.partyB : "湖南郴江电力科技有限公司",
      projectName: old ? old.projectName : "",
      projectCode: old ? old.projectCode : "",
      projectContract: old ? old.projectContract : "",
      signDate: old ? old.signDate : D.today(),
      invoiceType: old ? old.invoiceType : "专用发票",
      settleType: old ? old.settleType : "月结",
      taxRate: old ? old.taxRate : "13%",
      remark: old ? old.remark : "",
      multiProject: old ? (old.multiProject === "是" || (old.multiProject === undefined && D.hasAlloc(old)) ? "是" : "否") : "否",
      attachments: old ? (old.attachments || []).slice() : [],
      details: old ? D.clone(old.details || []) : []
    };

    var modal = CJ.openModal({
      title: mode === "new" ? "新增采购合同" : "编辑采购合同 · " + form.no,
      width: "min(1200px,96vw)",
      html: '<div class="pf" id="pf">' +
        '<div class="pf-sec"><div class="pf-t">基础设置</div><div class="form-grid">' +
        '<div class="field"><label>采购类型<i>*</i></label><select id="pfType">' + D.TYPES.map(function (t) { return '<option' + (t === form.type ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>合同系统编号</label><input id="pfNo" value="' + (form.no || "保存后自动生成") + '" readonly class="ro"></div>' +
        '<div class="field"><label>供应商<i>*</i></label><div class="pf-pick"><input id="pfSupplier" value="' + h(form.supplier) + '" readonly placeholder="请点击查询选择供应商"><button class="btn btn-sm" id="pfSupplierBtn">供应商查询</button></div></div>' +
        '<div class="field span2"><label>采购合同名称<i>*</i></label><input id="pfName" value="' + h(form.name) + '" placeholder="请输入采购合同名称" maxlength="80"></div>' +
        '<div class="field"><label>多项目分摊<i>*</i></label><div class="radio-row">' +
        '<label><input type="radio" name="pfMulti" value="是"' + (form.multiProject === "是" ? " checked" : "") + '> 是</label>' +
        '<label><input type="radio" name="pfMulti" value="否"' + (form.multiProject !== "是" ? " checked" : "") + '> 否</label>' +
        '<span class="hint">选“是”后，明细行内可点「分摊」</span></div></div>' +
        '<div class="field"><label>关联项目</label><div class="pf-pick"><input id="pfProject" value="' + h(form.projectName) + '" readonly placeholder="请点击查询选择项目"><button class="btn btn-sm" id="pfProjectBtn">项目查询</button></div></div>' +
        '<div class="field"><label>关联项目合同</label><select id="pfProjectContract"><option value="">请先选择关联项目</option>' +
        (form.projectName ? '<option selected>' + D.esc(form.projectContract) + "</option>" : "") + "</select></div>" +
        '<div class="field"><label>合同签订日期<i>*</i></label><input type="date" id="pfSignDate" value="' + form.signDate + '"></div>' +
        '<div class="field"><label>合同乙方</label><select id="pfPartyB"><option value="">请选择合同乙方</option>' +
        D.PARTY_BS.map(function (p) { return '<option' + (p === form.partyB ? " selected" : "") + ">" + p + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>发票类型<i>*</i></label><select id="pfInvoice">' + D.INVOICE_TYPES.map(function (t) { return '<option' + (t === form.invoiceType ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>结算方式<i>*</i></label><select id="pfSettle">' + D.SETTLE_TYPES.map(function (t) { return '<option' + (t === form.settleType ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>税率<i>*</i></label><select id="pfTax">' + D.TAX_RATES.map(function (t) { return '<option' + (t === form.taxRate ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>合同金额（元）</label><input id="pfAmount" value="' + D.money(form.details.reduce(function (a, r) { return a + Number(r.amount || 0); }, 0)) + '" readonly class="ro money-input"></div>' +
        '<div class="field span3"><label>附件</label><div class="pf-att" id="pfAtt"></div>' +
        '<div class="pf-att-act"><label class="pf-file">选择文件<input type="file" id="pfFile" multiple hidden></label><span class="hint">支持常用文档、图纸、图片和压缩包，单个不超过 200MB（原型仅记录文件名）</span></div></div>' +
        '<div class="field span3"><label>备注</label><textarea id="pfRemark" maxlength="1000" placeholder="请输入备注">' + D.esc(form.remark) + '</textarea><div class="pf-count" id="pfCount">' + (form.remark || "").length + ' / 1000</div></div>' +
        "</div></div>" +
        '<div class="pf-sec"><div class="pf-t">采购明细<span class="pf-tip">含税金额 = 数量 × 含税单价，保存时自动汇总合同金额</span></div>' +
        '<div class="pf-tools"><button class="btn btn-sm" id="pfAddRow">+ 新增行</button><button class="btn btn-sm" id="pfPickProduct">选择产品</button>' +
        '<button class="btn btn-sm" id="pfExcel">Excel导入</button><button class="btn btn-sm" id="pfCompare">比价单导入</button><button class="btn btn-sm" id="pfInbound">入库单导入</button>' +
        '<span class="spacer"></span><span class="hint" id="pfRows">共 0 行</span></div>' +
        '<div class="pf-table-wrap"><table class="pf-table"><colgroup id="pfCols"></colgroup>' +
        '<thead id="pfHead"></thead>' +
        '<tbody id="pfBody"></tbody></table></div>' +
        '<div class="pf-total">合计金额（含税）<b id="pfTotal">0.00</b> 元</div></div>' +
        "</div>",
      footer: '<button class="btn" data-close="1">取消</button>' +
        (mode === "new" ? '<button class="btn" id="pfSaveSubmit">保存并提交审批</button>' : "") +
        '<button class="btn btn-primary" id="pfSave">保存</button>',
      onMount: function (root, close) { bind(root, close); }
    });
    return modal;

    function bind(root, close) {
      var body = root.querySelector("#pfBody");
      var totalEl = root.querySelector("#pfTotal");
      var rowCount = root.querySelector("#pfRows");
      var selRow = -1;

      function sum() { return form.details.reduce(function (a, r) { return a + Number(r.amount || 0); }, 0); }
      function refreshTotal() {
        totalEl.textContent = D.money(sum());
        root.querySelector("#pfAmount").value = D.money(sum());
        rowCount.textContent = "共 " + form.details.length + " 行";
        root.querySelectorAll("[data-alloc]").forEach(function (el) {
          var r = form.details[+el.dataset.alloc];
          var cell = el.closest("tr").querySelector('[data-cell="alloc"]');
          if (cell && r) cell.innerHTML = allocCell(r);
        });
      }
      var COLS_FULL = [36, 132, 58, 132, 58, 40, 52, 74, 48, 76, 84, 88, 88, 84];
      var HEAD_FULL = ["序号", "产品", "品牌", "规格型号", "来源", "单位", "数量", "含税单价", "税率", "不含税单价", "金额（含税）", "备注", "项目分摊", "操作"];
      var COLS_BASE = COLS_FULL.slice(0, 12).concat([84]);
      var HEAD_BASE = HEAD_FULL.slice(0, 12).concat(["操作"]);
      function renderHead() {
        var full = form.multiProject === "是";
        var cols = full ? COLS_FULL : COLS_BASE, heads = full ? HEAD_FULL : HEAD_BASE;
        root.querySelector("#pfCols").innerHTML = cols.map(function (w) { return '<col style="width:' + w + 'px">'; }).join("");
        root.querySelector("#pfHead").innerHTML = "<tr>" + heads.map(function (t) { return "<th>" + t + "</th>"; }).join("") + "</tr>";
      }
      function renderRows() {
        var multi = form.multiProject === "是";
        body.innerHTML = form.details.length
          ? form.details.map(function (r, i) { return detailRowHtml(r, i, multi); }).join("")
          : '<tr><td colspan="' + (multi ? 14 : 13) + '" class="pf-empty">请添加采购明细</td></tr>';
        bindRows();
        refreshTotal();
      }
      function highlightSel() {
        body.querySelectorAll("tr[data-row]").forEach(function (tr) {
          tr.classList.toggle("sel", +tr.dataset.row === selRow);
        });
      }
      function bindRows() {
        body.querySelectorAll("input[data-k]").forEach(function (inp) {
          inp.addEventListener("focus", function () { selRow = +inp.dataset.i; highlightSel(); });
          inp.addEventListener("input", function () {
            var i = +inp.dataset.i, k = inp.dataset.k;
            form.details[i][k] = inp.value;
            if (k === "qty" || k === "price" || k === "taxRate") {
              D.calcRow(form.details[i]);
              var tr = body.querySelector('tr[data-row="' + i + '"]');
              tr.querySelector('[data-cell="noTax"]').textContent = D.money(form.details[i].priceNoTax);
              tr.querySelector('[data-cell="amount"]').textContent = D.money(form.details[i].amount);
              refreshTotal();
            }
          });
        });
        body.querySelectorAll("tr[data-row]").forEach(function (tr) {
          tr.addEventListener("mousedown", function (e) {
            if (e.target.tagName === "INPUT" || e.target.closest("[data-alloc],[data-del]")) return;
            selRow = +tr.dataset.row; highlightSel();
          });
        });
        body.querySelectorAll("[data-del]").forEach(function (a) {
          a.addEventListener("click", function () {
            form.details.splice(+a.dataset.del, 1);
            selRow = -1;
            renderRows();
          });
        });
        body.querySelectorAll("[data-alloc]").forEach(function (a) {
          a.addEventListener("click", function () { openAlloc(+a.dataset.alloc); });
        });
        highlightSel();
      }

      root.querySelector("#pfAddRow").addEventListener("click", function () {
        form.details.push(D.calcRow({ product: "", brand: "", spec: "", source: "手动创建", unit: "", qty: 0, price: 0, taxRate: form.taxRate, note: "", allocations: [] }));
        selRow = form.details.length - 1;
        renderRows();
      });
      root.querySelector("#pfPickProduct").addEventListener("click", function () {
        CJ.openModal({
          title: "选择产品",
          width: "min(760px,94vw)",
          html: '<div class="pick-list">' + D.PRODUCTS.map(function (p, i) {
            return '<div class="pick-row" data-i="' + i + '"><div><div class="pname">' + D.esc(p.name) + "</div>" +
              '<div class="pmeta">' + D.esc(p.brand) + " · " + D.esc(p.spec) + " · " + p.unit + "</div></div>" +
              '<span class="pmoney">¥ ' + D.money(p.price) + " / " + p.unit + "</span></div>";
          }).join("") + "</div>",
          footer: '<button class="btn" data-close="1">关闭</button>',
          onMount: function (r2, close2) {
            r2.querySelectorAll(".pick-row").forEach(function (row) {
              row.addEventListener("click", function () {
                var p = D.PRODUCTS[+row.dataset.i];
                form.details.push(D.calcRow({ product: p.name, brand: p.brand, spec: p.spec, source: "采购", unit: p.unit, qty: 1, price: p.price, taxRate: p.taxRate, note: "", allocations: [] }));
                close2();
                renderRows();
              });
            });
          }
        });
      });
      /* ---------- 项目分摊 ---------- */
      function contractOptions(a) {
        var p = D.PROJECTS.filter(function (x) { return x.name === a.projectName; })[0];
        var opts = [];
        if (p && p.contract) opts.push(p.contract);
        if (a.projectContract && opts.indexOf(a.projectContract) < 0) opts.push(a.projectContract);
        opts.push("无关联项目合同");
        return opts.map(function (t) {
          return '<option value="' + h(t) + '"' + (t === a.projectContract ? " selected" : "") + ">" + h(t) + "</option>";
        }).join("");
      }

      function projectMultiPicker(chosenNames, cb) {
        var chosen = {};
        chosenNames.forEach(function (n) { chosen[n] = true; });
        CJ.openModal({
          title: "选择项目（可多选）",
          width: "min(820px,94vw)",
          html: '<div class="mp-bar"><input id="mpKw" placeholder="输入项目名称 / 项目编号 / 项目合同搜索"><span class="hint" id="mpCnt"></span></div>' +
            '<div class="pick-list mp-list" id="mpList"></div>',
          footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" id="mpOk">确定</button>',
          onMount: function (r4, close4) {
            var kwEl = r4.querySelector("#mpKw"), listEl = r4.querySelector("#mpList"), cntEl = r4.querySelector("#mpCnt");
            function picked() { return Object.keys(chosen).filter(function (k) { return chosen[k]; }); }
            function render() {
              var kw = kwEl.value.trim();
              var arr = D.PROJECTS.filter(function (p) {
                return !kw || (p.name + " " + p.code + " " + p.contract).indexOf(kw) >= 0;
              });
              listEl.innerHTML = arr.length ? arr.map(function (p) {
                return '<div class="pick-row' + (chosen[p.name] ? " checked" : "") + '" data-n="' + h(p.name) + '">' +
                  '<input type="checkbox"' + (chosen[p.name] ? " checked" : "") + ">" +
                  '<div><div class="pname">' + h(p.name) + '</div><div class="pmeta">' + h(p.code) + " · " + h(p.contract) + "</div></div>" +
                  '<span class="pmoney">' + h(p.owner) + "</span></div>";
              }).join("") : '<div class="mp-empty">没有匹配的项目</div>';
              cntEl.textContent = "已选 " + picked().length + " 个";
              listEl.querySelectorAll(".pick-row").forEach(function (row) {
                row.addEventListener("click", function () {
                  var n = row.dataset.n;
                  chosen[n] = !chosen[n];
                  render();
                });
              });
            }
            kwEl.addEventListener("input", render);
            render();
            r4.querySelector("#mpOk").addEventListener("click", function () {
              var names = picked();
              if (!names.length) { CJ.toast("请至少选择一个项目"); return; }
              close4();
              cb(D.PROJECTS.filter(function (p) { return chosen[p.name]; }));
            });
          }
        });
      }

      function openAlloc(idx) {
        var r = form.details[idx];
        if (!r) { CJ.toast("请先添加采购明细"); return; }
        var unitPrice = Number(r.price || 0);
        var totQty = Number(r.qty || 0);
        var totAmt = Number(r.amount || 0);
        var list = D.allocOf(r).map(function (a) { return D.normAlloc(a); });

        function rowHtml(a, i) {
          var pct = totAmt > 0 ? Math.round(Number(a.amount || 0) / totAmt * 10000) / 100 : 0;
          return '<tr data-i="' + i + '">' +
            '<td class="center">' + (i + 1) + "</td>" +
            '<td class="cell2" title="' + h(a.projectName) + '">' + h(a.projectName) + "</td>" +
            '<td class="mono center">' + h(a.projectCode || "-") + "</td>" +
            '<td><select data-k="projectContract" data-i="' + i + '">' + contractOptions(a) + "</select></td>" +
            '<td><input class="num" data-k="qty" data-i="' + i + '" value="' + (a.qty || "") + '"></td>' +
            '<td class="right mono" data-cell="amount">' + D.money(a.amount || 0) + "</td>" +
            '<td class="right mono" data-cell="pct">' + pct.toFixed(2) + "%</td>" +
            '<td><input data-k="note" data-i="' + i + '" value="' + h(a.note || "") + '" placeholder="选填"></td>' +
            '<td class="center"><span class="lnk danger" data-rm="' + i + '">删除</span></td>' + "</tr>";
        }

        CJ.openModal({
          title: "项目分摊 · 第 " + (idx + 1) + " 行 " + (r.product || "未命名产品"),
          width: "min(1040px,96vw)",
          html: '<div class="al-sum">' +
            "<div><span>产品</span><b>" + h(r.product || "-") + "</b></div>" +
            "<div><span>规格型号</span><b>" + h(r.spec || "-") + "</b></div>" +
            "<div><span>可分摊数量</span><b>" + D.money(totQty) + " " + h(r.unit || "") + "</b></div>" +
            "<div><span>含税单价</span><b>¥ " + D.money(unitPrice) + "</b></div>" +
            '<div><span>明细金额（含税）</span><b class="al-amt">¥ ' + D.money(totAmt) + "</b></div>" +
            "</div>" +
            '<div class="al-tools"><button class="btn btn-sm" id="alAdd">+ 添加项目</button>' +
            '<button class="btn btn-sm" id="alAvg">平均分摊</button>' +
            '<button class="btn btn-sm" id="alClear">清空</button><span class="spacer"></span>' +
            '<span class="hint">可分摊到多个项目；项目支持搜索；分摊金额按「分摊数量 × 含税单价」自动计算；合计不超过本行数量与金额时，剩余部分记为“未分摊”</span></div>' +
            '<div class="al-wrap"><table class="al-table"><colgroup><col style="width:40px"><col style="width:190px"><col style="width:112px"><col style="width:176px"><col style="width:82px"><col style="width:100px"><col style="width:62px"><col style="width:104px"><col style="width:48px"></colgroup>' +
            '<thead><tr><th>序号</th><th>项目名称</th><th>项目编号</th><th>项目合同</th><th>分摊数量</th><th title="按 分摊数量 × 含税单价 自动计算">分摊金额</th><th>占比</th><th>备注</th><th>操作</th></tr></thead>' +
            '<tbody id="alBody"></tbody></table></div>' +
            '<div class="al-total">' +
            '<span>合计数量 <b id="alQty">0</b> / ' + D.money(totQty) + " " + h(r.unit || "") + "</span>" +
            '<span>合计金额 <b id="alAmt">0.00</b> / ' + D.money(totAmt) + "</span>" +
            '<span>未分摊金额 <b id="alLeft">0.00</b></span>' +
            '<span>占比合计 <b id="alPct">0%</b></span></div>',
          footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" id="alOk">确定分摊</button>',
          onMount: function (r5, close5) {
            var alBody = r5.querySelector("#alBody");

            function totals() {
              var qty = 0, amt = 0;
              list.forEach(function (a) { qty += Number(a.qty || 0); amt += Number(a.amount || 0); });
              return { qty: Math.round(qty * 1000) / 1000, amt: Math.round(amt * 100) / 100 };
            }
            function refresh() {
              var t = totals();
              var left = Math.round((totAmt - t.amt) * 100) / 100;
              var pct = totAmt > 0 ? t.amt / totAmt * 100 : 0;
              var qEl = r5.querySelector("#alQty"), aEl = r5.querySelector("#alAmt"),
                lEl = r5.querySelector("#alLeft"), pEl = r5.querySelector("#alPct");
              qEl.textContent = D.money(t.qty);
              aEl.textContent = D.money(t.amt);
              lEl.textContent = D.money(left);
              pEl.textContent = (Math.round(pct * 100) / 100).toFixed(2) + "%";
              qEl.classList.toggle("over", t.qty > totQty + 0.0005);
              aEl.classList.toggle("over", t.amt > totAmt + 0.005);
              pEl.classList.toggle("over", pct > 100.0005);
              lEl.classList.toggle("over", left < -0.005);
              alBody.querySelectorAll("tr[data-i]").forEach(function (tr) {
                var a = list[+tr.dataset.i];
                var cell = tr.querySelector('[data-cell="pct"]');
                var p = totAmt > 0 ? Number(a.amount || 0) / totAmt * 100 : 0;
                cell.textContent = (Math.round(p * 100) / 100).toFixed(2) + "%";
                var ac = tr.querySelector('[data-cell="amount"]');
                if (ac) ac.textContent = D.money(a.amount || 0);
              });
            }
            function render() {
              alBody.innerHTML = list.length
                ? list.map(rowHtml).join("")
                : '<tr><td colspan="9" class="al-empty">还没有分摊项目，点击“+ 添加项目”选择</td></tr>';
              alBody.querySelectorAll("input[data-k],select[data-k]").forEach(function (el) {
                el.addEventListener("input", function () {
                  var a = list[+el.dataset.i], k = el.dataset.k;
                  if (k === "qty") {
                    a.qty = el.value;
                    /* 分摊金额不可手输：始终 = 分摊数量 × 含税单价 */
                    a.amount = Math.round(Number(el.value || 0) * unitPrice * 100) / 100;
                  } else {
                    a[k] = el.value;
                  }
                  refresh();
                });
                if (el.tagName === "SELECT") el.addEventListener("change", function () { list[+el.dataset.i].projectContract = el.value; });
              });
              alBody.querySelectorAll("[data-rm]").forEach(function (el) {
                el.addEventListener("click", function () {
                  list.splice(+el.dataset.rm, 1);
                  render(); refresh();
                });
              });
              refresh();
            }

            r5.querySelector("#alAdd").addEventListener("click", function () {
              projectMultiPicker(list.map(function (a) { return a.projectName; }), function (projs) {
                var exist = {};
                list.forEach(function (a) { exist[a.projectName] = true; });
                projs.forEach(function (p) {
                  if (exist[p.name]) return;
                  exist[p.name] = true;
                  list.push({ projectName: p.name, projectCode: p.code, projectContract: p.contract || "无关联项目合同", qty: 0, amount: 0, note: "" });
                });
                render();
              });
            });
            r5.querySelector("#alAvg").addEventListener("click", function () {
              if (!list.length) { CJ.toast("请先添加分摊项目"); return; }
              var n = list.length, q = Math.round(totQty / n * 1000) / 1000, used = 0;
              list.forEach(function (a, i) {
                a.qty = i === n - 1 ? Math.round((totQty - used) * 1000) / 1000 : q;
                used += Number(a.qty || 0);
                a.amount = Math.round(Number(a.qty || 0) * unitPrice * 100) / 100;
              });
              render();
            });
            r5.querySelector("#alClear").addEventListener("click", function () {
              list = [];
              render();
            });
            r5.querySelector("#alOk").addEventListener("click", function () {
              var t = totals();
              if (t.qty > totQty + 0.0005) {
                CJ.toast("分摊数量合计 " + D.money(t.qty) + " 超过明细数量 " + D.money(totQty) + "，请调整");
                return;
              }
              if (t.amt > totAmt + 0.005) {
                CJ.toast("分摊金额合计 " + D.money(t.amt) + " 超过明细金额 " + D.money(totAmt) + "，请调整");
                return;
              }
              r.allocations = list.map(D.normAlloc).filter(function (a) { return a.projectName; });
              close5();
              renderRows();
              CJ.toast(r.allocations.length ? "已分摊到 " + r.allocations.length + " 个项目" : "已清除该行项目分摊");
            });
            render();
          }
        });
      }

      /* 三类导入：原型用内置源单据演示，选择后把明细追加到采购明细表 */
      var IMPORT_DOCS = {
        pfExcel: {
          label: "Excel导入", no: "采购明细导入模板.xlsx", meta: "模板 3 行 · 材料采购 · 2026-12-14",
          rows: [
            { product: "电力电缆", brand: "恒飞", spec: "YJV22-0.6/1kV-4×95", unit: "米", qty: 100, price: 185 },
            { product: "低压配电箱", brand: "正泰", spec: "XL-21 600×400×200", unit: "台", qty: 2, price: 1680 },
            { product: "镀锌钢管", brand: "鑫普源", spec: "DN100 × 6m", unit: "根", qty: 20, price: 320 }
          ]
        },
        pfCompare: {
          label: "比价单导入", no: "BJ20261122000006", meta: "北湖机场光伏项目 · 3 家供应商比价 · 最低价中标",
          rows: [
            { product: "电力电缆", brand: "恒飞", spec: "YJV22-0.6/1kV-4×95", unit: "米", qty: 200, price: 182 },
            { product: "镀锌钢管", brand: "鑫普源", spec: "DN100 × 6m", unit: "根", qty: 30, price: 315 }
          ]
        },
        pfInbound: {
          label: "入库单导入", no: "RK20261201000018", meta: "林邑大厦新能源项目 · 已入库 2026-12-01",
          rows: [
            { product: "LED投光灯", brand: "日晶", spec: "100W 6500K IP66", unit: "套", qty: 10, price: 380 }
          ]
        }
      };
      ["pfExcel", "pfCompare", "pfInbound"].forEach(function (id) {
        root.querySelector("#" + id).addEventListener("click", function () {
          var doc = IMPORT_DOCS[id];
          var rowsHtml = doc.rows.map(function (r) {
            return '<tr><td>' + D.esc(r.product) + '</td><td>' + D.esc(r.brand) + '</td><td>' + D.esc(r.spec) +
              '</td><td class="center">' + r.qty + ' ' + D.esc(r.unit) + '</td><td class="right">' + D.money(r.price) + '</td></tr>';
          }).join("");
          CJ.openModal({
            title: doc.label,
            width: "640px",
            html:
              '<div style="font-size:13px;color:#485566;line-height:1.7">原型演示：选择下列源单据后，按下表明细追加到「采购明细」，可继续修改数量与单价。</div>' +
              '<div style="margin-top:10px;border:1px solid #dbe4ef;border-radius:4px;padding:10px 12px;background:#fafbfd">' +
                '<div style="font-weight:600;color:#1d2733">' + D.esc(doc.no) + '</div>' +
                '<div style="font-size:12px;color:#8a97a8;margin-top:2px">' + D.esc(doc.meta) + '</div>' +
              '</div>' +
              '<table class="tb" style="min-width:0;margin-top:10px"><thead><tr><th>产品</th><th>品牌</th><th>规格型号</th><th>数量</th><th>含税单价</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>',
            footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" id="impOk">导入 ' + doc.rows.length + ' 行</button>',
            onMount: function (r, close) {
              r.querySelector("#impOk").addEventListener("click", function () {
                doc.rows.forEach(function (x) {
                  form.details.push(D.calcRow({
                    product: x.product, brand: x.brand, spec: x.spec, source: "手动创建",
                    unit: x.unit, qty: x.qty, price: x.price, taxRate: form.taxRate, note: ""
                  }));
                });
                close();
                renderRows();
                CJ.toast("已从「" + doc.no + "」导入 " + doc.rows.length + " 行采购明细");
              });
            }
          });
        });
      });
      root.querySelector("#pfSupplierBtn").addEventListener("click", function () {
        supplierPicker(function (s) {
          form.supplier = s.name;
          form.supplierCode = s.code;
          root.querySelector("#pfSupplier").value = s.name;
        });
      });
      root.querySelector("#pfProjectBtn").addEventListener("click", function () {
        projectPicker(function (p) {
          form.projectName = p.name;
          form.projectCode = p.code;
          form.projectContract = p.contract;
          root.querySelector("#pfProject").value = p.name;
          root.querySelector("#pfProjectContract").innerHTML = '<option selected>' + D.esc(p.contract) + "</option>";
        });
      });
      root.querySelector("#pfType").addEventListener("change", function () { form.type = this.value; });
      root.querySelector("#pfInvoice").addEventListener("change", function () { form.invoiceType = this.value; });
      root.querySelector("#pfSettle").addEventListener("change", function () { form.settleType = this.value; });
      root.querySelector("#pfTax").addEventListener("change", function () { form.taxRate = this.value; });
      root.querySelector("#pfPartyB").addEventListener("change", function () { form.partyB = this.value; });
      root.querySelectorAll('input[name="pfMulti"]').forEach(function (rb) {
        rb.addEventListener("change", function () {
          if (!this.checked) return;
          var val = this.value;
          if (val === form.multiProject) return;
          if (val === "否" && form.details.some(function (r) { return D.allocOf(r).length > 0; })) {
            root.querySelector('input[name="pfMulti"][value="是"]').checked = true;
            CJ.confirm("切换为「否」将清空采购明细已填写的项目分摊，是否继续？", function () {
              form.details.forEach(function (r) { r.allocations = []; });
              applyMulti("否");
            }, "切换并清空");
            return;
          }
          applyMulti(val);
        });
      });
      function applyMulti(val) {
        form.multiProject = val;
        root.querySelectorAll('input[name="pfMulti"]').forEach(function (rb) { rb.checked = (rb.value === val); });
        renderHead();
        renderRows();
        CJ.toast(val === "是" ? "已开启多项目分摊，可点击明细行内「分摊」把采购明细分摊到多个项目" : "已关闭多项目分摊");
      }
      root.querySelector("#pfProjectContract").addEventListener("change", function () { form.projectContract = this.value; });
      root.querySelector("#pfSignDate").addEventListener("change", function () { form.signDate = this.value; });
      root.querySelector("#pfRemark").addEventListener("input", function () {
        form.remark = this.value;
        root.querySelector("#pfCount").textContent = this.value.length + " / 1000";
      });

      function renderAtt() {
        var box = root.querySelector("#pfAtt");
        box.innerHTML = form.attachments.length
          ? form.attachments.map(function (f, i) {
            return '<span class="pf-chip"><span>' + D.esc(f.name) + '</span><span class="x" data-ai="' + i + '">✕</span></span>';
          }).join("")
          : '<span class="hint">暂未上传附件</span>';
        box.querySelectorAll("[data-ai]").forEach(function (x) {
          x.addEventListener("click", function () {
            form.attachments.splice(+x.dataset.ai, 1);
            renderAtt();
          });
        });
      }
      renderAtt();
      root.querySelector("#pfFile").addEventListener("change", function (e) {
        Array.prototype.slice.call(e.target.files || []).forEach(function (f) {
          form.attachments.push({ name: f.name, size: f.size, type: f.type });
        });
        e.target.value = "";
        renderAtt();
      });

      function collect() {
        var mrb = root.querySelector('input[name="pfMulti"]:checked');
        form.multiProject = mrb ? mrb.value : "否";
        form.name = root.querySelector("#pfName").value.trim();
        form.supplier = root.querySelector("#pfSupplier").value.trim();
        form.projectName = root.querySelector("#pfProject").value.trim();
        form.projectContract = root.querySelector("#pfProjectContract").value || "";
        form.signDate = root.querySelector("#pfSignDate").value;
        form.partyB = root.querySelector("#pfPartyB").value;
        form.type = root.querySelector("#pfType").value;
        form.invoiceType = root.querySelector("#pfInvoice").value;
        form.settleType = root.querySelector("#pfSettle").value;
        form.taxRate = root.querySelector("#pfTax").value;
        form.remark = root.querySelector("#pfRemark").value;
        form.details.forEach(function (r) {
          if (!String(r.product || "").trim()) r.product = "未命名产品";
          if (r.qty === "" || r.qty === undefined) r.qty = 0;
          if (r.price === "" || r.price === undefined) r.price = 0;
          if (form.multiProject !== "是") r.allocations = [];
        });
        return form;
      }
      function validate() {
        var f = collect();
        if (!f.name) { CJ.toast("请填写采购合同名称"); return false; }
        if (!f.supplier) { CJ.toast("请选择供应商"); return false; }
        if (!f.signDate) { CJ.toast("请选择合同签订日期"); return false; }
        if (!f.details.length) { CJ.toast("请至少添加一行采购明细"); return false; }
        if (f.details.some(function (r) { return Number(r.qty) <= 0 || Number(r.price) <= 0; })) {
          CJ.toast("采购明细的数量和单价必须大于 0"); return false;
        }
        var overIdx = -1;
        if (f.multiProject === "是") f.details.forEach(function (r, i) {
          if (overIdx >= 0) return;
          var s = D.allocSum(r);
          if (s.qty > Number(r.qty || 0) + 0.0005 || s.amount > Number(r.amount || 0) + 0.005) overIdx = i;
        });
        if (overIdx >= 0) {
          CJ.toast("第 " + (overIdx + 1) + " 行项目分摊超过明细数量或金额，请重新分摊");
          return false;
        }
        return true;
      }
      function persist(submitAfter) {
        if (!validate()) return;
        var c;
        if (mode === "edit" && old) {
          c = collect();
          c.no = old.no;
          c.creator = old.creator;
          c.createdAt = old.createdAt;
          c.status = old.status === "已驳回" ? "已驳回" : "草稿";
          c.auditor = old.auditor;
          c.remind = old.remind; c.remindCycle = old.remindCycle; c.remindDate = old.remindDate;
          c.approvals = old.approvals.slice();
          c.payments = old.payments || [];
          c.invoices = old.invoices || [];
          c.attachments = form.attachments;
          c.logs = (old.logs || []).slice();
          D.log(c, "修改合同", "编辑采购合同基础信息与明细");
        } else {
          c = collect();
          c.no = D.nextNo();
          c.creator = "王春海";
          c.createdAt = D.now();
          c.status = "草稿";
          c.source = "手动创建";
          c.paid = 0; c.payments = []; c.invoices = [];
          c.attachments = form.attachments;
          D.initFlow(c);
        }
        D.recalc(c);
        D.update(c);
        close();
        CJ.toast(mode === "edit" ? "采购合同已保存" : "采购合同 " + c.no + " 已保存");
        if (submitAfter) submit(c.no, true);
        if (typeof after === "function") after(c);
      }
      root.querySelector("#pfSave").addEventListener("click", function () { persist(false); });
      var ss = root.querySelector("#pfSaveSubmit");
      if (ss) ss.addEventListener("click", function () { persist(true); });

      renderHead();
      renderRows();
      /* 演示/截图入口：?new=1&alloc=1 或 ?edit=单号&alloc=1 直接打开项目分摊弹窗 */
      if (demoAlloc) {
        if (!form.details.length) {
          var p0 = D.PRODUCTS[2];
          form.details.push(D.calcRow({
            product: p0.name, brand: p0.brand, spec: p0.spec, source: "采购", unit: p0.unit,
            qty: 12, price: p0.price, taxRate: p0.taxRate, note: "", allocations: []
          }));
        }
        form.multiProject = "是";
        root.querySelectorAll('input[name="pfMulti"]').forEach(function (rb) { rb.checked = (rb.value === "是"); });
        selRow = 0;
        renderHead();
        renderRows();
        setTimeout(function () { openAlloc(0); }, 80);
      }
    }
  }

  function submit(no, silent) {
    var c = D.find(no);
    if (!c) return false;
    if (c.status !== "草稿" && c.status !== "已驳回") { if (!silent) CJ.toast("仅草稿或已驳回的合同可提交审批"); return false; }
    c.status = "已提交审核";
    c.approvals = (c.approvals || []).filter(function (a) { return a.node !== "提交申请" && a.node !== "采购部负责人审批" && a.node !== "总经理审批" && a.node !== "流程结束"; });
    c.approvals.push({ node: "提交申请", user: c.creator, result: "提交", time: D.now(), note: "提交至采购部负责人" });
    c.auditor = "刘楚攀";
    D.log(c, "提交审批", "提交至采购部负责人");
    D.update(c);
    if (!silent) CJ.toast("已提交审批，等待采购部负责人处理");
    return true;
  }

  function withdraw(no) {
    var c = D.find(no);
    if (!c) return;
    if (c.status !== "已提交审核" && c.status !== "审核中") { CJ.toast("当前状态不可撤回"); return; }
    c.status = "草稿";
    c.approvals = (c.approvals || []).filter(function (a) { return a.node !== "提交申请" && a.node !== "采购部负责人审批" && a.node !== "总经理审批"; });
    c.auditor = "-";
    D.log(c, "撤回审批", "发起人撤回审批");
    D.update(c);
    CJ.toast("已撤回，可继续编辑后重新提交");
  }

  function approve(no, pass, note) {
    var c = D.find(no);
    if (!c) return;
    if (c.status !== "已提交审核" && c.status !== "审核中") { CJ.toast("当前状态无需审批"); return; }
    if (c.status === "已提交审核") {
      c.approvals.push({ node: "采购部负责人审批", user: "刘楚攀", result: pass ? "通过" : "驳回", time: D.now(), note: note || (pass ? "采购内容与比价结果一致" : "审批驳回") });
      if (pass) { c.status = "审核中"; c.auditor = "王春海"; }
      else { c.status = "已驳回"; c.auditor = "刘楚攀"; }
    } else {
      c.approvals.push({ node: "总经理审批", user: "王春海", result: pass ? "通过" : "驳回", time: D.now(), note: note || (pass ? "同意" : "审批驳回") });
      if (pass) {
        c.status = "已完成";
        c.approvals.push({ node: "流程结束", user: "系统", result: "完成", time: D.now(), note: "审批完成，合同生效" });
      } else { c.status = "已驳回"; }
      c.auditor = "王春海";
    }
    D.log(c, pass ? "审批通过" : "审批驳回", note || "");
    D.update(c);
    CJ.toast(pass ? "审批已通过" : "已驳回，发起人可修改后重新提交");
  }

  window.CJPCF = {
    openForm: openForm,
    supplierPicker: supplierPicker,
    projectPicker: projectPicker,
    submit: submit,
    withdraw: withdraw,
    approve: approve
  };
})();
