(function (C) {
  'use strict';
  const { h, s, slider, segmented, fmt } = C.dom;
  const { steps, table } = C.viz.lesson;
  const A = C.core.adaptation;

  function lora(el) {
    const copy = C.content.experimentCopy.lora;
    let rows = 16, cols = 16, rank = 2;
    const output = h('div');
    const setRows = slider(copy.rows, { min: 4, max: 32, step: 4, value: rows, onInput: (v) => { rows = v; draw(); } });
    const setCols = slider(copy.cols, { min: 4, max: 32, step: 4, value: cols, onInput: (v) => { cols = v; draw(); } });
    const setRank = slider(copy.rank, { min: 1, max: 16, step: 1, value: rank, onInput: (v) => { rank = v; draw(); } });
    el.append(h('div.viz-row', setRows, setCols, setRank), output, h('p.viz-note', copy.note));

    function matrix(svg, x, r, c, name, color) {
      const unit = 4, y = 102 - unit * r / 2, left = x - unit * c / 2;
      svg.append(s('rect', { x: left, y, width: c * unit, height: r * unit, fill: color }));
      const path = [];
      for (let row = 1; row < r; row++) path.push('M' + left + ' ' + (y + unit * row) + 'h' + (unit * c));
      for (let col = 1; col < c; col++) path.push('M' + (left + unit * col) + ' ' + y + 'v' + (unit * r));
      svg.append(s('path', { d: path.join(' '), stroke: 'var(--surface)', opacity: 0.75, 'stroke-width': 0.5 }),
        s('text', { x, y: 19, 'text-anchor': 'middle', fill: 'var(--text)' }, name),
        s('text', { x, y: 191, 'text-anchor': 'middle', fill: 'var(--text-2)' }, r + ' × ' + c));
    }
    function draw() {
      const max = Math.min(rows, cols);
      rank = Math.min(rank, max);
      setRank.input.max = max; setRank.set(rank);
      const counts = A.loraSizes(rows, cols, rank);
      const svg = s('svg', { class: 'viz-svg', viewBox: '0 0 650 205', role: 'img', 'aria-label': 'ΔW = αBA' });
      matrix(svg, 95, rows, cols, 'ΔW', 'var(--c-gray)');
      matrix(svg, 335, rows, rank, 'B', 'var(--c-blue)');
      matrix(svg, 550, rank, cols, 'A', 'var(--c-orange)');
      svg.append(s('text', { x: 210, y: 107, 'text-anchor': 'middle', fill: 'var(--text)' }, '= α'),
        s('text', { x: 440, y: 107, 'text-anchor': 'middle', fill: 'var(--text)' }, '×'));
      output.replaceChildren(svg, table([copy.full, copy.trainable, copy.ratio], [[
        rows + ' × ' + cols + ' = ' + counts.full,
        rank + ' × (' + rows + ' + ' + cols + ') = ' + counts.trainable,
        fmt(100 * counts.trainable / counts.full, 1) + '%',
      ]]));
    }
    draw();
  }

  function rag(el) {
    const copy = C.content.experimentCopy.rag;
    const queryVectors = [[1, 0], [0, 1]], passageVectors = [[0.95, 0.05], [0.08, 1], [0.5, 0.25], [0.25, 0.65]];
    let q = 0, k = 2, stage = 0;
    const panel = h('div.lesson-panel');
    el.append(segmented(copy.questions.map((label, value) => ({ value, label })), q,
      (i) => { q = i; show(stage); }, C.content.visuals.rag.title),
    slider(copy.k, { min: 1, max: 4, step: 1, value: k, onInput: (v) => { k = v; show(Math.max(2, stage)); } }));
    const show = steps(el, 4, (n) => {
      stage = n;
      const ranked = A.retrieve(queryVectors[q], passageVectors);
      const top = ranked.slice(0, k);
      const prompt = top.map(({ index }) => '[D' + (index + 1) + '] ' + copy.docs[index]).join('\n') +
        '\n\n' + copy.questions[q];
      const results = n > 0 ? ranked : passageVectors.map((vector, index) => ({ index }));
      const grid = table(n === 0 ? ['D', copy.context, 'p'] : ['D', copy.context, 'p', 'qᵀp'],
        results.map(({ index, score }, i) => {
          const doc = 'D' + (index + 1);
          const cells = [n >= 2 && i < k ? h('strong', '✓ ' + doc) : doc,
            copy.docs[index], '[' + passageVectors[index].join(', ') + ']'];
          if (n > 0) cells.push(fmt(score, 2));
          return cells;
        }));
      const children = [h('h4', copy.stages[n]), h('p', copy.questions[q] + ' → q = [' + queryVectors[q].join(', ') + ']'), grid];
      if (n >= 3) children.push(h('div.lesson-block', prompt));
      if (n === 4) {
        // In this two-query corpus the highest-scoring document supplies the matching example answer.
        const evidence = top[0].index;
        children.push(h('div.vg-note', copy.answers[evidence] + ' [D' + (evidence + 1) + ']'));
      }
      panel.replaceChildren(...children);
    });
    el.append(panel, h('p.viz-note', copy.note));
  }

  C.viz.register('lora', { mount: lora });
  C.viz.register('rag', { mount: rag });
})(window.CS224N);
