/* 共现矩阵与 SVD：scan the L02 p31 corpus one centre word at a time, filling the window co-occurrence matrix;
 * when it is complete, plot each word's 2-D truncated-SVD coordinates (js/core/cooccur.js). */
(function (root) {
  'use strict';
  const C = root.CS224N;
  const { h, s, button, segmented } = C.dom;
  const CO = C.core.cooccur;

  const SENTS = ['I like deep learning .', 'I like NLP .', 'I enjoy flying .'].map((x) => x.split(' '));
  const VOCAB = ['I', 'like', 'enjoy', 'deep', 'learning', 'NLP', 'flying', '.'];
  const POS = [];
  SENTS.forEach((sent, si) => sent.forEach((_, t) => POS.push([si, t])));

  function mount(el) {
    let m = 1, done = 0, X, last = [];
    const sentEls = SENTS.map((sent) => h('div.cs-sent', sent.map((w) => h('span.cs-tok', w))));
    const cells = VOCAB.map(() => VOCAB.map(() => h('td.cs-cell')));
    const table = h('table.cs-table', h('thead', h('tr', h('th', ''), VOCAB.map((w) => h('th', w)))),
      h('tbody', VOCAB.map((w, i) => h('tr', h('th', w), cells[i]))));
    const status = h('p.viz-note'), plot = h('div.cs-plot');
    const win = segmented([{ value: 1, label: '窗口 1（课件）' }, { value: 2, label: '窗口 2' }], m, (v) => { m = v; reset(); }, '窗口范围');
    el.append(h('div.viz-row', win, button('扫一个窗口', () => step(1), 'primary'), button('全部数完', () => step(POS.length)), button('重来', reset)),
      h('div.cs-layout', h('div', sentEls, status), h('div.cs-tablewrap', table)), plot);

    function reset() { done = 0; X = VOCAB.map(() => VOCAB.map(() => 0)); last = []; render(); }
    function step(n) {
      for (let k = 0; k < n && done < POS.length; k++) {
        const [si, t] = POS[done++], sent = SENTS[si], c = VOCAB.indexOf(sent[t]);
        last = [];
        for (let j = -m; j <= m; j++) {
          if (j === 0 || t + j < 0 || t + j >= sent.length) continue;
          const o = VOCAB.indexOf(sent[t + j]);
          X[c][o] += 1; last.push([c, o]);
        }
      }
      if (done === POS.length) last = [];   // finished: nothing is “just added” any more
      render();
    }
    function render() {
      cells.forEach((row, i) => row.forEach((td, j) => {
        td.textContent = X[i][j];
        td.classList.toggle('nz', X[i][j] > 0);
        td.classList.toggle('new', last.some(([a, b]) => a === i && b === j));
      }));
      sentEls.forEach((se) => [...se.children].forEach((t) => t.className = 'cs-tok'));
      if (done > 0 && done < POS.length) {
        const [si, t] = POS[done - 1];
        const toks = sentEls[si].children;
        toks[t].classList.add('center');
        for (let j = -m; j <= m; j++) if (j && toks[t + j]) toks[t + j].classList.add('ctx');
      }
      status.textContent = done === 0 ? '尚未开始计数。' : done < POS.length
        ? '已扫描 ' + done + ' / ' + POS.length + ' 个中心词。高亮格子表示刚加过 1：行对应中心词，列对应窗口里的邻居。'
        : m === 1 && sameAsCore() ? '全部计数完成，结果与上方正文中的表格完全相同。' : '全部计数完成。调成窗口 2 后，每个中心词覆盖的邻居增加，矩阵里的非零项也随之变多。';
      drawPlot();
    }
    function sameAsCore() { return JSON.stringify(CO.cooccurrence(SENTS, 1, VOCAB).X) === JSON.stringify(X); }
    function drawPlot() {
      plot.innerHTML = '';
      if (done < POS.length) { plot.append(h('p.viz-note', '统计结束后，这里会用 SVD 把每个词对应的一行压缩到二维平面上展示。')); return; }
      const { reduced, sigma } = CO.truncatedSVD(X, 2);
      const W = 520, H = 300, P = 36;
      const xs = reduced.map((r) => r[0]), ys = reduced.map((r) => r[1]);
      const xmin = Math.min(0, ...xs), xmax = Math.max(0, ...xs);
      const ymin = Math.min(0, ...ys), ymax = Math.max(0, ...ys);
      // Both axes measure the same embedding units. Independently filling the two
      // sides of the SVG would change distances, angles and even nearest neighbours.
      const scale = Math.min((W - 2 * P) / (xmax - xmin), (H - 2 * P) / (ymax - ymin));
      const X_ = (v) => W / 2 + (v - (xmin + xmax) / 2) * scale;
      const Y_ = (v) => H / 2 - (v - (ymin + ymax) / 2) * scale;
      // each label tries above-right, below-right, above-left, below-left of its point, and takes the first spot
      // that covers neither an earlier label nor any other point
      const pts = reduced.map((r) => [X_(r[0]), Y_(r[1])]), boxes = [], labs = [];
      const hit = (b, c) => b[0] < c[2] && c[0] < b[2] && b[1] < c[3] && c[1] < b[3];
      reduced.forEach((r, i) => {
        const [px, py] = pts[i], w = VOCAB[i].length * 7.5 + 4;
        const cand = [[px + 8, py - 7, 'start'], [px + 8, py + 17, 'start'], [px - 8, py - 7, 'end'], [px - 8, py + 17, 'end']];
        const box = ([x, y, a]) => (a === 'start' ? [x, y - 12, x + w, y + 2] : [x - w, y - 12, x, y + 2]);
        const ok = (c) => !boxes.some((b) => hit(b, box(c))) && !pts.some((q, j) => j !== i && hit(box(c), [q[0] - 6, q[1] - 6, q[0] + 6, q[1] + 6]));
        const c = cand.find(ok) || cand[0];
        labs[i] = c; boxes.push(box(c));
      });
      const svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'viz-svg cs-svg', role: 'img', 'aria-label': 'SVD 降到两维后的词' },
        s('line', { x1: P, x2: W - P, y1: Y_(0), y2: Y_(0), class: 'cs-axis' }), s('line', { y1: P, y2: H - P, x1: X_(0), x2: X_(0), class: 'cs-axis' }),
        s('text', { x: W - P, y: Y_(0) - 6, class: 'cs-axname', 'text-anchor': 'end' }, '第 1 维'),
        s('text', { x: X_(0) + 6, y: P - 6, class: 'cs-axname' }, '第 2 维'),
        reduced.map((r, i) => s('g', s('title', VOCAB[i] + '：(' + r[0].toFixed(3) + ', ' + r[1].toFixed(3) + ')'),
          s('circle', { cx: pts[i][0], cy: pts[i][1], r: 5, class: 'cs-pt' }),
          s('text', { x: labs[i][0], y: labs[i][1], 'text-anchor': labs[i][2], class: 'cs-lab' }, VOCAB[i]))));
      plot.append(h('div.cs-plot-head', '用 SVD 将每一行压缩为二维（前两个奇异值 ' + sigma.map((v) => v.toFixed(3)).join('、') + '，奇异值的含义见下一节；鼠标悬停在点上可查看坐标）'), svg);
    }
    reset();
  }

  C.viz.register('cooccur-svd', { title: '共现矩阵与 SVD 降维', mount });
})(window);
