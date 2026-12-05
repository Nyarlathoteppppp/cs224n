/* Numeric regressions for chapter examples and answer keys. Run with core.test.js. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const A = require('../js/core/advanced-experiments');
const BPE = require('../js/core/bpe');
const L = require('../js/core/linalg');
const P = require('../js/core/prob');
const calculus = require('../js/core/calculus');
const attention = require('../js/core/attention');

// Ignore display-only markup and spaces. Keep signs, decimal points, and comparison operators.
const plain = (value) =>
  String(value).replace(/\\[,;!]|[\s$`]/gu, '').replace(/\*\*/g, '').replace(/\\%/g, '%').replace(/−/g, '-');
const contains = (...segments) => (option) => {
  let start = 0;
  return segments.every((segment) => {
    const text = plain(segment), at = option.indexOf(text, start);
    start = at + text.length;
    return at >= 0;
  });
};
const equals = (value) => (option) => option === plain(value);
const percent = (p, digits = 0) => (100 * p).toFixed(digits) + '%';
const vendi = (eigenvalues) => Math.exp(P.entropy(eigenvalues));
const numberList = (text) => (text.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
function captures(text, pattern) {
  const result = text.match(pattern);
  assert.ok(result, 'Missing operands matching ' + pattern);
  return result.slice(1);
}

module.exports = function chapterQuizTests(test) {
  const base = path.join(__dirname, '../data');
  const context = vm.createContext({ window: {} });
  const load = (file) => vm.runInContext(fs.readFileSync(path.join(base, file), 'utf8'), context, { filename: file });
  load('course.js');
  const chapters = new Map();
  for (const file of fs.readdirSync(path.join(base, 'chapters'))) {
    if (/^(?:c2-6|c5-[56]|c6-3|c7-[24]|c8-1|c9-[123]|c1[0-3]-\d+|appendix-a)\.js$/.test(file)) load('chapters/' + file);
  }
  for (const chapter of context.window.CS224N.content.chapters) chapters.set(chapter.id, chapter);

  // Find questions by subject, then find a unique matching option by the computed result,
  // independently of the stored index. Literal operands identify the cases solved below.
  function check(id, subject, operands, solve) {
    test(id + ' quiz: ' + subject, () => {
      const questions = chapters.get(id).quiz.filter((q) => plain(q.q).includes(plain(subject)));
      assert.equal(questions.length, 1, 'Question must be unambiguous: ' + subject);
      const q = questions[0], stem = plain(q.q);
      for (const operand of operands) {
        assert.ok(stem.includes(plain(operand)), 'Question operand changed: ' + operand);
      }
      const matches = solve(stem, q.q);
      const keys = Array.from(q.options, (option, i) => matches(plain(option), option) ? i : null).filter((i) =>
        i !== null
      );
      assert.deepEqual(
        keys,
        [q.answer],
        'Computed match ' + JSON.stringify(keys) + ', selected: ' + q.options[q.answer],
      );
    });
  }

  test('2.6 reproduces the two-example training diagnostic using natural-log cross-entropy', () => {
    const text = chapters.get('c2-6').topics.find(t => t.id === 'reg').example;
    const averageLoss = (first, second) =>
      (P.crossEntropy([1, 0], first) + P.crossEntropy([0, 1], second)) / 2;
    for (const p of [.5, .9]) {
      assert.ok(text.includes(averageLoss([p, 1 - p], [1 - p, p]).toFixed(3)));
    }
    const balanced = averageLoss([.5, .5], [.5, .5]);
    for (const prediction of [[.1, .9], [.9, .1]]) {
      assert.ok(averageLoss(prediction, prediction) > balanced);
    }
  });
  test('9.1 distinguishes a question-level hit from document recall and precision at each cutoff', () => {
    const text = chapters.get('c9-1').topics.find(t => t.id === 'c9-1-4').intuition;
    const ranking = ['A', 'B', 'C'], relevant = new Set(['A', 'C']);
    const rows = text.split('\n').filter(row => /^\| [123] \|/.test(row));
    const score = s => s.split('/').map(Number).reduce((a, b) => a / b);
    assert.equal(rows.length, ranking.length);
    rows.forEach((row, i) => {
      const [k, hit, precision, recall] = row.split('|').slice(1, -1).map(s => score(s.trim()));
      const found = ranking.slice(0, i + 1).filter(id => relevant.has(id)).length;
      assert.deepEqual([k, hit, precision, recall], [i + 1, Number(found > 0), found / (i + 1), found / relevant.size]);
    });
  });
  test('5.5 WikiSum Table 4: preserve input length, the reported metric and ROUGE-L for each model', () => {
    const topic = chapters.get('c5-5').topics.find((t) => t.id === 'cost');
    const rows = topic.intuition.split('\n').filter((s) => /^\| (?:seq2seq|Transformer)/.test(s));
    const results = rows.map((row) => row.split('|').slice(2, -1).map((s) => Number(s.trim().replace(/,/g, ''))));
    assert.deepEqual(results, [[500, 5.05, 12.7], [500, 2.47, 34.2], [4000, 2.22, 33.6], [7500, 1.90, 38.8]]);
  });
  test('5.6 averages both full softmax distributions before rounding the output coefficients', () => {
    const example = chapters.get('c5-6').topics.find(t => t.example?.includes('2981.0')).example;
    const output = example.split('\n').find(line => line.startsWith('$$c = '));
    const weights = [...output.matchAll(/([\d.]+) v_\d/g)].map(m => Number(m[1]));
    const first = P.softmax([8, 0, 0]), second = P.softmax([0, 10, 0]);
    assert.deepEqual(weights, first.map((p, i) => Number(((p + second[i]) / 2).toFixed(4))));
  });
  test('6.3 reports the three GPT-3 SuperGLUE development scores from Table H.1', () => {
    const text = chapters.get('c6-3').topics.find((t) => t.id === 'gpt3-and-in-context-learning').example;
    const rows = [...text.matchAll(/^- \$K = (0|1|32)\$[^\n]*?\*\*(\d+\.\d+)\*\*/gm)];
    assert.deepEqual(rows.map(([, k, score]) => [+k, +score]), [[0, 58.2], [1, 68.9], [32, 73.2]]);
  });
  test('7.4 separates five matched DPO/PPO comparisons from the reward-model size ablation', () => {
    const text = chapters.get('c7-4').topics.find((t) => t.id === 'ppo-vs-dpo-controlled-study').example;
    const pairs = [...text.matchAll(/([\w-]+) \$(\d+\.\d+) → (\d+\.\d+)\$/g)];
    const gaps = pairs.map(([, dataset, dpo, ppo]) => [dataset, +(ppo - dpo).toFixed(1)]);
    assert.deepEqual(gaps, [['StackExchange', 0.6], ['ChatArena', 1.2], ['HH-RLHF', 0.1], ['Nectar', 0.3], ['UltraFeedback', 1.2]]);
    const mean = gaps.reduce((sum, [, gap]) => sum + gap, 0) / gaps.length;
    assert.ok(text.includes('= ' + mean.toFixed(2) + '$'));
    const [small, large, change] = captures(text, /综合分从 \$([\d.]+)\$ 升到 \$([\d.]+)\$，提高 \$([\d.]+)\$/);
    assert.deepEqual([+small, +large, +change], [62.2, 62.8, +(large - small).toFixed(1)]);
  });
  test('7.4 RewardBench reference ablation includes models with opposite score changes', () => {
    const text = chapters.get('c7-4').topics.find((t) => t.id === 'rewardbench-and-implicit-reward').example;
    assert.match(text, /Mixtral-8x7B-Instruct 从 \$82\.2\$ 降至 \$64\.2\$/);
    assert.match(text, /Qwen1\.5-1\.8B-Chat 从 \$58\.8\$ 升至 \$60\.7\$/);
  });
  test('7.2 importance weighting reproduces the new probabilities before PPO clipping', () => {
    const text = plain(chapters.get('c7-2').topics.find((t) => t.id === 'c7-2-t3').intuition);
    const ratios = [...text.matchAll(/(0\.\d+)\/(0\.\d+)=(\d+(?:\/\d+)?)/g)];
    assert.equal(ratios.length, 2);
    const weighted = ratios.map(([, next, old, ratio]) => {
      const [numerator, denominator = 1] = ratio.split('/').map(Number);
      assert.equal(numerator / denominator, Number(next) / Number(old));
      return Number(old) * numerator / denominator;
    });
    assert.deepEqual(weighted, [.5, .5]);
  });
  test('8.1 counts full attention cells and causal cross-prefix pairs separately', () => {
    const q = chapters.get('c8-1').quiz.find((q) => q.q.includes('平方项'));
    const query = Number(captures(q.q, /L_q\s*=\s*(\d+)/)[0]);
    const prefix = Number(captures(q.q, /L_p\s*=\s*(\d+)/)[0]);
    const mask = attention.causalMask(query + prefix);
    const causalPairs = mask.slice(prefix).reduce((count, row) =>
      count + row.slice(0, prefix).filter(Number.isFinite).length, 0);
    assert.equal(causalPairs, 22500);
    const countVisible = (rows) => rows.reduce((n, row) => n + row.filter(Number.isFinite).length, 0);
    const prefixPairs = countVisible(mask.slice(0, prefix));
    const queryPairs = countVisible(attention.causalMask(query));
    const newPairs = countVisible(mask.slice(prefix));
    assert.equal(prefixPairs, 101475);
    assert.equal(countVisible(mask), 125250);
    assert.equal(newPairs, causalPairs + queryPairs);
    const example = plain(chapters.get('c8-1').topics.find(t => t.id === 'c8-1-t3').example);
    assert.ok(example.includes(causalPairs + '+' + queryPairs + '=' + newPairs));
    assert.equal(q.options[q.answer], ((query + prefix) ** 2 / query ** 2) + ' 倍');
    const explanation = plain(q.explain);
    assert.ok(explanation.includes('2L_pL_q=' + 2 * causalPairs));
    assert.ok(explanation.includes('L_pL_q=' + causalPairs));
  });

  test('10.1 format comparisons report attainable counts on the same 20 items', () => {
    const text = plain(chapters.get('c10-1').topics.at(-1).example);
    const [oldHits, oldSize, oldPct, newHits, newSize, newPct] =
      captures(text, /原题答对(\d+)\/(\d+)（(\d+)%），改写后答对(\d+)\/(\d+)（(\d+)%）/).map(Number);
    assert.equal(oldSize, newSize);
    assert.equal(oldHits / oldSize * 100, oldPct);
    assert.equal(newHits / newSize * 100, newPct);
    assert.ok(text.includes(oldPct + '%-' + newPct + '%=' + (oldPct - newPct)));
    const [counts, rates] = captures(text, /分别答对([\d、]+)题，准确率依次为([\d%、]+%)；/);
    assert.deepEqual(numberList(counts).map(hits => Math.round(hits / oldSize * 100)), numberList(rates));
  });

  test('11.1 a normalized beam counterexample really prunes the best sequence', () => {
    const text = plain(chapters.get('c11-1').topics[0].example);
    const first = numberList(captures(text, /首步概率\(([^)]+)\)/)[0]);
    const [bestNext, keptJoint, prunedNext, prunedJoint] =
      captures(text, /下一词概率都是([\d.]+)，.*?×[\d.]+=([\d.]+)。.*?以([\d.]+)的概率.*?×[\d.]+=([\d.]+)/).map(Number);
    assert.equal(L.sum(first), 1);
    assert.ok(first[0] > first[1] && first[1] > first[2]);
    assert.equal(first[0] * bestNext, keptJoint);
    assert.equal(first[2] * prunedNext, prunedJoint);
    assert.ok(prunedJoint > keptJoint);
  });

  test('10.2 reads KL as the extra log loss on the same outcome distribution', () => {
    const text = plain(chapters.get('c10-2').topics.find(t => t.id === 'c10-2-t4').intuition);
    const [pText, qText] = captures(text, /P=\(([\d.,]+)\)、Q=\(([\d.,]+)\)/);
    const p = numberList(pText), q = numberList(qText);
    const entropy = P.entropy(p), crossEntropy = P.crossEntropy(p, q);
    const kl = P.kl(p, q);
    assert.ok(Math.abs(crossEntropy - entropy - kl) < 1e-12);
    assert.ok(text.includes(crossEntropy.toFixed(3) + '-' + entropy.toFixed(3) + '\\approx' + kl.toFixed(3)));
  });
  test('11.2 distinguishes critic regression error from positive-advantage clipping thresholds', () => {
    const topics = chapters.get('c11-2').topics;
    const critic = plain(topics.find(t => t.id === 't11-2-1').intuition);
    const [estimate, target, loss] = captures(critic, /\(([\d.]+)-([\d.]+)\)\^2=([\d.]+)/).map(Number);
    assert.ok(Math.abs((estimate - target) ** 2 - loss) < 1e-12);

    const dapo = plain(topics.find(t => t.id === 't11-2-4').intuition);
    const epsilon = Number(captures(dapo, /\\epsilon=([\d.]+)/)[0]);
    const [rare, rareThreshold] = captures(dapo, /概率只有([\d.]+)，[^。]*?延伸到([\d.]+)/).map(Number);
    const [common, commonThreshold] = captures(dapo, /旧概率高达([\d.]+)[^。]*?延伸到([\d.]+)/).map(Number);
    assert.ok(Math.abs(rare * (1 + epsilon) - rareThreshold) < 1e-12);
    assert.ok(Math.abs(common * (1 + epsilon) - commonThreshold) < 1e-12);
  });
  test('11.2 equal group rewards give zero advantages even when a KL gradient remains', () => {
    const topic = chapters.get('c11-2').topics.find(t => t.id === 't11-2-2');
    for (const reward of [0, 1]) {
      assert.deepEqual(A.advantages(Array(4).fill(reward)).values, [0, 0, 0, 0]);
    }
    const kl = (probability) => P.kl([probability, 1 - probability], [.5, .5]);
    assert.ok(calculus.derivative(kl, .7) > 0);
    assert.ok(plain(topic.example).includes('\\beta>0的KL惩罚'));
    assert.doesNotMatch(topic.intuition + topic.example, /不会产生任何有效梯度|对参数更新贡献为/);
  });
  test('12.2 uses the actual four translations in L14 p62', () => {
    const text = plain(chapters.get('c12-2').topics.find(t => t.id === 'c12-2-1').example);
    const counts = captures(text, /英语(\d+)、法语(\d+)、索马里语(\d+)、泰语(\d+)/).map(Number);
    assert.deepEqual(counts, A.languageCounts.map(row => row[0]));
    assert.ok(text.includes(counts[3] + '/' + counts[0] + '\\approx' + (counts[3] / counts[0]).toFixed(2)));
  });
  test('13.5 separates doubling SFT from moving reasoning data earlier in FLR Table 4', () => {
    const paragraph = chapters.get('c13-5').topics.find(t => t.id === 't13-5-4').intuition
      .split('\n\n').find(s => s.includes('Front-Loading Reasoning'));
    const text = plain(paragraph);
    const [base, doubleSFT, earlyData] = [...text.matchAll(/(\d+\.\d+)%/g)].map(m => Number(m[1]));
    assert.deepEqual([base, doubleSFT, earlyData], [29.92, 34.01, 37.33]);
    assert.ok(text.includes((doubleSFT - base).toFixed(2) + '个百分点'));
    assert.ok(text.includes((earlyData - doubleSFT).toFixed(2) + '个百分点'));
  });

  check('c9-2', '候选记忆池', ['[0.00,1.00]', '[2,10]', '[0.20,1.00]'], (stem) => {
    const score = ([r, importance, relevance]) => r + (importance - 2) / 8 + (relevance - 0.2) / 0.8;
    const scores = Array.from(
      stem.matchAll(/\(r=([^,]+),I=([^,]+),c=([^)]*)\)/g),
      (m) => score(m.slice(1).map(Number)),
    );
    assert.equal(scores.length, 2);
    return contains('记忆' + ['甲', '乙'][L.argmax(scores)] + '胜出', Math.max(...scores).toFixed(2));
  });
  check('c9-3', '单步筛选', ['1/16', '1/4', '1/2', '1.5比特'], () => {
    const loss = (p) => -Math.log2(p);
    const gain = Math.min(loss(1 / 16), loss(1 / 4)) - loss(1 / 2);
    return equals('净下降为' + gain.toFixed(1) + '比特，' + (gain >= 1.5 ? '保留' : '不保留'));
  });
  check('c9-3', '真实标签', ['threshold=0', '6/7', 'threshold=1', '5/7'], () => {
    // The other four reviews keep their correct label under either threshold.
    const targetsAtZero = [true, true, false];
    const passed = [0, 1].map((threshold) => 4 + targetsAtZero.filter((want) => (0 >= threshold) === want).length);
    assert.deepEqual(passed, [6, 5]);
    return contains('回退', 'threshold=' + L.argmax(passed), 'finish');
  });
  check('c10-1', '校正准确率公式', ['25%', '70%', '0%', '65%'], () => {
    const correct = (a, chance) => (a - chance) / (1 - chance);
    return contains(percent(correct(.70, .25)), '低于', percent(correct(.65, 0)));
  });
  check(
    'c10-1',
    '两轮模型在环',
    ['78%', '86%', '32%', '18%', '100题'],
    () => contains('A得' + percent(P.mean([.78, .32])), 'B得' + percent(P.mean([.86, .18])), '筛选偏差'),
  );
  check('c10-2', '候选译文', [], (stem, raw) => {
    const [reference, candidate] = captures(raw, /为“([^”]+)”[\s\S]*?候选译文[\s\S]*?为“([^”]+)”/);
    const { orders, bp } = A.bleu(candidate, reference);
    return equals((bp * Math.sqrt(orders[0].precision * orders[1].precision)).toFixed(3));
  });
  check('c10-2', '微型测试语料', ['4/5', '0/4', '4/4', '\\mathrm{BP}=1'], () => {
    const corpus = Math.sqrt((8 / 10) * (4 / 8)), sentenceMean = P.mean([0, Math.sqrt(4 / 5)]);
    return contains('语料级约' + corpus.toFixed(3), '逐句平均约' + sentenceMean.toFixed(3));
  });
  check(
    'c10-2',
    '归一化相似度核矩阵',
    ['1=1', '2=0', '3=0'],
    () => contains('Vendi Score = ' + vendi([1, 0, 0]), '有效独立种类数只有1'),
  );
  check(
    'c10-3',
    '5票双向位置交换',
    ['2票一致判A胜', '1票一致判B胜', '1票双向判平局'],
    () => contains('A胜率' + percent((2 + .5 + .5) / 5), '位置翻转率' + percent(1 / 5)),
  );
  check('c10-3', '直接对阵', ['2/3'], () => {
    const odds = (2 / 3) / (1 - 2 / 3), ac = odds * odds;
    return equals(percent(ac / (1 + ac)));
  });
  check(
    'c10-4',
    '4道固定证据',
    ['第2题结论碰巧答对', '第3题面对证据未提及', '第4题结论正确'],
    () => contains('朴素准确率' + percent(3 / 4), '严格通过率' + percent(2 / 4)),
  );
  check(
    'c10-4',
    '双向一致确认',
    ['8题', '2题', '3题改判B胜', '1题改判A胜'],
    () => contains('位置翻转率' + percent((3 + 1) / 10), '一致确认A胜' + (8 - 3) + '题'),
  );
  check('c10-4', '威尔逊下界', ['5/5', 'z=1.96'], () => contains('下界约' + percent(1 / (1 + 1.96 ** 2 / 5), 1)));

  check('c11-1', '去海边', [
    '“海边”0.60',
    '“山上”0.30',
    '“城里”0.10',
    '“散步”0.40',
    '“游泳”0.35',
    '“拍照”0.25',
    '“露营”0.90',
    '“看日出”0.10',
  ], () => {
    const prefixes = [{ name: '海边', p: .60, next: [['散步', .40], ['游泳', .35], ['拍照', .25]] }, {
      name: '山上',
      p: .30,
      next: [['露营', .90], ['看日出', .10]],
    }]; // 城里 is pruned at both tested widths.
    const best = (k) =>
      prefixes.slice(0, k).flatMap((x) => x.next.map(([y, p]) => ({ text: '去' + x.name + y, p: x.p * p }))).sort((
        a,
        b,
      ) => b.p - a.p)[0];
    const g = best(1), b = best(2);
    return contains(g.text, g.p.toFixed(2), b.text, b.p.toFixed(2));
  });
  check('c11-1', '核采样（Top-p）', ['p=0.80'], (stem) => {
    const entries = Array.from(stem.matchAll(/([A-E])=(0\.\d+)/g), (m) => [m[1], Number(m[2])]);
    let total = 0;
    const kept = [];
    for (const [name, p] of entries) {
      kept.push(name);
      total += p;
      if (total >= .80) break;
    }
    return contains('{' + kept.join(',') + '}', (entries.find((x) => x[0] === 'C')[1] / total).toFixed(3));
  });
  check(
    'c11-2',
    '答错的第4条',
    ['(1,1,1,0)', '总体标准差'],
    () => equals('约' + A.advantages([1, 1, 1, 0]).values[3].toFixed(3)),
  );
  check('c11-2', 'PPO裁剪目标', ['-1.0', '1.5', '0.2'], () => {
    const objective = (r) => Math.min(-r, -Math.max(.8, Math.min(1.2, r)));
    assert.ok(calculus.derivative(objective, 1.5) < 0);
    return contains('目标值为' + objective(1.5), '未裁剪项', '梯度不为0');
  });
  check('c11-3', '首词元分叉解码', ['0.55', '0.08', '0.25', '0.82', '0.10', '0.30'], () => {
    const ans = [14, 18, 14],
      names = ['A', 'B', 'C'],
      byMargin = L.argmax([.08, .82, .30]),
      greedy = L.argmax([.55, .25, .10]);
    return contains('选分支' + names[byMargin], '答案' + ans[byMargin], '分支' + names[greedy], '答案' + ans[greedy]);
  });
  check('c11-3', '过程验证器总分', [], (stem) => {
    const votes = new Map(), weights = new Map();
    for (const [, answer, score] of stem.matchAll(/“(\d+)（(0\.\d+)）”/g)) {
      votes.set(answer, (votes.get(answer) || 0) + 1);
      weights.set(answer, (weights.get(answer) || 0) + Number(score));
    }
    const winner = (map) => [...map].sort((a, b) => b[1] - a[1])[0][0];
    return contains(
      '投票选' + winner(votes),
      '投票选' + winner(weights),
      weights.get(winner(weights)).toFixed(2),
      weights.get(winner(votes)).toFixed(2),
    );
  });
  check('c11-4', '草稿分布', [], (stem) => {
    const [draft, target] = captures(stem, /p=\(([^)]+)\).*?q=\(([^)]+)\)/);
    const a = A.speculative(numberList(draft), numberList(target));
    return contains(
      '总拒采概率' + L.sum(a.repair).toFixed(1),
      '(' + a.residual.map((x) => Number(x.toFixed(2))).join(',') + ')',
    );
  });
  check('c11-5', '二维RoPE注意力头', ['90^\\circ', '(1,2)', '(3,0)', 'm=5', 'n=4'], () => {
    const rotate = ([x, y], pos) => {
      const a = pos * Math.PI / 2;
      return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    };
    return equals(Math.round(L.dot(rotate([1, 2], 5), rotate([3, 0], 4))));
  });
  check('c11-5', '统一线性位置插值', ['4096', '32768', 'm/8', '1\\text{rad/词元}'], () => {
    const adjacentAngle = 1 * 4096 / 32768;
    return contains('1\\text{rad}', adjacentAngle + '\\text{rad}', '压缩了高频局部位置分辨率');
  });
  check('c11-5', '关键证据词元', ['=5', '150', '15000'], () => {
    const weight = (n) => Math.exp(5) / (Math.exp(5) + n);
    return contains(percent(weight(150)), '降到', percent(weight(15000)));
  });

  check('c12-1', '序号越小优先级越高', [], (stem) => {
    const rules = Array.from(stem.matchAll(/([a-z]+)\+([a-z]+)->[a-z]+/g), (m) => m.slice(1));
    assert.equal(rules.length, 4);
    const [word] = captures(stem, /基础符号的序列([a-z]+)，/);
    return equals(JSON.stringify(BPE.encode(word, rules).symbols));
  });
  check('c12-1', '非重叠替换', ['_ o o o出现4次', '_ o o o o出现3次', 'o+o->oo'], () => {
    const short = '_ o o o'.split(' '), long = '_ o o o o'.split(' ');
    const corpus = [...Array(4).fill(short), ...Array(3).fill(long)];
    const oo = BPE.pairTable(corpus).find(({ left, right }) => left === 'o' && right === 'o');
    assert.equal(oo.count, 17);
    const merged = corpus.map((word) => BPE.applyMerge(word, 'o', 'o'));
    const replacements = corpus.reduce((sum, word, i) => sum + word.length - merged[i].length, 0);
    assert.equal(replacements, 10);
    const examples = [merged[0], merged[4]].map((tokens) => '`' + tokens.join(' ') + '`');
    return (option, raw) =>
      option.includes(replacements + '次') && examples.every((example) => raw.includes(example));
  });
  check(
    'c12-2',
    '同义的10词句子',
    ['12个词元', '36个词元'],
    () => contains((12 / 10).toFixed(1), (36 / 10).toFixed(1), (36 / 12) ** 2 + '倍'),
  );
  check('c12-2', '动态字节分块模型', ['6个块', '15个块'], () => {
    const a = 6 ** 2, b = 15 ** 2;
    return contains((b / a) + '倍', b + '对' + a);
  });
  check('c13-1', '置信度档位', [], (stem) => {
    const bins = Array.from(stem.matchAll(/(0\.\d+)档共(\d+)题/g), (m) => [Number(m[1]), Number(m[2])]);
    assert.equal(bins.length, 3);
    return contains(String(Math.round(L.sum(bins.map(([p, n]) => n * (1 - p))))) + '个');
  });
  check('c13-1', '调整频数', [], (stem) => {
    const [n, n1, n2] = captures(stem, /N=(\d+).*?N_1=(\d+).*?N_2=(\d+)/).map(Number);
    return contains('p_0=' + (n1 / n).toFixed(2), '1^*=' + (2 * n2 / n1).toFixed(2));
  });
  check('c13-1', '期望得分才不低于拒答', ['+1', '-4', '0分'], () => equals('p\\ge' + (4 / (1 + 4)).toFixed(2)));
  check('c13-2', '广告文案', [], (stem) => {
    const samples = Array.from(stem.matchAll(/评分\[([^\]]+)\]，核心创意为\[([^\]]+)\]/g), (m) => {
      const scores = numberList(m[1]), ideas = numberList(m[2]);
      let equal = 0, pairs = 0;
      for (let i = 0; i < ideas.length; i++) {
        for (let j = 0; j < i; j++) {
          pairs++;
          if (ideas[i] === ideas[j]) equal++;
        }
      }
      return [P.mean(scores).toFixed(1), percent(equal / pairs)];
    });
    assert.equal(samples.length, 2);
    return contains(...samples.flat());
  });
  check('c13-2', '标题角度', [], (stem) => {
    const vectors = Array.from(stem.matchAll(/\((0\.\d+,0\.\d+,0\.\d+)\)/g), (m) => numberList(m[1]));
    assert.equal(vectors.length, 2);
    return contains(percent(L.dot(...vectors)), percent(1 / vectors[0].length, 1));
  });
  check('c13-2', '综合分定义为', ['(8,3)', '(4,9)'], () => {
    const cut = (9 - 3) / ((8 - 3) - (4 - 9));
    assert.ok(L.dot([1, 0], [8, 3]) > L.dot([1, 0], [4, 9]));
    return contains('w_1<' + cut, '乙胜出', 'w_1>' + cut, '甲胜出');
  });
  check('c13-3', '局部梯度', ['min(5,x_1)+0.5x_2', '(6,2)'], () => {
    const g = calculus.gradient(([x, y]) => Math.min(5, x) + 0.5 * y, [6, 2]);
    return contains('(' + g.map((x) => Number(x.toFixed(2))).join(',') + ')', '饱和');
  });
  check('c13-3', '无关的PDF字体标签', ['3x_1-2x_2+3.5x_3-1', '(0,1,1)'], () => {
    const score = (x) => L.dot([3, -2, 3.5], x) - 1;
    const before = score([0, 1, 1]), after = score([0, 1, 0]);
    return contains(after.toFixed(1), '未通过', (after - before).toFixed(1));
  });
  check('c13-3', '主语加噪', ['0.72', '0.12', '0.60'], () => contains((.60 - .12).toFixed(2), '不能自动保证'));
  check('c13-3', '正交抹除', [], (stem) => {
    const [direction, state] = captures(stem, /v=\(([^)]+)\).*?h=\(([^)]+)\)/);
    const v = numberList(direction), h = numberList(state), projection = L.dot(h, v);
    const result = h.map((x, i) => x - projection * v[i]);
    assert.ok(Math.abs(L.dot(result, v)) < 1e-10);
    return (option) =>
      option.includes('(' + result.map((x) => x.toFixed(1)).join(',') + ')') &&
      /并未因果依赖|未观[察测]到|未见|仍不变|未变|未改变|不能据此/.test(option);
  });
  check('c13-4', '微型CLIP训练批次', ['\\tau=2', '0.5&0.5', '0&1.0'], () => {
    const row = P.softmax([.5 * 2, .5 * 2]), column = P.softmax([.5 * 2, 0]);
    return contains('图找文' + percent(row[0], 1), '文找图' + percent(column[0], 1));
  });
  check('c13-4', 'Winoground风格', [], (stem) => {
    const matrix = [[], []];
    for (const [, i, j, value] of stem.matchAll(/s\(I_(\d),C_(\d)\)=(0\.\d+)/g)) matrix[+i][+j] = Number(value);
    assert.ok(matrix.every((row) => row.length === 2));
    const [[a, b], [c, d]] = matrix, text = a > b && d > c, image = a > c && d > b;
    return contains(
      'TextScore=' + Number(text),
      'ImageScore=' + Number(image),
      'GroupScore=' + Number(text && image),
    );
  });
  check('c13-5', '无放回无偏公式', ['n=5', 'c=2', 'Pass}@2'], () => {
    const n = 5, c = 2;
    return equals((1 - (n - c) / n * (n - c - 1) / (n - 1)).toFixed(2));
  });
  check(
    'c13-5',
    '稀有探索词元',
    ['0.04', '0.2', '0.4', '代理目标开始变平'],
    (stem) => {
      const oldProbability = Number(captures(stem, /旧策略概率为([\d.]+)/)[0]);
      const epsilons = captures(stem, /\\epsilon_\{\\text\{high\}\}=([\d.]+).*\\epsilon_\{\\text\{high\}\}=([\d.]+)/).map(Number);
      const goal = (ratio, advantage, upper) => Math.min(
        ratio * advantage, Math.max(.8, Math.min(1 + upper, ratio)) * advantage,
      );
      const thresholds = epsilons.map(upper => {
        assert.equal(goal(1.5, 1, upper), goal(1 + upper, 1, upper));
        assert.equal(goal(.5, -1, upper), goal(.8, -1, upper));
        return (oldProbability * (1 + upper)).toFixed(3);
      });
      return equals(thresholds.join('与'));
    },
  );
  check('c13-5', '单位长度投影梯度向量', ['4条', '正交', '完全相同'], () => {
    // An identity Gram matrix has four equal eigenvalues; constant unit vectors give rank one.
    return equals(vendi([.25, .25, .25, .25]) + '与' + vendi([1, 0, 0, 0]));
  });
  check('appendix-a', 'Jaccard相似度', [], (stem, raw) => {
    const sets = captures(raw, /q1\s*=\s*“([^”]+)”[\s\S]*?q2\s*=\s*“([^”]+)”/).map((t) => new Set(t.split(/\s+/)));
    const common = [...sets[0]].filter((x) => sets[1].has(x)).length, total = new Set([...sets[0], ...sets[1]]).size;
    const threshold = Number(captures(stem, /τ=(0\.\d+)/)[0]);
    return contains(
      'J=' + common + '/' + total,
      (common / total).toFixed(3),
      common / total < threshold ? '不同义' : '判为同义',
    );
  });
  check('appendix-a', '混淆矩阵', [], (stem) => {
    const [tp, fp, fn] = captures(stem, /TP=(\d+)，FP=(\d+)，FN=(\d+)/).map(Number);
    const p = tp / (tp + fp), r = tp / (tp + fn);
    return contains('P=' + p.toFixed(2), 'R=' + r.toFixed(2), 'F1≈' + (2 * p * r / (p + r)).toFixed(3));
  });
  check(
    'appendix-a',
    '比例标准误',
    ['N=25', '0.80', '0.72'],
    () => contains((100 * Math.sqrt(.8 * .2 / 25)).toFixed(1) + '个百分点', '不能'),
  );
  test('5.1 Gaussian pooling weights, endpoint temperatures and reflection along the river', () => {
    const pool = (query, bandwidth) => attention.gaussianPool(query, [0, 2], [12, 24], bandwidth);
    assert.equal(pool(0, 1).output.toFixed(2), '13.43');
    assert.equal(pool(0, 2).output.toFixed(2), '16.53');
    for (let bandwidth = 0.5; bandwidth <= 2; bandwidth += 0.25) {
      assert.deepEqual(pool(1, bandwidth), { weights: [0.5, 0.5], contributions: [6, 12], output: 18 });
      for (let query = 0; query <= 2; query += 0.25) {
        const { weights, contributions, output } = pool(query, bandwidth);
        assert.deepEqual(weights, pool(2 - query, bandwidth).weights.reverse());
        assert.ok(weights.every((weight) => weight > 0 && weight < 1));
        assert.ok(Math.abs(weights[0] + weights[1] - 1) < 1e-12);
        assert.deepEqual(contributions, [12 * weights[0], 24 * weights[1]]);
        assert.equal(contributions[0] + contributions[1], output);
      }
    }
  });
};
