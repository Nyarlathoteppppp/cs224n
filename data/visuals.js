/* Specs of every planned experiment and video (COURSE_MAP §4). A chapter shows the live experiment once it is
 * registered in js/viz/, and this spec card until then. “自造” numbers are labelled 课件外 on the page. */
(function (root) {
  'use strict';
  const content = root.CS224N.content;

  Object.assign(content.visuals, {
    'dot-product': { title: '点积与长度、夹角的关系', question: '两个向量的点积，为何在长度固定时才能单独反映方向是否相近？', what: '拖动平面上的两支箭头，画面会同步更新 $a\\cdot b$、$\\|a\\|\\|b\\|\\cos\\theta$ 及投影长度；当两支箭头转成直角时，点积归 0。', data: '由拖动操作实时决定。' },
    'matvec': { title: '理解矩阵乘向量', question: '把一个矩阵乘到一个向量上，究竟完成了哪几步运算？', what: '演示 3×2 矩阵乘 2 维向量的过程：既可逐行点亮“用该行与向量求点积”，也能切到“以向量各分量作权重把各列相加”的读法。', data: '构造的演示数值（课件之外）。' },
    'exp-log': { title: '为什么常取对数', question: '为什么目标函数里频频出现 log 和 exp？', what: '左侧展示多个概率相乘后迅速趋近 0；右侧取 log 把连乘转为连加，数值更稳妥。下方配有一条 exp 曲线，拖动上面的点能观察任意实数经 exp 后都落在正数区。', data: '构造的演示数值（课件之外）。' },
    'slope-descent': { title: '看斜率做梯度下降', question: '负梯度如何指明下降方向，更新步长又为何还依赖学习率？', what: '拖动 $x$，让 $f(x)=x^3$ 上的切线随之滑动并读出斜率（$x=1$ 处得 3，$x=4$ 处得 48）；接着在碗形曲线上按学习率 $\\alpha$ 逐次下降，若 $\\alpha$ 设得过大就会跨过谷底反复震荡。', data: '取自 CS224N 第 3 讲的 $x^3$ 算例，搭配自行构造的碗形曲线。' },
    'onehot-dense': { title: 'one-hot 对比稠密向量', question: '用 one-hot 编码时，为什么测不出 motel 和 hotel 意思接近？', what: '先将 motel 与 hotel 的 15 维 one-hot 向量按位相乘求和，点积正好为 0；再对 banking 与 monetary 的 8 维稠密向量逐维相乘累加，算得明显的正点积。', data: '沿用 CS224N 第 2 讲的原始数值。' },
    'skipgram-window': { title: '构造 word2vec 训练样本', question: 'word2vec 每次滑动窗口会提取哪些词对参与训练？', what: '在句段“…problems turning into banking crises as…”上移动中心词并调节窗口大小 $m$；画面会枚举当前全部 (中心词, 上下文词) 组合，并用箭头标出预测方向 $P(o\\mid c)$。', data: '摘自 CS224N 第 2 讲的示例原句。' },
    'softmax': { title: 'softmax 的三步变换', question: 'softmax 把打分转成概率，中间三步各起什么作用？', what: '拖动原始分数条，三列同步显示原始分数、exp 值与归一化概率；可见较大值被放大，较小值仍保留非零权重。', data: '构造的演示数值（课件之外）。' },
    'w2v-grad': { title: '更新方向 = 实际出现 − 模型期望', question: '为什么中心词向量的调整方向（即负梯度）正好等于“真实上下文减去模型期望”？', what: '在二维平面绘制中心词向量 $v_c$、真实上下文词向量 $u_o$ 及其余词向量 $u_w$，按模型预测概率对各词加权平均即得期望向量；每次点击“下一步”，$v_c$ 就沿负梯度移动一步，概率条随之刷新。', data: '构造的演示数值（课件之外）。' },
    'neg-sampling': { title: '负采样为何用 3/4 次方', question: '构建负采样概率时，为什么要把词频抬到 3/4 次方？', what: '并列摆放两组词频柱：一边是原始频率分布，一边是取 3/4 次方后的分布；拉动滑块可在 0 到 1 之间连续改变指数。', data: '构造的示例词频（课件之外）。' },
    'cooccur-svd': { title: '共现计数与 SVD 降维', question: '共现矩阵里的数字是怎么逐个统计的？降维之后呈何分布？', what: '按词序扫过三句话，把共现次数逐格累加 1 填入矩阵；再用 SVD 提取前两个维度，将这 8 个词画成二维散点。', data: '语料来自 CS224N 第 2 讲的三句例句，SVD 结果由程序实时算出。' },
    'analogy': { title: '向量加减做词类比', question: '类比题 man : woman :: king : ? 是如何靠向量运算求解的？', what: '在二维平面中将 man→woman 的位移箭头平移至 king 处，标出目标点 $x_b-x_a+x_c$，并高亮排除三个输入词后离它最近的词。', data: '构造的平面坐标（课件之外）。' },
    'window-ner': { title: '词窗口分类网络', question: '一个小型神经网络如何借周边词语判定 “Paris” 是否属于地名？', what: '拼接窗口内 5 个词向量 → 计算隐藏层 $h=f(Wx+b)$ → 得出打分 $s=u^\\top h$ → 输出概率 $\\sigma(s)$；点开任意一层都能核对具体数值。', data: '构造的演示数值（课件之外）。' },
    'activations': { title: '常见激活函数对比', question: '几种常用激活函数的图像有什么特点？对应的导数曲线又如何变化？', what: '函数曲线与导数曲线并排显示并标出不可导点；拖动 $x$ 查看对应取值，可切换阈值函数、sigmoid、tanh、ReLU、Leaky ReLU 与近似 GELU。', data: '依 CS224N 第 3 讲所列公式绘制。' },
    'why-nonlinear': { title: '为何离不开非线性', question: '就算连续堆叠多层线性变换，为什么切分边界依然只能是直线？', what: '平面上分布着两类样本点：纯线性层无论叠加多少层，分类边界始终笔直；插入 ReLU 后，分界线便能折弯。', data: '构造的示例数据（课件之外）。' },
    'shape-check': { title: '梯度的维度形状', question: '各步求出的梯度各自应当具备几行几列？', what: '自行设定维度 $n$ 与 $m$，界面会列出 $W$、$x$、$z$、$\\delta$ 及 $\\partial s/\\partial W$ 的尺寸，并逐格展开外积 $\\delta$（$n\\times1$）乘 $x^\\top$（$1\\times m$）的填充过程。', data: '记号体系沿用 CS224N 第 3 讲。' },
    'compgraph': { title: '计算图与反向传播', question: '反向传播是怎样顺着计算图把梯度一步步倒推回去的？', what: '以 $f=(x+y)\\cdot\\max(y,z)$ 为例展开计算图：先逐节点前向算出中间值，再逐层反向传递梯度；加法门、max 门、乘法门分别注出“分发、路由、互换”，默认输入下 $y$ 的两条支路梯度相加得 $2+3=5$，输入值可自由改动。', data: '默认取自 CS224N 第 3 讲的原例 $x=1,y=2,z=0$。' },
    'grad-check': { title: '数值梯度校验', question: '用有限差分去估算导数，误差究竟有多大？', what: '以 $x^3$ 为例并列对照解析导数、单侧差分与双侧差分；将步长 $h$ 从 $10^{-1}$ 调至 $10^{-6}$，观察误差如何变化。', data: '公式取自 CS224N 第 3 讲，配函数 $x^3$ 演示。' },
    'optimizers': { title: '对比 SGD、动量与 Adam', question: '几种常见优化器下山时走出的轨迹有何差异？', what: '在斜放的椭圆碗面上，同步画出三种优化器的下降轨迹；可调节学习率与 $\\beta$ 观察路径差异。', data: '自造函数（课件外）；更新公式来自官方讲义。' },
    'arc-standard': { title: '演练转移式依存分析', question: '转移系统如何按步骤把整棵依存树搭起来？', what: '界面分为栈、缓冲区和已建依存弧三列；可手动点击 SHIFT / LEFT-ARC / RIGHT-ARC 尝试操作，按“提示”按钮可查看这一步应选的动作。', data: '例句取自官方 notes 的 “He has good control .”，整棵完整依存树为本教材补充（非课件原图）。' },
    'ngram': { title: 'n-gram 统计语言模型', question: '怎么靠数次数算出 n-gram 概率？遇到零次会怎样？', what: '计数表 → 条件概率；试着把分子或分母改成 0：分母非零且分子为 0 时，估计概率就是 0（并非算错），分母为 0 时概率才无定义；再用 Reuters 三元模型做局部续写与逐词采样。', data: '统计数值直接取自 CS224N 第 4 讲。' },
    'bptt-boundary': {
      "title": "同一权重在两个时间步的梯度",
      "question": "梯度改变时，损失值能保持不变吗？",
      "what": "比较每一步边界处理的损失和梯度。",
      "data": "课件外标量算例，共用一个权重，只在末步计算损失。",
      "labels": {
        "weight": "共享权重 w",
        "modes": {
          "full": "完整反向传播",
          "detach": "传状态，截断梯度",
          "reset": "状态清零"
        },
        "forward": "前向传播值",
        "backward": "两次使用权重的梯度贡献",
        "firstState": "第一步后的状态 h₁",
        "boundaryInput": "第二步收到的状态",
        "secondState": "第二步后的状态 h₂",
        "loss": "最终损失 L",
        "firstGrad": "第一次使用 w",
        "secondGrad": "第二次使用 w",
        "totalGrad": "总梯度 dL/dw",
        "notes": {
          "full": "两次使用的权重都会影响最终损失。将它们的梯度贡献相加。",
          "detach": "沿用第一步算出的状态值，反向传播时在边界处把这个值当作常数。",
          "reset": "第二步接收零。在这个例子中，没有新的输入，所以输出也是零。"
        }
      }
    },
    'rnn-unroll': { title: '按时间步展开 RNN', question: 'RNN 读到每个词时依次做哪些计算？', what: '把句子 “the students opened their” 逐词展开，每步同步高亮共享的权重矩阵 $W$，并呈现各步的下一词概率分布与损失 $J^{(t)}$。', data: '沿用课件原句，搭配自设演示参数（课件外）。' },
    'perplexity': { title: '语言模型的困惑度', question: '困惑度是如何算出来的？为何能类比猜词的选项数？', what: '拖动滑块改变各步正确词的预测概率，先算负对数的平均值再取 exp；当各候选词概率相等时，结果恰好等于候选词总数。', data: '演示用自设数值（课件外）。' },
    'vanishing': { title: '梯度的消失与爆炸', question: '多步因子连乘为何会让梯度缩水或暴涨？', what: '上方含固定因子 $\\beta$、随机小 RNN 与特设平衡点小 RNN 三种模式，展示梯度反向传播的衰减或放大；下方独立演示按范数梯度裁剪。', data: '推导式引自官方 notes。' },
    'lstm-cell': { title: 'LSTM 的三道门控', question: 'LSTM 里的三个门各自负责控制哪部分信息？', what: '把 cell 状态画成横向主通道，三个门设为可调阀门；拨动门控数值，观察 $c^{(t)}$ 与 $h^{(t)}$ 的变化，并与每步整体覆写的普通 RNN 并排对照。', data: '公式取自官方 notes，演示数值为自设示例（课件外）。' },
    'seq2seq': { title: '编码器-解码器架构', question: 'seq2seq 如何完成整句翻译？信息卡在哪里？', what: '以“il m\' a entarté”与预设示意英语词“he hit me with a pie”为例，图示词元依次进入与编码器末状态瓶颈（非真实翻译输出）。', data: '例句取自 CS224N 第 4 讲。' },
    'attention-steps': { title: '注意力机制的逐步计算', question: '解码器在生成每个词时，怎么挑出要参考的原文位置？', what: '示例共 6 个解码步，每步先实际算出点积分数、softmax 柱状图与加权求和，再对应显示预设英文词标签，最后汇总成对齐热力图。', data: '沿用课件原句；隐状态为自设演示数值（课件外），权重按点积与 softmax 实算得出，英文输出词仅作流程示意的预设标签。' },
    'kernel-pooling': {
      "title": "用两个测温点估计沿河水温",
      "question": "远处测温点的权重怎样随带宽变化？",
      "what": "移动查询位置，调整带宽并比较两个权重。",
      "data": "课件外算例，用高斯核汇总两个测温点的读数。",
      "queryLabel": "查询位置 q",
      "bandwidthLabel": "带宽 σ",
      "chartLabel": "沿河实测与估计温度",
      "observedLabel": "实测温度",
      "curveLabel": "沿河估计温度",
      "queryPointLabel": "查询位置的估计值",
      "estimateLabel": "估计温度",
      "headers": [
        "传感器位置与温度",
        "归一化权重",
        "加权贡献"
      ]
    },
    'soft-lookup': { title: '精确查表与按权软查找', question: '注意力取信息和普通查字典有什么不同？', what: '左侧展示字典精确匹配，query 只命中唯一一个 key；右侧展示注意力机制，query 给每个 key 分配 0 到 1 之间的权重并混合取值。', data: '图示结构取自 CS224N 第 5 讲。' },
    'self-attn': { title: '自注意力中的 Q、K、V', question: 'Q、K、V 向量以及 n×n 的相关性分数表是如何算出来的？', what: '“Zuko made his uncle tea”：嵌入 → Q/K/V → 分数表 → 对整行分数做 softmax 归一化得到权重表 → 输出；点击分数表或权重表中的任意一格，可追溯它的计算来源。', data: '使用课件原句与自设演示数值（课件外）。' },
    'order-mask': { title: '位置编码与因果掩码', question: '词顺序怎么进入计算？生成时又怎么挡住未来信息？（双向编码器可不使用因果掩码）', what: '① 调换词序对比：不加位置向量时，输出仅随之换位；加入后数值随之改变。② 4×4 掩码演示（[START] The chef who）：右上三角填 −∞，经 softmax 后权重归 0。③ 正弦位置编码热力图。', data: '例句取自课件，具体数值为自设示例（课件外）。' },
    'scaling': { title: '点积为何要除以 √dₖ', question: '计算注意力分数时，为什么要把点积除以 $\\sqrt{d/h}$？', what: '拖动单头维度 $d_k$ 滑块，观察随机向量点积的散布范围、softmax 权重以及权重对分数的导数变化，并勾选“缩放”查看前后差异。', data: '固定随机种子生成的示例数据（课件外）。' },
    'layernorm': { title: 'LayerNorm', question: 'LayerNorm 是怎样一步步调整单个词向量的？', what: '演示单个词向量依次减去均值、除以标准差、乘 $\\gamma$ 再加 $\\beta$ 的过程，并标出均值与标准差仅由当前向量的 $d$ 个分量算得。', data: '演示用自设数值（课件外）。' },
    'transformer-block': { title: '三类 Transformer 结构', question: 'decoder、encoder 与 encoder-decoder 在模块连接上有哪些区别？', what: '通过三个页签切换统一采用 post-norm 顺序绘制的三种架构，点击各层查看说明；掩码、交叉注意力及所属模块随编码器、解码器堆栈构成而变化。', data: '架构图源自 CS224N 第 5 讲。' },
    'bpe': { title: 'BPE 子词逐步合并', question: 'BPE 每一步合并了哪一对相邻符号？（后期合并的已是多个字符组成的符号）', what: '左侧列出语料当前的切分状态，右侧统计相邻符号对的出现次数；点击“下一步”将最高频的一对合二为一，最后用学到的合并顺序切分新词 “_pier”。', data: '语料取自 CS224N 第 14 讲的 “Peter Piper” 示例。' },
    'pretrain-objectives': { title: '三种预训练目标对比', question: '掩码预测、片段替换和因果预测这三种预训练目标，各自能看到哪些上下文、要预测哪一部分？', what: '在三种预训练目标选项间切换同一段文字，在因果模式中拖动目标位置滑条，对比各自可见的输入范围与需要预测的目标位置。', data: '对应第 6.2–6.3 节；对比文字为自造示例。' },
    'scaling-law': { title: '算力与损失的缩放定律', question: '按幂律 $L = 2.57 C^{-0.048}$，训练算力 $C$ 增大时，模型损失 $L$ 在普通坐标与双对数坐标下如何变化？', what: '拖动算力 $C$ 滑条，同步观察普通坐标中的下降曲线与双对数坐标中的直线，查看当前算力对应的损失 $L$。', data: '对应第 6.4 节；拟合公式 $L = 2.57 C^{-0.048}$ 取自第 7 讲课件。' },
    'policy-gradient': { title: '四动作单步策略梯度更新', question: '每次随机采到一个动作后，策略梯度如何根据它的奖励调整各动作概率并改变期望奖励？', what: '点击采样按钮执行单步更新，也可随时重置。观察四种固定奖励（$-1, 0, 1, 2$）动作在更新前后的概率变化，以及期望奖励的升降。', data: '对应第 7.2 节；四种动作的固定奖励 $[-1, 0, 1, 2]$ 与初始概率均为自造数值。' },
    'bradley-terry': { title: '偏好模型与 DPO 损失计算', question: '两个回答的得分差或策略给胜出回答的概率，如何决定偏好胜率与负对数似然损失？', what: '在显式模式下拖动两项得分 $s_A$、$s_B$ 的滑条，或切到 DPO 模式拖动策略概率 $\\pi(A)$ 滑条，查看概率条、差值与偏好负对数似然的变化。', data: '对应第 7.2–7.3 节；两项得分与策略概率均为自造数值。' },
    'rlhf-kl': { title: 'KL 惩罚与闭式最优策略', question: '调节 KL 惩罚系数 $\\beta$ 时，最优策略如何在追求高奖励与贴近参考策略之间权衡？', what: '拖动 $\\beta$ 滑条，对比 5 个候选项的参考概率条与闭式最优概率条，观察概率分布如何在贴近参考策略与集中高奖励项之间移动，并查看 KL 散度与目标函数值。', data: '对应第 7.2–7.3 节；闭式最优策略公式取自第 8 讲课件，5 个候选项的参考概率与奖励为自造数值。' },
    'lora': { title: 'LoRA 低秩更新参数对比', question: '把 $d \\times k$ 的权重更新拆成 $d \\times r$ 与 $r \\times k$ 两个因子后，参数量何时大幅减少、何时反而更多？', what: '拖动维度 $d$、$k$ 与秩 $r$ 三个滑条，对比完整权重参数量 $dk$ 与两因子总参数量 $r(d+k)$ 及两者比例，观察低秩时如何省参数，以及 $r$ 较大时参数量反而超过完整权重。', data: '对应第 8.2 节；低秩分解原理取自第 9 讲课件，维度与秩均为自选数值。' },
    'rag': { title: '检索增强（RAG）五阶段演示', question: '检索增强（RAG）如何用向量检索挑出相关文档、拼入提示，并带引文给出回答？', what: '在两个示例问题间切换，拖动篇数 $K$（1–4）滑条并逐步查看 5 个阶段。观察手工二维向量点积与提示拼接的真实计算结果，以及最后展示的预设回答和引文。', data: '对应第 9.1 节；两个示例问题、文档二维向量及带引文的预设回答均为自造数据。' },
  });

  for (const [id, copy] of Object.entries(content.advancedExperimentCopy)) {
    const { title, question, what, data } = copy;
    content.visuals[id] = { title, question, what, data };
  }

  Object.assign(content.videoSpecs, {
    'distributional': { title: '词义如何从上下文浮现', question: '单靠观察一个词周围常出现的词，能猜出它的含义吗？', aha: 'banking 的多条相似上下文提供词义线索，但不等同于精确给出词义。' },
    'w2v-observed-expected': { title: '拉近与推开词向量的两股力', question: '在训练 word2vec 时，词向量是受哪两股作用力驱动移动的？', aha: '对单个训练词对的中心词输入向量而言，更新方向（负梯度）= 真实上下文输出向量 − 按预测概率加权的期望上下文输出向量：被真实上下文拉近，被模型自己猜出的平均方向推开。' },
    'glove-ratio': { title: '为何比较共现概率之比', question: 'GloVe 为什么看重两个共现概率的比值，而不直接看单个概率？', aha: 'GloVe 比值趋近 1 表明两词与目标词的关联强度相近，并非单纯抵消无关项，非无关词也可接近 1。' },
    'outer-product': { title: '梯度外积是怎么来的', question: '为什么矩阵梯度 $\\partial s/\\partial W$ 恰好等于 $\\delta$ 与 $x$ 的外积？', aha: '权重 $W_{ij}$ 只负责把输入 $x_j$ 连到输出 $z_i$，因此它的偏导数正好是 $\\delta_i x_j$。' },
    'backprop-graph': { title: '沿计算图一次求全梯度', question: '面对层层嵌套的复杂函数，如何一次把所有变量的梯度算全？', aha: '加法分发、乘法互换、两项不等时 max 把梯度路由给较大者；分叉处梯度相加。' },
    'rnn-vanishing': { title: '难记牢的 tickets', question: '当空格远在几十个词之后，为何 RNN 的梯度难以传回原句第 7 个词 “tickets”？', aha: '反向传播每退一步都要乘上相邻状态的导数矩阵，实际传回的梯度信号可能逐步衰减。' },
    'lstm-plus': { title: 'LSTM 的加法通道', question: 'LSTM 怎么把更早的信息留下来？', aha: '直接记忆路径经遗忘门相乘并累加更新；固定门控下历史信息可保留较久，但并非必然。' },
    'seq2seq-attention': { title: '翻译每个词时的关注点', question: '解码器生成每个译词时，重点参考了原句的哪几处？', aha: '注意力仅为各源词分配权重，权重热力图可观察软对应，不等于保证词间的语言学对齐。' },
    'self-attention': { title: '无因果掩码时自注意力看整句', question: '双向自注意力如何在整句各位置之间计算权重？', aha: '一次矩阵乘法就能算出 $n\\times n$ 的两两打分表，所有词对同步计算，支持并行处理。' },
    'transformer-assemble': { title: '组装一个 Transformer block', question: '只有自注意力，为什么还不够用？', aha: '图中的纯解码器模块含因果自注意力和逐位置前馈网络，每个子层都按 post-norm 顺序加上残差，再做层归一化。' },
    "three-pretrainings": {"title": "三种目标怎样决定能看见什么？", "question": "三种目标怎样决定能看见什么？", "aha": "编码器-解码器去噪示例把缺失片段合并为占位符，源端输入 I <X> 由编码器双向编码；解码器在交叉关注完整源端的同时，以因果掩码逐词生成目标首段 <X> like tea，监督目标是重建被替换的片段。此处 <X> 仅用于演示片段重建，不固定某一具体模型的特殊符号或起止标记细节。"},
    "rlhf-pipeline": {"title": "人类偏好怎样成为策略的学习信号？", "question": "人类偏好怎样成为策略的学习信号？", "aha": "策略优化阶段最大化 $r_\\phi(x,y) - \\beta D_{\\mathrm{KL}}(\\pi_\\theta \\| \\pi_{\\mathrm{ref}})$：以奖励模型得分为学习信号，同时用相对冻结参考策略 $\\pi_{\\mathrm{ref}}$ 的 KL 散度惩罚约束分布偏移。这是经典 RLHF 流程，各助手实际对齐方案不同，不声称每个助手都照此实现。"},
    "dpo-hidden-reward": {"title": "没有独立奖励模型如何学偏好？", "question": "没有独立奖励模型如何学偏好？", "aha": "将相对概率比值得到的隐式奖励差$\\log 4$代入Sigmoid，得A优于B的偏好预测概率$\\sigma(\\log 4)=1/(1+1/4)=0.8$，负对数损失为$-\\log 0.8\\approx 0.223$。训练中只更新当前策略参数，参考策略$\\pi_{\\text{ref}}$始终保持固定，作为更新基准。"},
    "lora-lowrank": {"title": "小矩阵的乘积能改变哪些方向？", "question": "小矩阵的乘积能改变哪些方向？", "aha": "当输入$x=[2,0,1,0]^\\top$时，先得$Ax=1\\times 2+0-1\\times 1+0=1$，再乘$B$得低秩增量$\\Delta Wx=B(Ax)=B$，叠加冻结底座的输出后最终结果为$Wx+B$。这种方法只是将可训练更新约束在低秩空间，并不假定真实最优更新本身都是低秩的。"},
    "spec-decoding": {"title": "猜测和纠正怎样拼回目标模型分布？", "question": "猜测和纠正怎样拼回目标模型分布？", "aha": "将直接接受的质量$(0.4,0.3)$与重采样补回的质量$0.3\\times(0,1)=(0,0.3)$合并，最终得到分布$(0.4,0.6)$，与目标分布$q$完全相同。这一流程保证总体输出分布与目标模型相同，但不保证每一次随机抽到的具体样本与单独运行目标模型相同。"},
    "rope-rotation": {"title": "相对位置怎样进入点积？", "question": "相对位置怎样进入点积？", "aha": "把查询和键一起向右平移一个位置，变为$m=2$与$n=4$，旋转角相应变为$60^\\circ$与$120^\\circ$。两者夹角仍是$120^\\circ-60^\\circ=60^\\circ$，点积仍为$\\cos 60^\\circ=0.5$，只依赖相对位置$n-m$。在高维情形下，会将各维分成多个二维平面，分别采用不同旋转频率。"},
  });
})(window);
