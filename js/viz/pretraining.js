(function (C) {
  'use strict';
  const { h, s, slider, segmented, fmt } = C.dom;
  const { tokens, steps, table } = C.viz.lesson;
  const BPE = C.core.bpe;
  const loss = C.core.adaptation.scalingLoss;

  function bpe(el) {
    const copy = C.content.experimentCopy.bpe;
    const sentence = 'Peter Piper picked a peck of pickled peppers';
    const start = BPE.pretokenize(sentence).map((w) => Array.from(w));
    const model = BPE.train(sentence, 6);
    const panel = h('div.lesson-panel');
    el.append(h('p', sentence));
    steps(el, model.steps.length, (n) => {
      const corpus = n === 0 ? start : model.steps[n - 1].corpus;
      const frequencies = n < model.steps.length ? model.steps[n].table : model.finalTable;
      const merged = n > 0 ? model.merges[n - 1].join('') : null;
      const history = model.merges.slice(0, n);
      const encoded = BPE.encode('_pier', history).symbols;
      panel.replaceChildren(h('div.lesson-columns',
        h('div', h('h4', copy.corpus), corpus.map((word) =>
          h('div.lesson-word', tokens(word, (i) => word[i] === merged)))),
        h('div', h('div.lesson-bpe-table', table([copy.pairs, copy.count], frequencies.map((entry, i) => [
          h(i === 0 && n < model.steps.length ? 'strong' : 'span', entry.left + ' + ' + entry.right), entry.count,
        ]))))),
      h('h4', copy.rules), h('div.lesson-tokens', history.length ? history.map((pair, i) =>
        h('span.lesson-token', (i + 1) + '. ' + pair.join(' + '))) : '—'),
      h('h4', copy.encode), h('div', '_pier → ', tokens(encoded)));
    });
    el.append(panel, h('p.viz-note', copy.note));
  }

  function objectives(el, props) {
    const common = C.content.experimentCopy.common;
    const copy = C.content.experimentCopy['pretrain-objectives'];
    const words = copy.sentence;
    let mode = props.mode === 'causal' ? 2 : 0, target = 2;
    const panel = h('div.lesson-panel');
    const select = segmented(copy.modes.map((label, value) => ({ value, label })), mode,
      (m) => { mode = m; draw(); }, C.content.visuals['pretrain-objectives'].title);
    const position = slider(common.target, { min: 1, max: words.length, step: 1, value: target + 1,
      format: (n) => String(n), onInput: (n) => { target = n - 1; draw(); } });
    el.append(h('p', words.join(' ')), select, position, panel);
    function draw() {
      position.hidden = mode !== 2;
      position.style.display = position.hidden ? 'none' : '';
      let input, expected;
      if (mode === 0) {
        input = words.map((word, i) => i === 1 || i === 2 ? '[MASK]' : word);
        expected = words.slice(1, 3);
      } else if (mode === 1) {
        input = [words[0], '<extra_id_0>', ...words.slice(3)];
        expected = ['<extra_id_0>', ...words.slice(1, 3), '<extra_id_1>'];
      } else {
        input = ['[BOS]', ...words.slice(0, target)];
        expected = [words[target]];
      }
      panel.replaceChildren(h('h4', common.input), tokens(input, (i) => input[i] === '[MASK]' || input[i] === '<extra_id_0>'),
        h('h4', common.target), tokens(expected), h('p.vg-note', copy.notes[mode]));
    }
    draw();
  }

  function scaling(el) {
    const copy = C.content.experimentCopy['scaling-law'];
    const panels = h('div.lesson-columns');
    const readout = h('div.vg-note');
    const control = slider(copy.compute, { min: -2, max: 2, step: 0.05, value: 0,
      format: (v) => (10 ** v).toPrecision(3), onInput: draw });
    el.append(control, panels, readout, h('p.viz-note', copy.note));

    function plot(log, compute) {
      const title = log ? copy.log : copy.linear;
      const svg = s('svg', { class: 'viz-svg', viewBox: '0 0 340 206', role: 'img', 'aria-label': title });
      const x = log ? (c) => 35 + 287 * (Math.log10(c) + 2) / 4 : (c) => 35 + 287 * c / 100;
      const y = log ? (v) => 165 - 143 * Math.log(v / 1.5) / Math.log(3.5 / 1.5)
        : (v) => 165 - 143 * (v - 1.5) / 2;
      const label = (tx, ty, value, anchor) => s('text', { x: tx, y: ty, 'text-anchor': anchor, fill: 'var(--text-2)', 'font-size': 11 }, value);
      [1.5, 2, 2.5, 3, 3.5].forEach((value) => {
        svg.append(s('line', { x1: 35, x2: 322, y1: y(value), y2: y(value), stroke: 'var(--border)' }),
          label(29, y(value) + 3, value, 'end'));
      });
      (log ? [0.01, 0.1, 1, 10, 100] : [0, 25, 50, 75, 100]).forEach((value) => {
        svg.append(label(x(value), 179, value, 'middle'));
      });
      svg.append(label(19, 13, 'L', 'end'), label(180, 201, 'C (PF-days)', 'middle'));
      const curve = Array.from({ length: 121 }, (_, i) => {
        const c = 10 ** (-2 + 4 * i / 120);
        return x(c) + ',' + y(loss(c));
      }).join(' ');
      svg.append(s('polyline', { points: curve, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.5 }),
        s('circle', { cx: x(compute), cy: y(loss(compute)), r: 4, fill: 'var(--c-orange)' }));
      return h('div', h('h4', title), svg);
    }
    function draw(exponent) {
      const c = 10 ** exponent;
      panels.replaceChildren(plot(false, c), plot(true, c));
      readout.textContent = 'L(' + c.toPrecision(3) + ') = ' + fmt(loss(c), 3) +
        '　·　L(10C) / L(C) = 10^(−0.048) ≈ ' + fmt(loss(10 * c) / loss(c), 3);
    }
    draw(0);
  }

  C.viz.register('bpe', { mount: bpe });
  C.viz.register('pretrain-objectives', { mount: objectives });
  C.viz.register('scaling-law', { mount: scaling });
})(window.CS224N);
