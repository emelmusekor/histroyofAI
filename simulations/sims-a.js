// A 수량·기호·수학 표상
(function () {
  const { rng, gauss, shuffle, josa, clamp } = simTool, strong = (w, p) => simTool.strong(w, p);
  const newSeed = () => Math.floor(Math.random() * 1e9), sum = (a) => a.reduce((x, y) => x + y, 0), pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  const between = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1)), tail = (w, p) => josa(w, p).slice(String(w).length);

  // 1 수량 감각: 잠깐 보인 점 가운데 많은 쪽 고르기
  SIM_MAP[1] = function () {
    const RATIO = [[1, 2], [2, 3], [3, 4], [5, 6], [8, 9]], marks = RATIO.map(() => []);
    let lv = 0, n = [0, 0], dots = [[], []], phase = 'ready', stop = null, tries = 0, geo = null, more = 0;
    const lay = (i) => {
      const { w, h } = geo, same = Math.random() < 0.5, base = Math.min(w, h) * (k.narrow ? 0.04 : 0.032), size = same ? base * Math.sqrt(n[1 - i] > n[i] ? 1.25 : 0.9) : base, out = [];
      for (let t = 0; out.length < n[i] && t < 6000; t++) {
        const r = size * (0.75 + Math.random() * 0.5) * (t > 3000 ? 0.7 : 1), p = [r + 8 + Math.random() * (w - 2 * r - 16), r + 8 + Math.random() * (h - 2 * r - 16), r];
        if ((p[0] + r < w - 70 || p[1] - r > 38) && out.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > r + q[2] + 3)) out.push(p);
      }
      return out;
    };
    const flash = () => {
      if (stop) stop();
      lv = tries < 5 ? tries : Math.floor(Math.random() * 5);
      const [a, b] = RATIO[lv], m = between(Math.ceil(7 / a), Math.floor(26 / b)), big = Math.random() < 0.5 ? 0 : 1;
      n = big ? [a * m, b * m] : [b * m, a * m]; more = big; dots = [lay(0), lay(1)]; phase = 'show'; k.redraw(); k.say('잘 보세요.');
      stop = k.after(900, () => { phase = 'ask'; k.redraw(); k.say('점이 더 많았던 쪽을 누르세요.'); });
    };
    const k = lab({
      todo: '점이 1초쯤 보였다가 사라집니다. 세지 말고 더 많은 쪽을 고릅니다.',
      ratio: (W) => (W < 480 ? 0.94 : 0.68), tall: 0.78,
      draw(k) {
        const { C, W, H } = k, w = (W - 14) / 2, h = H - 96; geo = { w, h };
        if (phase === 'ready' && !dots[0].length) { n = [6, 12]; dots = [lay(0), lay(1)]; }
        [0, 1].forEach((i) => {
          const x = i * (w + 14), on = phase === 'done' && i === more;
          k.rect(x, 0, w, h, C.light, { stroke: on ? C.red : C.mid, 'stroke-width': on ? 4 : 1.5 });
          if (phase !== 'ask') dots[i].forEach(([a, b, r]) => k.dot(x + a, b, r, phase === 'ready' ? C.line : C.ink));
          if (phase === 'ask') k.mark(x + w / 2, h / 2, i ? '오른쪽이 많다' : '왼쪽이 많다', { size: k.narrow ? 17 : 21, bold: true });
          if (phase === 'done') { k.rect(x + w - 66, 0, 66, 32, on ? C.red : C.ink); k.mark(x + w - 33, 16, n[i] + '개', { size: 17, bold: true, fill: C.light }); }
        });
        k.text(0, h + 22, '두 쪽 점 수의 비와 맞힌 기록', { size: 13, fill: C.soft });
        const cw = W / 5;
        RATIO.forEach(([a, b], i) => {
          const x = i * cw; k.text(x, h + 46, `${a} 대 ${b}`, { size: 15, bold: true });
          k.line(x, h + 54, x + cw - 10, h + 54, C.line, 1.5);
          marks[i].slice(-Math.floor((cw - 8) / 13)).forEach((v, j) => k.rect(x + j * 13, h + 62, 10, 22, v ? C.ink : 'none', { stroke: v ? C.ink : C.red, 'stroke-width': 2 }));
        });
      },
      tap(x, y) {
        if (phase === 'ready' || phase === 'done') return flash();
        if (phase !== 'ask' || y > geo.h) return;
        const me = x > k.W / 2 ? 1 : 0, good = me === more; tries++;
        marks[lv].push(good); phase = 'done'; k.redraw();
        const [a, b] = RATIO[lv], far = [...marks[0], ...marks[1]], close = [...marks[3], ...marks[4]], hit = (m) => m.filter(Boolean).length;
        k.say((good ? `맞았습니다. <b>${n[0]}개와 ${n[1]}개</b>입니다.` : `<b>${n[0]}개와 ${n[1]}개</b>였습니다.`) + (tries > 7 ? ` 차이가 큰 문제는 ${far.length}번 가운데 ${hit(far)}번, 차이가 작은 문제는 ${close.length}번 가운데 ${hit(close)}번 맞혔습니다.` : b - a === 1 && a > 4 ? ' 수가 비슷하면 세지 않고는 알기 어렵습니다.' : ' 숫자를 몰라도 이 정도 차이는 눈으로 압니다.'));
      }
    });
    k.btn('점 보기', flash, true);
    k.btn('기록 지우기', () => { marks.forEach((m) => { m.length = 0; }); tries = 0; phase = 'ready'; dots = [[], []]; if (stop) stop(); k.redraw(); k.say('기록을 지웠습니다.'); });
    k.say('점 보기를 누르면 시작합니다.');
    k.peek = () => ({ phase, n: [...n], more, lv, tries, shown: dots.map((d) => d.length), marks: marks.map((m) => [...m]), geo });
    k.start();
  };

  // 2 일대일 대응: 양 한 마리에 돌 하나
  SIM_MAP[2] = function () {
    let n, lost, sheep, stones, part, move = null;
    const fresh = () => { n = between(7, 12); lost = between(0, 2); if (lost) lost = Math.min(lost, n - 5); part = 'out'; stones = []; sheep = Array.from({ length: n }, (_, i) => ({ i, at: 'pen', x: null, y: null })); };
    const slot = (i, at) => {
      const { W, H } = k, per = 6, cw = W / per, ph = H * 0.4, rh = ph / 2, c = i % per, r = Math.floor(i / per);
      return at === 'pen' ? [(c + 0.5) * cw, 18 + (r + 0.42) * (rh - 12)] : [(c + 0.5) * cw, ph + 46 + (r + 0.35) * (H - ph - 46) / 2];
    };
    const draw = (x, y, s, a) => {
      const C = k.C, g = a ? { opacity: a } : {};
      [-0.34, -0.14, 0.14, 0.32].forEach((d) => k.line(x + d * s, y + s * 0.2, x + d * s, y + s * 0.46, C.ink, s * 0.07, g));
      [[-0.3, 0], [-0.1, -0.13], [0.14, -0.11], [0.3, 0.02], [0, 0.1], [-0.18, 0.1], [0.2, 0.12]].forEach(([p, q]) => k.dot(x + p * s, y + q * s, s * 0.21, '#fffaf0', { stroke: C.soft, 'stroke-width': 1.2, ...g }));
      k.rect(x - s * 0.38, y - s * 0.12, s * 0.76, s * 0.3, '#fffaf0', { rx: s * 0.14, ...g });
      k.put('ellipse', { cx: x - s * 0.5, cy: y - s * 0.06, rx: s * 0.13, ry: s * 0.17, fill: C.ink, ...g });
    };
    const glide = () => { if (move) return; move = k.frames((dt) => { let far = 0; sheep.forEach((s) => { const [a, b] = slot(s.i, s.at === 'pen' ? 'pen' : 'field'); const f = Math.min(1, dt * 9); s.x += (a - s.x) * f; s.y += (b - s.y) * f; far = Math.max(far, Math.hypot(a - s.x, b - s.y)); }); if (far < 0.6) { sheep.forEach((s) => { [s.x, s.y] = slot(s.i, s.at === 'pen' ? 'pen' : 'field'); }); move = null; k.redraw(); return false; } k.redraw(); return true; }); };
    const step = () => {
      if (part === 'done') { fresh(); k.redraw(); return k.say('새 아침입니다. 양을 한 마리씩 내보냅니다.'); }
      if (part === 'out') {
        const s = sheep.find((q) => q.at === 'pen'); s.at = 'field'; stones.push(s.i); glide();
        if (stones.length < n) return k.say(`양이 한 마리 나갈 때마다 돌을 <b>하나</b> 놓습니다.`);
        part = 'in'; shuffle(sheep.map((q) => q.i), Math.random).slice(0, lost).forEach((i) => { sheep[i].gone = true; });
        return k.after(700, () => { k.redraw(); k.say('양이 모두 나갔습니다. 저녁이 되면 <b>돌아온 양마다 돌을 하나씩</b> 뺍니다.'); });
      }
      const s = sheep.find((q) => q.at === 'field' && !q.gone);
      if (s) { s.at = 'pen'; stones = stones.filter((i) => i !== s.i); glide(); k.say('돌아온 양마다 돌을 하나 뺍니다.'); }
      if (sheep.every((q) => q.at === 'pen' || q.gone)) { part = 'done'; k.after(600, () => { k.redraw(); k.say(stones.length ? `양은 더 오지 않는데 돌이 <b>${stones.length}개</b> 있습니다. 수를 세지 않아도 ${['', '한', '두'][stones.length]} 마리가 밖에 있는 것을 압니다.` : '돌이 하나도 없습니다. 수를 세지 않아도 양이 <b>모두 돌아온 것</b>을 압니다.'); }); }
    };
    const k = lab({
      todo: '양을 눌러 들판으로 내보냅니다. 한 마리마다 돌을 하나씩 놓습니다.',
      ratio: (W) => (W < 480 ? 1.02 : 0.68), tall: 0.74,
      draw(k) {
        const { C, W, H, narrow: N } = k, ph = H * 0.4, s = Math.min(W / 6 * 0.62, N ? 40 : 62);
        const night = part === 'done'; k.rect(0, 0, W, ph, C.light); k.text(8, 18, '우리', { size: 14, bold: true }); k.rect(0, ph, W, H - ph, night ? '#2b3236' : part === 'in' ? '#ecca97' : '#d3d9a6');
        for (let x = 6; x < W; x += N ? 20 : 30) k.line(x, ph - 8, x, ph + 12, C.soft, 4);
        k.line(0, ph - 2, W, ph - 2, C.soft, 4); k.line(0, ph + 7, W, ph + 7, C.soft, 4);
        k.text(8, ph + 34, part === 'out' ? '아침 들판' : part === 'in' ? '저녁 들판' : '밤 들판', { size: 14, bold: true, fill: night ? C.light : C.ink });
        sheep.forEach((q) => { if (q.x === null || !move) [q.x, q.y] = slot(q.i, q.at === 'pen' ? 'pen' : 'field'); });
        stones.forEach((i) => { const [x, y] = slot(i, 'field'), miss = part === 'done'; if (miss) { k.rect(x - s * 0.62, y - s * 0.42, s * 1.24, s * 0.9, 'none', { stroke: C.rose, 'stroke-width': 2, 'stroke-dasharray': '5 5' }); k.mark(x, y, '?', { size: s * 0.5, bold: true, fill: C.rose }); } k.put('ellipse', { cx: x, cy: y + s * 0.78, rx: s * 0.24, ry: s * 0.17, fill: miss ? C.rose : C.ink }); });
        sheep.forEach((q) => { if (part === 'done' && q.gone) return; draw(q.x, q.y, s, part === 'in' && q.at === 'field' ? 0.35 : null); });
      },
      tap() { if (!move || part !== 'done') step(); }
    });
    k.btn('한 마리', step, true);
    k.btn('새로 하기', () => { fresh(); k.redraw(); k.say('새 아침입니다. 양을 한 마리씩 내보냅니다.'); });
    k.say('수를 세는 말이 없던 때에도 양을 모두 데려왔는지 알 수 있었습니다.');
    fresh();
    k.peek = () => ({ n, lost, part, stones: stones.length, pen: sheep.filter((s) => s.at === 'pen').length, busy: !!move });
    k.start();
  };

  // 3 표식 기록: 새가 지나갈 때마다 뼈에 금을 긋는다
  SIM_MAP[3] = function () {
    let cuts = [], birds = [], total = 0, left = 0, wait = 0, run = null, five = false, sky = 1;
    const start = () => {
      if (run) run();
      cuts = []; birds = []; total = between(12, 21); left = total; wait = 0.5; k.say('새가 한 마리 지나갈 때마다 뼈를 누르세요.');
      run = k.frames((dt) => {
        wait -= dt;
        if (left && wait <= 0) { birds.push({ x: -20, y: 0.18 + Math.random() * 0.62, v: k.W / (1.5 + Math.random() * 0.5), t: Math.random() * 6 }); left--; wait = 0.55 + Math.random() * 0.65; }
        birds.forEach((b) => { b.x += b.v * dt; b.t += dt * 9; }); birds = birds.filter((b) => b.x < k.W + 30); k.redraw();
        if (left || birds.length) return true;
        run = k.after(500, () => { run = null; k.redraw(); const d = cuts.length - total; k.say(`새는 ${total}마리, 금은 <b>${cuts.length}개</b>입니다. ` + (!d ? '기억하지 않아도 몇 마리였는지 뼈를 보면 압니다.' : d < 0 ? `${-d}마리를 빠뜨렸습니다.` : `금이 ${d}개 더 많습니다.`)); });
        return false;
      });
    };
    const k = lab({
      todo: '새가 지나갈 때마다 뼈를 눌러 금을 하나씩 긋습니다.',
      ratio: (W) => (W < 480 ? 0.9 : 0.64), tall: 0.72,
      draw(k) {
        const { C, W, H, narrow: N } = k, h = H - (N ? 138 : 158), by = h + 26, bh = H - by - 10; sky = h;
        k.rect(0, 0, W, h, '#c9d6d2'); k.path(`M0,${h}L${W * 0.22},${h * 0.72}L${W * 0.4},${h * 0.9}L${W * 0.66},${h * 0.6}L${W},${h}Z`, null, 0, { fill: '#a9b9a6' });
        birds.forEach((b) => { const y = b.y * h, f = Math.sin(b.t) * 9, s = N ? 0.9 : 1.3; k.path(`M${b.x - 18 * s},${y - f * s}Q${b.x - 8 * s},${y - 8 * s},${b.x},${y}Q${b.x + 8 * s},${y - 8 * s},${b.x + 18 * s},${y - f * s}`, C.ink, 3.5 * s); });
        if (!run && !total) k.mark(W / 2, h / 2, '새 날리기를 누르세요', { size: 17, bold: true });
        if (!run && total) k.mark(W / 2, h / 2, `지나간 새 ${total}마리`, { size: 20, bold: true });
        const r = bh * 0.36, bone = '#f4ead0', e = { stroke: C.soft, 'stroke-width': 2 };
        [[r, by + r], [r, by + bh - r], [W - r, by + r], [W - r, by + bh - r]].forEach(([x, y]) => k.dot(x, y, r - 1, bone, e));
        k.rect(r, by + bh * 0.2, W - 2 * r, bh * 0.6, bone, e); k.rect(r - 4, by + bh * 0.2 + 1, W - 2 * r + 8, bh * 0.6 - 2, bone);
        const x0 = r * 1.9, step = Math.min(N ? 13 : 24, (W - 2 * x0) / Math.max(1, cuts.length + (five ? cuts.length / 5 : 0)));
        cuts.forEach((c, i) => { const x = x0 + (i + (five ? Math.floor(i / 5) * 0.9 : 0)) * step, long = five && i % 5 === 4, m = by + bh / 2, t = bh * (long ? 0.27 : 0.18); k.line(x + c, m - t, x - c, m + t, long ? C.red : C.ink, long ? 4.5 : 3.5); });
      },
      tap(x, y) { if (y < sky) return; if (!run && total) { total = 0; } cuts.push((Math.random() - 0.5) * 3); if (cuts.length > 40) cuts = cuts.slice(-40); k.redraw(); if (!run) k.say(`금이 <b>${cuts.length}개</b>입니다.` + (cuts.length > 7 && !five ? ' 다섯마다 길게 긋기를 눌러 보세요.' : '')); }
    });
    k.btn('새 날리기', start, true);
    const b = k.btn('다섯마다 길게', () => { five = !five; b.setAttribute('aria-pressed', String(five)); k.redraw(); k.say(five ? `다섯 번째 금을 길게 그었습니다. 긴 금을 먼저 세면 <b>${Math.floor(cuts.length / 5)}묶음과 ${cuts.length % 5}개</b>로 빨리 셉니다.` : '모두 같은 길이로 그었습니다.'); });
    b.setAttribute('aria-pressed', 'false');
    k.btn('하나 지우기', () => { cuts.pop(); k.redraw(); });
    k.say('뼈를 눌러 금을 먼저 그어 봐도 됩니다.');
    k.peek = () => ({ total, cuts: cuts.length, left, birds: birds.length, busy: !!run, five, sky });
    k.start();
  };

  // 4 묶음 단위: 낱개를 모아 묶음으로 센다
  SIM_MAP[4] = function () {
    let size = 10, total, loose, hand = [], packs = 0, geo = { w: 1, h: 1 };
    const scatter = (n) => { loose = []; const r = rng(newSeed()); for (let t = 0; loose.length < n && t < 20000; t++) { const p = [0.04 + r() * 0.92, 0.05 + r() * 0.9]; if (loose.every((q) => Math.hypot((p[0] - q[0]) * 1.1, p[1] - q[1]) > (t < 9000 ? 0.095 : 0.07))) loose.push(p); } hand = []; packs = 0; };
    const fresh = () => { total = between(33, 68); scatter(total); };
    const tell = () => {
      const rest = loose.length;
      if (!packs) return k.say(hand.length ? `<b>${hand.length}개</b>를 모았습니다. ${size - hand.length}개를 더 모으면 한 묶음입니다.` : '점을 훑어서 모아 보세요.');
      k.say(rest >= size ? `${size}개 묶음이 <b>${packs}개</b>입니다.` + (hand.length ? ` 지금 ${hand.length}개를 더 모았습니다.` : '') : `${size}개 묶음 <b>${packs}개</b>와 낱개 <b>${rest}개</b>, 모두 ${total}개입니다. 한 개씩 세면 ${total}번, 묶어서 세면 ${packs + rest}번입니다.`);
    };
    const grab = (i) => { if (hand.includes(i)) return; hand.push(i); if (hand.length === size) { const s = new Set(hand); loose = loose.filter((_, j) => !s.has(j)); hand = []; packs++; } };
    const step = () => {
      if (loose.length < size) { tell(); return false; }
      hand = []; let c = loose.reduce((a, p, i) => (p[0] + p[1] < loose[a][0] + loose[a][1] ? i : a), 0);
      const near = loose.map((p, i) => [Math.hypot(p[0] - loose[c][0], p[1] - loose[c][1]), i]).sort((a, b) => a[0] - b[0]).slice(0, size).map((a) => a[1]);
      hand = near; k.redraw(); k.after(260, () => { if (hand !== near) return; hand = near.slice(0, -1); grab(near[size - 1]); k.redraw(); tell(); });
      return loose.length - size >= size;
    };
    const k = lab({
      todo: '점 위를 손가락으로 훑어 모읍니다. 정한 개수가 되면 한 묶음이 됩니다.',
      ratio: (W) => (W < 480 ? 1.12 : 0.68), tall: 0.74,
      draw(k) {
        const { C, W, H, narrow: N } = k, w = N ? W : W * 0.64, h = N ? H * 0.62 : H; geo = { w, h };
        k.rect(0, 0, w, h, C.light);
        if (hand.length > 1) k.path('M' + hand.map((i) => [loose[i][0] * w, loose[i][1] * h].join()).join('L'), C.rose, 10, { opacity: 0.8 });
        loose.forEach((p, i) => k.dot(p[0] * w, p[1] * h, N ? 7.5 : 10, hand.includes(i) ? C.red : C.ink));
        const x0 = N ? 0 : w + 18, y0 = N ? h + 24 : 16, aw = W - x0, ah = H - y0;
        k.text(x0, y0, `${size}개 묶음`, { size: 15, bold: true });
        const per = size === 12 ? 6 : 5, rows = size / per, many = Math.floor(total / size), fit = (c) => Math.min((aw / c - 10) / per, (ah - 16) / Math.ceil(many / c) / rows - 10 / rows, 24);
        let cols = 1; for (let c = 2; c < 8; c++) if (fit(c) > fit(cols)) cols = c;
        const cell = fit(cols);
        for (let i = 0; i < many; i++) {
          const x = x0 + (i % cols) * (aw / cols), y = y0 + 12 + Math.floor(i / cols) * (rows * cell + 9);
          k.rect(x, y, per * cell + 4, rows * cell + 4, i < packs ? C.ink : 'none', { stroke: i < packs ? C.ink : C.line, 'stroke-width': 1.5 });
          if (i < packs) for (let j = 0; j < size; j++) k.dot(x + 2 + (j % per + 0.5) * cell, y + 2 + (Math.floor(j / per) + 0.5) * cell, cell * 0.34, C.gold);
        }
      },
      down(x, y) { if (x > geo.w || y > geo.h) return false; play.halt(); return true; },
      move(x, y) { const r = k.narrow ? 17 : 20, i = loose.findIndex((p, j) => !hand.includes(j) && Math.hypot(p[0] * geo.w - x, p[1] * geo.h - y) < r); if (i >= 0) { grab(i); k.redraw(); tell(); } },
      tap(x, y) { if (x > geo.w || y > geo.h) return; const a = loose.map((p, j) => [Math.hypot(p[0] * geo.w - x, p[1] * geo.h - y), j]).sort((p, q) => p[0] - q[0])[0]; if (a && a[0] < 26) { if (hand.includes(a[1])) hand = hand.filter((j) => j !== a[1]); else grab(a[1]); k.redraw(); tell(); } }
    });
    k.pick('묶음 크기', [[5, '5개씩'], [10, '10개씩'], [12, '12개씩'], [20, '20개씩']], size, (v) => { size = v; play.halt(); scatter(total); k.redraw(); k.say(`같은 점을 ${v}개씩 묶어 보세요.`); });
    k.row();
    const play = k.play({ step, ms: 620, one: '한 묶음', auto: '모두 묶기' });
    k.btn('다른 점', () => { play.halt(); fresh(); k.redraw(); tell(); });
    fresh(); tell();
    k.peek = () => ({ size, total, loose: loose.map((p) => [p[0] * geo.w, p[1] * geo.h]), hand: hand.length, packs, busy: play.on });
    k.start();
  };

  // 5 숫자 기호: 같은 수를 여러 문명의 숫자로 쓴다
  SIM_MAP[5] = function () {
    let v = 347, rule = 0;
    const roman = (n) => { let s = ''; [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].forEach(([a, t]) => { while (n >= a) { s += t; n -= a; } }); return s; };
    const han = (n) => { const d = ' 一二三四五六七八九', p = [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10]; return (p[0] ? (p[0] > 1 ? d[p[0]] : '') + '百' : '') + (p[1] ? (p[1] > 1 ? d[p[1]] : '') + '十' : '') + (p[2] ? d[p[2]] : ''); };
    const egypt = (n) => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10], babel = (n) => [Math.floor(n / 60), n % 60].map((a) => [Math.floor(a / 10), a % 10]);
    const used = (n) => [sum(egypt(n)), sum(babel(n).flat()), roman(n).length, han(n).length, String(n).length];
    const NAME = ['이집트', '바빌로니아', '로마', '한자', '지금 쓰는 숫자'];
    const RULE = ['이집트 숫자는 1, 10, 100마다 그림이 따로 있고, 그 수만큼 되풀이해 그립니다.', '바빌로니아 숫자는 10과 1을 나타내는 쐐기 두 가지로 쓰고, 60이 되면 왼쪽 자리로 옮깁니다.', '로마 숫자는 큰 글자 앞에 작은 글자를 쓰면 뺍니다. IX는 9, XL은 40입니다.', '한자는 몇 백, 몇 십처럼 숫자와 자리 이름을 함께 씁니다.', '숫자 열 개와 자리만으로 씁니다. 같은 3도 놓인 자리에 따라 3, 30, 300입니다.'];
    const k = lab({
      todo: '수를 바꾸면서 같은 수를 옛사람들은 어떻게 썼는지 봅니다.',
      ratio: (W) => (W < 480 ? 1.12 : 0.7), tall: 0.76,
      draw(k) {
        const { C, W, H, narrow: N } = k, h = H / 5, x0 = N ? 88 : 150, s = h * 0.27, u = used(v);
        NAME.forEach((t, i) => {
          const y = i * h, m = y + h / 2; if (i === rule) k.rect(0, y, W, h, C.light);
          k.line(0, y, W, y, C.line, 1.5); k.text(8, m + 5, N && i === 4 ? '지금 숫자' : t, { size: N ? 13 : 16, bold: true }); k.text(W - 8, m + 6, u[i] + '개', { size: 16, bold: true, end: true, fill: u[i] > 9 ? C.red : C.ink });
        });
        let x = x0;
        egypt(v).forEach((n, p) => {
          const per = Math.max(3, Math.ceil(n / 3)), cw = s * [1.12, 1.02, 0.5][p];
          for (let i = 0; i < n; i++) {
            const a = x + (i % per + 0.5) * cw, rows = Math.ceil(n / per), b = h / 2 + (Math.floor(i / per) - (rows - 1) / 2) * s * 1.08, q = s * 0.4;
            if (p === 2) k.line(a, b - q, a, b + q, C.ink, 3); else if (p === 1) k.path(`M${a - q},${b + q}V${b}A${q},${q},0,0,1,${a + q},${b}V${b + q}`, C.ink, 3); else k.path(`M${a + q},${b + q}Q${a + q * 1.1},${b - q},${a},${b - q}A${q * 0.9},${q * 0.9},0,1,0,${a - q * 0.1},${b + q * 0.7}A${q * 0.55},${q * 0.55},0,0,0,${a + q * 0.1},${b - q * 0.3}`, C.ink, 2.6);
          }
          if (n) x += Math.min(per, n) * cw + s * 0.9;
        });
        x = x0;
        babel(v).forEach(([t, o], p) => {
          const m = h * 1.5, c = s * 0.95;
          for (let i = 0; i < t; i++) { const a = x + Math.floor(i / 2) * c * 0.95 + c * 0.3, b = m + (t > 1 ? (i % 2 ? 1 : -1) * s * 0.55 : 0); k.path(`M${a + c * 0.5},${b - c * 0.5}L${a - c * 0.2},${b}L${a + c * 0.5},${b + c * 0.5}L${a + c * 0.18},${b}Z`, C.ink, 1, { fill: C.ink }); }
          x += Math.ceil(t / 2) * c * 0.95 + (t ? 4 : 0);
          for (let i = 0; i < o; i++) { const a = x + (i % 3) * c * 0.72 + c * 0.35, rows = Math.ceil(o / 3), b = m + (Math.floor(i / 3) - (rows - 1) / 2) * s * 1.05; k.path(`M${a - c * 0.3},${b - s * 0.45}H${a + c * 0.3}L${a},${b - s * 0.05}Z`, C.ink, 1, { fill: C.ink }); k.line(a, b - s * 0.1, a, b + s * 0.42, C.ink, 2.4); }
          x += Math.min(3, o) * c * 0.72 + s * 1.3;
          if (p === 0 && v >= 60) k.line(x - s * 0.7, m - s * 1.3, x - s * 0.7, m + s * 1.3, C.line, 2);
        });
        const big = h * 0.48; k.text(x0, h * 2.5 + big * 0.34, roman(v), { size: Math.min(big, (W - x0 - 54) / roman(v).length / 0.72), bold: true });
        k.text(x0, h * 3.5 + big * 0.34, han(v), { size: big * 0.94 }); k.text(x0, h * 4.5 + big * 0.36, String(v), { size: big * 1.08, bold: true });
        k.line(0, H, W, H, C.line, 1.5);
      },
      tap(x, y) { rule = clamp(Math.floor(y / (k.H / 5)), 0, 4); k.redraw(); k.say(RULE[rule]); }
    });
    const tell = () => { const u = used(v); k.say(`${strong(v, '을/를')} 쓰는 데 이집트는 기호 <b>${u[0]}개</b>, 로마는 ${u[2]}개, 지금 숫자는 <b>${u[4]}개</b>를 씁니다.`); };
    const set = (n) => { v = clamp(n, 1, 999); slide.set(v); k.redraw(); tell(); };
    const slide = k.range('수', 1, 999, 1, v, (n) => { v = n; k.redraw(); tell(); });
    k.row(); k.btn('1 빼기', () => set(v - 1)); k.btn('1 더하기', () => set(v + 1), true); k.btn('다른 수', () => set(pickOne([888, 40, 99, 306, 500, 444, 19, 777, 120, 60, 949].filter((n) => n !== v))));
    k.peek = () => ({ v, used: used(v), roman: roman(v), han: han(v), babel: babel(v) });
    k.say('줄을 누르면 그 숫자를 쓰는 규칙이 나옵니다.'); k.start();
  };

  // 6 자리값 체계: 10개가 모이면 윗자리 하나
  SIM_MAP[6] = function () {
    let d = [1, 3, 7], sign = 1, glow = null, busy = null, geo = { w: 1 };
    const NAME = ['백', '십', '일'], val = () => d[0] * 100 + d[1] * 10 + d[2];
    const act = (p) => {
      if (busy) return;
      if (sign > 0) {
        if (val() + 10 ** (2 - p) > 999) return k.say('백의 자리까지만 있어서 1000은 놓을 수 없습니다.');
        d[p]++; glow = [p, d[p] === 10 ? 'all' : 'one']; k.redraw();
        if (d[p] < 10) return k.say(`${NAME[p]}의 자리에 하나를 놓았습니다. <b>${val()}</b>입니다.`);
        k.say(`${josa(NAME[p], '이/가')} 10개 모였습니다.`);
        busy = k.after(750, () => { busy = null; d[p] = 0; d[p - 1]++; glow = [p - 1, d[p - 1] === 10 ? 'all' : 'one']; k.redraw(); k.say(`${NAME[p]} 10개를 묶어 <b>${NAME[p - 1]} 하나</b>로 바꾸었습니다. ${val()}입니다.`); if (d[p - 1] === 10) { const q = p - 1; busy = k.after(900, () => { busy = null; d[q] = 0; d[q - 1]++; glow = [q - 1, 'one']; k.redraw(); k.say(`${NAME[q]}도 10개가 되어 <b>${NAME[q - 1]} 하나</b>로 바꾸었습니다. ${val()}입니다.`); }); } });
        return;
      }
      if (val() < 10 ** (2 - p)) return k.say('더 뺄 것이 없습니다.');
      if (d[p]) { d[p]--; glow = null; k.redraw(); return k.say(`${NAME[p]}의 자리에서 하나를 뺐습니다. <b>${val()}</b>입니다.`); }
      let q = p - 1; while (!d[q]) q--;
      d[q]--; d[q + 1] = 10; glow = [q + 1, 'all']; k.redraw(); k.say(`${NAME[q + 1]}의 자리가 비어 <b>${NAME[q]} 하나를 풀어</b> ${NAME[q + 1]} 10개로 바꾸었습니다.`);
      busy = k.after(900, () => { busy = null; if (q + 1 === p) { d[p]--; glow = null; k.redraw(); k.say(`그 가운데 하나를 뺐습니다. <b>${val()}</b>입니다.`); } else act(p); });
    };
    const k = lab({
      todo: '자리를 눌러 하나씩 넣습니다. 10개가 모이면 윗자리 하나로 바뀝니다.',
      ratio: (W) => (W < 480 ? 1.02 : 0.68), tall: 0.74,
      draw(k) {
        const { C, W, H, narrow: N } = k, w = W / 3, bh = H - (N ? 104 : 124), s = Math.min((w - 20) / 15, (bh - 44) / 15); geo = { w };
        NAME.forEach((t, p) => {
          const x = p * w, hot = glow && glow[0] === p; k.rect(x + 2, 0, w - 4, bh, C.light); k.text(x + 12, 22, t, { size: 16, bold: true });
          const n = d[p], y0 = 36;
          for (let i = 0; i < n; i++) {
            const c = hot && (glow[1] === 'all' || i === n - 1) ? C.red : C.ink;
            if (p === 0) { const a = x + 10 + i * s * 0.5, b = y0 + i * s * 0.5; k.rect(a, b, s * 10, s * 10, c, { stroke: C.light, 'stroke-width': 1.5 }); for (let j = 1; j < 10; j++) { k.line(a + j * s, b, a + j * s, b + s * 10, C.light, 0.5); k.line(a, b + j * s, a + s * 10, b + j * s, C.light, 0.5); } }
            if (p === 1) { const a = x + 10 + i * s * 1.42, b = y0; k.rect(a, b, s, s * 10, c); for (let j = 1; j < 10; j++) k.line(a, b + j * s, a + s, b + j * s, C.light, 0.7); }
            if (p === 2) k.rect(x + 12 + (i % 5) * s * 1.7, y0 + Math.floor(i / 5) * s * 1.7, s, s, c);
          }
          const big = N ? 54 : 66; k.rect(x + w / 2 - big * 0.42, bh + 10, big * 0.84, big, hot ? C.red : C.ink); k.mark(x + w / 2, bh + 10 + big / 2, d[p] > 9 ? '10' : d[p], { size: d[p] > 9 ? big * 0.5 : big * 0.7, bold: true, fill: C.light });
          k.mark(x + w / 2, H - 14, d[p] * 10 ** (2 - p), { size: 18, bold: true });
          if (p) k.mark(x, H - 14, '+', { size: 18 });
        });
      },
      tap(x, y) { act(clamp(Math.floor(x / geo.w), 0, 2)); }
    });
    k.pick('하는 일', [[1, '하나 넣기'], [-1, '하나 빼기']], sign, (v) => { sign = v; k.say(v > 0 ? '자리를 누르면 그 자리에 하나를 놓습니다.' : '자리를 누르면 그 자리에서 하나를 뺍니다.'); });
    k.btn('숫자 자리 바꾸기', () => { if (busy) return; const a = val(); d = [d[1], d[2], d[0]]; glow = null; k.redraw(); k.say(`숫자 세 개는 그대로인데 자리가 바뀌어 ${josa(a, '이/가')} <b>${val()}</b>${tail(val(), '이/가')} 되었습니다.`); });
    k.btn('다른 수', () => { if (busy) return; d = pickOne([[0, 9, 9], [1, 9, 8], [4, 0, 2], [2, 5, 9], [3, 0, 0]]); glow = null; k.redraw(); k.say(`<b>${val()}</b>입니다. 일의 자리에 하나씩 더 넣거나 빼 보세요.`); });
    k.say('일의 자리를 세 번 눌러 보세요.');
    k.peek = () => ({ d: [...d], v: val(), busy: !!busy, sign });
    k.start();
  };

  // 7 0의 표상: 빈자리를 적지 않으면 여러 수로 읽힌다
  SIM_MAP[7] = function () {
    let d = [0, 3, 0, 5], zero = false, geo = { w: 1, h: 1 };
    const NAME = ['천', '백', '십', '일'], val = () => d.reduce((a, b) => a * 10 + b, 0), ink = () => d.filter(Boolean);
    const reads = () => { const a = ink(), out = []; if (!a.length) return [0]; for (let m = 0; m < 16; m++) { const at = [0, 1, 2, 3].filter((i) => m >> i & 1); if (at.length !== a.length) continue; const q = [0, 0, 0, 0]; at.forEach((p, i) => { q[p] = a[i]; }); out.push(q.reduce((x, y) => x * 10 + y, 0)); } return out.sort((x, y) => x - y); };
    const tell = () => { const r = reads(), w = ink().join(''); k.say(!val() ? (zero ? "돌이 하나도 없는 것을 <b>0</b>이라고 적습니다." : '돌이 하나도 없습니다. 0이 없으면 적을 것이 없습니다.') : zero ? `<b>${val()}</b>${tail(val(), '이라고/라고')} 적으면 한 가지로만 읽힙니다.` : r.length > 1 ? `'${w}'${tail(w, '이라고/라고')} 적힌 것을 <b>${r.length}가지</b> 수로 읽을 수 있습니다. 어느 수인지 알 수 없습니다.` : '빈자리가 없어서 한 가지로만 읽힙니다.'); };
    const k = lab({
      todo: '자리를 눌러 돌을 놓고, 빈자리를 그냥 비워 적을 때와 0으로 적을 때를 봅니다.',
      ratio: (W) => (W < 480 ? 1.06 : 0.7), tall: 0.74,
      draw(k) {
        const { C, W, H, narrow: N } = k, bh = H * 0.42, w = W / 4, v = val(), all = reads(); geo = { w, h: bh };
        NAME.forEach((t, p) => {
          k.rect(p * w + 2, 0, w - 4, bh, C.light); k.text(p * w + 10, 20, t, { size: 15, bold: true });
          const s = Math.min((w - 16) / 3, (bh - 34) / 3);
          for (let i = 0; i < d[p]; i++) k.dot(p * w + w / 2 + (i % 3 - 1) * s, 32 + (Math.floor(i / 3) + 0.5) * s, s * 0.36, C.ink);
        });
        const y = bh + 16, th = H * 0.2; k.text(0, y + th / 2 + 5, '적은 글', { size: 15, bold: true });
        const s = zero ? String(v) : ink().join(''), cw = th * 0.62, x0 = N ? 62 : 90;
        k.rect(x0, y, W - x0, th, C.ink);
        [...s].forEach((c, i) => k.mark(x0 + 24 + (i + 0.5) * cw, y + th / 2, c, { size: th * 0.72, bold: true, fill: c === '0' ? C.gold : C.light }));
        const y2 = y + th + 26, list = zero ? [v] : all, per = N ? 3 : 4, bw = W / per, rh = Math.min(44, (H - y2 - 8) / 2);
        k.text(0, y2, '이 글을 읽으면', { size: 15, bold: true });
        list.forEach((n, i) => { const x = (i % per) * bw, b = y2 + 10 + Math.floor(i / per) * rh, me = n === v; k.rect(x + 1, b, bw - 8, rh - 7, me ? C.red : 'none', { stroke: me ? C.red : C.mid, 'stroke-width': 1.5 }); k.mark(x + bw / 2 - 3, b + (rh - 7) / 2, n, { size: 18, bold: me, fill: me ? C.light : C.ink }); });
      },
      tap(x, y) { if (y > geo.h) return; const p = clamp(Math.floor(x / geo.w), 0, 3); d[p] = (d[p] + 1) % 10; k.redraw(); tell(); }
    });
    k.pick('빈자리', [[false, '빈자리를 안 적기'], [true, '0으로 적기']], zero, (v) => { zero = v; k.redraw(); tell(); });
    k.btn('다른 수', () => { const o = val(); do { d = [0, 0, 0, 0].map(() => (Math.random() < 0.5 ? 0 : between(1, 9))); } while (ink().length < 1 || ink().length > 3 || val() === o); k.redraw(); tell(); });
    k.btn('모두 치우기', () => { d = [0, 0, 0, 0]; k.redraw(); tell(); });
    k.peek = () => ({ d: [...d], v: val(), zero, reads: reads() });
    k.start(); tell();
  };

  // 8 진법: 자리마다 몇 배씩 커지는지 정하기
  SIM_MAP[8] = function () {
    let b = 2, v = 165, geo = { w: 1, h: 1, n: 8 };
    const sign = (x) => '0123456789ABCDEF'[x], places = () => { let n = 1; while (b ** n <= 255) n++; return n; }, digits = () => { const n = places(); return Array.from({ length: n }, (_, i) => Math.floor(v / b ** (n - 1 - i)) % b); };
    const str = () => v.toString(b).toUpperCase();
    const tell = () => k.say(`${strong(v, '을/를')} ${b}진법으로 쓰면 <b>${str()}</b>입니다. ` + (b === 2 ? `0과 1만 쓰는 대신 ${str().length}자리가 필요합니다.` : b === 16 ? 'A는 10, B는 11, F는 15를 뜻합니다.' : b === 10 ? '자리가 하나 올라갈 때마다 10배가 됩니다.' : `숫자는 0부터 ${b - 1}까지만 씁니다.`));
    const k = lab({
      todo: '숫자 칸을 누르면 1씩 커집니다. 진법을 바꾸면 같은 수를 다르게 적습니다.',
      ratio: (W) => (W < 480 ? 0.9 : 0.6), tall: 0.66,
      draw(k) {
        const { C, W, H, narrow: N } = k, d = digits(), n = d.length, w = Math.min(W / n, N ? 96 : 130), x0 = (W - w * n) / 2, ch = Math.min(H * (N ? 0.27 : 0.36), w * 1.25), y0 = 34; geo = { w, h: ch, x0, y0, n };
        d.forEach((g, i) => {
          const x = x0 + i * w, m = b ** (n - 1 - i); k.mark(x + w / 2, 16, m, { size: N && n > 6 ? 14 : 17, bold: true, fill: g ? C.red : C.soft });
          k.rect(x + 2, y0, w - 4, ch, g ? C.ink : C.light, { stroke: C.ink, 'stroke-width': 1.5 }); k.mark(x + w / 2, y0 + ch / 2, sign(g), { size: Math.min(ch * 0.66, w * 0.8), bold: true, fill: g ? C.gold : C.mid });
        });
        // 수를 막대 길이로: 자리마다 맡은 만큼
        const y = y0 + ch + (N ? 16 : 24), bh = N ? 30 : 40; let x = 0, c = 0; k.rect(0, y, W, bh, C.light);
        d.forEach((g, i) => { const m = b ** (n - 1 - i), t = g * m / 255 * W; for (let j = 0; j < g; j++) k.rect(x + j * t / g, y, t / g, bh, c % 2 ? C.sky : C.blue, { stroke: C.light, 'stroke-width': 1 }); if (g && t > 26) k.mark(x + t / 2, y + bh / 2, g * m, { size: 14, bold: true, fill: c % 2 ? C.ink : C.light }); if (g) { x += t; c++; } });
        const parts = d.map((g, i) => [g, b ** (n - 1 - i)]).filter((a) => a[0]), s = parts.map(([g, m]) => (b === 2 ? m : `${m}×${g}`)).join(' + ') || '0';
        k.mark(W / 2, y + bh + (N ? 22 : 28), `${s} = ${v}`, { size: N ? Math.min(17, W / (s.length + 6) / 0.58) : 21, bold: true });
        // 같은 수를 진법마다 적은 모습
        const th = N ? 26 : 30, ty = H - th * (N ? 2 : 1) - (N ? 4 : 26);
        [2, 5, 10, 16].forEach((q, i) => {
          const a = N ? (i % 2) * W / 2 : i * W / 4, e = ty + (N ? Math.floor(i / 2) * (th + 4) : 0), on = q === b, t = v.toString(q).toUpperCase();
          if (!N) k.text(a, e - 6, q + '진법', { size: 14, fill: C.soft, bold: on });
          k.rect(a, e, (N ? W / 2 : W / 4) - 8, th, on ? C.ink : C.light); if (N) k.text(a + 8, e + 18, q + '진법', { size: 13, fill: on ? C.light : C.soft });
          k.text(N ? a + W / 2 - 16 : a + 10, e + th / 2 + 6, t, { size: 17, bold: true, end: N, fill: on ? C.gold : C.ink });
        });
      },
      tap(x, y) { const i = Math.floor((x - geo.x0) / geo.w); if (i < 0 || i >= geo.n || y > geo.y0 + geo.h + 10) return; play.halt(); const d = digits(), m = b ** (geo.n - 1 - i), g = d[i]; let w = v + (g + 1 < b ? m : -g * m); if (w > 255) w = v - g * m; v = w; slide.set(v); k.redraw(); tell(); }
    });
    k.pick('진법', [[2, '2진법'], [5, '5진법'], [10, '10진법'], [16, '16진법']], b, (n) => { b = n; k.redraw(); tell(); });
    k.row();
    const slide = k.range('수', 0, 255, 1, v, (n) => { v = n; k.redraw(); tell(); });
    k.row();
    const play = k.play({ step: () => { v = (v + 1) % 256; slide.set(v); k.redraw(); tell(); }, ms: 420, one: '1 더하기', auto: '하나씩 세기' });
    k.peek = () => ({ b, v, str: str(), digits: digits(), geo });
    k.start(); tell();
  };

  // 9 좌표계: 점의 자리를 수 두 개로 적으면, 수를 고쳐 그림을 옮길 수 있다
  SIM_MAP[9] = function () {
    const BOAT = [[-4, -1], [-3, -3], [1, -3], [2, -1], [-1, -1], [-1, 3], [-4, 0], [-1, 0]], X = 6, Y = 5;
    let p = BOAT.map((a) => [...a]), held = -1, hot = null, geo = { u: 1, cx: 0, cy: 0 };
    const sx = (x) => geo.cx + x * geo.u, sy = (y) => geo.cy - y * geo.u, num = (n) => String(n).replace('-', '−');
    const change = (f, axis, t) => { const q = p.map(f); if (q.some(([x, y]) => Math.abs(x) > X || Math.abs(y) > Y)) return k.say('더 움직이면 그림이 밖으로 나갑니다.'); p = q; hot = axis; k.redraw(); k.say(t); };
    const k = lab({
      todo: '점을 끌면 수가 바뀌고, 아래 단추로 수를 바꾸면 그림이 움직입니다.',
      ratio: (W) => (W < 480 ? 1.06 : 0.66), tall: 0.74,
      draw(k) {
        const { C, W, H, narrow: N } = k, side = N ? 0 : 150, u = Math.min((W - side) / (X * 2 + 0.6), (H - (N ? 62 : 0)) / (Y * 2 + 0.6)), gw = u * (X * 2 + 0.6), gh = u * (Y * 2 + 0.6); geo = { u, cx: gw / 2, cy: gh / 2 };
        k.rect(0, 0, gw, gh, C.light);
        for (let x = -X; x <= X; x++) k.line(sx(x), 0, sx(x), gh, x ? C.line : C.ink, x ? 1 : 2);
        for (let y = -Y; y <= Y; y++) k.line(0, sy(y), gw, sy(y), y ? C.line : C.ink, y ? 1 : 2);
        for (let x = -6; x <= 6; x += 2) k.mark(sx(x) + (x === -6 ? 4 : x === 6 ? -2 : x ? 0 : 9), gh - 9, num(x), { size: 13, fill: C.soft });
        for (let y = -4; y <= 4; y += 2) k.text(4, sy(y) - 4, num(y), { size: 13, fill: C.soft });
        k.path('M' + p.map((a) => [sx(a[0]), sy(a[1])].join()).join('L') + 'Z', C.blue, 3, { fill: 'rgba(157,191,211,.55)' });
        p.forEach((a, i) => k.dot(sx(a[0]), sy(a[1]), i === held ? 12 : 8, i === held ? C.red : C.blue, { stroke: C.light, 'stroke-width': 2 }));
        if (held >= 0) { const [x, y] = p[held]; k.line(sx(x), sy(y), sx(x), sy(0), C.red, 2, { 'stroke-dasharray': '4 5' }); k.line(sx(x), sy(y), sx(0), sy(y), C.red, 2, { 'stroke-dasharray': '4 5' }); }
        p.forEach(([x, y], i) => {
          const a = N ? (i % 4) * W / 4 : W - side + 22, b = N ? gh + 24 + Math.floor(i / 4) * 26 : 22 + i * Math.min(34, (H - 20) / 8), on = i === held, z = N ? 16 : 19;
          const t = k.text(a, b, '', { size: z, bold: on }); t.textContent = '';
          [['('], [num(x), 0], [', '], [num(y), 1], [')']].forEach(([s, ax]) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'); e.textContent = s; if (ax != null && (on || hot === ax || hot === 2)) { e.setAttribute('fill', C.red); e.setAttribute('font-weight', 700); } t.appendChild(e); });
        });
      },
      down(x, y) { const d = p.map((a) => Math.hypot(sx(a[0]) - x, sy(a[1]) - y)), i = d.indexOf(Math.min(...d)); if (d[i] > 30) { held = -1; return false; } held = i; hot = null; k.redraw(); k.say(`(${num(p[i][0])}, ${num(p[i][1])})입니다. 앞의 수는 가로, 뒤의 수는 세로입니다.`); return true; },
      move(x, y) { const a = [clamp(Math.round((x - geo.cx) / geo.u), -X, X), clamp(Math.round((geo.cy - y) / geo.u), -Y, Y)]; if (held < 0 || (a[0] === p[held][0] && a[1] === p[held][1])) return; p[held] = a; k.redraw(); k.say(`이 점은 가운데에서 ${a[0] ? (a[0] > 0 ? '오른쪽' : '왼쪽') + '으로 ' + Math.abs(a[0]) : '가로로 0'}, ${a[1] ? (a[1] > 0 ? '위' : '아래') + '로 ' + Math.abs(a[1]) : '세로로 0'}이므로 <b>(${num(a[0])}, ${num(a[1])})</b>입니다.`); },
      up() { held = -1; k.redraw(); }
    });
    k.btn('가로 수에 1 더하기', () => change(([x, y]) => [x + 1, y], 0, '점마다 앞의 수에 1을 더했더니 그림이 <b>오른쪽으로 한 칸</b> 갔습니다.'));
    k.btn('세로 수에 1 더하기', () => change(([x, y]) => [x, y + 1], 1, '점마다 뒤의 수에 1을 더했더니 그림이 <b>위로 한 칸</b> 갔습니다.'));
    k.btn('가로 수의 부호 바꾸기', () => change(([x, y]) => [-x || 0, y], 0, '앞의 수마다 부호를 바꾸었더니 <b>왼쪽과 오른쪽이 뒤집혔습니다</b>.'));
    k.btn('처음 그림', () => { p = BOAT.map((a) => [...a]); hot = null; k.redraw(); k.say('처음 그림입니다.'); });
    k.say('점 여덟 개의 자리를 수로 적었습니다. 이 수만 알면 그림을 다시 그릴 수 있습니다.');
    k.peek = () => ({ p: p.map((a) => [...a]), held, geo });
    k.start();
  };

  // 10 함수 개념: 넣은 수와 나온 수를 보고 규칙 찾기
  SIM_MAP[10] = function () {
    let a = 3, b = 2, ga = 1, gb = 0, seen = [1], last = 1, fly = null, geo = {}, solved = false;
    const f = (x) => a * x + b, mine = (x) => ga * x + gb, rule = (p, q) => `넣은 수 × ${p}` + (q ? ` + ${q}` : '');
    const fresh = () => { const o = a * 20 + b; do { a = between(2, 5); b = between(0, 9); } while (a * 20 + b === o); seen = [1]; last = 1; solved = false; };
    const feed = (x) => {
      if (fly) return; fly = { x, t: 0 };
      k.frames((dt) => {
        fly.t += dt * 1.9; if (fly.t < 1) { k.redraw(); return true; }
        fly = null; last = x; if (!seen.includes(x)) seen.push(x); k.redraw();
        const near = seen.find((q) => Math.abs(q - x) === 1);
        k.say(`${strong(x, '을/를')} 넣으니 <b>${f(x)}</b>${tail(f(x), '이/가')} 나왔습니다.` + (near != null ? ` ${near}${tail(near, '을/를')} 넣었을 때는 ${f(near)}였습니다.`.replace(/(\d)였/, (m, d) => d + tail(d, '이/가').replace('이', '이었').replace('가', '였')) : ' 바로 옆의 수도 넣어 보세요.')); return false;
      });
    };
    const fit = () => { const n = seen.filter((x) => f(x) === mine(x)).length; k.redraw(); k.say(!seen.length ? '먼저 수를 몇 개 넣어 보세요.' : n === seen.length && n > 1 ? `넣어 본 수 ${n}개가 모두 선 위에 있습니다. 규칙 확인을 누르세요.` : `넣어 본 수 ${seen.length}개 가운데 <b>${n}개</b>가 선 위에 있습니다.`); };
    const k = lab({
      todo: '수를 눌러 기계에 넣고, 나오는 수를 보고 규칙을 알아냅니다.',
      ratio: (W) => (W < 480 ? 0.97 : 0.66), tall: 0.74,
      draw(k) {
        const { C, W, H, narrow: N } = k, mw = N ? W : W * 0.44, tw = mw / 5, th = N ? 40 : 50, my = th * 2 + (N ? 14 : 26), mh = N ? 50 : 76; geo = { tw, th, mw };
        for (let i = 0; i < 10; i++) { const x = (i % 5) * tw, y = Math.floor(i / 5) * th, on = seen.includes(i); k.rect(x + 2, y + 2, tw - 4, th - 4, on ? C.ink : C.light, { stroke: C.ink, 'stroke-width': 1.5 }); k.mark(x + tw / 2, y + th / 2, i, { size: 20, bold: true, fill: on ? C.gold : C.ink }); }
        const bx = mw * 0.3, bw = mw * 0.4, m = my + mh / 2; k.line(0, m, mw, m, C.mid, 5); k.rect(bx, my, bw, mh, solved ? C.red : C.ink); k.mark(mw / 2, m, solved ? `×${a} +${b}` : '?', { size: N ? 26 : solved ? 27 : 40, bold: true, fill: C.light });
        const card = (x, v, c) => { k.rect(x - 24, m - 19, 48, 38, c, { stroke: C.ink, 'stroke-width': 1.5 }); k.mark(x, m, v, { size: 20, bold: true, fill: c === C.red ? C.light : C.ink }); };
        if (fly) { const u = fly.t; if (u < 0.45) card(24 + (bx - 24) * u / 0.45, fly.x, C.light); else if (u > 0.55) card(bx + bw + (mw - 28 - bx - bw) * (u - 0.55) / 0.45, f(fly.x), C.red); k.rect(bx, my, bw, mh, C.ink); k.mark(mw / 2, m, '?', { size: N ? 26 : 40, bold: true, fill: C.gold }); } else if (last != null) { card(26, last, C.light); card(mw - 28, f(last), C.red); }
        if (!N) { [...seen].sort((p, q) => p - q).forEach((x, i) => k.text((i % 3) * mw / 3, my + mh + 34 + Math.floor(i / 3) * 28, `${x} → ${f(x)}`, { size: 17, bold: x === last })); }
        const gx = N ? 24 : mw + 50, gy = N ? my + mh + 30 : 30, gw = W - gx - 8, gh = H - gy - 20, sx = (x) => gx + x / 9 * gw, sy = (y) => gy + gh - y / 60 * gh;
        k.text(gx - (N ? 22 : 28), gy - 11, '나온 수', { size: 13, fill: C.soft }); k.text(W, gy - 11, rule(ga, gb), { size: N ? 15 : 17, bold: true, end: true, fill: C.red });
        k.rect(gx, gy, gw, gh, C.light);
        for (let y = 0; y <= 60; y += 20) { k.line(gx, sy(y), gx + gw, sy(y), C.line, 1); k.text(gx - 5, sy(y) + 5, y, { size: 13, end: true, fill: C.soft }); }
        for (let x = 0; x < 10; x++) k.mark(sx(x), gy + gh + 11, x, { size: 13, fill: C.soft });
        const top = Math.min(9, ga ? (60 - gb) / ga : 9); k.line(sx(0), sy(gb), sx(top), sy(mine(top)), C.red, 3);
        seen.forEach((x) => { if (mine(x) <= 60) k.line(sx(x), sy(f(x)), sx(x), sy(mine(x)), C.rose, 2); k.dot(sx(x), sy(f(x)), N ? 6 : 8, C.ink); });
      },
      tap(x, y) { if (x > geo.mw || y > geo.th * 2) return; feed(clamp(Math.floor(x / geo.tw), 0, 4) + (y > geo.th ? 5 : 0)); }
    });
    const ra = k.range('곱하는 수', 0, 6, 1, ga, (v) => { ga = v; solved = false; fit(); }); k.row();
    const rb = k.range('더하는 수', 0, 10, 1, gb, (v) => { gb = v; solved = false; fit(); }); k.row();
    k.btn('규칙 확인', () => {
      if (fly) return; const bad = [...Array(10).keys()].filter((x) => f(x) !== mine(x));
      if (!bad.length) { solved = true; k.redraw(); return k.say(`맞습니다. <b>넣은 수에 ${a}${tail(a, '을/를')} 곱하고 ${b}${tail(b, '을/를')} 더합니다.</b> 이제 넣어 보지 않은 수의 답도 압니다.`); }
      const x = bad.find((q) => seen.includes(q)) ?? bad[Math.floor(bad.length / 2)]; if (!seen.includes(x)) seen.push(x); last = x; k.redraw(); k.say(`${x}${tail(x, '을/를')} 넣으면 기계에서는 ${f(x)}, 지금 정한 규칙으로는 <b>${mine(x)}</b>입니다.`);
    }, true);
    k.btn('다른 기계', () => { if (fly) return; fresh(); ga = 1; gb = 0; ra.set(1); rb.set(0); k.redraw(); k.say(`새 기계입니다. 1을 넣으니 <b>${f(1)}</b>${tail(f(1), '이/가')} 나왔습니다.`); });
    k.say('기계는 곱하고 더하는 규칙 하나로 움직입니다. 1을 넣으니 <b>5</b>가 나왔습니다.');
    k.peek = () => ({ a, b, ga, gb, seen: [...seen], solved, busy: !!fly, geo });
    k.start();
  };

  // 11 미분: 두 점 사이를 줄여 한 순간의 빠르기 구하기
  SIM_MAP[11] = function () {
    const f = (t) => 0.6 * (t - 2.5 / Math.PI * Math.sin(2 * Math.PI * t / 5)), HS = [3, 2, 1, 0.5, 0.2, 0.05, 0.01];
    let hi = 1, t = 1, trace = [], old = [], geo = {}, run = null;
    const h = () => HS[hi], slope = (a) => (f(a + h()) - f(a)) / h() * 60;
    const tell = () => { const d = f(t + h()) - f(t), s = slope(t); k.say(h() > 0.05 ? `${t.toFixed(1)}분부터 ${h()}분 동안 ${d.toFixed(2)}km를 갔습니다. 이 사이의 평균 빠르기는 <b>시속 ${s.toFixed(0)}km</b>입니다.` : `두 점이 거의 붙었습니다. ${t.toFixed(1)}분일 때의 빠르기는 <b>시속 ${s.toFixed(1)}km</b>입니다.` + (s < 1 ? ' 정류장에 서 있습니다.' : '')); };
    const go = (v) => { t = clamp(v, 0, 10 - h()); const m = t + h() / 2, last = trace[trace.length - 1]; if (last && Math.abs(last[0] - m) < 0.02) return; if (last && Math.abs(last[0] - m) < 1) for (let q = last[0] + Math.sign(m - last[0]) * 0.04; Math.abs(q - m) > 0.04; q += Math.sign(m - q) * 0.04) trace.push([q, slope(q - h() / 2)]); trace.push([m, slope(t)]); trace = trace.slice(-900); };
    const k = lab({
      todo: '버스가 간 거리 그래프입니다. 그래프를 끌어 시각을 옮기고, 두 점 사이를 줄여 봅니다.',
      ratio: (W) => (W < 480 ? 1.04 : 0.66), tall: 0.74,
      draw(k) {
        const { C, W, H, narrow: N } = k, x0 = 34, w = W - x0 - 52, y0 = 22, h1 = (H - y0 - 66) * 0.62, y2 = y0 + h1 + 44, h2 = H - y2 - 20, sx = (a) => x0 + a / 10 * w, s1 = (d) => y0 + h1 - d / 6.3 * h1, s2 = (v) => y2 + h2 - v / 78 * h2; geo = { x0, w };
        k.text(0, 14, '간 거리(km)', { size: 13, fill: C.soft }); k.rect(x0, y0, w, h1, C.light); k.text(0, y2 - 9, '빠르기(시속 km)', { size: 13, fill: C.soft }); k.rect(x0, y2, w, h2, C.light);
        for (let d = 0; d <= 6; d += 2) { k.line(x0, s1(d), x0 + w, s1(d), C.line, 1); k.text(x0 - 6, s1(d) + 5, d, { size: 13, end: true, fill: C.soft }); }
        for (let v = 0; v <= 60; v += 30) { k.line(x0, s2(v), x0 + w, s2(v), C.line, 1); k.text(x0 - 6, s2(v) + 5, v, { size: 13, end: true, fill: C.soft }); }
        for (let a = 0; a <= 10; a += 2) { const e = sx(a) - (a === 10 ? 7 : 0); k.mark(e, y0 + h1 + 12, a + '분', { size: 13, fill: C.soft }); k.mark(e, y2 + h2 + 12, a + '분', { size: 13, fill: C.soft }); }
        const u = t + h(), a = f(t), b = f(u), m = (b - a) / h(); let p = '';
        for (let i = 0; i <= 120; i++) p += (i ? 'L' : 'M') + sx(i / 12).toFixed(1) + ',' + s1(f(i / 12)).toFixed(1); k.path(p, C.ink, 3.5);
        const lo = m > 0.01 ? Math.max(0, t - a / m) : 0, up = m > 0.01 ? Math.min(10, t + (6.3 - a) / m) : 10; k.line(sx(lo), s1(a + m * (lo - t)), sx(up), s1(a + m * (up - t)), C.red, 2.5);
        if (h() >= 0.5) { k.path(`M${sx(t)},${s1(a)}H${sx(u)}V${s1(b)}`, C.blue, 2, { 'stroke-dasharray': '5 4' }); const low = s1(a) + 20 < y0 + h1, tip = s1(a) - s1(b) > 36; if (h() / 10 * w > 46) k.text(sx(t + h() * (low || !tip ? 0.5 : 0.76)), low ? s1(a) + 17 : tip ? s1(a) - 6 : s1(b) - 16, h() + '분', { size: 14, bold: true, mid: true, fill: C.blue }); if (b - a > 0.25) k.text(sx(u) + 8, (s1(a) + s1(b)) / 2 + 5, (b - a).toFixed(1) + 'km', { size: 14, bold: true, fill: C.blue }); }
        k.dot(sx(u), s1(b), 7, C.blue, { stroke: C.light, 'stroke-width': 2 }); k.dot(sx(t), s1(a), 10, C.red, { stroke: C.light, 'stroke-width': 2 });
        [[old, C.line], [trace, C.ink]].forEach(([list, c]) => { if (list.length) k.path(list.map(([q, v]) => `M${sx(q).toFixed(1)},${s2(v).toFixed(1)}h.01`).join(''), c, 4.5); });
        k.line(sx(t), s2(slope(t)), Math.max(sx(t) + 2, sx(u)), s2(slope(t)), C.red, 6);
        k.text(x0 + w, y2 - 9, '시속 ' + slope(t).toFixed(h() > 0.05 ? 0 : 1) + 'km', { size: 17, bold: true, end: true, fill: C.red });
      },
      down(x) { if (run) { run(); run = null; } go((x - geo.x0) / geo.w * 10); k.redraw(); tell(); return true; },
      move(x) { go((x - geo.x0) / geo.w * 10); k.redraw(); tell(); }
    });
    k.range('두 점 사이', 0, HS.length - 1, 1, hi, (v) => { if (run) { run(); run = null; } if (trace.length > 2) old = trace; hi = v; trace = []; go(t); k.redraw(); tell(); }, (v) => HS[v] + '분');
    k.row();
    k.btn('처음부터 끝까지', () => {
      if (run) run(); trace = []; t = 0; const step = 0.04; let c = 0;
      run = k.frames((dt) => { c += dt * 3.2; let end = false; while (!end && c >= step) { c -= step; trace.push([t + h() / 2, slope(t)]); if (t + step + h() > 10.0001) end = true; else t += step; } k.redraw(); if (!end) return true; run = null; k.say(h() > 0.05 ? `두 점 사이가 ${h()}분이면 정류장에 선 5분에도 <b>시속 ${slope(5 - h() / 2).toFixed(0)}km</b>로 나옵니다. 사이를 더 줄여 보세요.` : '순간마다 빠르기를 구했습니다. 가장 빠를 때는 <b>시속 ' + Math.max(...trace.map((q) => q[1])).toFixed(0) + 'km</b>이고, 5분에는 정류장에 섰습니다.'); return false; });
    }, true);
    k.btn('지우기', () => { trace = []; old = []; k.redraw(); tell(); });
    k.peek = () => ({ t, h: h(), slope: slope(t), trace: trace.map((a) => [...a]), busy: !!run, geo });
    go(t); k.start(); tell();
  };

  // 12 적분: 빠르기 그래프 아래의 넓이가 간 거리
  SIM_MAP[12] = function () {
    let v = [0, 50, 80, 40, 60, 90, 20], n = 6, upto = null, held = -1, geo = {};
    const at = (m) => { const i = Math.min(5, Math.floor(m / 10)); return v[i] + (v[i + 1] - v[i]) * (m / 10 - i); }, real = () => sum(v.slice(1).map((y, i) => (y + v[i]) / 2 / 6));
    const add = (c) => { let s = 0; for (let i = 0; i < c; i++) s += at(i * 60 / n) / n; return s; };
    const tell = () => { const s = add(n), r = real(), d = Math.abs(s - r); k.say(`직사각형 ${n}개의 넓이를 더하면 <b>${s.toFixed(1)}km</b>, 실제로 간 거리는 ${r.toFixed(1)}km입니다.` + (d < 0.05 ? ' 거의 같습니다.' : ` ${d.toFixed(1)}km 차이가 납니다.`) + (n < 4 && d > 1 ? ' 직사각형을 늘려 보세요.' : '')); };
    const k = lab({
      todo: '점을 끌어 빠르기를 바꾸고, 직사각형을 늘려 간 거리를 구합니다.',
      ratio: (W) => (W < 480 ? 0.96 : 0.62), tall: 0.72,
      draw(k) {
        const { C, W, H, narrow: N } = k, x0 = 34, w = W - x0 - 14, y0 = 22, gh = H - y0 - (N ? 96 : 106), sx = (m) => x0 + m / 60 * w, sy = (a) => y0 + gh - a / 100 * gh, c = upto == null ? n : upto; geo = { x0, w, y0, gh };
        k.text(0, 14, '빠르기(시속 km)', { size: 13, fill: C.soft }); k.rect(x0, y0, w, gh, C.light);
        for (let a = 0; a <= 100; a += 50) { k.line(x0, sy(a), x0 + w, sy(a), C.line, 1); k.text(x0 - 11, sy(a) + 5, a, { size: 13, end: true, fill: C.soft }); }
        for (let m = 0; m <= 60; m += 10) k.mark(sx(m) - (m === 60 ? 6 : 0), y0 + gh + 15, m + '분', { size: 13, fill: C.soft });
        for (let i = 0; i < c; i++) { const a = i * 60 / n, y = sy(at(a)); k.rect(sx(a), y, w / n, y0 + gh - y, i === c - 1 && upto != null ? C.gold : C.sky, { stroke: C.blue, 'stroke-width': n > 30 ? 0.6 : 1.3 }); }
        k.path('M' + v.map((a, i) => `${sx(i * 10)},${sy(a)}`).join('L'), C.ink, 3.5);
        v.forEach((a, i) => k.dot(sx(i * 10), sy(a), i === held ? 13 : 9, i === held ? C.red : C.ink, { stroke: C.light, 'stroke-width': 2 }));
        const y = y0 + gh + 32, bh = N ? 22 : 24, sc = (W - (N ? 190 : 230)) / 100, lx = N ? 110 : 130;
        [['직사각형의 합', add(c), C.blue], ['실제로 간 거리', real(), C.ink]].forEach(([t, d, col], i) => { const b = y + i * (bh + 8); k.text(0, b + bh / 2 + 5, t, { size: N ? 14 : 15, bold: true }); k.rect(lx, b, d * sc, bh, col); k.text(lx + d * sc + 8, b + bh / 2 + 6, d.toFixed(1) + 'km', { size: 17, bold: true }); });
      },
      down(x, y) { const i = clamp(Math.round((x - geo.x0) / geo.w * 6), 0, 6), q = geo.y0 + geo.gh - v[i] / 100 * geo.gh; if (Math.abs(q - y) > 40 || y > geo.y0 + geo.gh + 8) return false; play.halt(); upto = null; held = i; k.redraw(); return true; },
      move(x, y) { if (held < 0) return; v[held] = clamp(Math.round((geo.y0 + geo.gh - y) / geo.gh * 100), 0, 100); k.redraw(); tell(); },
      up() { held = -1; k.redraw(); }
    });
    const rn = k.range('직사각형', 1, 60, 1, n, (c) => { play.halt(); upto = null; n = c; k.redraw(); tell(); }, (c) => c + '개');
    k.row();
    const play = k.play({ one: '', auto: '하나씩 더하기', ms: () => Math.max(40, 2400 / n), step: () => {
      if (upto == null || upto >= n) upto = 0; upto++; k.redraw(); const a = at((upto - 1) * 60 / n); if (upto >= n) { upto = null; k.redraw(); tell(); return false; } k.say(`시속 ${a.toFixed(0)}km로 ${(60 / n).toFixed(n > 20 ? 1 : 0)}분을 갔다고 보면 ${(a / n).toFixed(1)}km입니다. 지금까지 <b>${add(upto).toFixed(1)}km</b>입니다.`); } });
    k.btn('두 배로 나누기', () => { play.halt(); upto = null; n = Math.min(60, n * 2); rn.set(n); k.redraw(); tell(); });
    k.btn('다른 운전', () => { play.halt(); upto = null; v = v.map((_, i) => (i ? between(1, 9) * 10 : 0)); k.redraw(); tell(); });
    k.peek = () => ({ v: [...v], n, sum: add(n), real: real(), busy: play.on, geo, upto });
    k.start(); tell();
  };

  // 13 확률: 많이 던질수록 계산한 확률에 가까워진다
  SIM_MAP[13] = function () {
    let d = 2, cnt = {}, N = 0, follow = 7, line = [], face = [3, 4], stop = null, geo = {};
    const ways = () => { let m = { 0: 1 }; for (let i = 0; i < d; i++) { const q = {}; for (const s in m) for (let j = 1; j < 7; j++) q[+s + j] = (q[+s + j] || 0) + m[s]; m = q; } return m; };
    const exp = (s) => ways()[s] / 6 ** d, got = (s) => (N ? (cnt[s] || 0) / N : 0), pc = (p) => (p * 100).toFixed(1) + '%';
    const clear = () => { if (stop) stop(); stop = null; cnt = {}; N = 0; line = []; };
    const one = () => { face = Array.from({ length: d }, () => between(1, 6)); const s = sum(face); cnt[s] = (cnt[s] || 0) + 1; N++; };
    const mark = () => line.push([N, got(follow)]);
    const tell = () => k.say(N ? `${N.toLocaleString()}번 던져 ${d > 1 ? '합이' : '눈이'} ${follow}인 것이 <b>${pc(got(follow))}</b>입니다. 계산한 확률은 ${pc(exp(follow))}입니다.` : `${d > 1 ? `두 눈의 합이`.replace('두', d === 2 ? '두' : '세') : '눈이'} ${strong(follow, '이/가')} 나올 확률은 ${6 ** d}가지 가운데 ${ways()[follow]}가지, ${pc(exp(follow))}입니다.`);
    const roll = (n) => { if (stop) stop(); let left = n; const per = Math.ceil(n / 55); stop = k.frames(() => { for (let i = 0; i < per && left; i++, left--) { one(); if (N < 60) mark(); } mark(); k.redraw(); if (left) return true; stop = null; k.redraw(); tell(); return false; }); };
    const k = lab({
      todo: '주사위를 던져 쌓아 봅니다. 막대를 누르면 그 수가 나온 비율을 따라갑니다.',
      ratio: (W) => (W < 480 ? 1.04 : 0.66), tall: 0.74,
      draw(k) {
        const { C, W, H, narrow: S } = k, key = Object.keys(ways()).map(Number), h1 = (H - 74) * 0.62, bw = W / key.length, top = Math.max(...key.map((s) => exp(s))) * 1.35, hi = Math.max(top, ...key.map(got)); geo = { bw, h1, key };
        const y1 = 30 + h1, sy = (p) => y1 - p / hi * h1;
        k.text(0, 16, N ? `${N.toLocaleString()}번 던짐` : '아직 던지지 않음', { size: 16, bold: true });
        face.forEach((n, i) => { const s = S ? 26 : 30, x = W - (d - i) * (s + 6), y = 0; k.rect(x, y, s, s, '#fffaf0', { stroke: C.ink, 'stroke-width': 1.5, rx: 4 }); const e = s * 0.27, c = x + s / 2, m = y + s / 2; ({ 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] })[n].forEach(([p, q]) => k.dot(c + p * e, m + q * e, s * 0.085, C.ink)); });
        key.forEach((s, i) => { const x = i * bw, on = s === follow; k.rect(x + 2, sy(got(s)), bw - 4, y1 - sy(got(s)), on ? C.red : C.ink); k.line(x + 2, sy(exp(s)), x + bw - 2, sy(exp(s)), C.gold, 4); k.mark(x + bw / 2, y1 + 13, s, { size: 15, bold: on, fill: on ? C.red : C.ink }); });
        k.line(0, y1, W, y1, C.ink, 1.5); k.line(W - (S ? 98 : 106), 42, W - (S ? 78 : 84), 42, C.gold, 4); k.text(W, 47, '계산한 확률', { size: 13, end: true, fill: C.soft });
        const y2 = y1 + 40, h2 = H - y2 - 18, x0 = 42, w = W - x0 - 4, e = exp(follow), my = (p) => y2 + h2 - clamp(p / (e * 2.2), 0, 1) * h2, far = Math.max(3, Math.ceil(Math.log10(Math.max(N, 1)))), mx = (n) => x0 + Math.log10(Math.max(1, n)) / far * w;
        k.rect(x0, y2, w, h2, C.light); k.line(x0, my(e), x0 + w, my(e), C.gold, 3); k.text(x0 - 4, my(e) + 5, pc(e).replace('.0%', '%'), { size: 13, end: true });
        for (let q = 0; q <= far; q++) k.text(x0 + q / far * w, H - 2, (10 ** q).toLocaleString() + '번', { size: 13, mid: q && q < far, end: q === far, fill: C.soft });
        if (line.length) k.path('M' + line.map(([n, p]) => mx(n).toFixed(1) + ',' + my(p).toFixed(1)).join('L'), C.red, 2.5); k.text(x0 + w - 6, y2 + 17, `${follow}${tail(follow, '이/가')} 나온 비율`, { size: 13, end: true, fill: C.soft });
      },
      tap(x, y) { if (y > geo.h1 + 50 || y < 30) return; follow = geo.key[clamp(Math.floor(x / geo.bw), 0, geo.key.length - 1)]; line = N ? [[N, got(follow)]] : []; k.redraw(); tell(); }
    });
    k.pick('주사위', [[1, '1개'], [2, '2개'], [3, '3개']], d, (v) => { clear(); d = v; follow = [0, 3, 7, 10][v]; face = [3, 4, 3].slice(0, v); k.redraw(); tell(); });
    k.btn('1번', () => roll(1)); k.btn('100번', () => roll(100)); k.btn('10,000번', () => roll(10000), true); k.btn('지우기', () => { clear(); k.redraw(); tell(); });
    k.peek = () => ({ d, N, cnt: { ...cnt }, exp: Object.fromEntries(Object.keys(ways()).map((s) => [s, exp(s)])), follow, busy: !!stop, line: line.length, geo });
    k.start(); tell();
  };

  // 14 통계량: 점을 옮기면 평균, 가운데값, 표준편차가 바뀐다
  SIM_MAP[14] = function () {
    const MAX = 20; let v = [2, 3, 3, 4, 5, 6, 9], held = -1, geo = {};
    const mean = (a = v) => sum(a) / a.length, mid = (a = v) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }, sd = (a = v) => { const m = mean(a); return Math.sqrt(sum(a.map((x) => (x - m) ** 2)) / a.length); };
    const num = (x) => x.toFixed(1).replace('.0', '');
    const spots = () => { const up = {}; return v.map((x) => { const j = up[x] = (up[x] || 0) + 1; return [geo.sx(x), geo.y0 - geo.r - 3 - (j - 1) * (geo.r * 2 + 2)]; }); };
    const k = lab({
      todo: '일곱 명이 한 달 동안 읽은 책입니다. 사람을 좌우로 끌어 책 수를 바꿉니다.',
      ratio: (W) => (W < 480 ? 0.92 : 0.6), tall: 0.68,
      draw(k) {
        const { C, W, H, narrow: N } = k, x0 = N ? 12 : 20, w = W - x0 * 2, sx = (x) => x0 + x / MAX * w, r = N ? 11 : 15, y0 = H * (N ? 0.52 : 0.56), m = mean(), s = sd(), c = mid(); geo = { sx, r, y0, w, x0 };
        k.rect(sx(Math.max(0, m - s)), 24, sx(Math.min(MAX, m + s)) - sx(Math.max(0, m - s)), y0 - 24, C.gold, { opacity: 0.32 });
        k.line(sx(c), 30, sx(c), y0, C.blue, 2.5, { 'stroke-dasharray': '6 5' }); k.line(sx(m), 30, sx(m), y0, C.red, 2.5);
        k.line(sx(0), y0, sx(MAX), y0, C.ink, 5); spots().forEach(([x, y], i) => { k.dot(x, y, r, i === held ? C.red : C.ink); k.mark(x, y, v[i], { size: N ? 13 : 15, bold: true, fill: C.light }); });
        for (let x = 0; x <= MAX; x += 5) { k.line(sx(x), y0, sx(x), y0 + 8, C.ink, 2); k.mark(sx(x), y0 + 34, x + '권', { size: 13, fill: C.soft }); }
        k.tri(sx(m), y0 + 14, 12, C.red);
        const yb = y0 + 54, cw = W / 3, box = H - yb; [['평균', num(m) + '권', C.red, '더해서 나눈 값'], ['가운데값', num(c) + '권', C.blue, '줄 세워 가운데'], ['표준편차', s.toFixed(1) + '권', '#7a5a0c', '흩어진 정도']].forEach(([t, q, col, e], i) => { const x = i * cw; k.line(x, yb, x + cw - 12, yb, col, 4); k.text(x, yb + 22, t, { size: 15, bold: true }); k.text(x, yb + (N ? 52 : 58), q, { size: N ? 24 : 30, bold: true, fill: col }); if (box > 78) k.text(x, yb + (N ? 72 : 82), e, { size: 13, fill: C.soft }); });
      },
      down(x, y) { const p = spots(), d = p.map((a) => Math.hypot(a[0] - x, a[1] - y)), i = d.indexOf(Math.min(...d)); if (d[i] > 34) return false; held = i; k.redraw(); return true; },
      move(x) { const n = clamp(Math.round((x - geo.x0) / geo.w * MAX), 0, MAX); if (held < 0 || n === v[held]) return; const a = mean(), b = mid(); v[held] = n; k.redraw(); k.say(`평균은 ${num(a)}에서 <b>${num(mean())}</b>${tail(num(mean()), '으로/로')}, 가운데값은 ` + (b === mid() ? `${num(b)}${tail(num(b), '으로/로')} 그대로입니다.` : `${num(b)}에서 <b>${num(mid())}</b>${tail(num(mid()), '으로/로')} 바뀌었습니다.`)); },
      up() { held = -1; k.redraw(); }
    });
    const set = (n, t) => {
      const now = () => [['평균은', num(mean())], ['가운데값은', num(mid())], ['표준편차는', num(sd())]], a = now(); v = n; const b = now(), on = b.filter((q, i) => q[1] !== a[i][1]), off = b.filter((q, i) => q[1] === a[i][1]); k.redraw();
      k.say(t + ' ' + (on.length ? on.map((q) => `${q[0]} ${a[b.indexOf(q)][1]}에서 <b>${q[1]}</b>${tail(q[1], '으로/로')}`).join(', ') + ' 바뀌었습니다.' : '') + (on.length ? off.map((q) => ` ${q[0]} ${q[1]} 그대로입니다.`).join('') : ''));
    };
    k.btn('한 명이 20권', () => { const i = v.indexOf(Math.max(...v)); set(v.map((x, j) => (j === i ? 20 : x)), '가장 많이 읽은 사람이 20권을 읽었습니다.'); }, true);
    k.btn('모두 비슷하게', () => set([4, 4, 5, 5, 5, 6, 6], '모두 비슷하게 읽었습니다.'));
    k.btn('둘로 나뉘게', () => set([1, 1, 2, 2, 11, 12, 12], '적게 읽은 사람과 많이 읽은 사람으로 나뉩니다.'));
    k.btn('처음대로', () => set([2, 3, 3, 4, 5, 6, 9], '처음 자료입니다.'));
    k.say('노란 띠는 평균에서 표준편차만큼 떨어진 곳까지입니다.');
    k.peek = () => ({ v: [...v], mean: mean(), mid: mid(), sd: sd(), spots: spots(), sx: [geo.x0, geo.w] });
    k.start();
  };

  // 15 선형대수: 두 화살표가 가는 곳을 정하면 그림 전체가 따라 움직인다
  SIM_MAP[15] = function () {
    const SHAPE = [[0, 2], [2, 2], [2, 0], [1.4, 0], [1.4, 1.4], [0, 1.4]], R = 3.4; let m = [1, 0, 0, 1], held = -1, geo = {}, busy = null;   // m = [a, b, c, d]: (1,0)은 (a,c)로, (0,1)은 (b,d)로
    const mul = (p, q) => [p[0] * q[0] + p[1] * q[2], p[0] * q[1] + p[1] * q[3], p[2] * q[0] + p[3] * q[2], p[2] * q[1] + p[3] * q[3]], at = (x, y, t = m) => [t[0] * x + t[1] * y, t[2] * x + t[3] * y], det = () => m[0] * m[3] - m[1] * m[2];
    const num = (x) => (Math.abs(x) < 0.005 ? 0 : +x.toFixed(2)).toString().replace('-', '−'), sx = (x) => geo.cx + x * geo.u, sy = (y) => geo.cy - y * geo.u;
    let flat = false;
    const tell = (t) => { const d = det(), was = flat; flat = Math.abs(d) < 0.005; k.say((t || '') + (flat ? was ? '한 번 납작해진 그림이라 <b>넓이는 그대로 0</b>입니다.' : '그림이 납작해져 <b>넓이가 0</b>입니다. 무엇을 눌러도 되돌릴 수 없고 처음으로만 돌아갑니다.' : `그림의 넓이가 처음의 <b>${num(Math.abs(d))}배</b>입니다.` + (d < 0 ? ' 거울에 비친 것처럼 뒤집혔습니다.' : ''))); };
    const turn = (make, t) => {
      if (busy) return; const from = m, to = mul(make(1), from); if (to.some((x) => Math.abs(x) > 3.05)) return k.say('더 커지면 그림이 밖으로 나갑니다. 처음으로를 눌러 보세요.');
      let u = 0; busy = k.frames((dt) => { u = Math.min(1, u + dt * 2.2); m = u < 1 ? mul(make(u), from) : to; k.redraw(); if (u < 1) return true; busy = null; tell(t); return false; });
    };
    const k = lab({
      todo: '빨간 화살표와 파란 화살표의 끝을 끌면 그림과 모눈이 함께 바뀝니다.',
      ratio: (W) => (W < 480 ? 1.06 : 0.66), tall: 0.74,
      draw(k) {
        const { C, W, H, narrow: N } = k, side = N ? 0 : 196, foot = N ? 84 : 0, gw = W - side, gh = H - foot, u = Math.min(gw, gh) / (R * 2); geo = { cx: gw / 2, cy: gh / 2, u, gw, gh };
        const id = 'g15', clip = k.put('clipPath', { id }); k.put('rect', { x: 0, y: 0, width: gw, height: gh }, clip); k.rect(0, 0, gw, gh, C.light);
        const g = k.put('g', { 'clip-path': `url(#${id})` }), L = (a, b, col, w) => k.put('line', { x1: sx(a[0]), y1: sy(a[1]), x2: sx(b[0]), y2: sy(b[1]), stroke: col, 'stroke-width': w }, g), far = 9;
        for (let i = -far; i <= far; i++) { L(at(i, -far), at(i, far), i ? C.line : C.mid, i ? 1 : 2); L(at(-far, i), at(far, i), i ? C.line : C.mid, i ? 1 : 2); }
        k.put('path', { d: 'M' + SHAPE.map((p) => [sx(p[0]), sy(p[1])].join()).join('L') + 'Z', fill: 'none', stroke: C.mid, 'stroke-width': 2, 'stroke-dasharray': '5 5' }, g);
        k.put('path', { d: 'M' + SHAPE.map((p) => at(...p)).map((p) => [sx(p[0]), sy(p[1])].join()).join('L') + 'Z', fill: C.ink, opacity: 0.82, stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' }, g);
        [[0, 2, C.red], [1, 3, C.blue]].forEach(([a, b, col], i) => { const x = sx(m[a]), y = sy(m[b]); if (Math.hypot(m[a], m[b]) > 0.15) k.arrow(sx(0), sy(0), x, y, col, 5, 17); k.dot(x, y, i === held ? 16 : 12, col, { opacity: 0.35 }); });
        const mx = N ? 0 : gw + 22, my = N ? gh + 12 : 6, cell = N ? 62 : 74, rh = N ? 32 : 44;
        k.path(`M${mx + 8},${my}h-8v${rh * 2}h8M${mx + cell * 2},${my}h8v${rh * 2}h-8`, C.ink, 2.5);
        m.forEach((v, i) => k.mark(mx + 4 + (i % 2 + 0.5) * cell, my + (Math.floor(i / 2) + 0.5) * rh, num(v), { size: N ? 18 : 22, bold: true, fill: i % 2 ? C.blue : C.red }));
        const p = [2, 2], q = at(...p), tx = N ? cell * 2 + 30 : mx, ty = N ? gh + 26 : my + rh * 2 + 38;
        k.text(tx, ty, '넓이 ' + num(Math.abs(det())) + '배', { size: N ? 17 : 20, bold: true }); k.text(tx, ty + (N ? 24 : 40), '모서리 (2, 2)는', { size: N ? 14 : 16 }); if (!N) { k.text(tx, ty + 66, `2 × (${num(m[0])}, ${num(m[2])})`, { size: 16, fill: C.red, bold: true }); k.text(tx, ty + 92, `+ 2 × (${num(m[1])}, ${num(m[3])})`, { size: 16, fill: C.blue, bold: true }); }
        k.text(tx, ty + (N ? 48 : 118), `${N ? '' : '= '}(${num(q[0])}, ${num(q[1])})${N ? '로 갑니다' : ''}`, { size: N ? 15 : 17, bold: true });
      },
      down(x, y) { const d = [[m[0], m[2]], [m[1], m[3]]].map(([a, b]) => Math.hypot(sx(a) - x, sy(b) - y)), i = d[0] < d[1] ? 0 : 1; if (busy || d[i] > 42) return false; held = i; k.redraw(); return true; },
      move(x, y) { if (held < 0) return; const s = (v) => clamp(Math.round(v * 10) / 10, -3, 3), a = s((x - geo.cx) / geo.u), b = s((geo.cy - y) / geo.u); if (held) { m = [m[0], a, m[2], b]; } else m = [a, m[1], b, m[3]]; k.redraw(); tell(); },
      up() { held = -1; k.redraw(); }
    });
    const rad = Math.PI / 4;
    k.btn('돌리기', () => turn((u) => [Math.cos(rad * u), -Math.sin(rad * u), Math.sin(rad * u), Math.cos(rad * u)], '45도 돌렸습니다. '), true);
    k.btn('뒤집기', () => turn((u) => [1 - 2 * u, 0, 0, 1], '좌우를 뒤집었습니다. ')); k.btn('밀기', () => turn((u) => [1, 0.5 * u, 0, 1], '위쪽을 옆으로 밀었습니다. ')); k.btn('키우기', () => turn((u) => [1 + 0.5 * u, 0, 0, 1 + 0.5 * u], '가로세로를 1.5배로 키웠습니다. ')); k.btn('누르기', () => turn((u) => [1, 0, 0, 1 - u], '')); k.btn('처음으로', () => { if (busy) return; m = [1, 0, 0, 1]; k.redraw(); tell('처음 그림입니다. '); });
    k.say("수 네 개로 그림의 모든 점이 갈 자리가 정해집니다.");
    k.peek = () => ({ m: [...m], det: det(), busy: !!busy, geo: { ...geo }, shape: SHAPE.map((p) => at(...p)) });
    k.start();
  };

  // 16 그래프 이론: 다리를 한 번씩만 건너 모두 건널 수 있을까
  SIM_MAP[16] = function () {
    const LAND = ['북쪽', '섬', '동쪽', '남쪽'], ALL = [[0, 1], [0, 1], [1, 3], [1, 3], [0, 2], [2, 3], [1, 2], [0, 2], [1, 3]];
    let n = 7, at = null, path = [], view = 'map', start = null, busy = null, geo = {}, found = null, trys = null;
    const E = () => ALL.slice(0, n), deg = (v, used = []) => E().filter((e, i) => !used.includes(i) && e.includes(v)).length, other = (i, v) => (ALL[i][0] === v ? ALL[i][1] : ALL[i][0]);
    // 막힐 때까지 걷는 길을 모두 세고, 다리를 다 건너는 길을 찾는다
    const every = () => { let all = 0, full = 0, one = null; const walk = (v, used, s) => { let more = false; for (let i = 0; i < n; i++) if (!used.includes(i) && ALL[i].includes(v)) { more = true; used.push(i); walk(other(i, v), used, s); used.pop(); } if (!more) { all++; if (used.length === n) { full++; if (!one) one = [s, [...used]]; } } }; for (let s = 0; s < 4; s++) walk(s, [], s); return { all, full, one }; };
    const spot = (v) => (view === 'map' ? [[0.5, 0.09], [0.27, 0.5], [0.83, 0.5], [0.5, 0.91]] : [[0.42, 0.12], [0.2, 0.5], [0.78, 0.5], [0.42, 0.88]])[v].map((a, i) => a * (i ? geo.h : geo.w));
    const bridge = (i) => { const { w, h } = geo; if (view === 'map') { const V = (x, a, b) => [[x * w, a * h], [x * w, a * h], [x * w, b * h], [x * w, b * h]]; return [V(0.17, 0.17, 0.36), V(0.37, 0.17, 0.36), V(0.17, 0.64, 0.83), V(0.37, 0.64, 0.83), V(0.88, 0.17, 0.34), V(0.88, 0.66, 0.83), [[0.47 * w, 0.5 * h], [0.47 * w, 0.5 * h], [0.67 * w, 0.5 * h], [0.67 * w, 0.5 * h]], V(0.74, 0.17, 0.34), V(0.27, 0.66, 0.83)][i]; }
      const [a, b] = ALL[i].map(spot), bend = [0.16, -0.16, -0.16, 0.16, n > 7 ? 0.12 : 0, 0, 0, -0.12, 0][i], dx = b[0] - a[0], dy = b[1] - a[1], c = [a[0] + dx / 2 + dy * bend * 1.3, a[1] + dy / 2 - dx * bend * 1.3]; return [a, c, c, b]; };
    const cut = (i, t) => { const [a, b, c, d] = bridge(i), u = 1 - t; return [0, 1].map((j) => u * u * u * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c[j] + t * t * t * d[j]); };
    const end = () => { const odd = [0, 1, 2, 3].filter((v) => deg(v) % 2); if (path.length === n) { found = [start, [...path]]; return k.say(`다리 ${n}개를 <b>한 번씩만 건너 모두</b> 건넜습니다.`); } const free = deg(at, path); k.say(free ? `${LAND[at]}에 왔습니다. 건넌 다리는 ${path.length}개입니다.` : `${LAND[at]}에는 건널 다리가 더 없습니다. <b>${n - path.length}개</b>를 건너지 못했습니다.` + (odd.length > 2 ? '' : ' 되돌려서 다시 해 보세요.')); };
    const cross = (i) => { if (at === null) { at = start = ALL[i][0]; } if (path.includes(i)) return k.say('이미 건넌 다리입니다.'); if (!ALL[i].includes(at)) return k.say(`지금 있는 ${LAND[at]}과 이어지지 않은 다리입니다.`); at = other(i, at); path.push(i); k.redraw(); end(); };
    const clear = () => { if (busy) busy(); busy = null; at = start = null; path = []; trys = null; };
    const k = lab({
      todo: '출발할 땅을 누른 다음 다리를 눌러 건넙니다. 한 번 건넌 다리는 다시 건널 수 없습니다.',
      ratio: (W) => (W < 480 ? 0.94 : 0.64), tall: 0.74,
      draw(k) {
        const { C, W, H, narrow: N } = k, h = H, map = view === 'map'; geo = { w: W, h };
        if (map) { const g = '#c9cf9a'; k.rect(0, 0, W, h, C.sky); k.rect(0, 0, W, h * 0.18, g); k.rect(0, h * 0.82, W, h * 0.18, g); k.put('ellipse', { cx: W * 0.27, cy: h * 0.5, rx: W * 0.21, ry: h * 0.17, fill: g }); k.path(`M${W},${h * 0.33}H${W * 0.74}Q${W * 0.66},${h * 0.34},${W * 0.66},${h * 0.5}Q${W * 0.66},${h * 0.66},${W * 0.74},${h * 0.67}H${W}Z`, null, 0, { fill: g }); } else k.rect(0, 0, W, h, C.light);
        E().forEach((_, i) => {
          const [a, b, c, d] = bridge(i), s = `M${a}C${b},${c},${d}`, j = path.indexOf(i), t = map ? (N ? 20 : 26) : 7; if (map) { k.path(s, C.soft, t + 5, { 'stroke-linecap': 'butt' }); k.path(s, j < 0 ? C.light : C.red, t, { 'stroke-linecap': 'butt' }); } else k.path(s, j < 0 ? C.ink : C.red, t);
          if (j >= 0) { const [x, y] = cut(i, 0.5); if (!map) k.dot(x, y, 13, C.red); k.mark(x, y, j + 1, { size: 15, bold: true, fill: C.light }); }
        });
        LAND.forEach((t, v) => { const [x, y] = spot(v), on = v === at, odd = deg(v) % 2; if (!map) k.dot(x, y, N ? 24 : 30, on ? C.red : C.ink); if (map && on) k.dot(x, y, N ? 17 : 22, C.red);
          if (map) { k.mark(x + (on ? (N ? 40 : 50) : 0), y, t, { size: 16, bold: true }); } else { k.mark(x, y, deg(v), { size: 20, bold: true, fill: C.light }); const side = N && (v === 1 || v === 2); k.text(side ? (v === 1 ? 6 : W - 6) : x + (v === 1 ? -40 : N ? 32 : 40), y + (side ? -36 : 5), `${t}, ${odd ? '홀수' : '짝수'}`, { size: 15, bold: true, end: v === 1 ? !N : side, fill: odd ? C.red : C.ink }); } });
      },
      tap(x, y) {
        if (busy) return; let best = [99, -1]; E().forEach((_, i) => { for (let t = 0.12; t < 0.9; t += 0.07) { const [a, b] = cut(i, t), d = Math.hypot(a - x, b - y); if (d < best[0]) best = [d, i]; } });
        if (best[0] < (k.narrow ? 20 : 26)) return cross(best[1]);
        const d = LAND.map((_, v) => { const s = spot(v); return Math.hypot(s[0] - x, s[1] - y); }); let v = d.indexOf(Math.min(...d)); if (view === 'map') { const p = y / geo.h, q = x / geo.w; v = p < 0.2 ? 0 : p > 0.8 ? 3 : q < 0.5 ? 1 : 2; } else if (d[v] > 46) return;
        if (path.length) return k.say('다리를 눌러 건너세요. 처음부터를 누르면 출발할 땅을 다시 고릅니다.'); at = start = v; k.redraw(); k.say(`<b>${LAND[v]}</b>에서 출발합니다. 이어진 다리는 ${deg(v)}개입니다.`);
      }
    });
    k.pick('보기', [['map', '지도'], ['dot', '점과 선']], view, (v) => { view = v; k.redraw(); if (v === 'dot') { const o = [0, 1, 2, 3].filter((q) => deg(q) % 2).length; k.say(`점 안의 수는 이어진 다리 수입니다. 홀수인 점이 <b>${o}개</b>` + (o > 2 ? '입니다. 홀수면 출발이나 도착이 되어야 하니 둘보다 많으면 다 건널 수 없습니다.' : o ? '라, 하나에서 출발해 다른 하나에서 끝내면 됩니다.' : '라, 어디서 출발해도 다 건널 수 있습니다.')); } else k.say('다리와 땅이 있는 지도입니다.'); });
    k.pick('다리 수', [[7, '다리 7개'], [8, '8개'], [9, '9개']], n, (v) => { clear(); n = v; k.redraw(); const o = [0, 1, 2, 3].filter((q) => deg(q) % 2); k.say(v === 7 ? '쾨니히스베르크에 있던 다리 일곱 개입니다.' : o.length ? `다리를 하나 더 놓아 홀수인 땅이 ${o.map((q) => LAND[q]).join('과 ')} 둘로 줄었습니다.` : '다리를 둘 더 놓아 모든 땅에 이어진 다리가 짝수입니다.'); });
    k.row();
    k.btn('한 번 되돌리기', () => { if (busy || !path.length) return; at = other(path.pop(), at); k.redraw(); k.say(`${strong(LAND[at], '으로/로')} 돌아왔습니다.`); });
    k.btn('처음부터', () => { clear(); k.redraw(); k.say('출발할 땅을 누르세요.'); });
    k.btn('컴퓨터가 모두 해 보기', () => {
      clear(); const r = every(); trys = r; if (!r.one) { k.redraw(); return k.say(`네 곳에서 출발하는 길 <b>${r.all.toLocaleString()}가지</b>를 모두 해 보았습니다. 다리 ${n}개를 다 건너는 길은 <b>없습니다</b>.`); }
      at = start = r.one[0]; let i = 0; k.redraw(); k.say(`길 ${r.all.toLocaleString()}가지 가운데 <b>${r.full.toLocaleString()}가지</b>가 다리를 모두 건넙니다. ${LAND[start]}에서 출발하는 길 하나를 보여 줍니다.`);
      busy = k.every(520, () => { const e = r.one[1][i++]; at = other(e, at); path.push(e); k.redraw(); if (i === n) { busy(); busy = null; } });
    }, true);
    k.say('1736년에 오일러가 푼 문제입니다. 다리 일곱 개를 한 번씩만 건너 모두 건너 보세요.');
    k.peek = () => ({ n, at, start, path: [...path], busy: !!busy, trys, deg: [0, 1, 2, 3].map((v) => deg(v)), E: E(), spot: [0, 1, 2, 3].map(spot), mid: E().map((_, i) => cut(i, 0.5)) });
    k.start();
  };

  // 17 정보이론: 대답 하나로 얼마나 많은 카드를 뺄 수 있나
  SIM_MAP[17] = function () {
    let hide, live, pickd, log, geo = {}, done = false;
    const fresh = () => { hide = between(0, 15); live = Array(16).fill(true); pickd = new Set(); log = []; done = false; }, left = () => live.filter(Boolean).length, H = (p) => (p <= 0 || p >= 1 ? 0 : -p * Math.log2(p) - (1 - p) * Math.log2(1 - p)), two = (x) => x.toFixed(2).replace(/\.?0+$/, '');
    const SH = ['원', '세모', '네모', '별'], chosen = () => [...pickd].filter((i) => live[i]).length;
    const shape = (x, y, r, s, c) => { if (s === 0) k.dot(x, y, r, c); if (s === 1) k.tri(x, y + r * 0.1, r * 1.15, c); if (s === 2) k.rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, c); if (s === 3) k.path('M' + Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r * 1.16; return `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)}`; }).join('L') + 'Z', null, 0, { fill: c }); };
    const tell = () => { const n = left(), c = chosen(); k.say(c ? `${n}장 가운데 ${c}장을 골랐습니다. 물어보면 평균 <b>${two(H(c / n))}비트</b>를 얻습니다.` + (c === n ? ' 모두 고르면 대답을 들으나 마나입니다.' : '') : '질문에 넣을 카드를 누르세요.'); };
    const ask = () => {
      const n = left(), c = chosen(); if (done) { fresh(); k.redraw(); return k.say('새 카드를 숨겼습니다.'); } if (!c) return k.say('질문에 넣을 카드를 먼저 누르세요.');
      const yes = pickd.has(hide); live = live.map((v, i) => v && pickd.has(i) === yes); const m = left(), b = Math.log2(n / m); log.push([c, n, yes, b]); pickd = new Set(); done = m === 1; k.redraw();
      k.say(`<b>${yes ? '네' : '아니요'}.</b> ${n}장이 ${m}장으로 줄어 <b>${two(b)}비트</b>를 얻었습니다.` + (done ? ` 질문 ${log.length}번에 모두 ${two(sum(log.map((q) => q[3])))}비트를 얻어 카드를 찾았습니다.` : ''));
    };
    const k = lab({
      todo: '카드 한 장을 숨겼습니다. 질문에 넣을 카드를 누르고 그 안에 있는지 물어봅니다.',
      ratio: (W) => (W < 480 ? 1.06 : 0.66), tall: 0.74,
      draw(k) {
        const { C, W, H: hh, narrow: N } = k, cols = N ? 4 : 8, rows = 16 / cols, foot = N ? 104 : 150, cw = W / cols, ch = (hh - foot) / rows, col = [C.ink, C.red, C.blue, '#bd8710']; geo = { cols, cw, ch };
        for (let i = 0; i < 16; i++) { const x = (i % cols) * cw, y = Math.floor(i / cols) * ch, on = pickd.has(i) && live[i], s = i % 4, c = Math.floor(i / 4); k.rect(x + 3, y + 3, cw - 6, ch - 6, !live[i] ? 'none' : done ? C.gold : C.light, { stroke: on ? C.red : live[i] ? C.ink : C.line, 'stroke-width': on ? 5 : 1.5 }); if (live[i]) shape(x + cw / 2, y + ch / 2, Math.min(cw, ch) * 0.23, s, done && c === 3 ? C.ink : col[c]); }
        const y = hh - foot + 20, got = sum(log.map((q) => q[3])), bx = 0, bw = W, bh = N ? 30 : 40; k.text(0, y, '얻은 정보', { size: 15, bold: true }); k.text(W, y, `${two(got)} / 4비트`, { size: 15, bold: true, end: true });
        k.rect(bx, y + 9, bw, bh, 'none', { stroke: C.ink, 'stroke-width': 1.5 }); let x = bx; log.forEach((q, i) => { const w = q[3] / 4 * bw; k.rect(x, y + 9, w, bh, i % 2 ? C.sky : C.blue, { stroke: C.light, 'stroke-width': 1 }); if (w > 30) k.mark(x + w / 2, y + 9 + bh / 2, two(q[3]), { size: 15, bold: true, fill: i % 2 ? C.ink : C.light }); x += w; }); for (let i = 1; i < 4; i++) k.line(i * bw / 4, y + 9 + bh, i * bw / 4, y + 15 + bh, C.ink, 1.5);
        const c = chosen(), n = left(); if (c && !done) { k.text(0, y + bh + 34, `네 ${c}/${n}`, { size: 15, bold: true }); k.text(W, y + bh + 34, `아니요 ${n - c}/${n}`, { size: 15, bold: true, end: true }); const a = N ? 72 : 90, w = W - a - (N ? 100 : 120); k.rect(a, y + bh + 22, w * c / n, 16, C.red); k.rect(a + w * c / n, y + bh + 22, w * (1 - c / n), 16, C.mid); if (!N) k.text(0, y + bh + 62, `네라고 하면 ${two(Math.log2(n / c))}비트` + (c < n ? `, 아니요라고 하면 ${two(Math.log2(n / (n - c)))}비트를 얻습니다.` : ''), { size: 15 }); }
      },
      tap(x, y) { const i = Math.floor(y / geo.ch) * geo.cols + clamp(Math.floor(x / geo.cw), 0, geo.cols - 1); if (i > 15 || done) return; if (!live[i]) return k.say('이미 빠진 카드입니다.'); if (pickd.has(i)) pickd.delete(i); else pickd.add(i); k.redraw(); tell(); }
    });
    k.btn('이 가운데 있나요?', ask, true);
    k.btn('절반 고르기', () => { if (done) return; const on = live.map((v, i) => (v ? i : -1)).filter((i) => i >= 0); pickd = new Set(on.slice(0, Math.floor(on.length / 2))); k.redraw(); tell(); });
    k.btn('한 장만 고르기', () => { if (done) return; pickd = new Set([live.indexOf(true)]); k.redraw(); tell(); });
    k.btn('새로 숨기기', () => { fresh(); k.redraw(); k.say('새 카드를 숨겼습니다.'); });
    fresh(); k.say('카드가 열여섯 장이면 어느 것인지 알아내는 데 4비트가 필요합니다.');
    k.peek = () => ({ hide, live: [...live], pick: [...pickd], log: log.map((q) => [...q]), done, geo: { ...geo } });
    k.start();
  };
})();
