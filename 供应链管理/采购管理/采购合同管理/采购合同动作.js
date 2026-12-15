/* =============================================================
   采购合同 · 提醒 / 审批后修改 / 作废 / 模拟审批 弹窗
   列表页与详情页共用，挂 window.CJPA
   ============================================================= */
(function () {
  "use strict";
  var D = window.CJPC;

  function remind(c, done) {
    var ways = c.remindWays || ['站内信'];
    CJ.openModal({
      title: '付款提醒 · ' + c.no,
      width: 'min(560px,94vw)',
      html: '<div class="form-grid" style="grid-template-columns:1fr 1fr">' +
        '<div class="field"><label>提醒周期</label><select id="rmCycle">' +
        ['每周', '每半月', '每月', '每季', '每半年', '自定义'].map(function (x) { return '<option' + (x === (c.remindCycle || '每周') ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label>首次提醒日期</label><input type="date" id="rmDate" value="' + (c.remindDate || D.today()) + '"></div>' +
        '<div class="field"><label>提前提醒天数</label><input type="number" id="rmDays" min="0" max="30" value="' + (c.remindDays || 3) + '"></div>' +
        '<div class="field"><label>接收人</label><input id="rmUser" value="' + D.esc(c.remindUser || (c.creator === '王春海' ? '王春海' : '王春海、' + c.creator)) + '"></div>' +
        '<div class="field span2"><label>提醒方式</label><div class="risk-pick" id="rmWays">' +
        ['站内信', '短信', '邮件'].map(function (x) { return '<span data-way="' + x + '" class="' + (ways.indexOf(x) > -1 ? 'on' : '') + '">' + x + '</span>'; }).join('') + '</div></div>' +
        '<div class="field span2"><label>提醒内容</label><textarea id="rmNote">' + D.esc(c.remindNote || ('采购合同 ' + c.no + ' 尚有未付款 ¥' + D.money(c.unpaid) + '，请及时安排付款。')) + '</textarea></div>' +
        '</div>',
      footer: '<button class="btn" data-close="1">取消</button>' +
        (c.remind ? '<button class="btn btn-danger" id="rmOff">取消提醒</button>' : '') +
        '<button class="btn btn-primary" id="rmSave">保存提醒</button>',
      onMount: function (root, close) {
        var pick = {};
        ways.forEach(function (w) { pick[w] = true; });
        root.querySelectorAll('[data-way]').forEach(function (sp) {
          sp.addEventListener('click', function () {
            var w = sp.dataset.way;
            pick[w] = !pick[w];
            sp.classList.toggle('on', !!pick[w]);
          });
        });
        var off = root.querySelector('#rmOff');
        if (off) off.addEventListener('click', function () {
          c.remind = false; c.remindCycle = '-'; c.remindDate = ''; c.remindWays = [];
          D.log(c, '取消提醒', '取消付款提醒设置');
          D.update(c); close(); CJ.toast('已取消提醒'); if (done) done();
        });
        root.querySelector('#rmSave').addEventListener('click', function () {
          c.remind = true;
          c.remindCycle = root.querySelector('#rmCycle').value;
          c.remindDate = root.querySelector('#rmDate').value;
          c.remindWays = Object.keys(pick).filter(function (k) { return pick[k]; });
          c.remindDays = Number(root.querySelector('#rmDays').value || 3);
          c.remindUser = root.querySelector('#rmUser').value;
          c.remindNote = root.querySelector('#rmNote').value;
          D.log(c, '设置付款提醒', c.remindCycle + '提醒，首次 ' + c.remindDate + '，方式：' + (c.remindWays.join('、') || '站内信'));
          D.update(c); close(); CJ.toast('提醒已保存，列表「是否提醒」已更新'); if (done) done();
        });
      }
    });
  }

  function after(c, done) {
    CJ.openModal({
      title: '审批后修改 · ' + c.no,
      width: 'min(620px,94vw)',
      html: '<div class="form-grid" style="grid-template-columns:1fr 1fr">' +
        '<div class="field"><label>合同名称</label><input value="' + D.esc(c.name) + '" readonly class="ro"></div>' +
        '<div class="field"><label>合同金额</label><input value="¥ ' + D.money(c.amount) + '" readonly class="ro money-input"></div>' +
        '<div class="field"><label>供应商</label><input value="' + D.esc(c.supplier) + '" readonly class="ro"></div>' +
        '<div class="field"><label>当前状态</label><input value="' + D.esc(c.status) + '" readonly class="ro"></div>' +
        '<div class="field span2"><label>变更类型<i>*</i></label><select id="afType"><option>合同金额调整</option><option>付款条件变更</option><option>供应商主体变更</option><option>合同标的变更</option><option>其他</option></select></div>' +
        '<div class="field span2"><label>变更说明<i>*</i></label><textarea id="afNote" placeholder="请说明变更原因、变更前后内容，审批通过后留档"></textarea></div>' +
        '<div class="field span2"><label>附件</label><div class="pf-att"><span class="hint">补充协议、变更审批单等（原型仅记录文件名）</span></div></div>' +
        '</div>',
      footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-primary" id="afSave">提交变更备案</button>',
      onMount: function (root, close) {
        root.querySelector('#afSave').addEventListener('click', function () {
          var note = root.querySelector('#afNote').value.trim();
          if (!note) { CJ.toast('请填写变更说明'); return; }
          var type = root.querySelector('#afType').value;
          c.afterApprovalChanges = (c.afterApprovalChanges || []).concat([{ type: type, note: note, time: D.now(), user: '王春海' }]);
          D.log(c, '审批后修改', type + '：' + note);
          D.update(c); close(); CJ.toast('变更说明已备案'); if (done) done();
        });
      }
    });
  }

  function voidContract(c, done) {
    CJ.openModal({
      title: '作废采购合同 · ' + c.no,
      width: 'min(560px,94vw)',
      html: '<div class="form-grid" style="grid-template-columns:1fr">' +
        '<div class="field"><label>作废原因<i>*</i></label><select id="vdReason"><option>供应商无法供货</option><option>项目取消 / 需求变更</option><option>重复录入</option><option>金额或条款错误</option><option>其他</option></select></div>' +
        '<div class="field"><label>补充说明</label><textarea id="vdNote" placeholder="请填写作废说明，操作记录将写入合同日志"></textarea></div>' +
        '<div class="field"><span class="hint">作废后合同状态变为「已作废」，仍可查看与追溯审批流程，不可再次提交。</span></div>' +
        '</div>',
      footer: '<button class="btn" data-close="1">取消</button><button class="btn btn-danger" id="vdOk">确认作废</button>',
      onMount: function (root, close) {
        root.querySelector('#vdOk').addEventListener('click', function () {
          c.status = '已作废';
          c.voidBy = '王春海';
          c.voidTime = D.now();
          c.voidReason = root.querySelector('#vdReason').value + (root.querySelector('#vdNote').value ? '：' + root.querySelector('#vdNote').value : '');
          c.approvals = (c.approvals || []).concat([{ node: '总经理审批', user: '王春海', result: '作废', time: c.voidTime, note: c.voidReason }]);
          D.log(c, '作废合同', c.voidReason);
          D.update(c); close(); CJ.toast('合同已作废'); if (done) done();
        });
      }
    });
  }

  function approveDialog(c, done) {
    var first = c.status === '已提交审核';
    CJ.openModal({
      title: '审批处理 · ' + c.no,
      width: 'min(560px,94vw)',
      html: '<div class="form-grid" style="grid-template-columns:1fr">' +
        '<div class="field"><label>当前节点</label><input readonly class="ro" value="' + (first ? '采购部负责人审批（刘楚攀）' : '总经理审批（王春海）') + '"></div>' +
        '<div class="field"><label>审批意见</label><textarea id="apNote" placeholder="通过可填「同意」，驳回必须填写驳回原因"></textarea></div>' +
        '<div class="field"><span class="hint">原型演示按钮：正式环境由流程中心回传审批结果，不需要手工通过。</span></div>' +
        '</div>',
      footer: '<button class="btn" data-close="1">取消</button>' +
        '<button class="btn btn-danger" id="apNo">驳回</button>' +
        '<button class="btn btn-primary" id="apYes">审批通过</button>',
      onMount: function (root, close) {
        root.querySelector('#apYes').addEventListener('click', function () {
          CJPCF.approve(c.no, true, root.querySelector('#apNote').value.trim());
          close(); if (done) done();
        });
        root.querySelector('#apNo').addEventListener('click', function () {
          var note = root.querySelector('#apNote').value.trim();
          if (!note) { CJ.toast('驳回时请填写审批意见'); return; }
          CJPCF.approve(c.no, false, note);
          close(); if (done) done();
        });
      }
    });
  }

  window.CJPA = { remind: remind, after: after, voidContract: voidContract, approveDialog: approveDialog };
})();
