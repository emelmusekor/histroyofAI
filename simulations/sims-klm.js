// K 자연어처리, L 생성모델, M 강화학습과 에이전트
(function () {
  const { rng, gauss, josa, clamp } = simTool, sum = (a) => a.reduce((x, y) => x + y, 0);
  const strong = (w, p) => simTool.strong(w, p), newSeed = () => Math.floor(Math.random() * 1e9);
  const safe = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  // 횟수나 확률에 비례해 하나를 고른다
  const draw1 = (w, r = Math.random) => { let u = r() * sum(w), i = 0; while (i < w.length - 1 && (u -= w[i]) > 0) i++; return i; };

  // 175 n-그램: 앞 낱말이 같은 자리마다 그다음 낱말을 센다
  SIM_MAP[175] = function () {
    const TEXT = ['나는 아침에 밥을 먹었다', '나는 아침에 빵을 구웠다', '나는 낮에 책을 읽었다', '나는 학교에 버스로 갔다', '동생은 아침에 빵을 먹었다', '동생은 아침에 우유를 마셨다', '동생은 학교에 걸어서 갔다', '고양이는 아침에 우유를 쏟았다', '고양이는 낮에 잠을 잤다', '할머니는 낮에 책을 샀다', '할머니는 낮에 밥을 지었다', '할머니는 저녁에 밥을 먹었다'];
    const text = [...TEXT], END = '$';
    let n = 1, line = [], done = false, parts;
    const pad = (w) => [...Array(n).fill('^'), ...w], ctx = () => (n ? pad(line).slice(-n) : []);
    const spots = () => {
      const c = ctx(), out = [];
      text.forEach((s, i) => { const w = [...pad(s.split(' ')), END]; for (let j = n; j < w.length; j++) if (c.every((v, q) => w[j - n + q] === v)) out.push([i, j - n, w[j]]); });
      return out;
    };
    const count = () => { const m = new Map(); spots().forEach(([, , w]) => m.set(w, (m.get(w) || 0) + 1)); return [...m].sort((a, b) => b[1] - a[1]); };
    const show = (w) => (w === END ? '문장 끝' : w);
    const tell = () => {
      if (done) { const s = line.join(' '); return k.say(text.includes(s) ? `<b>${safe(s)}</b>. 배운 글에 그대로 있는 문장입니다.` : `<b>${safe(s)}</b>. 배운 글에 없던 새 문장입니다.`); }
      const a = count(), z = sum(a.map((q) => q[1])), c = ctx().filter((w) => w !== '^');
      const where = !n ? '배운 글에 나온 낱말을 모두 세면' : c.length ? `배운 글에서 '${safe(c.join(' '))}' 다음 자리는` : '배운 글에서 문장이 시작하는 자리는';
      k.say(!a.length ? `배운 글에는 '${safe(c.join(' '))}' 다음에 온 낱말이 없습니다.` : `${where} ${n ? z + '곳입니다' : z + '개입니다'}. 가장 많이 나온 것은 <b>${safe(show(a[0][0]))}</b>, ${a[0][1]}번입니다.`);
    };
    const add = (w) => { if (done) { line = []; done = false; } if (w === END) done = true; else line.push(w); if (line.length > 9) done = true; k.redraw(); tell(); };
    const step = () => { if (done) { line = []; done = false; } const a = count(); if (!a.length) { done = true; k.redraw(); tell(); return false; } add(a[draw1(a.map((q) => q[1]))][0]); return !done; };
    const k = lab({
      html: true,
      todo: '다음 낱말을 눌러 문장을 잇습니다. 오른쪽 글에서 몇 번 나왔는지 세어 후보를 보여 줍니다.',
      draw(k) {
        if (!parts) {
          k.board.innerHTML = '<div class="gram"><p class="made"></p><div class="two"><div class="next"></div><ol class="text"></ol></div><form><input type="text" maxlength="40" aria-label="더할 문장" placeholder="배운 글에 문장 더하기"><button class="sim-btn">더하기</button></form></div>';
          parts = { made: k.board.querySelector('.made'), next: k.board.querySelector('.next'), text: k.board.querySelector('.text'), form: k.board.querySelector('form') };
          parts.next.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { play.halt(); add(b.dataset.w); } });
          parts.form.addEventListener('submit', (e) => {
            e.preventDefault();
            const i = parts.form.querySelector('input'), s = i.value.replace(/[.,!?^$]/g, ' ').trim().replace(/\s+/g, ' ');
            if (!s) return;
            if (text.length >= TEXT.length + 3) text.pop();
            text.push(s); i.value = ''; i.blur(); k.redraw(); k.say(`<b>${safe(s)}</b>, 이 문장까지 넣어 다시 셌습니다.`);
          });
        }
        const a = done ? [] : count(), top = a.length ? a[0][1] : 1, hit = new Map();
        if (!done && n) spots().forEach(([i, j]) => { if (!hit.has(i)) hit.set(i, []); hit.get(i).push(j); });
        parts.made.innerHTML = safe(line.join(' ')) + (done ? '.' : ' <i></i>');
        parts.next.innerHTML = a.slice(0, 6).map(([w, c]) => `<button type="button" class="sim-btn" data-w="${safe(w)}"><span>${safe(show(w))}</span><b style="width:${(c / top * 100).toFixed(0)}%"></b><em>${c}번</em></button>`).join('') + (a.length > 6 ? `<p>그 밖에 ${a.length - 6}가지</p>` : done ? '<p>문장이 끝났습니다.</p>' : '');
        parts.text.innerHTML = text.map((s, i) => '<li>' + s.split(' ').map((w, j) => { const h = hit.get(i) || []; return h.includes(j) ? `<b>${safe(w)}</b>` : h.some((q) => j < q && j >= q - n) ? `<u>${safe(w)}</u>` : safe(w); }).join(' ') + (hit.has(i) && hit.get(i).includes(s.split(' ').length) ? ' <b>끝</b>' : '') + '</li>').join('');
      }
    });
    k.pick('앞을 얼마나 볼지', [[0, '앞을 안 보기'], [1, '앞 한 낱말'], [2, '앞 두 낱말']], n, (v) => { n = v; play.halt(); line = []; done = false; k.redraw(); tell(); });
    k.row();
    const play = k.play({ step, ms: 650, one: '횟수대로 하나', auto: '끝까지' });
    k.btn('새 문장', () => { play.halt(); line = []; done = false; k.redraw(); tell(); });
    k.peek = () => ({ n, line: [...line], done, count: done ? [] : count(), text: [...text], busy: play.on });
    k.start(); tell();
  };

  // 179 워드투벡터: 둘레에 오는 낱말을 맞히도록 낱말마다 수 두 개를 고친다 (스킵그램, 틀린 낱말 넷과 함께 학습)
  SIM_MAP[179] = function () {
    const SET = {
      과일: [['사과', '포도', '딸기', '수박'], ['@을/를 씻어 먹었다', '@을/를 깎아 먹었다', '@이/가 달다', '달콤한 @을/를 먹었다']],
      동물: [['강아지', '고양이', '토끼', '다람쥐'], ['@이/가 꼬리를 흔들었다', '@이/가 마당에서 뛰었다', '귀여운 @이/가 잔다', '@이/가 꼬리를 물었다']],
      탈것: [['버스', '기차', '택시', '트럭'], ['@을/를 타고 갔다', '@이/가 길에서 멈췄다', '빠른 @을/를 타고 왔다', '@을/를 타고 내렸다']]
    };
    const KIND = Object.keys(SET), NEW = '포포', NOUN = [...KIND.flatMap((g) => SET[g][0]), NEW], DIM = 2, END = 60;
    const put = (t, w) => t.replace(/@(\S+)/, (_, p) => josa(w, p)), cut = (t, w) => t.split(' ').map((x) => (x[0] === '@' ? w : x));
    let kind = '과일', pick = NEW, A, B, id, pairs, tab, pass, size = 1, spot = {}, run = null;
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1], cos = (a, b) => dot(a, b) / (Math.sqrt(dot(a, a) * dot(b, b)) || 1);
    const like = (w) => NOUN.filter((v) => v !== w).map((v) => [cos(A[id.get(w)], A[id.get(v)]), v]).sort((a, b) => b[0] - a[0]);
    const reset = () => {
      const s = KIND.flatMap((g) => SET[g][0].flatMap((w) => SET[g][1].map((t) => cut(t, w)))).concat(SET[kind][1].map((t) => cut(t, NEW))), all = s.flat();
      id = new Map([...new Set(all)].map((w, i) => [w, i])); pairs = []; tab = [];
      const c = new Map(); all.forEach((w) => c.set(w, (c.get(w) || 0) + 1));
      c.forEach((v, w) => { for (let i = 0; i < Math.round(v ** 0.75 * 10); i++) tab.push(id.get(w)); });
      s.forEach((w) => w.forEach((a, i) => w.forEach((b, j) => { if (i !== j && Math.abs(i - j) < 3) pairs.push([id.get(a), id.get(b)]); })));
      A = [...id].map(() => Array.from({ length: DIM }, () => Math.random() - 0.5)); B = [...id].map(() => Array(DIM).fill(0)); pass = 0; size = 0.6;
    };
    const learn = (times) => {
      for (let t = 0; t < times; t++) {
        const [c, o] = pairs[Math.floor(Math.random() * pairs.length)], a = A[c], g = [0, 0];
        for (let i = 0; i < 5; i++) {
          const w = i ? tab[Math.floor(Math.random() * tab.length)] : o;
          if (i && w === o) continue;
          const u = 0.1 * ((i ? 0 : 1) - 1 / (1 + Math.exp(-dot(a, B[w]))));
          for (let d = 0; d < DIM; d++) { g[d] += u * B[w][d]; B[w][d] += u * a[d]; }
        }
        a[0] += g[0]; a[1] += g[1];
      }
      pass += times / pairs.length;
    };
    const tell = () => {
      const a = like(pick).slice(0, 3);
      k.say(`<b>${josa(pick, '과/와')}</b> 방향이 가장 비슷한 낱말은 ${a.map(([c, w]) => `${w}(${c.toFixed(2)})`).join(', ')}입니다. ` + (pass < END ? '' : '둘레에 같은 낱말이 오는 낱말끼리 모였습니다.'));
    };
    const go = () => {
      if (run) run();
      reset(); pick = NEW;
      run = k.frames(() => {
        learn(Math.ceil(pairs.length / 4)); k.redraw();
        if (pass < END) { k.say(`배운 글을 <b>${Math.floor(pass)}번</b> 읽었습니다. 둘레에 온 낱말을 잘 맞히도록 낱말의 자리를 조금씩 옮깁니다.`); return true; }
        run = null; tell(); return false;
      });
    };
    const k = lab({
      todo: '포포는 처음 보는 낱말입니다. 어떤 문장에 나왔는지 고르면 비슷한 낱말 곁으로 옮겨 갑니다.',
      ratio: (W) => (W < 480 ? 1.06 : 0.7), tall: 0.78,
      draw(k) {
        const { C, W, H, narrow: N } = k, w = N ? W : Math.round(W * 0.64), h = N ? H - 112 : H, INK = { 과일: C.red, 동물: C.blue, 탈것: C.green };
        const far = Math.max(0.5, ...NOUN.map((v) => Math.hypot(...A[id.get(v)])));
        size += (far - size) * (run ? 0.2 : 1);
        const u = Math.min(w / 2 - 34, h / 2 - 20) / size, cx = w / 2, cy = h / 2;
        k.rect(0, 0, w, h, C.light); k.line(0, cy, w, cy, C.line, 1.5); k.line(cx, 0, cx, h, C.line, 1.5);
        const at = NOUN.map((v) => { const a = A[id.get(v)]; return { v, x: cx + a[0] * u, y: cy - a[1] * u, g: KIND.find((g) => SET[g][0].includes(v)) }; });
        KIND.forEach((g) => at.filter((p) => p.g === g || (p.v === NEW && g === kind)).sort((a, b) => a.x - b.x).forEach((p, i, a) => { p.right = i >= a.length / 2; }));
        at.forEach((p) => { p.w = p.v.length * 15 + 8; p.lx = p.x + (p.right ? 14 : -14 - p.w); if (p.lx < 2) p.lx = p.x + 14; if (p.lx + p.w > w - 2) p.lx = p.x - 14 - p.w; p.ly = clamp(p.y, 13, h - 13); });
        const low = [...at].sort((a, b) => a.y - b.y);
        for (let t = 0; t < 80; t++) { low.forEach((p, i) => low.forEach((q, j) => { if (j <= i || p.lx > q.lx + q.w || q.lx > p.lx + p.w) return; const o = 22 - (q.ly - p.ly); if (o > 0) { p.ly -= o / 2; q.ly += o / 2; } })); low.forEach((p) => { p.ly = clamp(p.ly, 13, h - 13); }); }
        spot = Object.fromEntries(at.map((p) => [p.v, p]));
        const me = spot[pick];
        if (!run) like(pick).slice(0, 3).forEach(([, v]) => k.line(me.x, me.y, spot[v].x, spot[v].y, C.gold, 5));
        at.forEach((p) => {
          const c = p.v === NEW ? C.ink : INK[p.g], x = p.lx + (p.lx > p.x ? 0 : p.w);
          k.line(p.x, p.y, x, p.ly, c, 1, { opacity: 0.5 }); k.dot(p.x, p.y, p.v === NEW ? 9 : 6, c, { stroke: p.v === pick ? C.gold : C.light, 'stroke-width': p.v === pick ? 4 : 1.5 });
          if (p.v === NEW) { k.rect(p.lx - 2, p.ly - 12, p.w + 2, 24, C.ink); k.mark(p.lx + p.w / 2 - 1, p.ly, p.v, { size: 16, bold: true, fill: C.gold }); } else k.text(p.lx + 3, p.ly + 5, p.v, { size: 15, bold: true, fill: c, 'paint-order': 'stroke', stroke: C.light, 'stroke-width': 4 });
        });
        const x = N ? 0 : w + 20, y = N ? h + 20 : 18;
        k.text(x, y, '포포가 나온 문장', { size: 14, bold: true }); SET[kind][1].forEach((t, i) => k.text(x, y + 22 + i * (N ? 21 : 25), put(t, NEW), { size: 15, fill: INK[kind] }));
        if (N) return;
        k.text(x, y + 160, '다른 낱말이 나온 문장', { size: 14, bold: true });
        KIND.forEach((g, i) => k.text(x, y + 183 + i * 25, put(SET[g][1][i], SET[g][0][i]), { size: 15, fill: INK[g] }));
        k.text(x, y + 183 + 75, `모두 ${NOUN.length * 4}문장`, { size: 15, fill: C.soft });
      },
      tap(x, y) {
        if (run) return;
        const a = Object.values(spot).map((p) => [Math.min(Math.hypot(p.x - x, p.y - y), x > p.lx - 4 && x < p.lx + p.w + 4 ? Math.abs(p.ly - y) : 99), p.v]).sort((a, b) => a[0] - b[0])[0];
        if (a[0] < 30) { pick = a[1]; k.redraw(); tell(); }
      }
    });
    k.pick('포포가 나온 문장', [['과일', '깎아 먹는'], ['동물', '꼬리 흔드는'], ['탈것', '타고 가는']], kind, (v) => { kind = v; go(); });
    k.btn('처음부터 다시', go, true);
    k.peek = () => ({ kind, pick, pass, busy: !!run, like: like(pick), spot: Object.fromEntries(Object.entries(spot).map(([v, p]) => [v, [p.x, p.y]])), vec: Object.fromEntries(NOUN.map((v) => [v, [...A[id.get(v)]]])), pairs: pairs.length });
    reset(); k.start(); go();
  };

  // 183 주의집중: 찾는 낱말과 방향이 비슷한 낱말에 큰 비율을 준다
  SIM_MAP[183] = function () {
    const WORD = ['고양이가', '상자에서', '공을', '꺼냈다'], MAX = 3;
    const READ = [['야옹 울었다', [-1.5, 2]], ['비어 있었다', [2.3, 1]], ['굴러갔다', [0.7, -2.3]]];
    let key = [[-1.5, 1.7], [2.1, 0.8], [0.8, -2], [-2, -0.9]], q = [1.1, 1.9], read = -1, held = null, geo, move = null;
    const calc = () => { const s = key.map((v) => (v[0] * q[0] + v[1] * q[1]) / Math.SQRT2), m = Math.max(...s), e = s.map((v) => Math.exp(v - m)), w = e.map((v) => v / sum(e)); return { s, w, out: [0, 1].map((i) => sum(key.map((v, j) => v[i] * w[j]))) }; };
    const tell = () => { const { w } = calc(), i = w.indexOf(Math.max(...w)); k.say(`'그것은'과 방향이 비슷한 낱말일수록 비율이 커집니다. 지금 가장 큰 것은 <b>${WORD[i]}</b>, ${(w[i] * 100).toFixed(0)}%입니다.` + (read >= 0 ? ' 실제 모델에서는 화살표의 방향을 학습으로 정합니다.' : '')); };
    const k = lab({
      todo: "빨간 화살표 '그것은'의 끝을 끌어 봅니다. 어느 낱말을 얼마나 볼지가 바로 달라집니다.",
      ratio: (W) => (W < 480 ? 1.16 : 0.7), tall: 0.78,
      draw(k) {
        const { C, W, H, narrow: N } = k, INK = [C.blue, C.green, '#7d5500', C.soft], { s, w, out } = calc(), top = N ? 62 : 46;
        // 문장: 비율만큼 진하게 칠한다
        let x = 0;
        WORD.forEach((t, i) => { const tw = t.length * 17 + 12; k.rect(x, 2, tw, 28, mix(C.paper, C.gold, Math.min(1, w[i] * 1.3))); k.mark(x + tw / 2, 16, t + (i === 3 ? '.' : ''), { size: 17, bold: true }); x += tw + 2; });
        k.text(N ? 4 : x + 10, N ? 52 : 22, '그것은 ' + (read < 0 ? '…' : READ[read][0] + '.'), { size: 17, bold: true, fill: C.red });
        const pw = N ? W : Math.min(H - top, W * 0.6), ph = N ? H - top - 128 : H - top, u = Math.min(pw, ph) / 2 / (MAX + 0.35), cx = pw / 2, cy = top + ph / 2;
        geo = { u, cx, cy, X: Math.min(MAX + 0.2, pw / 2 / u - 0.2) };
        const P = (v) => [cx + v[0] * u, cy - v[1] * u];
        k.rect(0, top, pw, ph, C.light); k.line(0, cy, pw, cy, C.line, 1.5); k.line(cx, top, cx, top + ph, C.line, 1.5);
        k.arrow(cx, cy, ...P(out), C.gold, 7, 20);
        key.forEach((v, i) => { k.arrow(cx, cy, ...P(v), INK[i], 2 + w[i] * 7, 14 + w[i] * 8); const [a, b] = P(v); k.mark(clamp(a + (v[0] < 0 ? -8 : 8), 34, pw - 34), clamp(b + (v[1] < 0 ? 16 : -14), top + 10, top + ph - 10), WORD[i], { size: 15, bold: true, fill: INK[i], 'paint-order': 'stroke', stroke: C.light, 'stroke-width': 4 }); });
        const [qx, qy] = P(q); k.arrow(cx, cy, qx, qy, C.red, 5, 18); k.dot(qx, qy, 14, 'rgba(168,52,26,.2)', { stroke: C.red, 'stroke-width': 2 });
        k.mark(clamp(qx, 30, pw - 30), clamp(qy + (q[1] < 0 ? 28 : -26), top + 10, top + ph - 10), '그것은', { size: 15, bold: true, fill: C.red, 'paint-order': 'stroke', stroke: C.light, 'stroke-width': 4 });
        if (N) k.text(W, 51, '노란색은 비율대로 섞은 결과', { size: 13, end: true, fill: C.soft });
        // 점수와 비율
        const x0 = N ? 0 : pw + 24, cw = N ? W / 2 : W - x0, rh = N ? 60 : Math.min(74, (ph - 56) / 4);
        WORD.forEach((t, i) => {
          const a = x0 + (N ? i % 2 * cw : 0), b = N ? top + ph + 12 + Math.floor(i / 2) * rh : top + i * rh, bw = cw - (N ? 12 : 0);
          k.text(a, b + 15, t, { size: 16, bold: true, fill: INK[i] }); k.text(a + bw, b + 15, (w[i] * 100).toFixed(0) + '%', { size: 18, bold: true, end: true });
          k.rect(a, b + 22, bw, 14, C.light, { stroke: C.line }); k.rect(a, b + 22, bw * w[i], 14, INK[i]);
          k.text(a, b + 51, '점수 ' + s[i].toFixed(2).replace('-', '−'), { size: 13, fill: C.soft });
        });
        if (!N) { k.line(x0, H - 22, x0 + 30, H - 22, C.gold, 7); k.text(x0 + 38, H - 17, '비율대로 섞은 결과', { size: 15 }); }
      },
      down(x, y) {
        const P = (v) => Math.hypot(geo.cx + v[0] * geo.u - x, geo.cy - v[1] * geo.u - y), d = [P(q) - 12, ...key.map(P)], i = d.indexOf(Math.min(...d));
        held = d[i] < 34 ? i : null; if (held !== null && move) { move(); move = null; } return held !== null;
      },
      move(x, y) {
        const v = [clamp((x - geo.cx) / geo.u, -geo.X, geo.X), clamp((geo.cy - y) / geo.u, -MAX, MAX)];
        if (held) key[held - 1] = v; else { q = v; if (read >= 0) { read = -1; pick.set(null); } }
        k.redraw(); tell();
      }
    });
    const pick = k.pick('뒤에 올 말', READ.map(([t], i) => [i, t]), null, (i) => {
      const a = [...q], b = READ[i][1]; let t = 0;
      read = i; if (move) move();
      move = k.frames((dt) => { t = Math.min(1, t + dt * 2); q = [0, 1].map((j) => a[j] + (b[j] - a[j]) * (1 - (1 - t) ** 3)); k.redraw(); if (t < 1) return true; move = null; tell(); return false; });
    });
    k.peek = () => ({ q: [...q], key: key.map((v) => [...v]), ...calc(), geo, busy: !!move, WORD });
    k.start(); tell();
  };

  // 194 확산 모델: 잡음에서 시작해 점을 그림이 있을 자리로 조금씩 옮긴다
  SIM_MAP[194] = function () {
    const NEWS = 500, SOFT = 0.05, PI = Math.PI;
    const SHAPE = [['하트', (t) => [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]], ['물결', (t) => [(t / PI - 1) * 17, 11 * Math.sin(t * 2)]], ['별', (t) => { const s = t / (2 * PI) * 10, i = Math.floor(s), f = s - i, p = (j) => [(j % 2 ? 7 : 17) * Math.sin(j * PI / 5), (j % 2 ? 7 : 17) * Math.cos(j * PI / 5)], a = p(i), b = p(i + 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }]];
    let no = 0, pts, eps, noise = 0, out = null, hint = [], steps = 40, run = null, ink = null, own = false, geo, left = 1;
    const shape = () => { const r = rng(newSeed()), f = SHAPE[no][1]; pts = Array.from({ length: 360 }, () => { const [x, y] = f(r() * 2 * PI); return [x / 17 * 0.8 + gauss(r) * 0.022, y / 17 * 0.8 + gauss(r) * 0.022]; }); eps = pts.map(() => [gauss(Math.random), gauss(Math.random)]); own = false; };
    shape();
    // 평균 0, 흩어진 정도 1로 맞춘다. 잡음과 크기를 같게 하려는 것이다.
    const norm = () => { const m = [0, 1].map((i) => sum(pts.map((p) => p[i])) / pts.length), s = Math.sqrt(sum(pts.map((p) => (p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2)) / pts.length / 2) || 1; return { m, s, d: pts.map((p) => [(p[0] - m[0]) / s, (p[1] - m[1]) / s]) }; };
    // 잡음이 섞인 점 x에서 원래 그림의 자리를 어림잡는다: 왼쪽 점 하나하나가 답일 확률로 평균을 낸다.
    const guess = (x, d, a, b) => {
      const v = a * a * SOFT * SOFT + b * b, w = d.map((p) => -((x[0] - a * p[0]) ** 2 + (x[1] - a * p[1]) ** 2) / (2 * v)), top = Math.max(...w), g = a * SOFT * SOFT / v;
      let z = 0, gx = 0, gy = 0;
      d.forEach((p, i) => { const e = Math.exp(w[i] - top); z += e; gx += e * (p[0] + g * (x[0] - a * p[0])); gy += e * (p[1] + g * (x[1] - a * p[1])); });
      return [gx / z, gy / z];
    };
    const make = () => {
      if (run) run();
      const { m, s, d } = norm(), A = (t) => Math.cos(t * PI / 2), B = (t) => Math.sin(t * PI / 2), real = (x) => [x[0] * s + m[0], x[1] * s + m[1]];
      let x = Array.from({ length: NEWS }, () => [gauss(Math.random), gauss(Math.random)]), i = 0;
      out = x.map(real); hint = []; left = 1; k.redraw();
      run = k.every(steps > 20 ? 70 : steps > 5 ? 220 : 700, () => {
        const t = 1 - i / steps, u = 1 - (i + 1) / steps, a = Math.min(A(t), 1), b = B(t);
        const to = x.map((p) => guess(p, d, a, b));
        hint = to.slice(0, 60).map((g, j) => [out[j], real(g)]);
        x = x.map((p, j) => to[j].map((g, c) => A(u) * g + B(u) * (p[c] - a * g) / b)); i++; left = u;
        out = x.map(real); if (i === steps) hint = [];
        k.redraw();
        if (i < steps) return k.say(`${i}걸음째, 잡음 <b>${(B(u) * 100).toFixed(0)}%</b>입니다. 가는 선은 점마다 어림잡은 그림의 자리입니다.`);
        run(); run = null;
        k.say(`마구 뿌린 점 ${NEWS}개를 ${steps}걸음 만에 옮겨 <b>새 그림</b>을 만들었습니다. 실제 확산 모델에서는 옮길 방향을 신경망이 어림잡습니다.`);
      });
      k.say('점을 아무 데나 뿌렸습니다.');
    };
    const k = lab({
      todo: '왼쪽 그림을 본떠, 마구 뿌린 점에서 새 그림을 만듭니다. 왼쪽에는 손가락으로 그려도 됩니다.',
      ratio: (W) => (W < 480 ? 0.68 : 0.58), tall: 0.66, min: 230,
      draw(k) {
        const { C, W, H, ctx } = k, w = (W - 14) / 2, h = H - 24, u = Math.min(w, h) / 2 * 0.98;
        geo = { w, h, u, x: (p, i) => i * (w + 14) + w / 2 + p[0] * u, y: (p) => 24 + h / 2 - p[1] * u };
        ctx.fillStyle = C.light; ctx.fillRect(0, 24, w, h); ctx.fillRect(w + 14, 24, w, h);
        const spray = (a, i, c, r) => { ctx.save(); ctx.beginPath(); ctx.rect(i * (w + 14), 24, w, h); ctx.clip(); ctx.fillStyle = c; a.forEach((p) => { ctx.beginPath(); ctx.arc(geo.x(p, i), geo.y(p), r, 0, 7); ctx.fill(); }); ctx.restore(); };
        const b = Math.sin(noise * PI / 2), a = Math.cos(noise * PI / 2), { m, s } = norm(), r = k.narrow ? 1.8 : 2.6;
        spray(pts.map((p, i) => [0, 1].map((c) => m[c] * a + (p[c] - m[c]) * a + b * s * eps[i][c])), 0, C.ink, r);
        if (out) { ctx.strokeStyle = 'rgba(219,167,51,.8)'; ctx.lineWidth = 1.2; ctx.save(); ctx.beginPath(); ctx.rect(w + 14, 24, w, h); ctx.clip(); hint.forEach(([p, q]) => { ctx.beginPath(); ctx.moveTo(geo.x(p, 1), geo.y(p)); ctx.lineTo(geo.x(q, 1), geo.y(q)); ctx.stroke(); }); ctx.restore(); spray(out, 1, C.red, r); }
        k.text(0, 15, '본뜰 그림', { size: 15, bold: true }); k.text(w + 14, 15, out ? (left > 0 ? `만드는 중, 잡음 ${(Math.sin(left * PI / 2) * 100).toFixed(0)}%` : '새로 만든 그림') : '새 그림', { size: 15, bold: true });
        k.rect(0, 24, w, h, 'none', { stroke: C.mid }); k.rect(w + 14, 24, w, h, 'none', { stroke: C.mid });
        if (!out) k.mark(w * 1.5 + 14, 24 + h / 2, '비어 있음', { size: 15, fill: C.soft });
      },
      down(x, y) { if (x > geo.w || y < 24 || run) return false; if (!own) { pts = []; eps = []; own = true; } if (noise) { noise = 0; slide.set(0); } ink = null; this.move(x, y); },
      move(x, y) {
        x = clamp(x, 4, geo.w - 4); y = clamp(y, 28, 20 + geo.h);
        const a = ink || [x, y], n = Math.max(1, Math.round(Math.hypot(x - a[0], y - a[1]) / (k.narrow ? 1 : 2)));
        for (let i = 1; i <= n; i++) { const X = a[0] + (x - a[0]) * i / n + gauss(Math.random) * 2, Y = a[1] + (y - a[1]) * i / n + gauss(Math.random) * 2; pts.push([(X - geo.w / 2) / geo.u, (24 + geo.h / 2 - Y) / geo.u]); eps.push([gauss(Math.random), gauss(Math.random)]); }
        if (pts.length > 600) { pts = pts.slice(-600); eps = eps.slice(-600); }
        ink = [x, y]; k.redraw();
      },
      up() { k.say(`점 ${pts.length}개로 그렸습니다. 새로 만들기를 누르면 이 그림을 본뜹니다.`); }
    });
    const slide = k.range('왼쪽에 잡음 섞기', 0, 100, 1, 0, (v) => { noise = v / 100; k.redraw(); k.say(v < 100 ? `점 ${pts.length}개를 저마다 다른 쪽으로 밀었습니다. 실제 모델은 이렇게 흐트러뜨린 그림을 보며 되돌리는 방향을 배웁니다.` : '잡음만 있어서 무슨 그림이었는지 알 수 없습니다. 만들기는 이런 점에서 시작합니다.'); }, (v) => v + '%');
    k.row();
    k.btn('새로 만들기', () => { if (pts.length < 8) return k.say('왼쪽에 먼저 그림을 그려 주세요.'); make(); }, true);
    k.pick('걸음 수', [[3, '3걸음'], [10, '10걸음'], [40, '40걸음']], steps, (v) => { steps = v; if (pts.length >= 8) make(); });
    k.btn('다른 그림', () => { if (run) { run(); run = null; } no = (no + 1) % SHAPE.length; shape(); noise = 0; slide.set(0); out = null; k.redraw(); k.say(`본뜰 그림을 <b>${SHAPE[no][0]}</b>${josa(SHAPE[no][0], '으로/로').slice(SHAPE[no][0].length)} 바꾸었습니다.`); });
    k.say('왼쪽은 점 360개로 그린 하트입니다. 새로 만들기를 누르면 오른쪽에 점을 뿌리고 시작합니다.');
    k.peek = () => ({ pts: pts.map((p) => [...p]), out: out && out.map((p) => [...p]), steps, noise, left, busy: !!run, geo: { w: geo.w, h: geo.h, u: geo.u } });
    k.start();
  };

  // 196 샘플링 전략: 이 사이트의 기술 설명에서 앞 두 글자 다음에 온 글자를 세어, 온도를 바꿔 가며 이어 쓴다
  SIM_MAP[196] = function () {
    const SRC = NODES.flatMap((d) => ['모델·학습/원리', '과제 처리', 'AI 관련성/다음 연결'].map((f) => String(d[f]).trim())), OLD = new Set(SRC), M = new Map();
    SRC.forEach((s) => { const t = '^^' + s + '$'; for (let i = 2; i < t.length; i++) { const c = t.slice(i - 2, i); if (!M.has(c)) M.set(c, new Map()); const q = M.get(c); q.set(t[i], (q.get(t[i]) || 0) + 1); } });
    let temp = 1, keep = 0, text = '장애물', hit = null, past = [], geo;
    const show = (c) => (c === '$' ? '끝' : c === ' ' ? '빈칸' : c);
    const list = () => {
      const a = [...M.get(('^^' + text).slice(-2))].sort((x, y) => y[1] - x[1]), all = sum(a.map((q) => q[1])), use = keep ? a.slice(0, keep) : a;
      const w = use.map(([, n], i) => (temp ? (n / a[0][1]) ** (1 / temp) : i ? 0 : 1)), z = sum(w);
      return a.map(([c, n], i) => ({ c, n, old: n / all, p: i < use.length ? w[i] / z : 0 }));
    };
    const tell = () => {
      const a = list(), t = ('^^' + text).slice(-2).replace(/\^/g, ''), c = show(a[0].c);
      k.say(`${t.length > 1 ? `'${safe(t)}' 다음에 온 글자는` : t ? `'${safe(t)}' 다음에 온 글자는` : '글의 첫 글자는'} ${a.length}가지입니다. 가장 많은 <b>${safe(c)}</b>의 확률은 세어 본 대로면 ${(a[0].old * 100).toFixed(0)}%, 온도 ${temp.toFixed(1)}에서는 <b>${(a[0].p * 100).toFixed(0)}%</b>입니다.`);
    };
    const add = (c) => {
      hit = null;
      if (c === '$' || text.length >= 44) { if (c !== '$') text += c; past.unshift({ text, temp, old: OLD.has(text) }); past = past.slice(0, 5); const s = text, o = past[0].old; text = ''; k.redraw(); k.say(`<b>${safe(s)}</b> ${o ? '원래 설명에 있던 글입니다.' : '원래 설명에 없던 새 글입니다.'}`); return false; }
      text += c; k.redraw(); tell(); return true;
    };
    let wait = null;
    const flush = () => { if (!wait) return true; wait(); wait = null; const c = hit; return add(c); };
    const step = () => {
      if (!flush()) return false;
      const a = list(); hit = a[draw1(a.map((q) => q.p))].c; k.redraw();
      wait = k.after(play.on ? 110 : 420, () => { wait = null; if (!add(hit)) play.halt(); });
      return true;
    };
    const k = lab({
      todo: '온도를 바꾸면 다음 글자를 뽑을 확률이 달라집니다. 낮을 때와 높을 때 글을 이어 써 봅니다.',
      ratio: (W) => (W < 480 ? 1.08 : 0.7), tall: 0.76,
      draw(k) {
        const { C, W, H, narrow: N } = k, size = N ? 19 : 22, per = Math.floor((W - 16) / size), rows = [];
        for (let i = 0; i <= text.length; i += per) rows.push(text.slice(i, i + per));
        const last = rows.slice(-2);
        k.rect(0, 0, W, size * 2.9, C.light);
        last.forEach((t, r) => {
          const y = size * 1.2 + r * size * 1.35, first = (rows.length - last.length + r) * per;
          [...t].forEach((c, i) => { const x = 8 + (i + 0.5) * size; if (first + i >= text.length - 2) k.rect(x - size / 2, y - size * 0.92, size, size * 1.2, C.gold); k.text(x, y, c, { size: size - 2, bold: true, mid: true }); });
          if (r === last.length - 1) k.line(t.length * size + 11, y + 4, t.length * size + size + 5, y + 4, C.red, 3);
        });
        const a = list(), n = N ? 7 : 8, bars = a.slice(0, n), rest = a.slice(n), cw = N ? W : Math.round(W * 0.62), y0 = size * 2.9 + 62, y1 = N ? H - 142 : H - 30;
        const bw = cw / n, full = Math.max(0.3, ...bars.map((b) => Math.max(b.p, b.old))), h = (v) => v / full * (y1 - y0);
        geo = { bw, y0, y1, cs: bars.map((b) => b.c) };
        k.line(0, y1, cw, y1, C.ink, 2);
        bars.forEach((b, i) => {
          const x = i * bw + 3, on = b.c === hit;
          k.rect(x, y1 - h(b.p), bw - 6, h(b.p), on ? C.red : C.ink);
          k.rect(x, y1 - h(b.old), bw - 6, h(b.old), 'none', { stroke: C.gold, 'stroke-width': 3 });
          k.mark(x + bw / 2 - 3, y1 - Math.max(h(b.p), h(b.old)) - 11, (b.p * 100).toFixed(b.p && b.p < 0.095 ? 1 : 0) + '%', { size: 13, bold: on, fill: on ? C.red : C.ink });
          k.mark(x + bw / 2 - 3, y1 + 15, show(b.c), { size: b.c === ' ' ? 13 : 18, bold: true });
        });
        const ly = size * 2.9 + 24, lost = hit !== null && !bars.some((b) => b.c === hit);
        k.rect(1, ly - 11, 14, 12, 'none', { stroke: C.gold, 'stroke-width': 3 }); k.text(22, ly, '세어 본 확률', { size: 14, fill: C.soft });
        if (rest.length) k.text(cw, ly, lost ? `그 밖에서 '${show(hit)}' 뽑음` : `그 밖 ${rest.length}가지에 ${(sum(rest.map((q) => q.p)) * 100).toFixed(0)}%`, { size: 14, end: true, bold: lost, fill: lost ? C.red : C.soft });
        const x = N ? 0 : cw + 24, w = W - x; let y = N ? y1 + 50 : size * 2.9 + 24;
        k.text(x, y, past.length ? '다 쓴 글' : '다 쓴 글이 여기에 쌓입니다', { size: 14, bold: true });
        for (const q of past) {
          const m = Math.floor(w / 14.6), t = q.text.match(new RegExp(`.{1,${m}}`, 'g')) || [''];
          if (y + 24 + t.length * 20 > H) break;
          k.text(x, y += 23, `온도 ${q.temp.toFixed(1)}${q.old ? ', 원래 있던 글' : ''}`, { size: 13, fill: q.old ? C.red : C.soft });
          t.forEach((v) => k.text(x, y += 20, v.trim(), { size: 15 }));
        }
      },
      tap(x, y) { const i = Math.floor(x / geo.bw); if (y < geo.y0 - 20 || y > geo.y1 + 30 || !(i in geo.cs)) return; play.halt(); if (wait) { wait(); wait = null; } add(geo.cs[i]); }
    });
    k.range('온도', 0, 2.5, 0.1, temp, (v) => { temp = v; k.redraw(); tell(); }, (v) => v.toFixed(1));
    k.pick('후보 수', [[0, '후보 모두'], [10, '위 10개'], [3, '위 3개']], keep, (v) => { keep = v; k.redraw(); tell(); });
    k.row();
    const play = k.play({ step, ms: 220, one: '한 글자', auto: '이어 쓰기' });
    k.btn('새로 쓰기', () => { play.halt(); if (wait) { wait(); wait = null; } hit = null; text = ''; k.redraw(); tell(); });
    k.peek = () => ({ temp, keep, text, past: past.map((q) => ({ ...q })), list: list(), busy: play.on, geo: { ...geo }, src: SRC.length, chars: SRC.join('').length });
    k.start(); tell();
  };

  // 칸 지도: 벽을 피해 가장 짧은 길을 찾는다 (너비 우선)
  const MOVE = [[0, -1, '위로'], [1, 0, '오른쪽으로'], [0, 1, '아래로'], [-1, 0, '왼쪽으로']];
  const go = (c, d, X, Y) => { const x = c % X + MOVE[d][0], y = Math.floor(c / X) + MOVE[d][1]; return x < 0 || y < 0 || x >= X || y >= Y ? -1 : y * X + x; };
  const shortest = (from, to, bad, X, Y) => {
    const back = new Map([[from, -1]]), q = [from];
    for (const c of q) { if (c === to) break; for (let d = 0; d < 4; d++) { const n = go(c, d, X, Y); if (n >= 0 && !bad.has(n) && !back.has(n)) { back.set(n, c); q.push(n); } } }
    if (!back.has(to)) return null;
    const path = []; for (let c = to; c !== -1; c = back.get(c)) path.unshift(c);
    return path;
  };
  const robot = (k, x, y, r, d) => { const [a, b] = MOVE[d]; k.dot(x, y, r, k.C.red, { stroke: k.C.light, 'stroke-width': 2 }); [-1, 1].forEach((s) => k.dot(x + a * r * 0.38 - b * s * r * 0.36, y + b * r * 0.38 + a * s * r * 0.36, r * 0.2, k.C.light)); };

  // 210 Q-러닝: 칸마다 네 방향의 점수를 적어 두고, 한 걸음 갈 때마다 고친다
  SIM_MAP[210] = function () {
    const X = 7, Y = 5, S = 28, G = 6, RATE = 0.5, KEEP = 0.95, ODD = 0.2, LIMIT = 200;
    let wall, pit, Q, at, face, past, run = null, way = null, geo;
    const fresh = () => { Q = Array.from({ length: X * Y }, () => [0, 0, 0, 0]); past = []; way = null; at = S; face = 1; };
    wall = new Set([8, 9, 11, 18, 22]); pit = new Set([24, 31, 32]); fresh();
    const best = (c) => { const m = Math.max(...Q[c]); return Q[c].map((v, d) => [v, d]).filter((a) => a[0] === m).map((a) => a[1]); };
    const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
    // 한 걸음: 움직이고, 점수를 받고, 떠난 칸의 점수를 고친다
    const move = (learn) => {
      const d = learn && Math.random() < ODD ? Math.floor(Math.random() * 4) : pickOne(best(at)), n = go(at, d, X, Y), to = n < 0 || wall.has(n) ? at : n;
      const end = to === G ? '도착' : pit.has(to) ? '구덩이' : '', gain = to === G ? 100 : end ? -100 : -1;
      if (learn) Q[at][d] += RATE * (gain + (end ? 0 : KEEP * Math.max(...Q[to])) - Q[at][d]);
      face = d; at = to; return end;
    };
    const game = () => { at = S; for (let i = 1; ; i++) { const e = move(true); if (e || i === LIMIT) { past.push([i, e]); return e; } } };
    const greedy = () => { const seen = new Set(), path = [S]; let c = S; while (c !== G && !seen.has(c)) { seen.add(c); const d = best(c)[0], n = go(c, d, X, Y); if (n < 0 || wall.has(n) || pit.has(n)) return null; path.push(c = n); } return c === G ? path : null; };
    const halt = () => { if (run) { run(); run = null; } };
    const idle = (f) => () => { halt(); f(); };
    const k = lab({
      todo: '로봇은 지도를 모르고 출발합니다. 여러 판을 해 보며 칸마다 어느 쪽이 좋은지 점수를 적습니다.',
      ratio: (W) => (W < 480 ? 1.04 : 0.72), tall: 0.76,
      draw(k) {
        const { C, W, H, narrow: N } = k, side = N ? 0 : 156, s = Math.min((W - side) / X, (H - (N ? 86 : 74)) / Y), gh = s * Y, mid = (c) => [(c % X + 0.5) * s, (Math.floor(c / X) + 0.5) * s];
        geo = { s };
        for (let c = 0; c < X * Y; c++) {
          const [x, y] = mid(c), a = s / 2 - 1;
          if (wall.has(c)) { k.rect(x - a, y - a, a * 2, a * 2, C.ink); continue; }
          if (pit.has(c)) { k.rect(x - a, y - a, a * 2, a * 2, C.light); k.dot(x, y, Math.max(a * 0.72, Math.min(a * 0.94, 21)), C.hole); k.mark(x, y, '구덩이', { size: 13, fill: C.light }); continue; }
          if (c === G) { k.rect(x - a, y - a, a * 2, a * 2, C.red); k.mark(x, y, '도착', { size: 15, bold: true, fill: C.light }); continue; }
          MOVE.forEach(([p, q], d) => { const v = Q[c][d], i = Math.min(1, Math.abs(v) / 90) ** 0.7; k.path(`M${x},${y}L${x + (p - q) * a},${y + (q - p) * a}L${x + (p + q) * a},${y + (q + p) * a}Z`, C.paper, 1, { fill: mix(C.light, v > 0 ? C.green : C.red, i * (v > 0 ? 0.85 : 0.7)) }); });
          if (best(c).length < 4) { const [p, q] = MOVE[best(c)[0]]; k.arrow(x - p * s * 0.2, y - q * s * 0.2, x + p * s * 0.27, y + q * s * 0.27, C.ink, 2.5, 10); }
          if (c === S && at !== S) k.text(x - a + 4, y + a - 5, '출발', { size: 13, bold: true });
        }
        if (way) k.path('M' + way.map((c) => mid(c).join()).join('L'), C.gold, 6, { opacity: 0.9 });
        const [rx, ry] = mid(at); robot(k, rx, ry, s * 0.27, face);
        // 지금 칸의 점수
        const num = (v) => v.toFixed(Math.abs(v) < 9.95 ? 1 : 0).replace('-', '−');
        if (N) MOVE.forEach(([, , t], d) => { const x = [0, 0.22, 0.56, 0.78][d] * W; k.text(x, gh + 20, t.replace('으로', '').replace('로', '') + ' ', { size: 14, fill: C.soft }); k.text(x + (d % 2 ? 48 : 34), gh + 20, num(Q[at][d]), { size: 15, bold: true }); });
        else {
          const x = W - 78, y = 92; k.text(x, 20, '로봇이 있는 칸', { size: 14, bold: true, mid: true });
          k.rect(x - 64, y - 54, 128, 108, C.light, { stroke: C.mid }); robot(k, x, y, 14, face);
          MOVE.forEach(([p, q], d) => k.mark(x + p * 40, y + q * 38, num(Q[at][d]), { size: 16, bold: true, fill: Q[at][d] > 0 ? C.green : Q[at][d] < 0 ? C.red : C.soft }));
          k.text(x, y + 78, '도착 +100', { size: 14, mid: true, fill: C.soft }); k.text(x, y + 98, '구덩이 −100', { size: 14, mid: true, fill: C.soft }); k.text(x, y + 118, '한 걸음 −1', { size: 14, mid: true, fill: C.soft });
        }
        // 판마다 걸린 걸음 수
        const top = gh + (N ? 32 : 12), b = H - 2, last = past.slice(-Math.floor(W / 5)), bw = Math.min(14, W / Math.max(30, last.length));
        k.text(0, top + 12, past.length ? `판마다 걸은 걸음, 모두 ${past.length}판` : '판마다 걸은 걸음이 여기에 그려집니다', { size: 13, fill: C.soft });
        k.text(W, top + 12, '빨강은 구덩이', { size: 13, end: true, fill: C.red });
        k.line(0, b, W, b, C.ink, 1.5);
        last.forEach(([n, e], i) => { const h = Math.min(1, n / 60) * (b - top - 20); k.rect(i * bw, b - h, bw - 1, h, e === '도착' ? C.green : C.red); });
      },
      tap(x, y) {
        const c = Math.floor(y / geo.s) * X + Math.floor(x / geo.s);
        if (x >= X * geo.s || y >= Y * geo.s || c === S || c === G) return;
        halt(); way = null; at = S;
        const t = wall.has(c) ? '구덩이' : pit.has(c) ? '빈칸' : '벽';
        wall.delete(c); pit.delete(c); if (t === '벽') wall.add(c); if (t === '구덩이') pit.add(c);
        k.redraw(); k.say(`그 칸을 ${strong(t, '으로/로')} 바꾸었습니다. 적어 둔 점수는 그대로입니다. 100판을 더 하면 새 길을 배우는지 보세요.`);
      }
    });
    const line = () => { const g = greedy(), b = shortest(S, G, new Set([...wall, ...pit]), X, Y); return !b ? '도착 칸까지 가는 길이 없습니다. 벽이나 구덩이를 지워 보세요.' : !g ? '점수만 따라가면 아직 도착하지 못합니다.' : `점수만 따라가면 <b>${g.length - 1}걸음</b>이고, 가장 짧은 길은 ${b.length - 1}걸음입니다.`; };
    k.btn('한 판', idle(() => {
      way = null; at = S; let i = 0; k.redraw();
      run = k.every(70, () => {
        const e = move(true); i++;
        if (!e && i < LIMIT) { k.redraw(); return k.say(`${past.length + 1}번째 판, ${i}걸음째입니다. 떠난 칸의 점수를 고쳤습니다.`); }
        past.push([i, e]); halt(); k.redraw();
        k.say(e === '도착' ? `${i}걸음 만에 도착했습니다. 도착 바로 앞 칸에 좋은 점수가 생겼습니다.` : e ? `${i}걸음 만에 구덩이에 빠졌습니다. 그쪽으로 가는 점수가 낮아졌습니다.` : `${LIMIT}걸음 안에 도착하지 못했습니다.`);
      });
    }), true);
    k.btn('100판', idle(() => { way = null; let n = 0; for (let i = 0; i < 100; i++) if (game() === '도착') n++; at = S; k.redraw(); k.say(`100판 가운데 ${n}판을 도착했습니다. ${line()}`); }));
    k.btn('배운 길 가 보기', idle(() => {
      const g = greedy(); at = S; way = null; k.redraw();
      if (!g) return k.say(line());
      let i = 0; run = k.every(170, () => { face = [0, 1, 2, 3].find((d) => go(g[i], d, X, Y) === g[i + 1]); at = g[++i]; way = g.slice(0, i + 1); if (i === g.length - 1) { halt(); k.say(line()); } k.redraw(); });
    }));
    k.btn('처음부터', idle(() => { fresh(); k.redraw(); k.say('점수를 모두 0으로 지웠습니다.'); }));
    k.say('칸을 누르면 벽, 구덩이, 빈칸으로 바뀝니다. 초록은 좋은 쪽, 빨강은 나쁜 쪽입니다.');
    k.peek = () => ({ Q: Q.map((q) => [...q]), at, past: past.map((p) => [...p]), wall: [...wall], pit: [...pit], busy: !!run, greedy: greedy(), best: shortest(S, G, new Set([...wall, ...pit]), X, Y), s: geo.s, X, Y, S, G });
    k.start();
  };

  // 219 계획-실행-관찰: 아는 지도로 계획하고, 한 칸 가고, 둘레를 보고, 막혔으면 다시 계획한다
  SIM_MAP[219] = function () {
    const X = 7, Y = 5, S = 14, G = 20, SEEN = [9, 23];
    let real = new Set([...SEEN, 17, 10, 19, 26]), known = new Set(SEEN), at = S, face = 1, plan = null, phase = 0, walk = 0, plans = 0, log = [], watch = true, over = false, trail = [S], geo;
    const wayTo = () => shortest(at, G, known, X, Y);
    const note = (i, t) => { log.unshift([i, t]); log = log.slice(0, 6); k.redraw(); k.say(`<b>${['계획', '실행', '관찰'][i]}</b> ${t}`); };
    const reset = () => { play.halt(); known = new Set(SEEN); at = S; face = 1; plan = null; phase = 0; walk = plans = 0; log = []; over = false; trail = [S]; k.redraw(); };
    const finish = (t) => { over = true; k.say(t); return false; };
    const step = () => {
      if (over) reset();
      if (phase === 0) {
        plan = wayTo();
        if (!plan) { note(0, '아는 지도에 갈 길이 없습니다.'); return finish('로봇이 아는 지도에는 도착 칸까지 가는 길이 없습니다. 벽을 지우고 다시 해 보세요.'); }
        plans++; phase = 1; note(0, `${plans > 1 ? '지도를 고쳐 ' : ''}남은 길을 ${plan.length - 1}걸음으로 잡았습니다.`); return true;
      }
      if (phase === 1) {
        const to = plan[1]; face = [0, 1, 2, 3].find((d) => go(at, d, X, Y) === to);
        if (real.has(to)) {
          known.add(to); note(1, `${MOVE[face][2]} 가려다 벽에 부딪혔습니다.`);
          if (!watch) return finish(`처음 계획에 없던 벽에 부딪혀 ${walk}걸음에서 멈췄습니다. <b>보면서 고치기</b>로 바꾸어 다시 해 보세요.`);
          phase = 0; return true;
        }
        at = to; trail.push(at); walk++; plan = plan.slice(1); note(1, `${MOVE[face][2]} 한 칸 갔습니다.`);
        if (at === G) { const b = shortest(S, G, real, X, Y); return finish(`<b>${walk}걸음</b> 만에 도착했습니다. 계획을 ${plans}번 세웠습니다. ` + (b ? `벽을 처음부터 다 알았다면 ${b.length - 1}걸음입니다. ` : '') + 'AI 에이전트도 도구를 쓴 결과를 보고 다음 할 일을 고칩니다.'); }
        phase = watch ? 2 : 1; return true;
      }
      const found = [0, 1, 2, 3].map((d) => go(at, d, X, Y)).filter((c) => c >= 0 && real.has(c) && !known.has(c)), gone = [0, 1, 2, 3].map((d) => go(at, d, X, Y)).filter((c) => c >= 0 && !real.has(c) && known.has(c));
      found.forEach((c) => known.add(c)); gone.forEach((c) => known.delete(c));
      const block = plan.some((c) => known.has(c)); phase = block || gone.length ? 0 : 1;
      note(2, found.length ? `옆 칸에서 새 벽 ${found.length}개를 보았습니다. ${block ? '계획한 길이 막혔습니다.' : '계획한 길은 비어 있습니다.'}` : gone.length ? '벽이 없어진 것을 보았습니다.' : '옆 칸에 달라진 것이 없습니다.');
      return true;
    };
    const k = lab({
      todo: '빗금 친 벽은 로봇이 아직 모릅니다. 칸을 눌러 로봇이 가는 길에 벽을 놓아 봅니다.',
      ratio: (W) => (W < 480 ? 1.06 : 0.72), tall: 0.76,
      draw(k) {
        const { C, W, H, narrow: N } = k, side = N ? 0 : 150, top = N ? 42 : 0, s = Math.min((W - side) / X, (H - top - (N ? 62 : 104)) / Y), mid = (c) => [(c % X + 0.5) * s, top + (Math.floor(c / X) + 0.5) * s], a = s / 2 - 1;
        geo = { s, top };
        for (let c = 0; c < X * Y; c++) {
          const [x, y] = mid(c);
          k.rect(x - a, y - a, a * 2, a * 2, known.has(c) ? C.ink : c === G ? C.red : C.light);
          if (real.has(c) && !known.has(c)) { for (let i = -2; i < 3; i++) { const t = i * a * 0.66, p = Math.max(-a, t - a), q = Math.min(a, t + a); k.line(x + p, y + t - p, x + q, y + t - q, C.mid, 3, { 'stroke-linecap': 'butt' }); } k.rect(x - a, y - a, a * 2, a * 2, 'none', { stroke: C.mid, 'stroke-width': 2 }); }
          if (c === G) k.mark(x, y, '도착', { size: 15, bold: true, fill: C.light });
          if (c === S && at !== S) k.text(x - a + 4, y + a - 5, '출발', { size: 13, bold: true });
        }
        if (trail.length > 1) k.path('M' + trail.map((c) => mid(c).join()).join('L'), C.rose, 6);
        if (plan && plan.length > 1) k.path('M' + plan.map((c) => mid(c).join()).join('L'), C.blue, 4, { 'stroke-dasharray': '2 10' });
        const [rx, ry] = mid(at); if (phase === 2 && !over) k.rect(rx - s * 1.5, ry - s / 2, s * 3, s, 'none', { stroke: C.gold, 'stroke-width': 4 }), k.rect(rx - s / 2, ry - s * 1.5, s, s * 3, 'none', { stroke: C.gold, 'stroke-width': 4 });
        robot(k, rx, ry, s * 0.29, face);
        // 계획, 실행, 관찰 가운데 다음에 할 일
        const bw = N ? (W - 44) / 3 : side - 42, x0 = N ? 0 : W - bw - 20, doing = log.length && !over ? log[0][0] : -1;
        ['계획', '실행', '관찰'].forEach((t, i) => {
          const x = N ? i * (bw + 22) : x0, y = N ? 0 : i * 62, on = i === doing, off = i === 2 && !watch;
          k.rect(x, y, bw, N ? 32 : 40, on ? C.ink : 'none', { stroke: off ? C.line : C.ink, 'stroke-width': 2 }); k.mark(x + bw / 2, y + (N ? 16 : 20), t, { size: 16, bold: true, fill: on ? C.gold : off ? C.dim : C.ink });
          if (i < 2 && !(i === 1 && !watch)) { if (N) k.arrow(x + bw + 2, 16, x + bw + 20, 16, C.ink, 2, 9); else k.arrow(x + bw / 2, y + 42, x + bw / 2, y + 60, C.ink, 2, 9); }
        });
        if (!N && watch) { k.path(`M${x0 + bw + 2},144H${W - 4}V20H${x0 + bw + 10}`, C.ink, 2); k.arrow(x0 + bw + 14, 20, x0 + bw + 2, 20, C.ink, 2, 9); }
        if (!N) { const y = 196; k.rect(x0, y, 20, 20, C.ink); k.text(x0 + 28, y + 16, '아는 벽', { size: 14 }); k.rect(x0 + 1, y + 29, 18, 18, 'none', { stroke: C.mid, 'stroke-width': 2 }); [0, 1].forEach((i) => k.line(x0 + 2 + i * 8, y + 46, x0 + 10 + i * 8, y + 30, C.mid, 3)); k.text(x0 + 28, y + 43, '모르는 벽', { size: 14 }); k.line(x0 + 1, y + 64, x0 + 20, y + 64, C.blue, 4, { 'stroke-dasharray': '2 8' }); k.text(x0 + 28, y + 69, '계획한 길', { size: 14 }); }
        const y = top + s * Y + (N ? 20 : 24), n = N ? 2 : Math.max(2, Math.floor((H - y) / 22) + 1);
        log.slice(0, n).forEach(([i, t], j) => { k.text(0, y + j * 22, ['계획', '실행', '관찰'][i], { size: 14, bold: true, fill: j ? C.soft : C.red }); k.text(38, y + j * 22, N && t.length > 24 ? t.split('. ')[0] : t, { size: 14, fill: j ? C.soft : C.ink }); });
        if (!log.length) k.text(0, y, '로봇이 한 일이 여기에 적힙니다.', { size: 14, fill: C.soft });
      },
      tap(x, y) {
        const c = Math.floor((y - geo.top) / geo.s) * X + Math.floor(x / geo.s);
        if (x >= X * geo.s || y < geo.top || y >= geo.top + Y * geo.s || [S, G, at].includes(c)) return;
        if (over) reset();
        const put = !real.has(c);
        if (put) real.add(c); else { real.delete(c); if (at === S && !log.length) known.delete(c); }
        k.redraw(); k.say(put ? '벽을 놓았습니다. 로봇은 그 벽 옆에 가야 압니다.' : '벽을 지웠습니다.');
      }
    });
    k.pick('하는 방법', [[true, '보면서 고치기'], [false, '처음 계획대로만']], watch, (v) => { watch = v; reset(); k.say(v ? '한 칸 갈 때마다 옆 칸을 보고, 길이 막히면 다시 계획합니다.' : '처음에 세운 계획을 끝까지 그대로 따릅니다.'); });
    k.row();
    const play = k.play({ step, ms: 520, one: '한 단계', auto: '자동' });
    k.btn('처음부터', () => { reset(); k.say('로봇을 출발 칸에 놓고, 알아낸 벽도 지웠습니다.'); });
    k.say('로봇은 까만 벽 두 개만 알고 있습니다. 한 단계를 누르면 계획부터 합니다.');
    k.peek = () => ({ real: [...real], known: [...known], at, plan: plan && [...plan], phase, walk, plans, log: log.map((l) => [...l]), watch, over, trail: [...trail], busy: play.on, geo: { ...geo }, X, Y, S, G });
    k.start();
  };
})();
