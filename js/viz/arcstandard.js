/* 转移式依存分析（arc-standard）：the reader drives SHIFT / LEFT-ARC / RIGHT-ARC by hand.
 * Transitions and preconditions follow N08 p2–p3 (LEFT-ARC may not take ROOT as the dependent); the “提示” button and
 * the dead-end check use the static oracle in js/core/depparse.js (课件外). Sentences: “I ate fish” (TW04 lecture
 * trace) and N08 Figure 3's “He has good control .” (tree completed by us, 课件外). */
(function (root) {
  'use strict';
  const C = root.CS224N;
  const { h, s, segmented, button, clear } = C.dom;
  const DP = C.core.depparse;

  const SENTENCES = {
    fish: { words: ['I', 'ate', 'fish'], heads: [null, 2, 0, 2], labels: [null, 'nsubj', 'root', 'obj'] },
    control: { words: ['He', 'has', 'good', 'control', '.'], heads: [null, 2, 0, 4, 2, 2], labels: [null, 'nsubj', 'root', 'amod', 'obj', 'punct'] },
  };
  const NAMES = { S: 'SHIFT', LA: 'LEFT-ARC', RA: 'RIGHT-ARC' };

  function mount(el, props) {
    let key = (props && props.sentence) || 'fish', S, state, history, showGold = false, timer = null, note = null;

    const W = 760, BASE = 168;
    const svg = s('svg', { class: 'viz-svg as-svg', viewBox: '0 0 ' + W + ' 222', role: 'img', 'aria-label': '句子和已经建好的依存弧' });
    const config = h('div.as-config');
    const btn = {
      S: button('SHIFT', () => act('S'), 'as-act'),
      LA: button('LEFT-ARC', () => act('LA'), 'as-act'),
      RA: button('RIGHT-ARC', () => act('RA'), 'as-act'),
    };
    btn.S.title = '将缓冲区首词移到栈顶';
    btn.LA.title = '将栈中第二词挂到栈顶词下，再将其出栈';
    btn.RA.title = '将栈顶词挂到栈中第二词下，再将栈顶出栈';
    const hintBtn = button('提示', () => { note = { kind: 'hint' }; render(); });
    // from a dead end there is no next oracle move: say so, as the hint button does
    const stepBtn = button('按提示走一步', () => { const t = alive(state) ? next() : null; if (t) act(t); else { note = { kind: 'hint' }; render(); } });
    const playBtn = button('自动走完', play);
    const undoBtn = button('撤销', undo);
    const resetBtn = button('重来', () => load(key));
    const goldToggle = h('label.as-check', h('input', { type: 'checkbox', onchange: (e) => { showGold = e.target.checked; render(); } }), ' 显示参考树（虚线）');
    const caption = h('div.as-caption');
    const log = h('table.as-log');

    el.append(
      h('div.viz-row', segmented([{ value: 'fish', label: 'I ate fish' }, { value: 'control', label: 'He has good control .' }], key, (v) => load(v), '示例句'), goldToggle),
      svg, config,
      h('div.viz-row.as-actions', btn.S, btn.LA, btn.RA, h('span.as-sep'), hintBtn, stepBtn, playBtn, undoBtn, resetBtn),
      caption,
      h('details.as-log-wrap', { open: true }, h('summary', '每一步的栈、缓冲区与弧记录'), log),
    );

    const name = (i) => (i === 0 ? 'ROOT' : S.words[i - 1]);
    const finished = () => !state.buffer.length && state.stack.length === 1;
    const legal = () => ({
      S: state.buffer.length > 0,
      LA: state.stack.length >= 2 && state.stack[state.stack.length - 2] !== 0,
      RA: state.stack.length >= 2,
    });
    const next = (st) => { st = st || state; return DP.oracleNext(st.stack, st.buffer, st.arcs, S.heads); };
    function alive(st) {   // can the gold tree still be built from here? (simulate the oracle)
      const sim = { stack: st.stack.slice(), buffer: st.buffer.slice(), arcs: st.arcs.slice() };
      while (sim.buffer.length || sim.stack.length > 1) {
        const t = next(sim);
        if (!t) return false;
        apply(sim, t);
      }
      return sim.arcs.length === S.words.length;
    }
    function apply(st, t) {
      if (t === 'S') { st.stack.push(st.buffer.shift()); return null; }
      const top = st.stack.pop(), second = st.stack.pop();
      const arc = t === 'LA' ? [top, second] : [second, top];
      st.stack.push(t === 'LA' ? top : second);
      st.arcs.push(arc);
      return arc;
    }

    function load(k) {
      stop();
      key = k; S = SENTENCES[k];
      state = { stack: [0], buffer: S.words.map((_, i) => i + 1), arcs: [] };
      history = []; note = null;
      render();
    }
    function act(t) {
      if (!legal()[t] || finished()) return;
      const before = { stack: state.stack.slice(), buffer: state.buffer.slice(), arcs: state.arcs.slice() };
      const wasAlive = alive(before), advice = wasAlive ? next(before) : null;
      const moved = t === 'S' ? state.buffer[0] : null;
      const arc = apply(state, t);
      const nowAlive = alive(state);
      history.push({ before, t, arc, moved });
      note = { kind: 'step', t, arc, moved, wasAlive, nowAlive, advice, before };
      render();
    }
    function undo() {
      stop();
      const last = history.pop();
      if (!last) return;
      state = last.before; note = { kind: 'undo' };
      render();
    }
    function play() {
      if (timer) { stop(); render(); return; }
      if (!alive(state)) { note = { kind: 'dead' }; render(); return; }
      timer = setInterval(() => {
        const t = next();
        if (t && !finished()) act(t);
        if (!t || finished()) { stop(); render(); }
      }, 750);
      render();
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }

    /* ---------- drawing ---------- */
    function xs() {
      const n = S.words.length, left = 60, right = W - 60;
      return Array.from({ length: n + 1 }, (_, i) => left + (right - left) * i / n);
    }
    function arcPath(x, hd, d) {
      const span = Math.abs(hd - d), H = Math.min(26 + 30 * span, 150);
      const off = 12 * Math.sign(d - hd);
      const x1 = x[hd] + off, x2 = x[d], y = BASE - 22;
      return { d: 'M' + x1 + ',' + y + ' C' + x1 + ',' + (y - H * 1.33) + ' ' + x2 + ',' + (y - H * 1.33) + ' ' + x2 + ',' + (y - 4), top: y - H, mid: (x1 + x2) / 2 };
    }
    function drawSvg() {
      clear(svg);
      const x = xs();
      svg.append(s('defs',
        s('marker', { id: 'as-head', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'as-arrow' })),
        s('marker', { id: 'as-head-LA', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'as-arrow-la' })),
        s('marker', { id: 'as-head-RA', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'as-arrow-ra' })),
        s('marker', { id: 'as-head-gold', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'as-arrow-gold' }))));
      if (showGold) {
        S.heads.forEach((hd, d) => {
          if (d === 0) return;
          const p = arcPath(x, hd, d);
          svg.append(s('path', { d: p.d, class: 'as-gold', 'marker-end': 'url(#as-head-gold)' }));
        });
      }
      // the newest arc takes the colour of the action that built it (LEFT-ARC orange, RIGHT-ARC green, as in the formula card)
      const lastArc = history.length && history[history.length - 1].arc, lastT = history.length ? history[history.length - 1].t : null;
      state.arcs.forEach(([hd, d]) => {
        const p = arcPath(x, hd, d), isNew = lastArc && lastArc[0] === hd && lastArc[1] === d, wrong = S.heads[d] !== hd;
        svg.append(s('path', { d: p.d, class: 'as-arc' + (isNew ? ' is-new-' + lastT : '') + (wrong ? ' is-wrong' : ''), 'marker-end': 'url(#' + (isNew ? 'as-head-' + lastT : 'as-head') + ')' }));
        svg.append(s('text', { x: p.mid, y: p.top + 6, class: 'as-label' + (wrong ? ' is-wrong' : ''), text: wrong ? '✗' : S.labels[d] }));
      });
      const inStack = new Set(state.stack), inBuffer = new Set(state.buffer);
      const top = state.stack[state.stack.length - 1], second = state.stack.length >= 2 ? state.stack[state.stack.length - 2] : -1;
      x.forEach((xi, i) => {
        const where = inStack.has(i) ? 'stack' : inBuffer.has(i) ? 'buffer' : 'done';
        const g = s('g', { class: 'as-word is-' + where + (i === top ? ' is-top' : '') + (i === second ? ' is-second' : '') });
        g.append(s('rect', { x: xi - 42, y: BASE - 18, width: 84, height: 32, rx: 7, class: 'as-box' }));
        g.append(s('text', { x: xi, y: BASE - 1, class: 'as-wtext', text: name(i) }));
        const tag = i === top ? '栈顶' : i === second ? '栈中第二词' : where === 'stack' ? '栈' : where === 'buffer' ? (i === state.buffer[0] ? '缓冲区首词' : '缓冲区') : '已出栈';
        g.append(s('text', { x: xi, y: BASE + 34, class: 'as-tag', text: tag }));
        svg.append(g);
      });
    }

    function drawConfig() {
      clear(config);
      const box = (i, cls) => h('span.as-cell' + (cls ? '.' + cls : ''), name(i));
      const st = state.stack.map((i, k) => box(i, k === state.stack.length - 1 ? 'is-top' : k === state.stack.length - 2 ? 'is-second' : ''));
      const bf = state.buffer.map((i, k) => box(i, k === 0 ? 'is-first' : ''));
      config.append(
        h('div.as-row', h('span.as-name', '栈 σ'), h('span.as-cells', st.length ? st : h('span.as-empty', '空')), h('span.as-end', '← 右端为栈顶')),
        h('div.as-row', h('span.as-name', '缓冲区 β'), h('span.as-cells', bf.length ? bf : h('span.as-empty', '空')), h('span.as-end', bf.length ? '← 由左端取' : '')),
        h('div.as-row', h('span.as-name', '已连的弧 A'), h('span.as-cells', state.arcs.length
          ? state.arcs.map(([hd, d]) => h('span.as-arcitem' + (S.heads[d] !== hd ? '.is-wrong' : ''), name(hd) + ' → ' + name(d)))
          : h('span.as-empty', '空'))),
      );
    }

    function describe(t, arc, moved) {
      if (t === 'S') return 'SHIFT：将缓冲区首词 “' + name(moved) + '” 压入栈顶。';
      const [hd, d] = arc;
      return NAMES[t] + '：' + (t === 'LA' ? '将栈中第二词 “' + name(d) + '” 挂在栈顶 “' + name(hd) + '” 下' : '将栈顶词 “' + name(d) + '” 挂在栈中第二词 “' + name(hd) + '” 下')
        + '，新增弧 ' + name(hd) + ' → ' + name(d) + '；“' + name(d) + '” 随后出栈。';
    }
    function adviceText(st, t) {
      const top = st.stack[st.stack.length - 1], second = st.stack[st.stack.length - 2];
      if (t === 'S') return 'SHIFT（当前栈顶两词之间暂不该连弧）';
      if (t === 'LA') return 'LEFT-ARC（“' + name(second) + '” 所依附的中心语正是栈顶 “' + name(top) + '”）';
      return 'RIGHT-ARC（“' + name(top) + '” 所依附的中心语为 “' + name(second) + '”，且它下面要挂的依存词都已连好）';
    }
    function why(n) {
      if (n.arc && S.heads[n.arc[1]] !== n.arc[0]) {
        const d = n.arc[1];
        return '“' + name(d) + '” 应挂在中心语 “' + name(S.heads[d]) + '” 下，这条弧建错了。';
      }
      if (n.arc) {
        const d = n.arc[1], missing = S.heads.map((hd, w) => (hd === d && !state.arcs.some(([a, b]) => a === d && b === w) ? name(w) : null)).filter(Boolean);
        if (missing.length) return '“' + name(d) + '” 弹出栈时，下属依存词 “' + missing.join('”“') + '” 尚未接入；出栈后就无法再挂给它了。';
      }
      return '刚才这一步应选 ' + adviceText(n.before, n.advice) + '。';
    }
    function drawCaption() {
      clear(caption);
      const L = legal();
      let title, body, cls = '';
      if (finished()) {
        const right = state.arcs.filter(([hd, d]) => S.heads[d] === hd).length;
        title = '解析完毕';
        body = '缓冲区已清空，栈中仅留 ROOT。全程共执行 ' + history.length + ' 步，连出 ' + state.arcs.length + ' 条依存弧，其中 ' + right + ' 条与参考依存树相符。'
          + (right === S.words.length ? '句中每个词都准确挂在了对应的中心语下。' : '可点“撤销”退回出错处重试。');
        cls = right === S.words.length ? 'is-good' : 'is-bad';
      } else if (note && note.kind === 'hint') {
        const t = next();
        title = '操作提示';
        body = alive(state) && t ? '建议执行：' + adviceText(state, t) + '。' : '当前状态已无法还原出正确的依存树，请先撤销。';
      } else if (note && note.kind === 'undo' && history.length) {
        title = '已回退一步';
        body = alive(state) ? '从当前状态仍能拼出正确的依存树，可以继续。' : '退到这里依然无法拼出正确的依存树，请再撤销一步。';
        cls = alive(state) ? '' : 'is-bad';
      } else if (note && note.kind === 'dead') {
        title = '已无法到达参考树（可撤销）'; body = '当前状态已无法还原出正确的依存树，请先撤销。'; cls = 'is-bad';
      } else if (note && note.kind === 'step') {
        title = describe(note.t, note.arc, note.moved);
        if (note.wasAlive && !note.nowAlive) { body = '这一步符合规则，但后续再也拼不出正确的依存树了。' + why(note); cls = 'is-bad'; }
        else if (note.wasAlive && note.t !== note.advice) body = '虽然顺序和参考提示不一样，但依然能拼出正确的依存树。';
        else if (!note.wasAlive) { body = '前面已经偏离正确路径，请先撤销回到出错那一步。'; cls = 'is-bad'; }
        else body = '走对了。';
      } else {
        title = '起始状态';
        body = '此时栈中只有 ROOT，整句话的词都排在缓冲区里，尚未连出任何弧。由于栈内仅有一个元素，当前只能执行 SHIFT。';
      }
      caption.className = 'as-caption ' + cls;
      caption.append(h('div.as-cap-title', title), h('div.as-cap-text', body));
      ['S', 'LA', 'RA'].forEach((t) => { btn[t].disabled = !L[t] || finished() || !!timer; });
      stepBtn.disabled = hintBtn.disabled = finished() || !!timer;
      playBtn.textContent = timer ? '停止' : '自动走完';
      playBtn.disabled = finished() && !timer;
      undoBtn.disabled = !history.length || !!timer;
    }

    function drawLog() {
      clear(log);
      log.append(h('thead', h('tr', h('th', '步'), h('th', '栈'), h('th', '缓冲区'), h('th', '新增弧'), h('th', '操作'))));
      const fmtList = (list) => '[' + list.map(name).join(', ') + ']';
      const rows = [h('tr', h('td', '0'), h('td', fmtList(history.length ? history[0].before.stack : state.stack)), h('td', fmtList(history.length ? history[0].before.buffer : state.buffer)), h('td', ''), h('td', '起始状态'))];
      history.forEach((st, k) => {
        const after = k + 1 < history.length ? history[k + 1].before : state;
        rows.push(h('tr' + (st.arc && S.heads[st.arc[1]] !== st.arc[0] ? '.is-wrong' : ''), h('td', String(k + 1)), h('td', fmtList(after.stack)), h('td', fmtList(after.buffer)),
          h('td', st.arc ? name(st.arc[0]) + ' → ' + name(st.arc[1]) : ''), h('td', NAMES[st.t])));
      });
      log.append(h('tbody', rows));
    }

    function render() { drawSvg(); drawConfig(); drawCaption(); drawLog(); }
    load(key);
    return stop;   // navigating away must stop the automatic walk as well
  }

  C.viz.register('arc-standard', { title: '转移式依存解析', mount });
})(window);
