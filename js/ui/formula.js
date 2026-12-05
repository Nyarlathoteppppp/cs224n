/* Step-by-step formula explainer.
 * spec = { title, latex, parts: [{key, label, color, text}], steps?: [{keys, text}] }
 * In `latex` wrap each part in \htmlClass{fx-KEY}{…}; parts may nest. color is a semantic colour name
 * (blue, orange, green, red, purple, teal, amber, pink, gray). Without `steps`, every part is one step. */
(function (root) {
  'use strict';
  const C = root.CS224N = root.CS224N || {};
  const { h, texHTML } = C.dom;

  // Older chapters store palette names, while later chapters store the corresponding CSS hex values.
  const paletteNames = {
    '#2563eb': 'blue', '#059669': 'green', '#16a34a': 'green', '#d97706': 'amber',
    '#dc2626': 'red', '#7c3aed': 'purple', '#475569': 'gray', '#64748b': 'gray', '#0891b2': 'teal',
  };
  function partColor(part) {
    const raw = part.color;
    const name = paletteNames[raw] || raw;
    return name.startsWith('#') ? name : 'var(--c-' + name + ')';
  }

  function mount(spec) {
    const formula = h('div.fx-formula', { html: texHTML(spec.latex, true) });
    const parts = spec.parts || [];
    const steps = spec.steps || parts.map((p) => ({ keys: [p.key], text: p.text }));
    const partByKey = Object.fromEntries(parts.map((p) => [p.key, p]));
    const explain = h('div.fx-explain', { 'aria-live': 'polite' });
    const counter = h('span.fx-counter');
    let index = -1;

    function highlight(keys) {
      formula.querySelectorAll('.fx-hl').forEach((n) => { n.classList.remove('fx-hl'); n.style.removeProperty('--fx'); });
      chips.forEach((chip) => {
        const active = keys.includes(chip.dataset.key);
        chip.classList.toggle('active', active);
        chip.setAttribute('aria-pressed', String(active));
      });
      keys.forEach((k) => {
        const color = partColor(partByKey[k]);
        formula.querySelectorAll('.fx-' + k).forEach((n) => { n.classList.add('fx-hl'); n.style.setProperty('--fx', color); });
      });
    }
    function show(i) {
      index = i;
      if (i < 0) {
        highlight([]);
        explain.innerHTML = '<p class="muted">点选公式中的任意一项可查看含义，也可按顺序逐步展开说明。</p>';
        counter.textContent = '0 / ' + steps.length;
        return;
      }
      const st = steps[i];
      highlight(st.keys);
      const names = st.keys.map((k) => partByKey[k]).filter(Boolean)
        .map((p) => '<span class="fx-tag" style="--fx: ' + partColor(p) + '">' + C.md.renderInline(p.label) + '</span>').join(' ');
      explain.innerHTML = '<div class="fx-step-head">' + names + '</div>' + C.md.render(st.text || '');
      counter.textContent = (i + 1) + ' / ' + steps.length;
    }
    const chips = parts.map((p) => h('button.fx-chip', {
      type: 'button', dataset: { key: p.key }, style: { '--fx': partColor(p) },
      onclick: () => {
        const i = steps.findIndex((st) => st.keys.length === 1 && st.keys[0] === p.key);
        if (i >= 0) show(i);
        else { show(-1); highlight([p.key]); explain.innerHTML = C.md.render(p.text || ''); }
      },
    }, h('span', { html: C.md.renderInline(p.label) })));

    chips.forEach((chip) => {
      const key = chip.dataset.key;
      formula.querySelectorAll('.katex-html .fx-' + key).forEach((term) => {
        term.dataset.fxKey = key;
        term.addEventListener('click', (event) => {
          event.stopPropagation();
          chip.click();
        });
      });
    });

    const node = h('div.fx',
      spec.title ? h('div.fx-title', { html: C.md.renderInline(spec.title) }) : null,
      formula,
      steps.length ? h('div.fx-controls',
        h('button.btn', { type: 'button', onclick: () => show(Math.max(-1, index - 1)) }, '← 上一步'),
        h('button.btn.primary', { type: 'button', onclick: () => show(index + 1 >= steps.length ? -1 : index + 1) }, '下一步 →'),
        counter,
        h('button.btn.ghost', { type: 'button', onclick: () => show(-1) }, '复位')) : null,
      parts.length ? h('div.fx-chips', chips) : null,
      steps.length ? explain : null);
    if (steps.length) show(-1);
    return node;
  }

  C.formula = { mount };
})(window);
