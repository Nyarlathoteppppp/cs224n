/* n-gram 语言模型 (L04 p11–p18): (1) drag the counts of “students opened their (w)” and watch the conditional
 * probabilities, including the two failure cases (numerator 0, denominator 0); (2) walk the Reuters trigram model's
 * generation “today the price of gold …” with the slide's own next-word probabilities, and sample from them.
 * Probabilities come from js/core/ngram.js. */
(function (root) {
  'use strict';
  const C = root.CS224N;
  const { h, slider, button, segmented, fmt } = C.dom;
  const NG = C.core.ngram;

  // L04 p14–p17: top five next words after each context (the rest of the mass is “其他词”). Ordered [word, p] pairs:
  // as object keys, “18” would jump to the front.
  const STEPS = [
    { ctx: 'today the', dist: [['company', 0.153], ['bank', 0.153], ['price', 0.077], ['italian', 0.039], ['emirate', 0.039]], pick: 'price' },
    { ctx: 'today the price', dist: [['of', 0.308], ['for', 0.050], ['it', 0.046], ['to', 0.046], ['is', 0.031]], pick: 'of' },
    { ctx: 'today the price of', dist: [['the', 0.072], ['18', 0.043], ['oil', 0.043], ['its', 0.036], ['gold', 0.018]], pick: 'gold' },
  ];
  const FULL = 'today the price of gold per ton , while production of shoe lasts and shoe industry , the bank intervened just after it considered and rejected an imf demand to rebuild depleted european stocks , sept 30 end primary 76 cts a share .';

  function mount(el) {
    const part = h('div');
    el.append(h('div.viz-row', segmented([{ value: 'count', label: '① 数次数' }, { value: 'gen', label: '② 逐词生成' }], 'count', (v) => show(v), '演示切换')), part);
    const countPane = countView(), genPane = genView();
    function show(v) { part.innerHTML = ''; part.append(v === 'count' ? countPane : genPane); }
    show('count');
  }

  function bar(label, p, cls) {
    return h('div.ng-bar' + (cls ? '.' + cls : ''),
      h('span.ng-label', label),
      h('span.ng-track', h('span.ng-fill', { style: { width: Math.max(0, Math.min(1, p)) * 100 + '%' } })),
      h('span.ng-val', fmt(p, 3)));
  }

  // A separate four-word teaching corpus, shown only when the long context has count zero.
  function zeroContextExample() {
    const shortCounts = { books: 6, exams: 2, notes: 1, bags: 1 };
    const words = Object.keys(shortCounts), counts = Object.values(shortCounts);
    const total = counts.reduce((a, b) => a + b, 0);
    const backoff = C.core.prob.normalize(counts);
    const smooth = '1/' + words.length + ' = ' + fmt(100 / words.length, 0) + '%';
    const rows = words.map((word, i) => [
      word, counts[i], smooth, counts[i] + '/' + total + ' = ' + fmt(100 * backoff[i], 0) + '%',
    ]);
    return h('div.ng-zero-example',
      h('h4', "零分母状态：加一平滑与直接回退"), h('p', "本表为教学自造数据，下一词候选限定为 books、exams、notes、bags；因从未见过长前文 students opened their，未平滑相对频数估计无法计算。第二列给出短前文 opened their 的后续次数。"),
      C.viz.lesson.table(["候选词", "短前文次数", "加一平滑", "回退概率"], rows));
  }

  function countView() {
    let ctx = 1000, books = 400, exams = 100;
    const out = h('div.ng-out'), note = h('div.ng-note');
    const sCtx = slider('count(students opened their)', { min: 0, max: 1000, step: 10, value: ctx, format: String, onInput: (v) => { ctx = v; clamp(); render(); } });
    const sBooks = slider('count(… books)', { min: 0, max: 1000, step: 10, value: books, format: String, onInput: (v) => { books = v; clamp(); render(); } });
    const sExams = slider('count(… exams)', { min: 0, max: 1000, step: 10, value: exams, format: String, onInput: (v) => { exams = v; clamp(true); render(); } });
    function clamp(preferExams = false) {
      if (preferExams) {
        exams = Math.min(ctx, exams);
        books = Math.min(books, ctx - exams);
      } else {
        books = Math.min(ctx, books);
        exams = Math.min(exams, ctx - books);
      }
      sBooks.set(books);
      sExams.set(exams);
    }
    const reset = button('恢复课件的数', () => { ctx = 1000; books = 400; exams = 100; sCtx.set(ctx); sBooks.set(books); sExams.set(exams); render(); });
    const pane = h('div.ng-pane',
      h('p.viz-note', '这里展示语料中统计到的出现次数（课件原例为 1000、400、100）。拖动滑块可观察条件概率如何变化，也可以把某一项拉到 0 看看会发生什么。由于后接 books 与后接 exams 的次数之和不能大于前文的总次数，调高一项时，另一项会被自动下调。'),
      h('div.ng-sliders', sCtx, sBooks, sExams, reset), out, note);
    function render() {
      const table = { 'students opened their': ctx, 'students opened their books': books, 'students opened their exams': exams };
      const pb = NG.conditional(table, 'students opened their', 'books'), pe = NG.conditional(table, 'students opened their', 'exams');
      out.innerHTML = '';
      note.innerHTML = '';
      note.className = 'ng-note';
      if (pb == null) {
        out.append(h('div.ng-formula', '未平滑相对频数估计：计数比 = 0/0（未定义）'), zeroContextExample());
        note.append("长前文频次全零时，加一平滑只给各候选加上相同的计数，结果变成无差别的均匀分布。直接回退则转用短前文 opened their 的观测记录，保留了候选词之间原本的高低倾向。");
        return;
      }
      const other = Math.max(0, 1 - pb - pe);
      out.append(bar('books', pb, 'is-a'), bar('exams', pe, 'is-b'), bar('其余词汇', other, 'is-c'),
        h('div.ng-formula', 'P(books | students opened their) = ' + books + ' / ' + ctx + ' = ' + fmt(pb, 3) + '，  P(exams | …) = ' + exams + ' / ' + ctx + ' = ' + fmt(pe, 3)));
      const zero = [books === 0 ? 'books' : null, exams === 0 ? 'exams' : null].filter(Boolean);
      if (zero.length) {
        note.classList.add('is-bad');
        note.append(h('b', '分子为零：'), '语料中未曾记录过 “students opened their ' + zero.join('” 或 “students opened their ') + '”，模型便会把它的概率判为 0，即使句子在语境中合情合理。课件给出的处理方式是', h('b', '平滑'), '：为词表中每个词的计数统一加上一个极小的 δ。');
      } else {
        note.append('4-gram 模型仅保留最近 3 个词作为条件，更早的语境（如 proctor）被直接丢弃。若能看到 proctor（监考老师），后接 exams 的概率本应更高。');
      }
    }
    render();
    return pane;
  }

  function genView() {
    let k = 0;
    const text = h('div.ng-text'), bars = h('div.ng-out'), sim = h('div.ng-sim'), note = h('div.ng-note');
    const nextBtn = button('按课件抽到的词往下走', () => { if (k < STEPS.length) { k += 1; render(); } });
    const simBtn = button('按这个分布随机抽 100 次', () => simulate());
    const resetBtn = button('重来', () => { k = 0; render(); });
    const pane = h('div.ng-pane',
      h('p.viz-note', '这是一个在 Reuters 财经新闻语料（170 万词）上统计出的三元模型：每步只依据前两个词算出下一词的概率分布，从中抽取一个拼在句尾，如此循环。图中柱形展示课件列出的前五个候选词，“其他词”汇总了剩余概率。'),
      text, bars, h('div.viz-row', nextBtn, simBtn, resetBtn), sim, note);
    function words() { return STEPS[Math.min(k, STEPS.length - 1)]; }
    function render() {
      sim.innerHTML = '';
      note.innerHTML = '';
      bars.innerHTML = '';
      if (k >= STEPS.length) {
        text.innerHTML = '';
        text.append(h('span.ng-done', FULL));
        note.append('以上就是课件展示的整段生成文本。拆开单句看，语法基本自然；连成整段读，语义却东拉西扯。拉长前文窗口虽能改善连贯性，但增大 n 会让数据稀疏和存储开销急剧恶化。');
        nextBtn.disabled = simBtn.disabled = true;
        return;
      }
      nextBtn.disabled = simBtn.disabled = false;
      const st = words(), ctxWords = st.ctx.split(' ');
      text.innerHTML = '';
      ctxWords.forEach((w, i) => text.append(h('span.ng-w' + (i >= ctxWords.length - 2 ? '.is-ctx' : ''), w)));
      text.append(h('span.ng-blank', '___'));
      const other = 1 - st.dist.reduce((a, d) => a + d[1], 0);
      st.dist.forEach(([w, p]) => bars.append(bar(w, p, w === st.pick ? 'is-a' : '')));
      bars.append(bar('其他词', other, 'is-c'));
      note.append('三元模型仅依据紧邻的两个前词：“' + ctxWords.slice(-2).join(' ') + '”。课件在这一步采样得到 “' + st.pick + '”。');
    }
    function simulate() {
      const st = words(), pairs = st.dist.concat([['其他词', 1 - st.dist.reduce((a, d) => a + d[1], 0)]]);
      const dist = Object.fromEntries(pairs), tally = new Map(pairs.map(([w]) => [w, 0]));
      for (let i = 0; i < 100; i++) { const w = NG.sample(dist, Math.random()); tally.set(w, tally.get(w) + 1); }
      sim.innerHTML = '';
      sim.append(h('span.viz-note', '100 次随机抽样的命中次数：'), ...[...tally].map(([w, n]) => h('span.ng-chip', w + ' × ' + n)));
      sim.append(h('span.viz-note', '　高概率词更容易抽中，低概率词同样可能出现。'));
    }
    render();
    return pane;
  }

  C.viz.register('ngram', { title: 'n-gram 语言模型', mount });
})(window);
