/* Forward values and reverse-mode gradients at a two-step recurrent boundary. */
(function (C) {
  'use strict';
  const { h, slider, segmented } = C.dom;
  const id = 'bptt-boundary';

  function mount(el) {
    const spec = C.content.visuals[id], labels = spec.labels;
    let weight = 2, mode = 'full';
    const modes = ['full', 'detach', 'reset'].map((value) => ({ value, label: labels.modes[value] }));
    const controls = h('div.viz-row.bptt-controls',
      segmented(modes, mode, (value) => { mode = value; draw(); }, spec.title),
      slider(labels.weight, { min: 0, max: 3, step: 0.5, value: weight,
        onInput: (value) => { weight = value; draw(); } }));
    const cells = {};
    function table(caption, keys) {
      return h('table.sc-table.bptt-table', h('caption', caption),
        h('tbody', keys.map((key) => {
          cells[key] = h('td', { dataset: { value: key } });
          return h(key === 'totalGrad' ? 'tr.bptt-total' : 'tr',
            h('th', { scope: 'row' }, labels[key]), cells[key]);
        })));
    }
    const note = h('p.viz-note.bptt-note', { 'aria-live': 'polite' });
    el.append(controls, h('div.bptt-tables',
      table(labels.forward, ['firstState', 'boundaryInput', 'secondState', 'loss']),
      table(labels.backward, ['firstGrad', 'secondGrad', 'totalGrad'])), note);

    function draw() {
      const result = C.core.rnn.bpttBoundary(weight, mode);
      el.dataset.mode = mode;
      for (const [key, value] of Object.entries(result)) {
        cells[key].dataset.number = value;
        cells[key].textContent = value;
      }
      cells.firstState.textContent = weight + ' × 1 = ' + result.firstState;
      cells.secondState.textContent = weight + ' × ' + result.boundaryInput + ' = ' + result.secondState;
      cells.loss.textContent = result.secondState + '² / 2 = ' + result.loss;
      cells.totalGrad.textContent = result.firstGrad + ' + ' + result.secondGrad + ' = ' + result.totalGrad;
      note.textContent = labels.notes[mode];
    }
    draw();
  }

  C.viz.register(id, { mount });
})(window.CS224N);
