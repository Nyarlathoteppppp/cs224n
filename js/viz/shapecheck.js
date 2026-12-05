/* 梯度的形状 (L03 p49–p52): choose the hidden size n and input size m; list each quantity's shape, then fill the
 * outer product δᵀxᵀ cell by cell. The numbers are small made-up values (课件外); products from js/core/linalg.js. */
(function (root) {
  'use strict';
  const C = root.CS224N;
  const { h, slider, texHTML } = C.dom;
  const L = C.core.linalg;

  // δ₁, δ₂ and x₁…x₃ are the chapter's example (δ ≈ [0.301, −0.086], x = [1, 2, −1]); the rest are made up (课件外)
  const DELTA = [0.301, -0.086, 0.5, 0.2, -0.4], X = [1, 2, -1, 0.5, 3, -2];
  const f = (v) => (Math.round(v * 100) / 100 || 0).toString().replace('-', '−');

  const operand = (v) => String(v).replace('-', '−');
  function mount(el, props) {
    const jacobian = props.mode === 'jacobian';
    let n = 2, m = 3, sel = [0, 0];
    const shapes = h('table.sc-table'), grid = h('div.sc-grid'), note = h('p.sc-note');
    const sn = slider('隐藏层大小 n', { min: 1, max: 5, step: 1, value: n, format: String, onInput: (v) => { n = v; sel = [0, 0]; render(); } });
    const sm = slider('输入长度 m', { min: 1, max: 6, step: 1, value: m, format: String, onInput: (v) => { m = v; sel = [0, 0]; render(); } });
    el.append(h('div.viz-row', sn, sm), shapes);
    if (jacobian) el.append(h('p.viz-note', "在线性映射 z=Wx+b 中，共有 m 个输入分量和 n 个输出分量；按“行是输出，列是输入”的约定，调整 n 和 m 可以看到 W 与 z 对 x 的 Jacobian（∂z/∂x）始终同形，均为 n×m。若用 s 表示最终标量，则 s 对 z 的 Jacobian（∂s/∂z）是一行（1×n）。本实验先只对向量求导，以区别于 2.4 章才介绍的对整个权重矩阵求导。"));
    else el.append(h('div.sc-head', { html: '外积矩阵 ' + texHTML('\\partial s/\\partial W = \\delta^\\top x^\\top') + '：点击任一格子' }),
      h('p.viz-note', '取 n = 2、m = 3 即为上节算例：x = [1, 2, −1]。图中取 δ≈[0.301,−0.086]，操作数按给定的三位小数计算，显示的最终乘积舍入到两位小数。调大 n、m 后多出的数值系人为构造（课件外）。'), grid, note);
    function render() {
      const rows = [
        ['W', n + ' × ' + m, '权重参数'], ['x', m + ' × 1', '输入向量'], ['z = Wx + b', n + ' × 1', '（' + n + ' × ' + m + '）（' + m + ' × 1）→ ' + n + ' × 1'],
        ['\\delta^\\top', n + ' × 1', '误差信号转置为列向量'], ['x^\\top', '1 × ' + m, '输入向量转置为行'],
        ['\\partial s/\\partial W = \\delta^\\top x^\\top', n + ' × ' + m, '（' + n + ' × 1）（1 × ' + m + '）→ ' + n + ' × ' + m + '，与 W 维度一致 ✓'],
        ['\\partial s/\\partial b = \\delta^\\top', n + ' × 1', '与 b 维度一致 ✓'], ['\\partial s/\\partial x = W^\\top\\delta^\\top', m + ' × 1', '（' + m + ' × ' + n + '）（' + n + ' × 1）→ ' + m + ' × 1，与 x 维度一致 ✓'],
      ];
      const displayed = jacobian ? rows.slice(0, 3).concat([
        ['\\partial z/\\partial x = W', n + ' × ' + m, "由z=Wx+b对输入向量x求导得到"],
        ['\\partial s/\\partial z', '1 × ' + n, "由最终标量s对输出向量z求导得到"],
      ]) : rows;
      shapes.innerHTML = '<tr><th>变量</th><th>维度</th><th>来源说明</th></tr>' + displayed.map((r) => '<tr><td>' + texHTML(r[0]) + '</td><td class="sc-shape">' + r[1] + '</td><td>' + r[2] + '</td></tr>').join('');
      if (jacobian) return;
      const d = DELTA.slice(0, n), x = X.slice(0, m), G = L.outer(d, x);
      grid.innerHTML = '';
      grid.style.gridTemplateColumns = '84px repeat(' + m + ', minmax(0, 64px))';
      grid.append(h('span.sc-corner', ''), ...x.map((v, j) => h('span.sc-x' + (j === sel[1] ? '.on' : ''), 'x' + (j + 1) + ' = ' + f(v))));
      d.forEach((dv, i) => {
        grid.append(h('span.sc-d' + (i === sel[0] ? '.on' : ''), 'δ' + (i + 1) + ' = ' + operand(dv)));
        x.forEach((xv, j) => grid.append(h('button.sc-cell' + (i === sel[0] && j === sel[1] ? '.on' : ''), { type: 'button', onclick: () => { sel = [i, j]; render(); } }, f(G[i][j]))));
      });
      const [i, j] = sel;
      note.innerHTML = '第 ' + (i + 1) + ' 行第 ' + (j + 1) + ' 列：' + texHTML('\\partial s/\\partial W_{' + (i + 1) + (j + 1) + '} = \\delta_' + (i + 1) + ' x_' + (j + 1)) + ' = ' + operand(d[i]) + ' × ' + operand(x[j]) + ' ≈ <b>' + f(G[i][j]) + '</b>。因为权重 W' + (i + 1) + (j + 1) + ' 连接了输入 x' + (j + 1) + ' 与节点 z' + (i + 1) + '，故其梯度等于“z' + (i + 1) + ' 的误差信号 × x' + (j + 1) + '”。';
    }
    render();
  }

  C.viz.register('shape-check', { title: '核对梯度形状', mount });
})(window);
