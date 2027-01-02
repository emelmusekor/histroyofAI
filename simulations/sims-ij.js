// I 기계학습, J 신경망
(function () {
  const { rng, gauss, josa, clamp } = simTool, strong = (w, p) => simTool.strong(w, p);
  const newSeed = () => Math.floor(Math.random() * 1e9), sum = (a) => a.reduce((x, y) => x + y, 0), mean = (a) => sum(a) / a.length;
  const TINT = ['#bfcbbd', '#e4bc9c'];                     // 바탕색: 전진, 멈춤

  // 멈출지 갈지 적은 기록. 멈추는 데 드는 거리보다 가까우면 멈춤이고, 잡음(blur)을 조금 섞는다.
  const need = (v) => v / 3.6 * 0.7 + (v / 3.6) ** 2 / 14;
  const records = (n, seed, blur, gap = 0) => {
    const r = rng(seed), a = [];
    while (a.length < n) {
      const d = 2 + r() * 44, v = 4 + r() * 54, m = d - need(v);
      if (Math.abs(m) < gap || a.some((p) => Math.hypot((p.d - d) * 1.1, p.v - v) < 4.6)) continue;
      a.push({ d, v, stop: m + gauss(r) * blur < 0 });
    }
    return a;
  };
  // 1920년대에 자동차의 빠르기(mph)와 멈출 때까지 간 거리(ft)를 잰 기록 50개. Ezekiel(1930)에 실린 것으로 R의 cars 자료와 같다.
  // 1마일은 1.609344km, 1피트는 0.3048m로 바꾼다.
  const MPH = '4 4 7 7 8 9 10 10 10 11 11 12 12 12 12 13 13 13 13 14 14 14 14 15 15 15 16 16 17 17 17 18 18 18 18 19 19 19 20 20 20 20 20 22 23 24 24 24 24 25'.split(' ');
  const FT = '2 10 4 22 16 10 18 26 34 17 28 14 20 24 28 26 34 34 46 26 36 60 80 20 26 54 32 40 32 40 50 42 56 76 84 36 46 68 32 48 52 56 64 66 54 70 92 93 120 85'.split(' ');
  const CARS = MPH.map((v, i) => [v * 1.609344, FT[i] * 0.3048]);

  // 그래프 자리. X, Y = [처음, 끝, 눈금 간격, 이름]
  const scale = (L, T, R, B, X, Y) => ({
    L, T, R, B, X, Y,
    px: (v) => L + (v - X[0]) / (X[1] - X[0]) * (R - L), py: (v) => B - (v - Y[0]) / (Y[1] - Y[0]) * (B - T),
    ix: (x) => X[0] + (clamp(x, L, R) - L) / (R - L) * (X[1] - X[0]), iy: (y) => Y[0] + (B - clamp(y, T, B)) / (B - T) * (Y[1] - Y[0])
  });
  const axes = (k, s) => {
    const { C } = k, { L, T, R, B, X, Y } = s;
    for (let v = Math.ceil(X[0] / X[2]) * X[2]; v <= X[1]; v += X[2]) { k.line(s.px(v), T, s.px(v), B, C.line, 1); k.mark(s.px(v), B + 13, v, { size: 13, fill: C.soft }); }
    for (let v = Math.ceil(Y[0] / Y[2]) * Y[2]; v <= Y[1]; v += Y[2]) { k.line(L, s.py(v), R, s.py(v), C.line, 1); k.text(L - 6, s.py(v) + 5, v, { size: 13, end: true, fill: C.soft }); }
    k.rect(L, T, R - L, B - T, 'none', { stroke: C.ink, 'stroke-width': 1.5 });
    k.text(R, B + 32, X[3], { size: 14, end: true, fill: C.soft });
    k.text(0, T - 10, Y[3], { size: 14, fill: C.soft });
  };
  const DRIVE = [[0, 48, 10, '장애물까지 거리 (m)'], [0, 60, 10, '빠르기 (km/h)']];
  const sign = (k, x, y, stop, big) => {
    const { C } = k, s = big ? 9 : 6.5, a = { stroke: big ? C.ink : C.paper, 'stroke-width': big ? 2.5 : 1 };
    if (stop) k.rect(x - s, y - s, s * 2, s * 2, C.red, a); else k.dot(x, y, s + 0.5, C.blue, a);
  };
  const legend = (k, R = k.W) => { sign(k, R - 112, 12, true); k.text(R - 100, 17, '멈춤', { size: 14 }); sign(k, R - 50, 12, false); k.text(R - 38, 17, '전진', { size: 14 }); };
  // 다각형에서 일차식 f(x, y)가 0보다 큰 쪽만 잘라 낸다.
  const half = (pts, f) => {
    const out = [];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length], a = f(...p), b = f(...q);
      if (a > 0) out.push(p);
      if (a > 0 !== b > 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    return out;
  };
  const poly = (k, pts, fill) => { if (pts.length > 2) k.path('M' + pts.map((p) => p.join(',')).join('L') + 'Z', null, 0, { fill }); };
  const corners = (s) => [[s.L, s.T], [s.R, s.T], [s.R, s.B], [s.L, s.B]];

  // 139 k-최근접 이웃: 가까운 점 K개에게 물어 많은 쪽을 따른다
  SIM_MAP[139] = function () {
    const pts = records(42, 21, 3.4);
    let K = 3, q = { d: 15, v: 41 }, s, hit = null, from;
    const near = (x, y, skip) => pts.filter((p) => p !== skip).map((p) => [Math.hypot(s.px(p.d) - x, s.py(p.v) - y), p]).sort((a, b) => a[0] - b[0]).slice(0, K).map((a) => a[1]);
    const stops = (a) => a.filter((p) => p.stop).length;
    const right = () => pts.filter((p) => stops(near(s.px(p.d), s.py(p.v), p)) * 2 > K === p.stop).length;
    const shade = () => {
      const { ctx } = k, c = 6;
      ctx.clearRect(0, 0, k.W, k.H);
      for (let y = s.T; y < s.B; y += c) for (let x = s.L; x < s.R; x += c) { ctx.fillStyle = TINT[+(stops(near(x + c / 2, y + c / 2)) * 2 > K)]; ctx.fillRect(x, y, Math.min(c, s.R - x), Math.min(c, s.B - y)); }
    };
    const tell = () => {
      const a = near(s.px(q.d), s.py(q.v)), n = stops(a), yes = n * 2 > K;
      k.say(K === 1 ? `가장 가까운 점이 ${yes ? '멈춤' : '전진'}이라서 이 자리도 <b>${yes ? '멈춤' : '전진'}</b>으로 봅니다.` : `가장 가까운 ${K}개 가운데 멈춤이 ${n}개, 전진이 ${K - n}개입니다. 그래서 이 자리는 <b>${yes ? '멈춤' : '전진'}</b>으로 봅니다.`);
    };
    const k = lab({
      todo: '물음표를 끌어 옮깁니다. 가까운 점들이 그 자리에서 멈출지 갈지 정합니다.',
      ratio: (W) => (W < 480 ? 0.95 : 0.7), keepCanvas: true,
      size(k) { s = scale(28, 30, k.W - 2, k.H - 38, ...DRIVE); shade(); },
      draw(k) {
        const { C, W } = k, x = s.px(q.d), y = s.py(q.v), a = near(x, y), yes = stops(a) * 2 > K;
        axes(k, s); legend(k);
        a.forEach((p) => k.line(x, y, s.px(p.d), s.py(p.v), C.ink, 2.5));
        pts.forEach((p) => sign(k, s.px(p.d), s.py(p.v), p.stop, a.includes(p)));
        k.dot(x, y, 18, C.ink); k.mark(x, y, '?', { size: 22, bold: true, fill: C.gold });
        const tx = x + 84 > W ? x - 80 : x + 24;
        k.rect(tx, y - 15, 56, 30, yes ? C.red : C.blue); k.mark(tx + 28, y, yes ? '멈춤' : '전진', { size: 16, bold: true, fill: C.light });
      },
      down(x, y) {
        from = [x, y];
        hit = Math.hypot(s.px(q.d) - x, s.py(q.v) - y) < 30 ? null : pts.find((p) => Math.hypot(s.px(p.d) - x, s.py(p.v) - y) < 16) || null;
        if (!hit) this.move(x, y);
      },
      move(x, y) { if (hit && Math.hypot(x - from[0], y - from[1]) < 10) return; hit = null; q = { d: s.ix(x), v: s.iy(y) }; k.redraw(); tell(); },
      tap() { if (!hit) return; hit.stop = !hit.stop; shade(); k.redraw(); k.say(`점 하나를 <b>${hit.stop ? '멈춤' : '전진'}</b>으로 바꾸었습니다. 그 둘레의 바탕색이 어떻게 달라졌는지 보세요.`); }
    });
    k.pick('물어볼 점의 수', [[1, '가까운 1개'], [3, '3개'], [7, '7개'], [15, '15개']], K, (v) => {
      K = v; shade(); k.redraw();
      k.say(`기록 42개를 하나씩 가리고 가까운 ${K}개로 맞혀 보면 <b>${right()}개</b>를 맞힙니다. ` + (K === 1 ? '혼자 떨어진 점 둘레에 작은 섬이 생깁니다.' : K === 15 ? '많이 물을수록 경계가 완만해집니다.' : ''));
    });
    k.start(); tell();
    k.peek = () => ({ K, q, near: near(s.px(q.d), s.py(q.v)).map((p) => pts.indexOf(p)), pts: pts.map((p) => [s.px(p.d), s.py(p.v), p.stop]), at: [s.px(q.d), s.py(q.v)], right: right() });
  };

  // 140 선형 회귀: 선의 두 끝을 끌어 오차의 제곱 합을 줄인다
  SIM_MAP[140] = function () {
    const X1 = 3, X2 = 43, n = CARS.length, mx = mean(CARS.map((p) => p[0])), my = mean(CARS.map((p) => p[1]));
    const slope = sum(CARS.map((p) => (p[0] - mx) * (p[1] - my))) / sum(CARS.map((p) => (p[0] - mx) ** 2)), at = (x) => my + slope * (x - mx);
    const BEST = [at(X1), at(X2)];
    let y = [my, my], s, end = 0, v = 30, stop = null;
    const line = (x) => y[0] + (y[1] - y[0]) * (x - X1) / (X2 - X1);
    const sse = (f) => sum(CARS.map((p) => (p[1] - f(p[0])) ** 2)), least = sse(at), num = (a) => Math.round(a).toLocaleString('ko-KR');
    const tell = () => { const e = sse(line); k.say(e < least * 1.01 ? `제곱 합 <b>${num(e)}</b>, 가장 잘 맞는 선입니다. 빠르기가 ${v}km/h이면 ${line(v).toFixed(1)}m를 가서 멈춘다고 봅니다.` : `점과 선 사이를 재서 제곱하고 모두 더하면 <b>${num(e)}</b>입니다. 이 값을 가장 작게 줄이면 ${num(least)}입니다.`); };
    const k = lab({
      todo: '선의 양 끝을 위아래로 끌어 점들에 가장 잘 맞는 선을 찾습니다.',
      ratio: (W) => (W < 480 ? 0.95 : 0.7),
      size(k) { s = scale(28, 30, k.W - 2, k.H - 38, [0, 46, 10, '자동차의 빠르기 (km/h)'], [-4, 40, 10, '멈출 때까지 간 거리 (m)']); },
      draw(k) {
        const { C } = k;
        axes(k, s);
        CARS.forEach((p) => k.line(s.px(p[0]), s.py(p[1]), s.px(p[0]), s.py(line(p[0])), C.rose, 2.5));
        k.line(s.px(X1), s.py(y[0]), s.px(X2), s.py(y[1]), C.red, 4);
        CARS.forEach((p) => k.dot(s.px(p[0]), s.py(p[1]), 5, C.ink, { stroke: C.paper, 'stroke-width': 1 }));
        [X1, X2].forEach((x, i) => k.dot(s.px(x), s.py(y[i]), 15, C.red, { stroke: C.light, 'stroke-width': 3 }));
        const a = s.px(v), b = s.py(line(v));
        k.line(a, s.B, a, b, C.blue, 2, { 'stroke-dasharray': '3 5' }); k.line(s.L, b, a, b, C.blue, 2, { 'stroke-dasharray': '3 5' });
        k.dot(a, b, 7, C.blue, { stroke: C.light, 'stroke-width': 2 });
        k.text(a + (v > 34 ? -9 : 9), s.B - 8, `${line(v).toFixed(1)}m`, { size: 16, bold: true, end: v > 34, fill: C.blue, 'paint-order': 'stroke', stroke: C.paper, 'stroke-width': 5 });
        // 지금 오차와 가장 작은 오차
        const w = (s.R - s.L) * 0.4, top = Math.max(least * 3, sse(line)), x0 = s.L + 10;
        [['내 선', sse(line), C.red], ['가장 작은 값', least, C.ink]].forEach(([t, e, c], i) => { const yy = s.T + 10 + i * 36; k.text(x0, yy + 13, `${t} ${num(e)}`, { size: 14, bold: true, fill: c }); k.rect(x0, yy + 18, w * e / top, 9, c); });
      },
      down(x, yy) { if (stop) { stop(); stop = null; } end = Math.abs(x - s.px(X1)) < Math.abs(x - s.px(X2)) ? 0 : 1; this.move(x, yy); },
      move(x, yy) { y[end] = s.iy(yy); k.redraw(); tell(); }
    });
    k.btn('가장 잘 맞는 선', () => {
      const a = [...y]; let t = 0;
      if (stop) stop();
      stop = k.frames((dt) => { t = Math.min(1, t + dt * 1.6); const e = 1 - (1 - t) ** 3; y = a.map((q, i) => q + (BEST[i] - q) * e); k.redraw(); if (t < 1) return true; stop = null; tell(); return false; });
    }, true);
    k.range('이 빠르기라면', 10, 42, 1, v, (x) => { v = x; k.redraw(); k.say(`지금 선으로는 ${v}km/h로 달리던 자동차가 <b>${line(v).toFixed(1)}m</b>를 가서 멈춘다고 봅니다.`); }, (x) => x + 'km/h');
    k.say('1920년대에 자동차의 빠르기와 멈출 때까지 간 거리를 쉰 번 잰 기록입니다. 선을 눕혀 놓았습니다.');
    k.peek = () => ({ y: [...y], BEST, sse: sse(line), least, n, slope, at0: at(0), busy: !!stop });
    k.start();
  };

  // 146 결정나무: 질문을 하나씩 더해 영역을 나눈다
  SIM_MAP[146] = function () {
    const pts = records(44, 12, 2.6), ASK = 3, NAME = { d: ['거리', 'm'], v: ['빠르기', 'km/h'] };
    const fresh = () => ({ lo: { d: 0, v: 0 }, hi: { d: 48, v: 60 }, cut: null });
    let root = fresh(), made = [], by = 'd', s, box, live = null, mine = true;
    const inside = (n) => pts.filter((p) => p.d >= n.lo.d && p.d < n.hi.d && p.v >= n.lo.v && p.v < n.hi.v);
    const count = (n) => { const a = inside(n), c = a.filter((p) => p.stop).length; return { n: a.length, c, stop: c * 2 >= a.length && a.length > 0, hit: Math.max(c, a.length - c) }; };
    const leaves = (n) => (n.cut ? [...leaves(n.cut.a), ...leaves(n.cut.b)] : [n]);
    const score = (r = root) => sum(leaves(r).map((n) => count(n).hit));
    const split = (n, ax, at) => { n.cut = { ax, at, a: { lo: { ...n.lo }, hi: { ...n.hi, [ax]: at }, cut: null }, b: { lo: { ...n.lo, [ax]: at }, hi: { ...n.hi }, cut: null } }; };
    // 지니 지수가 가장 많이 줄어드는 질문을 고른다.
    const gini = (a) => { const q = a.filter((p) => p.stop).length / (a.length || 1); return a.length * 2 * q * (1 - q); };
    const choose = (r) => {
      let m = null;
      leaves(r).forEach((n) => { const a = inside(n); ['d', 'v'].forEach((ax) => { const t = [...a].sort((p, q) => p[ax] - q[ax]); for (let i = 1; i < t.length; i++) { const at = Math.round((t[i - 1][ax] + t[i][ax]) * 5) / 10, L = t.filter((p) => p[ax] < at), g = gini(t) - gini(L) - gini(t.filter((p) => p[ax] >= at)); if (L.length && L.length < t.length && (!m || g > m.g + 1e-9)) m = { n, ax, at, g }; } }); });
      return m && m.g > 1e-9 ? m : null;
    };
    const rival = (() => { const r = fresh(); for (let i = 0; i < ASK; i++) { const m = choose(r); if (m) split(m.n, m.ax, m.at); } return score(r); })();
    const ask = (c) => `${NAME[c.ax][0]} ${c.at}${NAME[c.ax][1]}`;
    const tell = (n) => {
      const { ax } = n.cut, a = count(n.cut.a);
      k.say((a.n ? `${josa(ask(n.cut), '보다/보다')} ${ax === 'd' ? '가까운' : '느린'} ${a.n}개 가운데 ${a.hit}개가 ${a.stop ? '멈춤' : '전진'}입니다. ` : '') + `질문 ${made.length}개로 ${pts.length}개 가운데 <b>${score()}개</b>를 맞힙니다.` + (made.length === ASK && mine ? ` 컴퓨터가 고른 질문 세 개는 ${rival}개를 맞힙니다.` : ''));
    };
    const k = lab({
      todo: '무엇으로 물을지 고르고, 점 그림을 눌러 나눌 자리를 정합니다. 질문은 세 번까지입니다.',
      ratio: (W) => (W < 480 ? 1.25 : 0.72), tall: 0.8,
      size(k) {
        const { W, H } = k, N = k.narrow;
        s = scale(28, 30, N ? W - 2 : W * 0.62, N ? H * 0.6 - 30 : H - 38, ...DRIVE);
        box = N ? [0, H * 0.6 + 26, W, H - 4] : [W * 0.62 + 18, 44, W, H - 30];
      },
      draw(k) {
        const { C } = k;
        leaves(root).forEach((n) => { const c = count(n); k.rect(s.px(n.lo.d), s.py(n.hi.v), s.px(n.hi.d) - s.px(n.lo.d), s.py(n.lo.v) - s.py(n.hi.v), c.n ? TINT[+c.stop] : C.paper); });
        axes(k, s); legend(k, s.R);
        const walls = (n) => { if (!n.cut) return; const { ax, at, a, b } = n.cut; if (ax === 'd') k.line(s.px(at), s.py(n.lo.v), s.px(at), s.py(n.hi.v), C.ink, 5); else k.line(s.px(n.lo.d), s.py(at), s.px(n.hi.d), s.py(at), C.ink, 5); walls(a); walls(b); };
        walls(root);
        pts.forEach((p) => sign(k, s.px(p.d), s.py(p.v), p.stop));
        // 나무 그림
        const [L, T, R, B] = box, cols = leaves(root).length, cw = (R - L) / cols;
        let i = 0, deep = 0;
        const lay = (n, y) => { n.y = y; deep = Math.max(deep, y); if (!n.cut) { n.x = L + (i++ + 0.5) * cw; return; } lay(n.cut.a, y + 1); lay(n.cut.b, y + 1); n.x = (n.cut.a.x + n.cut.b.x) / 2; };
        lay(root, 0);
        const rh = Math.min(k.narrow ? 62 : 96, (B - T - 40) / Math.max(1, deep)), Y = (n) => T + 18 + n.y * rh;
        const wire = (n) => { if (!n.cut) return; [[n.cut.a, '예'], [n.cut.b, '아니오']].forEach(([c, t], j) => { k.line(n.x, Y(n), c.x, Y(c), C.soft, 2.5); k.mark((n.x + c.x) / 2 + (j ? 20 : -12), (Y(n) + Y(c)) / 2 - 2, t, { size: 13, fill: C.soft }); wire(c); }); };
        const node = (n) => {
          if (n.cut) { const t = `${NAME[n.cut.ax][0]} < ${n.cut.at}`, w = t.length * 8 + 22; k.rect(n.x - w / 2, Y(n) - 15, w, 30, C.ink); k.mark(n.x, Y(n), t, { size: 14, bold: true, fill: C.light }); node(n.cut.a); node(n.cut.b); return; }
          const c = count(n), w = Math.min(cw - 6, 66);
          k.rect(n.x - w / 2, Y(n) - 18, w, 38, c.n ? (c.stop ? C.red : C.blue) : C.mid);
          k.mark(n.x, Y(n) - 7, c.n ? (c.stop ? '멈춤' : '전진') : '없음', { size: 14, bold: true, fill: C.light }); k.mark(n.x, Y(n) + 10, `${c.hit}/${c.n}`, { size: 13, fill: C.light });
        };
        wire(root); node(root);
      },
      down(x, y) {
        if (x > s.R + 8 || y > s.B + 8) return false;
        if (made.length >= ASK) { k.say('질문 세 개를 다 썼습니다. 되돌리기를 누르고 다른 곳을 나눠 보세요.'); return false; }
        const d = s.ix(x), v = s.iy(y);
        mine = true; live = leaves(root).find((n) => d >= n.lo.d && d <= n.hi.d && v >= n.lo.v && v <= n.hi.v); made.push(live); this.move(x, y);
      },
      move(x, y) {
        const at = by === 'd' ? s.ix(x) : s.iy(y), lo = live.lo[by], hi = live.hi[by];
        split(live, by, clamp(Math.round(at), Math.ceil(lo) + 1, Math.floor(hi) - 1)); k.redraw(); tell(live);
      }
    });
    k.pick('무엇으로 물을지', [['d', '거리로 묻기'], ['v', '빠르기로 묻기']], by, (v) => { by = v; k.say(v === 'd' ? '점 그림을 누르면 그 자리에 세로선이 생깁니다.' : '점 그림을 누르면 그 자리에 가로선이 생깁니다.'); });
    k.btn('되돌리기', () => { const n = made.pop(); if (n) n.cut = null; k.redraw(); if (made.length) tell(made[made.length - 1]); else k.say('나누지 않으면 모든 자리를 똑같이 봅니다.'); });
    k.btn('컴퓨터가 고르기', () => {
      if (made.length >= ASK) { root = fresh(); made = []; }
      mine = false;
      const m = choose(root);
      if (!m) return k.say('나뉜 칸마다 한 가지 점만 있어서 더 물을 것이 없습니다.');
      split(m.n, m.ax, m.at); made.push(m.n); k.redraw(); tell(m.n);
    }, true);
    k.say('지금은 질문이 없어서 모든 자리를 전진으로 봅니다. 먼저 거리로 나눠 보세요.');
    k.peek = () => ({ by, score: score(), rival, asks: made.length, pts, leaves: leaves(root).map((n) => ({ lo: n.lo, hi: n.hi, ...count(n) })), cuts: made.map((n) => [n.cut.ax, n.cut.at]) });
    k.start();
  };

  // 150 k-평균: 중심을 묶음의 평균 자리로 옮기기를 되풀이한다
  SIM_MAP[150] = function () {
    let K = 3, pts, mid, trail, own, held = null, geo, steps;
    const near = (p, c = mid) => { let b = 0; c.forEach((m, i) => { if ((m[0] - p[0]) ** 2 + (m[1] - p[1]) ** 2 < (c[b][0] - p[0]) ** 2 + (c[b][1] - p[1]) ** 2 - 1e-12) b = i; }); return b; };
    const cost = (c = mid) => sum(pts.map((p) => { const m = c[near(p, c)]; return (m[0] - p[0]) ** 2 + (m[1] - p[1]) ** 2; }));
    const join = () => { own = pts.map((p) => near(p)); };
    const shift = (c, o) => c.map((m, i) => { const a = pts.filter((_, j) => o[j] === i); return a.length ? [mean(a.map((p) => p[0])), mean(a.map((p) => p[1]))] : m; });
    const start = (r, n) => { const a = []; while (a.length < n) { const p = pts[Math.floor(r() * pts.length)]; if (!a.includes(p)) a.push(p); } return a.map((p) => [...p]); };
    const drop = (r = rng(newSeed())) => { mid = start(r, K); trail = mid.map((m) => [m]); steps = 0; join(); };
    const scatter = (seed) => {
      const r = rng(seed), c = [];
      while (c.length < 4) { const p = [1.6 + r() * 6.8, 1.6 + r() * 6.8]; if (c.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 3)) c.push(p); }
      pts = [];
      c.forEach((m) => { for (let i = 0; i < 14; i++) pts.push([clamp(m[0] + gauss(r) * 0.85, 0.2, 9.8), clamp(m[1] + gauss(r) * 0.85, 0.2, 9.8)]); });
    };
    scatter(3); drop(rng(8));
    // 자리를 바꾸어 60번 다시 시작해서 얻은 가장 작은 합
    const least = () => { const r = rng(1); let m = Infinity; for (let t = 0; t < 60; t++) { let c = start(r, K); for (let i = 0; i < 40; i++) c = shift(c, pts.map((p) => near(p, c))); m = Math.min(m, cost(c)); } return m; };
    const step = () => {
      const c = shift(mid, own), far = Math.max(...c.map((m, i) => Math.hypot(m[0] - mid[i][0], m[1] - mid[i][1]))), was = own, before = cost();
      if (far < 1e-6) { const b = least(), now = cost(); k.say(`중심이 더 움직이지 않습니다. 거리 제곱의 합은 <b>${now.toFixed(1)}</b>입니다. ` + (now > b * 1.005 ? `시작 자리를 바꾸면 ${b.toFixed(1)}까지 줄어듭니다.` : '시작 자리를 60번 바꿔 보아도 이보다 작아지지 않습니다.')); return false; }
      mid = c; c.forEach((m, i) => trail[i].push(m)); steps++; join(); k.redraw();
      const n = own.filter((o, i) => o !== was[i]).length;
      k.say(`중심을 자기 점들의 평균 자리로 옮겼습니다. 점 ${n}개가 묶음을 바꾸었고, 거리 제곱의 합은 ${before.toFixed(1)}에서 <b>${cost().toFixed(1)}</b>로 줄었습니다.`);
      return true;
    };
    const k = lab({
      todo: '큰 원을 끌거나 한 걸음을 눌러 봅니다. 점은 늘 가장 가까운 원의 묶음에 들어갑니다.',
      ratio: (W) => (W < 480 ? 0.92 : 0.7),
      draw(k) {
        const { C, W, H } = k, INK = [C.red, C.blue, C.green, '#865b00', C.ink], X = (p) => p[0] / 10 * W, Y = (p) => p[1] / 10 * H;
        geo = { X, Y };
        k.rect(0, 0, W, H, C.light);
        pts.forEach((p, i) => k.line(X(p), Y(p), X(mid[own[i]]), Y(mid[own[i]]), INK[own[i]], 1.5, { opacity: 0.35 }));
        trail.forEach((t, i) => { if (t.length > 1) k.path('M' + t.map((m) => X(m) + ',' + Y(m)).join('L'), INK[i], 4, { 'stroke-dasharray': '1 9' }); });
        pts.forEach((p, i) => k.dot(X(p), Y(p), 6.5, INK[own[i]], { stroke: C.light, 'stroke-width': 1.5 }));
        mid.forEach((m, i) => { k.dot(X(m), Y(m), 19, INK[i], { stroke: C.light, 'stroke-width': 4 }); k.mark(X(m), Y(m), own.filter((o) => o === i).length, { size: 17, bold: true, fill: C.light }); });
      },
      down(x, y) { const d = mid.map((m) => Math.hypot(geo.X(m) - x, geo.Y(m) - y)), i = d.indexOf(Math.min(...d)); held = d[i] < 34 ? i : null; if (held != null) play.halt(); },
      move(x, y) {
        if (held == null) return;
        mid[held] = [clamp(x / k.W * 10, 0, 10), clamp(y / k.H * 10, 0, 10)]; trail = mid.map((m) => [m]); join(); k.redraw();
        k.say(`거리 제곱의 합이 <b>${cost().toFixed(1)}</b>입니다. 점들 한가운데로 옮길수록 작아집니다.`);
      },
      tap(x, y) { if (held != null) return; pts.push([x / k.W * 10, y / k.H * 10]); join(); k.redraw(); k.say(`점을 하나 더했습니다. 지금 점은 ${pts.length}개입니다.`); }
    });
    k.pick('묶음의 수', [2, 3, 4, 5].map((n) => [n, n + '묶음']), K, (v) => { K = v; play.halt(); drop(); k.redraw(); k.say(`원 ${K}개를 아무 점 위에나 놓았습니다. 한 걸음을 눌러 보세요.`); });
    k.row();
    const play = k.play({ step, ms: 800 });
    k.btn('원 다시 놓기', () => { play.halt(); drop(); k.redraw(); k.say('원을 다른 자리에 놓았습니다. 시작 자리에 따라 묶음이 달라지기도 합니다.'); });
    k.btn('다른 점', () => { play.halt(); scatter(newSeed()); drop(); k.redraw(); k.say('점을 새로 뿌렸습니다. 몇 묶음이 알맞을지 골라 보세요.'); });
    k.say('원 안의 수는 그 묶음에 든 점의 수입니다. 빈 곳을 누르면 점이 하나 생깁니다.');
    k.peek = () => ({ K, pts: pts.map((p) => [...p]), mid: mid.map((m) => [...m]), own: [...own], cost: cost(), steps, busy: play.on });
    k.start();
  };

  // 155 인공 뉴런: 입력에 가중치를 곱해 더한 값이 문턱까지 오르면 켜진다
  SIM_MAP[155] = function () {
    const CASES = [[0, 0], [1, 0], [0, 1], [1, 1]], IN = ['비', '바람'];
    const RULES = { and: ['비와 바람이 함께 있을 때만', (a, b) => a && b], or: ['비나 바람 하나라도 있을 때', (a, b) => a || b], only: ['바람 없이 비만 올 때', (a, b) => a && !b] };
    let w = [1, 1], limit = 3, on = [1, 1], rule = 'and', geo;
    const num = (v) => String(v).replace('-', '−');
    const total = (c) => c[0] * w[0] + c[1] * w[1], fire = (c) => total(c) >= limit, want = (c) => !!RULES[rule][1](...c);
    const good = () => CASES.filter((c) => fire(c) === want(c)).length;
    const tell = () => k.say(good() === 4 ? `네 경우 모두 규칙대로입니다. 이제 이 뉴런은 <b>${RULES[rule][0]}</b> 울립니다.` :
      `비 ${on[0]} × ${num(w[0])} 더하기 바람 ${on[1]} × ${num(w[1])}은 <b>${num(total(on))}</b>입니다. 문턱 ${num(limit)}${fire(on) ? '까지 올라서 경보가 울립니다.' : '보다 작아서 조용합니다.'} 네 경우 가운데 ${good()}가지가 규칙과 같습니다.`);
    const k = lab({
      todo: '비바람 경보를 울리는 뉴런입니다. 가중치와 문턱을 바꿔 네 경우가 모두 규칙대로 되게 합니다.',
      ratio: (W) => (W < 480 ? 0.95 : 0.7), tall: 0.8,
      draw(k) {
        const { C, W, H, narrow: N } = k, th = N ? 84 : 104, B = H - th - 14, s = N ? 58 : 78, tx = W * (N ? 0.52 : 0.5), tw = N ? 44 : 62;
        geo = { top: H - th, box: [B * 0.25, B * 0.75].map((y) => [0, y - s / 2, s]) };
        // 입력과 가중치
        on.forEach((v, i) => {
          const y = B * (i ? 0.75 : 0.25), c = !v || !w[i] ? C.mid : w[i] < 0 ? C.blue : C.red, x1 = s + 4, x2 = tx - tw / 2 - 5, y2 = B / 2 + (i ? 16 : -16);
          k.arrow(x1, y, x2, y2, c, 2 + Math.abs(w[i]) * 2.4, 12 + Math.abs(w[i]) * 2);
          k.rect(0, y - s / 2, s, s, v ? C.ink : C.light, { stroke: C.ink, 'stroke-width': 2 });
          k.mark(s / 2, y - s * 0.17, IN[i], { size: N ? 15 : 17, bold: true, fill: v ? C.light : C.ink }); k.mark(s / 2, y + s * 0.2, v, { size: N ? 20 : 26, bold: true, fill: v ? C.gold : C.soft });
          const mx = x1 + (x2 - x1) * 0.45, my = y + (y2 - y) * 0.45;
          k.rect(mx - 22, my - 14, 44, 28, C.paper, { stroke: C.mid }); k.mark(mx, my, '× ' + num(w[i]), { size: 15, bold: true, fill: w[i] < 0 ? C.blue : C.ink });
        });
        // 더한 값과 문턱
        const Y = (v) => B / 2 + 12 - v / 6 * (B / 2 - 24), v = total(on), yes = fire(on);
        k.rect(tx - tw / 2, Y(6) - 6, tw, Y(-6) - Y(6) + 12, C.light, { stroke: C.ink, 'stroke-width': 2, rx: 6 });
        k.rect(tx - tw / 2 + 5, Math.min(Y(0), Y(v)), tw - 10, Math.abs(Y(v) - Y(0)), yes ? C.red : v < 0 ? C.blue : C.mid);
        k.line(tx - tw / 2, Y(0), tx + tw / 2, Y(0), C.soft, 1.5);
        k.text(tx, Y(6) - 14, '합 ' + num(v), { size: N ? 17 : 20, bold: true, mid: true, fill: yes ? C.red : C.ink });
        k.line(tx - tw / 2 - 10, Y(limit), tx + tw / 2 + 10, Y(limit), C.ink, 4);
        k.text(tx + tw / 2 + 15, Y(limit) + (limit >= 0 ? -6 : 18), '문턱 ' + num(limit), { size: 15, bold: true });
        // 경보
        const bw = N ? 66 : 104, bh = N ? 60 : 84;
        k.arrow(tx + tw / 2 + 6, B / 2, W - bw - 6, B / 2, yes ? C.red : C.mid, yes ? 6 : 3, 14);
        k.rect(W - bw, B / 2 - bh / 2, bw, bh, yes ? C.red : C.paper, { stroke: yes ? C.red : C.mid, 'stroke-width': 2 });
        k.mark(W - bw / 2, B / 2, yes ? '울림' : '조용', { size: N ? 19 : 26, bold: true, fill: yes ? C.light : C.soft });
        // 네 경우
        const cw = W / 4;
        CASES.forEach((c, i) => {
          const x = i * cw + 2, a = fire(c), ok = a === want(c), me = c[0] === on[0] && c[1] === on[1], cx = x + cw / 2 - 2;
          k.rect(x + 1, H - th + 2, cw - 6, th - 4, ok ? TINT[0] : TINT[1], { stroke: me ? C.ink : C.mid, 'stroke-width': me ? 4 : 1 });
          k.mark(cx, H - th + 17, `비 ${c[0]} 바람 ${c[1]}`, { size: N ? 13 : 15 });
          k.mark(cx, H - th + (N ? 42 : 48), a ? '울림' : '조용', { size: N ? 17 : 21, bold: true, fill: a ? C.red : C.ink });
          k.mark(cx, H - th + (N ? 66 : 82), ok ? '규칙대로' : '규칙은 ' + (want(c) ? '울림' : '조용'), { size: N ? 13 : 15, bold: !ok });
        });
      },
      tap(x, y) {
        const i = geo.box.findIndex(([X, Y, s]) => x <= X + s + 14 && y >= Y - 8 && y <= Y + s + 8);
        if (i >= 0) on[i] = 1 - on[i]; else if (y > geo.top) on = [...CASES[clamp(Math.floor(x / k.W * 4), 0, 3)]]; else return;
        k.redraw(); tell();
      }
    });
    k.pick('경보 규칙', [['and', '둘 다 있을 때만'], ['or', '하나라도'], ['only', '비만 올 때']], rule, (v) => { rule = v; k.redraw(); if (good() === 4) tell(); else k.say(`이번에는 <b>${RULES[v][0]}</b> 울려야 합니다. 지금은 네 경우 가운데 ${good()}가지가 규칙과 같습니다.`); });
    k.row();
    ['비 가중치', '바람 가중치'].forEach((t, i) => k.range(t, -3, 3, 1, w[i], (v) => { w[i] = v; k.redraw(); tell(); }, num));
    k.range('문턱', -3, 6, 1, limit, (v) => { limit = v; k.redraw(); tell(); }, num);
    k.peek = () => ({ w: [...w], limit, on: [...on], rule, sum: total(on), fire: CASES.map(fire), want: CASES.map(want), good: good(), geo });
    k.start(); tell();
  };

  // 156 단층 퍼셉트론: 틀린 점을 만날 때마다 그 점의 값만큼 선을 옮긴다
  SIM_MAP[156] = function () {
    let pts, w, turn, fixes, last, s, seed = 270;
    const X = (p) => [p.d / 24 - 1, p.v / 30 - 1, 1];            // 거리와 빠르기를 -1에서 1 사이로 맞춘다
    const out = (p, u = w) => { const x = X(p); return u[0] * x[0] + u[1] * x[1] + u[2]; };
    const wrong = (p) => out(p) > 0 !== p.stop, right = () => pts.filter((p) => !wrong(p)).length;
    const reset = () => { w = [0, 0, 0]; turn = 0; fixes = 0; last = null; };
    const fresh = () => { pts = records(30, seed, 0, 2.5); reset(); };
    fresh();
    const step = () => {
      let j = -1;
      for (let i = 0; i < pts.length && j < 0; i++) if (wrong(pts[(turn + i) % pts.length])) j = (turn + i) % pts.length;
      if (j < 0) { last = null; k.redraw(); k.say(`한 바퀴를 돌아도 틀린 점이 없어서 학습이 끝났습니다. 선을 모두 <b>${fixes}번</b> 고쳤습니다. 점을 하나 눌러 종류를 바꾸고 다시 해 보세요.`); return false; }
      const p = pts[j], x = X(p), y = p.stop ? 1 : -1;
      last = { p, w: [...w] }; w = w.map((v, i) => v + y * x[i]); turn = (j + 1) % pts.length; fixes++; k.redraw();
      if (fixes % 100 === 0) { k.say(`${fixes}번을 고쳐도 틀린 점이 또 나옵니다. 선 하나로 나눌 수 없게 섞인 점에서는 끝나지 않습니다.`); return false; }
      k.say(`${p.stop ? '멈춤' : '전진'}인 점을 ${p.stop ? '전진' : '멈춤'}으로 잘못 보았습니다. 이 점을 맞히는 쪽으로 선을 옮겼더니 ${pts.length}개 가운데 <b>${right()}개</b>를 맞힙니다.`);
      return true;
    };
    const k = lab({
      todo: '틀리게 본 점을 하나 찾아 선을 조금 옮깁니다. 틀린 점이 없어질 때까지 되풀이해 보세요.',
      ratio: (W) => (W < 480 ? 0.95 : 0.7),
      size(k) { s = scale(28, 30, k.W - 2, k.H - 38, ...DRIVE); },
      draw(k) {
        const { C } = k, f = (u) => (x, y) => out({ d: s.ix(x), v: s.iy(y) }, u), all = corners(s);
        k.rect(s.L, s.T, s.R - s.L, s.B - s.T, TINT[0]); poly(k, half(all, f(w)), TINT[1]);
        axes(k, s); legend(k);
        const edge = (u, c, t, a) => { const q = half(all, f(u)).filter((p) => Math.abs(f(u)(...p)) < 1e-6 * (1 + Math.abs(u[0]) + Math.abs(u[1]) + Math.abs(u[2]))); if (q.length > 1) k.line(...q[0], ...q[q.length - 1], c, t, a); };
        if (last) edge(last.w, C.ink, 2, { 'stroke-dasharray': '4 7', opacity: 0.6 });
        edge(w, C.ink, 5);
        pts.forEach((p) => sign(k, s.px(p.d), s.py(p.v), p.stop, last && last.p === p));
        if (last) k.dot(s.px(last.p.d), s.py(last.p.v), 18, null, { stroke: C.ink, 'stroke-width': 3 });
      },
      tap(x, y) {
        const d = pts.map((p) => Math.hypot(s.px(p.d) - x, s.py(p.v) - y)), i = d.indexOf(Math.min(...d));
        if (d[i] > 26) return;
        play.halt(); pts[i].stop = !pts[i].stop; last = null; k.redraw();
        k.say(`점 하나를 <b>${pts[i].stop ? '멈춤' : '전진'}</b>으로 바꾸었습니다. 이 선은 이제 ${pts.length}개 가운데 ${right()}개를 맞힙니다. 이어서 고쳐 보세요.`);
      }
    });
    const play = k.play({ step, ms: 420, one: '틀린 점 하나 고치기' });
    k.btn('처음부터', () => { play.halt(); reset(); k.redraw(); k.say('선을 지웠습니다. 가중치가 모두 0이라서 모든 자리를 전진으로 봅니다.'); });
    k.btn('다른 점', () => { play.halt(); seed = newSeed(); fresh(); k.redraw(); k.say('점을 새로 뿌렸습니다.'); });
    k.say('아직 선이 없어서 모든 자리를 전진으로 봅니다. 그래서 빨간 네모를 모두 틀립니다.');
    k.peek = () => ({ w: [...w], fixes, turn, right: right(), busy: play.on, pts: pts.map((p) => ({ ...p, x: s.px(p.d), y: s.py(p.v) })) });
    k.start();
  };

  // 157 XOR 문제: 선 하나로 네 점을 나눠 본다
  SIM_MAP[157] = function () {
    const PTS = [[0, 0], [1, 0], [0, 1], [1, 1]], LO = -0.45, HI = 1.45;
    const JOB = { and: ['둘 다 1', [0, 0, 0, 1]], or: ['하나라도 1', [0, 1, 1, 1]], xor: ['하나만 1', [0, 1, 1, 0]] };
    let job = 'and', lines = [[[0.5, -0.35], [0.5, 1.35]]], held = null, s, ghosts = [];
    const side = ([a, b]) => (x, y) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    // 선의 어느 쪽을 1로 볼지는 가장 많이 맞는 쪽으로 정한다. 선이 둘이면 두 쪽이 겹치는 곳을 쓴다.
    const read = (ls = lines) => {
      const f = ls.map(side), want = JOB[job][1];
      let m = null;
      for (let c = 0; c < 2 ** (f.length + 1); c++) {
        const g = f.map((h, i) => (x, y) => (c >> (i + 1) & 1 ? 1 : -1) * h(x, y)), flip = c & 1;
        if (f.length === 1 && flip) continue;
        const ans = PTS.map((p) => +(g.every((h) => h(...p) > 0)) ^ flip), n = ans.filter((v, i) => v === want[i]).length;
        if (!m || n > m.n) m = { n, ans, g, flip };
      }
      return m;
    };
    const tell = () => {
      const { n } = read();
      if (n === 4) return k.say(lines.length === 1 ? `선 하나로 네 점을 모두 맞혔습니다. ${job === 'and' ? "이번에는 '하나만 1'을 골라 보세요." : '뉴런 하나로 할 수 있는 일입니다.'}` : '선 두 개로 네 점을 <b>모두</b> 맞혔습니다. 뉴런 두 개의 답을 세 번째 뉴런이 모으면 됩니다.');
      k.say(`네 점 가운데 <b>${n}개</b>를 맞혔습니다. ` + (job !== 'xor' ? '선의 양 끝을 끌어 보세요.' : lines.length === 1 ? '선 하나로 네 개를 다 맞힐 수 있는지 더 끌어 보세요.' : '1인 두 점만 두 선 사이에 넣어 보세요.'));
    };
    const k = lab({
      todo: '선의 양 끝을 끌어 1인 점과 0인 점을 나눕니다.', ratio: (W) => (W < 480 ? 1 : 0.72), tall: 0.78,
      size(k) { const a = Math.min(k.H - 34, k.narrow ? k.W - 30 : k.W * 0.68); s = scale(28, 6, 28 + a, 6 + a, [LO, HI], [LO, HI]); },
      draw(k) {
        const { C, W } = k, r = read(), G = (h) => (x, y) => h(s.ix(x), s.iy(y)), want = JOB[job][1];
        k.rect(s.L, s.T, s.R - s.L, s.B - s.T, TINT[r.flip ? 1 : 0]); poly(k, r.g.reduce((p, h) => half(p, G(h)), corners(s)), TINT[r.flip ? 0 : 1]);
        [0, 1].forEach((v) => { k.line(s.px(v), s.T, s.px(v), s.B, C.mid, 1, { 'stroke-dasharray': '2 6' }); k.line(s.L, s.py(v), s.R, s.py(v), C.mid, 1, { 'stroke-dasharray': '2 6' }); k.mark(s.px(v), s.B + 13, v, { size: 14, bold: true }); k.mark(s.L - 12, s.py(v), v, { size: 14, bold: true }); });
        k.rect(s.L, s.T, s.R - s.L, s.B - s.T, 'none', { stroke: C.ink, 'stroke-width': 1.5 });
        k.mark((s.L + s.R) / 2, s.B + 14, '첫째 입력', { size: 14, fill: C.soft }); k.mark(11, (s.T + s.B) / 2, '둘째 입력', { size: 14, fill: C.soft, transform: `rotate(-90 11 ${(s.T + s.B) / 2})` });
        ghosts.forEach(([a, b]) => k.line(s.px(a[0]), s.py(a[1]), s.px(b[0]), s.py(b[1]), C.ink, 1, { opacity: 0.22 }));
        PTS.forEach((p, i) => {
          const x = s.px(p[0]), y = s.py(p[1]), ok = r.ans[i] === want[i];
          k.dot(x, y, 25, want[i] ? C.red : C.blue, { stroke: ok ? C.light : C.ink, 'stroke-width': ok ? 3 : 5 }); k.mark(x, y, want[i], { size: 24, bold: true, fill: C.light });
          if (!ok) k.mark(x, y + 40, '틀림', { size: 15, bold: true, 'paint-order': 'stroke', stroke: C.paper, 'stroke-width': 4 });
        });
        lines.forEach((l) => {
          const [a, b] = l.map((p) => [s.px(p[0]), s.py(p[1])]), t = 900 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1), far = [[a[0] - (b[0] - a[0]) * t, a[1] - (b[1] - a[1]) * t], [b[0] + (b[0] - a[0]) * t, b[1] + (b[1] - a[1]) * t]];
          const cut = (p, q) => { let lo = 0, hi = 1; [[q[0] - p[0], s.L - p[0], s.R - p[0]], [q[1] - p[1], s.T - p[1], s.B - p[1]]].forEach(([d, m, n]) => { if (Math.abs(d) < 1e-9) return; const u = m / d, v = n / d; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)); }); return [p[0] + (q[0] - p[0]) * lo, p[1] + (q[1] - p[1]) * lo, p[0] + (q[0] - p[0]) * hi, p[1] + (q[1] - p[1]) * hi]; };
          k.line(...cut(...far), C.ink, 4);
          [a, b].forEach((p) => k.dot(...p, 14, C.ink, { stroke: C.light, 'stroke-width': 3 }));
        });
        if (k.narrow) return;
        // 네 경우의 답
        const x0 = s.R + 22, cw = (W - x0) / 4, rh = Math.min(50, (s.B - s.T) / 6);
        ['첫째', '둘째', '정답', '선'].forEach((t, j) => k.mark(x0 + (j + 0.5) * cw, s.T + 14, t, { size: 14, bold: true }));
        k.line(x0, s.T + 28, W, s.T + 28, C.ink, 2);
        PTS.forEach((p, i) => {
          const y = s.T + 30 + i * rh, ok = r.ans[i] === want[i];
          if (!ok) k.rect(x0, y + 2, W - x0, rh - 4, TINT[1]);
          [p[0], p[1], want[i], r.ans[i]].forEach((v, j) => k.mark(x0 + (j + 0.5) * cw, y + rh / 2, v, { size: 20, bold: j > 1, fill: j < 2 ? C.ink : v ? C.red : C.blue }));
          k.line(x0, y + rh, W, y + rh, C.line, 1);
        });
        k.text(x0, s.T + 58 + 4 * rh, `맞힌 점 ${r.n}개`, { size: 19, bold: true });
      },
      down(x, y) {
        const ends = lines.flatMap((l, i) => l.map((p, j) => [Math.hypot(s.px(p[0]) - x, s.py(p[1]) - y), i, j])).sort((a, b) => a[0] - b[0]);
        held = ends[0][0] < 44 ? ends[0].slice(1) : null; ghosts = []; return !!held;
      },
      move(x, y) {
        if (!held) return;
        const [i, j] = held, p = [clamp(s.ix(x), LO + 0.08, HI - 0.08), clamp(s.iy(y), LO + 0.08, HI - 0.08)], o = lines[i][1 - j];
        if (Math.hypot(p[0] - o[0], p[1] - o[1]) < 0.25) return;
        lines[i][j] = p; k.redraw(); tell();
      }
    });
    k.pick('1로 볼 때', Object.entries(JOB).map(([v, t]) => [v, t[0]]), job, (v) => { job = v; ghosts = []; k.redraw(); tell(); });
    k.row();
    const more = k.btn('선 하나 더', () => { ghosts = []; if (lines.length === 1) lines.push([[0.9, 1.3], [1.3, 0.9]]); else lines.pop(); more.textContent = lines.length === 1 ? '선 하나 더' : '선 하나 빼기'; k.redraw(); tell(); });
    k.btn('선 만 개 그어 보기', () => {
      const r = rng(newSeed()), n = [0, 0, 0, 0, 0], at = () => [LO + r() * (HI - LO), LO + r() * (HI - LO)];
      ghosts = [];
      for (let i = 0; i < 10000; i++) { const l = [at(), at()]; n[read([l]).n]++; if (i < 70) ghosts.push(l); }
      k.redraw(); k.peek.tries = n;
      k.say(`아무 선이나 만 개를 하나씩 그어 보았습니다. 네 점을 다 맞힌 선은 <b>${n[4].toLocaleString('ko-KR')}개</b>이고, 세 점을 맞힌 선은 ${n[3].toLocaleString('ko-KR')}개입니다.`);
    }, true);
    k.peek = () => { const r = read(); return { job, lines, n: r.n, ans: r.ans, tries: k.peek.tries, s: [s.L, s.T, s.R, s.B], LO, HI }; };
    k.start(); tell();
  };

  // 161 확률적 경사하강법: 자료를 다 보고 한 걸음 가는 공과 몇 개만 보고 한 걸음 가는 공
  SIM_MAP[161] = function () {
    const n = CARS.length, mx = mean(CARS.map((p) => p[0])), sx = Math.sqrt(mean(CARS.map((p) => (p[0] - mx) ** 2))), D = CARS.map(([v, d]) => [(v - mx) / sx, d]);
    const BEST = [mean(D.map((p) => p[1])), mean(D.map((p) => p[0] * p[1]))];
    const loss = ([a, b]) => mean(D.map(([z, d]) => (d - a - b * z) ** 2)), least = loss(BEST), TOP = 1200;
    const walk = ([a, b], rows) => { const e = rows.map(([z, d]) => [d - a - b * z, z]); return [a + rate * 2 * mean(e.map((q) => q[0])), b + rate * 2 * mean(e.map((q) => q[0] * q[1]))]; };
    let rate = 0.05, few = 1, from = [29, -13], all, one, seen, bag, m, g;
    const reset = () => { all = [[...from]]; one = [[...from]]; seen = 0; bag = []; };
    reset();
    const tip = (a) => a[a.length - 1];
    const step = () => {                                          // 자료 10개를 볼 때마다 그림을 한 번 고친다
      for (let i = 0; i < 10; i += few) {
        if (bag.length < few) bag = simTool.shuffle(D.map((_, j) => j), Math.random);
        one.push(walk(tip(one), bag.splice(0, few).map((j) => D[j]))); seen += few;
      }
      if (seen % n === 0) all.push(walk(tip(all), D));
      k.redraw();
      k.say(`자료를 <b>${seen}번</b> 보는 동안 빨간 공은 ${all.length - 1}걸음, 파란 공은 ${one.length - 1}걸음을 갔습니다. 오차는 빨강 ${loss(tip(all)).toFixed(0)}, 파랑 ${loss(tip(one)).toFixed(0)}이고 가장 낮은 곳이 ${least.toFixed(0)}입니다.`);
      return seen < TOP;
    };
    const k = lab({
      todo: `빨간 공은 자료 ${n}개를 다 보고 한 걸음, 파란 공은 몇 개만 보고 한 걸음 갑니다. 그림을 누르면 거기서 다시 출발합니다.`,
      ratio: (W) => (W < 480 ? 1.15 : 0.68), tall: 0.78, keepCanvas: true,
      size(k) {
        const { W, H, ctx } = k, N = k.narrow, w = N ? W : Math.round(W * 0.56), h = N ? Math.round(H * 0.6) : H - 24, R = N ? 22 : 24, u = h / (R * 2);
        m = { w, h, x: (q) => w * 0.58 + (q[1] - BEST[1]) * u, y: (q) => h * 0.56 - (q[0] - BEST[0]) * u, at: (x, y) => [BEST[0] + (h * 0.56 - y) / u, BEST[1] + (x - w * 0.58) / u] };
        g = N ? scale(28, h + 32, W - 2, H - 38, [0, 46, 10, '빠르기 (km/h)'], [-5, 40, 10, '거리 (m)']) : scale(w + 46, 30, W - 2, H - 38, [0, 46, 10, '자동차의 빠르기 (km/h)'], [-5, 40, 10, '']);
        ctx.clearRect(0, 0, W, H);
        for (let i = 14; i >= 0; i--) { ctx.beginPath(); ctx.fillStyle = i === 14 ? '#b39a66' : `rgb(${246 - i * 4.6},${237 - i * 5.8},${208 - i * 7.6})`; if (i === 14) ctx.rect(0, 0, w, h); else { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip(); ctx.beginPath(); ctx.arc(m.x(BEST), m.y(BEST), (i + 1) * 2.6 * u, 0, 7); } ctx.fill(); if (i !== 14) { ctx.strokeStyle = 'rgba(90,79,53,.35)'; ctx.stroke(); ctx.restore(); } }
      },
      draw(k) {
        const { C, W, H } = k, clip = (q) => [clamp(m.x(q), 0, m.w), clamp(m.y(q), 0, m.h)], way = (a) => 'M' + a.map((q) => clip(q).map((v) => v.toFixed(1)).join(',')).join('L');
        k.rect(0, 0, m.w, m.h, 'none', { stroke: C.ink, 'stroke-width': 1.5 });
        const [bx, by] = clip(BEST);
        k.line(bx - 8, by, bx + 8, by, C.ink, 2); k.line(bx, by - 8, bx, by + 8, C.ink, 2); k.text(bx + 11, by - 7, '가장 낮은 곳', { size: 14 });
        k.path(way(one), C.blue, 2); k.path(way(all), C.red, 3);
        all.forEach((q) => k.dot(...clip(q), 4, C.red));
        k.dot(...clip(tip(all)), 17, C.red, { stroke: C.light, 'stroke-width': 3 }); k.dot(...clip(tip(one)), 9, C.blue, { stroke: C.light, 'stroke-width': 3 });
        k.text(8, 20, '↑ 높은 선', { size: 14 }); k.text(m.w - 8, m.h - 10, '가파른 선 →', { size: 14, end: true });
        // 공 자리가 뜻하는 선
        axes(k, g); if (!k.narrow) k.text(g.L - 20, 18, '멈출 때까지 간 거리 (m)', { size: 14, fill: C.soft });
        CARS.forEach((p) => k.dot(g.px(p[0]), g.py(p[1]), 3.5, C.ink));
        [[all, C.red, 5], [one, C.blue, 3]].forEach(([a, c, t]) => {
          const q = tip(a), f = (v) => q[0] + q[1] * (v - mx) / sx, p = half(corners(g), (x, y) => g.iy(y) - f(g.ix(x))).filter(([x, y]) => Math.abs(g.iy(y) - f(g.ix(x))) < 1e-6);
          if (p.length > 1) k.line(...p[0], ...p[p.length - 1], c, t);
        });
      },
      tap(x, y) { if (x > m.w || y > m.h) return; play.halt(); from = m.at(x, y); reset(); k.redraw(); play.start(); }
    });
    k.pick('파란 공이 볼 자료의 수', [[1, '1개씩'], [5, '5개씩'], [10, '10개씩']], few, (v) => { few = v; play.halt(); reset(); k.redraw(); play.start(); });
    k.pick('걸음 크기', [[0.01, '작은 걸음'], [0.05, '보통'], [0.3, '큰 걸음']], rate, (v) => { rate = v; play.halt(); reset(); k.redraw(); play.start(); });
    k.row();
    const play = k.play({ step, ms: 90, one: '', auto: '출발' });
    k.btn('처음 자리로', () => { play.halt(); reset(); k.redraw(); k.say('두 공을 같은 자리에 놓았습니다. 공의 자리 하나가 선 하나를 뜻합니다.'); });
    k.say('색이 밝을수록 오차가 작은 자리입니다. 출발을 누르면 두 공이 낮은 곳을 찾아갑니다.');
    k.peek = () => ({ all: all.map((q) => [...q]), one: one.map((q) => [...q]), seen, rate, few, least, BEST, loss: [loss(tip(all)), loss(tip(one))], D, busy: play.on, map: [m.w, m.h], at: [m.x(tip(all)), m.y(tip(all))] });
    k.start();
  };

  // 166 합성곱: 3칸씩 필터를 밀며 곱해 더한다
  SIM_MAP[166] = function () {
    const N = 10, M = N - 2;
    const PICS = ['.......... .########. .########. ......##.. ......##.. .....##... .....##... ....##.... ....##.... ..........', '.......... .########. .########. .##....##. .##....##. .##....##. .##....##. .########. .########. ..........', '....##.... ....##.... ...####... ...####... ..##..##.. ..##..##.. .########. .########. ##......## ##......##'].map((t) => t.replace(/ /g, '').split('').map((c) => +(c === '#')));
    const KIND = { v: [[-1, 0, 1, -1, 0, 1, -1, 0, 1], '왼쪽이 비고 오른쪽이 칠해진 곳에서 커집니다.'], h: [[-1, -1, -1, 0, 0, 0, 1, 1, 1], '위가 비고 아래가 칠해진 곳에서 커집니다.'], e: [[-1, -1, -1, -1, 8, -1, -1, -1, -1], '둘레와 다른 칸에서 커지고, 고르게 칠한 안쪽은 0이 됩니다.'], s: [[1, 1, 1, 1, 1, 1, 1, 1, 1], '둘레 아홉 칸에 칠한 칸이 많을수록 커져서 그림이 번져 보입니다.'] };
    let pic = [...PICS[0]], no = 0, kind = 'v', f = [...KIND.v[0]], sel = [3, 5], upto = M * M, pen = null, geo;
    const num = (v) => String(v).replace('-', '−');
    const patch = ([y, x]) => f.map((_, i) => pic[(y + Math.floor(i / 3)) * N + x + i % 3]), val = (p) => sum(patch(p).map((v, i) => v * f[i]));
    const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
    const tell = () => k.say(`사진의 아홉 칸에 필터의 수를 하나씩 곱해 더하면 <b>${num(val(sel))}</b>입니다. ` + (kind ? KIND[kind][1] : '필터의 수를 눌러 바꾸면 찾는 모양이 달라집니다.'));
    const k = lab({
      todo: '왼쪽 사진에 그림을 그려 봅니다. 오른쪽 칸을 누르면 그 값이 어떻게 나왔는지 아래에 나옵니다.',
      ratio: (W) => (W < 480 ? 1.04 : 0.72), tall: 0.8,
      draw(k) {
        const { C, W, H, narrow } = k, c = Math.floor(narrow ? Math.min((W - 14) / (N + M), (H - 154) / N) : Math.min((H - 26) / N, W * 0.515 / N));
        const bx = narrow ? 0 : c * N + 20, q = narrow ? 32 : Math.floor(Math.min(40, (W - bx - 84) / 6)), by = H - q * 3 - 3;
        const e = narrow ? c : Math.floor(Math.min((W - bx) / M, (by - 54) / M)), rx = narrow ? W - M * e : bx, ry = narrow ? 24 + c : 24, fx = bx + q * 3 + 24;
        geo = { c, e, rx, ry, q, by, fx };
        k.text(0, 15, '사진', { size: 15, bold: true }); k.text(rx, ry - 9, '결과', { size: 15, bold: true });
        pic.forEach((v, i) => k.rect(i % N * c, 24 + Math.floor(i / N) * c, c, c, v ? C.ink : C.light, { stroke: C.line }));
        const top = Math.max(1, ...f.map(Math.abs), ...Array.from({ length: M * M }, (_, i) => Math.abs(val([Math.floor(i / M), i % M]))));
        for (let i = 0; i < M * M; i++) {
          const y = Math.floor(i / M), x = i % M, v = val([y, x]), t = Math.abs(v) / top, show = i < upto;
          k.rect(rx + x * e, ry + y * e, e, e, show && v ? mix(C.light, v > 0 ? C.red : C.blue, 0.15 + t * 0.5) : C.light, { stroke: C.line });
          if (show && v) k.mark(rx + (x + 0.5) * e, ry + (y + 0.5) * e, num(v), { size: 13, fill: C.hole });
        }
        const [sy, x] = sel, p = patch(sel);
        k.rect(x * c, 24 + sy * c, c * 3, c * 3, 'none', { stroke: C.gold, 'stroke-width': 5 }); k.rect(rx + x * e, ry + sy * e, e, e, 'none', { stroke: C.gold, 'stroke-width': 4 });
        // 곱해서 더하기
        const grid = (x0, a, on) => a.forEach((v, i) => { const X = x0 + i % 3 * q, Y = by + Math.floor(i / 3) * q; k.rect(X, Y, q, q, on(v)[0], { stroke: C.soft }); k.mark(X + q / 2, Y + q / 2, num(v), { size: 16, bold: true, fill: on(v)[1] }); });
        k.rect(bx, by, q * 3, q * 3, 'none', { stroke: C.gold, 'stroke-width': 6 });
        grid(bx, p, (v) => (v ? [C.ink, C.light] : [C.light, C.ink])); grid(fx, f, (v) => (v > 0 ? [C.red, C.light] : v < 0 ? [C.blue, C.light] : [C.light, C.ink]));
        k.mark(fx - 12, by + q * 1.5, '×', { size: 24, bold: true }); k.text(fx, by - 8, '필터', { size: 15, bold: true }); k.text(bx, by - 8, '고른 자리', { size: 15, bold: true });
        k.mark(fx + q * 3 + 13, by + q * 1.5, '=', { size: 24, bold: true });
        k.text(fx + q * 3 + 26, by + q * 1.5 + 12, num(val(sel)), { size: 34, bold: true, fill: val(sel) < 0 ? C.blue : val(sel) ? C.red : C.ink });
      },
      down(x, y) {
        const { c, rx, ry, q, by, fx } = geo;
        play.halt(); upto = M * M;
        if (y > by - 4 && x > fx - 20) { const i = Math.floor((y - by) / q) * 3 + Math.floor((x - fx) / q); if (x >= fx && x < fx + q * 3 && y >= by && i < 9) { f[i] = f[i] >= 1 ? -1 : f[i] + 1; kind = null; pick.set(null); k.redraw(); tell(); } return false; }
        pen = x < N * c + 4 ? { on: null } : x >= rx - 6 && y >= ry - 6 ? 'look' : null;
        if (!pen) return false;
        this.move(x, y);
      },
      move(x, y) {
        const { c, e, rx, ry } = geo;
        if (pen === 'look') { sel = [clamp(Math.floor((y - ry) / e), 0, M - 1), clamp(Math.floor((x - rx) / e), 0, M - 1)]; k.redraw(); return tell(); }
        if (!pen) return;
        const gx = Math.floor(x / c), gy = Math.floor((y - 24) / c);
        if (gx < 0 || gx >= N || gy < 0 || gy >= N) { pen.last = null; return; }
        if (pen.on === null) pen.on = 1 - pic[gy * N + gx];
        const a = pen.last || [gx, gy], t = Math.max(Math.abs(gx - a[0]), Math.abs(gy - a[1]), 1);
        for (let i = 0; i <= t; i++) pic[Math.round(a[1] + (gy - a[1]) * i / t) * N + Math.round(a[0] + (gx - a[0]) * i / t)] = pen.on;
        pen.last = [gx, gy]; sel = [clamp(gy - 1, 0, M - 1), clamp(gx - 1, 0, M - 1)]; k.redraw(); tell();
      },
      up() { pen = null; }
    });
    const pick = k.pick('필터', [['v', '세로 경계'], ['h', '가로 경계'], ['e', '테두리'], ['s', '번지기']], kind, (v) => { kind = v; f = [...KIND[v][0]]; k.redraw(); tell(); });
    k.row();
    const play = k.play({ ms: 70, one: '', auto: '필터 밀기', step() { if (upto >= M * M) upto = 0; sel = [Math.floor(upto / M), upto % M]; upto++; k.redraw(); tell(); return upto < M * M; } });
    k.btn('다른 그림', () => { play.halt(); upto = M * M; no = (no + 1) % PICS.length; pic = [...PICS[no]]; k.redraw(); tell(); });
    k.btn('지우기', () => { play.halt(); upto = M * M; pic.fill(0); k.redraw(); k.say('사진을 비웠습니다. 손가락으로 그려 보세요.'); });
    k.peek = () => ({ pic: [...pic], f: [...f], sel: [...sel], val: val(sel), out: Array.from({ length: M * M }, (_, i) => val([Math.floor(i / M), i % M])), upto, busy: play.on, geo });
    k.start(); tell();
  };
})();
