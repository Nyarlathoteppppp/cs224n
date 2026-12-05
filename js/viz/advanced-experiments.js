(function (C) {
  'use strict';
  const { h, s, slider, segmented, button, fmt, tex } = C.dom;
  const { steps, table, probability } = C.viz.lesson;
  const A = C.core.advanced, P = C.core.prob;
  const names = ['A', 'B', 'C'];
  const teal = 'var(--c-teal)', purple = 'var(--c-purple)';
  const number = (x, digits = 3) => Number.isFinite(x) ? fmt(Math.abs(x) < 1e-12 ? 0 : x, digits) : '∞';
  const note = (message) => h('p.adv-note', message);
  const modes = (labels, selected, change, label) => segmented(labels.map((v, i) => ({ value: i, label: v })), selected, change, label);
  const range = (label, min, max, step, value, onInput) => slider(label, { min, max, step, value, onInput });
  const readings = (entries) => h('dl.adv-readings', entries.map(([key, value]) => h('div', h('dt', key), h('dd', value))));
  const grid = (titles, rows) => h('div.adv-table-wrap', table(titles, rows));
  function bar(label, value, max, display, reference) {
    const track = h('span.adv-track', { 'aria-hidden': 'true' }, h('i', { style: { width: (100 * value / max) + '%', backgroundColor: reference ? purple : teal } }));
    return h('div.adv-bar', h('span', label), track, h('strong', display));
  }

  function agent(el, c) {
    const log = h('ol.adv-trace');
    el.append(note(c.note));
    steps(el, c.stage.length - 1, at => {
      log.replaceChildren(...c.stage.slice(0, at + 1).map((stage, i) => h('li', { 'aria-current': i === at ? 'step' : null },
        h('b', stage), h('span', c.lines[i]))));
    }, 1);
    el.append(log);
  }

  function bleu(el, c) {
    const reference = 'the cat sat on the mat';
    let order = 0;
    const input = h('input.adv-input', { type: 'text', value: 'the cat sat on the rug', 'aria-label': c.cand, oninput: draw });
    const out = h('div');
    el.append(note(c.note), h('div.adv-reference', h('b', c.ref), h('code', reference)), h('label.adv-field', c.cand, input),
      modes(['1-gram', '2-gram', '3-gram', '4-gram'], 0, i => { order = i; draw(); }, c.order), out);
    function draw() {
      const result = A.bleu(input.value, reference), current = result.orders[order];
      out.replaceChildren(readings([['BLEU-4', number(result.score)], ['BP', number(result.bp)], [c.cand + ' / ' + c.ref, result.length + ' / ' + result.referenceLength],
        ['p₁, p₂, p₃, p₄', result.orders.map(o => number(o.precision, 2)).join(', ')]]),
        current.total ? h('p', c.precision + ' · ' + (order + 1) + '-gram = ' + current.matched + ' / ' + current.total + ' = ' + number(current.precision)) : document.createDocumentFragment(),
        current.rows.length ? grid([c.phrase, c.cCount, c.rCount, c.clipped], current.rows.map(r => [h('code', r.key), r.count, r.ref, r.clipped])) : note(c.empty));
    }
    draw();
  }

  function klReading(p, q) { return [['KL(P‖Q)', number(A.kl(p, q))], ['KL(Q‖P)', number(A.kl(q, p))]]; }
  function curves(p, q) {
    const x = i => 24 + 352 * i / (p.length - 1), ceiling = 0.25, y = v => 142 - 120 * v / ceiling;
    const graph = s('svg', { viewBox: '0 0 400 170', class: 'adv-curve', role: 'img', 'aria-label': 'P, Q' });
    graph.append(s('line', { x1: 24, x2: 376, y1: 142, y2: 142, stroke: 'currentColor' }));
    for (const i of [0, 8, 16, 24, 32]) graph.append(s('text', { x: x(i), y: 160, 'text-anchor': 'middle' }, String(A.bins[i])));
    [[p, teal, ''], [q, purple, '6 4']].forEach(([ys, color, dash]) => graph.append(s('polyline', {
      points: ys.map((v, i) => x(i) + ',' + y(v)).join(' '), fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-dasharray': dash
    })));
    graph.append(s('text', { x: 26, y: 15 }, number(ceiling, 3)), s('text', { x: 5, y: 144 }, '0'), s('text', { x: 388, y: 146 }, 'x'));
    return graph;
  }
  function entropy(el, c, props) {
    let mode = props.mode === 'fit' ? 1 : 0, pa = 0.5, qa = 0.5, mu = 0, sigma = 1;
    const controls = h('div.adv-controls'), out = h('div');
    el.append(modes(c.modes, mode, i => { mode = i; setup(); }, c.mode), controls, out);
    function setup() {
      if (mode === 0) controls.replaceChildren(note(c.notes[0]), range('P(A)', 0, 1, 0.05, pa, v => { pa = v; draw(); }), range('Q(A)', 0, 1, 0.05, qa, v => { qa = v; draw(); }));
      else {
        const center = range(c.mu, -3, 3, 0.25, mu, v => { mu = v; draw(); });
        const width = range(c.sigma, 0.5, 3, 0.25, sigma, v => { sigma = v; draw(); });
        controls.replaceChildren(note(c.notes[1]), center, width, h('div.viz-row', c.best.map((label, i) => button(label, () => {
          const best = A.bestFit(i === 1); mu = best.mu; sigma = best.sigma; center.set(mu); width.set(sigma); draw();
        }))));
      }
      draw();
    }
    function draw() {
      if (!mode) {
        const p = [pa, 1 - pa], q = [qa, 1 - qa];
        out.replaceChildren(grid(['', 'P', 'Q'], p.map((v, i) => [names[i], probability(v), probability(q[i], true)])),
          readings([['H(P) · nat', number(P.entropy(p))], ['H(Q) · nat', number(P.entropy(q))], ...klReading(p, q)]));
      } else {
        const q = A.gaussian(mu, sigma);
        out.replaceChildren(h('div.adv-legend', h('span', '━ P'), h('span', '┄ Q')), curves(A.mixture, q), readings(klReading(A.mixture, q)));
      }
    }
    setup();
  }

  function searchTree(c, width, ranked) {
    const graph = s('svg', { viewBox: '0 0 390 276', class: 'adv-tree', role: 'img', 'aria-label': c.title });
    graph.append(s('text', { x: 5, y: 15 }, c.first + ' P(y₁)'), s('text', { x: 154, y: 15 }, c.second + ' P(y₂|y₁)'), s('text', { x: 305, y: 15 }, c.joint));
    const all = A.beam(3);
    names.forEach((name, parent) => {
      const kept = ranked.some(r => r.parent === parent), mid = 60 + parent * 85;
      graph.append(s('text', { x: 6, y: mid + 5 }, name + '  ' + number(A.first[parent], 2) + (kept ? ' ✓' : '')));
      names.forEach((childName, child) => {
        const row = all.find(r => r.parent === parent && r.child === child), y = mid + (child - 1) * 24;
        const retained = ranked.slice(0, width).some(r => r.parent === parent && r.child === child);
        const group = s('g', { class: retained ? 'adv-path-kept' : 'adv-path' });
        group.append(s('line', { x1: 83, y1: mid, x2: 142, y2: y, stroke: retained ? teal : 'var(--border-strong)', 'stroke-width': retained ? 3 : 1 }),
          s('circle', { cx: 145, cy: y, r: 3, fill: retained ? teal : 'var(--muted)' }),
          s('text', { x: 154, y: y + 5 }, childName + '  ' + number(row.conditional, 2)),
          s('text', { x: 305, y: y + 5 }, number(row.prob * 100, 1) + '%' + (retained ? ' ✓' : '')));
        graph.append(group);
      });
    });
    return graph;
  }

  function decoding(el, c) {
    let mode = 0, width = 2, k = 2, threshold = 0.8, temp = 1, sampled = null;
    const settings = h('div.adv-controls'), out = h('div');
    el.append(modes(c.modes, mode, i => { mode = i; sampled = null; setup(); }, c.mode), settings, out,
      h('p.adv-note', c.chain, ' ', '0.95³⁰ ≈ ' + number(0.95 ** 30)));
    function setup() {
      settings.replaceChildren(note(c.notes[mode]));
      const update = fn => v => { fn(v); sampled = null; draw(); };
      if (mode === 1) settings.append(range(c.width, 1, 3, 1, width, update(v => { width = v; })));
      if (mode === 2) settings.append(range('k', 1, 3, 1, k, update(v => { k = v; })));
      if (mode === 3) settings.append(range(c.threshold, 0.05, 1, 0.05, threshold, update(v => { threshold = v; })));
      if (mode === 4) settings.append(range(c.temp, 0.25, 3, 0.25, temp, update(v => { temp = v; })));
      draw();
    }
    function draw() {
      if (mode < 2) {
        const w = mode ? width : 1, ranked = A.beam(w);
        const top = ranked[0];
        out.replaceChildren(searchTree(c, w, ranked), readings([[c.path, names[top.parent] + ' → ' + names[top.child]],
          [c.joint, number(A.first[top.parent], 2) + ' × ' + number(top.conditional, 2) + ' = ' + number(top.prob, 3)]]));
      } else {
        const probs = A.sampling(['k', 'p', 'temp'][mode - 2], [k, threshold, temp][mode - 2]);
        out.replaceChildren(grid([c.token, c.base, c.sampling], names.map((n, i) => [n, probability(A.first[i], true), probability(probs[i])])),
          h('div.viz-row', button(c.sample, () => { sampled = Number(C.core.ngram.sample(probs, Math.random())); draw(); }), h('output', { 'aria-live': 'polite' }, c.drawn + ' · ' + (sampled === null ? '—' : names[sampled]))));
      }
    }
    setup();
  }

  function grpo(el, c) {
    const initial = [0, 1, 2, 3], labels = ['A', 'B', 'C', 'D'];
    let rewards = initial.slice();
    const out = h('div');
    const sliders = labels.map((label, i) => range(c.reward + ' ' + label, 0, 4, 1, rewards[i], v => { rewards[i] = v; draw(); }));
    function reset(values) { rewards = values.slice(); sliders.forEach((sl, i) => sl.set(values[i])); draw(); }
    function draw() {
      const a = A.advantages(rewards);
      out.replaceChildren(readings([[c.mean, number(a.mean)], [c.sd, number(a.sd)]]),
        grid([c.reply, c.reward, c.center, c.adv], labels.map((name, i) => [name, rewards[i], number(a.centered[i]),
          h('div.adv-signed', h('span.adv-axis', h('i', { style: { left: (50 + Math.min(a.values[i], 0) * 25) + '%', width: Math.abs(a.values[i]) * 25 + '%', backgroundColor: a.values[i] < 0 ? purple : teal } })), number(a.values[i]))])),
        ...(a.sd === 0 ? [note(c.zero)] : []));
    }
    el.append(note(c.note), h('div.adv-equation', tex(String.raw`\bar r=\tfrac14\sum_i r_i`), tex(String.raw`\sigma=\sqrt{\tfrac14\sum_i (r_i-\bar r)^2}`), tex(String.raw`A_i=(r_i-\bar r)/\sigma\quad(\sigma>0)`)), h('div.adv-sliders', sliders), h('div.viz-row', button(c.equal, () => reset([2, 2, 2, 2])), button(c.reset, () => reset(initial))), out);
    draw();
  }

  function speculative(el, c) {
    const p = [0.6, 0.3, 0.1], q = [0.2, 0.3, 0.5], model = A.speculative(p, q);
    let choice = 0, u = 0.5;
    const out = h('div');
    function draw() {
      const passed = u < model.acceptProb[choice];
      const picked = passed ? choice : Number(C.core.ngram.sample(model.residual, Math.random()));
      out.replaceChildren(readings([[c.proposal, names[choice]], [c.acceptProb, number(model.acceptProb[choice])], ['u', number(u, 2)],
        [passed ? c.accepted : c.rejected, names[picked]]]),
        grid([c.token, c.draft, c.target], names.map((n, i) => [n, probability(p[i], true), probability(q[i])])),
        grid([c.token, c.acceptMass, c.repairMass, c.total], names.map((n, i) => [n, number(model.accepted[i]), number(model.repair[i]),
          h('span.adv-mass', h('span.adv-stack', { 'aria-hidden': 'true' }, h('i', { style: { width: model.accepted[i] * 100 + '%' } }),
            h('i', { style: { width: model.repair[i] * 100 + '%' } })), number(model.output[i]))])),
        h('p', c.repairDist + ' (A, B, C) = (' + model.residual.map(v => number(v, 2)).join(', ') + ')'));
    }
    el.append(note(c.note), h('div.adv-equation', tex(String.raw`u\sim \mathrm{Uniform}[0,1)`), tex(String.raw`\alpha(x)=\min(1,q(x)/p(x))`)), h('div.adv-field', c.proposal, modes(names, 0, i => { choice = i; draw(); }, c.proposal)),
      range(c.uniform, 0, 0.99, 0.01, u, v => { u = v; draw(); }), out);
    draw();
  }

  function rope(el, c) {
    let offset = 0, delta = -2; const out = h('div');
    function draw() {
      const m = 6 + offset, n = m + delta, r = A.rotary(m, n);
      const fig = s('svg', { viewBox: '0 0 270 220', class: 'adv-rope', role: 'img', 'aria-label': c.title });
      const x = v => 135 + 83 * v, y = v => 110 - 83 * v;
      fig.append(s('line', { x1: 26, x2: 244, y1: 110, y2: 110, class: 'adv-guide' }),
        s('line', { x1: 135, x2: 135, y1: 6, y2: 214, class: 'adv-guide' }),
        s('circle', { cx: 135, cy: 110, r: 83, fill: 'none', class: 'adv-guide' }),
        s('text', { x: 247, y: 114 }, 'x'), s('text', { x: 142, y: 12 }, 'y'));
      for (const [vector, color, dashed] of [[r.q, teal, false], [r.k, purple, true]]) {
        const [a, b] = vector, px = x(a), py = y(b);
        fig.append(s('line', { x1: 135, y1: 110, x2: px, y2: py, stroke: color, 'stroke-width': dashed ? 3 : 5, 'stroke-dasharray': dashed ? '6 4' : '' }),
          s('polyline', { points: [[px - 10*a - 5*b, py + 10*b - 5*a],[px,py],[px - 10*a + 5*b, py + 10*b + 5*a]].map(v => v.join(',')).join(' '), fill: 'none', stroke: color, 'stroke-width': 3 }));
      }
      const pair = v => '(' + v.map(x => number(x, 2)).join(', ') + ')';
      out.replaceChildren(h('div.adv-legend', h('span', '━ ' + c.q + ' ' + pair(r.q)), h('span', '┄ ' + c.k + ' ' + pair(r.k))), fig,
        readings([['m', m], ['n', n], ['ω', 'π/6'], [c.dot, number(r.dot)]]));
    }
    el.append(note(c.note), range(c.delta, -5, 5, 1, delta, v => { delta = v; draw(); }),
      range(c.offset, 0, 12, 1, offset, v => { offset = v; draw(); }), out); draw();
  }

  function languages(el, c) {
    let mode = 0, ref = 0; const out = h('div');
    function draw() {
      const values = A.languageCounts.map(([tokens, chars]) => [tokens, chars, tokens / chars][mode]);
      out.replaceChildren(h('h4', c.modes[mode]), ...values.map((v, i) => bar(c.langs[i], v, Math.max(...values), number(v, mode === 2 ? 3 : 0), i === ref)),
        grid([c.lang, c.ratio + ' · ' + c.langs[ref]], values.map((v, i) => [c.langs[i], number(v / values[ref], 3) + ' ×'])));
    }
    el.append(note(c.note), h('blockquote.adv-reference', h('span', {lang: 'en'}, "We'd sat back on the grass, and time flew by as we looked at the Milky Way.")), h('div.adv-field', c.unit, modes(c.modes, 0, i => { mode = i; draw(); }, c.unit)),
      h('div.adv-field', c.ref, modes(c.langs, 0, i => { ref = i; draw(); }, c.ref)), out); draw();
  }

  const mounts = { 'agent-loop': agent, bleu, 'entropy-kl': entropy, decoding, grpo, 'spec-decoding': speculative, rope, 'tokens-by-language': languages };
  Object.entries(mounts).forEach(([id, mount]) => C.viz.register(id, { mount(el, props) {
    const copy = C.content.advancedExperimentCopy[id];
    el.classList.add('advanced-experiment'); mount(el, copy, props);
    el.append(h('small.adv-source', copy.data));
  } }));
})(window.CS224N);
