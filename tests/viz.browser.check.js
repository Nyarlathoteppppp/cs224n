/* Browser regression checks for published chapters. Requires playwright-core and a running tools/serve.py.
 * CHROME_PATH selects a local Chrome binary; CS224N_BASE_URL defaults to the preview server. */
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
    const errors = [], failures = [];
    let states = 0;
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(process.env.CS224N_BASE_URL || 'http://127.0.0.1:8224/');
    await page.evaluate(() => document.fonts.ready);
    const refs = await page.evaluate(() => CS224N.content.chapters
      .flatMap((c) => c.topics.flatMap((t) => (t.visuals || [])
        .filter((v) => v.type !== 'video').map((v) => ({ chapter: c.id, ...v })))));

    const required = ['bptt-boundary', 'kernel-pooling', 'bpe', 'pretrain-objectives', 'scaling-law', 'policy-gradient', 'bradley-terry', 'rlhf-kl', 'lora', 'rag',
      'agent-loop', 'bleu', 'entropy-kl', 'decoding', 'grpo', 'spec-decoding', 'rope', 'tokens-by-language'];
    for (const id of required) {
      assert.ok(refs.some((r) => r.id === id), id + ' is missing from published chapters');
      assert.ok(await page.evaluate((id) => CS224N.viz.has(id), id), id + ' has no live implementation');
    }

    async function mount(ref) {
      await page.evaluate((ref) => {
        CS224N.viz.unmountAll();
        // Preserve the app shell: a pending hashchange still resolves its TOC and breadcrumb nodes.
        document.getElementById('viz-check')?.remove();
        for (const child of document.body.children) child.style.display = 'none';
        const box = document.createElement('main');
        box.id = 'viz-check';
        box.style = 'width:800px;max-width:none;padding:24px;margin:0 auto';
        box.append(CS224N.viz.experiment(ref));
        document.body.append(box);
      }, ref);
    }
    async function inspect(ref, action) {
      states++;
      const issues = await page.evaluate(() => {
        const box = document.querySelector('#viz-check'), issues = [];
        if (/NaN|undefined|Infinity|加载失败/.test(box.innerText)) issues.push('invalid visible value');
        if (box.querySelector('.warn-text')) issues.push('experiment mount failed');
        if (box.querySelector('.katex-error')) issues.push('KaTeX error');
        if (box.scrollWidth > box.clientWidth + 1) issues.push('container overflow');
        for (const svg of box.querySelectorAll('svg')) {
          if (!svg.getBoundingClientRect().width) continue;
          const vb = svg.viewBox.baseVal;
          const labels = [...svg.querySelectorAll('text')].filter((t) => {
            for (let p = t; p && p !== svg; p = p.parentElement) {
              const st = getComputedStyle(p);
              if (st.opacity === '0' || st.visibility === 'hidden' || st.display === 'none') return false;
            }
            return t.getBoundingClientRect().width > 0;
          });
          for (const t of labels) {
            const b = t.getBBox();
            if (b.x < -1 || b.y < -1 || b.x + b.width > vb.width + 1 || b.y + b.height > vb.height + 1)
              issues.push('SVG text clipped: ' + t.textContent);
          }
          for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
            const a = labels[i].getBBox(), b = labels[j].getBBox();
            const area = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x))
              * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
            if (area > 0.25 * Math.min(a.width * a.height, b.width * b.height))
              issues.push('SVG text overlaps: ' + labels[i].textContent + ' / ' + labels[j].textContent);
          }
          for (const n of svg.querySelectorAll('*')) for (const a of n.attributes)
            if (/NaN|undefined|Infinity/.test(a.value)) issues.push('invalid SVG attribute: ' + a.name);
        }
        return issues;
      });
      if (issues.length) failures.push({ chapter: ref.chapter, id: ref.id, action, issues });
    }
    async function ranges(ref) {
      const count = await page.locator('#viz-check input[type=range]').count();
      for (let i = 0; i < count; i++) for (const point of ['min', 'max', 'mid']) {
        const slider = page.locator('#viz-check input[type=range]').nth(i);
        if (!await slider.isVisible() || !await slider.isEnabled()) continue;
        await slider.evaluate((s, point) => {
          s.value = point === 'mid' ? (Number(s.min) + Number(s.max)) / 2 : s[point];
          s.dispatchEvent(new Event('input', { bubbles: true }));
        }, point);
        await inspect(ref, 'slider ' + i + ' ' + point);
      }
    }
    for (const ref of refs) {
      await mount(ref);
      await inspect(ref, 'initial');
      // Exercise sliders in every tab, not only whichever tab is left after clicking all buttons.
      const groups = await page.locator('#viz-check [role=radiogroup]').count();
      for (let g = 0; g < groups; g++) {
        const options = await page.locator('#viz-check [role=radiogroup]').nth(g).locator('button').count();
        for (let j = 0; j < options; j++) {
          await page.locator('#viz-check [role=radiogroup]').nth(g).locator('button').nth(j).evaluate((b) => b.click());
          await inspect(ref, 'tab ' + g + ':' + j);
          await ranges(ref);
          const checks = await page.locator('#viz-check input[type=checkbox]').count();
          for (let c = 0; c < checks; c++) for (let t = 0; t < 2; t++) {
            await page.locator('#viz-check input[type=checkbox]').nth(c).evaluate((b) => b.click());
            await inspect(ref, 'checkbox ' + c);
          }
        }
      }
      await ranges(ref);
      // Remount, then try every ordinary button. Auto-play has its own lifecycle check below.
      await mount(ref);
      const buttons = await page.locator('#viz-check button:not([role=radio])').count();
      for (let i = 0; i < buttons; i++) for (let n = 0; n < 3; n++) {
        const b = page.locator('#viz-check button:not([role=radio])').nth(i);
        if (!await b.count() || !await b.isVisible() || !await b.isEnabled()) continue;
        const label = await b.innerText();
        if (label === '自动走完' || label === '停止') continue;
        await b.evaluate((b) => b.click());
        await inspect(ref, 'button ' + label + ' ' + n);
      }
    }

    // Check quantities through the same controls used by readers, including defined limits.
    await mount(refs.find(r => r.id === 'slope-descent' && r.props.mode === 'slope'));
    const xControl = page.locator('#viz-check input[type=range]');
    await xControl.fill('0');
    assert.match(await page.locator('.sd-read').innerText(), /精确值为 0\.000001/);
    await xControl.fill('4.5');
    assert.ok(await page.locator('.sd-rise').evaluate(path => {
      const triangle = path.getBBox(), plot = path.ownerSVGElement.querySelector('clipPath rect').getBBox();
      return triangle.x >= plot.x && triangle.y >= plot.y &&
        triangle.x + triangle.width <= plot.x + plot.width + 0.01 &&
        triangle.y + triangle.height <= plot.y + plot.height + 0.01;
    }));

    // In either window the SVG must preserve the Euclidean geometry of the displayed word vectors.
    await mount(refs.find(r => r.id === 'cooccur-svd'));
    const svd = page.locator('#viz-check');
    for (const windowSize of [1, 2]) {
      await svd.getByRole('radio').nth(windowSize - 1).click();
      await svd.getByRole('button', { name: '全部数完' }).click();
      const points = await svd.locator('.cs-svg .cs-pt').evaluateAll(circles => circles.map(c => {
        const label = c.parentElement.querySelector('title').textContent;
        const coords = label.slice(label.indexOf('(') + 1, -1).split(',').map(Number);
        return { coords, x: c.cx.baseVal.value, y: c.cy.baseVal.value };
      }));
      assert.equal(points.length, 8);
      const origin = points[0], end = points[1];
      const unit = (origin.y - end.y) / (end.coords[1] - origin.coords[1]);
      assert.ok(unit > 0);
      for (const p of points) {
        // Tooltips round coordinates to three decimal places.
        assert.ok(Math.abs((p.x - origin.x) / unit - (p.coords[0] - origin.coords[0])) < 0.003);
        assert.ok(Math.abs((origin.y - p.y) / unit - (p.coords[1] - origin.coords[1])) < 0.003);
      }
    }

    await mount(refs.find(r => r.id === 'softmax'));
    const scores = page.locator('#viz-check input[type=range]');
    for (const slider of await scores.all()) await slider.fill('0');
    assert.match(await page.locator('#viz-check').innerText(), /banking、crises、problems、the、zebra 并列最高（0\.200）/);

    await mount(refs.find(r => r.id === 'optimizers'));
    await page.getByRole('slider', { name: '动量的 β₁' }).fill('0');
    assert.equal(await page.locator('.op-path.mom').getAttribute('points'), await page.locator('.op-path.sgd').getAttribute('points'));
    assert.match(await page.locator('.op-status').innerText(), /轨迹与 SGD 完全重合/);

    await mount(refs.find(r => r.id === 'soft-lookup'));
    await page.locator('#viz-check input[type=range]').fill('8');
    const softWeights = await page.locator('.sl-w').allTextContents();
    assert.equal(softWeights.length, 5);
    assert.ok(softWeights.every(text => Number(text) > 0 && Number(text) < 1));
    assert.match(await page.locator('.sl-sum').last().textContent(), /\[0\.4997, 0\.4988\]/);

    await mount(refs.find(r => r.id === 'perplexity'));
    for (const slider of await page.locator('#viz-check input[type=range]:visible').all()) await slider.fill('1');
    assert.equal(await page.locator('.pp-die b').textContent(), '1.0');

    // A never-seen history has no raw estimate. Smoothing and backing off yield different distributions.
    await mount(refs.find(r => r.id === 'ngram'));
    const countPane = page.locator('#viz-check .ng-pane');
    await countPane.locator('input[type=range]').first().fill('0');
    assert.deepEqual(await countPane.locator('tbody tr').evaluateAll(rows => rows.map(row =>
      Array.from(row.cells, cell => cell.textContent))), [
      ['books', '6', '1/4 = 25%', '6/10 = 60%'], ['exams', '2', '1/4 = 25%', '2/10 = 20%'],
      ['notes', '1', '1/4 = 25%', '1/10 = 10%'], ['bags', '1', '1/4 = 25%', '1/10 = 10%'],
    ]);
    await countPane.getByRole('button', { name: '恢复课件的数' }).click();
    assert.equal(await countPane.locator('table').count(), 0);
    assert.deepEqual(await countPane.locator('.ng-val').allTextContents(), ['0.400', '0.100', '0.500']);

    const countSliders = countPane.locator('input[type=range]');
    await countSliders.nth(2).fill('1000');
    assert.deepEqual(await countPane.locator('.ng-val').allTextContents(), ['0.000', '1.000', '0.000']);
    await countSliders.nth(1).fill('700');
    assert.deepEqual(await countPane.locator('.ng-val').allTextContents(), ['0.700', '0.300', '0.000']);

    await mount(refs.find(r => r.id === 'exp-log'));
    const expPlot = page.locator('svg[aria-label="y = exp(x) 的曲线"]');
    const point = await expPlot.locator('.el-dot').boundingBox();
    const end = await expPlot.evaluate(svg => {
      const p = new DOMPoint(330, 80).matrixTransform(svg.getScreenCTM());
      return { x: p.x, y: p.y };
    });
    await page.mouse.move(point.x + point.width / 2, point.y + point.height / 2);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y);
    await page.mouse.up();
    assert.equal(await page.getByRole('slider', { name: '分数 x' }).inputValue(), '3');
    assert.match(await expPlot.locator('.el-val').textContent(), /20.09/);

    await mount(refs.find(r => r.id === 'agent-loop'));
    for (let i = 1; i < 6; i++) await page.locator('[data-action=next]').click();
    assert.equal(await page.locator('.adv-trace li').count(), 6);
    assert.match(await page.locator('.viz-row output').innerText(), /6 \/ 6/);
    assert.equal(await page.locator('[data-action=next]').isDisabled(), true);
    assert.match(await page.locator('.adv-trace li').last().innerText(), /npm test/);
    await page.locator('[data-action=reset]').click();
    assert.equal(await page.locator('.adv-trace li').count(), 1);

    await mount(refs.find(r => r.id === 'bleu'));
    const candidate = page.locator('.adv-input'), score = page.locator('.adv-readings dd').first();
    await candidate.fill('the cat sat on the mat'); assert.equal(await score.innerText(), '1.000');
    await candidate.fill(''); assert.equal(await score.innerText(), '0.000');
    await candidate.fill('the the the the');
    assert.equal(await page.locator('.adv-table-wrap tbody td').last().innerText(), '2');

    await mount(refs.find(r => r.id === 'entropy-kl'));
    await page.locator('[role=radio]').nth(1).click();
    await page.locator('.adv-controls button').first().click();
    assert.deepEqual(await page.locator('.adv-controls input').evaluateAll(xs => xs.map(x => Number(x.value))), [0, 2.75]);
    await page.locator('.adv-controls button').last().click();
    assert.deepEqual(await page.locator('.adv-controls input').evaluateAll(xs => xs.map(x => Number(x.value))), [-2, 0.5]);

    await mount(refs.find(r => r.id === 'decoding'));
    assert.equal(await page.locator('.adv-readings dd').first().innerText(), 'A → A');
    await page.locator('[role=radio]').nth(1).click();
    assert.equal(await page.locator('.adv-readings dd').first().innerText(), 'B → B');

    await mount(refs.find(r => r.id === 'grpo'));
    await page.locator('.adv-sliders + .viz-row button').first().click();
    assert.equal(await page.locator('.adv-readings dd').last().innerText(), '0.000');
    assert.deepEqual(await page.locator('.adv-signed').allTextContents(), Array(4).fill('0.000'));

    await mount(refs.find(r => r.id === 'spec-decoding'));
    assert.equal(await page.locator('.adv-readings dd').last().innerText(), 'C');
    await page.locator('input[type=range]').fill('0');
    assert.equal(await page.locator('.adv-readings dd').last().innerText(), 'A');

    await mount(refs.find(r => r.id === 'rope'));
    const dot = page.locator('.adv-readings dd').last();
    const originalDot = await dot.innerText();
    await page.locator('input[type=range]').nth(1).fill('3');
    assert.equal(await dot.innerText(), originalDot);
    await page.locator('input[type=range]').first().fill('0');
    assert.equal(await dot.innerText(), '0.000');

    await mount(refs.find(r => r.id === 'tokens-by-language'));
    assert.deepEqual(await page.locator('.adv-bar strong').allTextContents(), ['21', '27', '30', '36']);
    await page.locator('[role=radiogroup]').first().getByRole('radio').nth(1).click();
    assert.deepEqual(await page.locator('.adv-bar strong').allTextContents(), ['75', '95', '88', '79']);

    // Step forwards and backwards, then reset. RAG must cite the selected question's evidence.
    for (const id of ['bpe', 'rag']) {
      const ref = refs.find((r) => r.id === id);
      await mount(ref);
      const next = page.locator('[data-action=next]'), back = page.locator('[data-action=back]');
      const reset = page.locator('[data-action=reset]');
      const questions = id === 'rag' ? [0, 1] : [0];
      for (const q of questions) {
        if (id === 'rag') await page.getByRole('radio').nth(q).click();
        const first = await page.locator('.lesson-panel').innerText();
        const last = id === 'bpe' ? 6 : 4;
        for (let n = 1; n <= last; n++) {
          await next.click(); await inspect(ref, 'forward ' + n);
        }
        assert.equal(await next.isDisabled(), true);
        if (id === 'bpe') assert.deepEqual(await page.locator('.lesson-panel > div:last-child .lesson-token').allTextContents(), ['_pi', 'er']);
        else assert.ok((await page.locator('.lesson-panel .vg-note').innerText()).includes('[D' + (q + 1) + ']'));
        for (let n = last; n > 0; n--) {
          await back.click(); await inspect(ref, 'back ' + n);
        }
        assert.equal(await page.locator('.lesson-panel').innerText(), first);
        await next.click(); await reset.click();
        assert.equal(await page.locator('.lesson-panel').innerText(), first);
      }
      if (id === 'rag') {
        const copy = await page.evaluate(() => CS224N.content.experimentCopy.rag);
        const panel = page.locator('.lesson-panel');
        // Rank by the first vector coordinate for question 0 and the second for question 1.
        const orders = [[0, 2, 3, 1], [1, 3, 2, 0]];
        async function changeK(k) {
          await page.getByRole('slider').evaluate((input, value) => {
            input.value = value;
            input.dispatchEvent(new Event('input', { bubbles: true }));
          }, k);
        }
        async function checkRetrieval(q, k, stage) {
          const selected = orders[q].slice(0, k);
          assert.equal(await panel.locator('h4').innerText(), copy.stages[stage]);
          assert.deepEqual(await panel.locator('tbody strong').allTextContents(), selected.map((i) => '✓ D' + (i + 1)));
          const prompt = panel.locator('.lesson-block');
          if (stage >= 3) {
            const docs = selected.map((i) => '[D' + (i + 1) + '] ' + copy.docs[i]);
            assert.equal(await prompt.textContent(), docs.join('\n') + '\n\n' + copy.questions[q]);
          } else assert.equal(await prompt.count(), 0);
          const answer = panel.locator('.vg-note');
          if (stage === 4) {
            const evidence = selected[0];
            assert.equal(await answer.textContent(), copy.answers[evidence] + ' [D' + (evidence + 1) + ']');
          } else assert.equal(await answer.count(), 0);
          await inspect(ref, 'question ' + q + ', K=' + k + ', stage ' + stage);
        }
        await page.getByRole('radio').nth(0).click();
        assert.equal(await panel.locator('h4').innerText(), copy.stages[0]);
        await changeK(1); await checkRetrieval(0, 1, 2);
        await next.click();
        await changeK(3); await checkRetrieval(0, 3, 3);
        await next.click();
        await changeK(4); await checkRetrieval(0, 4, 4);
        await page.getByRole('radio').nth(1).click(); await checkRetrieval(1, 4, 4);
        await changeK(1); await checkRetrieval(1, 1, 4);
      }
    }

    // A chosen token must never appear among its own causal inputs.
    const objectives = refs.find((r) => r.id === 'pretrain-objectives');
    await mount(objectives);
    await page.getByRole('radio').nth(2).click();
    const sentence = await page.evaluate(() => CS224N.content.experimentCopy['pretrain-objectives'].sentence);
    for (let i = 0; i < sentence.length; i++) {
      await page.getByRole('slider').evaluate((s, i) => { s.value = i + 1; s.dispatchEvent(new Event('input')); }, i);
      const row = page.locator('.lesson-panel .lesson-tokens');
      assert.deepEqual(await row.nth(0).locator('span').allTextContents(), ['[BOS]', ...sentence.slice(0, i)]);
      assert.deepEqual(await row.nth(1).locator('span').allTextContents(), [sentence[i]]);
      await inspect(objectives, 'causal position ' + (i + 1));
    }

    // Walk all decoder stages, including the late steps that three button presses do not reach.
    for (const id of ['attention-steps', 'seq2seq']) {
      const ref = refs.find((r) => r.id === id);
      for (const mode of id === 'seq2seq' ? ['测试时：逐词生成', '训练时：算损失'] : [null]) {
        await mount(ref);
        if (mode) await page.getByRole('radio', { name: mode, exact: true }).click();
        const next = page.getByRole('button', { name: '下一步 →', exact: true });
        let steps = 0;
        while (await next.isEnabled()) {
          await next.click(); await inspect(ref, 'decoder ' + mode + ' step ' + (++steps));
        }
        assert.equal(steps, id === 'attention-steps' ? 23 : 12);
        if (id === 'attention-steps') {
          await page.getByRole('button', { name: '看对齐热力图', exact: true }).click();
          await inspect(ref, 'completed heatmap');
        }
      }
    }
    const selfAttn = refs.find((r) => r.id === 'self-attn');
    await mount(selfAttn);
    for (const name of ['分数 XQ(XK)ᵀ', 'softmax 后的权重']) {
      await page.getByRole('radio', { name, exact: true }).click();
      for (let i = 0; i < 25; i++) {
        await page.locator('.sa-mat.is-big td:not(.sa-sum)').nth(i).click();
        assert.ok((await page.locator('.sa-note').innerText()).includes('第 ' + (Math.floor(i / 5) + 1) + ' 行第 ' + (i % 5 + 1) + ' 列'));
        await inspect(selfAttn, name + ' cell ' + i);
      }
    }

    // The controlled example must really use the RNN calculation and agree with s^11 at each scale.
    const vanish = refs.find((r) => r.id === 'vanishing');
    await mount(vanish);
    await page.getByRole('radio', { name: '真实 RNN：保持在 sigmoid 中央', exact: true }).click();
    for (const scale of [0.5, 1, 2, 4]) {
      await page.getByRole('slider', { name: '把 W_h 放大 / 缩小', exact: true }).evaluate((s, v) => {
        s.value = v; s.dispatchEvent(new Event('input', { bubbles: true }));
      }, scale);
      const values = await page.locator('.vg-svg .vg-val').allTextContents();
      assert.equal(values.length, 12);
      const parsed = values.map((s) => {
        const [m, e] = s.replace('−', '-').split('×10');
        const exp = e && [...e].map((c) => c === '⁻' ? '-' : String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))).join('');
        return Number(m) * (e ? 10 ** Number(exp) : 1);
      });
      parsed.forEach((v, k) => assert.ok(Math.abs(v / scale ** (11 - k) - 1) < 0.06));
      await inspect(vanish, 'controlled scale ' + scale);
    }
    // Undefined derivatives must be holes, not a filled point or a sloping bridge across the jump.
    await mount(refs.find((r) => r.id === 'activations'));
    for (const name of ['阈值函数', 'ReLU', 'leaky ReLU（k = 0.1）']) {
      await page.getByRole('radio', { name, exact: true }).click();
      await page.getByRole('slider', { name: 'z', exact: true }).evaluate((s) => {
        s.value = 0; s.dispatchEvent(new Event('input', { bubbles: true }));
      });
      assert.equal(await page.locator('.ac-fig').nth(1).locator('.ac-dot').isVisible(), false);
      assert.equal(await page.locator('.ac-fig').nth(1).locator('polyline').count(), 2);
    }
    // A running dependency parser must release its timer when a chapter is unmounted.
    const timers = await page.evaluate(() => {
      const originalSet = window.setInterval, originalClear = window.clearInterval;
      const active = new Set();
      window.setInterval = (...args) => { const id = originalSet(...args); active.add(id); return id; };
      window.clearInterval = (id) => { active.delete(id); return originalClear(id); };
      const box = document.querySelector('#viz-check'); box.innerHTML = '';
      box.append(CS224N.viz.experiment({ id: 'arc-standard' }));
      [...box.querySelectorAll('button')].find((b) => b.textContent === '自动走完').click();
      const during = active.size; CS224N.viz.unmountAll();
      const after = active.size; window.setInterval = originalSet; window.clearInterval = originalClear;
      return { during, after };
    });
    assert.deepEqual(timers, { during: 1, after: 0 });

    // Use the real chapter layout as well as the isolated experiment mounts.
    // The component inspector must expose a negative product and preserve zero one-hot overlap.
    const onehot = refs.find((r) => r.id === 'onehot-dense');
    await mount(onehot);
    const dimensions = page.locator('.od-panel input[type=range]');
    await dimensions.nth(1).focus();
    await dimensions.nth(1).press('Home');
    for (let k = 0; k < 3; k++) await dimensions.nth(1).press('ArrowRight');
    assert.equal(await page.locator('.od-detail').nth(1).innerText(), '−0.107 × 0.247 ≈ −0.026');
    assert.equal(await page.locator('.od-detail').nth(0).innerText(), '1 × 0 = 0');

    // The translation heatmap reads down each column in the source sentence's order.
    await mount(refs.find((r) => r.id === 'attention-steps'));
    await page.getByRole('button', { name: '看对齐热力图' }).click();
    const heatRows = page.locator('.at-table tr').filter({ has: page.locator('td') });
    assert.deepEqual(await heatRows.locator('th').allTextContents(), ['il', 'm’', 'a', 'entarté']);
    const me = await heatRows.evaluateAll((rows) => rows.map((row) => Number(row.cells[3].textContent)));
    assert.equal(me.indexOf(Math.max(...me)), 1);
    assert.ok(Math.abs(me.reduce((sum, w) => sum + w, 0) - 1) < 0.02);

    // Keyboard activation selects the original cell/block and leaves focus on its replacement.
    await mount(refs.find((r) => r.id === 'self-attn'));
    await page.locator('.sa-pick').nth(9).press('Enter');
    assert.equal(await page.locator('.sa-pick:focus').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('.sa-pick:focus').getAttribute('aria-label'),
      await page.locator('.sa-pick').nth(9).getAttribute('aria-label'));
    await mount(refs.find((r) => r.id === 'transformer-block'));
    await page.locator('.tb-box.is-ff').press('Space');
    assert.equal(await page.locator('.tb-box.is-ff.is-sel:focus').count(), 1);

    for (const [name, length] of [['编码器', 5], ['编码器-解码器', 13], ['解码器', 6]]) {
      await page.getByRole('radio', { name, exact: true }).click();
      const controls = page.locator('.tb-steps');
      for (let i = 0; i < length; i++) {
        await controls.getByRole('button', { name: '下一步' }).click();
        assert.equal(await page.locator('.tb-box[aria-pressed=true]').count(), 1);
        assert.equal(await controls.locator('output').innerText(), '步骤 ' + (i + 1) + ' / ' + length);
        assert.equal(await page.locator('.tb-cross.is-active').count(), Number(length === 13 && i === 8));
      }
      assert.ok(await controls.getByRole('button', { name: '下一步' }).isDisabled());
      await controls.getByRole('button', { name: '上一步' }).click();
      assert.equal(await page.locator('.tb-box.is-sel').count(), 1);
      await controls.getByRole('button', { name: '重置' }).click();
      assert.equal(await page.locator('.tb-box.is-sel').count(), 0);
    }

    await mount(refs.find(r => r.id === 'bptt-boundary'));
    const boundary = page.locator('#viz-check .visual-contents');
    for (const [i, expected] of [[0, [2, 4, 8, 16]], [1, [2, 4, 8, 8]], [2, [0, 0, 0, 0]]]) {
      await boundary.getByRole('radio').nth(i).click();
      const values = await boundary.evaluate(el => ['boundaryInput', 'secondState', 'loss', 'totalGrad']
        .map(key => Number(el.querySelector('[data-value="' + key + '"]').dataset.number)));
      assert.deepEqual(values, expected);
    }
    await mount(refs.find(r => r.id === 'kernel-pooling'));
    const pooling = page.locator('#viz-check .visual-contents');
    const estimate = pooling.locator('output[aria-live]');
    assert.match(await estimate.innerText(), /18\.00/);
    await pooling.getByRole('slider').first().fill('0');
    assert.match(await estimate.innerText(), /13\.43/);
    await pooling.getByRole('slider').nth(1).fill('2');
    assert.match(await estimate.innerText(), /16\.53/);

    const shapeRefs = refs.filter(r => r.id === 'shape-check');
    await mount(shapeRefs.find(r => r.chapter === 'c2-3'));
    await page.locator('#viz-check input[type=range]').nth(0).fill('4');
    await page.locator('#viz-check input[type=range]').nth(1).fill('5');
    assert.deepEqual(await page.locator('.sc-shape').allTextContents(), ['4 × 5', '5 × 1', '4 × 1', '4 × 5', '1 × 4']);
    assert.equal(await page.locator('.sc-cell').count(), 0);
    await mount(shapeRefs.find(r => r.chapter === 'c2-4'));
    await page.locator('#viz-check input[type=range]').nth(1).fill('5');
    await page.locator('.sc-cell').last().click();
    assert.match(await page.locator('.sc-note').innerText(), /−0\.086 × 3 ≈ −0\.26/);

    // Restore the chapter shell hidden by the isolated experiment mounts.
    await page.reload();
    // Recaps start at the step named in the summary and play only on request.
    for (const [chapter, ident, index] of [
      ['c5-4', 'transformer-assemble', 2], ['c5-5', 'transformer-assemble', 3],
      ['c6-3', 'three-pretrainings', 1], ['c7-1', 'rlhf-pipeline', 1],
    ]) {
      await page.goto((process.env.CS224N_BASE_URL || 'http://127.0.0.1:8224/') + '#/c/' + chapter);
      const recap = page.locator('details.lesson-film-recap').filter({ has: page.locator('[data-lesson-video="' + ident + '"]') });
      await recap.locator('summary').click();
      const movie = recap.locator('video');
      const start = await page.evaluate(([id, i]) => CS224N.content.videos[id].steps[i].start, [ident, index]);
      await page.waitForFunction(({ id, start }) => {
        const video = document.querySelector('[data-lesson-video="' + id + '"] video');
        return video && !video.seeking && video.readyState >= 2 && Math.abs(video.currentTime - start) < 0.1;
      }, { id: ident, start });
      assert.ok(await movie.evaluate(v => v.paused));
      assert.equal(await recap.locator('button').nth(index).getAttribute('aria-current'), 'step');
    }

    // A later chapter uses literal hex colors. A selected term must visibly use the current theme.
    await page.goto((process.env.CS224N_BASE_URL || 'http://127.0.0.1:8224/') + '#/c/c5-6');
    const formula = page.locator('.fx').filter({ has: page.locator('[data-fx-key="data"]') }).last();
    for (const theme of ['light', 'dark']) {
      if ((await page.locator('html').getAttribute('data-theme') === 'dark') !== (theme === 'dark')) await page.locator('#theme-toggle').click();
      const term = formula.locator('[data-fx-key="data"]').first();
      await term.click();
      assert.equal(await formula.locator('button[data-key="data"]').getAttribute('aria-pressed'), 'true');
      assert.ok(await term.evaluate(e => getComputedStyle(e).boxShadow !== 'none'));
      assert.ok((await formula.locator('.fx-explain').innerText()).trim().length > 0);
      await formula.locator('button.ghost').click();
      assert.equal(await formula.locator('[aria-pressed="true"]').count(), 0);
    }
    await page.locator('#theme-toggle').click();

    // Exercise the mobile control in a real chapter instead of the fixed 800px test mount.
    await page.setViewportSize({ width: 375, height: 850 });
    await page.reload();
    await page.goto((process.env.CS224N_BASE_URL || 'http://127.0.0.1:8224/') + '#/c/c4-5');
    const lstm = page.locator('[data-visual=lstm-cell]'), zoom = lstm.locator('.visual-zoom');
    await zoom.press('Enter');
    const viewport = lstm.locator('.visual-viewport');
    assert.equal(await zoom.getAttribute('aria-pressed'), 'true');
    assert.ok(await viewport.evaluate((v) => v.scrollWidth > v.clientWidth));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await zoom.press('Space');
    assert.equal(await zoom.getAttribute('aria-pressed'), 'false');
    assert.ok(await viewport.evaluate((v) => v.scrollWidth <= v.clientWidth + 1));
    await page.goto((process.env.CS224N_BASE_URL || 'http://127.0.0.1:8224/') + '#/c/c4-1');
    const mobileNgram = page.locator('[data-visual=ngram] .visual-contents');
    await mobileNgram.locator('input[type=range]').first().fill('0');
    assert.ok(await mobileNgram.evaluate(el => el.scrollWidth <= el.clientWidth + 1),
      'zero-context example must fit the visible card');
    await page.goto((process.env.CS224N_BASE_URL || 'http://127.0.0.1:8224/') + '#/c/c11-3');
    await page.waitForFunction(() => document.querySelector('.ch-title')?.textContent.startsWith('11.3'));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.goto((process.env.CS224N_BASE_URL || 'http://127.0.0.1:8224/') + '#/formulas');
    await page.locator('.fs-item').first().waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.ok(await page.locator('.fs-link').evaluateAll((links) =>
      links.every((link) => link.getBoundingClientRect().right <= innerWidth + 1)));
    await page.setViewportSize({ width: 1000, height: 900 });

    // Follow a formula back to its topic. The same address must work on a fresh load.
    const formulaLink = page.locator('.fs-link').first();
    const target = await formulaLink.getAttribute('href');
    await formulaLink.click();
    assert.equal(new URL(page.url()).hash, target);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#crumb-sec')?.textContent.includes('向量与点积'));
    const card = page.locator('.quiz-card').first();
    const number = card.locator('.quiz-number');
    const submit = card.locator('button.primary');
    await number.fill('4/2');
    await submit.click();
    assert.equal(await card.locator('.quiz-verdict').count(), 0);
    assert.equal(await card.locator('.warn-text').count(), 1);
    assert.equal(await page.evaluate(() => CS224N.quiz.results('c0-1')[0]), undefined);
    await number.fill('  +.4e1  ');
    await submit.click();
    assert.equal(await card.locator('.quiz-feedback.ok').count(), 1);
    await number.fill('4oops');
    await submit.click();
    assert.equal(await card.locator('.quiz-feedback.ok').count(), 0);
    assert.equal(await page.evaluate(() => CS224N.quiz.results('c0-1')[0].correct), true);
    // A chapter section jump preserves the calculation currently being typed.
    await page.locator('.flowbar [data-flow=end-quiz]').click();
    assert.equal(await number.inputValue(), '4oops');
    await page.locator('.note-area').fill('刚写好的点积笔记');
    await page.reload();
    assert.equal(await page.locator('.note-area').inputValue(), '刚写好的点积笔记');
    await page.locator('#toc-search').fill('13.5');
    assert.equal(await page.locator('#toc-results a').first().getAttribute('href'), '#/c/c13-5');
    await page.locator('#toc-search').fill('');

    // Reload first: fragment navigation alone would retain the temporary test DOM.
    await page.reload();
    const chapters = await page.evaluate(() => CS224N.content.chapters
      .map((c) => ({ id: c.id, title: c.title })));
    const chapterModes = {
      'c6-2': ['pretrain-objectives', 0], 'c6-3': ['pretrain-objectives', 2],
      'c7-2': ['bradley-terry', 0], 'c7-3': ['bradley-terry', 1],
      'c10-2': ['entropy-kl', 0], 'c11-4': ['entropy-kl', 1],
    };
    let chapterChecks = 0;
    for (const width of [800, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const chapter of chapters) {
        await page.goto((process.env.CS224N_BASE_URL || 'http://127.0.0.1:8224/') + '#/c/' + chapter.id);
        await page.waitForFunction((title) => document.querySelector('.ch-title')?.textContent.includes(title), chapter.title);
        const state = await page.evaluate(() => ({
          width: innerWidth, pageWidth: document.documentElement.scrollWidth,
          errors: document.querySelectorAll('.katex-error,.warn-text').length,
          ids: [...document.querySelectorAll('.visual[data-visual]')]
            .filter((e) => !e.querySelector('.visual-kind.video')).map((e) => e.dataset.visual).sort(),
          overflow: [...document.querySelectorAll('.visual,.math-display,table')]
            .filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 2 && !e.closest('.katex-mathml'))
            .map((e) => e.className),
        }));
        const defaultMode = chapterModes[chapter.id];
        if (defaultMode) {
          const [id, index] = defaultMode;
          const options = page.locator('.visual[data-visual="' + id + '"] [role=radio]');
          assert.equal(await options.nth(index).getAttribute('aria-checked'), 'true', chapter.id + ' default experiment mode');
        }
        assert.equal(state.pageWidth, state.width, chapter.id + ' page overflow');
        assert.equal(state.errors, 0, chapter.id + ' formula/loading error');
        assert.deepEqual(state.overflow, [], chapter.id + ' content overflow');
        assert.deepEqual(state.ids, refs.filter((r) => r.chapter === chapter.id).map((r) => r.id).sort(), chapter.id + ' mounted experiments');
        chapterChecks++;
      }
    }
    assert.deepEqual(errors, [], 'browser errors');
    assert.deepEqual(failures, [], 'visual layout/value failures');
    console.log(new Set(refs.map((r) => r.id)).size + ' visualizations, ' + refs.length + ' mounts, ' + states + ' checked states, ' + chapterChecks + ' chapter/viewport checks; browser regressions passed');
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
