/* softmax 的三步：draggable scores → exp → normalised probabilities, with the chapter's toy numbers (课件外).
 * Probabilities from js/core/prob.js softmax. */
(function (root) {
  'use strict';
  const C = root.CS224N;
  const { h, slider } = C.dom;
  const P = C.core.prob;

  const WORDS = ['banking', 'crises', 'problems', 'the', 'zebra'];
  const START = [1.5, 1.1, 0.6, 0.05, -0.85];
  const f = (v, d) => (Math.round(v * Math.pow(10, d)) / Math.pow(10, d) || 0).toFixed(d).replace('-', '−');

  function mount(el) {
    const s = START.slice();
    const sliders = WORDS.map((w, i) => slider(w, { min: -3, max: 3, step: 0.05, value: s[i], format: (v) => f(v, 2), onInput: (v) => { s[i] = v; render(); } }));
    const cols = ['① 点积得分', '② 取 exp（最大条占满格）', '③ 除以总和得概率（满格为 1）'].map((t) => h('div.sm-col', h('div.sm-head', t), h('div.sm-bars')));
    const foot = h('p.viz-note');
    el.append(h('p.viz-note', '设中心词为 into，这里只对五个候选上下文词做归一化。初始值沿用上表的五个示例点积（课件外），你可以拖动滑块观察变化。'), h('div.sm-sliders', sliders), h('div.sm-cols', cols), foot);

    // Keep each bar mounted as its value changes so the transition between states is visible.
    function makeBars(column, signed, type) {
      const box = column.querySelector('.sm-bars');
      return WORDS.map((word) => {
        const bar = h('span.sm-bar' + type);
        const value = h('span.sm-val');
        box.append(h('div.sm-row', h('span.sm-word', word), h('span.sm-track' + (signed ? '.signed' : ''), bar), value));
        return { bar, value };
      });
    }
    const scores = makeBars(cols[0], true, '');
    const exponentials = makeBars(cols[1], false, '.exp');
    const probabilities = makeBars(cols[2], false, '.prob');
    function update(rows, values, scale, signed, digits) {
      rows.forEach(({ bar, value }, i) => {
        const v = values[i], negative = signed && v < 0;
        bar.classList.toggle('neg', negative);
        bar.style.left = negative ? 'auto' : signed ? '50%' : '0';
        bar.style.right = negative ? '50%' : 'auto';
        bar.style.width = Math.min(100, Math.abs(v) / scale * (signed ? 50 : 100)) + '%';
        value.textContent = f(v, digits);
      });
    }
    function render() {
      const ex = s.map(Math.exp), total = ex.reduce((a, b) => a + b, 0), p = P.softmax(s);
      update(scores, s, 3, true, 2);
      update(exponentials, ex, Math.max(...ex), false, 3);
      update(probabilities, p, 1, false, 3);
      const maxScore = Math.max(...s), winners = WORDS.filter((_, i) => s[i] === maxScore);
      foot.textContent = 'exp 总和 = ' + f(total, 3) + '，概率总和 = ' + f(p.reduce((a, b) => a + b, 0), 3) + '。' +
        winners.join('、') + (winners.length > 1 ? ' 并列最高' : ' 的概率最高') + '（' + f(Math.max(...p), 3) + '）；分数最低项仍有 ' + f(Math.min(...p), 3) + '。';
    }
    render();
  }

  C.viz.register('softmax', { title: 'softmax 三步拆解', mount });
})(window);
