/* 三种 Transformer (L05 p52–p66; T08 [66:31]–[71:55]; N07 §3.5–3.7): block diagrams of the decoder, the encoder and
 * the encoder-decoder. Switching between them changes only the mask on self-attention and the cross-attention
 * layer; those two are highlighted. Clicking a box explains it. Structure only, no numbers. */
(function (root) {
  'use strict';
  const C = root.CS224N;
  const { h, s, segmented, clear, button } = C.dom;

  const INFO = {
    emb: ['词嵌入 + 位置', '先查表取出每个词对应的词向量，再叠加上表示顺序的位置向量（第 5.3 章）。'],
    mself: ['掩码多头自注意力', '靠掩码限制每个词只能参考自身与前文（第 5.3 章），并用多组头并行计算缩放点积（第 5.4 章）。'],
    self: ['无因果掩码多头自注意力', '不加因果掩码，句子中每个真实词都能双向关注全部真实词，同时吸收左右语境（思路类似第 4.5 章的双向 RNN）；源端 PAD 位仍由填充掩码屏蔽。'],
    cross: ['交叉注意力', "解码器当前层经投影提供 query，代表当前译文位置的检索需求；编码器顶层每个真实位置的输出分别经不同的可学习投影得到 key 和 value，分别负责相关性匹配与源句内容供给。计算时会施加 PAD 掩码，屏蔽源句中的填充位，确保注意力只分配给真实词元。"],
    norm: ['Add & Norm', "在原始 post-LN 结构 y = LayerNorm(x + Sublayer(x)) 中，细旁路线把子层输入 x 直接送到上方，与主支子层的输出逐元素相加。相加结果再按单个位置的特征维做层归一化，稳定后续层的数值分布。"],
    ff: ['前馈网络', '每个位置的向量各自通过同一个两层网络，用来引入非线性变换（第 5.3 章）。'],
    out: ['线性层 + softmax', '将顶层向量映射成与词表等长的打分，再经 softmax 换算为下一个词的概率分布。'],
  };
  const STACK = {
    decoder: ['emb', 'mself', 'norm', 'ff', 'norm', 'out'],
    encoder: ['emb', 'self', 'norm', 'ff', 'norm'],
    dec2: ['emb', 'mself', 'norm', 'cross', 'norm', 'ff', 'norm', 'out'],
  };
  const NOTE = {
    decoder: '解码器形态：用于语言模型，逐词向后生成文本；GPT-2、GPT-3 均采用这一架构（官方 notes）。',
    encoder: '编码器形态：面向整句双向表征的架构，其自注意力不加因果掩码，使各真实词都能双向融合上下文（源端 PAD 仍由填充掩码屏蔽）；第 6 部分介绍的 BERT 就属于此类架构。',
    'enc-dec': '编码器-解码器形态：即 Transformer 原论文面向机器翻译提出的架构。左侧编码器不加因果掩码、双向读取源句真实词（仅用填充掩码屏蔽源端 PAD），右侧解码器带因果掩码逐步生成译文，两者间增加了交叉注意力层。',
  };

  function mount(el) {
    let form = 'decoder', step = -1;
    const names = C.content.experimentCopy.common;
    const prev = button(names.back, () => select(step - 1));
    const next = button(names.next, () => select(step + 1));
    const reset = button(names.reset, () => select(-1));
    const count = h('output', { 'aria-live': 'polite' });
    function select(n) { step = n; render(); }
    const svg = s('svg', { class: 'viz-svg tb-svg', viewBox: '0 0 760 420', role: 'group', 'aria-label': 'Transformer 结构图' });
    const note = h('div.vg-note');
    el.append(h('div.viz-row', segmented([{ value: 'decoder', label: '解码器' }, { value: 'encoder', label: '编码器' }, { value: 'enc-dec', label: '编码器-解码器' }], form, (v) => { form = v; select(-1); }, '形态')), h('p.viz-note', "先选架构，按“下一步”从下往上读，或点方块跳看。编解码两塔会先走源句编码器，再追译文前缀。"),
      h('div.viz-row.tb-steps', prev, next, reset, count), svg, note);

    // the stack is drawn bottom-up from y0; labels go beside the dashed block, so no box can cover them
    function stack(keys, x, title, blockFrom, blockTo, y0, offset, inputLabel) {
      const g = s('g');
      const bh = 34, gap = 10;
      const ys = keys.map((_, i) => y0 - i * (bh + gap));
      g.append(s('text', { x: x + 110, y: 18, class: 'sl-title', style: 'text-anchor:middle', text: title }));
      g.append(s('line', { x1: x + 110, y1: y0 + bh + 18, x2: x + 110, y2: y0 + bh + 2, class: 'tb-flow', 'marker-end': 'url(#tb-in)' }));
      g.append(s('text', { x: x + 110, y: y0 + bh + 32, class: 'tb-in', text: inputLabel }));
      // the repeated block
      const top = ys[blockTo] - 6, bottom = ys[blockFrom] + bh + 6;
      g.append(s('rect', { x: x - 10, y: top, width: 240, height: bottom - top, rx: 10, class: 'tb-block' }));
      g.append(s('text', { x: x - 16, y: top + 16, class: 'tb-rep', text: '堆叠多层' }), s('text', { x: x - 16, y: top + 32, class: 'tb-rep small', text: '（各层参数独立）' }));
      // residual: the input of each sublayer also goes round it, straight into the Add & Norm above
      keys.forEach((k, i) => {
        if (k !== 'norm' || i < 1) return;
        const y1 = ys[i - 1] + bh + gap / 2, y2 = ys[i] + bh / 2;
        g.append(s('path', { d: 'M' + (x + 110) + ',' + y1 + ' H' + (x - 4) + ' V' + y2 + ' H' + (x - 1), class: 'tb-res' + (step === offset + i ? ' is-active' : ''), 'marker-end': 'url(#tb-res)' }));
        if (i === keys.indexOf('norm')) g.append(s('text', { x: x - 8, y: (y1 + y2) / 2 + 4, class: 'tb-res-label', text: '残差' }));
      });
      keys.forEach((k, i) => {
        if (i > 0) g.append(s('line', { x1: x + 110, y1: ys[i - 1], x2: x + 110, y2: ys[i] + bh, class: 'tb-flow' + (step === offset + i ? ' is-active' : '') }));
        const cls = 'tb-box is-' + k + (step === offset + i ? ' is-sel' : '');
        const position = x + '-' + i;
        const box = s('g', { class: cls, role: 'button', tabindex: 0, 'data-position': position, 'aria-pressed': String(step === offset + i),
          'aria-label': title + '：' + INFO[k][0], style: 'cursor:pointer' });
        box.append(s('rect', { x, y: ys[i], width: 220, height: bh, rx: 7 }), s('text', { x: x + 110, y: ys[i] + 22, text: INFO[k][0] }));
        if (k === 'mself') box.append(s('text', { x: x + 226, y: ys[i] + 22, class: 'tb-tag is-mask', text: '掩码' }));
        if (k === 'cross') box.append(s('text', { x: x + 226, y: ys[i] + 22, class: 'tb-tag is-cross', text: '交叉' }));
        box.addEventListener('click', () => select(offset + i));
        box.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          select(offset + i);
          svg.querySelector('[data-position="' + position + '"]').focus();
        });
        g.append(box);
      });
      return { g, ys, bh };
    }

    function render() {
      clear(svg);
      const mk = (id, cls) => s('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: cls }));
      svg.append(s('defs', mk('tb-head', 'tb-headp'), mk('tb-in', 'tb-inp'), mk('tb-res', 'tb-resp')));
      // the canvas is as tall as the tallest stack of this form
      const n = form === 'enc-dec' ? STACK.dec2.length : STACK[form].length, y0 = 34 + (n - 1) * 44;
      svg.setAttribute('viewBox', '0 0 760 ' + (y0 + 34 + 40));
      if (form === 'enc-dec') {
        const e = stack(STACK.encoder, 120, '编码器', 1, 4, y0, 0, "源句词元");
        const d = stack(STACK.dec2, 500, '解码器', 1, 6, y0, STACK.encoder.length, "译文前缀（含起始符）");
        svg.append(e.g, d.g);
        const fromY = e.ys[4] + 4, toY = d.ys[3] + d.bh / 2;
        svg.append(s('path', { d: 'M340,' + fromY + ' C 430,' + (fromY - 60) + ' 440,' + toY + ' 494,' + toY, class: 'tb-cross' + (step === STACK.encoder.length + STACK.dec2.indexOf('cross') ? ' is-active' : ''), 'marker-end': 'url(#tb-head)' }));
        svg.append(s('text', { x: 417, y: Math.min(fromY, toY) - 30, class: 'tb-tag is-cross', style: 'text-anchor:middle', text: '编码器输出 → key、value' }));
      } else {
        const keys = STACK[form];
        const st = stack(keys, 270, form === 'decoder' ? '解码器' : '编码器', 1, 4, y0, 0, '输入词');
        svg.append(st.g);
      }
      const path = form === 'enc-dec' ? STACK.encoder.concat(STACK.dec2) : STACK[form];
      const sel = path[step];
      prev.disabled = reset.disabled = step < 0;
      next.disabled = step === path.length - 1;
      count.textContent = names.step + ' ' + (step + 1) + ' / ' + path.length;
      clear(note);
      note.append(sel ? h('div', h('b', INFO[sel][0] + '：'), INFO[sel][1]) : h('div', NOTE[form]));
      note.append(h('div.viz-note', '图示按原始 Transformer 的 post-norm 排布：注意力与前馈子层均先加残差，再过 LayerNorm；实际模型也常用第 5.4 章的 pre-norm 变体。“掩码”与“交叉”标出了三种架构的核心差异；编码器顶部输出层视任务而定。点任意方块看详情。'));
    }
    render();
  }

  C.viz.register('transformer-block', { title: '三种 Transformer 结构', mount });
})(window);
