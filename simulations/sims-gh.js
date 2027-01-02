// G 제어·로봇, H 고전 AI·탐색·계획
(function () {
  const { rng, gauss, josa, clamp } = simTool, strong = (w, p) => simTool.strong(w, p);
  const newSeed = () => Math.floor(Math.random() * 1e9);

  // 103 PID: 중력을 받는 드론을 목표 높이에 띄운다
  SIM_MAP[103] = function () {
    const G = 9.8, MAX = 26, TOP = 10, SPAN = 12;          // 중력, 가장 센 추력, 높이 10m, 그래프 12초
    let P = 4, I = 0, D = 2, goal = 6, y = 0, v = 0, sum = 0, last, wind = 0, time = 0, trail = [], geo, mood = '';
    const step = (dt) => {
      const e = goal - y;
      const u0 = P * e + I * sum + D * (last == null ? 0 : (e - last) / dt), u = clamp(u0, 0, MAX);
      if (u === u0 || (u0 > MAX) !== (e > 0)) sum += e * dt;   // 추력이 꽉 찼을 때는 오차를 더 쌓지 않는다
      last = e;
      v += (u - G - 0.4 * v + wind) * dt; y += v * dt;
      if (y < 0) { y = 0; v = 0; }
      if (y > TOP) { y = TOP; v = 0; }
      time += dt;
      return u;
    };
    const near = () => trail.filter((t) => t[0] > time - 2.5).map((t) => t[1]);
    const judge = () => {
      const a = near();
      if (a.length < 60) return '';
      const lo = Math.min(...a), hi = Math.max(...a), m = (lo + hi) / 2, off = goal - m;
      if (hi - lo > 0.5) return v > 0.25 || v < -0.25 ? 'swing' : '';
      if (Math.abs(off) < 0.12 && hi - lo < 0.15) return 'ok';
      if (hi - lo < 0.12 && off > 0.12) return I ? 'slow' : 'low';
      return '';
    };
    const TALK = {
      ok: () => `목표 높이 ${goal.toFixed(1)}m에 맞춰 떠 있습니다. 바람을 불어 보세요.`,
      low: () => `목표보다 <b>${(goal - y).toFixed(1)}m 아래</b>에서 멈췄습니다. 중력을 이길 만큼의 오차가 있어야 P가 힘을 냅니다. I를 올려 보세요.`,
      slow: () => `쌓인 오차가 힘을 조금씩 더해 천천히 올라가고 있습니다. 지금 ${y.toFixed(1)}m입니다.`,
      swing: () => '목표를 지나쳤다가 되돌아오며 출렁입니다. D를 올리면 빨리 가라앉습니다.'
    };
    const note = (t) => { mood = ''; hush = 1.6; k.say(t); };
    let hush = 1;
    const k = lab({
      todo: '목표 높이를 위아래로 끌고, P·I·D를 바꾸어 드론을 그 높이에 띄웁니다.',
      ratio: (W) => (W < 480 ? 0.84 : 0.52),
      draw(k) {
        const { C, W, H, ctx } = k, gx = k.narrow ? 92 : 150, py = (h) => H - 24 - h / TOP * (H - 44), px = (t) => W - 6 - (time - t) / SPAN * (W - gx - 6);
        geo = { py, H };
        for (let h = 0; h <= TOP; h += 2) { k.line(gx, py(h), W, py(h), C.line, 1); k.text(gx - 6, py(h) + 5, h + 'm', { size: 13, end: true, fill: C.soft }); }
        k.line(gx, py(0), W, py(0), C.ink, 2); k.line(0, py(0), gx - 44, py(0), C.ink, 2);
        k.line(gx, py(goal), W, py(goal), C.red, 3, { 'stroke-dasharray': '8 6' });
        k.rect(W - 78, py(goal) - 13, 78, 26, C.red); k.mark(W - 39, py(goal), `목표 ${goal.toFixed(1)}`, { size: 14, bold: true, fill: C.light });
        // 지나온 높이
        ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round'; ctx.beginPath();
        trail.forEach((t, i) => { const x = px(t[0]); if (x < gx) return; if (i && px(trail[i - 1][0]) >= gx) ctx.lineTo(x, py(t[1])); else ctx.moveTo(x, py(t[1])); });
        ctx.stroke();
        // 드론
        const dx = k.narrow ? 30 : 56, dy = py(y) - 12, s = k.narrow ? 0.72 : 1, pow = trail.length ? trail[trail.length - 1][2] / MAX : 0;
        k.path(`M${dx - 7 * s},${dy + 8}L${dx},${dy + 10 + 34 * pow * s}L${dx + 7 * s},${dy + 8}Z`, null, 0, { fill: C.gold });
        k.rect(dx - 15 * s, dy - 4, 30 * s, 14, C.ink);
        [-1, 1].forEach((m) => { k.line(dx, dy, dx + m * 30 * s, dy - 7, C.ink, 4); k.line(dx + m * 30 * s - 14 * s, dy - 12, dx + m * 30 * s + 14 * s, dy - 12, C.ink, 3); });
        if (wind) for (let i = -1; i < 2; i++) k.arrow(dx + i * 16, dy - 62, dx + i * 16, dy - 26, C.blue, 3, 10);
      },
      down(x, y) { this.move(x, y); },
      move(x, yy) { const g = clamp(Math.round((geo.H - 24 - yy) / (geo.H - 44) * TOP * 10) / 10, 1, 9.5); if (g === goal) return; goal = g; last = null; note(`목표 높이는 ${goal.toFixed(1)}m입니다.`); }
    });
    const rP = k.range('P 지금 오차', 0, 12, 0.5, P, (x) => { P = x; note('P는 목표와 지금 높이의 차이에 곱하는 값입니다. 클수록 세게 끌어당깁니다.'); });
    const rI = k.range('I 쌓인 오차', 0, 5, 0.25, I, (x) => { I = x; if (!x) sum = 0; note('I는 지금까지 쌓인 오차에 곱하는 값입니다. 조금 모자란 높이를 마저 채웁니다.'); });
    const rD = k.range('D 오차의 빠르기', 0, 6, 0.25, D, (x) => { D = x; note('D는 오차가 줄어드는 빠르기에 곱하는 값입니다. 목표에 가까워지면 미리 힘을 뺍니다.'); });
    k.row();
    const set = (p, i, d, t) => k.btn(t, () => { P = p; I = i; D = d; rP.set(p); rI.set(i); rD.set(d); sum = 0; y = v = 0; last = null; trail = []; note(`${josa(t, '으로/로')} 땅에서 다시 띄웁니다.`); });
    set(4, 0, 0, 'P만'); set(4, 0, 3, 'P와 D'); set(5, 2, 3.5, '셋 다');
    k.btn('바람 불기', () => { wind = -14; k.after(700, () => { wind = 0; }); note('위에서 아래로 바람이 붑니다.'); }, true);
    k.frames((dt) => {
      let u = 0;
      for (let i = 0; i < 4; i++) u = step(dt / 4);
      trail.push([time, y, u]);
      while (trail.length && trail[0][0] < time - SPAN) trail.shift();
      hush -= dt;
      if (hush < 0) { const m = judge(); if (m && m !== mood) { mood = m; k.say(TALK[m]()); hush = 1.2; } }
      k.redraw();
    });
    k.say('지금은 P와 D만 씁니다. 드론이 목표에 가서 멈추는지 보세요.');
    k.peek = () => ({ P, I, D, goal, y, v, time, mood });
    k.start();
  };

  // 105 칼만 필터: 잡음 섞인 측정과 움직임 예측을 섞어 위치를 어림한다
  SIM_MAP[105] = function () {
    const DT = 1 / 30, Q = 900 * 900;                       // 1초에 30번 측정, 손이 낼 수 있는 가속도의 크기
    let noise = 18, real = [], seen = [], kept = [], fx, fy, gain = 1, finger = null, auto = 0, wait = 0, r;
    const axis = () => ({ x: null, v: 0, p: [1e6, 0, 1e6] });
    // 한 축의 예측과 고치기. p는 [위치 분산, 위치와 빠르기의 공분산, 빠르기 분산]
    const feed = (a, z) => {
      const R = noise * noise || 1e-6;
      if (a.x == null) { a.x = z; a.p = [R, 0, 300 * 300]; return 1; }
      const [p0, p1, p2] = a.p, x = a.x + a.v * DT;
      const q0 = p0 + 2 * DT * p1 + DT * DT * p2 + Q * DT ** 4 / 4, q1 = p1 + DT * p2 + Q * DT ** 3 / 2, q2 = p2 + Q * DT * DT;
      const g = q0 / (q0 + R), h = q1 / (q0 + R), d = z - x;
      a.x = x + g * d; a.v += h * d;
      a.p = [(1 - g) * q0, (1 - g) * q1, q2 - h * q1];
      return g;
    };
    const clear = () => { real = []; seen = []; kept = []; fx = axis(); fy = axis(); r = rng(newSeed()); };
    const sample = (x, y) => {
      const m = [x + gauss(r) * noise, y + gauss(r) * noise];
      real.push([x, y]); seen.push(m);
      gain = feed(fx, m[0]); feed(fy, m[1]);
      kept.push([fx.x, fy.x]);
    };
    const off = (a) => a.reduce((s, p, i) => s + Math.hypot(p[0] - real[i][0], p[1] - real[i][1]), 0) / (a.length || 1);
    const report = () => {
      if (real.length < 20) return k.say('손가락을 떼지 말고 조금 더 길게 그어 보세요.');
      k.say(noise ? `측정점은 진짜 자리에서 평균 <b>${off(seen).toFixed(1)}픽셀</b>, 칼만 필터의 선은 <b>${off(kept).toFixed(1)}픽셀</b> 떨어졌습니다. 새 측정을 ${Math.round(gain * 100)}%만 믿고 나머지는 움직임으로 예측한 자리를 씁니다.` : '센서에 잡음이 없으면 측정한 자리를 그대로 믿으면 됩니다. 길과 측정과 어림한 선이 겹칩니다.');
    };
    const demo = () => { clear(); auto = 0.0001; k.say('진짜 길을 따라가는 동안 센서가 잡음 섞인 점을 찍습니다.'); };
    const path = (t) => [k.W * (0.5 - 0.4 * Math.cos(t * 1.25)), k.H * (0.5 + 0.32 * Math.sin(t * 2.5))];
    const k = lab({
      todo: '그림 위에 손가락으로 길을 천천히 그어 보세요. 센서는 잡음이 섞인 점만 봅니다.',
      ratio: (W) => (W < 480 ? 0.86 : 0.62),
      draw(k) {
        const { C, W, H } = k;
        k.rect(0, 0, W, H, C.light);
        const line = (a, c, w, o) => a.length > 1 && k.path('M' + a.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L'), c, w, o);
        line(real, C.mid, 9);
        seen.forEach(([x, y]) => k.path(`M${x - 4},${y - 4}l8,8m0,-8l-8,8`, C.blue, 2));
        line(kept, C.red, 4);
        if (real.length) { const p = real[real.length - 1], q = kept[kept.length - 1]; k.dot(p[0], p[1], 9, C.ink); k.dot(q[0], q[1], 7, C.red); }
        // 범례
        k.rect(0, H - 28, W, 28, C.paper);
        k.line(6, H - 14, 28, H - 14, C.mid, 9); k.text(36, H - 9, '진짜 길', { size: 14 });
        const a = W * 0.36; k.path(`M${a},${H - 18}l8,8m0,-8l-8,8`, C.blue, 2); k.text(a + 16, H - 9, '센서 측정', { size: 14 });
        const b = W * 0.7; k.line(b, H - 14, b + 22, H - 14, C.red, 4); k.text(b + 30, H - 9, '칼만 필터', { size: 14 });
      },
      down(x, y) { auto = 0; clear(); finger = [x, y]; },
      move(x, y) { finger = [clamp(x, 0, k.W), clamp(y, 0, k.H - 30)]; },
      up() { finger = null; k.redraw(); report(); }
    });
    k.range('센서 잡음', 0, 40, 2, noise, (v) => { noise = v; if (!finger) demo(); });
    k.btn('길 자동으로 긋기', demo, true);
    k.frames((dt) => {
      if (!finger && !auto) return;
      wait += dt;
      if (wait < DT) return;
      wait = Math.min(wait - DT, DT);
      if (finger) { sample(...finger); if (real.length > 300) { real.shift(); seen.shift(); kept.shift(); } }
      else { auto += DT; sample(...path(auto)); if (auto > 5) { auto = 0; report(); } }
      k.redraw();
    });
    k.peek = () => ({ noise, real, seen, kept, gain, busy: !!(finger || auto), a: off(seen), b: off(kept), DT, Q });
    k.start();
    demo();
  };

  // 108 유한상태기계 제어: 거리만 보고 상태를 바꾼다
  SIM_MAP[108] = function () {
    const S = { go: ['주행', 30], slow: ['감속', 10], stop: ['정지', 0] };     // 이름, 1초에 가는 거리
    let st = 'go', d = 95, gap = true, road = 0, held = false, count = 0, geo, jitter = 0, log = [], r = rng(5), wait = 0;
    const T = () => (gap ? { in1: 50, in2: 20, out2: 30, out1: 65 } : { in1: 50, in2: 20, out2: 20, out1: 50 });
    const next = (s, m) => {
      const t = T();
      if (s === 'go' && m < t.in1) return 'slow';
      if (s === 'slow' && m < t.in2) return 'stop';
      if (s === 'slow' && m > t.out1) return 'go';
      if (s === 'stop' && m > t.out2) return 'slow';
      return s;
    };
    const WHY = () => { const t = T(); return { 'go>slow': `거리가 ${t.in1}보다 가까워져 <b>감속</b>으로 바뀌었습니다.`, 'slow>stop': `거리가 ${t.in2}보다 가까워져 <b>정지</b>로 바뀌었습니다. 장애물을 멀리 끌어 보세요.`, 'slow>go': `거리가 ${t.out1}보다 멀어져 <b>주행</b>으로 바뀌었습니다.`, 'stop>slow': `거리가 ${t.out2}보다 멀어져 <b>감속</b>으로 바뀌었습니다.` }; };
    const k = lab({
      todo: '장애물을 좌우로 끌어 거리를 바꾸면서, 로봇의 상태가 언제 바뀌는지 봅니다.',
      ratio: (W) => (W < 480 ? 0.94 : 0.62),
      draw(k) {
        const { C, W, H } = k, top = Math.min(150, H * 0.36), ry = top - 16, x0 = 62, px = (v) => x0 + v / 100 * (W - x0 - 26), t = T();
        geo = { top, x0, w: W - x0 - 26 };
        k.line(0, ry, W, ry, C.ink, 2);
        for (let x = -(road * 3 % 48); x < W; x += 48) k.line(Math.max(0, x), ry + 9, Math.max(0, x + 22), ry + 9, C.mid, 3);
        [[t.in2, '정지'], [t.in1, '감속']].forEach(([v, n]) => { k.line(px(v), ry - 44, px(v), ry, C.mid, 1.5, { 'stroke-dasharray': '4 5' }); k.mark(px(v), ry - 54, `${v}`, { size: 14, fill: C.soft }); });
        k.rect(8, ry - 34, 46, 26, st === 'stop' ? C.red : C.ink); k.dot(19, ry - 6, 7, C.ink, { stroke: C.paper, 'stroke-width': 2 }); k.dot(43, ry - 6, 7, C.ink, { stroke: C.paper, 'stroke-width': 2 });
        k.tri(px(d), ry - 15, 21, C.red);
        k.mark(clamp(px(d), 40, W - 34), 12, `거리 ${Math.round(d)}`, { size: 16, bold: true });
        // 상태 그림
        const cy = top + (H - top) / 2 + 4, R = Math.min(k.narrow ? 38 : 60, (H - top) / 2 - 42), cx = { go: W * 0.15 + 4, slow: W / 2, stop: W * 0.85 - 4 };
        const link = (a, b, s, text, on) => {
          const m = s < 0 ? 1 : -1, x1 = cx[a] + (cx[b] > cx[a] ? 1 : -1) * R * 0.72, x2 = cx[b] - (cx[b] > cx[a] ? 1 : -1) * R * 0.72, y = cy - m * R * 0.72, c = y - m * 34, col = on ? C.red : C.soft;
          k.path(`M${x1},${y}Q${(x1 + x2) / 2},${c} ${x2},${y}`, col, on ? 4 : 2);
          const g = Math.atan2(y - c, x2 - (x1 + x2) / 2);
          k.arrow(x2 - Math.cos(g) * 2, y - Math.sin(g) * 2, x2, y, col, 2, on ? 15 : 12);
          k.mark((x1 + x2) / 2, y - m * 34, text, { size: 14, bold: on, fill: on ? C.red : C.ink });
        };
        const was = log.length ? log[log.length - 1] : '';
        link('go', 'slow', -1, `${t.in1}보다 가까움`, was === 'go>slow'); link('slow', 'stop', -1, `${t.in2}보다 가까움`, was === 'slow>stop');
        link('slow', 'go', 1, `${t.out1}보다 멂`, was === 'slow>go'); link('stop', 'slow', 1, `${t.out2}보다 멂`, was === 'stop>slow');
        Object.keys(S).forEach((s) => {
          const on = s === st;
          k.dot(cx[s], cy, R, on ? C.ink : C.light, { stroke: C.ink, 'stroke-width': 2.5 });
          k.mark(cx[s], cy - 8, S[s][0], { size: 18, bold: true, fill: on ? C.gold : C.ink });
          k.mark(cx[s], cy + 14, `빠르기 ${S[s][1]}`, { size: 13, fill: on ? C.light : C.soft });
        });
      },
      down(x, y) { if (y > geo.top) return false; held = true; this.move(x); },
      move(x) { d = clamp((x - geo.x0) / geo.w * 100, 5, 100); },
      up() { held = false; }
    });
    k.pick('문턱', [[true, '돌아가는 거리를 더 멀게'], [false, '같은 거리로']], gap, (v) => { gap = v; count = 0; k.say(v ? '감속은 50에서 시작하고 주행은 65보다 멀어져야 돌아갑니다. 센서 값이 조금 떨려도 상태가 그대로입니다.' : '들어가는 거리와 돌아가는 거리가 같습니다. 장애물을 50 가까이에 잡고 있어 보세요. 센서가 떨릴 때마다 상태가 바뀝니다.'); });
    k.frames((dt) => {
      road += S[st][1] * dt;
      if (!held) d = Math.max(5, d - S[st][1] * dt * 0.5);
      wait += dt;
      if (wait > 0.1) {
        wait = 0; jitter = gauss(r) * 2;                     // 센서는 거리를 조금 틀리게 잰다
        const n = next(st, d + jitter);
        if (n !== st) {
          const key = `${st}>${n}`;
          st = n; count++; log.push(key); if (log.length > 40) log.shift();
          k.say(WHY()[key] + (count > 8 && !gap ? ` 지금까지 ${count}번 바뀌었습니다.` : ''));
        }
      }
      k.redraw();
    });
    k.say('가만히 두면 로봇이 장애물 쪽으로 갑니다.');
    k.peek = () => ({ st, d, gap, count, log: [...log], held });
    k.start();
  };

  // 125 전방 추론: 아는 사실에 맞는 규칙을 찾아 새 사실을 더한다
  SIM_MAP[125] = function () {
    const FACTS = ['털이 있다', '깃털이 있다', '고기를 먹는다', '발굽이 있다', '줄무늬가 있다', '목이 길다', '날지 못한다', '헤엄친다'];
    const RULES = [[['털이 있다'], '젖먹이동물'], [['깃털이 있다'], '새'], [['젖먹이동물', '고기를 먹는다'], '육식동물'], [['젖먹이동물', '발굽이 있다'], '발굽동물'],
      [['육식동물', '줄무늬가 있다'], '호랑이'], [['발굽동물', '줄무늬가 있다'], '얼룩말'], [['발굽동물', '목이 길다'], '기린'], [['새', '날지 못한다', '헤엄친다'], '펭귄'], [['새', '날지 못한다', '목이 길다'], '타조']];
    const LAST = ['호랑이', '얼룩말', '기린', '펭귄', '타조'];
    let given = new Set(['털이 있다', '줄무늬가 있다']), made = [], hot = -1;
    const known = (f) => given.has(f) || made.includes(f);
    const ready = () => RULES.findIndex(([a, c]) => !known(c) && a.every(known));
    const step = () => {
      const i = ready();
      if (i < 0) {
        hot = -1; k.redraw();
        const got = made.filter((m) => LAST.includes(m));
        k.say(got.length > 1 ? `<b>${josa(got.join(', '), '이/가')}</b> 모두 답으로 나왔습니다. 사실을 하나 빼 보세요.` : got.length ? `더 쓸 규칙이 없습니다. 이 동물은 <b>${got[0]}</b>입니다.` : made.length ? `더 쓸 규칙이 없습니다. ${josa(made[made.length - 1], '이라는/라는')} 것까지 알아냈습니다. 사실을 하나 더 골라 보세요.` : '쓸 수 있는 규칙이 없습니다. 사실을 더 골라 보세요.');
        return false;
      }
      hot = i; made.push(RULES[i][1]); k.redraw();
      k.say(`${i + 1}번 규칙의 조건이 모두 맞아서 <b>${RULES[i][1]}</b>${josa(RULES[i][1], '을/를').slice(RULES[i][1].length)} 새로 알았습니다.`);
      return ready() >= 0 || (k.after(play.on ? 900 : 1500, () => { if (ready() < 0 && hot === i) step(); }), false);
    };
    const k = lab({
      html: true,
      todo: '동물에 대해 아는 사실을 고르고, 맞는 규칙을 하나씩 씁니다.',
      draw(k) {
        const keep = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.f;
        const word = (f) => `<span class="${known(f) ? 'yes' : ''}">${f}</span>`;
        k.board.innerHTML = `<div class="facts2">${FACTS.map((f) => `<button type="button" class="sim-btn" data-f="${f}" aria-pressed="${given.has(f)}">${f}</button>`).join('')}</div>
          <ol class="rules">${RULES.map(([a, c], i) => `<li class="${i === hot ? 'hot' : ''}"><i>${i + 1}</i><p>${a.map(word).join(' + ')} → ${word(c)}</p></li>`).join('')}</ol>`;
        if (keep) { const b = k.board.querySelector(`[data-f="${keep}"]`); if (b) b.focus({ preventScroll: true }); }
      }
    });
    k.board.addEventListener('click', (e) => {
      const b = e.target.closest('[data-f]');
      if (!b) return;
      const f = b.dataset.f;
      if (given.has(f)) given.delete(f); else given.add(f);
      play.halt(); made = []; hot = -1; k.redraw();
      const n = RULES.filter(([a, c]) => !known(c) && a.every(known)).length;
      k.say(n ? `아는 사실이 ${given.size}개입니다. 지금 쓸 수 있는 규칙은 <b>${n}개</b>입니다.` : `아는 사실이 ${given.size}개입니다. 아직 조건이 다 맞는 규칙이 없습니다.`);
    });
    const play = k.play({ step, ms: 1100, one: '규칙 하나 쓰기', auto: '끝까지' });
    k.btn('처음부터', () => { play.halt(); given = new Set(); made = []; hot = -1; k.redraw(); k.say('사실을 골라 보세요. 깃털이 있다, 날지 못한다, 헤엄친다를 고르면 무엇일까요?'); });
    k.say('굵은 글씨는 지금 아는 사실입니다. 조건이 모두 굵은 규칙부터 씁니다.');
    k.peek = () => ({ given: [...given], made: [...made], hot, rules: RULES });
    k.start();
  };

  // 131 제약충족문제: 맞닿은 나라끼리 색이 다르게 칠하기
  SIM_MAP[131] = function () {
    const MAP = ['11233344', '11223344', '51166344', '51667777', '58667797', '88aaa999'];
    const Y = MAP.length, X = MAP[0].length, at = (x, y) => (x < 0 || y < 0 || x >= X || y >= Y ? null : parseInt(MAP[y][x], 16) - 1), N = 10;
    const nb = Array.from({ length: N }, () => new Set());
    for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) [[1, 0], [0, 1]].forEach(([a, b]) => { const p = at(x, y), q = at(x + a, y + b); if (q != null && q !== p) { nb[p].add(q); nb[q].add(p); } });
    let K = 3, col = Array(N).fill(0), geo, run = null, here = -1, tries = 0, backs = 0;
    const clash = (i) => col[i] && [...nb[i]].some((j) => col[j] === col[i]);
    const pairs = () => { let n = 0; for (let i = 0; i < N; i++) nb[i].forEach((j) => { if (j > i && col[i] && col[i] === col[j]) n++; }); return n; };
    // 번호 차례로 칠하다가 쓸 색이 없으면 앞 칸으로 되돌아간다.
    const hunt = function* (i) {
      if (i === N) return true;
      for (let c = 1; c <= K; c++) {
        col[i] = c; here = i; tries++;
        const bad = clash(i);
        yield [i, bad ? 'bad' : 'ok'];
        if (!bad && (yield* hunt(i + 1))) return true;
      }
      col[i] = 0; backs++; here = i;
      yield [i, 'back'];
      return false;
    };
    const fresh = () => { col.fill(0); run = null; here = -1; tries = backs = 0; };
    const step = () => {
      if (!run) { fresh(); run = hunt(0); }
      const v = run.next();
      k.redraw();
      if (v.done) {
        here = -1; run = null; k.redraw();
        k.say(v.value ? `색을 <b>${tries}번</b> 칠해 보고 ${backs}번 되돌아가서 답을 찾았습니다.` : `색을 ${tries}번 칠해 보았지만 ${K}가지 색으로는 칠할 수 없습니다. 모든 경우를 해 보고 내린 답입니다.`);
        return false;
      }
      const [i, t] = v.value;
      k.say(t === 'back' ? `${i + 1}번 땅에 쓸 수 있는 색이 없어서 앞 땅으로 되돌아갑니다.` : t === 'bad' ? `${i + 1}번 땅이 이웃과 같은 색이 되어 다른 색을 써 봅니다.` : `${i + 1}번 땅을 칠했습니다. 이웃과 색이 다릅니다.`);
      return true;
    };
    const k = lab({
      todo: '땅을 눌러 색을 칠합니다. 맞닿은 땅끼리는 색이 달라야 합니다.',
      ratio: () => 0.76, tall: 0.76,
      draw(k) {
        const { C, W, H } = k, s = Math.floor(Math.min(W / X, H / Y)), x0 = (W - s * X) / 2, y0 = (H - s * Y) / 2, INK = ['none', C.red, C.gold, C.blue, C.green];
        geo = { s, x0, y0 };
        for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) k.rect(x0 + x * s, y0 + y * s, s + 0.5, s + 0.5, col[at(x, y)] ? INK[col[at(x, y)]] : C.light);
        for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
          const p = at(x, y), a = x0 + x * s, b = y0 + y * s, edge = (q, x1, y1, x2, y2) => { if (q === p) return; const bad = q != null && col[p] && col[p] === col[q]; k.line(x1, y1, x2, y2, C.ink, bad ? 8 : 3); if (bad) k.line(x1, y1, x2, y2, C.light, 3, { 'stroke-dasharray': '5 7' }); };
          if (!y) k.line(a, b, a + s, b, C.ink, 3);
          if (!x) k.line(a, b, a, b + s, C.ink, 3);
          edge(at(x + 1, y), a + s, b, a + s, b + s); edge(at(x, y + 1), a, b + s, a + s, b + s);
        }
        for (let i = 0; i < N; i++) {
          let n = 0, sx = 0, sy = 0;
          const cells = [];
          for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) if (at(x, y) === i) { n++; sx += x; sy += y; cells.push([x, y]); }
          cells.sort((a, b) => Math.hypot(a[0] - sx / n, a[1] - sy / n) - Math.hypot(b[0] - sx / n, b[1] - sy / n));
          const [x, y] = [x0 + (cells[0][0] + 0.5) * s, y0 + (cells[0][1] + 0.5) * s];
          if (i === here) k.dot(x, y, 19, C.ink);
          k.mark(x, y, i + 1, { size: 19, bold: true, fill: i === here ? C.light : col[i] === 1 || col[i] > 2 ? C.light : C.ink });
        }
      },
      tap(x, y) {
        const i = at(Math.floor((x - geo.x0) / geo.s), Math.floor((y - geo.y0) / geo.s));
        if (i == null) return;
        play.halt(); if (run) { run = null; here = -1; }
        col[i] = (col[i] + 1) % (K + 1); k.redraw();
        const n = pairs(), left = col.filter((c) => !c).length;
        k.say(n ? `맞닿은 땅 <b>${n}쌍</b>의 색이 같습니다. 흰 점선이 그 자리입니다.` : left ? `아직 색이 겹치는 곳이 없습니다. ${left}곳이 비어 있습니다.` : `<b>${K}가지 색</b>으로 모두 칠했습니다. 맞닿은 땅끼리 색이 모두 다릅니다.`);
      }
    });
    k.pick('색의 수', [[2, '2색'], [3, '3색'], [4, '4색']], K, (v) => { K = v; play.halt(); fresh(); k.redraw(); k.say(`${K}가지 색으로 칠해 봅니다.`); });
    const play = k.play({ step, ms: 260, one: '', auto: '컴퓨터가 풀기' });
    k.btn('지우기', () => { play.halt(); fresh(); k.redraw(); k.say('색을 모두 지웠습니다.'); });
    k.say('같은 땅을 여러 번 누르면 색이 차례로 바뀝니다.');
    k.peek = () => ({ K, col: [...col], nb: nb.map((s) => [...s]), tries, backs, busy: play.on, pairs: pairs() });
    k.start();
  };
})();
