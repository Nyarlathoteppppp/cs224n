/* 2.4 手推一个小网络的梯度 — W26 Lecture 3 p34–p55; official notes N04 p4–p7; teaching order from the 2024 lecture
 * (T03 [33:00]–[44:31]). Numbers: tests/core.test.js (checked against numerical gradients). */
(function (root) {
  'use strict';
  root.CS224N.content.addChapters([
    {
      id: "c2-4",
      part: "p2",
      seq: 4,
      num: "2.4",
      lectures: "第 3 讲",
      title: "手推一个小网络的梯度",
      en: "Deriving the gradients of a small network",
      hook: "第 2.1 章的窗口分类器把词向量拼在一起后，给出得分 $s = u^\\top f(Wx + b)$。要让网络通过梯度下降学会调参，我们得算出 $\\partial s/\\partial b$ 和 $\\partial s/\\partial W$——它们各是什么？更妙的是，为什么算完第一个梯度后，算第二个时大半工作可以直接拿来用？",
      goals: [
        "分三步（拆开计算并标清形状、套链式法则、代入常用 Jacobian）推出 $\\partial s/\\partial b$",
        "从单个权重 $W_{ij}$ 出发推出 $\\partial s/\\partial W = \\delta^\\top x^\\top$，并说明它为什么恰好是一个外积",
        "解释上游梯度 $\\delta$ 的含义，以及为什么算一次就能同时用于 $b$、$W$ 和 $x$ 的梯度",
        "说明什么是“形状约定”，解释梯度下降为何需要它，并学会用数维数检查推导结果"
      ],
      prereq: [
        { text: "窗口分类器 $s = u^\\top f(Wx + b)$", ch: "c2-1" },
        { text: "激活函数的导数", ch: "c2-2" },
        { text: "链式法则与常用 Jacobian", ch: "c2-3" },
        { text: "外积", here: "outer" }
      ],
      topics: [
        {
          id: "db",
          title: "对偏置求导",
          question: "把网络的前向计算拆成基本步骤后，$\\partial s/\\partial b$ 由哪三个 Jacobian 相乘得到？",
          intuition: [
            "训练网络时，我们最终想算的是损失函数 $J$ 对参数的梯度。不过损失 $J$ 是得分 $s$ 的函数，按链式法则，有 $\\frac{\\partial J}{\\partial b} = \\frac{\\partial J}{\\partial s}\\frac{\\partial s}{\\partial b}$——从 $s$ 走到 $J$ 只是在最前面多乘一个标量 $\\frac{\\partial J}{\\partial s}$。因此，先把结构相同的 $\\frac{\\partial s}{\\partial b}$ 推透，后面的事情就水到渠成。",
            "",
            "直接盯着嵌套在一起的 $u^\\top f(Wx + b)$ 硬求导很容易迷失在矩阵和非线性函数里。更稳妥的办法是分三步走：",
            "",
            "**第一步：拆开计算并写清每个变量的形状**。把从输入到得分的每一步单独命名，顺手标明它们是几维向量还是几行几列的矩阵：",
            "",
            "| 变量 | 含义 | 形状 |",
            "|---|---|---|",
            "| $x$ | 输入（窗口里 $5$ 个 $d$ 维词向量拼接而成） | $m$ 维列向量（$m = 5d$） |",
            "| $z = Wx + b$ | 隐藏层的加权和 | $n$ 维列向量（$W$ 是 $n\\times m$，$b$ 是 $n$ 维） |",
            "| $h = f(z)$ | 隐藏层输出（对 $z$ 逐元素过激活函数） | $n$ 维列向量 |",
            "| $s = u^\\top h$ | 最终得分 | $1$ 个标量（$u$ 是 $n$ 维列向量） |",
            "",
            "这里特别提醒一下字母记号：本章把**输入维数记作 $m$、隐藏层大小记作 $n$**，因此 $W$ 是 $n\\times m$。这和第 2.1 章（隐藏层叫 $m$）以及第 2.3 章（输入叫 $n$）正好互换了字母。好在字母只是代号，第 2.3 章的核心规则一点没变：Jacobian（雅可比矩阵，即把所有偏导数排成一张表）的形状永远是“输出个数 × 输入个数”，所以 $z$ 有 $n$ 个分量、$x$ 有 $m$ 个分量时，$\\partial z/\\partial x = W$ 依然是 $n\\times m$。",
            "",
            "**第二步：沿依赖链写下链式法则**。追踪 $b$ 影响 $s$ 的路径：$b$ 先进入 $z$，$z$ 再决定 $h$，$h$ 最后算出 $s$。把这一串局部变化率按顺序相乘，就得到",
            "",
            "$$\\frac{\\partial s}{\\partial b} = \\frac{\\partial s}{\\partial h}\\,\\frac{\\partial h}{\\partial z}\\,\\frac{\\partial z}{\\partial b}$$",
            "",
            "可以立刻先核对一下形状：$s$ 是 $1$ 个数，$h$、$z$、$b$ 都是 $n$ 维，因此三项的形状依次是 $(1\\times n)(n\\times n)(n\\times n)$，相邻维数两两相消，乘出来的整体结果是 $1\\times n$。",
            "",
            "**第三步：代入常用 Jacobian 并化简**。上面三项全都是第 2.3 章已经算过的基本形状，直接代进去乘起来即可。"
          ].join('\n'),
          formulas: [
            {
              title: "对偏置的梯度",
              latex: "\\frac{\\partial s}{\\partial b} \\;=\\; \\htmlClass{fx-dsdh}{u^\\top}\\;\\htmlClass{fx-dhdz}{\\mathrm{diag}\\big(f'(z)\\big)}\\;\\htmlClass{fx-dzdb}{I} \\;=\\; \\htmlClass{fx-delta}{u^\\top \\odot f'(z)^\\top}",
              parts: [
                {
                  key: "dsdh",
                  label: "$\\partial s/\\partial h = u^\\top$",
                  color: "purple",
                  text: "$s = u^\\top h = \\sum_{i=1}^n u_i h_i$ 对 $h$ 求偏导，第 $i$ 个分量对 $h_i$ 的导数是 $u_i$。按 Jacobian“输出个数 × 输入个数”排成 $1\\times n$ 的行向量，就是 $u^\\top$（与第 2.3 章对线性点积求导完全一致，只是把角色换成了 $h$ 和 $u$）。"
                },
                {
                  key: "dhdz",
                  label: "$\\partial h/\\partial z = \\mathrm{diag}(f'(z))$",
                  color: "teal",
                  text: "$h = f(z)$ 是逐元素作用：$h_i = f(z_i)$ 只与 $z_i$ 有关，与其他 $z_j$ 无关，因此非对角位置的偏导数全是 $0$，结果是主对角线为 $f'(z_1), \\dots, f'(z_n)$ 的 $n\\times n$ 对角矩阵。"
                },
                {
                  key: "dzdb",
                  label: "$\\partial z/\\partial b = I$",
                  color: "gray",
                  text: "在 $z_i = (Wx)_i + b_i$ 里，$b_i$ 只以系数 $1$ 出现在 $z_i$ 中，因此 $\\partial z/\\partial b$ 是主对角线全为 $1$、其余全为 $0$ 的 $n\\times n$ 单位矩阵 $I$；任何矩阵乘以 $I$ 都保持不变。"
                },
                {
                  key: "delta",
                  label: "合并结果：逐元素相乘",
                  color: "red",
                  text: "一个行向量在左边乘以对角矩阵，等于把行向量的第 $i$ 个数直接乘上对角线第 $i$ 个数（第 2.3 章专门验证过这一规则）；再右乘单位矩阵 $I$ 数值不变。符号 $\\odot$ 表示**逐元素乘**（两个同形向量对应位置各自相乘，结果保持同形）。因为 $f'(z)$ 是由逐分量斜率组成的 $n\\times 1$ 列向量，所以 $1\\times n$ 行向量 $u^\\top$ 左乘对角矩阵 $\\mathrm{diag}(f'(z))$，等于与斜率的行向量转置 $f'(z)^\\top$ 按元素相乘，写作 $u^\\top \\odot f'(z)^\\top$。我们把这一结果简记为 $\\delta$，下一节算权重梯度时会直接复用它。留意它的形状：$u^\\top$ 与 $f'(z)^\\top$ 都是 $1\\times n$ 的**一行**，因此按 Jacobian 写法得到的 $\\delta$ 也是 $1\\times n$ 的一行。"
                }
              ]
            }
          ],
          example: [
            "这里用一组小数字亲手算一遍：取隐藏层 $n = 2$、输入维数 $m = 3$，激活函数选 $\\tanh$：",
            "",
            "$$W = \\begin{bmatrix} 0.5 & -1 & 0.2 \\\\ 1 & 0.3 & -0.5 \\end{bmatrix},\\quad b = \\begin{bmatrix} 0.1 \\\\ -0.2 \\end{bmatrix},\\quad u = \\begin{bmatrix} 2 \\\\ -1 \\end{bmatrix},\\quad x = \\begin{bmatrix} 1 \\\\ 2 \\\\ -1 \\end{bmatrix}$$",
            "",
            "1. **前向计算**（从输入一步步推到得分）：",
            "   - $z_1 = 0.5\\times 1 + (-1)\\times 2 + 0.2\\times (-1) + 0.1 = -1.6$",
            "   - $z_2 = 1\\times 1 + 0.3\\times 2 + (-0.5)\\times (-1) + (-0.2) = 1.9$",
            "   所以 $z = [-1.6,\\ 1.9]^\\top$。逐元素过 $\\tanh$，得 $h = \\tanh(z) \\approx [-0.922,\\ 0.956]^\\top$；再做点积得得分 $s = u^\\top h = 2\\times (-0.9217) + (-1)\\times 0.9562 \\approx -2.800$。",
            "2. **计算激活导数**：套用第 2.2 章的 $\\tanh'(z) = 1 - \\tanh^2(z)$，得 $f'(z_1) = 1 - (-0.9217)^2 \\approx 0.151$，$f'(z_2) = 1 - 0.9562^2 \\approx 0.086$，合写为 $f'(z) \\approx [0.151,\\ 0.086]^\\top$。",
            "3. **逐元素乘出 $\\delta$**：保留未四舍五入的中间值计算，$\\delta = u^\\top \\odot f'(z)^\\top \\approx \\begin{bmatrix} 2\\times 0.1505 & (-1)\\times 0.0856 \\end{bmatrix} \\approx \\begin{bmatrix} 0.301 & -0.086 \\end{bmatrix}$（一行）。",
            "",
            "由此得到 $\\partial s/\\partial b$ 的两个分量约是 $0.301$ 和 $-0.086$：按 Jacobian 写法排成上面这一行，若按本章最后一节的“形状约定”写成和 $b$ 一样的列向量，则转置为 $\\delta^\\top$。如果你像第 2.3 章那样把 $b_1$、$b_2$ 各自单独轻轻挪动一点去测得分的变化率，算出的正是这两个数。"
          ].join('\n'),
          takeaway: "手推梯度的三步法：拆开计算并标清形状 → 沿依赖链写 Jacobian 连乘 → 代入常用 Jacobian 化简；最终得 $\\partial s/\\partial b = u^\\top \\odot f'(z)^\\top = \\delta$（Jacobian 写法是一行，按形状约定写成一列 $\\delta^\\top$）。"
        },
        {
          id: "outer",
          title: "外积",
          remedial: true,
          question: "把“行乘列”反过来，让一个列向量乘一个行向量，会得到什么？",
          intuition: [
            "第 0.1 章学过，两个等长向量的点积 $u^\\top v$ 是“一行乘一列”（$1\\times n$ 乘 $n\\times 1$），中间的 $n$ 消掉后只剩 $1\\times 1$，把两个向量压缩成了一个数。",
            "",
            "现在反过来试一试：把一个 $n\\times 1$ 的列向量 $a$ 放在左边，把一个 $1\\times m$ 的行向量 $b^\\top$ 放在右边。先看矩阵乘法能不能成立——左边列数是 $1$，右边行数也是 $1$，不仅永远能乘，而且根本不要求 $n$ 和 $m$ 相等！乘出来的形状是 $n\\times m$ 的矩阵。",
            "",
            "再看矩阵第 $i$ 行第 $j$ 列的元素是怎么算出来的：$a$ 的第 $i$ 行只有单个数字 $a_i$，$b^\\top$ 的第 $j$ 列只有单个数字 $b_j$，两数相乘就得到 $a_i b_j$。这种“列向量乘行向量”的运算叫**外积**（outer product）。对比一下两者：点积把两个向量“压扁”成一个加权和，而外积把两个向量“铺开”成一张 $n\\times m$ 的乘法表，表里列出所有两两配对的乘积。下一节很快就会发现，权重矩阵 $W$ 的梯度正好就是这样一张配对乘积表。"
          ].join('\n'),
          example: [
            "取 $2\\times 1$ 的列向量和 $1\\times 3$ 的行向量相乘：",
            "",
            "$$\\begin{bmatrix} 1 \\\\ 2 \\end{bmatrix}\\begin{bmatrix} 3 & 4 & 5 \\end{bmatrix} = \\begin{bmatrix} 3 & 4 & 5 \\\\ 6 & 8 & 10 \\end{bmatrix}$$",
            "",
            "可以按行看：第一行是 $1$ 乘遍 $[3, 4, 5]$，第二行是 $2$ 乘遍 $[3, 4, 5]$；也可以挑单个格子核对，比如第 $2$ 行第 $3$ 列正是列向量第 $2$ 个数乘行向量第 $3$ 个数：$2\\times 5 = 10$。"
          ].join('\n'),
          takeaway: "列向量 $a$（$n\\times 1$）乘行向量 $b^\\top$（$1\\times m$）称为外积，得到 $n\\times m$ 的矩阵，第 $i$ 行第 $j$ 列为 $a_i b_j$；与之相对，行乘列才是点积，结果是一个数。"
        },
        {
          id: "dw",
          title: "对权重求导，复用 δ",
          question: "计算 $\\partial s/\\partial W$ 时，哪一段可以直接从 $\\partial s/\\partial b$ 那里借过来？",
          intuition: [
            "现在轮到网络里参数最多的权重矩阵 $W$。先把 $\\partial s/\\partial W$ 和刚才的 $\\partial s/\\partial b$ 并排写出来：",
            "",
            "$$\\frac{\\partial s}{\\partial W} = \\frac{\\partial s}{\\partial h}\\,\\frac{\\partial h}{\\partial z}\\,\\frac{\\partial z}{\\partial W}, \\qquad \\frac{\\partial s}{\\partial b} = \\frac{\\partial s}{\\partial h}\\,\\frac{\\partial h}{\\partial z}\\,\\frac{\\partial z}{\\partial b}$$",
            "",
            "一眼就能看出端倪：两个式子的前两项一模一样！如果每算一个参数都从头展开这串连乘，相同的计算就会一遍遍浪费掉。正确的做法是把公共前缀存下来直接复用：",
            "",
            "$$\\delta = \\frac{\\partial s}{\\partial h}\\,\\frac{\\partial h}{\\partial z} = u^\\top \\odot f'(z)^\\top$$",
            "",
            "按 Jacobian 写法，一个标量输出 $s$ 对 $n$ 个中间量 $z_1, \\dots, z_n$ 的导数排成**一行**（$1\\times n$）。这与第 0.1 章“向量默认写成一列”正好相反，因此后面需要列向量时要转置写作 $\\delta^\\top$。",
            "",
            "我们把 $\\delta$ 叫做**上游梯度**（“上游”指更靠近最终输出 $s$ 的方向；到第 2.5 章你会看到梯度正是从输出一路往输入反向流下来的），也常叫**误差信号**：它刻画的是得分 $s$ 对中间量 $z$ 有多敏感。算完 $\\partial s/\\partial b$ 时 $\\delta$ 已经到手了，现在算 $\\partial s/\\partial W$ 只需接着往后乘一段 $\\frac{\\partial z}{\\partial W}$——公共部分只算一次，这就是第 2.5 章“反向传播”的雏形。",
            "",
            "不过紧接着会遇到一个新麻烦：怎么写 $\\partial z/\\partial W$？这里 $z$ 是 $n$ 维向量，$W$ 是 $n\\times m$ 矩阵，如果硬按 Jacobian 定义展开，每个 $z_i$ 都要对 $n\\times m$ 个权重求导，结果是一叠摞起来的二维表格（三维数表），没法用普通二维矩阵乘法直接算。",
            "",
            "破局的办法非常朴素：**退回到单个权重 $W_{ij}$，一次只看一个数**。把加权和的第 $k$ 个分量写开：$z_k = \\sum_{l=1}^m W_{kl} x_l + b_k$。仔细观察 $W_{ij}$ 出现在哪里——它**只**出现在第 $i$ 个式子 $z_i$ 中，而且只与 $x_j$ 相乘，其余任何 $z_k$（$k \\neq i$）里都完全没有 $W_{ij}$ 的影子。也就是说，$W_{ij}$ 影响最终得分 $s$ 的路径只有单独一条：$W_{ij} \\to z_i \\to h_i \\to s$。沿着这条唯一路径用单变量链式法则：",
            "",
            "- $s$ 对 $z_i$ 的导数，正是已经算好的 $\\delta_i$；",
            "- $z_i$ 对 $W_{ij}$ 的偏导数，就是和 $W_{ij}$ 相乘的系数 $x_j$。",
            "",
            "两者相乘，立刻得出",
            "",
            "$$\\frac{\\partial s}{\\partial W_{ij}} = \\frac{\\partial s}{\\partial z_i}\\frac{\\partial z_i}{\\partial W_{ij}} = \\delta_i\\, x_j$$",
            "",
            "记成一句直白的话就是：**一个权重的梯度 = 它输出端的误差信号 × 它输入端的值**。现在把所有 $i = 1, \\dots, n$ 与 $j = 1, \\dots, m$ 拼回一张 $n\\times m$ 的矩阵（为什么排成与 $W$ 同形，下一节“形状约定”会说明）：第 $i$ 行第 $j$ 列恰好是 $\\delta_i x_j$。对照上一节的外积定义，这正是列向量 $\\delta^\\top$（$n\\times 1$）乘行向量 $x^\\top$（$1\\times m$）！刚才棘手的三维数表，绕道单分量后竟化简成了一个干脆利落的外积。"
          ].join('\n'),
          formulas: [
            {
              title: "对权重的梯度：外积",
              latex: "\\frac{\\partial s}{\\partial W} \\;=\\; \\htmlClass{fx-delta}{\\delta^\\top}\\,\\htmlClass{fx-x}{x^\\top} \\;=\\; \\begin{bmatrix} \\htmlClass{fx-delta}{\\delta_1} \\\\ \\vdots \\\\ \\htmlClass{fx-delta}{\\delta_n} \\end{bmatrix}\\begin{bmatrix} \\htmlClass{fx-x}{x_1} & \\cdots & \\htmlClass{fx-x}{x_m} \\end{bmatrix} \\;=\\; \\begin{bmatrix} \\delta_1x_1 & \\cdots & \\delta_1x_m \\\\ \\vdots & \\ddots & \\vdots \\\\ \\delta_nx_1 & \\cdots & \\delta_nx_m \\end{bmatrix}",
              parts: [
                {
                  key: "delta",
                  label: "上游梯度（误差信号），直接复用",
                  color: "red",
                  text: "$\\delta = u^\\top \\odot f'(z)^\\top$ 在 Jacobian 写法里是 $1\\times n$ 的行向量，这里转置为 $n\\times 1$ 的列向量 $\\delta^\\top$。第 $i$ 个分量 $\\delta_i$ 刻画得分 $s$ 对 $z_i$ 的敏感程度。"
                },
                {
                  key: "x",
                  label: "本层的输入（又称“局部输入信号”）",
                  color: "blue",
                  text: "$x$ 是这一层直接接收到的 $m\\times 1$ 输入向量，转置成 $1\\times m$ 的行向量 $x^\\top$。权重 $W_{ij}$ 负责把输入分量 $x_j$ 送进 $z_i$，所以它的梯度正是 $\\delta_i x_j$。"
                }
              ]
            }
          ],
          math: [
            "沿着同样的“先看单个分量、再拼成矩阵”的思路，可以顺手把网络里剩下两个量的梯度也推出来：",
            "",
            "- **对输出层权重 $u$**：因为 $s = u^\\top h = \\sum_{i=1}^n u_i h_i$，每个 $u_i$ 只乘着 $h_i$，所以 $\\partial s/\\partial u_i = h_i$。按 Jacobian 写法是行向量 $h^\\top$；按下一节的形状约定排成与 $u$ 同形的列向量，就是 $\\partial s/\\partial u = h$。",
            "- **对输入 $x$**：与 $W_{ij}$ 不同，输入分量 $x_j$ 会同时进入每一个 $z_i = \\sum_k W_{ik} x_k + b_i$（$i = 1, \\dots, n$），也就是说 $x_j$ 通过 $n$ 条支路共同影响得分 $s$。每条支路 $x_j \\to z_i \\to s$ 的贡献是 $\\frac{\\partial s}{\\partial z_i}\\frac{\\partial z_i}{\\partial x_j} = \\delta_i W_{ij}$，按多变量链式法则把所有支路加起来，得到 $\\frac{\\partial s}{\\partial x_j} = \\sum_{i=1}^n W_{ij}\\delta_i$。留意转置矩阵 $W^\\top$ 的结构：$W^\\top$ 的第 $j$ 行正是原矩阵 $W$ 的第 $j$ 列 $[W_{1j}, \\dots, W_{nj}]$，它与列向量 $\\delta^\\top$ 做点积刚好等于 $\\sum_{i=1}^n W_{ij}\\delta_i$。因此按形状约定写成与 $x$ 同形的列向量，就是 $\\partial s/\\partial x = W^\\top \\delta^\\top$。",
            "",
            "别忘了第 2.1 章的一个关键设计：在窗口分类器里，**词向量本身也是可学习参数**，它们的梯度正是从 $\\partial s/\\partial x$ 来——把长度 $m = 5d$ 的梯度向量 $\\partial s/\\partial x$ 均切成 $5$ 段，每段长度为 $d$，就分别拿去更新窗口里对应的那个词向量。"
          ].join('\n'),
          example: [
            "接着第一节的那组小数字继续算，已经知道 $\\delta \\approx \\begin{bmatrix} 0.301 & -0.086 \\end{bmatrix}$（一行），输入 $x = [1,\\ 2,\\ -1]^\\top$（一列）。用外积一次算出全部 $6$ 个权重的梯度：",
            "",
            "$$\\frac{\\partial s}{\\partial W} \\approx \\begin{bmatrix} 0.301 \\\\ -0.086 \\end{bmatrix}\\begin{bmatrix} 1 & 2 & -1 \\end{bmatrix} = \\begin{bmatrix} 0.301 & 0.602 & -0.301 \\\\ -0.086 & -0.171 & 0.086 \\end{bmatrix}$$",
            "",
            "（注：第二行第二列是用未四舍五入的 $-0.08561\\times 2 \\approx -0.171$ 算出的。）",
            "",
            "另外两个梯度也能立刻落地：",
            "- $\\partial s/\\partial u = h \\approx [-0.922,\\ 0.956]^\\top$；",
            "- $\\partial s/\\partial x = W^\\top \\delta^\\top$：将 $W^\\top = \\begin{bmatrix} 0.5 & 1 \\\\ -1 & 0.3 \\\\ 0.2 & -0.5 \\end{bmatrix}$ 与 $\\delta^\\top \\approx \\begin{bmatrix} 0.3011 \\\\ -0.0856 \\end{bmatrix}$ 相乘，三个分量依次为 $0.5\\times 0.3011 + 1\\times (-0.0856) \\approx 0.065$、$(-1)\\times 0.3011 + 0.3\\times (-0.0856) \\approx -0.327$、$0.2\\times 0.3011 + (-0.5)\\times (-0.0856) \\approx 0.103$，即 $\\partial s/\\partial x \\approx [0.065,\\ -0.327,\\ 0.103]^\\top$。",
            "",
            "以上每一个数字都可以用第 2.5 章要专门讲的“轻轻挪动参数测变化率”数值方法逐项检验，结果完全吻合。"
          ].join('\n'),
          visuals: [{ id: "outer-product", type: "video", at: "example" }],
          takeaway: "上游梯度 $\\delta = u^\\top \\odot f'(z)^\\top$ 只算一次、处处复用；单个权重梯度是 $\\partial s/\\partial W_{ij} = \\delta_i x_j$，整张矩阵合起来就是外积 $\\delta^\\top x^\\top$。"
        },
        {
          id: "shape",
          title: "形状约定",
          question: "为什么不坚持严格的 Jacobian 形状，而要让梯度与参数长得一模一样？什么时候需要转置？",
          intuition: [
            "回顾一下严格 Jacobian 的排布规则：输出个数 × 输入个数。按这条规则，单个标量 $s$ 对 $n\\times m$ 个权重的导数应该被拉平成 $1\\times nm$ 的超长一行；同样，标量 $s$ 对 $n\\times 1$ 列向量 $b$ 的导数也是 $1\\times n$ 的一行。",
            "",
            "可把这样的梯度放进梯度下降更新公式时，立刻就会卡壳：",
            "",
            "$$W \\leftarrow W - \\alpha\\,\\frac{\\partial J}{\\partial W}$$",
            "",
            "（实际训练减去的是损失 $J$ 的梯度；因为 $J$ 是 $s$ 的标量函数，$\\partial J/\\partial W = (\\partial J/\\partial s)(\\partial s/\\partial W)$ 与 $\\partial s/\\partial W$ 形状完全相同。）矩阵减法要求左右两张表行列数一一对应——$n\\times m$ 的 $W$ 没法直接去减一个 $1\\times nm$ 的长行向量，$n\\times 1$ 的 $b$ 也没法直接去减一个 $1\\times n$ 的行向量。",
            "",
            "为了既能顺利做参数更新，又不让代码里到处充斥重排和转置，实际推导和实现普遍采用**形状约定**（shape convention）：**梯度的形状必须与对应参数的形状完全相同**。$W$ 是 $n\\times m$，$\\partial s/\\partial W$ 就排成 $n\\times m$；$b$ 是 $n\\times 1$ 列向量，$\\partial s/\\partial b$ 也写成 $n\\times 1$ 列向量。",
            "",
            "这确实是数学整齐性与工程便利性之间的一点摩擦：严格 Jacobian 最适合顺着写链式法则，而形状约定最适合做减法更新，两种视角在转置上常常差一个 $^\\top$。面对这种容易绕晕的地方，最稳妥的做法有两种：",
            "",
            "1. **先 Jacobian、后调形**：中间推导全程遵守严格的 Jacobian 规则（链式法则直接顺着乘，不易漏转置），等到写出最终结果时，再转置或重排成参数的形状。上一节先算出 $1\\times n$ 的行向量 $\\delta$，最后转置成 $n\\times 1$ 的 $\\delta^\\top$ 对应 $b$，并拼成 $\\delta^\\top x^\\top$ 对应 $W$，用的正是这条路。",
            "2. **全程按形状约定推，步步核对维数**：每写一步矩阵乘法，当场标出左右两项的维数，确认中间维数能否对消、结果维数是否和目标参数一致。",
            "",
            "无论走哪条路，最管用的自查工具都是**数形状**：$\\partial s/\\partial W$ 的目标形状是 $n\\times m$，检查 $\\delta^\\top x^\\top$——$\\delta^\\top$ 是 $n\\times 1$，$x^\\top$ 是 $1\\times m$，相乘恰好得 $n\\times m$；倘若不小心写成 $x\\,\\delta$，维数是 $(m\\times 1)(1\\times n) = m\\times n$，和 $W$ 当场对不上，不用代具体数字就能立刻抓出错误。",
            "",
            "到这一步，我们已经能靠手算拿下一层隐藏层网络的全部梯度；可真要面对十几层、带分支与权重共享的深层网络，每次手推既慢又易错。第 2.5 章将把今天“复用上游梯度 $\\delta$”的思想推广到一般计算图，形成完整的反向传播算法，并介绍自动核对梯度的数值检验方法。"
          ].join('\n'),
          example: [
            "回到前面的 $n = 2$、$m = 3$ 小网络，按形状约定核对四个梯度的维数，每一行都严丝合缝：",
            "",
            "| 参数 | 参数形状 | 梯度（形状约定） | 维数核对 | 梯度形状 |",
            "|---|---|---|---|---|",
            "| $W$ | $2\\times 3$ | $\\delta^\\top x^\\top$ | $(2\\times 1)(1\\times 3)$ | $2\\times 3$ |",
            "| $b$ | $2\\times 1$ | $\\delta^\\top$ | $(1\\times 2)^\\top$ | $2\\times 1$ |",
            "| $u$ | $2\\times 1$ | $h$ | $2\\times 1$ | $2\\times 1$ |",
            "| $x$ | $3\\times 1$ | $W^\\top\\delta^\\top$ | $(3\\times 2)(2\\times 1)$ | $3\\times 1$ |"
          ].join('\n'),
          visuals: [
            {
              id: "shape-check",
              at: "example",
              guide: "调整隐藏层大小 $n$ 和输入长度 $m$，观察每个变量与对应梯度的形状如何同步变化；点击外积表中的任意格子，查看它是由哪两个分量相乘得到的。"
            }
          ],
          takeaway: "形状约定要求梯度与参数保持同形，梯度下降才能直接逐元素相减；每次推完梯度先数一遍维数，维数对不上就一定写错了。"
        }
      ],
      pitfalls: [
        {
          wrong: "求 $\\partial s/\\partial W$ 和 $\\partial s/\\partial b$ 时，各自从头套链式法则重新推一遍",
          right: "两个链式法则的前两项 $\\frac{\\partial s}{\\partial h}\\frac{\\partial h}{\\partial z}$ 完全相同，**把公共部分 $\\delta$ 算一次，两处直接复用**即可，既省计算又少出错。"
        },
        {
          wrong: "$\\partial s/\\partial W = x\\,\\delta$",
          right: "形状对不上。$W$ 是 $n\\times m$，按形状约定其梯度也必须是 $n\\times m$，只能把 $n\\times 1$ 的 $\\delta^\\top$ 放左边、$1\\times m$ 的 $x^\\top$ 放右边，写作 $\\delta^\\top x^\\top$（反过来写成 $x\\,\\delta$ 会得到 $m\\times n$）。"
        },
        {
          wrong: "把 $\\delta = u^\\top \\odot f'(z)^\\top$ 当成点积 $u^\\top f'(z)$，算成一个标量",
          right: "$\\delta = u^\\top \\odot f'(z)^\\top$ 是**逐元素乘**，结果仍是 $n$ 维向量而非单个数字；它来自 $1\\times n$ 行向量 $u^\\top$ 右乘 $n\\times n$ 对角矩阵 $\\operatorname{diag}(f'(z))$。"
        },
        {
          wrong: "以为单个权重 $W_{ij}$ 会同时影响隐藏层的每一个分量 $z_1, \\dots, z_n$",
          right: "由 $z_k = \\sum_l W_{kl}x_l + b_k$ 可见，$W_{ij}$ 只出现在第 $i$ 个加权和 $z_i$ 里，对其他 $z_k$（$k \\neq i$）没有贡献，因此它对 $s$ 的偏导只有单独一项 $\\delta_i x_j$。"
        }
      ],
      quiz: [
        {
          kind: "计算",
          q: "已知 $\\partial s/\\partial W = \\delta^\\top x^\\top$，其中行向量 $\\delta = \\begin{bmatrix} 0.5 & -2 \\end{bmatrix}$，列向量 $x = [3,\\ 1,\\ 4]^\\top$。$\\partial s/\\partial W_{23}$ 等于多少？",
          answer: -8,
          tol: 1e-09,
          explain: "按外积规则，第 $2$ 行第 $3$ 列等于 $\\delta$ 的第 $2$ 个分量乘 $x$ 的第 $3$ 个分量：$\\delta_2 x_3 = (-2)\\times 4 = -8$。"
        },
        {
          kind: "概念判断",
          q: "权重矩阵 $W$ 的形状是 $4\\times 10$。按照形状约定，$\\partial s/\\partial W$ 应该是什么形状？",
          options: ["$4\\times 10$", "$1\\times 40$", "$10\\times 4$", "$4\\times 1$"],
          answer: 0,
          explain: "形状约定要求梯度与参数同形，这样梯度下降才能直接相减；$1\\times 40$ 是严格 Jacobian 拉平后的行向量形状，不能直接与 $4\\times 10$ 的 $W$ 相减。",
          why: [
            "正确，梯度与参数 $W$ 保持完全相同的形状（$4\\times 10$）。",
            "这是按严格 Jacobian 定义排成的长行向量形状，不符合形状约定。",
            "这是 $W$ 转置后的形状，与 $W$ 无法直接相减。",
            "这是 $4$ 维列向量的形状，对应的是偏置梯度 $\\partial s/\\partial b$。"
          ]
        },
        {
          kind: "计算",
          q: "已知 $u = [2,\\ -1]^\\top$，激活导数 $f'(z) = [0.25,\\ 0.5]^\\top$。计算 $\\delta = u^\\top \\odot f'(z)^\\top$ 的第二个分量。",
          answer: -0.5,
          tol: 1e-09,
          explain: "逐元素相乘把对应位置两两相乘：$[2\\times 0.25,\\ (-1)\\times 0.5] = [0.5,\\ -0.5]$，因此第二个分量是 $-0.5$。"
        },
        {
          kind: "概念判断",
          q: "为什么 $\\partial s/\\partial W_{ij}$ 只等于 $\\delta_i x_j$ 这一项，而不需要对所有隐藏单元求和？",
          options: [
            "因为权重矩阵 $W$ 是对角矩阵",
            "因为 $W_{ij}$ 只出现在 $z_i$ 的计算式里，且只与 $x_j$ 相乘",
            "因为 $\\delta$ 只有一个分量不为 $0$",
            "因为激活函数是逐元素作用的"
          ],
          answer: 1,
          explain: "展开 $z_i = \\sum_k W_{ik}x_k + b_i$ 可知，$W_{ij}$ 仅在 $z_i$ 中出现一次且系数为 $x_j$，与其他 $z_k$ 无关。它只能经由 $z_i$ 影响得分 $s$，因此偏导数只有 $\\delta_i x_j$ 一项。",
          why: [
            "全连接层的权重矩阵 $W$ 是一般矩阵，并非对角矩阵。",
            "正确，影响路径唯一决定了偏导数只有这一项。",
            "一般情况下 $\\delta$ 的各个分量都可以是非零值。",
            "逐元素激活决定的是 $\\partial h/\\partial z$ 为对角矩阵，而这里只有一项的关键在于 $W_{ij}$ 只进入 $z_i$。"
          ]
        }
      ],
      takeaways: [
        "手推网络梯度分三步：**拆开计算并标清形状** → **写链式法则** → **代入常用 Jacobian 并化简**。",
        "$\\delta = u^\\top \\odot f'(z)^\\top$ 是上游梯度（误差信号）：**只算一次，在 $b$、$W$ 与 $x$ 的梯度里反复复用**。",
        "按形状约定，本章四个核心梯度依次为：$\\partial s/\\partial b = \\delta^\\top$、$\\partial s/\\partial W = \\delta^\\top x^\\top$（外积）、$\\partial s/\\partial u = h$、$\\partial s/\\partial x = W^\\top \\delta^\\top$。",
        "**一个权重的梯度 = 它输出端的误差信号 × 它输入端的值**（$\\partial s/\\partial W_{ij} = \\delta_i x_j$）。",
        "**形状约定**要求梯度与参数同形以便直接更新参数；推完先数一遍形状，维数对不上就一定错了。"
      ],
      source: "核心推导对应斯坦福 CS224N 第 3 讲（手推 $\\partial s/\\partial b$ 与 $\\partial s/\\partial W$、复用上游梯度 $\\delta$、形状约定）及官方讲义《Computing Neural Network Gradients》（单权重推导与对输入 $x$ 的梯度）；反向传播与现代自动微分背景参考 Rumelhart, Hinton & Williams (1986, Nature, https://www.nature.com/articles/323533a0) 与 Paszke et al. (2019, NeurIPS, https://arxiv.org/abs/1912.01703)。",
      background: [
        "前几章已经备齐了所有零件：第 2.1 章搭出了判断窗口中心词类别的单隐藏层网络 $s = u^\\top f(Wx + b)$，第 2.2 章求出了常见激活函数的导数 $f'(z)$，第 2.3 章则准备了多变量链式法则和几张常用 Jacobian。可真正要把这个网络放进梯度下降里训练时，马上会撞上三个实际障碍。第一，哪怕只是 $5$ 个 $100$ 维词向量拼成的输入（$m = 500$）配 $200$ 个隐藏单元（$n = 200$），权重矩阵 $W$ 就有 $100{,}000$ 个数；如果把 $s$ 拆成标量式子对每个权重各推一遍，靠近输出的那一大段偏导数会被白白重算十万次。第二，按严格定义去写向量 $z$ 对矩阵 $W$ 的导数，会冒出一个三维数表，没法像普通矩阵那样直接相乘。第三，严格 Jacobian 会把标量 $s$ 对矩阵 $W$ 的导数拉成 $1\\times nm$ 的超长行向量，根本没法和 $n\\times m$ 的 $W$ 直接相减来更新参数。",
        "",
        "解决这些障碍的思路——把共享的上游偏导数抽出来复用，再用逐分量规律把权重梯度拼回与参数同形的矩阵——正是神经网络反向传播（从输出倒推各层梯度，第 2.5 章详讲）算法的核心雏形（Rumelhart、Hinton 与 Williams 在 1986 年 10 月发表于《Nature》的论文《Learning representations by back-propagating errors》，https://www.nature.com/articles/323533a0 ，系统展示了这种把误差信号逐层回传的训练方法）。",
        "",
        "放到今天的现代实践里，核心数学规则完全沿用：线性层权重梯度依然是上游误差信号与本层输入的外积，梯度也依然按“形状约定”存成与参数完全同形的张量；改变的是执行方式——现代深度学习框架（例如 Paszke 等人在 2019 年 12 月 NeurIPS 论文中介绍的 PyTorch 及其 `autograd` 自动微分引擎，https://arxiv.org/abs/1912.01703 ）会在前向计算时自动记录计算图（串联各步运算依赖关系的图，第 2.5 章详讲），并在反向阶段自动复用中间梯度，不再需要人工为几十层模型手推公式。但亲手把最小的网络从头推完一遍，仍是理解自动微分内部机制、排查梯度维数错误以及过渡到第 2.5 章通用反向传播的必经一步。"
      ].join('\n')
    }
  ]);
})(window);
