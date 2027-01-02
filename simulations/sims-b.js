// B 기계로 하는 계산
(function () {
  const { rng, shuffle, josa, clamp } = simTool, strong = (w, p) => simTool.strong(w, p);
  const sum = (a) => a.reduce((x, y) => x + y, 0), pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  const between = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1)), tail = (w, p) => josa(w, p).slice(String(w).length);
  const num = (v) => v.toLocaleString('ko-KR');

  // 18 주판: 위 알 하나는 5, 아래 알 하나는 1
  SIM_MAP[18] = function () {
    const UNIT = ['만', '천', '백', '십', '일'];
    let d = [0, 0, 0, 0, 0], ask = { a: 386, b: 47, step: 0 }, ys = null, run = null, show = null, hot = -1, geo;
    const val = () => d.reduce((v, x) => v * 10 + x, 0), digits = (n) => String(n).padStart(5, '0').split('').map(Number);
    const how = (x) => (x === 0 ? '모두 떼어 0' : x < 5 ? `1짜리 ${x}개` : x === 5 ? '5짜리 하나' : `5짜리 하나와 1짜리 ${x - 5}개`);
    const goal = () => d.map((x, c) => { const u = x > 4 ? 1 : 0, o = x % 5; return [geo.top + geo.s * (u + 0.5), ...[0, 1, 2, 3].map((i) => geo.beam + geo.bar + geo.s * ((i < o ? i : i + 1) + 0.5))]; });
    const glide = () => { if (run) return; run = k.frames((dt) => { const g = goal(); let far = 0; ys = ys.map((col, c) => col.map((y, i) => { const q = g[c][i] - y; far = Math.max(far, Math.abs(q)); return Math.abs(q) < 0.6 ? g[c][i] : y + q * Math.min(1, dt * 16); })); k.redraw(); if (far < 0.6) { run = null; return false; } }); };
    const check = (msg) => {
      const { a, b, step } = ask;
      if (step === 0 && val() === a) { ask.step = 1; k.redraw(); return k.say(`맞습니다. ${a}입니다. 이제 여기에 <b>${strong(b, '을/를')} 더해</b> 보세요.`); }
      if (step === 1 && val() === a + b) { ask.step = 2; k.redraw(); return k.say(`맞습니다. ${a} + ${b} = <b>${a + b}</b>입니다. 답이 주판 위에 그대로 놓여 있습니다.`); }
      k.say(msg);
    };
    const k = lab({
      todo: '구슬을 눌러 수를 놓습니다. 가운데 막대에 붙은 구슬만 셉니다.',
      ratio: (W) => (W < 480 ? 1.02 : 0.68), tall: 0.74,
      size(k) { const N = k.narrow, s = (k.H - 34 - 44 - 30) / 7; geo = { s, top: 46, bar: 10, beam: 46 + 2 * s, cw: k.W / 5 }; ys = goal(); },
      draw(k) {
        const { C, W, H, narrow: N } = k, { s, top, bar, beam, cw } = geo, end = beam + bar + s * 5;
        k.text(2, 18, ask.step === 0 ? `놓을 수 ${ask.a}` : ask.step === 1 ? `${ask.a} + ${ask.b}` : `${ask.a} + ${ask.b} = ${ask.a + ask.b}`, { size: 17, bold: true, fill: C.red }); k.text(W - 2, 18, `지금 놓은 수 ${num(val())}`, { size: 16, bold: true, end: true });
        k.rect(0, top - 12, W, end - top + 24, C.hole); k.rect(8, top - 4, W - 16, end - top + 8, C.light);
        for (let c = 0; c < 5; c++) k.rect(cw * (c + 0.5) - 3, top - 4, 6, end - top + 8, C.mid);
        k.rect(8, beam, W - 16, bar, C.hole); for (let c = 0; c < 5; c++) k.dot(cw * (c + 0.5), beam + bar / 2, 2.4, C.light);
        ys.forEach((col, c) => col.forEach((y, i) => {
          const on = i ? i - 1 < d[c] % 5 : d[c] > 4, x = cw * (c + 0.5), a = Math.min(cw * 0.42, s * 1.15), h = s * 0.46;
          k.path(`M${x - a},${y}L${x - a * 0.42},${y - h}H${x + a * 0.42}L${x + a},${y}L${x + a * 0.42},${y + h}H${x - a * 0.42}Z`, C.light, 1.5, { fill: on ? C.red : '#7a5b33' });
          k.line(x - a, y, x + a, y, on ? C.rose : C.mid, 1);
        }));
        d.forEach((x, c) => k.mark(cw * (c + 0.5), end + 12 + (H - end - 12) / 2, x, { size: N ? 22 : 26, bold: true, fill: c === hot ? C.red : val() < 10 ** (4 - c) && c < 4 ? C.dim : C.ink }));
      },
      tap(x, y) {
        if (show) return;
        const c = clamp(Math.floor(x / geo.cw), 0, 4), { top, s, beam, bar } = geo; let u = d[c] > 4 ? 1 : 0, o = d[c] % 5;
        if (y < top - 12) return;
        if (y < beam + bar / 2) u = 1 - u; else { let best = 0; ys[c].slice(1).forEach((q, i) => { if (Math.abs(q - y) < Math.abs(ys[c][best + 1] - y)) best = i; }); o = best < o ? best : best + 1; }
        d[c] = u * 5 + o; hot = c; glide(); check(`${UNIT[c]}의 자리는 ${how(d[c])}${d[c] ? `라서 <b>${d[c]}</b>입니다.` : '입니다.'} 지금 놓은 수는 ${num(val())}입니다.`);
      }
    });
    k.btn('더하는 차례 보기', () => {
      if (show) return;
      const { a, b } = ask, B = digits(b), list = []; d = digits(a); ask.step = 1; hot = -1; glide(); k.say(`${strong(a, '을/를')} 놓고 ${strong(b, '을/를')} 더합니다.`);
      B.forEach((q, c) => { if (q) list.push([c, q]); });
      const next = () => {
        const it = list.shift(); if (!it) { show = null; ask.step = 2; hot = -1; k.redraw(); return k.say(`${a} + ${b} = <b>${val()}</b>입니다. 높은 자리부터 더했습니다.`); }
        const [c, q] = it, was = d[c]; hot = c;
        if (was + q < 10) { d[c] += q; k.say(`${UNIT[c]}의 자리 ${was}에 ${strong(q, '을/를')} 더해 ${d[c]}${tail(d[c], '을/를')} 놓습니다.`); } else { let j = c - 1; d[c] = was + q - 10; while (d[j] === 9) d[j--] = 0; d[j]++; k.say(`${UNIT[c]}의 자리 ${was}에 ${q}${tail(q, '을/를')} 더하면 ${was + q === 10 ? '10이 됩니다' : '10이 넘습니다'}. <b>${UNIT[c - 1]}의 자리에 1을 올리고</b> ${10 - q}${tail(10 - q, '을/를')} 뺍니다.`); }
        glide(); show = k.after(2100, next);
      };
      show = k.after(1300, next);
    }, true);
    k.btn('다른 수', () => { if (show) return; ask = { a: between(112, 888), b: between(13, 99), step: 0 }; d = [0, 0, 0, 0, 0]; hot = -1; glide(); k.say(`<b>${ask.a}</b>${tail(ask.a, '을/를')} 놓아 보세요. 위 구슬 하나는 5, 아래 구슬 하나는 1입니다.`); });
    k.btn('모두 떼기', () => { if (show) return; d = [0, 0, 0, 0, 0]; hot = -1; if (ask.step) ask.step = 0; glide(); k.say(`<b>${ask.a}</b>${tail(ask.a, '을/를')} 놓아 보세요.`); });
    k.say('위 구슬 하나는 5, 아래 구슬 하나는 1입니다. <b>386</b>을 놓아 보세요.');
    k.peek = () => ({ d: [...d], v: val(), ask: { ...ask }, geo, ys, busy: !!show || !!run });
    k.start();
  };

  // 19 네이피어 막대: 곱셈구구를 적은 막대를 늘어놓고 대각선으로 더한다
  SIM_MAP[19] = function () {
    let n = [4, 2, 7], m = 6, geo;
    const val = () => n[0] * 100 + n[1] * 10 + n[2];
    const bands = () => { const p = n.map((x) => [Math.floor(x * m / 10), x * m % 10]), parts = [[p[2][1]], [p[1][1], p[2][0]], [p[0][1], p[1][0]], [p[0][0]]]; let c = 0; return parts.map((a) => { const s = sum(a) + c, r = { a, c, s, d: s % 10 }; c = Math.floor(s / 10); return r; }); };
    const tell = (head) => { const b = bands(), up = b.filter((x) => x.c).length; k.say(`${head || ''}${val()} × ${m} = <b>${num(val() * m)}</b>입니다. 같은 빛깔끼리 더했습니다.` + (up ? ' 10이 넘으면 왼쪽에 1을 올립니다.' : '')); };
    const k = lab({
      todo: '막대 위의 숫자를 눌러 수를 바꾸고, 곱할 줄을 누릅니다.',
      ratio: (W) => (W < 480 ? 1.04 : 0.68), tall: 0.74,
      draw(k) {
        const { C, W, H, narrow: N } = k, cw = N ? 36 : Math.min(62, W * 0.1), rh = (H - 4) / 10, band = [C.sky, C.rose, '#edcf7c', '#cfd3a4'], R = bands(); geo = { cw, rh };
        const cell = (x, y, w, h, t, u, a, b, size) => { k.path(`M${x},${y}H${x + w}L${x},${y + h}Z`, null, 0, { fill: a }); k.path(`M${x + w},${y}V${y + h}H${x}Z`, null, 0, { fill: b }); k.rect(x, y, w, h, 'none', { stroke: C.mid, 'stroke-width': 1 }); k.line(x + w, y, x, y + h, C.mid, 1); k.mark(x + w * 0.27, y + h * 0.33, t, { size, bold: size > 20 }); k.mark(x + w * 0.73, y + h * 0.68, u, { size, bold: size > 20 }); };
        n.forEach((x, j) => { const q = cw * (j + 1) + 4; k.rect(q, 2, cw - 3, rh - 4, C.ink); k.mark(q + cw / 2 - 1, rh / 2, x, { size: N ? 18 : 22, bold: true, fill: C.gold }); });
        for (let r = 1; r < 10; r++) {
          const y = r * rh + 2, on = r === m; k.mark(cw / 2, y + rh / 2, r, { size: on ? 19 : 15, bold: on, fill: on ? C.red : C.soft });
          n.forEach((x, j) => { const p = x * r; cell(cw * (j + 1) + 4, y, cw - 3, rh - 1, Math.floor(p / 10), p % 10, on ? band[3 - j] : C.light, on ? band[2 - j] : C.light, N ? 13 : 14); });
        }
        k.rect(1, m * rh + 1, cw * 4 + 3, rh + 1, 'none', { stroke: C.red, 'stroke-width': 3 });
        // 오른쪽: 고른 줄을 크게
        const x0 = cw * 4 + (N ? 14 : 34), rw = W - x0, b = Math.min(rw / 3.75, H * 0.26), bx = x0 + (rw - b * 3.6) / 2 + b * 0.6, by = H * 0.2;
        k.text(x0 + rw / 2, by - (N ? 18 : 24), `${m}번째 줄`, { size: 16, bold: true, mid: true, fill: C.red });
        n.forEach((x, j) => cell(bx + j * b, by, b, b, Math.floor(x * m / 10), x * m % 10, band[3 - j], band[2 - j], N ? 19 : 28));
        R.forEach((q, i) => {
          const cx = i < 3 ? bx + b * (2.5 - i) : bx - b * 0.3, y = by + b + (N ? 20 : 26), t = [...q.a, ...(q.c ? [q.c] : [])];
          if (i === 3 && !q.s) return;
          k.rect(cx - (i < 3 ? b / 2 - 2 : b * 0.27), by + b + 4, i < 3 ? b - 4 : b * 0.54, 7, band[i]);
          if (t.length > 1) k.text(cx, y + (N ? 9 : 12), t.join('+'), { size: N ? 13 : 15, mid: true, fill: C.soft });
          k.text(cx, y + (N ? 42 : 56), q.d, { size: N ? 27 : 36, bold: true, mid: true }); if (q.s > 9) k.text(cx - (N ? 13 : 20), y + (N ? 28 : 36), '1', { size: N ? 13 : 16, bold: true, mid: true, fill: C.red });
        });
        k.text(x0 + rw / 2, H - (N ? 34 : 40), `${val()} × ${m}`, { size: N ? 18 : 24, mid: true, bold: true }); k.text(x0 + rw / 2, H - (N ? 10 : 10), `= ${num(val() * m)}`, { size: N ? 20 : 26, mid: true, bold: true, fill: C.red });
      },
      tap(x, y) {
        const { cw, rh } = geo; if (x > cw * 4 + 8) return; const r = clamp(Math.floor(y / rh), 0, 9);
        if (r === 0) { const j = Math.floor((x - 4) / cw) - 1; if (j < 0) return; n[j] = (n[j] + 1) % 10; k.redraw(); return tell(`${['첫째', '둘째', '셋째'][j]} 막대를 ${josa(n[j], '으로/로')} 바꾸었습니다. `); }
        m = r; S.set(r); k.redraw(); tell();
      }
    });
    const S = k.range('곱하는 수', 1, 9, 1, m, (v) => { m = v; k.redraw(); tell(); });
    k.row(); k.btn('다른 막대', () => { n = [between(1, 9), between(0, 9), between(2, 9)]; m = between(3, 9); S.set(m); k.redraw(); tell(); }, true);
    tell();
    k.peek = () => ({ n: [...n], m, R: bands(), geo });
    k.start();
  };

  // 20 로그표: 곱셈을 표 찾기와 덧셈으로 바꾼다
  SIM_MAP[20] = function () {
    let a = 3.4, b = 7.0, pick = 0, geo;
    const L = (v) => Math.round(Math.log10(v) * 1e4), f4 = (v) => (v / 1e4).toFixed(4), n1 = (v) => v.toFixed(1);
    const work = () => {
      const s = L(a) + L(b), up = s >= 1e4, m = up ? s - 1e4 : s; let lo = 10; while (lo < 99 && L((lo + 1) / 10) <= m) lo++;
      const p = L(lo / 10), q = L((lo + 1) / 10), r = lo / 10 + 0.1 * (m - p) / (q - p); return { s, up, m, lo, p, q, r, ans: r * (up ? 10 : 1) };
    };
    const show3 = (v) => (v >= 10 ? v.toFixed(1) : v.toFixed(2));
    const tell = () => { const w = work(), t = a * b; k.say(`표에서 세 번 찾고 한 번 더해 <b>${show3(w.ans)}</b>${tail(show3(w.ans), '을/를')} 얻었습니다. 직접 곱하면 ${t.toFixed(2)}입니다.`); };
    const set = (x, y) => { const c = clamp(Math.floor((x - geo.x0) / geo.cw), 0, 9), r = clamp(Math.floor((y - geo.y0) / geo.rh), 0, 8), v = (r + 1) + c / 10; if (pick) b = v; else a = v; k.redraw(); tell(); };
    const k = lab({
      todo: '표에서 곱할 수 두 개를 차례로 누릅니다. 네 자리 수는 그 수의 로그값입니다.',
      ratio: (W) => (W < 480 ? 1.02 : 0.68), tall: 0.74,
      down(x, y) { if (y > geo.y0 + geo.rh * 9) return false; set(x, y); }, move: set, up() { pick = 1 - pick; P.set(pick); },
      draw(k) {
        const { C, W, H, narrow: N } = k, x0 = N ? 20 : 34, y0 = 22, cw = (W - x0) / 10, foot = N ? 112 : 104, rh = (H - y0 - foot) / 9, w = work(), fs = N ? 13 : 15; geo = { x0, y0, cw, rh };
        k.rect(x0, y0, W - x0, rh * 9, C.light);
        for (let c = 0; c < 10; c++) k.text(x0 + cw * (c + 0.5), 15, `.${c}`, { size: 14, bold: true, mid: true, fill: C.soft });
        const box = (v, col) => { const r = Math.floor(v + 1e-9) - 1, c = Math.round((v - r - 1) * 10); k.rect(x0 + c * cw, y0 + r * rh, cw, rh, col); return [r, c]; };
        const at = [box(a, C.red), box(b, C.blue)]; [w.lo, w.lo + 1].forEach((q) => { if (q < 100) { const r = Math.floor(q / 10) - 1, c = q % 10; if (!at.some((p) => p[0] === r && p[1] === c)) k.rect(x0 + c * cw, y0 + r * rh, cw, rh, C.gold); } });
        for (let r = 0; r < 9; r++) { k.text(x0 - 5, y0 + rh * (r + 0.5) + 5, r + 1, { size: 15, bold: true, end: true, fill: C.soft }); if (r) k.line(x0, y0 + rh * r, W, y0 + rh * r, C.line, 1); for (let c = 0; c < 10; c++) { const on = at.some((p) => p[0] === r && p[1] === c); k.text(x0 + cw * (c + 0.5), y0 + rh * (r + 0.5) + 5, String(L(r + 1 + c / 10)).padStart(4, '0'), { size: fs, mid: true, bold: on, fill: on ? C.light : C.ink }); } }
        const y = H - foot + (N ? 24 : 30), G = N ? 22 : 25, t = (s, yy, o = {}) => k.text(o.x || 2, yy, s, { size: N ? 15 : 17, bold: true, ...o });
        t(`${n1(a)} → ${f4(L(a))}`, y, { fill: C.red }); t(`${n1(b)} → ${f4(L(b))}`, y, { fill: C.blue, x: W * (N ? 0.5 : 0.3) });
        t(`더하면 ${f4(w.s)}`, N ? y + G : y, { x: N ? 2 : W * 0.62 });
        const near = `${f4(w.m)}${tail(String(w.m).slice(-1), '은/는')} ${n1(w.lo / 10)}${tail(n1(w.lo / 10), '과/와')} ${n1((w.lo + 1) / 10)} 사이`;
        k.rect(2, N ? y + G * 2 - 13 : y + G - 13, 15, 15, C.gold); t(near, N ? y + G * 2 : y + G, { x: 24, bold: false }); t(`→ ${w.r.toFixed(2)}${w.up ? `, 10배 하면 ${show3(w.ans)}` : ''}`, N ? y + G * 3 : y + G, { x: N ? 24 : W * 0.5 });
        if (!N) { t(`${n1(a)} × ${n1(b)}`, y + G * 2 + 8, { size: 22 }); t(`= ${show3(w.ans)}`, y + G * 2 + 8, { size: 22, x: 120, fill: C.red }); }
      }
    });
    const P = k.pick('고를 수', [[0, '첫째 수'], [1, '둘째 수']], 0, (v) => { pick = v; k.say(`표에서 ${v ? '둘째' : '첫째'} 수를 누르세요.`); });
    k.btn('다른 곱셈', () => { a = between(12, 98) / 10; b = between(12, 98) / 10; k.redraw(); tell(); }, true);
    tell();
    k.peek = () => ({ a, b, pick, geo, ...work() });
    k.start();
  };

  // 21 슬라이드 룰: 길이를 이어 붙여 곱한다
  SIM_MAP[21] = function () {
    const ASK = [[2, 3], [1.5, 4], [2.5, 3.2], [4, 2.2], [1.2, 7], [3, 2.7], [5, 4], [6, 8]];
    let q = 0, off = 0.12, cur = 0.5, hold = null, geo, done = false;
    const lg = Math.log10, A = () => 10 ** (off < 0 ? off + 1 : off), B = () => 10 ** (cur - off), P = () => 10 ** cur * (off < 0 ? 10 : 1), f2 = (v) => (v >= 10 ? v.toFixed(1) : v.toFixed(2));
    const inside = () => cur - off > -1e-6 && cur - off < 1 + 1e-6;
    const snap = (v) => { let best = v, bd = 1; for (let n = 10; n <= 100; n++) { const t = lg(n / 10), d = Math.abs(t - v) * geo.L / (n % 10 ? 2.6 : 6); if (d < bd) { bd = d; best = t; } } return best; };
    const tell = () => {
      const [a, b] = ASK[q], ok = inside() && ((Math.abs(A() / a - 1) < 0.012 && Math.abs(B() / b - 1) < 0.012) || (Math.abs(A() / b - 1) < 0.012 && Math.abs(B() / a - 1) < 0.012));
      if (ok) { done = true; k.redraw(); return k.say(`맞습니다. ${a} × ${b} = <b>${f2(a * b)}</b>입니다. ` + (off < 0 ? `바깥 자에서 읽은 ${f2(10 ** cur)}에 10을 곱했습니다.` : '두 길이를 이어 붙인 곳의 눈금을 읽었습니다.')); }
      if (off >= 0 && lg(a) + lg(b) > 1 && Math.abs(A() / a - 1) < 0.02) return k.say(`안쪽 자의 ${strong(b, '이/가')} 바깥 자를 넘어갔습니다. <b>안쪽 자의 10</b>을 ${a}에 맞춰 보세요.`);
      if (!inside()) return k.say('빨간 선이 안쪽 자 밖에 있습니다. 선을 끌어 안쪽 자 위에 놓으세요.');
      k.say(`안쪽 자의 ${off < 0 ? 10 : 1}이 바깥 자 <b>${f2(A())}</b>에 있고, 빨간 선은 안쪽 자 <b>${f2(B())}</b>, 바깥 자 <b>${f2(10 ** cur)}</b>에 있습니다.`);
    };
    const k = lab({
      todo: '안쪽 자를 끌어 1을 첫째 수에 맞추고, 빨간 선을 안쪽 자의 둘째 수까지 끕니다.',
      ratio: (W) => (W < 480 ? 1 : 0.66), tall: 0.66,
      down(x, y) { const near = Math.abs(x - (geo.m + cur * geo.L)) < 24; hold = y > geo.y1 - 6 && y < geo.y2 + 2 && !near ? ['slide', x, off] : ['cur', x, near ? cur : (cur = clamp((x - geo.m) / geo.L, 0, 1))]; done = false; k.redraw(); tell(); },
      move(x) { if (!hold) return; const v = hold[2] + (x - hold[1]) / geo.L; if (hold[0] === 'slide') off = clamp(snap(v < 0 ? v + 1 : v) - (v < 0 ? 1 : 0), -0.98, 0.98); else { const c = clamp(v, 0, 1); cur = clamp(off + (c - off > 0 && c - off < 1 ? snap(c - off) : c - off), 0, 1); } k.redraw(); tell(); },
      up() { hold = null; tell(); },
      draw(k) {
        const { C, W, H, narrow: N } = k, m = N ? 14 : 22, L = W - 2 * m, y0 = N ? 74 : 84, h = N ? 40 : 46, y1 = y0 + h * 0.72, y2 = y1 + h, y3 = y2 + h; geo = { m, L, y1, y2, y3 };
        const px = (v) => m + v * L, sx = px(off), cx = px(cur), [a, b] = ASK[q];
        k.text(2, 18, `구할 것 ${a} × ${b}`, { size: 17, bold: true, fill: C.red }); if (inside()) k.text(W - 2, 18, `${f2(A())} × ${f2(B())} = ${f2(P())}`, { size: 16, bold: true, end: true });
        // 길이 두 개
        const bar = (x1, x2, y, c, t) => { k.line(x1, y, x2, y, c, 7, { 'stroke-linecap': 'butt' }); if (Math.abs(x2 - x1) > 40) k.text((x1 + x2) / 2, y - 9, t, { size: 14, mid: true, bold: true, fill: c }); };
        bar(px(0), px(off < 0 ? off + 1 : off), y0 - 18, C.ink, f2(A()));
        if (inside()) { if (off >= 0) bar(sx, cx, y0 - 18, C.blue, f2(B())); else k.line(cx, y0 - 9, px(off + 1), y0 - 9, C.blue, 7, { 'stroke-linecap': 'butt' }); }
        const id = 'sr' + W, cp = k.put('clipPath', { id }); k.put('rect', { x: 0, y: y0 - 2, width: W, height: y3 - y0 + 4 }, cp);
        k.rect(0, y0, W, y3 - y0, C.light, { stroke: C.ink, 'stroke-width': 1.5 }); const g = k.put('g', { 'clip-path': `url(#${id})` });
        k.put('rect', { x: sx - m, y: y1, width: L + 2 * m, height: h, fill: '#e2c98a', stroke: C.ink, 'stroke-width': 1.5 }, g);
        const scale = (x0, yy, dir, top) => {
          const put = (v, len, w) => { const x = x0 + lg(v) * L; if (x > -4 && x < W + 4) k.put('line', { x1: x, x2: x, y1: yy, y2: yy + dir * len, stroke: C.ink, 'stroke-width': w }, g); return x; };
          const gap = (lo, hi) => { const d = (lg(hi) - lg(hi - 0.1)) * L; return d > 5 ? 0.1 : d > 2.6 ? 0.2 : 0.5; };
          for (let i = 1; i < 10; i++) { const s = gap(i, i + 1); for (let v = i + s; v < i + 1 - 1e-6; v += s) put(v, Math.abs(v - i - 0.5) < 1e-6 ? 11 : 7, 1); }
          for (let i = 1; i <= 10; i++) { const x = put(i, 15, 1.8); if (x > -4 && x < W + 4) { const e = k.put('text', { x, y: yy + dir * (dir > 0 ? 30 : 19), 'text-anchor': 'middle', 'font-size': N && i > 6 && i < 10 ? 13 : 15, 'font-weight': 700, fill: C.ink }, g); e.textContent = i; } }
        };
        scale(sx, y2, -1); scale(m, y2, 1); k.line(0, y2, W, y2, C.ink, 1.5);
        k.line(cx, y0 - 10, cx, y3 + 8, C.red, 2); k.path(`M${cx},${y3 + 4}l11,16h-22Z`, null, 0, { fill: C.red });
        // 선이 있는 곳을 크게
        const zy = y3 + (N ? 46 : 54), zh = Math.min(H - zy - 4, N ? 120 : 150), zc = W / 2, Z = N ? 7 : 6, mid = zy + zh / 2, unit = L * Z; k.text(2, zy - 8, '크게 본 것. 위가 안쪽 자, 아래가 바깥 자입니다.', { size: 14, fill: C.soft });
        k.rect(0, zy, W, zh, C.light); const id2 = id + 'z', c2 = k.put('clipPath', { id: id2 }); k.put('rect', { x: 0, y: zy, width: W, height: zh }, c2); const z = k.put('g', { 'clip-path': `url(#${id2})` });
        const zs = zc + (off - cur) * unit, ze = zs + unit; k.put('rect', { x: Math.max(-5, zs), y: zy, width: Math.max(0, Math.min(W + 5, ze) - Math.max(-5, zs)), height: zh / 2, fill: '#e2c98a' }, z);
        const zoom = (c, dir) => {
          const lo = Math.max(1, 10 ** (c - W / 2 / unit)), hi = Math.min(10, 10 ** (c + W / 2 / unit)), per = (lg(lo + 0.01 > 10 ? 10 : lo + 0.01) - lg(lo)) * unit * 0.8, st = [1, 2, 5, 10, 20, 50].find((s) => s * per > 7) || 50, lb = [5, 10, 20, 50, 100].find((s) => s * per > 46 && s % st === 0) || 100;
          for (let n = Math.ceil(lo * 100 - 1e-6); n <= hi * 100 + 1e-6; n++) { if (n % st) continue; const x = zc + (lg(n / 100) - c) * unit, big = n % lb === 0; k.put('line', { x1: x, x2: x, y1: mid, y2: mid + dir * (big ? 18 : 10), stroke: C.ink, 'stroke-width': big ? 1.8 : 1 }, z); if (big) { const e = k.put('text', { x, y: mid + dir * (dir > 0 ? 36 : 25), 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: C.ink, stroke: dir > 0 ? C.light : '#e2c98a', 'stroke-width': 5, 'paint-order': 'stroke' }, z); e.textContent = n % 100 ? (n / 100).toFixed(n % 10 ? 2 : 1) : n / 100; } }
        };
        k.put('line', { x1: zc, x2: zc, y1: zy, y2: zy + zh, stroke: C.red, 'stroke-width': 2 }, z); zoom(cur - off, -1); zoom(cur, 1); k.line(0, mid, W, mid, C.ink, 1.5);
      }
    });
    k.btn('안쪽 자의 10 맞추기', () => { off = off < 0 ? off + 1 : off - 1 || -1e-9; if (off > 0.98) off = 0.98; done = false; k.redraw(); tell(); });
    k.btn('다른 곱셈', () => { q = (q + 1) % ASK.length; done = false; off = 0.12; cur = 0.5; k.redraw(); k.say(`<b>${ASK[q][0]} × ${ASK[q][1]}</b>${tail(ASK[q][1], '을/를')} 구해 보세요. 안쪽 자의 1을 ${ASK[q][0]}에 맞춥니다.`); }, true);
    k.say('눈금 사이의 길이는 로그값입니다. <b>2 × 3</b>을 구해 보세요. 안쪽 자의 1을 2에 맞춥니다.');
    k.peek = () => ({ off, cur, a: A(), b: B(), p: P(), q, ask: ASK[q], done, geo });
    k.start();
  };

  // 22 파스칼 계산기: 한 바퀴를 다 돈 바퀴가 옆 바퀴를 민다
  SIM_MAP[22] = function () {
    const NAME = ['천', '백', '십', '일'];
    let d = [0, 0, 5, 8], ang = d.map((x) => x * 36), queue = [], on = null, after = null, lever = -1, chain = 0, geo, grab = null, log = '';
    const val = () => d.reduce((v, x) => v * 10 + x, 0);
    const spin = () => {
      if (on) return;
      on = k.frames((dt) => {
        if (!queue.length) { on = null; lever = -1; k.redraw(); const f = after; after = null; if (f) f(); chain = 0; return false; }
        const s = queue[0], to = s.to != null ? s.to : (s.to = ang[s.w] + 36); ang[s.w] = Math.min(to, ang[s.w] + dt * (queue.length > 3 ? 560 : 300)); lever = s.carry ? s.w : -1;
        if (ang[s.w] >= to) { queue.shift(); d[s.w] = (d[s.w] + 1) % 10; if (d[s.w] === 0) { chain++; if (s.w) queue.unshift({ w: s.w - 1, carry: true }); } }
        k.redraw();
      });
    };
    const turn = (w, times, f) => { for (let i = 0; i < times; i++) queue.push({ w }); after = f; spin(); };
    const one = (w) => { if (queue.length) return; const was = val(); turn(w, 1, () => { const n = chain; log = `${num(was)} + ${num(10 ** (3 - w))} = ${num(val())}`; k.redraw(); k.say(n === 0 ? `${NAME[w]}의 바퀴를 한 칸 돌렸습니다. <b>${val()}</b>입니다.` : val() === 0 && was ? '바퀴가 네 개뿐이라 9999 다음은 0000이 됩니다.' : n === 1 ? `${NAME[w]}의 바퀴가 9에서 0으로 넘어가며 <b>${NAME[w - 1]}의 바퀴를 한 칸 밀었습니다.</b> ${val()}입니다.` : `바퀴 ${n}개가 차례로 0으로 넘어가며 <b>${NAME[w - n]}의 바퀴까지 밀었습니다.</b> ${val()}입니다.`); }); };
    const k = lab({
      todo: '바퀴를 누르거나 오른쪽으로 돌리면 한 칸에 1씩 더해집니다.',
      ratio: (W) => (W < 480 ? 0.76 : 0.56), tall: 0.58, min: 240,
      down(x, y) { const w = clamp(Math.floor(x / geo.cw), 0, 3); grab = { w, a: Math.atan2(y - geo.cy, x - geo.cw * (w + 0.5)), acc: 0, n: 0 }; },
      move(x, y) { if (!grab) return; const a = Math.atan2(y - geo.cy, x - geo.cw * (grab.w + 0.5)); let q = a - grab.a; if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; grab.a = a; grab.acc += q * 180 / Math.PI; if (grab.acc > 36 && !queue.length) { grab.acc -= 36; grab.n++; one(grab.w); } if (grab.acc < -40) { grab.acc = 0; grab.n++; k.say('이 기계의 바퀴는 거꾸로 돌지 않습니다. 파스칼은 빼기도 더하기로 바꾸어 했습니다.'); } },
      up() { const g = grab; grab = null; if (g && !g.n && Math.abs(g.acc) < 14) one(g.w); },
      draw(k) {
        const { C, W, H, narrow: N } = k, cw = W / 4, r = Math.min(cw * 0.46, H * 0.3), win = N ? 62 : 84, cy = H - r - (N ? 14 : 18); geo = { cw, cy, r };
        k.rect(0, 0, W, H, '#b9975a'); k.rect(0, 0, W, win + (N ? 40 : 48), '#a5834a'); k.text(W / 2, 22, '쌓인 수', { size: 15, bold: true, mid: true });
        if (log) k.mark(W / 2, (win + (N ? 40 : 48) + cy - r - 8) / 2, log, { size: N ? 16 : 20, bold: true });
        d.forEach((x, i) => {
          const cx = cw * (i + 0.5), a = ang[i] % 360, hot = lever === i || (queue[0] && queue[0].w === i);
          k.rect(cx - win * 0.38, 32, win * 0.76, win, C.hole, { stroke: hot ? C.red : C.ink, 'stroke-width': hot ? 4 : 2 }); k.mark(cx, 32 + win / 2, x, { size: win * 0.72, bold: true, fill: C.gold });
          k.dot(cx, cy, r, C.light, { stroke: C.ink, 'stroke-width': 2 }); const g = k.put('g', { transform: `rotate(${a} ${cx} ${cy})` });
          for (let j = 0; j < 10; j++) { const t = (j * 36 - 90 + 18) * Math.PI / 180; k.put('line', { x1: cx + Math.cos(t) * r * (N ? 0.8 : 0.34), y1: cy + Math.sin(t) * r * (N ? 0.8 : 0.34), x2: cx + Math.cos(t) * r * 0.97, y2: cy + Math.sin(t) * r * 0.97, stroke: C.mid, 'stroke-width': N ? 2 : 4 }, g); const u = (-j * 36 - 90) * Math.PI / 180, e = k.put('text', { x: cx + Math.cos(u) * r * 0.76, y: cy + Math.sin(u) * r * 0.76, 'font-size': N ? 13 : 17, 'font-weight': 700, 'text-anchor': 'middle', 'dominant-baseline': 'central', transform: `rotate(${-j * 36} ${cx + Math.cos(u) * r * 0.76} ${cy + Math.sin(u) * r * 0.76})`, fill: j === 9 ? C.red : C.ink }, g); e.textContent = j; }
          k.dot(cx, cy, r * 0.32, C.ink); k.mark(cx, cy, NAME[i], { size: N ? 14 : 17, bold: true, fill: C.light }); k.tri(cx, cy - r - 2, N ? 6 : 8, C.red, { transform: `rotate(180 ${cx} ${cy - r - 2})` });
          if (i) { const lx = cw * i, up = lever === i - 1; k.line(lx - (up ? 4 : 0), cy - 12, lx + (up ? -12 : 0), cy + 14, up ? C.red : C.ink, up ? 7 : 5); k.dot(lx, cy - 14, 5, up ? C.red : C.ink); }
        });
      }
    });
    k.btn('수 더하기', () => { if (queue.length) return; const a = val() > 7000 ? 0 : val(), b = between(123, 989), D = String(b).split('').map(Number); if (!a) { d = [0, 0, 0, 0]; ang = [0, 0, 0, 0]; } k.say(`${strong(b, '을/를')} 더합니다. 일의 바퀴 ${D[2]}칸, 십의 바퀴 ${D[1]}칸, 백의 바퀴 ${D[0]}칸입니다.`); k.after(700, () => { turn(3, D[2]); turn(2, D[1]); turn(1, D[0], () => { log = `${num(a)} + ${b} = ${num(val())}`; k.redraw(); k.say(`${num(a)} + ${b} = <b>${num(val())}</b>입니다.` + (chain ? ` 바퀴가 ${chain}번 옆 바퀴를 밀었습니다.` : ' 옆 바퀴를 민 적은 없습니다.')); }); }); }, true);
    k.btn('999 놓기', () => { if (queue.length) return; d = [0, 9, 9, 9]; ang = d.map((x) => x * 36); log = ''; k.redraw(); k.say('<b>0999</b>입니다. 일의 바퀴를 한 칸 돌려 보세요.'); });
    k.btn('0으로', () => { if (queue.length) return; d = [0, 0, 0, 0]; ang = [0, 0, 0, 0]; log = ''; k.redraw(); k.say('바퀴를 모두 0으로 돌려놓았습니다.'); });
    k.say('지금은 58입니다. 일의 바퀴를 두 칸 돌려 보세요.');
    k.peek = () => ({ d: [...d], v: val(), busy: queue.length > 0 || !!on, geo });
    k.start();
  };

  // 23 라이프니츠 계산기: 손잡이 한 바퀴에 맞춘 수를 한 번 더한다
  SIM_MAP[23] = function () {
    const ASK = [[37, 24], [58, 13], [125, 32], [46, 21], [209, 14], [84, 103]];
    let q = 0, set = [0, 3, 7], acc = 0, sh = 0, turns = [0, 0, 0], rot = 0, slide = 0, busy = null, geo;
    const val = () => set[0] * 100 + set[1] * 10 + set[2], mul = () => turns[2] * 100 + turns[1] * 10 + turns[0], ZERO = ['일', '십', '백'];
    const clear = () => { acc = 0; turns = [0, 0, 0]; };
    const k = lab({
      todo: '손잡이를 한 바퀴 돌릴 때마다 맞춘 수가 한 번 더해집니다.',
      ratio: (W) => (W < 480 ? 1 : 0.68), tall: 0.74,
      draw(k) {
        const { C, W, H, narrow: N } = k, cw = W / 6, x = (c) => c * cw, top = N ? 22 : 26, wh = N ? 46 : 58, low = H - (N ? 44 : 54), dy = top + wh + (N ? 30 : 36), dh = low - dy - (N ? 74 : 84); geo = { cw, dy, dh, low };
        k.text(2, 15, '쌓인 수', { size: 14, bold: true, fill: C.soft }); k.text(W - 2, 15, `구할 것 ${ASK[q][0]} × ${ASK[q][1]}`, { size: 16, bold: true, end: true, fill: C.red });
        String(acc).padStart(6, '0').split('').forEach((v, c) => { const lead = acc < 10 ** (5 - c) && c < 5; k.rect(x(c) + 3, top, cw - 6, wh, C.hole); k.mark(x(c) + cw / 2, top + wh / 2, v, { size: N ? 30 : 38, bold: true, fill: lead ? '#90814f' : C.gold }); });
        // 톱니 길이가 다른 원통 셋
        set.forEach((v, j) => {
          const c = 3 + j - sh + slide, cx = x(c) + 4, w = cw - 8, u = w / 10, px = cx + u * (10 - v); k.line(x(c) + cw / 2, top + wh + 2, x(c) + cw / 2, dy - 4, C.mid, 3);
          k.rect(cx, dy, w, dh, C.light, { stroke: C.ink, 'stroke-width': 1.5 });
          for (let i = 1; i < 10; i++) { const f = ((i - 0.5) / 10 + rot) % 1, y = dy + 5 + f * (dh - 10), hit = v && i >= 10 - v; k.rect(cx, y - dh * 0.03, u * i + u * 0.5, dh * 0.055, hit ? C.red : C.mid); }
          if (v) { k.rect(px - 2, dy - 7, 4, dh + 14, C.ink); k.rect(px - u * 0.9, dy - 9, u * 1.8, 7, C.ink); }
          k.rect(cx + w * 0.16, dy + dh + 8, w * 0.68, N ? 32 : 38, C.ink); k.mark(cx + w / 2, dy + dh + (N ? 24 : 27), v, { size: N ? 20 : 24, bold: true, fill: C.light });
        });
        // 손잡이
        const hx = cw * 0.5, hy = dy + dh / 2, r = Math.min(cw * 0.42, dh * 0.42), a = rot * 2 * Math.PI - Math.PI / 2; if (sh < 3) { k.dot(hx, hy, r, 'none', { stroke: C.mid, 'stroke-width': 1.5, 'stroke-dasharray': '4 5' }); k.line(hx, hy, hx + Math.cos(a) * r, hy + Math.sin(a) * r, C.ink, 7); k.dot(hx, hy, 6, C.ink); k.dot(hx + Math.cos(a) * r, hy + Math.sin(a) * r, N ? 9 : 11, C.red); }
        k.text(hx, dy + dh + (N ? 28 : 32), '손잡이', { size: 14, mid: true, bold: true });
        k.text(2, low - 8, '자리마다 돌린 횟수', { size: 14, bold: true, fill: C.soft });
        turns.forEach((t, s) => { const c = 5 - s; k.rect(x(c) + 3, low, cw - 6, H - low - 2, s === sh ? C.rose : C.light, { stroke: s === sh ? C.red : C.line, 'stroke-width': s === sh ? 2 : 1 }); k.mark(x(c) + cw / 2, low + (H - low) / 2, t, { size: N ? 20 : 24, bold: true }); });
        k.text(x(3) - 8, low + (H - low) / 2 + 6, `${val()} × ${mul()}`, { size: N ? 17 : 20, bold: true, end: true });
      },
      tap(x, y) {
        if (busy) return; if (x < geo.cw && y > geo.dy - 10 && y < geo.low - 10) return crank();
        const j = Math.floor(x / geo.cw) - 3 + sh; if (j < 0 || j > 2 || y < geo.dy || y > geo.low - 4) return;
        set[j] = (set[j] + 1) % 10; const had = acc; clear(); k.redraw(); k.say(`맞춘 수를 ${josa(val(), '으로/로')} 바꾸었습니다. 작은 톱니바퀴가 이 <b>${set[j]}개</b>와 맞물립니다.` + (had ? ' 쌓인 수는 0으로 지웠습니다.' : ''));
      }
    });
    const crank = () => {
      if (busy) return; if (turns[sh] >= 9) return k.say('한 자리에서 아홉 번까지 돌립니다. 한 자리 옮겨 보세요.'); if (!val()) return k.say('원통을 눌러 더할 수를 먼저 맞추세요.');
      const from = acc, add = val() * 10 ** sh; rot = 0;
      busy = k.frames((dt) => {
        rot += dt * 1.9; if (rot < 1) { acc = from + Math.round(add * 0); k.redraw(); return; }
        rot = 0; acc = from + add; turns[sh]++; busy = null; k.redraw(); const [a, b] = ASK[q];
        if (val() === a && mul() === b) { const t = sum(turns); k.say(`손잡이를 ${t}번 돌려 ${a} × ${b} = <b>${num(acc)}</b>${tail(acc, '을/를')} 구했습니다. ${a}${tail(a, '을/를')} ${b}번 더한 것과 같습니다.`); } else k.say(`${strong(num(add), '을/를')} 더해 <b>${num(acc)}</b>입니다. ${val()}${tail(val(), '을/를')} ${mul()}번 더한 값입니다.`);
        return false;
      });
    };
    k.btn('손잡이 한 바퀴', crank, true);
    k.btn('한 자리 옮기기', () => { if (busy) return; const to = (sh + 1) % 3, dir = to > sh ? 1 : -2; sh = to; slide = dir; busy = k.frames((dt) => { slide -= Math.sign(dir) * dt * 5 * Math.abs(dir); if (slide * dir <= 0) { slide = 0; busy = null; k.redraw(); return false; } k.redraw(); }); k.say(`원통을 ${ZERO[sh]}의 자리에 맞추었습니다. 이제 한 바퀴에 <b>${num(val() * 10 ** sh)}</b>씩 더합니다.`); });
    k.btn('지우기', () => { if (busy) return; clear(); sh = 0; k.redraw(); k.say(`쌓인 수를 지웠습니다. ${ASK[q][0]} × ${ASK[q][1]}${tail(ASK[q][1], '을/를')} 다시 구해 보세요.`); });
    k.btn('다른 곱셈', () => { if (busy) return; q = (q + 1) % ASK.length; set = String(ASK[q][0]).padStart(3, '0').split('').map(Number); clear(); sh = 0; k.redraw(); k.say(`<b>${ASK[q][0]} × ${ASK[q][1]}</b>${tail(ASK[q][1], '을/를')} 구해 보세요. 일의 자리에서 ${ASK[q][1] % 10}번 돌리고 한 자리 옮깁니다.`); });
    k.say('<b>37 × 24</b>를 구해 보세요. 네 바퀴 돌리고, 한 자리 옮겨 두 바퀴 돌립니다.');
    k.peek = () => ({ set: [...set], acc, sh, turns: [...turns], ask: ASK[q], busy: !!busy, geo });
    k.start();
  };

  // 24 자카드 직기: 카드의 구멍이 올릴 실을 정한다
  SIM_MAP[24] = function () {
    const PAT = { dia: (c, r, R) => { const q = Math.abs(c - 4) + Math.round(Math.abs(r - R / 2) * 8 / R); return q === 4 || q < 2; }, wave: (c, r, R) => (c + (r < R / 2 ? r : R - r)) % 4 < 2, chk: (c, r) => ((c >> 1) + (r >> 1)) % 2 === 0 };
    const make = (f, R) => Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => (f(c, r % R, R) ? 1 : 0)));
    let card = null, cur = 0, cloth = [], geo = {}, paint = 0, last = '', at = [0, 0], wait = null, left = 0, kind = 'dia', name = '마름모';
    const R = () => (k.narrow ? 6 : 8);
    const weave = () => { const r = cur % R(); cloth.push([...card[r]]); if (cloth.length > 90) cloth.shift(); cur = (r + 1) % R(); return r; };
    const line = (r) => { const n = sum(card[r]); k.say(n ? `${r + 1}번 카드에는 구멍이 ${n}개 있습니다. 그 자리의 <b>금색 실 ${n}가닥이 위로 올라와</b> 무늬가 됩니다.` : `${r + 1}번 카드에는 구멍이 없습니다. 금색 실이 모두 아래에 있어 <b>파란 실만</b> 보입니다.`); };
    const cycle = () => { if (wait) wait(); wait = k.after(450, () => { wait = null; left = R(); const go = k.every(85, () => { weave(); k.redraw(); if (--left <= 0) go(); }); }); };
    const cell = (x, y) => { const c = Math.floor((x - geo.x) / geo.cw), r = Math.floor(y / geo.rh); return c >= 0 && c < 8 && r >= 0 && r < R() ? [r, c] : null; };
    const punch = (p) => { const key = p.join(); if (key === last) return; last = key; if (card[p[0]][p[1]] === paint) return; card[p[0]][p[1]] = paint; P.set(''); k.redraw(); k.say(`${p[0] + 1}번 카드의 구멍을 ${paint ? '뚫었습니다' : '막았습니다'}. 바뀐 카드로 천을 이어서 짭니다.`); cycle(); };
    const k = lab({
      todo: '카드를 눌러 구멍을 뚫거나 막습니다. 카드 한 장이 천의 한 줄을 정합니다.',
      ratio: (W) => (W < 480 ? 1.06 : 0.68), tall: 0.74, keepCanvas: true,
      size() { if (!card) { card = make(PAT[kind], R()); for (let i = 0; i < 48; i++) weave(); cur = 0; } if (cur >= R()) cur = 0; },
      down(x, y) { const p = cell(x, y); if (!p) return false; last = ''; at = [x, y]; paint = 1 - card[p[0]][p[1]]; punch(p); },
      move(x, y) { const n = Math.ceil(Math.hypot(x - at[0], y - at[1]) / 8) || 1; for (let i = 1; i <= n; i++) { const p = cell(at[0] + (x - at[0]) * i / n, at[1] + (y - at[1]) * i / n); if (p) punch(p); } at = [x, y]; }, up() { last = ''; },
      draw(k) {
        const { C, W, H, ctx, narrow: N } = k, n = R(), aw = N ? W : Math.min(W * 0.48, 380), ah = N ? H * 0.56 : H, tab = 26, cw = (aw - tab - 4) / 8, rh = ah / n; geo = { x: tab, cw, rh };
        ctx.clearRect(0, 0, W, H);
        for (let r = 0; r < n; r++) { const on = r === cur; k.rect(0, r * rh + 2, aw, rh - 5, on ? '#edcf7c' : C.light, { stroke: on ? C.red : C.mid, 'stroke-width': on ? 2.5 : 1 }); k.mark(13, (r + 0.5) * rh, r + 1, { size: 15, bold: true, fill: on ? C.ink : C.soft }); if (r) [0.25, 0.75].forEach((f) => k.line(aw * f, r * rh - 4, aw * f, r * rh + 3, C.ink, 2)); for (let c = 0; c < 8; c++) k.dot(tab + (c + 0.5) * cw, (r + 0.5) * rh, Math.min(cw, rh) * 0.3, card[r][c] ? C.hole : 'none', { stroke: card[r][c] ? 'none' : C.mid, 'stroke-width': 1.5 }); }
        // 천
        const x0 = N ? 0 : aw + 22, y0 = N ? ah + 30 : 34, w = W - x0, h = H - y0, rep = N ? 4 : 3, s = w / (8 * rep), rows = Math.floor(h / s); ctx.fillStyle = C.blue; ctx.fillRect(x0, y0, w, rows * s);
        for (let i = 0; i < rows; i++) { const row = cloth[cloth.length - 1 - i]; if (!row) continue; const y = y0 + i * s; for (let c = 0; c < 8 * rep; c++) { const x = x0 + c * s, up = row[c % 8]; ctx.fillStyle = up ? C.gold : '#2b6d9c'; if (up) ctx.fillRect(x + s * 0.1, y - s * 0.02, s * 0.8, s * 1.04); else ctx.fillRect(x - s * 0.02, y + s * 0.12, s * 1.04, s * 0.76); ctx.fillStyle = up ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.14)'; if (up) ctx.fillRect(x + s * 0.24, y, s * 0.16, s); else ctx.fillRect(x, y + s * 0.26, s, s * 0.14); } }
        // 다음 줄에 올라올 실
        for (let c = 0; c < 8 * rep; c++) { const up = card[cur][c % 8], x = x0 + (c + 0.5) * s; k.line(x, y0, x, y0 - (up ? 24 : 9), up ? C.red : C.mid, up ? 3 : 2); k.dot(x, y0 - (up ? 25 : 10), Math.min(4, s * 0.3), up ? C.red : C.mid); }
      }
    });
    const A = k.play({ one: '한 줄 짜기', auto: '이어서 짜기', ms: 260, step() { const r = weave(); k.redraw(); line(r); } });
    const P = k.pick('무늬', [['dia', '마름모'], ['wave', '물결'], ['chk', '바둑판']], kind, (v) => { kind = v; card = make(PAT[v], R()); cur = 0; k.redraw(); k.say(`<b>카드 ${R()}장</b>을 바꿔 끼웠습니다. 기계는 그대로인데 다른 무늬가 나옵니다.`); cycle(); });
    k.btn('모두 막기', () => { card = make(() => 0, R()); cur = 0; P.set(''); k.redraw(); k.say('구멍을 모두 막았습니다. 카드를 눌러 내 무늬를 만들어 보세요.'); cycle(); });
    k.say('금색 실은 세로로, 파란 실은 가로로 지나갑니다. 구멍을 눌러 바꿔 보세요.');
    k.peek = () => ({ card: card.slice(0, R()).map((r) => [...r]), cur, cloth: cloth.slice(-10), n: cloth.length, geo, R: R(), auto: A.on });
    k.start();
  };

  // 25 차분기관: 차이를 더하기만 해서 표를 만든다
  SIM_MAP[25] = function () {
    const F = { sq: ['x × x', [0, 1, 2], (x) => x * x], pr: ['x × x + x + 41', [41, 2, 2], (x) => x * x + x + 41], cu: ['x × x × x', [0, 1, 6, 6], (x) => x * x * x], my: ['내가 정한 수', null, null] };
    let f = 'sq', start = [...F.sq[1]], now = [...start], x = 0, rows = [[0, now[0]]], flash = -1, busy = null, geo, own = false;
    const LAB = ['값', '첫째 차이', '둘째 차이', '셋째 차이'];
    const exact = (q) => start[0] + start[1] * q + start[2] * q * (q - 1) / 2 + (start[3] || 0) * q * (q - 1) * (q - 2) / 6;
    const step = () => { const old = [...now]; for (let i = 0; i < now.length - 1; i++) now[i] += old[i + 1]; x++; rows.push([x, now[0]]); return old; };
    const reset = () => { now = [...start]; x = 0; rows = [[0, now[0]]]; flash = -1; for (let i = 0; i < 3; i++) step(); };
    const turn = (quick) => {
      if (busy) return; if (x >= 20 || now[0] + now[1] > 9999) { k.say('표를 스무 줄까지 만들었습니다. 다른 식을 골라 보세요.'); return false; }
      const old = step(); flash = 0; k.redraw();
      k.say(`${num(old[0])}에 첫째 차이 ${old[1]}${tail(old[1], '을/를')} 더해 <b>${num(now[0])}</b>입니다.` + (own ? '' : ` ${f === 'sq' ? `${x} × ${x}` : f === 'cu' ? `${x} × ${x} × ${x}` : `${x} × ${x} + ${x} + 41`}${tail(f === 'pr' ? 41 : x, '과/와')} 같습니다.`) + ` 첫째 차이에도 ${strong(old[2], '을/를')} 더해 둡니다.`);
      if (!quick) busy = k.after(420, () => { busy = null; flash = -1; k.redraw(); });
    };
    const k = lab({
      todo: '손잡이를 돌리면 더하기만으로 표가 한 줄씩 나옵니다. 수를 누르면 1씩 커집니다.',
      ratio: (W) => (W < 480 ? 0.98 : 0.66), tall: 0.72,
      draw(k) {
        const { C, W, H, narrow: N } = k, n = now.length, gap = N ? 20 : 44, bw = Math.min((W - gap * (n - 1)) / n, 170), h = N ? 54 : 74, y0 = 24, tw = bw * n + gap * (n - 1), x0 = (W - tw) / 2; geo = { x0, bw, gap, y0, h };
        now.forEach((v, i) => {
          const bx = x0 + i * (bw + gap), hot = flash === 0 && i < n - 1, D = String(v).padStart(4, '0').split(''); k.text(bx + bw / 2, 16, LAB[i], { size: N && n > 3 ? 13 : 15, bold: true, mid: true, fill: hot ? C.red : C.soft });
          D.forEach((c, j) => { const cw = bw / 4, lead = v < 10 ** (3 - j) && j < 3; k.rect(bx + j * cw + 1, y0, cw - 2, h, C.hole); k.mark(bx + (j + 0.5) * cw, y0 + h / 2, c, { size: Math.min(h * 0.6, cw * 1.15), bold: true, fill: lead ? '#90814f' : hot ? '#ff9d86' : C.gold }); });
          if (i) { const ax = bx - gap / 2; k.text(ax, y0 + h / 2 - 4, '+', { size: N ? 17 : 22, bold: true, mid: true, fill: C.red }); k.arrow(bx - 2, y0 + h / 2 + 10, bx - gap + 3, y0 + h / 2 + 10, C.red, 2.5, N ? 7 : 10); }
        });
        // 나온 표
        const cols = N ? 8 : 12, list = rows.slice(-cols), cw = W / cols, top = y0 + h + (N ? 40 : 44), base = H - 48, max = Math.max(...list.map((r) => r[1]), 1);
        k.rect(0, base, W, 24, C.light); k.text(W - 4, top - 18, own ? '처음 수를 바꾼 표' : `x가 0부터 커질 때 ${F[f][0]}`, { size: 14, end: true, fill: C.soft }); k.line(0, base, W, base, C.ink, 1.5); k.line(0, base + 24, W, base + 24, C.ink, 1.5);
        list.forEach(([q, v], i) => { const cx = (i + 0.5) * cw, bh = Math.max(1, v / max * (base - top - 4)), last = i === list.length - 1; k.rect(cx - cw * 0.34, base - bh, cw * 0.68, bh, last ? C.red : C.sky); k.text(cx, base + 17, num(v), { size: v > 999 ? 13 : N ? 14 : 16, bold: true, mid: true, fill: last ? C.red : C.ink }); k.text(cx, base + 42, q, { size: 14, mid: true, fill: C.soft }); });
        if (list.length < cols) k.text((list.length + 0.06) * cw + 4, base + 42, '← x', { size: 14, fill: C.soft });
      },
      tap(px, y) { if (busy || y > geo.y0 + geo.h + 8) return; const i = Math.floor((px - geo.x0 + geo.gap / 2) / (geo.bw + geo.gap)); if (i < 0 || i >= now.length) return; A.halt(); start[i] = (start[i] + 1) % 10; if (i === 0) start[0] = (start[0] > 9 ? 0 : start[0]); own = true; S.set(''); reset(); k.redraw(); k.say(`처음의 ${LAB[i]}${tail(LAB[i], '을/를')} <b>${josa(start[i], '으로/로')}</b> 바꾸었습니다. 손잡이를 돌려 표가 어떻게 달라지는지 보세요.`); }
    });
    const A = k.play({ one: '손잡이 한 번', auto: '이어서 돌리기', ms: 620, step: () => turn() });
    const S = k.pick('만들 표', [['sq', 'x²'], ['pr', 'x²+x+41'], ['cu', 'x³']], f, (v) => { A.halt(); f = v; own = false; start = [...F[v][1]]; reset(); k.redraw(); k.say(v === 'pr' ? '배비지가 시험용으로 만든 기계로 계산해 보인 식입니다. 손잡이를 돌려 보세요.' : v === 'cu' ? '세 번 곱하는 표는 <b>셋째 차이</b>가 늘 6입니다. 바퀴 기둥이 하나 더 필요합니다.' : '제곱수는 차이의 차이가 늘 <b>2</b>입니다. 손잡이를 돌려 보세요.'); });
    reset(); k.say('제곱수는 1, 3, 5씩 커집니다. 그 차이는 늘 <b>2</b>입니다. 손잡이를 돌려 보세요.');
    k.peek = () => ({ f, start: [...start], now: [...now], x, rows: rows.map((r) => [...r]), want: rows.map((r) => exact(r[0])), own, busy: !!busy, auto: A.on, geo });
    k.start();
  };

  // 26 해석기관 구상
  SIM_MAP[26] = function () {
    const NAME = ['가', '나', '다', '라'], OPS = ['+', '−', '×'], OP = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b }, nm = (v) => num(v).replace('-', '−');
    const GOAL = [
      ['(가 + 나) × 다', (a, b, c) => (a + b) * c, [[0, '+', 1, 3], [3, '×', 2, 3]], ''],
      ['가 × 가 − 나', (a, b) => a * a - b, [[0, '×', 0, 3], [3, '−', 1, 3]], ''],
      ['가 × 나 + 다 × 다', (a, b, c) => a * b + c * c, [[0, '×', 1, 3], [2, '×', 2, 2], [3, '+', 2, 3]], ' 먼저 구한 값은 <b>다</b> 칸에 다시 넣어 두어도 됩니다.'],
      ['(가 − 다) × (나 + 다)', (a, b, c) => (a - c) * (b + c), [[0, '−', 2, 3], [1, '+', 2, 1], [3, '×', 1, 3]], ' 먼저 구한 값은 <b>나</b> 칸에 다시 넣어 두어도 됩니다.']
    ];
    let q = 0, init = [6, 4, 3], val = [6, 4, 3, 0], cards = [[0, '+', 1, 3], [3, '+', 2, 3]], pc = 0, fly = null, last = null, geo = {};
    const target = () => GOAL[q][1](...init), show = (c) => `${NAME[c[0]]} ${c[1]} ${NAME[c[2]]} → ${NAME[c[3]]}`;
    const reset = () => { if (fly) fly.stop(); fly = last = null; val = [...init, 0]; pc = 0; };
    const land = () => {
      const f = fly; if (!f) return; f.stop(); fly = null; val[f.c[3]] = f.r; last = f; pc++; k.redraw();
      const [i, op, j, to] = f.c, line = `${NAME[i]}의 ${nm(f.a)}${op === '−' ? '에서' : '에'} ${NAME[j]}의 ${josa(nm(f.b), '을/를')} ${op === '+' ? '더해' : op === '−' ? '빼' : '곱해'} ${NAME[to]}에 ${strong(nm(f.r), '을/를')} 넣었습니다.`;
      if (pc < cards.length) return k.say(line);
      k.say(val[3] === target() ? `${line} <b>구할 값과 같습니다.</b> 다른 계산을 시키려면 카드만 바꾸면 됩니다.` : `카드를 다 읽었습니다. 라에는 ${josa(nm(val[3]), '이/가')} 들어 있고 구할 값은 <b>${nm(target())}</b>입니다. 카드를 눌러 바꿔 보세요.`);
    };
    const step = () => {
      if (fly) { land(); if (pc >= cards.length) return false; }
      if (pc >= cards.length) reset();
      const c = cards[pc], a = val[c[0]], b = val[c[2]], f = fly = { c, a, b, r: OP[c[1]](a, b), t: 0 };
      f.stop = k.frames((dt) => { f.t += dt; if (f.t >= 1) { land(); return false; } k.redraw(); });
      k.redraw(); return pc < cards.length - 1;
    };
    const k = lab({
      todo: '카드를 눌러 계산을 바꾸고 실행합니다. 수를 눌러도 바뀝니다.',
      ratio: (W) => (W < 480 ? 1.02 : 0.64), tall: 0.68,
      draw(k) {
        const { C, W, H, narrow: N } = k, n = cards.length, cw = N ? W : Math.round(W * 0.64), bw = (cw - 24) / 4, by = N ? 48 : 26, bh = N ? 46 : 64, my = N ? by + bh + 8 : by + bh + 34, mh = N ? 46 : H - my - 2, mx = N ? 0 : cw + 22, mw = W - mx;
        const cy = N ? my + mh + 26 : by + bh + 34, gap = N ? 6 : 9, ch = Math.min((H - cy - gap * (n - 1) - 2) / n, N ? 78 : 122), nw = N ? 24 : 36, ag = N ? 30 : 40, fw = (cw - nw - ag - 8) / 4, fx = [0.5, 1.5, 2.5, 3.5].map((v, i) => nw + fw * v + (i > 2 ? ag : 0));
        const box = (i) => [i * (bw + 8), by, bw, bh], card = (i) => [0, cy + i * (ch + gap), cw, ch]; geo = { box: [0, 1, 2, 3].map(box), card: cards.map((_, i) => card(i)), fx, cw };
        const goal = `${GOAL[q][0]} = ${nm(target())}`;
        if (N) k.text(0, 17, `구할 것  ${goal}`, { size: 17, bold: true, fill: C.red }); else { k.text(mx, 17, '구할 것', { size: 14, fill: C.soft }); k.text(mx, 48, GOAL[q][0], { size: 18, bold: true, fill: C.red }); k.text(mx, 78, `= ${nm(target())}`, { size: 22, bold: true, fill: C.red }); }
        k.text(0, N ? 41 : 17, '수를 넣어 두는 곳', { size: 14, fill: C.soft });
        for (let i = 0; i < 4; i++) { const [x, y, w, h] = box(i), s = nm(val[i]), on = last && !fly && last.c[3] === i; k.rect(x, y, w, h, i === 3 ? '#efe0a8' : C.light, { stroke: on ? C.red : C.mid, 'stroke-width': on ? 2.5 : 1.5 }); k.text(x + 9, y + (N ? 18 : 22), NAME[i], { size: N ? 14 : 16, bold: true, fill: C.soft }); k.text(x + w - 9, y + h - (N ? 10 : 14), s, { size: Math.min(N ? 22 : 28, (w - 26) / s.length * 1.75), bold: true, end: true, fill: on ? C.red : C.ink }); }
        // 계산하는 곳
        if (!N) k.text(mx, my - 9, '계산하는 곳', { size: 14, fill: C.soft }); k.rect(mx, my, mw, mh, C.hole);
        const f = fly || last, t = fly ? fly.t : 1, slot = N ? [[mw * 0.17, my + mh / 2], [mw * 0.43, my + mh / 2], [mw * 0.78, my + mh / 2]] : [[mx + mw * 0.6, my + mh * 0.22], [mx + mw * 0.6, my + mh * 0.47], [mx + mw * 0.6, my + mh * 0.8]], big = N ? 21 : Math.min(32, mh * 0.16), op = N ? [mw * 0.3, my + mh / 2] : [mx + mw * 0.24, slot[1][1]], fit = (s, m) => Math.min(big, m / s.length * 1.7);
        if (N) { if (f) k.mark(mw * 0.57, op[1], '=', { size: 20, bold: true, fill: C.gold }); } else k.line(mx + 16, my + mh * 0.63, mx + mw - 16, my + mh * 0.63, f ? C.gold : '#5f5334', 2);
        if (f) { k.mark(...op, f.c[1], { size: big, bold: true, fill: '#ff9d86' }); if (t > 0.35) [f.a, f.b].forEach((v, i) => k.mark(...slot[i], nm(v), { size: fit(nm(v), mw * 0.5), bold: true, fill: C.gold })); if (t > 0.55) k.mark(...slot[2], nm(f.r), { size: fit(nm(f.r), mw * (N ? 0.34 : 0.9)), bold: true, fill: '#ff9d86' }); }
        else if (N) k.mark(W / 2, my + mh / 2, '계산하는 곳', { size: 15, fill: '#b9a676' }); else slot.forEach(([x, y]) => k.line(x - 13, y + 8, x + 13, y + 8, '#5f5334', 2));
        // 카드
        k.text(0, cy - 9, '차례를 적은 카드', { size: 14, fill: C.soft });
        cards.forEach((c, i) => {
          const [x, y, w, h] = card(i), on = i === pc, u = h * (N ? 0.44 : 0.43), lo = h * 0.78; k.path(`M${x + 12},${y}H${x + w}V${y + h}H${x}V${y + 12}Z`, on ? C.red : C.mid, on ? 2.5 : 1.5, { fill: on ? '#efd27a' : C.light }); k.mark(x + nw / 2 + 2, y + h * 0.5, i + 1, { size: 16, bold: true, fill: on ? C.ink : C.soft });
          c.forEach((v, j) => { const list = j === 1 ? OPS : NAME, at = j === 1 ? OPS.indexOf(v) : v, cx = fx[j]; k.text(cx, y + u, list[at], { size: N ? 20 : 24, bold: true, mid: true, fill: j === 1 ? C.red : C.ink }); list.forEach((_, m) => k.dot(cx + (m - (list.length - 1) / 2) * 13, y + lo, 4.4, m === at ? C.hole : 'none', { stroke: m === at ? C.hole : C.mid, 'stroke-width': 1.3 })); });
          k.arrow(nw + fw * 3 + 2, y + h * 0.38, nw + fw * 3 + ag - 2, y + h * 0.38, C.soft, 2, 9);
        });
        // 수가 오가는 모습
        if (fly) {
          const ease = (v) => v * v * (3 - 2 * v), go = (a, b, v, s, c) => { const e = ease(clamp(v, 0, 1)), x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e, w = Math.max(30, s.length * 11 + 14); k.rect(x - w / 2, y - 15, w, 30, c, { stroke: C.ink, 'stroke-width': 1.5 }); k.mark(x, y, s, { size: 17, bold: true }); }, mid = (i) => { const [x, y, w, h] = box(i); return [x + w * 0.62, y + h * 0.58]; };
          if (t <= 0.35) { go(mid(fly.c[0]), slot[0], t / 0.35, nm(fly.a), C.gold); go(mid(fly.c[2]), slot[1], t / 0.35, nm(fly.b), C.gold); } else if (t > 0.62) go(slot[2], mid(fly.c[3]), (t - 0.62) / 0.38, nm(fly.r), '#ff9d86');
        }
      },
      tap(x, y) {
        const b = geo.box.findIndex(([bx, by, w, h]) => x > bx - 4 && x < bx + w + 4 && y > by - 4 && y < by + h + 4);
        if (b === 3) return k.say('라에는 계산한 값이 들어갑니다. 가, 나, 다를 눌러 보세요.');
        if (b >= 0) { A.halt(); init[b] = init[b] % 9 + 1; reset(); k.redraw(); return k.say(`${NAME[b]}에 ${strong(init[b], '을/를')} 넣었습니다. 카드는 그대로 두고 다시 실행해 보세요.`); }
        const i = geo.card.findIndex(([, cy, , h]) => y > cy - 3 && y < cy + h + 3); if (i < 0 || x > geo.cw + 6) return;
        const j = geo.fx.reduce((m, c, n) => (Math.abs(c - x) < Math.abs(geo.fx[m] - x) ? n : m), 0), c = cards[i]; A.halt(); c[j] = j === 1 ? OPS[(OPS.indexOf(c[1]) + 1) % 3] : (c[j] + 1) % 4; reset(); k.redraw(); k.say(`${i + 1}번 카드를 <b>${show(c)}</b>로 바꾸었습니다. 실행해 보세요.`);
      }
    });
    const A = k.play({ one: '카드 한 장 실행', auto: '이어서 실행', ms: 1150, step });
    k.btn('다른 계산', () => { A.halt(); q = (q + 1) % GOAL.length; const n = GOAL[q][2].length; cards = cards.slice(0, n); while (cards.length < n) cards.push([3, '+', 2, 3]); reset(); k.redraw(); k.say(`<b>${GOAL[q][0]}</b>를 라에 넣어 보세요.${GOAL[q][3]}`); });
    k.btn('답 카드 넣기', () => { A.halt(); cards = GOAL[q][2].map((c) => [...c]); reset(); k.redraw(); k.say(`<b>${GOAL[q][0]}</b>를 구하는 카드입니다. 실행해 보세요.`); });
    k.say('배비지가 1830년대에 설계했지만 완성하지 못한 기계입니다. 먼저 카드 두 장을 실행해 보세요.');
    k.peek = () => ({ q, init: [...init], val: [...val], cards: cards.map((c) => [...c]), pc, target: target(), busy: !!fly, geo });
    k.start();
  };

  // 27 천공카드 집계기
  SIM_MAP[27] = function () {
    const r = rng(1890), GRP = [['학년', ['1학년', '2학년', '3학년', '4학년', '5학년', '6학년']], ['통학', ['걸어서', '버스', '자전거']], ['안경', ['씀', '안 씀']]];
    const kids = Array.from({ length: 40 }, () => { const w = r(); return [Math.floor(r() * 6), w < 0.5 ? 0 : w < 0.82 ? 1 : 2, r() < 0.38 ? 0 : 1]; });
    let want = [null, 1, null], i = 0, cnt, hit = 0, marks = [], needle = 0, spin = null, geo = {};
    const nameOne = (g, v) => (g === 2 ? `안경 ${GRP[2][1][v]}` : GRP[g][1][v]), label = () => want.map((v, g) => (v == null ? '' : nameOne(g, v))).filter(Boolean).join(', ') || '모든 학생';
    const reset = () => { i = hit = 0; marks = []; cnt = GRP.map((g) => g[1].map(() => 0)); turn(); };
    const turn = () => { if (spin) spin(); spin = k.frames((dt) => { needle += (hit - needle) * Math.min(1, dt * 16); if (Math.abs(hit - needle) < 0.02) { needle = hit; spin = null; k.redraw(); return false; } k.redraw(); }); };
    const feed = () => { const c = kids[i++], ok = want.every((v, g) => v == null || v === c[g]); c.forEach((v, g) => cnt[g][v]++); marks.push(ok); if (ok) { hit++; turn(); } k.redraw(); return ok; };
    const fin = () => k.say(`카드 40장을 다 넣었습니다. <b>${label()}</b> 카드는 <b>${hit}장</b>입니다. 구멍을 다르게 고르면 같은 카드로 다른 것을 셉니다.`);
    const one = () => {
      if (i >= 40) { fin(); return false; } const ok = feed(), c = kids[i - 1]; if (i === 40) { fin(); return false; }
      if (!want.some((v) => v != null)) return k.say(`${i}번째 카드입니다. 고른 구멍이 없어 모든 카드를 셉니다.`);
      const no = want.map((v, g) => (v != null && v !== c[g] ? nameOne(g, v) : '')).filter(Boolean);
      k.say(ok ? `${i}번째 카드는 <b>${label()}</b> 구멍이 뚫려 있습니다. 전기가 흘러 바늘이 한 칸 움직입니다.` : `${i}번째 카드는 ${no.join(', ')} 구멍이 막혀 있습니다. 전기가 흐르지 않아 바늘이 그대로입니다.`);
    };
    const k = lab({
      todo: '세려는 구멍을 누르고 카드를 넣습니다. 고른 구멍이 모두 뚫린 카드만 셉니다.',
      ratio: (W) => (W < 480 ? 1.22 : 0.66), tall: 0.72,
      draw(k) {
        const { C, W, H, narrow: N } = k, cw = N ? W : W * 0.65, mh = N ? 21 : 27, my = H - 4 * (mh + 4) - 1, ch = N ? Math.min(204, H - 4 * (mh + 4) - 112) : my - 34, x0 = N ? 44 : 58, sp = (cw - x0 - 4) / 6, now = i ? kids[i - 1] : null, ok = i ? marks[i - 1] : false; geo = { x0, sp, rh: ch / 3, cw };
        k.path(`M18,0H${cw}V${ch}H0V18Z`, C.mid, 1.5, { fill: C.light });
        GRP.forEach(([name, list], g) => {
          const y = (g + 0.5) * ch / 3; if (g) k.line(10, g * ch / 3, cw - 10, g * ch / 3, C.line, 1); k.text(N ? 8 : 14, y + 5, name, { size: 15, bold: true });
          list.forEach((s, v) => { const x = x0 + sp * (g ? v * 2 + 1 : v + 0.5), w = want[g] === v, punched = now && now[g] === v; k.text(x, y - (N ? 15 : 19), s, { size: N ? 13 : 15, mid: true, bold: w, fill: w ? C.red : C.ink }); if (w) k.dot(x, y + 2, N ? 14 : 17, punched ? '#f0b9a6' : 'none', { stroke: C.red, 'stroke-width': 3 }); k.dot(x, y + 2, N ? 8 : 10, punched ? C.hole : 'none', { stroke: punched ? C.hole : C.mid, 'stroke-width': 1.5 }); k.text(x, y + (N ? 29 : 36), cnt[g][v], { size: N ? 13 : 14, mid: true, bold: true, fill: cnt[g][v] ? C.blue : C.dim }); });
        });
        // 계수기
        const R = N ? 40 : Math.min((W - cw) / 2 - 16, ch / 2 - 36), cx = N ? 52 : cw + (W - cw) / 2 + 8, cy = N ? ch + 54 : ch / 2 + 5, a = (v) => v / 50 * Math.PI * 2 - Math.PI / 2, p = (v, q) => [cx + Math.cos(a(v)) * q, cy + Math.sin(a(v)) * q];
        if (N) k.path(`M${cx},${ch}V${cy - R}`, ok ? C.red : C.mid, ok ? 4 : 2); else k.path(`M${cw},${cy}H${cx - R}`, ok ? C.red : C.mid, ok ? 4 : 2);
        k.dot(cx, cy, R, C.light, { stroke: ok ? C.red : C.ink, 'stroke-width': ok ? 3 : 1.5 }); for (let v = 0; v < 50; v++) { const big = v % 10 === 0; if (N && v % 5) continue; k.line(...p(v, R - 3), ...p(v, R - (big ? 11 : 7)), C.ink, big ? 2 : 1); if (big && !N) k.mark(...p(v, R - 23), v, { size: 14, bold: true }); }
        k.line(cx, cy, ...p(needle, R - (N ? 10 : 13)), C.red, 3.5); k.dot(cx, cy, 5, C.ink);
        if (N) { k.text(cx + R + 18, cy - 8, label(), { size: 16, bold: true, fill: C.red }); k.text(cx + R + 18, cy + 20, `${hit}장`, { size: 24, bold: true }); k.text(W - 2, cy + 20, `넣은 카드 ${i}장`, { size: 14, end: true, fill: C.soft }); }
        else { const s = label(); k.text(cx, 17, s, { size: Math.min(17, (W - cw - 4) / s.length * 1.25), bold: true, mid: true, fill: C.red }); k.text(cx, cy + R + 32, `${hit}장`, { size: 26, bold: true, mid: true }); k.text(0, my - 10, `넣은 카드 ${i}장`, { size: 14, fill: C.soft }); k.text(W, my - 10, '빨간 카드가 센 카드입니다.', { size: 14, end: true, fill: C.soft }); }
        // 카드 마흔 장
        const mw = W / 10; kids.forEach((c, j) => { const x = (j % 10) * mw + 1.5, y = my + Math.floor(j / 10) * (mh + 4), in_ = j < i, w = mw - 4; k.path(`M${x + 5},${y}H${x + w}V${y + mh}H${x}V${y + 5}Z`, j === i - 1 ? C.ink : in_ && marks[j] ? C.red : C.mid, j === i - 1 ? 2 : 1, { fill: in_ ? (marks[j] ? C.red : C.light) : 'none' }); if (in_) c.forEach((v, g) => k.dot(x + 6 + (w - 12) * (g ? (v * 2 + 1) / 6 : (v + 0.5) / 6), y + mh * (g + 0.6) / 3.2, N ? 1.6 : 2.2, marks[j] ? C.light : C.hole)); });
      },
      tap(x, y) {
        const g = Math.floor(y / geo.rh); if (g < 0 || g > 2 || x > geo.cw) return; const v = clamp(Math.floor((x - geo.x0) / (g ? geo.sp * 2 : geo.sp)), 0, 5); if (v >= GRP[g][1].length) return;
        A.halt(); want[g] = want[g] === v ? null : v; reset(); k.redraw(); k.say(`이제 <b>${label()}</b> 카드를 셉니다. 카드를 처음부터 넣어 보세요.`);
      }
    });
    k.row(); k.btn('한 장 넣기', () => { A.halt(); one(); });
    const A = k.play({ one: '', auto: '모두 넣기', ms: 75, step() { if (i >= 40) reset(); feed(); if (i >= 40) { fin(); return false; } k.say(`카드를 넣고 있습니다. ${i}장 가운데 <b>${hit}장</b>이 ${label()} 카드입니다.`); } });
    k.btn('처음부터', () => { A.halt(); reset(); k.redraw(); k.say(`<b>${label()}</b> 카드를 셉니다. 카드를 넣어 보세요.`); });
    reset(); feed(); k.say('지어낸 학생 40명의 카드입니다. 1890년 미국 인구조사에서도 이렇게 카드의 구멍으로 사람을 셌습니다.');
    k.peek = () => ({ want: [...want], i, hit, cnt: cnt.map((c) => [...c]), kids, marks: [...marks], needle, on: A.on, geo });
    k.start();
  };

  // 28·29가 함께 쓰는 원판과 바퀴. d는 가운데에서 떨어진 정도(-1~1), ang은 원판이 돈 각, roll은 바퀴 겉이 움직인 길이
  const disc = (k, cx, cy, R, d, ang, roll, o = {}) => {
    const { C } = k, n = o.rings || 5, x = cx + d * R * 0.9; k.dot(cx, cy, R, C.light, { stroke: C.ink, 'stroke-width': 2 }); for (let i = 1; i <= n; i++) k.dot(cx, cy, R * 0.9 * i / n, 'none', { stroke: C.line, 'stroke-width': 1 });
    for (let i = 0; i < 6; i++) { const a = ang + i * Math.PI / 3; k.line(cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R, i ? C.line : C.mid, i ? 1.5 : 4); } k.dot(cx, cy, 4, C.ink);
    k.line(cx - R - 8, cy, o.axle || cx + R + 8, cy, C.soft, 5); if (Math.abs(d) > 0.01) k.line(cx, cy, x, cy, o.bar || C.red, 5);
    const w = o.w || 9, h = o.h || R * 0.34, id = 'wh' + Math.round(cx) + '_' + Math.round(cy) + '_' + Math.round(k.W), cp = k.put('clipPath', { id }); k.put('rect', { x: x - w, y: cy - h, width: w * 2, height: h * 2, rx: 4 }, cp);
    k.rect(x - w, cy - h, w * 2, h * 2, C.ink, { rx: 4 }); const g = k.put('g', { 'clip-path': `url(#${id})` }), s = 11, off = ((roll % s) + s) % s; for (let y = cy - h - s; y < cy + h + s; y += s) k.put('line', { x1: x - w, x2: x + w, y1: y + off, y2: y + off, stroke: C.gold, 'stroke-width': 2.5 }, g);
  };
  const sg = (v, n = 1) => { const s = Math.abs(v).toFixed(n); return (v < 0 && +s ? '−' : '') + s; };

  // 28 기계식 적분기
  SIM_MAP[28] = function () {
    const END = 10, PRE = { flat: () => 3, ramp: (t) => 0.6 * t, wave: (t) => 4 * Math.sin(t * Math.PI / 5) };
    let mode = 'hand', r = 3, t = 0, turn = 0, rec = [[0, 3]], run = null, hold = false, geo = {};
    const area = () => rec.reduce((s, [b, v], i) => (i ? s + (b - rec[i - 1][0]) * (v + rec[i - 1][1]) / 2 : 0), 0);
    const reset = () => { t = turn = 0; if (mode !== 'hand') r = PRE[mode](0); rec = [[0, r]]; };
    const move = (dt) => {   // 원판이 h만큼 도는 동안 바퀴는 r × h만큼 돈다
      const h = Math.min(dt * 1.25, END - t); if (mode === 'hand') { rec.push([t, r]); turn += r * h; t += h; } else for (let i = 0; i < 8; i++) { turn += PRE[mode](t + h / 16) * h / 8; t += h / 8; }
      if (mode !== 'hand') r = PRE[mode](t); if (END - t < 1e-6) t = END; rec.push([t, r]);
    };
    const where = () => (Math.abs(r) < 0.05 ? '바퀴가 한가운데 있습니다. 원판이 돌아도 <b>바퀴는 돌지 않습니다.</b>' : r < 0 ? `바퀴가 가운데를 지나 반대쪽 ${sg(-r)}칸에 있습니다. <b>거꾸로 돌아</b> 쌓인 수가 줄어듭니다.` : `바퀴가 가운데에서 ${sg(r)}칸 떨어져 있습니다. 원판이 1만큼 돌면 바퀴는 <b>${sg(r)}</b>만큼 돕니다.`);
    const fin = () => k.say(`바퀴가 돈 양은 <b>${sg(turn)}</b>이고 그래프에 칠한 넓이도 <b>${sg(area())}</b>입니다.` + (mode === 'wave' ? ' 반대쪽에서 거꾸로 돈 만큼 빠졌습니다.' : mode === 'ramp' ? ' 천천히 시작했지만 일정하게 3칸에 둔 것과 같습니다.' : ''));
    const halt = () => { if (run) run(); run = null; B.textContent = t > 0 && t < END ? '이어서 돌리기' : '원판 돌리기'; };
    const go = () => { if (t >= END) reset(); if (run) run(); B.textContent = '멈추기'; run = k.frames((dt) => { move(dt); k.redraw(); if (t >= END) { halt(); fin(); return false; } k.say(where()); }); };
    const k = lab({
      todo: '바퀴를 좌우로 끕니다. 바깥쪽에 둘수록 바퀴가 빨리 돕니다.',
      ratio: (W) => (W < 480 ? 1.04 : 0.62), tall: 0.66,
      down(x, y) { if (Math.abs(y - geo.cy) > geo.R + 14 || Math.abs(x - geo.cx) > geo.R + 16) return false; hold = true; mode = 'hand'; P.set('hand'); if (t >= END) { r = clamp((x - geo.cx) / geo.u, -6, 6); reset(); } this.move(x); },
      move(x) { if (!hold) return; r = clamp((x - geo.cx) / geo.u, -6, 6); if (Math.abs(r) < 0.12) r = 0; if (!t) rec = [[0, r]]; k.redraw(); k.say(where()); },
      up() { hold = false; },
      draw(k) {
        const { C, W, H, narrow: N } = k, R = N ? 84 : Math.min(W * 0.235, H * 0.42), cx = R + 12, cy = N ? R + 4 : H * 0.5, u = R * 0.9 / 6; geo = { R, cx, cy, u };
        const gx = N ? 8 : cx + R + 42, gw = W - gx - 6, gy = N ? 2 * R + 34 : 128, gh = H - gy - (N ? 6 : 8), mid = gy + gh / 2, X = (v) => gx + v / END * gw, Y = (v) => mid - v / 6.5 * gh / 2, tx = N ? cx + R + 20 : gx;
        k.text(tx, N ? 26 : 30, '바퀴가 돈 양', { size: 15, bold: true }); const bw = N ? W - tx : 170, by = N ? 36 : 40; k.rect(tx, by, bw, 50, C.hole); k.text(tx + bw - 12, by + 36, sg(turn), { size: 32, bold: true, end: true, fill: C.gold });
        k.line(cx + R, cy, N ? cx + R + 12 : cx + R + 20, cy, C.soft, 5); k.path(N ? `M${cx + R + 12},${cy}V${by + 25}H${tx}` : `M${cx + R + 20},${cy}V${by + 25}H${tx}`, C.soft, 5);
        disc(k, cx, cy, R, r / 6, t * 0.9, -turn * u * 0.9, { rings: 6, axle: N ? cx + R + 12 : cx + R + 20 });
        // 바퀴 자리를 시간에 따라 적은 그래프
        k.rect(gx, gy, gw, gh, C.light); for (let v = 0; v <= 10; v += 2) k.line(X(v), gy, X(v), gy + gh, C.line, 1);
        const shape = (f) => `M${X(0)},${mid}` + rec.map(([a, v]) => `L${X(a).toFixed(1)},${Y(f(v)).toFixed(1)}`).join('') + `L${X(t)},${mid}Z`; if (t) { k.path(shape((v) => Math.max(v, 0)), null, 0, { fill: C.sky }); k.path(shape((v) => Math.min(v, 0)), null, 0, { fill: C.rose }); }
        k.line(gx, mid, gx + gw, mid, C.ink, 1.5); if (rec.length > 1) k.path('M' + rec.map(([a, v]) => `${X(a).toFixed(1)},${Y(v).toFixed(1)}`).join('L'), C.red, 3); k.dot(X(t), Y(r), 6, C.red);
        k.text(gx, gy - 9, '바퀴 자리', { size: 14, bold: true, fill: C.red }); k.text(gx + gw - 6, gy + gh - 8, '시간', { size: 14, end: true, fill: C.soft }); if (t) k.text(gx + gw, gy - 9, `칠한 넓이 ${sg(area())}`, { size: 15, bold: true, end: true });
      }
    });
    const B = k.btn('원판 돌리기', () => (run ? (halt(), k.say(where())) : go()), true);
    const P = k.pick('바퀴를 움직이는 법', [['hand', '손으로'], ['flat', '일정하게'], ['ramp', '점점 멀리'], ['wave', '왔다 갔다']], mode, (v) => { halt(); mode = v; reset(); k.redraw(); if (v === 'hand') { halt(); k.say('바퀴를 끌어 자리를 정하고 원판을 돌려 보세요.'); } else go(); });
    k.say('바퀴 자리를 <b>빠르기</b>로 보면 바퀴가 돈 양은 <b>간 거리</b>가 됩니다. 원판을 돌려 보세요.');
    k.peek = () => ({ mode, r, t, turn, area: area(), run: !!run, geo });
    k.start();
  };

  // 29 미분해석기
  SIM_MAP[29] = function () {
    const Q = {
      cool: { T: 20, unit: '분', lo: 0, hi: 100, s: [90], min: 25, max: 100, par: [0.05, 0.4, 0.01, 0.15], name: '식는 빠르기', y: '물의 온도', f: ([y], p) => [-p * (y - 20)], sol: ([y], p, t) => [20 + (y - 20) * Math.exp(-p * t)], top: [26] },
      rumor: { T: 12, unit: '시간', lo: 0, hi: 44, s: [2], min: 1, max: 38, par: [0.2, 1.5, 0.05, 0.8], name: '퍼지는 빠르기', y: '소문을 들은 사람', f: ([y], p) => [p * y * (1 - y / 40)], sol: ([y], p, t) => [40 / (1 + (40 / y - 1) * Math.exp(-p * t))], top: [15] },
      swing: { T: 12, unit: '초', lo: -6, hi: 6, s: [4, 0], min: -5, max: 5, par: [0.6, 2.4, 0.1, 1.5], name: '되돌리는 힘', y: '추의 자리', f: ([y, v], p) => [v, -p * p * y], sol: ([y, v], p, t) => [y * Math.cos(p * t) + v / p * Math.sin(p * t), -y * p * Math.sin(p * t) + v * Math.cos(p * t)], top: [12, 29] }
    };
    let id = 'cool', q = Q.cool, p = q.par[3], s = [...q.s], t = 0, path = [[0, s[0]]], base = { t: 0, s: [...s] }, run = null, hold = false, geo = {}, same = true;
    const exact = (x) => q.sol(base.s, p, x - base.t);
    const reset = () => { t = 0; s = [...q.s]; path = [[0, s[0]]]; base = { t: 0, s: [...s] }; same = true; };
    // 원판이 조금 도는 동안 바퀴가 자기 자리만큼 돌고, 그 결과가 다시 바퀴 자리를 정한다
    const move = (dt) => { const n = 40, h = Math.min(dt * q.T / 7, q.T - t) / n; for (let i = 0; i < n; i++) { const a = q.f(s, p), m = q.f(s.map((v, j) => v + a[j] * h / 2), p); s = s.map((v, j) => v + m[j] * h); } t += h * n; if (q.T - t < 1e-6) t = q.T; path.push([t, s[0]]); };
    const now = () => {
      const d = q.f(s, p)[0], at = t < 0.05 ? '' : `${t.toFixed(0)}${q.unit}이 지나 `.replace('초이', '초가');
      if (id === 'cool') return `${at}물은 <b>${s[0].toFixed(0)}도</b>입니다. 지금은 1분에 ${sg(Math.abs(d))}도씩 식습니다.`;
      if (id === 'rumor') return `${at}<b>${s[0].toFixed(0)}명</b>이 들었습니다. 지금은 1시간에 ${sg(d)}명씩 늘어납니다.`;
      return `${at}추는 ${Math.abs(s[0]) < 0.1 ? '한가운데' : `${s[0] > 0 ? '오른쪽' : '왼쪽'} ${sg(Math.abs(s[0]))}칸`}에 있습니다. 멀리 갈수록 되돌리는 힘이 커집니다.`;
    };
    const fin = () => {
      const e = exact(t)[0], ok = ` 공식으로 구한 값은 ${sg(e)}${id === 'cool' ? '도' : id === 'rumor' ? '명' : '칸'}입니다.`;
      k.say(id === 'cool' ? `20분 뒤 물은 <b>${sg(s[0])}도</b>입니다.${ok} 방 온도에 가까울수록 바퀴가 가운데로 와서 천천히 식습니다.` : id === 'rumor' ? `12시간 뒤 <b>${sg(s[0])}명</b>이 들었습니다.${ok} 못 들은 사람이 줄면 바퀴가 가운데로 와서 더 늘지 않습니다.` : `12초 뒤 추는 <b>${sg(s[0])}칸</b>에 있습니다.${ok}${same ? ` 한 번 오가는 데 ${(2 * Math.PI / p).toFixed(1)}초가 걸립니다.` : ''}`);
    };
    const halt = () => { if (run) run(); run = null; B.textContent = t > 0 && t < q.T ? '이어서 그리기' : '그리기'; };
    const go = () => { if (t >= q.T) reset(); B.textContent = '멈추기'; run = k.frames((dt) => { move(dt); k.redraw(); if (t >= q.T) { halt(); fin(); return false; } k.say(now()); }); };
    const k = lab({
      todo: '빨간 점을 위아래로 끌어 처음 값을 정하고 그리기를 누릅니다.',
      ratio: (W) => (W < 480 ? 0.94 : 0.58), tall: 0.64,
      down(x, y) { if (x < geo.x0 - 14 || y > geo.y1 + 10 || (t > 0 && t < q.T)) return false; hold = true; this.move(x, y); },
      move(x, y) { if (!hold) return; q.s[0] = clamp(Math.round((q.hi - (y - geo.y0) / (geo.y1 - geo.y0) * (q.hi - q.lo)) * (id === 'swing' ? 10 : 1)) / (id === 'swing' ? 10 : 1), q.min, q.max); reset(); k.redraw(); k.say(now()); },
      up() { hold = false; },
      draw(k) {
        const { C, W, H, narrow: N } = k, two = id === 'swing', lw = N ? W : W * 0.36, R = N ? 48 : two ? Math.min(62, (H - 110) / 4) : Math.min(lw * 0.42, H * 0.26), x0 = N ? 38 : lw + 46, x1 = W - 6, y0 = 22, y1 = N ? H - 2 * R - 62 : H - 30; geo = { x0, x1, y0, y1 };
        const X = (v) => x0 + v / q.T * (x1 - x0), Y = (v) => y1 - (v - q.lo) / (q.hi - q.lo) * (y1 - y0), der = q.f(s, p), zero = id === 'cool' ? 20 : 0, px = X(t), py = Y(s[0]);
        // 그래프
        k.rect(x0, y0, x1 - x0, y1 - y0, C.light); const st = id === 'cool' ? 20 : id === 'rumor' ? 10 : 2; for (let v = Math.ceil(q.lo / st) * st; v <= q.hi; v += st) { k.line(x0, Y(v), x1, Y(v), C.line, 1); k.text(x0 - 7, Y(v) + 5, sg(v, 0), { size: 13, end: true, fill: C.soft }); }
        for (let v = 0; v <= q.T; v += id === 'cool' ? 5 : 2) k.text(X(v) + (v === q.T ? 4 : 0), y1 + 17, v === q.T ? v + q.unit : v, { size: 13, mid: v < q.T, end: v === q.T, fill: C.soft }); k.text(x0, 14, q.y, { size: 14, bold: true });
        if (id === 'cool') { k.line(x0, Y(20), x1, Y(20), C.blue, 1.5, { 'stroke-dasharray': '2 5' }); k.text(x1 - 6, Y(20) + 17, '방 온도 20도', { size: 13, end: true, fill: C.blue }); } if (id === 'rumor') { k.line(x0, Y(40), x1, Y(40), C.blue, 1.5, { 'stroke-dasharray': '2 5' }); k.text(x0 + 8, Y(40) + 17, '모두 40명', { size: 13, fill: C.blue }); } if (two) k.line(x0, Y(0), x1, Y(0), C.ink, 1.2);
        let d = ''; for (let i = 0; i <= 60; i++) { const v = t + (q.T - t) * i / 60; d += `${i ? 'L' : 'M'}${X(v).toFixed(1)},${Y(clamp(exact(v)[0], q.lo, q.hi)).toFixed(1)}`; } if (t < q.T) k.path(d, C.mid, 2.5, { 'stroke-dasharray': '1 7' });
        if (path.length > 1) k.path('M' + path.map(([a, v]) => `${X(a).toFixed(1)},${Y(v).toFixed(1)}`).join('L'), C.red, 3.5);
        if (id !== 'rumor') k.line(px, Y(zero), px, py, C.blue, 4); k.dot(px, py, t ? 7 : 10, C.red, { stroke: C.light, 'stroke-width': 2 }); if (!t) { const a = py - 15 > y0 + 8, b = py + 15 < y1 - 8; if (a) k.tri(px, py - 18, 6, C.red); if (b) k.path(`M${px - 6},${py + 14}h12l-6,10Z`, null, 0, { fill: C.red }); }
        // 원판과 바퀴
        const top = q.top, cap = id === 'cool' ? [`1분에 ${sg(der[0])}도`] : id === 'rumor' ? [`1시간에 +${sg(der[0])}명`] : [`빠르기 ${sg(der[0])}`, `힘 ${sg(der[1])}`], note = id === 'cool' ? ['방 온도와 차이가 클수록', '바퀴가 바깥으로 갑니다.'] : id === 'rumor' ? ['들은 사람과 못 들은 사람이', '모두 많아야 바깥으로 갑니다.'] : [];
        const at = N ? (two ? [[R + 10, H - R - 10], [W / 2 + R + 10, H - R - 10]] : [[R + 10, H - R - 10]]) : two ? [[R + 12, R + 32], [R + 12, H - R - 34]] : [[lw * 0.47, R + 44]], bars = [C.blue, C.blue];
        at.forEach(([cx, cy], i) => {
          const px2 = R * 0.9 * 0.05, dd = clamp(der[i] / top[i], -1, 1); disc(k, cx, cy, R, dd, t / q.T * 26, -(s[i] - q.s[i]) / top[i] * R * 0.9 * 26 / q.T, { rings: 3, w: N ? 7 : 8, h: R * 0.36, bar: bars[i], axle: cx + R + 8 });
          const wide = !N && !two; if (wide) { k.text(cx, 26, '바퀴 자리', { size: 14, mid: true, fill: C.soft }); k.text(cx, cy + R + 30, cap[0], { size: 20, bold: true, mid: true, fill: C.blue }); note.forEach((n, j) => k.text(cx, cy + R + 58 + j * 21, n, { size: 14, mid: true, fill: C.soft })); }
          else if (two) { if (N) k.text(cx - R, cy - R - 12, ['자리를 만드는 원판', '빠르기를 만드는 원판'][i], { size: 13, fill: C.soft }); else { k.text(2, cy - R - 12, ['자리를 만드는 원판', '빠르기를 만드는 원판'][i], { size: 14, fill: C.soft }); k.text(cx + R + 16, cy - 8, ['빠르기', '힘'][i], { size: 14, fill: C.soft }); k.text(cx + R + 16, cy + 16, sg(der[i]), { size: 19, bold: true, fill: C.blue }); } }
          else { k.text(cx + R + 22, cy - 24, cap[0], { size: 19, bold: true, fill: C.blue }); note.forEach((n, j) => k.text(cx + R + 22, cy + 4 + j * 21, n, { size: 14, fill: C.soft })); }
        });
      }
    });
    const B = k.btn('그리기', () => (run ? halt() : go()), true);
    k.pick('풀 문제', [['cool', '식는 물'], ['rumor', '퍼지는 소문'], ['swing', '흔들리는 추']], id, (v) => { halt(); id = v; q = Q[v]; p = q.par[3]; reset(); halt(); S.scale(q.name, ...q.par); k.redraw(); k.say(v === 'rumor' ? '40명 가운데 <b>2명</b>이 소문을 들었습니다. 만나는 사람마다 소문을 전합니다.' : v === 'swing' ? '원판 두 개를 이었습니다. 한 원판이 <b>빠르기</b>를 만들고 다른 원판이 <b>자리</b>를 만듭니다.' : first); });
    const first = '원판은 일정하게 돌고 바퀴가 돈 만큼 펜이 움직입니다. 펜의 높이가 다시 <b>바퀴 자리</b>를 정합니다.';
    k.row(); const S = k.range(q.name, ...q.par, (v) => { const e = exact(t); if (t > 0 && t < q.T) same = false; p = v; base = { t, s: t > 0 && t < q.T ? e : [...q.s] }; if (t >= q.T) { reset(); halt(); } k.redraw(); if (!run) k.say(now()); }, (v) => v.toFixed(2));
    k.say(first);
    k.peek = () => ({ id, p, s: [...s], t, exact: exact(t), T: q.T, run: !!run, path: path.length, start: [...q.s], geo });
    k.start();
  };

  // 30 전자식 아날로그 컴퓨터
  SIM_MAP[30] = function () {
    const G = { earth: ['지구', 9.8], mars: ['화성', 3.7], moon: ['달', 1.6] }, T = 6, DT = 1 / 400;
    let w = 'earth', g = 9.8, e = 0.75, h0 = 4, tr = [], hits = [], tops = [], t = 0, geo = {};
    // 중력을 쌓아 빠르기를, 빠르기를 쌓아 높이를 만든다
    const solve = () => {
      let y = h0, v = 0, top = 0; tr = [[y, v]]; hits = []; tops = [];
      for (let i = 1; i <= T / DT; i++) {
        let left = DT, n = 0; while (left > 1e-9 && n++ < 6) { const ny = y + v * left - g * left * left / 2; if (ny >= 0) { const nv = v - g * left; if (v > 0 && nv <= 0) tops.push(y + v * v / (2 * g)); v = nv; y = ny; left = 0; } else { const hit = (v + Math.sqrt(v * v + 2 * g * y)) / g; v = -(v - g * hit) * e; y = 0; left -= hit; hits.push(i * DT - left); if (v < 0.08) { v = 0; left = 0; } } if (v === 0 && y === 0) left = 0; }
        if (y === 0 && v === 0) { while (tr.length <= T / DT) tr.push([0, 0]); break; } tr.push([y, v]);
      }
    };
    const at = (x) => tr[clamp(Math.round(x / DT), 0, tr.length - 1)];
    const tell = (why) => k.say(why === 'e' ? `튈 때마다 빠르기가 ${Math.round(e * 100)}%로 줄고, 튀어 오르는 높이는 <b>${Math.round(e * e * 100)}%</b>로 줄어듭니다.` : `${G[w][0]}에서는 ${h0}m를 떨어지는 데 <b>${hits[0].toFixed(2)}초</b>가 걸립니다.` + (w === 'earth' ? '' : ` 지구에서는 ${Math.sqrt(2 * h0 / 9.8).toFixed(2)}초입니다.`) + (why === 'first' ? ' 값을 바꾸면 곡선이 바로 바뀝니다.' : ''));
    const k = lab({
      todo: '튀는 공을 전압으로 흉내 냅니다. 중력과 처음 높이를 바꿔 보세요.',
      ratio: (W) => (W < 480 ? 0.92 : 0.62), tall: 0.68,
      draw(k) {
        const { C, W, H, narrow: N } = k, tw = N ? 52 : 92, mh = N ? 104 : Math.min(134, H * 0.34), sh = H - mh - (N ? 30 : 34), sx = tw + (N ? 10 : 18), sw = W - sx, [y, v] = at(t), base = sh - 26, u = (base - 22) / 5, X = (q) => sx + 10 + q / T * (sw - 20), Y = (q) => base - q * u; geo = { sx, sw, sh };
        // 공이 튀는 모습
        k.rect(0, 0, tw, sh, C.light); for (let m = 0; m <= 5; m++) { k.line(0, Y(m), m % 5 ? 7 : 12, Y(m), C.mid, 1.5); if (m && (!N || m === 5)) k.text(N ? 14 : 16, Y(m) + 5, m + (m === 5 ? 'm' : ''), { size: 13, fill: C.soft }); } k.rect(0, base, tw, sh - base, C.line); k.line(0, base, tw, base, C.ink, 2); const br = N ? 8 : 11; k.dot(tw * (N ? 0.72 : 0.66), Y(y) - br, br, C.red);
        // 오실로스코프
        k.rect(sx, 0, sw, sh, C.hole, { rx: N ? 8 : 12 }); for (let i = 0; i <= 6; i++) k.line(X(i), 10, X(i), base, '#3a3424', 1); for (let m = 0; m <= 5; m++) k.line(sx + 10, Y(m), sx + sw - 10, Y(m), m ? '#3a3424' : '#6b6040', 1);
        let d = ''; for (let i = 0; i < tr.length; i += 6) d += `${i ? 'L' : 'M'}${X(i * DT).toFixed(1)},${Y(tr[i][0]).toFixed(1)}`; k.path(d, C.gold, 2.5); k.line(X(t), 10, X(t), base, '#8d7c4b', 1); k.dot(X(t), Y(y), 6, '#fff3cf'); for (let i = 0; i <= 6; i += N ? 2 : 1) k.text(X(i), sh - 8, i + (i === 6 ? '초' : ''), { size: 13, mid: i < 6 && i > 0, end: i === 6, fill: '#cdbd90' });
        // 전압계 셋
        const mw = (W - (N ? 2 * 16 : 2 * 46)) / 3, my = sh + (N ? 26 : 30), R = Math.min(mw * 0.42, mh - 44);
        [['중력', -g], ['빠르기', v], ['높이', y]].forEach(([name, val], i) => {
          const x = i * (mw + (N ? 16 : 46)), cx = x + mw / 2, cy = my + R + 6, a = (q) => -Math.PI / 2 + clamp(q, -10.5, 10.5) / 10 * 1.15, pt = (q, r) => [cx + Math.cos(a(q)) * r, cy + Math.sin(a(q)) * r]; k.rect(x, my - 8, mw, H - my + 8, C.light, { stroke: C.mid, 'stroke-width': 1.5 }); k.path(`M${pt(-10, R)}A${R},${R} 0 0 1 ${pt(10, R)}`, C.mid, 2); for (let q = -10; q <= 10; q += 5) k.line(...pt(q, R), ...pt(q, R - 7), q ? C.mid : C.ink, q ? 1.5 : 2.5);
          k.line(cx, cy, ...pt(val, R - 3), C.red, 3); k.dot(cx, cy, 4, C.ink); k.text(cx, H - (N ? 8 : 10), `${name} ${sg(val)}V`, { size: N ? 14 : 16, bold: true, mid: true }); if (i) k.arrow(x - (N ? 15 : 42), cy - 10, x - 2, cy - 10, C.red, N ? 2 : 3, N ? 8 : 12); if (i && !N) k.text(x - 23, cy - 20, '쌓기', { size: 14, mid: true, bold: true, fill: C.red });
        });
      }
    });
    k.pick('중력', Object.entries(G).map(([v, [n]]) => [v, n]), w, (v) => { w = v; g = G[v][1]; solve(); k.redraw(); tell(); });
    const turn = () => { let stop = k.frames((dt) => { t += dt * 1.5; if (t > T) t = 0; k.redraw(); }); return () => { stop(); stop = null; }; }; let run = null;
    const B = k.btn('멈추기', () => { if (run) { run(); run = null; B.textContent = '이어서 보기'; const [y, v] = at(t); k.say(`${t.toFixed(1)}초에 공은 ${y.toFixed(1)}m 높이에 있습니다. 이 컴퓨터는 1m를 1볼트로 나타내서 전압계가 <b>${y.toFixed(1)}V</b>를 가리킵니다.`); } else { run = turn(); B.textContent = '멈추기'; tell(); } });
    k.row(); k.range('처음 높이', 1, 5, 0.5, h0, (v) => { h0 = v; solve(); k.redraw(); tell(); }, (v) => `${v}m`); k.range('튀는 정도', 0.3, 0.95, 0.05, e, (v) => { e = v; solve(); k.redraw(); tell('e'); }, (v) => v.toFixed(2));
    solve(); run = turn(); tell('first');
    k.peek = () => ({ w, g, e, h0, hits: [...hits], tops: [...tops], t, y: at(t)[0], v: at(t)[1], tr, DT, run: !!run });
    k.start();
  };

  // 31 릴레이식 계산기
  SIM_MAP[31] = function () {
    let mode = 'one', sw = [0, 0], arm = [0, 0], spin = null, seen = { '00': 1 }, geo = {};
    let up = [1, 0, 1, 1], dn = [0, 1, 1, 0], c = [0, 0, 0, 0, 0], wait = 0, tick = null;   // 네 자리는 1의 자리부터 적는다
    // 전지에서 전등까지 실제로 이어진 길을 찾는다
    const live = () => {
      const pole = (p, n) => (p > 0.95 ? [n, n + 't'] : p < 0.05 ? [n, n + 'b'] : null), E = [['bat', 'a1'], ['a1t', 'b1b'], ['a1b', 'b1t'], ['b1', 'S'], ['bat', 'a2'], ['a2t', 'b2'], ['b2t', 'C'], pole(arm[0], 'a1'), pole(arm[1], 'b1'), pole(arm[0], 'a2'), pole(arm[1], 'b2')].filter(Boolean);
      const go = (n, end, used) => { if (n === end) return []; for (let i = 0; i < E.length; i++) { const [x, y] = E[i]; if (used.includes(i) || (x !== n && y !== n)) continue; const more = go(x === n ? y : x, end, [...used, i]); if (more) return [x + y, ...more]; } return null; };
      const S = go('bat', 'S', []), K = go('bat', 'C', []); return { S: !!S, K: !!K, on: new Set([...(S || []), ...(K || [])]) };
    };
    const SAY = { '00': '전자석이 둘 다 쉬고 있어 전등까지 이어진 길이 없습니다. 0 + 0 = 0입니다.', '10': '가의 전자석이 접점을 끌어올려 <b>합</b> 전등으로 가는 길이 이어졌습니다. 1 + 0 = 1입니다.', '01': '나의 전자석이 접점을 끌어올려 <b>합</b> 전등으로 가는 길이 이어졌습니다. 0 + 1 = 1입니다.', '11': '접점이 모두 올라가 합으로 가는 길은 끊기고 <b>올림</b>으로 가는 길이 이어졌습니다. 1 + 1은 이진수로 10, 곧 2입니다.' };
    const pull = () => { if (spin) spin(); spin = k.frames((dt) => { let moving = false; arm = arm.map((p, i) => { const q = clamp(p + (sw[i] ? 1 : -1) * dt / 0.2, 0, 1); if (q !== sw[i]) moving = true; return q; }); k.redraw(); if (!moving) { spin = null; seen[sw.join('')] = 1; k.redraw(); k.say(SAY[sw.join('')]); return false; } }); };
    const val = (b) => b.reduce((s, v, i) => s + v * 2 ** i, 0), sumBits = () => [0, 1, 2, 3].map((i) => up[i] ^ dn[i] ^ c[i]).concat(c[4]);
    const ripple = () => {
      if (tick) tick(); wait = 0; k.redraw();
      tick = k.every(330, () => { const n = [0, ...[0, 1, 2, 3].map((i) => (up[i] + dn[i] + c[i] > 1 ? 1 : 0))]; if (n.every((v, i) => v === c[i])) { tick(); tick = null; k.redraw(); return k.say(`${val(up)} + ${val(dn)} = <b>${val(sumBits())}</b>입니다. ` + (wait ? `올림이 왼쪽으로 넘어가느라 접점이 <b>${wait}번</b> 차례로 움직였습니다.` : '올림이 바뀌지 않아 바로 답이 나왔습니다.')); } c = n; wait++; k.redraw(); });
    };
    const k = lab({
      todo: '가와 나를 눌러 전기를 켜고 끕니다. 전자석이 접점을 끌어당깁니다.',
      ratio: (W) => (W < 480 ? 1 : 0.64), tall: 0.7,
      draw(k) {
        const { C, W, H, narrow: N } = k;
        if (mode === 'four') {
          const lw = N ? 42 : 62, rw = N ? 44 : 84, cw = (W - lw - rw) / 5, b = Math.min(cw - 6, (H - 100) / 3.5, 78), X = (i) => lw + (4 - i + 0.5) * cw, y0 = 24, yc = y0 + 34, gap = (H - yc - 24 - 3 * b - 8) / 3, ya = yc + 24 + gap * 0.4, yb = ya + b + gap, ys = yb + b + gap * 1.5, s = sumBits(); geo = { four: true, X: [0, 1, 2, 3, 4].map(X), b, ya, yb };
          k.text(0, yc + 5, '올림', { size: 15, bold: true, fill: C.red }); [['가', ya], ['나', yb], ['합', ys]].forEach(([n, y]) => k.text(0, y + b / 2 + 6, n, { size: 17, bold: true })); k.line(lw - 4, ys - gap * 0.75, W, ys - gap * 0.75, C.ink, 2);
          for (let i = 0; i < 5; i++) {
            k.text(X(i), 14, 2 ** i, { size: 15, mid: true, fill: C.soft }); if (i && c[i]) { k.path(`M${X(i - 1)},${ya - 3}V${yc}H${X(i) + 13}`, C.red, 3); k.tri(0, 0, 0, C.red); k.dot(X(i), yc, 13, C.red); k.mark(X(i), yc, 1, { size: 16, bold: true, fill: C.light }); } else if (i) k.dot(X(i), yc, 4, C.line);
            if (i < 4) [[up, ya], [dn, yb]].forEach(([v, y]) => { k.rect(X(i) - b / 2, y, b, b, v[i] ? C.ink : C.light, { stroke: C.ink, 'stroke-width': 1.5 }); k.mark(X(i), y + b / 2, v[i], { size: b * 0.5, bold: true, fill: v[i] ? C.gold : C.soft }); });
            k.dot(X(i), ys + b / 2, b * 0.46, s[i] ? C.gold : C.light, { stroke: C.ink, 'stroke-width': 1.5 }); k.mark(X(i), ys + b / 2, s[i], { size: b * 0.48, bold: true, fill: s[i] ? C.ink : C.soft });
          }
          [[val(up), ya], [val(dn), yb], [val(s), ys]].forEach(([v, y], i) => k.text(W - 4, y + b / 2 + 9, v, { size: N ? 22 : 30, bold: true, end: true, fill: i > 1 ? C.red : C.ink })); return;
        }
        const L = live(), col = (key) => (L.on.has(key) ? C.red : C.mid), wd = (key) => (L.on.has(key) ? 4.5 : 2.5), xa = W * 0.31, xb = W * 0.6, D = N ? 30 : 40, top = 84, cell = N ? 34 : 38, rb = H - cell - 20, r1 = top + (rb - top) * 0.3, r2 = top + (rb - top) * 0.73, g = N ? 13 : 17, xs = W - (N ? 52 : 76), R = N ? 17 : 22, bus = N ? 10 : 18, ret = W - 6, any = L.S || L.K, wire = (d, key, on) => k.path(d, on == null ? col(key) : on ? C.red : C.mid, (on == null ? L.on.has(key) : on) ? 4.5 : 2.5); geo = { xa, xb, cellY: H - cell, cell };
        // 전지와 도선
        wire(`M${bus},${rb}V${r2}`, '', any); wire(`M${bus},${r2}V${r1}`, '', L.S); wire(`M${bus},${r1}H${xa - D}`, 'bata1'); wire(`M${bus},${r2}H${xa - D}`, 'bata2'); wire(`M${xs + R},${r1}H${ret}V${r2}`, '', L.S); wire(`M${xs + R},${r2}H${ret}`, '', L.K); wire(`M${ret},${r2}V${rb}H${W * 0.5 + 10}`, '', any); wire(`M${bus},${rb}H${W * 0.5 - 10}`, '', any);
        const bx = W * 0.5; k.line(bx - 8, rb - 15, bx - 8, rb + 15, C.ink, 3); k.line(bx + 8, rb - 8, bx + 8, rb + 8, C.ink, 6); k.text(bx + 20, rb - 9, '전지', { size: 14, fill: C.soft });
        const low = [['a1bb1t', `M${xa + D},${r1 + g}C${xa + D + 24},${r1 + g} ${xb - D - 24},${r1 - g} ${xb - D},${r1 - g}`], ['a1tb1b', `M${xa + D},${r1 - g}C${xa + D + 24},${r1 - g} ${xb - D - 24},${r1 + g} ${xb - D},${r1 + g}`]].sort((p, q) => L.on.has(p[0]) - L.on.has(q[0])); low.forEach(([key, d], i) => { if (i) k.path(d, C.paper, 9); wire(d, key); });
        wire(`M${xb + D},${r1}H${xs - R}`, 'b1S'); const m = (xa + xb) / 2; wire(`M${xa + D},${r2 - g}H${m}V${r2}H${xb - D}`, 'a2tb2'); const m2 = (xb + D + xs - R) / 2; wire(`M${xb + D},${r2 - g}H${m2}V${r2}H${xs - R}`, 'b2tC');
        // 전자석과 접점
        [[xa, '가', 0], [xb, '나', 1]].forEach(([x, name, i]) => {
          const on = sw[i], bw = N ? 92 : 124; k.rect(x - bw / 2, 0, bw, 44, on ? C.ink : C.light, { stroke: C.ink, 'stroke-width': 1.5, rx: 3 }); k.mark(x, 22, `${name}  ${on}`, { size: 20, bold: true, fill: on ? C.gold : C.ink }); k.line(x, 44, x, 54, on ? C.red : C.mid, on ? 4 : 2.5);
          k.rect(x - 30, 54, 60, 20, on ? '#f0b9a6' : C.light, { stroke: on ? C.red : C.mid, 'stroke-width': 1.5 }); for (let j = -24; j <= 24; j += 8) k.line(x + j - 2, 56, x + j + 2, 72, on ? C.red : C.mid, 2.5);
          const tip = (y) => y + g - 2 * g * arm[i]; k.line(x, 78, x, (tip(r2) + r2) / 2, C.soft, 1.5, { 'stroke-dasharray': '4 5' });
          [[r1, i ? -1 : 1, i ? 'b1' : 'a1'], [r2, 1, i ? 'b2' : 'a2']].forEach(([y, dir, key]) => { const px = x - dir * D, tx = x + dir * D, near = arm[i] > 0.95 ? key + 't' : arm[i] < 0.05 ? key + 'b' : '', hot = L.on.has(key + near); k.line(px, y, tx - dir * 3, tip(y), hot ? C.red : C.ink, 5); k.dot(px, y, 5, C.ink); [-g, g].forEach((q) => k.dot(tx, y + q, 5, C.light, { stroke: C.ink, 'stroke-width': 2 })); });
        });
        if (!N) k.text(xa + 72, 69, '전자석', { size: 14, fill: C.soft });
        [[r1, L.S, '합'], [r2, L.K, '올림']].forEach(([y, on, name]) => { k.dot(xs, y, R, on ? C.gold : C.light, { stroke: C.ink, 'stroke-width': 2 }); k.mark(xs, y, on ? 1 : 0, { size: N ? 18 : 22, bold: true, fill: on ? C.ink : C.soft }); k.text(xs, y - R - 8, name, { size: 15, mid: true, bold: true }); });
        // 해 본 경우
        ['00', '01', '10', '11'].forEach((q, i) => { const w = W / 4, on = q === sw.join(''), a = +q[0], b = +q[1]; k.rect(i * w + 2, H - cell, w - 4, cell - 1, on ? '#efd27a' : C.light, { stroke: on ? C.red : C.line, 'stroke-width': on ? 2 : 1 }); k.mark((i + 0.5) * w, H - cell / 2, `${a} + ${b} = ${seen[q] ? `${a & b}${a ^ b}` : '?'}`, { size: N ? 14 : 17, bold: true, fill: seen[q] ? C.ink : C.soft }); });
      },
      tap(x, y) {
        if (mode === 'four') { const i = geo.X.reduce((m, v, j) => (Math.abs(v - x) < Math.abs(geo.X[m] - x) ? j : m), 0), row = y > geo.ya - 8 && y < geo.ya + geo.b + 6 ? up : y > geo.yb - 6 && y < geo.yb + geo.b + 8 ? dn : null; if (!row || i > 3) return; row[i] ^= 1; k.say(`${val(up)} + ${val(dn)}${tail(val(dn), '을/를')} 더합니다.`); return ripple(); }
        if (y > geo.cellY - 4) { const q = clamp(Math.floor(x / k.W * 4), 0, 3); sw = [q >> 1, q & 1]; } else sw[x < (geo.xa + geo.xb) / 2 ? 0 : 1] ^= 1; pull();
      }
    });
    const M = k.pick('자리 수', [['one', '한 자리'], ['four', '네 자리']], mode, (v) => to(v)), to = (v) => { mode = v; M.set(v); if (tick) { tick(); tick = null; } if (v === 'four') { k.todo('칸을 눌러 이진수를 바꿉니다. 올림이 오른쪽에서 왼쪽으로 넘어갑니다.'); c = [0, 0, 0, 0, 0]; k.say(`${val(up)} + ${val(dn)}${tail(val(dn), '을/를')} 더합니다.`); ripple(); } else { k.todo('가와 나를 눌러 전기를 켜고 끕니다. 전자석이 접점을 끌어당깁니다.'); k.redraw(); k.say(SAY[sw.join('')]); } };
    k.btn('다른 수', () => { if (mode === 'one') { const q = ((sw[0] * 2 + sw[1]) + between(1, 3)) % 4; sw = [q >> 1, q & 1]; return pull(); } const bits = (v) => [0, 1, 2, 3].map((i) => v >> i & 1); up = bits(between(1, 15)); dn = bits(between(1, 15)); to('four'); });
    k.btn('15 + 1', () => { up = [1, 1, 1, 1]; dn = [1, 0, 0, 0]; to('four'); });
    k.say('1937년 미국의 스티비츠가 전화용 릴레이와 손전등 전구로 이런 덧셈 장치를 만들었습니다. <b>가</b>를 눌러 보세요.');
    k.peek = () => ({ mode, sw: [...sw], arm: [...arm], S: live().S, K: live().K, on: [...live().on], up: val(up), dn: val(dn), sum: val(sumBits()), wait, busy: !!(spin || tick), seen: Object.keys(seen), geo });
    k.start();
  };

  // 32 하이브리드 컴퓨터
  SIM_MAP[32] = function () {
    const D0 = 60, V0 = 15, BR = 6, HH = 1 / 500; let gap = 1, lim = 25, res, t = 0, run = null;
    // 아날로그 쪽은 거리를 이어서 계산하고, 디지털 쪽은 정한 간격마다 읽은 수만 보고 브레이크를 건다
    const solve = () => {
      let d = D0, v = V0, on = null, n = 0, m = 0; const tr = [[0, d, v]], reads = [];
      while (n < 9000 && d > 1e-6) { if (n === Math.round(m * gap / HH)) { const x = Math.round(d + 1e-6); reads.push([n * HH, x]); m++; if (on == null && x <= lim) on = n * HH; } if (v <= 0) break; const nv = on == null ? v : Math.max(0, v - BR * HH); d -= (v + nv) / 2 * HH; v = nv; n++; tr.push([n * HH, Math.max(d, 0), v]); }
      res = { tr, reads, on, end: n * HH, d: Math.max(d, 0), v, crash: d <= 1e-6 }; t = res.end;
    };
    const tell = () => {
      const { on, reads, d, v, crash } = res, x = on == null ? null : reads.find((r) => Math.abs(r[0] - on) < 1e-6)[1];
      if (on == null) return k.say(`${gap.toFixed(1)}초마다 읽는 동안 ${lim}m 이하인 수를 한 번도 읽지 못하고 벽에 부딪혔습니다. <b>재는 간격</b>을 줄여 보세요.`);
      k.say(crash ? `${on.toFixed(1)}초에 <b>${x}m</b>를 읽고 브레이크를 걸었습니다. 멈추는 데 18.8m가 필요해서 벽에 부딪혔습니다. <b>${lim < 20 ? '브레이크를 거는 거리를 늘려' : '재는 간격을 줄여'}</b> 보세요.` : `${on.toFixed(1)}초에 <b>${x}m</b>를 읽고 브레이크를 걸어 벽 앞 <b>${d.toFixed(2)}m</b>에 멈추었습니다. 그동안 거리를 ${reads.length}번 읽었습니다.`);
    };
    const k = lab({
      todo: '거리를 얼마나 자주 읽을지 정하고 차를 벽 앞에 세워 봅니다.',
      ratio: (W) => (W < 480 ? 0.94 : 0.58), tall: 0.64,
      draw(k) {
        const { C, W, H, narrow: N } = k, rh = N ? 62 : 84, wall = W - (N ? 20 : 30), car = N ? 40 : 58, u = (wall - car - 4) / D0, at = res.tr[clamp(Math.round(t / HH), 0, res.tr.length - 1)], x = wall - at[1] * u, done = t >= res.end - 1e-6, braking = res.on != null && t >= res.on, seen = res.reads.filter((r) => r[0] <= t + 1e-6);
        // 도로와 차
        k.rect(0, 0, W, rh, C.light); k.rect(0, rh - 12, W, 12, '#a89768'); k.rect(wall - lim * u, rh - 12, lim * u, 12, C.rose); k.rect(wall, 4, W - wall, rh - 4, '#8a5a3c'); for (let y = 4; y < rh; y += 11) k.line(wall, y, W, y, C.light, 1);
        const hit = done && res.crash, cy = rh - 20, ch = N ? 15 : 21; k.path(`M${x - car},${cy}v${-ch * 0.7}h${car * 0.2}l${car * 0.14},${-ch * 0.75}h${car * 0.34}l${car * 0.16},${ch * 0.75}h${car * 0.16}v${ch * 0.7}Z`, null, 0, { fill: hit ? C.red : C.blue }); [0.24, 0.78].forEach((q) => k.dot(x - car + car * q, cy, N ? 5 : 7.5, C.ink)); if (braking) k.rect(x - car - 2, cy - ch * 0.7, 5, 7, C.red);
        if (hit) { const q = N ? 11 : 15, bx = x - 1, by = cy - ch * 0.5; k.path(Array.from({ length: 16 }, (_, i) => `${i ? 'L' : 'M'}${bx + Math.cos(i * Math.PI / 8) * (i % 2 ? q * 0.5 : q)},${by + Math.sin(i * Math.PI / 8) * (i % 2 ? q * 0.5 : q)}`).join('') + 'Z', C.ink, 1.5, { fill: C.gold }); }
        k.text(6, N ? 18 : 22, `초속 ${at[2].toFixed(1)}m`, { size: 15, bold: true }); if (!N || at[1] > 24) k.text(wall - 8, N ? 18 : 22, `벽까지 ${at[1].toFixed(2)}m`, { size: 15, bold: true, end: true, fill: C.blue }); else k.text(N ? 112 : 160, 18, `벽까지 ${at[1].toFixed(2)}m`, { size: 15, bold: true, fill: C.blue });
        // 시간과 거리
        const bh = N ? 26 : 32, x0 = 38, x1 = W - 8, y0 = rh + (N ? 26 : 30), y1 = H - bh - (N ? 50 : 54), T = Math.max(6, Math.ceil(res.end)), X = (v) => x0 + v / T * (x1 - x0), Y = (v) => y1 - v / 64 * (y1 - y0); k.rect(x0, y0, x1 - x0, y1 - y0, C.light); for (let v = 0; v <= 60; v += 20) { k.line(x0, Y(v), x1, Y(v), C.line, 1); k.text(x0 - 9, Y(v) + 5, v, { size: 13, end: true, fill: C.soft }); } for (let v = 0; v <= T; v += 1) k.text(X(v), y1 + 16, v === T ? `${v}초` : v, { size: 13, mid: v < T, end: v === T, fill: C.soft }); k.text(0, y0 - 9, '벽까지 거리(m)', { size: 13, fill: C.soft }); k.text(x1, y0 - 9, '파란 선은 아날로그 쪽이 계산한 거리', { size: 13, end: true, fill: C.blue });
        k.line(x0, Y(lim), x1, Y(lim), C.red, 1.5, { 'stroke-dasharray': '6 5' }); k.text(x1 - 4, Y(lim) - 7, `${lim}m부터 브레이크`, { size: 13, end: true, fill: C.red, bold: true });
        let d = '', n = Math.round(t / HH); for (let i = 0; i <= n; i += 10) d += `${i ? 'L' : 'M'}${X(i * HH).toFixed(1)},${Y(res.tr[i][1]).toFixed(1)}`; if (d) k.path(d, C.blue, 3); if (braking) k.line(X(res.on), y0, X(res.on), y1, C.red, 1.5);
        seen.forEach(([a, v]) => { if (gap >= 0.5) k.line(X(a), y1, X(a), Y(v), C.rose, 2); k.rect(X(a) - (gap < 0.3 ? 2.5 : 4.5), Y(v) - (gap < 0.3 ? 2.5 : 4.5), gap < 0.3 ? 5 : 9, gap < 0.3 ? 5 : 9, C.red); });
        // 디지털 쪽이 읽은 수
        const by = H - bh - 1, bw = N ? 34 : 44, fit = Math.floor(W / bw), list = seen.slice(-fit); k.text(0, by - 8, `디지털 쪽이 ${gap.toFixed(1)}초마다 읽은 수`, { size: 14, bold: true, fill: C.red }); list.forEach(([a, v], i) => { const hot = res.on != null && Math.abs(a - res.on) < 1e-6; k.rect(i * bw, by, bw - 4, bh, hot ? C.red : C.hole); k.mark(i * bw + bw / 2 - 2, by + bh / 2, v, { size: N ? 16 : 19, bold: true, fill: hot ? C.light : C.gold }); });
      }
    });
    const halt = () => { if (run) run(); run = null; B.textContent = '달려 보기'; };
    const B = k.btn('달려 보기', () => { if (run) { halt(); t = res.end; k.redraw(); return tell(); } t = 0; B.textContent = '멈추기'; k.say('거리는 아날로그 회로가 계속 계산합니다. 디지털 쪽은 정한 간격마다 수로 읽어 멈출지 정합니다.'); run = k.frames((dt) => { t = Math.min(res.end, t + dt * 1.2); k.redraw(); if (t >= res.end) { halt(); tell(); return false; } }); }, true);
    const set = () => { halt(); solve(); k.redraw(); tell(); };
    k.row(); k.range('재는 간격', 0.1, 2, 0.1, gap, (v) => { gap = v; set(); }, (v) => `${v.toFixed(1)}초`); k.range('브레이크 거리', 10, 45, 1, lim, (v) => { lim = v; set(); }, (v) => `${v}m`);
    solve(); tell();
    k.peek = () => ({ gap, lim, t, on: res.on, reads: res.reads, end: res.end, d: res.d, v: res.v, crash: res.crash, n: res.tr.length, run: !!run });
    k.start();
  };
})();
