/* =============================================================
   支出合同 · 新增/编辑表单、乙方与项目查询、提交与审批动作
   页面内调用 CJECF.openForm('new'|'edit', no, afterSave)
   ============================================================= */
(function () {
  "use strict";
  var D = window.CJEC;

  function h(v) { return String(v === null || v === undefined ? "" : v).replace(/"/g, "&quot;"); }

  function partyBPicker(cb) {
    var list = D.PARTY_BS.slice();
    CJ.openModal({
      title: "乙方查询",
      width: "min(820px,94vw)",
      html: '<div class="search-box" style="margin-bottom:10px"><input id="ebKw" placeholder="输入乙方名称 / 编码 / 联系人"></div>' +
        '<div class="pick-list" id="ebList" style="max-height:420px;overflow:auto"></div>',
      footer: '<button class="btn" data-close="1">取消</button>',
      onMount: function (root, close) {
        function render() {
          var kw = root.querySelector("#ebKw").value.trim();
          var arr = list.filter(function (s) { return !kw || s.name.indexOf(kw) > -1 || s.code.indexOf(kw) > -1 || s.contact.indexOf(kw) > -1; });
          root.querySelector("#ebList").innerHTML = arr.length ? arr.map(function (s, i) {
            return '<div class="pick-row" data-i="' + i + '"><div><div class="pname">' + D.esc(s.name) + "</div>" +
              '<div class="pmeta">' + s.code + " · " + D.esc(s.contact) + " · " + s.phone + "</div></div>" +
              '<span class="pmoney">' + D.esc(s.kind) + "</span></div>";
          }).join("") : '<div class="pp-empty">未找到匹配单位</div>';
          root.querySelectorAll("#ebList .pick-row").forEach(function (row) {
            row.addEventListener("click", function () { var s = arr[+row.dataset.i]; close(); cb(s); });
          });
        }
        root.querySelector("#ebKw").addEventListener("input", render);
        render();
      }
    });
  }

  function projectPicker(cb) {
    CJ.openModal({
      title: "项目查询",
      width: "min(860px,94vw)",
      html: '<div class="search-box" style="margin-bottom:10px"><input id="epKw" placeholder="输入项目名称 / 编号"></div>' +
        '<div class="pick-list" id="epList" style="max-height:420px;overflow:auto"></div>',
      footer: '<button class="btn" data-close="1">取消</button>',
      onMount: function (root, close) {
        function render() {
          var kw = root.querySelector("#epKw").value.trim();
          var arr = D.PROJECTS.filter(function (p) { return !kw || p.name.indexOf(kw) > -1 || p.code.indexOf(kw) > -1; });
          root.querySelector("#epList").innerHTML = arr.length ? arr.map(function (p, i) {
            return '<div class="pick-row" data-i="' + i + '"><div><div class="pname">' + D.esc(p.name) + "</div>" +
              '<div class="pmeta">' + p.code + " · " + D.esc(p.owner) + " · " + D.esc(p.company) + "</div></div>" +
              '<span class="pmoney">' + D.esc(p.contract) + "</span></div>";
          }).join("") : '<div class="pp-empty">未找到匹配项目</div>';
          root.querySelectorAll("#epList .pick-row").forEach(function (row) {
            row.addEventListener("click", function () { var p = arr[+row.dataset.i]; close(); cb(p); });
          });
        }
        root.querySelector("#epKw").addEventListener("input", render);
        render();
      }
    });
  }

  function projectMultiPicker(chosenNames, cb) {
    var chosen = {};
    chosenNames.forEach(function (n) { chosen[n] = true; });
    CJ.openModal({
      title: "选择项目（可多选）",
      width: "min(820px,94vw)",
      html: '<div class="mp-bar"><input id="empKw" placeholder="输入项目名称 / 项目编号 / 项目合同搜索"><span class="hint" id="empCnt"></span></div>' +
        '<div class="pick-list mp-list" id="empList"></div>',
      footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" id="empOk">确定</button>',
      onMount: function (root, close) {
        var kwEl = root.querySelector("#empKw"), listEl = root.querySelector("#empList"), cntEl = root.querySelector("#empCnt");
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
        root.querySelector("#empOk").addEventListener("click", function () {
          var names = picked();
          if (!names.length) { CJ.toast("请至少选择一个项目"); return; }
          close();
          cb(D.PROJECTS.filter(function (p) { return chosen[p.name]; }));
        });
      }
    });
  }

  function planRow(r, i, amount) {
    var amt = r.ratio ? Math.round(Number(r.ratio) / 100 * amount * 100) / 100 : Number(r.amount || 0);
    return '<tr data-row="' + i + '">' +
      '<td class="center">' + (i + 1) + "</td>" +
      '<td><input data-i="' + i + '" data-k="phase" value="' + h(r.phase) + '"></td>' +
      '<td><input data-i="' + i + '" data-k="condition" value="' + h(r.condition) + '"></td>' +
      '<td><input class="num" data-i="' + i + '" data-k="ratio" value="' + h(r.ratio) + '"></td>' +
      '<td class="right" data-cell="amount">' + D.money(amt) + "</td>" +
      '<td><input type="date" data-i="' + i + '" data-k="date" value="' + h(r.date) + '"></td>' +
      '<td><span class="lnk danger" data-del="' + i + '">删除</span></td>' +
      "</tr>";
  }

  function openForm(mode, no, after) {
    var old = no ? D.find(no) : null;
    var form = {
      type: old ? old.type : "劳务合同",
      name: old ? old.name : "",
      partyA: old ? old.partyA : "湖南郴江电力科技有限公司",
      partyB: old ? old.partyB : "",
      projectName: old ? old.projectName : "",
      projectCode: old ? old.projectCode : "",
      projectContract: old ? old.projectContract : "",
      multiProject: old ? (old.multiProject === "是" ? "是" : "否") : "否",
      projects: old ? (old.multiProject === "是" && old.projects && old.projects.length
        ? D.clone(old.projects)
        : (old.projectName ? [{ name: old.projectName, code: old.projectCode || "", contract: old.projectContract || "" }] : [])) : [],
      signDate: old ? old.signDate : D.today(),
      settleType: old ? old.settleType : "按进度结算",
      invoiceType: old ? old.invoiceType : "专用发票",
      taxRate: old ? old.taxRate : "3%",
      amount: old ? old.amount : 0,
      remark: old ? old.remark : "",
      attachments: old ? (old.attachments || []).slice() : [],
      paymentPlan: old ? D.clone(old.paymentPlan || []) : []
    };
    if (!form.paymentPlan.length) form.paymentPlan = [
      { phase: "第1期", condition: "合同签订后 7 日内", ratio: 30, date: form.signDate, status: "待付款" },
      { phase: "第2期", condition: "形象进度 50%", ratio: 40, date: form.signDate, status: "待付款" },
      { phase: "第3期", condition: "验收合格后 15 日内", ratio: 30, date: form.signDate, status: "待付款" }
    ];

    CJ.openModal({
      title: mode === "new" ? "新增支出合同" : "编辑支出合同 · " + old.no,
      width: "min(1080px,96vw)",
      html: '<div class="ef">' +
        '<div class="ef-sec"><div class="ef-t">基础信息</div><div class="form-grid">' +
        '<div class="field"><label>合同类型<i>*</i></label><select id="efType">' + D.TYPES.map(function (t) { return '<option' + (t === form.type ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>系统编号</label><input id="efNo" readonly class="ro" value="' + (old ? old.no : "保存后按合同类型自动生成") + '"></div>' +
        '<div class="field"><label>合同名称<i>*</i></label><input id="efName" value="' + h(form.name) + '" placeholder="请输入合同名称" maxlength="80"></div>' +
        '<div class="field"><label>甲方<i>*</i></label><select id="efPartyA">' + D.PARTY_AS.map(function (p) { return '<option' + (p === form.partyA ? " selected" : "") + ">" + p + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>乙方<i>*</i></label><div class="ef-pick"><input id="efPartyB" value="' + h(form.partyB) + '" readonly placeholder="请点击查询选择乙方"><button class="btn btn-sm" id="efPartyBBtn">乙方查询</button></div></div>' +
        '<div class="field"><label>签订日期<i>*</i></label><input type="date" id="efSignDate" value="' + form.signDate + '"></div>' +
        '<div class="field"><label>多项目分摊<i>*</i></label><div class="radio-row">' +
        '<label><input type="radio" name="efMulti" value="是"' + (form.multiProject === "是" ? " checked" : "") + '> 是</label>' +
        '<label><input type="radio" name="efMulti" value="否"' + (form.multiProject !== "是" ? " checked" : "") + '> 否</label>' +
        '<span class="hint">选“是”后，关联项目可多选</span></div></div>' +
        '<div class="field"><label>关联项目</label><div class="ef-pick"><input id="efProject" value="' + h(form.projectName) + '" readonly placeholder="请点击查询选择项目"><button class="btn btn-sm" id="efProjectBtn">项目查询</button></div></div>' +
        '<div class="field"><label>项目合同</label><select id="efProjectContract"><option value="">请先选择关联项目</option>' +
        (form.projectName ? '<option selected>' + D.esc(form.projectContract) + "</option>" : "") + "</select></div>" +
        '<div class="field"><label>结算方式<i>*</i></label><select id="efSettle">' + D.SETTLE_TYPES.map(function (t) { return '<option' + (t === form.settleType ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>发票类型<i>*</i></label><select id="efInvoice">' + D.INVOICE_TYPES.map(function (t) { return '<option' + (t === form.invoiceType ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>税率<i>*</i></label><select id="efTax">' + D.TAX_RATES.map(function (t) { return '<option' + (t === form.taxRate ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></div>" +
        '<div class="field"><label>合同金额（元）<i>*</i></label><input id="efAmount" class="money-input" value="' + h(form.amount) + '" placeholder="请输入合同金额"></div>' +
        '<div class="field span2"><label>备注</label><textarea id="efRemark" maxlength="1000" placeholder="请输入备注">' + D.esc(form.remark) + '</textarea></div>' +
        '<div class="field"><label>附件</label><div class="ef-att" id="efAtt"></div><div class="ef-att-act"><label class="ef-file">选择文件<input type="file" id="efFile" multiple hidden></label><span class="hint">合同扫描件、乙方资质、保险凭证等（原型仅记录文件名）</span></div></div>' +
        "</div></div>" +
        '<div class="ef-sec"><div class="ef-t">付款计划<span class="ef-tip">按比例拆分合同金额，用于登记付款与统计已付款</span></div>' +
        '<div class="ef-tools"><button class="btn btn-sm" id="efAddPlan">+ 新增期次</button>' +
        '<button class="btn btn-sm" id="efSplit">按 30/40/30 拆分</button><span class="spacer"></span>' +
        '<span class="hint" id="efRatioTip">比例合计 100%</span></div>' +
        '<div class="ef-table-wrap"><table class="ef-table"><colgroup><col style="width:52px"><col style="width:110px"><col><col style="width:90px"><col style="width:130px"><col style="width:150px"><col style="width:70px"></colgroup>' +
        '<thead><tr><th>期次</th><th>付款条件</th><th>比例（%）</th><th>金额（元）</th><th>计划付款日期</th><th>操作</th></tr></thead><tbody id="efBody"></tbody></table></div>' +
        "</div></div>",
      footer: '<button class="btn" data-close="1">取消</button>' +
        '<button class="btn" id="efSaveSubmit">保存并提交审批</button>' +
        '<button class="btn btn-primary" id="efSave">保存</button>',
      onMount: function (root, close) { bind(root, close); }
    });

    function bind(root, close) {
      var body = root.querySelector("#efBody");

      function amount() { return Number(root.querySelector("#efAmount").value || 0); }
      function renderPlan() {
        var amt = amount();
        body.innerHTML = form.paymentPlan.map(function (r, i) { return planRow(r, i, amt); }).join("");
        var total = form.paymentPlan.reduce(function (a, r) { return a + Number(r.ratio || 0); }, 0);
        root.querySelector("#efRatioTip").textContent = "比例合计 " + total + "%" + (total === 100 ? "" : "（建议调整为 100%）");
        body.querySelectorAll("input[data-k]").forEach(function (inp) {
          inp.addEventListener("input", function () {
            var i = +inp.dataset.i, k = inp.dataset.k;
            form.paymentPlan[i][k] = inp.value;
            if (k === "ratio") {
              var tr = body.querySelector('tr[data-row="' + i + '"]');
              tr.querySelector('[data-cell="amount"]').textContent = D.money(Math.round(Number(inp.value || 0) / 100 * amount() * 100) / 100);
              var total = form.paymentPlan.reduce(function (a, r) { return a + Number(r.ratio || 0); }, 0);
              root.querySelector("#efRatioTip").textContent = "比例合计 " + total + "%" + (total === 100 ? "" : "（建议调整为 100%）");
            }
          });
        });
        body.querySelectorAll("[data-del]").forEach(function (a) {
          a.addEventListener("click", function () { form.paymentPlan.splice(+a.dataset.del, 1); renderPlan(); });
        });
      }
      root.querySelector("#efAmount").addEventListener("input", renderPlan);
      root.querySelector("#efAddPlan").addEventListener("click", function () {
        form.paymentPlan.push({ phase: "第" + (form.paymentPlan.length + 1) + "期", condition: "", ratio: 0, date: form.signDate, status: "待付款" });
        renderPlan();
      });
      root.querySelector("#efSplit").addEventListener("click", function () {
        var ratios = form.paymentPlan.length === 3 ? [30, 40, 30] : null;
        if (!ratios) { CJ.toast("当前期次数不是 3 期，请手工填写比例"); return; }
        form.paymentPlan.forEach(function (p, i) { p.ratio = ratios[i]; });
        renderPlan();
      });
      root.querySelector("#efPartyBBtn").addEventListener("click", function () {
        partyBPicker(function (s) {
          form.partyB = s.name;
          root.querySelector("#efPartyB").value = s.name;
        });
      });
      root.querySelector("#efProjectBtn").addEventListener("click", function () {
        if (form.multiProject === "是") {
          projectMultiPicker(form.projects.map(function (p) { return p.name; }), function (projs) {
            form.projects = projs.map(function (p) { return { name: p.name, code: p.code, contract: p.contract || "" }; });
            renderProjectUI();
          });
        } else {
          projectPicker(function (p) {
            form.projects = [{ name: p.name, code: p.code, contract: p.contract || "" }];
            form.projectName = p.name;
            form.projectCode = p.code;
            form.projectContract = p.contract;
            renderProjectUI();
          });
        }
      });

      function renderProjectUI() {
        var multi = form.multiProject === "是";
        var pl = form.projects || [];
        var inp = root.querySelector("#efProject"), btn = root.querySelector("#efProjectBtn"), sel = root.querySelector("#efProjectContract");
        btn.textContent = multi ? "选择项目（多选）" : "项目查询";
        inp.placeholder = multi ? "请点击查询选择项目（可多选）" : "请点击查询选择项目";
        if (multi) {
          inp.value = pl.length ? (pl.length === 1 ? pl[0].name : "多项目（" + pl.length + "）") : "";
          inp.title = pl.map(function (p) { return p.name; }).join("、");
        } else {
          inp.value = pl.length ? pl[0].name : "";
          inp.title = "";
        }
        var contracts = [];
        pl.forEach(function (p) { if (p.contract && contracts.indexOf(p.contract) < 0) contracts.push(p.contract); });
        if (!contracts.length) {
          sel.innerHTML = '<option value="">请先选择关联项目</option>';
          sel.title = "";
        } else if (contracts.length === 1) {
          sel.innerHTML = '<option value="' + h(contracts[0]) + '" selected>' + D.esc(contracts[0]) + "</option>";
          sel.title = "";
        } else {
          sel.innerHTML = '<option value="__multi__" selected>多项目合同（' + contracts.length + ' 份）</option>';
          sel.title = contracts.join("、");
        }
      }
      renderProjectUI();

      root.querySelectorAll('input[name="efMulti"]').forEach(function (rb) {
        rb.addEventListener("change", function () {
          if (!this.checked) return;
          var val = this.value;
          if (val === form.multiProject) return;
          if (val === "否" && form.projects.length > 1) {
            var first = form.projects[0];
            form.projects = [first];
            form.projectName = first.name;
            form.projectCode = first.code || "";
            form.projectContract = first.contract || "";
            form.multiProject = "否";
            root.querySelectorAll('input[name="efMulti"]').forEach(function (x) { x.checked = (x.value === "否"); });
            renderProjectUI();
            CJ.toast("已关闭多项目分摊，关联项目仅保留第一个：" + first.name);
            return;
          }
          form.multiProject = val;
          if (val === "是" && !form.projects.length && form.projectName) {
            form.projects = [{ name: form.projectName, code: form.projectCode || "", contract: form.projectContract || "" }];
          }
          root.querySelectorAll('input[name="efMulti"]').forEach(function (x) { x.checked = (x.value === val); });
          renderProjectUI();
          CJ.toast(val === "是" ? "已开启多项目分摊，点击「选择项目（多选）」可关联多个项目" : "已关闭多项目分摊");
        });
      });

      function renderAtt() {
        var box = root.querySelector("#efAtt");
        box.innerHTML = form.attachments.length ? form.attachments.map(function (f, i) {
          return '<span class="ef-chip"><span>' + D.esc(f.name) + '</span><span class="x" data-ai="' + i + '">✕</span></span>';
        }).join("") : '<span class="hint">暂未上传附件</span>';
        box.querySelectorAll("[data-ai]").forEach(function (x) {
          x.addEventListener("click", function () { form.attachments.splice(+x.dataset.ai, 1); renderAtt(); });
        });
      }
      renderAtt();
      root.querySelector("#efFile").addEventListener("change", function (e) {
        Array.prototype.slice.call(e.target.files || []).forEach(function (f) {
          form.attachments.push({ name: f.name, size: f.size, type: f.type });
        });
        e.target.value = "";
        renderAtt();
      });

      function collect() {
        var mrb = root.querySelector('input[name="efMulti"]:checked');
        form.multiProject = mrb ? mrb.value : "否";
        form.type = root.querySelector("#efType").value;
        form.name = root.querySelector("#efName").value.trim();
        form.partyA = root.querySelector("#efPartyA").value;
        form.partyB = root.querySelector("#efPartyB").value.trim();
        if (form.multiProject === "是") {
          var pl = form.projects || [];
          form.projectName = pl.length ? pl[0].name : "";
          form.projectCode = pl.length ? (pl[0].code || "") : "";
          form.projectContract = pl.length ? (pl[0].contract || "") : "";
        } else {
          form.projectName = root.querySelector("#efProject").value.trim();
          var pc = root.querySelector("#efProjectContract").value || "";
          if (pc === "__multi__") pc = "";
          form.projectContract = pc;
          form.projects = form.projectName ? [{ name: form.projectName, code: form.projectCode || "", contract: form.projectContract }] : [];
        }
        form.signDate = root.querySelector("#efSignDate").value;
        form.settleType = root.querySelector("#efSettle").value;
        form.invoiceType = root.querySelector("#efInvoice").value;
        form.taxRate = root.querySelector("#efTax").value;
        form.amount = Number(root.querySelector("#efAmount").value || 0);
        form.remark = root.querySelector("#efRemark").value;
        return form;
      }
      function validate() {
        collect();
        if (!form.name) { CJ.toast("请填写合同名称"); return false; }
        if (!form.partyB) { CJ.toast("请选择乙方"); return false; }
        if (form.multiProject === "是" && !(form.projects && form.projects.length)) { CJ.toast("多项目分摊需至少选择一个关联项目"); return false; }
        if (!form.signDate) { CJ.toast("请选择签订日期"); return false; }
        if (!(form.amount > 0)) { CJ.toast("合同金额必须大于 0"); return false; }
        var ratio = form.paymentPlan.reduce(function (a, r) { return a + Number(r.ratio || 0); }, 0);
        if (form.paymentPlan.length && Math.abs(ratio - 100) > 0.01) { CJ.toast("付款计划比例合计应为 100%，当前为 " + ratio + "%"); return false; }
        return true;
      }
      function persist(submitAfter) {
        if (!validate()) return;
        var c = collect(), saved;
        var plan = form.paymentPlan.map(function (p) {
          return { phase: p.phase, condition: p.condition, ratio: Number(p.ratio || 0), amount: Math.round(Number(p.ratio || 0) / 100 * form.amount * 100) / 100, date: p.date, status: p.status || "待付款" };
        });
        if (old) {
          saved = old;
          Object.keys(c).forEach(function (k) { saved[k] = c[k]; });
          saved.paymentPlan = plan;
          saved.attachments = form.attachments;
          if (saved.status === "已驳回") { saved.status = "草稿"; saved.rejectBy = ""; }
          D.log(saved, "修改合同", "编辑支出合同基础信息与付款计划");
        } else {
          saved = c;
          saved.no = D.nextNo(c.type);
          saved.creator = "王春海";
          saved.createdAt = D.now();
          saved.status = "草稿";
          saved.auditStep = "项目经理";
          saved.paymentPlan = plan;
          saved.attachments = form.attachments;
          saved.paid = 0; saved.invoices = []; saved.payments = [];
          D.initFlow(saved);
        }
        D.recalc(saved);
        D.update(saved);
        close();
        CJ.toast(old ? "支出合同已保存" : "支出合同 " + saved.no + " 已保存");
        if (submitAfter) submit(saved.no, true);
        if (typeof after === "function") after(saved);
      }
      root.querySelector("#efSave").addEventListener("click", function () { persist(false); });
      root.querySelector("#efSaveSubmit").addEventListener("click", function () { persist(true); });
      renderPlan();
    }
  }

  function submit(no, silent) {
    var c = D.find(no);
    if (!c) return false;
    if (c.status !== "草稿" && c.status !== "已驳回") { if (!silent) CJ.toast("仅草稿或已驳回的合同可提交审批"); return false; }
    c.status = "审核中";
    c.auditStep = "项目经理";
    c.approvals = (c.approvals || []).filter(function (a) { return a.node === "创建合同"; });
    c.approvals.push({ node: "提交申请", user: c.creator, result: "提交", time: D.now(), note: "提交至项目经理审批" });
    c.rejectBy = "";
    D.log(c, "提交审批", "提交至项目经理审批");
    D.recalc(c);
    D.update(c);
    if (!silent) CJ.toast("已提交审批，等待项目经理处理");
    return true;
  }

  function withdraw(no) {
    var c = D.find(no);
    if (!c) return;
    if (c.status !== "审核中" || c.auditStep !== "项目经理") { CJ.toast("仅项目经理审批前的合同可撤回"); return; }
    c.status = "草稿";
    c.approvals = (c.approvals || []).filter(function (a) { return a.node === "创建合同"; });
    D.log(c, "撤回审批", "发起人撤回审批");
    D.recalc(c);
    D.update(c);
    CJ.toast("已撤回，可继续编辑后重新提交");
  }

  function approve(no, pass, note) {
    var c = D.find(no);
    if (!c) return;
    if (c.status !== "审核中") { CJ.toast("当前状态无需审批"); return; }
    var step = c.auditStep === "项目经理" ? "项目经理审批" : "总经理审批";
    var user = c.auditStep === "项目经理" ? "张君彦" : "刘楚攀";
    c.approvals.push({ node: step, user: user, result: pass ? "通过" : "驳回", time: D.now(), note: note || (pass ? "同意" : "审批驳回") });
    if (pass) {
      if (c.auditStep === "项目经理") { c.auditStep = "总经理"; }
      else {
        c.status = "已完成";
        c.approvals.push({ node: "流程结束", user: "系统", result: "完成", time: D.now(), note: "审批完成，合同生效" });
      }
    } else {
      c.status = "已驳回";
      c.rejectBy = user;
    }
    D.log(c, pass ? "审批通过" : "审批驳回", note || "");
    D.recalc(c);
    D.update(c);
    CJ.toast(pass ? "审批已通过" : "已驳回，发起人可修改后重新提交");
  }

  window.CJECF = { openForm: openForm, submit: submit, withdraw: withdraw, approve: approve, partyBPicker: partyBPicker, projectPicker: projectPicker };
})();
