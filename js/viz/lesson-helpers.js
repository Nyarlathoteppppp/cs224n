/* Shared controls for the step-by-step experiments in Parts 6–9. */
(function (C) {
  'use strict';
  const { h, button, fmt } = C.dom;

  function steps(el, last, render, firstLabel = 0) {
    const copy = C.content.experimentCopy.common;
    let at = 0;
    const value = h('output', { 'aria-live': 'polite' });
    const back = button(copy.back, () => show(at - 1));
    const next = button(copy.next, () => show(at + 1));
    const reset = button(copy.reset, () => show(0));
    back.dataset.action = 'back'; next.dataset.action = 'next'; reset.dataset.action = 'reset';
    el.append(h('div.viz-row', back, next, reset, value));
    function show(n) {
      at = Math.max(0, Math.min(n, last));
      back.disabled = reset.disabled = at === 0;
      next.disabled = at === last;
      value.textContent = copy.step + ' ' + (at + firstLabel) + ' / ' + (last + firstLabel);
      render(at);
    }
    show(0);
    return show;
  }

  function table(headers, rows, cls) {
    return h('table.sc-table' + (cls ? '.' + cls : ''), h('thead', h('tr', headers.map((label) => h('th', { scope: 'col' }, label)))),
      h('tbody', rows.map((row) => h('tr', row.map((value) => h('td', null, value))))));
  }

  function probability(p, reference) {
    return h('span.lesson-prob' + (reference ? '.is-reference' : ''),
      h('span.lesson-track', { 'aria-hidden': 'true' }, h('span', { style: { width: (100 * p) + '%' } })),
      fmt(p * 100, 1) + '%');
  }

  function tokens(values, marked) {
    return h('span.lesson-tokens', values.map((v, i) => h('span.lesson-token' +
      (marked && marked(i) ? '.is-marked' : ''), v)));
  }

  C.viz.lesson = { steps, table, probability, tokens };
})(window.CS224N);
