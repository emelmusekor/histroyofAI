// 실험이 함께 쓰는 도구. 실험 하나는 lab({...})을 한 번 불러 시작한다.
//   todo  할 일 한 줄        draw(k)  그림을 처음부터 다시 그린다
//   ratio 그림 높이 비율     down/move/up, tap  누르기와 끌기 (그림 안 좌표)
//   tall  넓은 화면에서 그림을 어디까지 키울지 (너비의 몇 배, 보통 0.9)
// 그림은 실제 화면 크기(k.W, k.H)로 그려서 휴대폰에서도 글자가 작아지지 않는다.
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const C = {
    ink: '#241e12', soft: '#5a4f35', dim: '#6b5f3e', line: '#cdbd90', mid: '#a89768', paper: '#e8dcb8', light: '#f6edd0',
    hole: '#15130f', red: '#a8341a', blue: '#1d5c87', green: '#3b6b32', gold: '#dba733', rose: '#e3a58f', sky: '#9dbfd3'
  };
  let now = null;
  window.endSim = function () { if (now) { const n = now; now = null; n.end(); } };

  window.simTool = {
    // 씨앗이 같으면 늘 같은 차례로 나오는 난수
    rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; },
    gauss(r) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); },
    shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
    // 받침에 따라 조사를 고른다: josa('도서관', '을/를')
    josa(w, pair) {
      const [a, b] = pair.split('/'), c = String(w).slice(-1), n = c.charCodeAt(0) - 0xac00;
      let t;
      if (n >= 0 && n < 11172) t = n % 28; else if (/[0-9]/.test(c)) t = [1, 8, 0, 1, 0, 0, 1, 8, 8, 0][+c]; else t = /[lmnrLMNR]/.test(c) ? 4 : 0;
      if (a === '으로') return w + (t && t !== 8 ? a : b);
      return w + (t ? a : b);
    },
    // 굵은 글씨 뒤에 조사를 붙인다: strong(57, '을/를') → <b>57</b>을
    strong(w, pair) { return `<b>${w}</b>` + this.josa(w, pair).slice(String(w).length); }
  };

  window.lab = function (o) {
    window.endSim();
    const T = window.simTool;
    const box = document.getElementById('simContainer');
    box.replaceChildren();
    const el = (tag, cls, parent, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      if (parent) parent.appendChild(e);
      return e;
    };
    const todo = el('p', 'todo', box, o.todo);
    const stage = el('div', 'stage' + (o.move ? ' drag' : ''), box);
    const cv = el('canvas', '', stage), ctx = cv.getContext('2d');
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    stage.appendChild(svg);
    const ctl = el('div', 'ctl', box);
    const say = el('p', 'say', box);
    const board = o.html ? el('div', 'board', stage) : null;   // 표처럼 글로 된 실험은 그림 대신 여기에 쓴다
    if (board) { cv.remove(); svg.remove(); }
    say.setAttribute('aria-live', 'polite');

    const k = { C, W: 0, H: 0, ctx, svg, stage, board, narrow: false, el };
    const stops = new Set();
    let over = false;
    const keep = (stop) => { stops.add(stop); return () => { stop(); stops.delete(stop); }; };
    k.every = (ms, fn) => { const id = setInterval(fn, ms); return keep(() => clearInterval(id)); };
    k.after = (ms, fn) => { const id = setTimeout(fn, ms); return keep(() => clearTimeout(id)); };
    k.frames = (fn) => {
      let id = 0, last = 0, on = true;
      const tick = (t) => {
        if (!on) return;
        const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
        last = t;
        if (fn(dt) === false) { on = false; return; }
        id = requestAnimationFrame(tick);
      };
      id = requestAnimationFrame(tick);
      return keep(() => { on = false; cancelAnimationFrame(id); });
    };

    // 그리기
    const put = k.put = (tag, a, parent) => {
      const e = document.createElementNS(NS, tag);
      for (const n in a) if (a[n] != null) e.setAttribute(n, a[n]);
      (parent || svg).appendChild(e);
      return e;
    };
    k.rect = (x, y, w, h, fill, a) => put('rect', { x, y, width: Math.max(0, w), height: Math.max(0, h), fill: fill || 'none', ...a });
    k.dot = (x, y, r, fill, a) => put('circle', { cx: x, cy: y, r, fill: fill || 'none', ...a });
    k.line = (x1, y1, x2, y2, stroke, w, a) => put('line', { x1, y1, x2, y2, stroke: stroke || C.ink, 'stroke-width': w || 1.5, 'stroke-linecap': 'round', ...a });
    k.path = (d, stroke, w, a) => put('path', { d, fill: 'none', stroke: stroke || 'none', 'stroke-width': w || 1.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...a });
    k.arrow = (x1, y1, x2, y2, stroke, w = 2, h = 9) => {
      const a = Math.atan2(y2 - y1, x2 - x1), bx = x2 - Math.cos(a) * h * 0.8, by = y2 - Math.sin(a) * h * 0.8;
      k.line(x1, y1, bx, by, stroke, w);
      const p = (d) => `${x2 - Math.cos(a + d) * h},${y2 - Math.sin(a + d) * h}`;
      k.path(`M${x2},${y2}L${p(0.42)}L${p(-0.42)}Z`, null, 0, { fill: stroke || C.ink });
    };
    k.text = (x, y, s, a = {}) => {
      const { size = 15, bold, mid, end, fill = C.ink, mono, ...rest } = a;
      const e = put('text', { x, y, 'font-size': size, 'font-weight': bold ? 700 : 400, 'text-anchor': mid ? 'middle' : end ? 'end' : 'start', fill, ...rest });
      if (mono) e.style.fontFamily = 'Consolas, Menlo, Pretendard, Noto Sans KR, Malgun Gothic, monospace';
      e.textContent = s;
      return e;
    };
    // 가로세로 모두 가운데에 놓는 글자
    k.mark = (x, y, s, a = {}) => k.text(x, y + (a.size || 15) * 0.36, s, { mid: true, ...a });
    k.tri = (x, y, r, fill, a) => k.path(`M${x},${y - r}L${x + r * 0.95},${y + r * 0.72}L${x - r * 0.95},${y + r * 0.72}Z`, a && a.stroke, a && a['stroke-width'], { fill, ...a });

    // 조작 단추
    let row = null;
    k.row = () => (row = el('div', 'ctl-row', ctl));
    const seat = () => row || k.row();
    k.btn = (label, fn, main) => {
      const b = el('button', 'sim-btn' + (main ? ' primary' : ''), seat(), label);
      b.type = 'button';
      b.addEventListener('click', () => fn(b));
      return b;
    };
    k.pick = (label, list, val, fn) => {
      const g = el('div', 'pick', seat());
      g.setAttribute('role', 'group');
      g.setAttribute('aria-label', label);
      const bs = list.map(([v, t]) => {
        const b = el('button', 'sim-btn', g, t);
        b.type = 'button';
        b.addEventListener('click', () => { set(v); fn(v); });
        return [v, b];
      });
      const set = (v) => bs.forEach(([w, b]) => b.setAttribute('aria-pressed', String(w === v)));
      set(val);
      return { set };
    };
    k.range = (label, min, max, step, val, fn, fmt) => {
      const l = el('label', 'rng', seat());
      el('span', '', l, label);
      const i = el('input', '', l);
      i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = val;
      const out = el('output', '', l);
      const show = () => { out.textContent = fmt ? fmt(+i.value) : i.value; };
      i.addEventListener('input', () => { show(); fn(+i.value); });
      show();
      return {
        set(v) { i.value = v; show(); }, get: () => +i.value,
        scale(name, lo, hi, st, v) { l.firstChild.textContent = name; i.min = lo; i.max = hi; i.step = st; i.value = v; show(); }
      };
    };
    // '한 걸음'과 '자동' 단추. step()이 false를 돌려주면 스스로 멈춘다.
    k.play = ({ step, ms = 300, one = '한 걸음', auto = '자동' }) => {
      let stop = null;
      const halt = () => { if (stop) { stop(); stop = null; } if (b) b.textContent = auto; };
      if (one) k.btn(one, () => { halt(); step(); });
      const go = () => { if (step() === false) halt(); };
      const b = k.btn(auto, () => {
        if (stop) return halt();
        b.textContent = '멈추기';
        stop = k.every(typeof ms === 'function' ? ms() : ms, go);
        go();
      }, true);
      return { halt, get on() { return !!stop; }, start() { if (!stop) b.click(); } };
    };
    // '82%' 뒤의 '입니다'가 다음 줄로 혼자 넘어가지 않게 붙인다
    k.say = (html) => { html = html.replace(/%(<\/b>)?(?=[가-힣])/g, '%$1\u2060'); if (say.innerHTML !== html) say.innerHTML = html; };
    k.todo = (s) => { todo.textContent = s; };

    // 크기 맞추기: 태블릿에서는 할 일, 그림, 단추, 설명이 한 화면에 들어오게 한다.
    const card = box.closest('.card') || box;
    let seenW = 0, seenH = 0;
    const fit = (force) => {
      const W = Math.floor(stage.clientWidth);
      if (!W || over) return;
      if (!force && W === seenW && Math.abs(innerHeight - seenH) < 120) return;
      seenW = W; seenH = innerHeight;
      k.W = W; k.narrow = W < 480;
      if (board) return k.redraw();
      const wide = innerWidth >= 900;
      const rest = card.offsetHeight - stage.offsetHeight;
      const room = innerHeight - 56 - rest - (wide ? 52 : 16);
      const ratio = typeof o.ratio === 'function' ? o.ratio(W) : o.ratio || (k.narrow ? 0.86 : 0.68);
      const want = W * (wide ? o.tall || Math.max(ratio, 0.9) : ratio);   // 넓은 화면에서는 단추 위 빈자리까지 그림을 키운다
      k.H = Math.round(Math.max(o.min || (k.narrow ? 250 : 260), Math.min(want, room)));
      stage.style.height = k.H + 'px';
      const d = Math.min(2, devicePixelRatio || 1);
      cv.width = W * d; cv.height = k.H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      svg.setAttribute('viewBox', `0 0 ${W} ${k.H}`);
      if (o.size) o.size(k);
      k.redraw();
    };
    k.redraw = () => {
      if (!k.W || over) return;
      if (board) return o.draw(k);
      svg.replaceChildren();
      if (!o.keepCanvas) ctx.clearRect(0, 0, k.W, k.H);
      o.draw(k);
    };
    const onResize = () => fit(false);
    addEventListener('resize', onResize);

    // 누르기와 끌기
    let held = null;
    const pos = (e) => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * k.W / r.width, (e.clientY - r.top) * k.H / r.height]; };
    svg.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      const [x, y] = pos(e);
      held = { x, y, moved: false, drag: false, id: e.pointerId };
      if (o.down && o.down(x, y) !== false) { held.drag = true; try { svg.setPointerCapture(e.pointerId); } catch (_) { /* 시험용 이벤트 */ } }
    });
    // 빠르게 끌다 놓으면 크롬이 '던지기'로 보고 바로 다음 누르기를 삼킨다. 끄는 동안에는 그 몸짓을 막는다.
    svg.addEventListener('touchstart', (e) => { if (held && held.drag && e.cancelable) e.preventDefault(); }, { passive: false });
    svg.addEventListener('pointermove', (e) => {
      if (!held || held.id !== e.pointerId) return;
      const [x, y] = pos(e);
      if (Math.hypot(x - held.x, y - held.y) > 8) held.moved = true;
      if (held.drag && o.move) o.move(x, y);
    });
    svg.addEventListener('pointerup', (e) => {
      if (!held || held.id !== e.pointerId) return;
      const h = held, [x, y] = pos(e);
      held = null;
      if (h.drag && o.up) o.up(x, y);
      if (!h.moved && o.tap) o.tap(x, y);
    });
    svg.addEventListener('pointercancel', () => { const h = held; held = null; if (h && h.drag && o.up) o.up(h.x, h.y); });
    if (o.tap || o.down) svg.style.cursor = 'pointer';

    k.end = () => { over = true; stops.forEach((s) => s()); stops.clear(); removeEventListener('resize', onResize); };
    now = k;
    window.simNow = k;
    // 단추를 만든 다음에 크기를 잰다.
    k.start = () => { fit(true); return k; };
    return k;
  };
})();
