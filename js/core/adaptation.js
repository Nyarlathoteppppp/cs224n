/* Numerical models used by the pretraining, preference learning, PEFT and retrieval lessons. */
(function (root) {
  'use strict';
  const core = root.CS224N && root.CS224N.core;
  const P = core?.prob || require('./prob.js');
  const L = core?.linalg || require('./linalg.js');

  function scalingLoss(compute) {
    return 2.57 * compute ** -0.048;
  }

  // One REINFORCE sample: gradient ascent on R(a) log π(a), with no baseline.
  function reinforce(logits, choice, reward, rate) {
    const probs = P.softmax(logits);
    return logits.map((v, i) => v + rate * reward * (Number(i === choice) - probs[i]));
  }

  function preference(chosenScore, otherScore) {
    const gap = chosenScore - otherScore;
    return { gap, probability: P.sigmoid(gap), loss: P.logSumExp([0, -gap]) };
  }

  // The query-dependent constant cancels in a Bradley–Terry score difference.
  function implicitReward(prob, reference, beta) {
    return beta * Math.log(prob / reference);
  }

  function klOptimum(reference, rewards, beta) {
    return P.softmax(reference.map((p, i) => Math.log(p) + rewards[i] / beta));
  }

  function loraSizes(rows, cols, rank) {
    return { full: rows * cols, trainable: rank * (rows + cols) };
  }

  function retrieve(query, passages) {
    return passages.map((vector, index) => ({ index, score: L.dot(query, vector) }))
      .sort((a, b) => b.score - a.score || a.index - b.index);
  }

  const api = { scalingLoss, reinforce, preference, implicitReward, klOptimum, loraSizes, retrieve };
  root.CS224N = root.CS224N || {};
  root.CS224N.core = root.CS224N.core || {};
  root.CS224N.core.adaptation = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
