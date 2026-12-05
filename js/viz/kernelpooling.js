/* Distance-weighted temperature estimates along a two-kilometre stretch of river. */
(function (C) {
  'use strict';
  const { h, s, slider, fmt } = C.dom;
  const { gaussianPool } = C.core.attention;
  const positions = [0, 2];
  const temperatures = [12, 24];

  function mount(el) {
    const copy = C.content.visuals['kernel-pooling'];
    let query = 1, bandwidth = 1;
    const x = (km) => 44 + km * 145;
    const y = (temp) => 116 - (temp - 12) * 8;
    const line = (x1, y1, x2, y2, stroke, width = 1) =>
      s('line', { x1, y1, x2, y2, stroke, 'stroke-width': width });
    const label = (cx, cy, text, anchor) => s('text', {
      x: cx, y: cy, 'text-anchor': anchor, 'font-size': 13, fill: 'var(--text-2)', text,
    });

    const plot = s('svg', { class: 'viz-svg', viewBox: '0 0 372 151', role: 'img',
      'aria-label': copy.chartLabel, style: 'max-width:34rem;margin:0 auto' });
    [12, 18, 24].forEach((temp) => {
      plot.append(line(x(0), y(temp), x(2), y(temp), 'var(--border-strong)'),
        label(x(0) - 8, y(temp) + 4, temp + ' °C', 'end'));
    });
    [0, 0.5, 1, 1.5, 2].forEach((km) => {
      plot.append(line(x(km), y(12), x(km), y(12) + 4, 'var(--muted)'),
        label(x(km), 138, km + '', 'middle'));
    });
    plot.append(label(368, 138, 'km', 'end'));

    const curve = s('polyline', { fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.5 });
    const guide = s('line', { stroke: 'var(--c-orange)', 'stroke-dasharray': '3 3' });
    const point = s('path', { d: 'M 0 -4.5 L 4.5 0 L 0 4.5 L -4.5 0 Z', fill: 'var(--c-orange)' });
    plot.append(curve, guide);
    positions.forEach((km, i) => plot.append(s('circle', {
      cx: x(km), cy: y(temperatures[i]), r: 6, fill: 'var(--surface)', stroke: 'var(--text)', 'stroke-width': 2,
    })));
    plot.append(point);

    const legend = h('div.viz-row', h('span', '○ ' + copy.observedLabel),
      h('span', h('b', { style: { color: 'var(--accent)' } }, '━ '), copy.curveLabel),
      h('span', h('b', { style: { color: 'var(--c-orange)' } }, '◆ '), copy.queryPointLabel));
    const readings = h('div');
    const estimate = h('output', { 'aria-live': 'polite' });
    el.append(h('div.viz-row',
      slider(copy.queryLabel, { min: 0, max: 2, step: 0.25, value: query,
        format: (v) => v + ' km', onInput: (v) => { query = v; drawReadings(); } }),
      slider(copy.bandwidthLabel, { min: 0.5, max: 2, step: 0.25, value: bandwidth,
        format: (v) => v + ' km', onInput: (v) => { bandwidth = v; drawCurve(); drawReadings(); } })),
    plot, legend, readings, h('p.vg-note', estimate));

    function drawCurve() {
      const points = Array.from({ length: 81 }, (_, i) => {
        const km = i / 40;
        return x(km) + ',' + y(gaussianPool(km, positions, temperatures, bandwidth).output);
      });
      curve.setAttribute('points', points.join(' '));
    }

    function drawReadings() {
      const { weights, contributions, output } = gaussianPool(query, positions, temperatures, bandwidth);
      guide.setAttribute('x1', x(query));
      guide.setAttribute('x2', x(query));
      guide.setAttribute('y1', y(12));
      guide.setAttribute('y2', y(output));
      point.setAttribute('transform', 'translate(' + x(query) + ' ' + y(output) + ')');
      const rows = positions.map((km, i) => [
        km + ' km · ' + temperatures[i] + ' °C',
        h('div', fmt(100 * weights[i], 2) + '%', h('div', h('span.lesson-track', { 'aria-hidden': 'true' },
          h('span', { style: { width: (100 * weights[i]) + '%' } })))),
        '≈ ' + fmt(contributions[i], 3) + ' °C',
      ]);
      readings.replaceChildren(C.viz.lesson.table(copy.headers, rows, 'kernel-readings'));
      estimate.textContent = copy.estimateLabel + ' ≈ ' + fmt(output, 2) + ' °C';
    }
    drawCurve();
    drawReadings();
  }
  C.viz.register('kernel-pooling', { mount });
})(window.CS224N);
