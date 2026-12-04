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
    { id: 'p9', num: '9', title: 'RAG 与语言 Agent', intro: '模型参数里记住的知识会过时，纯靠生成文本也无法直接查资料或调用工具。9.1 章已讲解检索增强生成（RAG）如何把外部文档接入回答，待写的 9.2 与 9.3 章将讨论工具调用与语言 Agent。' },
    { id: 'p10', num: '10', title: '评测', intro: '大模型生成的是开放文本，单靠比对标准答案已很难判断好坏，跑分也容易被数据污染或提示词措辞干扰。计划编写的这一部分将梳理常用评测方法与人工评估思路，并结合案例说明怎样避开评测陷阱。' },
    { id: 'p11', num: '11', title: '推理', intro: '面对需要多步推演的问题，直接吐出答案很容易出错，逐字生成长文本又会遇到速度与显存瓶颈。后续章节将讨论如何提升模型的分步推理能力，并介绍加速解码与处理长上下文的办法。' },
    { id: 'p12', num: '12', title: '分词与多语言', intro: '按空格切词遇到生僻词就束手无策，也无法直接套用到中文这类没有空格的语言。之后将介绍子词切分（如 BPE）的原理，并分析词表设计如何影响多语言模型的效果与成本。' },
    { id: 'p13', num: '13', title: '影响、延伸与开放问题', intro: '模型越来越强，但编造事实、内部机制看不透以及社会风险仍未解决，应用也在从纯文本走向图文多模态。最后一部分将梳理幻觉、可解释性与多模态等尚未定论的开放问题。' },
  ];

  content.chain = [
    { label: '向量与概率', ch: 'c0-1' }, { label: '词向量', ch: 'c1-2' }, { label: 'word2vec', ch: 'c1-3' },
    { label: '神经网络', ch: 'c2-1' }, { label: '反向传播', ch: 'c2-5' }, { label: '依存句法', ch: 'c3-1' },
    { label: '语言模型', ch: 'c4-1' }, { label: 'RNN', ch: 'c4-2' }, { label: 'LSTM', ch: 'c4-5' }, { label: 'seq2seq', ch: 'c4-6' },
    { label: '注意力', ch: 'c5-1' }, { label: 'Transformer', ch: 'c5-3' }, { label: '预训练', ch: 'c6-1' }, { label: '后训练', ch: 'c7-1' },
    { label: '提示与参数高效微调', ch: 'c8-1' }, { label: '检索增强生成（RAG）', ch: 'c9-1' }, { label: '推理' },
  ];

  content.home = {
    kicker: 'Stanford CS224N（Winter 2026）非官方中文交互教材',
    title: '从词向量到大语言模型，按问题脉络自学 NLP',
    lead: '参照 Stanford CS224N（Winter 2026）的课程脉络编写，每章从一个具体问题出发，说明旧做法的局限，再推演新方法、公式、手算例子与交互实验。全书正文规划 62 章，附录另计，截至 9.1 章已完成 44/62 章，其余 9.2 至 13.5 共 18 章与附录仍在编写中。',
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
