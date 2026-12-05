/* Course structure, home page text and the shared content containers.
 * Chapter files call CS224N.content.addChapters([...]); visual specs live in data/visuals.js. */
(function (root) {
  'use strict';
  const C = root.CS224N = root.CS224N || {};
  const content = C.content = C.content || {};
  content.chapters = content.chapters || [];
  content.visuals = content.visuals || {};
  content.videoSpecs = content.videoSpecs || {};
  content.videos = content.videos || {};
  content.glossary = content.glossary || [];

  /** Chapters are kept in course order: by part, then by their position in the file. */
  content.addChapters = function (list) {
    list.forEach((c) => {
      if (content.chapters.some((x) => x.id === c.id)) throw new Error('duplicate chapter id ' + c.id);
      content.chapters.push(c);
    });
    const order = content.parts.map((p) => p.id);
    content.chapters.sort((a, b) => order.indexOf(a.part) - order.indexOf(b.part) || a.seq - b.seq);
  };

  content.parts = [
    { id: 'p0', num: '0', title: '数学工具箱', intro: '怎么衡量两个词有多接近，又怎么按误差一步步调整模型参数，单靠高中数学还不够用。这里按需补齐向量、概率与梯度等工具，后面章节随时可直接调用。' },
    { id: 'p1', num: '1', title: '词向量', intro: '只给每个词编一个互不相关的编号，计算机就看不出“茶”和“咖啡”比“桌子”更接近。你会学到如何利用上下文分布构造稠密词向量（如 word2vec 与 GloVe），并判断词向量质量的好坏。' },
    { id: 'p2', num: '2', title: '神经网络与反向传播', intro: '单靠简单的线性加权，很难结合上下文判断“Paris”是不是地名这类复杂模式。这里会引入多层神经网络，带你手推梯度、理解反向传播（backpropagation）以及常见的训练稳定方法。' },
    { id: 'p3', num: '3', title: '依存句法分析', intro: '只把句子当成一串词，很容易搞混谁修饰谁。你会看到如何用依存句法树刻画词与词的修饰关系，并用神经网络一步步预测建树动作。' },
    { id: 'p4', num: '4', title: '语言模型与 RNN', intro: '只靠统计固定长度词串的频率，既记不住更早的上文，也难应对没见过的词组。本部分从循环神经网络（RNN）出发，分析长距离记忆为何容易衰减，并过渡到 LSTM 与用于翻译的序列到序列架构。' },
    { id: 'p5', num: '5', title: '注意力与 Transformer', intro: '把一整句话压进单个向量会丢掉细节，逐词循环处理也很难并行加速。你会先用注意力（attention）让模型直接回头查找相关词，再一步步搭出完整的 Transformer 结构。' },
    { id: 'p6', num: '6', title: '预训练', intro: '为每个具体任务从头收集标注数据成本太高，学到的模型也很难通用。本部分介绍先在大量无标注文本上做预训练的做法，并对比 BERT 与 GPT 等不同训练目标的取舍。' },
    { id: 'p7', num: '7', title: '后训练', intro: '只做过预训练的模型擅长按概率续写文本，却未必会遵循指令或区分回答好坏。这一部分从有监督指令微调（SFT）出发，分析基于人类反馈的强化学习（RLHF）与直接偏好优化（DPO）如何逐步把续写模型塑造为可用助手。对应第 8 讲。' },
    { id: 'p8', num: '8', title: '提示与参数高效微调', intro: '大模型的参数动辄数十亿，为每个任务重新训练全部参数开销太大。这里先看如何靠提示词和示例引导模型，再学 LoRA 这类只改动少量参数的微调方法。' },
    { id: 'p9', num: '9', title: 'RAG 与语言 Agent', intro: "查馆藏问答时，模型常凭印象编造展品年代，甚至把接口异常返回值当成事实直接作答。本部分从检索原文讲起，带你边看边按数值实验，逐项核对工具返回值，掌握让系统依证据采取行动的方法。" },
    { id: 'p10', num: '10', title: '评测', intro: "模型在公开榜单上得分亮眼，放到手头的真实任务里却频频翻车，让人摸不清哪项分数可信。本部分拆解基准、自动指标与人或模型评委的盲区，结合独立评测案例，让你边改数值边看透评测的门道。" },
    { id: 'p11', num: '11', title: '推理', intro: "同一个模型，有时生成缓慢、一遇长文就记混前后，有时想上半天反而把简单题绕错。本部分通过交互数值实验，带你权衡解码、推理训练与是否多想的取舍，并拆解投机解码与旋转位置编码的原理。" },
    { id: 'p12', num: '12', title: '分词与多语言', intro: "同一句话换种语言提问，接口账单突然翻倍，可用上下文也跟着缩水，初学者常摸不着头脑。本部分剖开分词器合并规则，带你边调数值边比对同义翻译的词元数差异，亲手算清隐藏的算力与调用成本。" },
    { id: 'p13', num: '13', title: '影响、延伸与开放问题', intro: "模型一本正经地胡说、看图答非所问，或有人宣称小模型已掌握推理，新手常难辨真假与风险。本部分聚焦幻觉、社会影响、可解释性、图文模型与小模型学习，带你边调数值边划清各项结论的证据边界。" },
    { id: 'appendix', num: 'A', title: "项目实践", intro: "读完各章概念，真正想自己做个小实验时却不知从哪下手，改完参数也说不清效果为何变化。附录提供独立的小项目示例，从界定问题、搭基线、做对照实验到误差分析，带你边按数值边走通完整流程。" },
  ];

  content.chain = [
    { label: '向量与概率', ch: 'c0-1' }, { label: '词向量', ch: 'c1-2' }, { label: 'word2vec', ch: 'c1-3' },
    { label: '神经网络', ch: 'c2-1' }, { label: '反向传播', ch: 'c2-5' }, { label: '依存句法', ch: 'c3-1' },
    { label: '语言模型', ch: 'c4-1' }, { label: 'RNN', ch: 'c4-2' }, { label: 'LSTM', ch: 'c4-5' }, { label: 'seq2seq', ch: 'c4-6' },
    { label: '注意力', ch: 'c5-1' }, { label: 'Transformer', ch: 'c5-3' }, { label: '预训练', ch: 'c6-1' }, { label: '后训练', ch: 'c7-1' },
    { label: '提示与参数高效微调', ch: 'c8-1' }, { label: '检索增强生成（RAG）', ch: 'c9-1' }, { label: '评测', ch: 'c10-1' }, { label: '推理', ch: 'c11-1' },
    { label: '分词与多语言', ch: 'c12-1' }, { label: '影响、延伸与开放问题', ch: 'c13-1' }, { label: '项目实践', ch: 'appendix-a' },
  ];

  content.home = {
    kicker: 'Stanford CS224N（Winter 2026）非官方中文交互教材',
    title: '从词向量到大语言模型，按问题脉络自学 NLP',
    lead: "这是一本从高中数学出发的自然语言处理中文自学教材，全书按问题一步步推演，搭配小规模数值例子和本地交互实验。正文与配套视频均可离线阅读播放，没有必须提交的作业，文末自测按需选做。",
    firstTime: [
      '**数学基础。** 具备高中数学基础即可起步。后面用到的向量、矩阵、概率、对数与导数都在第 0 部分按需补讲，各章开头也会列出前置概念与跳转链接。',
      '',
      '**阅读建议。**',
      '1. 每章先看开头的问题和旧做法的局限，先自己想一种改进办法，再看正文推演。',
      '2. 遇到公式可点开各项说明，配有交互实验的章节不妨改动参数，观察结果变化。',
      '3. 读完后可按需做章末自测题，确认自己能合上页面讲清本章主线。',
      '',
    ].join('\n'),
    howTo: [
      '- 左侧目录用圆点记录阅读状态。未读为空心点，已浏览为蓝点，在页底勾选已掌握后会变为绿点。',
      '- 全站可本地离线使用，进度、自测记录与笔记仅保存在当前浏览器。换设备或清缓存前，可在目录底部导出 Markdown 备份。',
      '- 目录顶部支持按标题与正文检索，顶栏提供术语、公式与综合测验入口，键盘 `Alt + ←` / `Alt + →` 可切换相邻章节。',
      '- 页面右上角可调整字号与深浅色主题。',
      '- 标有“课件外”的内容是补充的背景或近年案例，不属于 Winter 2026 课件原文。标有“延伸”的内容参考了往年课程材料。',
    ].join('\n'),
  };
})(window);
