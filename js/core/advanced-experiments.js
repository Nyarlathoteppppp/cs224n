/* Numerical models for evaluation and inference experiments. */
(function (root) {
  'use strict';
  const core = root.CS224N?.core;
  const P = core?.prob || require('./prob.js');
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const { normalize, kl } = P;

  function grams(words, n) {
    const counts = new Map();
    for (let i = 0; i + n <= words.length; i++) {
      const key = words.slice(i, i + n).join(' ');
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  }
  function bleu(candidate, reference) {
    const words = (s) => s.trim() ? s.trim().split(/\s+/u) : [];
    const c = words(candidate), r = words(reference);
    const bp = c.length ? Math.exp(Math.min(0, 1 - r.length / c.length)) : 0;
    const orders = [1, 2, 3, 4].map(n => {
      const actual = grams(c, n), expected = grams(r, n);
      const rows = Array.from(actual, ([key, count]) => {
        const ref = expected.get(key) || 0;
        return { key, count, ref, clipped: Math.min(count, ref) };
      });
      const matched = sum(rows.map(row => row.clipped)), total = Math.max(0, c.length - n + 1);
      return { rows, matched, total, precision: total ? matched / total : 0 };
    });
    const score = orders.every(o => o.precision > 0) ? bp * Math.exp(sum(orders.map(o => Math.log(o.precision))) / 4) : 0;
    return { orders, bp, score, length: c.length, referenceLength: r.length };
  }

  const bins = Array.from({ length: 33 }, (_, i) => -4 + i / 4);
  const gaussian = (mu, sigma) => normalize(bins.map(x => Math.exp(-0.5 * ((x - mu) / sigma) ** 2)));
  const peakLeft = gaussian(-2, 0.5), peakRight = gaussian(2, 0.5);
  const mixture = peakLeft.map((v, i) => (v + peakRight[i]) / 2);
  function bestFit(reverse) {
    let best = { loss: Infinity };
    for (let center = -12; center <= 12; center++) {
      for (let width = 2; width <= 12; width++) {
        const mu = center / 4, sigma = width / 4, q = gaussian(mu, sigma);
        const loss = reverse ? kl(q, mixture) : kl(mixture, q);
        if (loss < best.loss - 1e-12) best = { mu, sigma, loss };
      }
    }
    return best;
  }

  const first = [0.5, 0.35, 0.15];
  const next = [[0.4, 0.33, 0.27], [0.1, 0.8, 0.1], [0.15, 0.15, 0.7]];
  function beam(width) {
    const parents = first.map((prob, token) => ({ prob, token })).sort((a, b) => b.prob - a.prob).slice(0, width);
    return parents.flatMap(p => next[p.token].map((v, child) => ({ parent: p.token, child, conditional: v, prob: p.prob * v })))
      .sort((a, b) => b.prob - a.prob);
  }
  function sampling(mode, value) {
    if (mode === 'temp') return P.softmax(first.map(Math.log), value);
    const ranked = first.map((prob, i) => ({ prob, i })).sort((a, b) => b.prob - a.prob);
    let cumulative = 0;
    const kept = first.map(() => 0);
    ranked.forEach(({ prob, i }, rank) => {
      if (mode === 'k' ? rank < value : cumulative < value - 1e-12) kept[i] = prob;
      cumulative += prob;
    });
    return normalize(kept);
  }
  function advantages(rewards) {
    const mean = P.mean(rewards), sd = P.std(rewards), centered = rewards.map(r => r - mean);
    return { mean, sd, centered, values: centered.map(d => sd ? d / sd : 0) };
  }
  function speculative(p, q) {
    const accepted = p.map((v, i) => Math.min(v, q[i])), repair = q.map((v, i) => v - accepted[i]);
    const mass = sum(repair);
    return { acceptProb: accepted.map((v, i) => p[i] ? v / p[i] : 0), accepted, repair,
      residual: repair.map(v => mass ? v / mass : 0), output: accepted.map((v, i) => v + repair[i]) };
  }
  function rotary(m, n) {
    const queryAngle = m * Math.PI / 6, keyAngle = n * Math.PI / 6 + Math.PI / 2;
    const q = [Math.cos(queryAngle), Math.sin(queryAngle)], k = [Math.cos(keyAngle), Math.sin(keyAngle)];
    return { q, k, dot: q[0] * k[0] + q[1] * k[1] };
  }
  const languageCounts = [[21, 75], [27, 95], [30, 88], [36, 79]];
  const api = { bleu, kl, bins, gaussian, mixture, bestFit, first, beam, sampling, advantages, speculative, rotary, languageCounts };
  root.CS224N = root.CS224N || {}; root.CS224N.core = root.CS224N.core || {};
  root.CS224N.core.advanced = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
