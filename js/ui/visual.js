/* Interactive experiments and Manim videos.
 * Experiments register themselves: CS224N.viz.register('id', { title, mount(el, props) → optional cleanup }).
 * Videos are listed in CS224N.content.videos[id] = { title, src, poster, steps }.
 * Anything not built yet is shown as its spec card (data/visuals.js), so a chapter never has an empty hole. */
(function (root) {
  'use strict';
  const C = root.CS224N = root.CS224N || {};
  const { h } = C.dom;
  const registry = {};
  const cleanups = [];

  function register(id, def) { registry[id] = def; }
  function has(id) { return !!registry[id]; }

  function specCard(kind, id, spec) {
    const label = kind === 'video' ? '演示动画' : '规划实验';
    const rows = spec ? [
      ['拟探讨的问题', spec.question],
      kind === 'video' ? ['设计要点', spec.aha] : ['计划展示与交互方式', spec.what],
      kind === 'video' ? null : ['计划采用的数据', spec.data],
    ].filter((r) => r && r[1]) : [['说明', '该可视化尚未补充设计说明，目前未实现。']];
    return h('div.visual.spec', { dataset: { visual: id } },
      h('div.visual-head', h('span.visual-kind' + (kind === 'video' ? '.video' : ''), label), h('span.visual-title', spec ? spec.title : id), h('span.spec-status', '未实现')),
      h('div.visual-body', h('dl.spec-grid', rows.map(([k, v]) => [h('dt', k), h('dd', { html: C.md.render(v, { terms: false }) })]))));
  }

  /** An experiment card: the live widget if registered, otherwise its spec. */
  function experiment(ref) {
    const spec = (C.content.visuals || {})[ref.id];
    const def = registry[ref.id];
    if (!def) return specCard('viz', ref.id, spec);
    const body = h('div.visual-contents');
    const viewport = h('div.visual-body.visual-viewport', body);
    const zoom = h('button.btn.visual-zoom', { type: 'button', 'aria-pressed': 'false',
      onclick: () => {
        const expanded = viewport.classList.toggle('is-expanded');
        zoom.setAttribute('aria-pressed', String(expanded));
        zoom.textContent = expanded ? '还原尺寸' : '放大图表';
        if (expanded) viewport.setAttribute('tabindex', '0');
        else { viewport.removeAttribute('tabindex'); viewport.scrollLeft = 0; }
      } }, '放大图表');
    const card = h('div.visual', { dataset: { visual: ref.id } },
      h('div.visual-head', h('span.visual-kind', '交互实验'), h('span.visual-title', ref.title || def.title || (spec && spec.title) || ref.id), zoom),
      ref.guide ? h('div.visual-body.prose', { html: C.md.render(ref.guide) }) : null,
      viewport);
    try {
      const r = def.mount(body, ref.props || {});
      if (typeof r === 'function') cleanups.push(r);
    } catch (e) {
      body.appendChild(h('p.warn-text', '该交互实验未能正常加载，可刷新页面重试。报错信息：' + e.message));
      if (root.console) console.error(e);
    }
    return card;
  }

  /** A Manim video card, or its spec while the video is not rendered yet. */
  function video(ref) {
    const spec = (C.content.videoSpecs || {})[ref.id];
    const v = (C.content.videos || {})[ref.id];
    if (!v || !C.player) return specCard('video', ref.id, spec);
    const card = C.player.mount(ref.id, v, ref.step);
    if (ref.step == null) return card;
    const label = v.steps[ref.step].label;
    const recap = h('details.lesson-film-recap', h('summary', v.title + ' · ' + label), card);
    recap.addEventListener('toggle', () => { if (!recap.open) card.querySelector('video').pause(); });
    return recap;
  }

  function unmountAll() {
    while (cleanups.length) { try { cleanups.pop()(); } catch (e) { /* ignore */ } }
  }

  C.viz = { register, has, experiment, video, unmountAll, registry };
})(window);
