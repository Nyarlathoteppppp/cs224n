/* 编码器-解码器 (L04 p53–p58; L05 p16–p21): “il m' a entarté” → “he hit me with a pie”. Step through the encoder
 * reading the source, the hand-over of its last state (the only channel: the bottleneck), and the decoder writing.
 * Two modes as on the slides: test time (each output fed back as the next input) and training time (true target
 * words as inputs, one loss J_t per step, backpropagation end to end). Structure only, no numbers. */
(function (root) {
  'use strict';
  const C = root.CS224N;
  const { h, s, segmented, button, clear } = C.dom;

  const SRC = ['il', 'm’', 'a', 'entarté'];
  const TGT_IN = ['<START>', 'he', 'hit', 'me', 'with', 'a', 'pie'];
  const TGT_OUT = ['he', 'hit', 'me', 'with', 'a', 'pie', '<END>'];
  // test time: a made-up alternative at step 5 (“the” for “a”, 课件外) shows that the decoder's own output, right or wrong,
  // becomes its next input; at training time the input is always the true word
  const TEST_OUT = ['he', 'hit', 'me', 'with', 'the', 'pie', '<END>'];
  const TEST_IN = ['<START>'].concat(TEST_OUT.slice(0, 6));

  function mount(el) {
    let mode = 'test', k = 0;
    const N = SRC.length + 1 + TGT_IN.length;   // encoder steps, hand-over, decoder steps
    const W = 760, H = 270;
    const svg = s('svg', { class: 'viz-svg s2-svg', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': '编码器-解码器' });
    const cap = h('div.s2-cap');
    const prev = button('← 上一步', () => { k = Math.max(0, k - 1); render(); });
    const next = button('下一步 →', () => { k = Math.min(N, k + 1); render(); });
    const all = button('全部走完', () => { k = N; render(); });
    const reset = button('重来', () => { k = 0; render(); });
    el.append(h('p.viz-note', '此图仅演示流程，并未运行翻译模型。测试模式里的英文词是预设样例；训练模式顶部展示的是标准译文，用作计算损失的参照目标，不表示模型已经猜对。'), h('div.viz-row', segmented([{ value: 'test', label: '测试时：逐词生成' }, { value: 'train', label: '训练时：算损失' }], mode, (v) => { mode = v; k = 0; render(); }, '阶段'), prev, next, all, reset), svg, cap);

    const ex = (i) => 40 + i * 64, dx = (j) => 330 + j * 60, cy = 150;
    function cell(x, y, cls, on) { return s('rect', { x: x - 20, y: y - 18, width: 40, height: 36, rx: 7, class: 's2-cell ' + cls + (on ? ' is-on' : '') }); }
    function arrow(x1, y1, x2, y2, cls) { return s('line', { x1, y1, x2, y2, class: 's2-arrow ' + cls, 'marker-end': 'url(#s2-head-' + cls.split(' ')[0] + ')' }); }

    function render() {
      clear(svg);
      const defs = s('defs');
      ['enc', 'dec', 'feed', 'bot', 'back'].forEach((c) => defs.append(s('marker', { id: 's2-head-' + c, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 's2-headp-' + c }))));
      svg.append(defs);
      svg.append(s('text', { x: ex(0) - 20, y: 28, class: 's2-title is-enc', text: '编码器RNN：读入法语' }), s('text', { x: dx(0) - 20, y: 28, class: 's2-title is-dec', text: '解码器RNN：生成英语（条件语言模型）' }));
      // encoder
      SRC.forEach((w, i) => {
        const on = k > i;
        if (i > 0) svg.append(arrow(ex(i - 1) + 21, cy, ex(i) - 22, cy, 'enc' + (on ? '' : ' is-off')));
        svg.append(cell(ex(i), cy, 'is-enc' + (i === SRC.length - 1 ? ' is-last' : ''), on));
        svg.append(arrow(ex(i), cy + 52, ex(i), cy + 20, 'enc' + (on ? '' : ' is-off')), s('text', { x: ex(i), y: cy + 68, class: 's2-word' + (on ? '' : ' is-off'), text: w }));
      });
      // hand-over: the bottleneck
      const handed = k > SRC.length;
      svg.append(s('path', { d: 'M' + (ex(3) + 21) + ',' + cy + ' C' + (ex(3) + 50) + ',' + (cy - 60) + ' ' + (dx(0) - 60) + ',' + (cy - 60) + ' ' + (dx(0) - 22) + ',' + cy, class: 's2-arrow bot' + (handed ? '' : ' is-off'), 'marker-end': 'url(#s2-head-bot)' }));
      svg.append(s('text', { x: dx(0) - 34, y: cy - 62, style: 'text-anchor:end', class: 's2-bot-label' + (handed ? '' : ' is-off'), text: '唯一桥梁：最终隐状态' }));
      svg.append(s('text', { x: dx(0) - 20, y: 46, class: 's2-sub', text: mode === 'test' ? '输入行：沿粉色虚线传回的上一步生成词，错对都接着用' : '输入行：填平行语料里的标准译文，不看模型预测' }));
      if (mode === 'train') svg.append(s('text', { x: dx(0) - 20, y: 62, class: 's2-sub', text: '上方词：监督目标；按模型分给该目标词的概率算 J' }));
      const IN = mode === 'test' ? TEST_IN : TGT_IN, OUT = mode === 'test' ? TEST_OUT : TGT_OUT;
      // decoder
      IN.forEach((w, j) => {
        const step = SRC.length + 1 + j, on = k >= step + 1, cur = k === step + 1;
        if (j > 0) svg.append(arrow(dx(j - 1) + 21, cy, dx(j) - 22, cy, 'dec' + (on ? '' : ' is-off')));
        svg.append(cell(dx(j), cy, 'is-dec' + (cur ? ' is-cur' : ''), on));
        svg.append(arrow(dx(j), cy + 52, dx(j), cy + 20, 'dec' + (on ? '' : ' is-off')));
        svg.append(s('text', { x: dx(j), y: cy + 68, class: 's2-word' + (on ? '' : ' is-off') + (mode === 'test' && j > 0 ? ' is-fed' : '') + (w !== TGT_IN[j] ? ' is-wrong' : ''), text: w }));
        svg.append(arrow(dx(j), cy - 20, dx(j), cy - 44, 'dec' + (on ? '' : ' is-off')));
        svg.append(s('text', { x: dx(j), y: cy - 52, class: 's2-out' + (on ? '' : ' is-off') + (OUT[j] !== TGT_OUT[j] ? ' is-wrong' : ''), text: OUT[j] }));
        if (mode === 'test' && j < IN.length - 1 && on) {
          svg.append(s('path', { d: 'M' + (dx(j) + 14) + ',' + (cy - 56) + ' C' + (dx(j) + 34) + ',' + (cy - 56) + ' ' + (dx(j) + 26) + ',' + (cy + 62) + ' ' + (dx(j + 1) - 16) + ',' + (cy + 62), class: 's2-arrow feed', 'marker-end': 'url(#s2-head-feed)' }));
        }
        if (mode === 'train' && on) svg.append(s('text', { x: dx(j), y: cy - 72, class: 's2-loss', text: 'J' + (j + 1) }));
      });
      if (mode === 'test') svg.append(s('text', { x: dx(6) + 20, y: cy - 75, class: 's2-note-t', text: '每步挑概率最高的词（argmax），传给下步作输入' }));
      if (mode === 'train' && k === N) {
        svg.append(s('line', { x1: dx(6) + 10, y1: cy + 92, x2: ex(0) - 10, y2: cy + 92, class: 's2-arrow back', 'marker-end': 'url(#s2-head-back)' }));
        svg.append(s('text', { x: (ex(0) + dx(6)) / 2, y: cy + 108, class: 's2-back-label', text: 'J = (J1 + … + J7) / 7，梯度从解码器反传至编码器（端到端）' }));
      }
      // caption
      clear(cap);
      let title, text;
      if (k === 0) { title = '初始状态'; text = '编码器隐状态先初始化为全 0，请点“下一步”。'; }
      else if (k <= SRC.length) { title = '编码器读取 “' + SRC[k - 1] + '”'; text = '编码器本质上是个 RNN（这类早期翻译系统常用 LSTM），按顺序逐词读入法语。此阶段不生成译词，只不断刷新隐状态。' + (k === SRC.length ? '收完句尾词后，此刻的隐状态便充当整句法语的向量编码。' : ''); }
      else if (k === SRC.length + 1) { title = '交接点：瓶颈'; text = '编码器末尾的隐状态会直接赋给解码器充当初始状态。解码器能用到的源句信息都得经过这条定长向量，细节可能在这里丢失，课件称之为“瓶颈”。'; }
      else {
        const j = k - SRC.length - 2;
        const IN = mode === 'test' ? TEST_IN : TGT_IN, OUT = mode === 'test' ? TEST_OUT : TGT_OUT;
        title = '解码第 ' + (j + 1) + ' 步：读入 “' + IN[j] + '”，' + (mode === 'test' ? '生成' : '监督目标词') + ' “' + OUT[j] + '”';
        text = mode === 'test'
          ? (j === 0 ? '首步送入代表句首的起始标记 <START>。' : OUT[j - 1] !== TGT_OUT[j - 1] ? '此处喂入上一步模型自己生成的 the，虽然参考译文在这里用了 a；当前步在 the 后面继续生成。' : OUT[j] !== TGT_OUT[j] ? '当前步生成了 the，与参考译文的 a 不同（课件外的示例）。测试阶段看不到参考译文，下一步将读入 the。是否可用定冠词，还要看上下文。' : '这一步读入上一步模型自己生成的词。') + '解码器本身属于语言模型，由于它的初始状态来自法语编码，因此称为条件语言模型。' + (TGT_OUT[j] === '<END>' ? '输出 <END>，本句翻译完成。' : '')
          : '训练阶段，每步喂入平行语料中的真实英文词（teacher forcing），并在输出端计算损失 J' + (j + 1) + ' = −log P(标准词 “' + TGT_OUT[j] + '”)。' + (j === TGT_IN.length - 1 ? '把这七步的损失求平均，便得到整句的总损失。' : '');
      }
      cap.append(h('div.s2-cap-title', title), h('div.s2-cap-text', text));
      prev.disabled = k === 0; next.disabled = all.disabled = k === N;
    }
    render();
  }

  C.viz.register('seq2seq', { title: '编码器与解码器', mount });
})(window);
