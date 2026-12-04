(function (C) {
  'use strict';
  const { h, slider, segmented, button, fmt } = C.dom;
  const { table, probability } = C.viz.lesson;
  const { adaptation: A, linalg: L, prob: P, optim: O, ngram } = C.core;
  const names = ['A', 'B', 'C', 'D', 'E'];

  function policyGradient(el) {
    const copy = C.content.experimentCopy['policy-gradient'];
    const common = C.content.experimentCopy.common;
    const rewards = [-1, 0, 1, 2];
    let logits, previous, last, n, random;
    const output = h('div');
    const sample = button(copy.sample, () => {
      previous = P.softmax(logits);
      last = Number(ngram.sample(previous, random()));
      logits = A.reinforce(logits, last, rewards[last], 0.35);
      n++;
      draw();
    });
    sample.dataset.action = 'sample';
    const reset = button(common.reset, restart);
    reset.dataset.action = 'reset';
    el.append(h('div.viz-row', sample, reset), output, h('p.viz-note', copy.note));
    function restart() {
      logits = rewards.map(() => 0);
      previous = P.softmax(logits);
      last = -1; n = 0; random = O.rng(224);
      draw();
    }
    function draw() {
      reset.disabled = n === 0;
      const p = P.softmax(logits);
      output.replaceChildren(h('p', common.step + ' ' + n + (last >= 0 ? '　' + names[last] + '　R = ' + rewards[last] : '')),
        table([copy.response, copy.reward, copy.before, copy.after], rewards.map((v, i) => [
          i === last ? h('strong', '● ' + names[i]) : names[i], v, probability(previous[i], true), probability(p[i]),
        ]), 'lesson-distributions'),
        h('div.vg-note', copy.expected + '　' + fmt(L.dot(previous, rewards)) + ' → ' + fmt(L.dot(p, rewards))));
    }
    restart();
  }

  function bradleyTerry(el, props) {
    const copy = C.content.experimentCopy['bradley-terry'];
    let mode = props.mode === 'dpo' ? 1 : 0, scoreA = 1, scoreB = 0, policyA = 0.7;
    const output = h('div');
    const first = slider('s(A)', { min: -4, max: 4, step: 0.1, value: scoreA, onInput: (v) => { scoreA = v; draw(); } });
    const second = slider('s(B)', { min: -4, max: 4, step: 0.1, value: scoreB, onInput: (v) => { scoreB = v; draw(); } });
    const implicit = slider('π(A)', { min: 0.01, max: 0.99, step: 0.01, value: policyA, onInput: (v) => { policyA = v; draw(); } });
    const explicitRows = h('div.viz-row', first, second), implicitRows = h('div.viz-row', implicit);
    el.append(segmented(copy.modes.map((label, value) => ({ value, label })), mode,
      (m) => { mode = m; draw(); }, C.content.visuals['bradley-terry'].title),
      explicitRows, implicitRows, output);
    function draw() {
      explicitRows.style.display = mode === 0 ? '' : 'none';
      implicitRows.style.display = mode === 1 ? '' : 'none';
      const a = mode ? A.implicitReward(policyA, 0.5, 1) : scoreA;
      const b = mode ? A.implicitReward(1 - policyA, 0.5, 1) : scoreB;
      const { gap, probability: p, loss } = A.preference(a, b);
      output.replaceChildren(...(mode ? [h('p', 's(A) = log(' + fmt(policyA, 2) + ' / 0.5) = ' + fmt(a) +
        '　·　s(B) = log(' + fmt(1 - policyA, 2) + ' / 0.5) = ' + fmt(b))] : []),
      table(['s(A) − s(B)', 'P(A ≻ B) = σ(Δs)', '−log P(A ≻ B)'], [[fmt(gap), probability(p), fmt(loss)]]),
      h('p.vg-note', copy.notes[mode]));
    }
    draw();
  }

  function kl(el) {
    const copy = C.content.experimentCopy['rlhf-kl'];
    const reference = [0.4, 0.25, 0.2, 0.1, 0.05];
    const rewards = [0, 0.5, 1, 1.5, 2];
    const output = h('div');
    el.append(slider('β', { min: 0.1, max: 10, step: 0.1, value: 1, format: (v) => fmt(v, 1), onInput: draw }),
      output, h('p.viz-note', copy.note));
    function draw(beta) {
      const p = A.klOptimum(reference, rewards, beta);
      const divergence = P.kl(p, reference), expected = L.dot(p, rewards);
      output.replaceChildren(table([copy.response, copy.reward, copy.reference, copy.optimum], rewards.map((r, i) =>
        [names[i], r, probability(reference[i], true), probability(p[i])]), 'lesson-distributions'),
      h('div.vg-note', 'E[R] = ' + fmt(expected) + '　·　KL(π* ∥ πref) = ' + fmt(divergence) +
        '　·　E[R] − β KL = ' + fmt(expected - beta * divergence)));
    }
    draw(1);
  }

  C.viz.register('policy-gradient', { mount: policyGradient });
  C.viz.register('bradley-terry', { mount: bradleyTerry });
  C.viz.register('rlhf-kl', { mount: kl });
})(window.CS224N);
