/* =============================================================
   支出合同 · 登记付款 / 模拟审批 / 作废 弹窗
   列表页与详情页共用，挂 window.CJEA
   ============================================================= */
(function () {
  "use strict";
  var D = window.CJEC;

  function pay(c, done) {
    var unpaid = Math.max(0, Number(c.amount || 0) - Number(c.paid || 0));
    CJ.openModal({
      title: "登记付款 · " + c.no,
      width: "min(540px,94vw)",
      html: '<div class="form-grid" style="grid-template-columns:1fr 1fr">' +
        '<div class="field"><label>合同金额</label><input readonly class="ro" value="¥ ' + D.money(c.amount) + '"></div>' +
        '<div class="field"><label>未付款</label><input readonly class="ro money-input" value="¥ ' + D.money(unpaid) + '"></div>' +
        '<div class="field"><label>本次付款金额<i>*</i></label><input id="eaAmt" value="' + (unpaid > 0 ? unpaid : 0) + '"></div>' +
        '<div class="field"><label>付款日期<i>*</i></label><input type="date" id="eaDate" value="' + D.today() + '"></div>' +
        '<div class="field"><label>付款方式</label><select id="eaWay"><option>银行转账</option><option>承兑汇票</option><option>现金</option></select></div>' +
        '<div class="field"><label>付款单号</label><input id="eaNo" value="FK' + D.today().replace(/-/g, "") + '01"></div>' +
        '<div class="field span2"><label>付款说明</label><textarea id="eaNote" placeholder="如对应付款期次、发票号等"></textarea></div>' +
        "</div>",
      footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" id="eaOk">确认付款</button>',
      onMount: function (root, close) {
        root.querySelector("#eaOk").addEventListener("click", function () {
          var amt = Number(root.querySelector("#eaAmt").value || 0);
          if (amt <= 0) { CJ.toast("付款金额必须大于 0"); return; }
          if (amt > unpaid + 0.01) { CJ.toast("付款金额不能超过未付款 ¥" + D.money(unpaid)); return; }
          c.payments = (c.payments || []).concat([{ no: root.querySelector("#eaNo").value, amount: amt, date: root.querySelector("#eaDate").value, way: root.querySelector("#eaWay").value, status: "已付款" }]);
          c.paid = Math.round((Number(c.paid || 0) + amt) * 100) / 100;
          if (c.paymentPlan && c.paymentPlan.length) {
            var acc = 0;
            c.paymentPlan.forEach(function (p) {
              acc += Number(p.amount || 0);
              p.status = acc <= c.paid + 0.01 ? "已付款" : "待付款";
            });
          }
          D.log(c, "登记付款", "付款 ¥" + D.money(amt) + "，累计已付 ¥" + D.money(c.paid) + (root.querySelector("#eaNote").value ? "；" + root.querySelector("#eaNote").value : ""));
          D.recalc(c); D.update(c); close(); CJ.toast("付款已登记"); if (done) done();
        });
      }
    });
  }

  function approveDialog(c, done) {
    var step = c.auditStep === "项目经理" ? "项目经理审批（张君彦）" : "总经理审批（刘楚攀）";
    CJ.openModal({
      title: "审批处理 · " + c.no,
      width: "min(560px,94vw)",
      html: '<div class="form-grid" style="grid-template-columns:1fr">' +
        '<div class="field"><label>当前节点</label><input readonly class="ro" value="' + step + '"></div>' +
        '<div class="field"><label>审批意见</label><textarea id="eapNote" placeholder="通过可填「同意」，驳回必须填写驳回原因"></textarea></div>' +
        '<div class="field"><span class="hint">原型演示按钮：正式环境由流程中心回传审批结果。</span></div>' +
        "</div>",
      footer: '<button class="btn" data-close="1">取消</button>' +
        '<button class="btn btn-danger" id="eapNo">驳回</button>' +
        '<button class="btn btn-primary" id="eapYes">审批通过</button>',
      onMount: function (root, close) {
        root.querySelector("#eapYes").addEventListener("click", function () {
          CJECF.approve(c.no, true, root.querySelector("#eapNote").value.trim()); close(); if (done) done();
        });
        root.querySelector("#eapNo").addEventListener("click", function () {
          var note = root.querySelector("#eapNote").value.trim();
          if (!note) { CJ.toast("驳回时请填写审批意见"); return; }
          CJECF.approve(c.no, false, note); close(); if (done) done();
        });
      }
    });
  }

  function voidContract(c, done) {
    CJ.openModal({
      title: "作废支出合同 · " + c.no,
      width: "min(560px,94vw)",
      html: '<div class="form-grid" style="grid-template-columns:1fr">' +
        '<div class="field"><label>作废原因<i>*</i></label><select id="evReason"><option>乙方无法履约</option><option>项目取消 / 范围变更</option><option>重复录入</option><option>合同条款错误</option><option>其他</option></select></div>' +
        '<div class="field"><label>补充说明</label><textarea id="evNote" placeholder="请填写作废说明，将写入合同日志"></textarea></div>' +
        '<div class="field"><span class="hint">作废后状态变为「已作废」，仍可查看与追溯审批流程。</span></div>' +
        "</div>",
      footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-danger" id="evOk">确认作废</button>',
      onMount: function (root, close) {
        root.querySelector("#evOk").addEventListener("click", function () {
          c.status = "已作废";
          c.voidBy = "王春海";
          c.voidTime = D.now();
          c.voidReason = root.querySelector("#evReason").value + (root.querySelector("#evNote").value ? "：" + root.querySelector("#evNote").value : "");
          D.log(c, "作废合同", c.voidReason);
          D.recalc(c); D.update(c); close(); CJ.toast("合同已作废"); if (done) done();
        });
      }
    });
  }

  window.CJEA = { pay: pay, approveDialog: approveDialog, voidContract: voidContract };
})();
