/* Used by site.check.js: an ordinary word must not hide the first technical use. */
'use strict';
const assert = require('node:assert/strict');

module.exports = function checkTermSenses(terms, firstUnexplainedUse) {
  const cases = [
    ['微调', '把权重稍微调整一点，再向右微调一步。', '进行全参数微调', 'fine-tuning'],
    ['微调', '只微调一个数。', '用新数据微调整个网络', 'fine-tuning'],
    ['平滑', '曲线平滑地上升。', '对计数做加法平滑', 'smoothing'],
    ['对齐', '让中间维度首尾对齐。', '查看源词与目标词的词对齐', 'alignment'],
    ['平滑', '采用更平滑的曲线。', '在计数中使用平滑可以避免零概率', 'smoothing'],
    ['微调', '向左微调一点。', '我们可以用微调来适应新任务', 'fine-tuning'],
    ['对齐', '中间维度对齐。', '用对齐来寻找源词对应关系', 'alignment'],
  ];
  for (const [term, ordinary, technical, english] of cases) {
    terms.begin('c0-3');
    assert.equal(terms.apply(ordinary).includes(english), false, ordinary);
    const glossed = technical.replace(term, term + '（' + english + '）');
    assert.equal(terms.apply(technical), glossed);
    terms.end();
    assert.equal(firstUnexplainedUse(ordinary, term), null);
    assert.equal(firstUnexplainedUse(ordinary + technical, term), technical);
    assert.equal(firstUnexplainedUse(technical + '，第 6.1 章会介绍。', term), null);
  }
  terms.begin('c2-2');
  assert.equal(terms.apply('使用标签平滑'), '使用标签平滑（label smoothing）');
  terms.end();
  assert.equal(firstUnexplainedUse('使用标签平滑', '平滑'), null);
  assert.equal(firstUnexplainedUse('反向传远后，梯度越来越小——这就是**梯度消失**。', '梯度消失'), null);
  assert.ok(firstUnexplainedUse('这就是**梯度消失**。', '梯度消失'));
};
