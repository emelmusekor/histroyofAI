// E 자료구조·알고리즘, F 데이터·네트워크·검색
(function () {
  const { rng, josa, clamp, shuffle } = simTool, strong = (w, p) => simTool.strong(w, p);
  const newSeed = () => Math.floor(Math.random() * 1e9);

  // 73 정렬: 세 가지 방법을 한 번의 비교씩 실행한다
  SIM_MAP[73] = function () {
    const N = 12;
    const WAYS = {
      bubble: ['거품 정렬', function* (a) {
        for (let e = N - 1; e > 0; e--) { let sw = 0; for (let i = 0; i < e; i++) { yield [i, i + 1]; if (a[i] > a[i + 1]) { swap(a, i, i + 1); sw = 1; } } done.add(e); if (!sw) break; }
      }],
      pick: ['선택 정렬', function* (a) {
        for (let s = 0; s < N - 1; s++) { let m = s; for (let i = s + 1; i < N; i++) { yield [m, i]; if (a[i] < a[m]) m = i; } if (m !== s) swap(a, m, s); done.add(s); }
      }],
      quick: ['퀵 정렬', function* (a) {
        const go = function* (lo, hi) {
          if (lo > hi) return;
          if (lo === hi) { done.add(lo); return; }
          pivot = hi;
          let p = lo;
          for (let i = lo; i < hi; i++) { yield [i, hi]; if (a[i] < a[hi]) { if (i !== p) swap(a, i, p); p++; } }
          if (p !== hi) swap(a, p, hi);
          done.add(p); pivot = -1;
          yield* go(lo, p - 1); yield* go(p + 1, hi);
        };
        yield* go(0, N - 1);
      }]
    };
    let way = 'bubble', base, a, run, look, done, pivot, cmp, sw, fin, log = {};
    const swap = (b, i, j) => { [b[i], b[j]] = [b[j], b[i]]; sw++; };
    const reset = () => { a = [...base]; done = new Set(); look = null; pivot = -1; cmp = sw = 0; fin = false; run = WAYS[way][1](a); };
    const mix = (seed) => { base = shuffle([...Array(N)].map((_, i) => i * 8 + 8), rng(seed)); log = {}; reset(); };
    mix(5);
    const step = () => {
      if (fin) { reset(); k.redraw(); k.say('처음 차례로 돌아왔습니다.'); return true; }
      const r = run.next();
      if (r.done) {
        fin = true; look = null; log[way] = cmp;
        k.redraw();
        const rest = Object.keys(WAYS).filter((w) => !log[w]).map((w) => WAYS[w][0]);
        k.say(`${josa(WAYS[way][0], '은/는')} 비교 <b>${cmp}번</b>, 자리 바꿈 ${sw}번 만에 마쳤습니다. ` + (rest.length ? `같은 막대를 ${josa(rest[0], '으로/로')}도 해 보세요.` : '같은 막대인데 비교한 횟수가 방법마다 다릅니다.'));
        return false;
      }
      look = r.value; cmp++;
      k.redraw();
      const [i, j] = look;
      k.say(`${cmp}번째 비교: ${josa(a[i], '과/와')} ${josa(a[j], '을/를')} 비교합니다.` + (pivot >= 0 ? ` 기준은 ${a[pivot]}입니다.` : ''));
      return true;
    };
    const k = lab({
      todo: '막대를 작은 수부터 늘어놓는 세 가지 방법을 차례로 해 봅니다.',
      draw(k) {
        const { C, W, H } = k, top = 34, bw = W / N, h = H - top - 26;
        const t = Object.keys(WAYS).filter((w) => log[w]).map((w) => `${WAYS[w][0]} ${log[w]}번`).join(',  ');
        k.text(0, 18, t ? `비교한 횟수: ${t}` : `비교 ${cmp}번`, { size: 15, fill: C.soft });
        if (t && !fin) k.text(W, 18, `지금 ${cmp}번`, { size: 15, end: true, bold: true });
        a.forEach((v, i) => {
          const on = look && look.includes(i), bh = v / 100 * h;
          k.rect(i * bw + 3, H - 24 - bh, bw - 6, bh, on ? C.red : i === pivot ? C.gold : done.has(i) || fin ? C.ink : C.mid);
          k.mark((i + 0.5) * bw, H - 10, v, { size: k.narrow ? 13 : 15, bold: on });
        });
      },
      down(x, y) { play.halt(); this.move(x, y); },
      move(x, y) {
        const i = clamp(Math.floor(x / (k.W / N)), 0, N - 1), h = k.H - 60;
        if (!fin && cmp === 0) a = [...base]; else base = [...a];
        base[i] = clamp(Math.round((k.H - 24 - y) / h * 100), 1, 99);
        log = {}; reset(); k.redraw(); k.say('막대 높이를 바꾸었습니다. 이 차례에서 처음부터 시작합니다.');
      }
    });
    k.pick('정렬 방법', Object.keys(WAYS).map((w) => [w, WAYS[w][0]]), way, (v) => { way = v; play.halt(); reset(); k.redraw(); k.say(`${josa(WAYS[v][0], '으로/로')} 처음 차례부터 다시 합니다.`); });
    k.row();
    const play = k.play({ step, ms: 110 });
    k.btn('새로 섞기', () => { play.halt(); mix(newSeed()); k.redraw(); k.say('막대를 새로 섞었습니다.'); });
    k.say('자동을 누르면 빨간 두 막대를 비교하면서 자리를 바꿉니다. 막대를 위아래로 끌면 수가 바뀝니다.');
    k.peek = () => ({ way, base: [...base], a: [...a], cmp, sw, fin, log: { ...log } });
    k.start();
  };

  // 74 이진 탐색: 차례대로 든 서랍 32칸에서 하나를 찾는다
  SIM_MAP[74] = function () {
    const N = 32, R = 4, Q = 8;
    let arr, goal, open, lo, hi, n, found, geo, bar;
    const reset = (seed) => {
      const r = rng(seed), s = new Set();
      while (s.size < N) s.add(1 + Math.floor(r() * 99));
      arr = [...s].sort((a, b) => a - b); goal = arr[Math.floor(r() * N)];
      open = new Set(); lo = 0; hi = N - 1; n = 0; found = false;
    };
    reset(11);
    const look = (i) => {
      if (found || open.has(i)) return;
      open.add(i); n++;
      const v = arr[i], out = i < lo || i > hi;
      if (v === goal) { found = true; lo = hi = i; } else if (!out) { if (v < goal) lo = i + 1; else hi = i - 1; }
      k.redraw(); bar.disabled = found;
      const left = hi - lo + 1;
      k.say(found ? `${n}번 만에 ${strong(goal, '을/를')} 찾았습니다. 늘 가운데를 열면 32칸이어도 많아야 6번이면 됩니다. 앞에서부터 하나씩 열었다면 ${arr.indexOf(goal) + 1}번째에 나옵니다.`
        : out ? `${josa(v, '은/는')} 이미 아닌 쪽에 있는 칸입니다. 남은 칸은 그대로 ${left}칸입니다.`
          : `${josa(v, '은/는')} ${goal}보다 ${v < goal ? '작습니다. 앞쪽' : '큽니다. 뒤쪽'} 칸은 볼 까닭이 없어졌습니다. 이제 <b>${left}칸</b> 가운데 있습니다.`);
    };
    const k = lab({
      todo: '',
      ratio: (W) => (W < 480 ? 0.72 : 0.5),
      draw(k) {
        k.todo(`작은 수부터 차례로 든 서랍입니다. ${josa(goal, '을/를')} 찾을 때까지 서랍을 눌러 엽니다.`);
        const { C, W, H } = k, cw = W / Q, ch = Math.min(H / R, cw * 1.4), y0 = (H - ch * R) / 2;
        geo = { cw, ch, y0 };
        for (let i = 0; i < N; i++) {
          const x = (i % Q) * cw, y = y0 + Math.floor(i / Q) * ch, out = i < lo || i > hi, hit = found && arr[i] === goal;
          k.rect(x + 2, y + 2, cw - 4, ch - 4, hit ? C.red : open.has(i) ? C.light : out ? 'none' : C.ink, { stroke: out && !open.has(i) ? C.line : C.ink, 'stroke-width': 1.5 });
          if (open.has(i)) k.mark(x + cw / 2, y + ch / 2, arr[i], { size: k.narrow ? 18 : 24, bold: true, fill: hit ? C.light : C.ink });
          else if (!out) k.rect(x + cw / 2 - 7, y + ch * 0.62, 14, 4, C.mid);
        }
      },
      tap(x, y) {
        const c = Math.floor(x / geo.cw), r = Math.floor((y - geo.y0) / geo.ch);
        if (c >= 0 && c < Q && r >= 0 && r < R) look(r * Q + c);
      }
    });
    bar = k.btn('남은 칸의 가운데 열기', () => look((lo + hi) >> 1), true);
    k.btn('다른 수 찾기', () => { reset(newSeed()); bar.disabled = false; k.redraw(); k.say('서랍 속 수와 찾을 수를 새로 정했습니다.'); });
    k.say('아무 서랍이나 하나 열어 보세요. 까만 칸이 아직 가능성이 있는 칸입니다.');
    k.peek = () => ({ arr, goal, lo, hi, n, found });
    k.start();
  };

  // 75, 76, 78 칸으로 된 지도에서 길 찾기
  const gridLab = (id) => {
    const narrow = document.getElementById('simContainer').clientWidth < 480;
    const X = narrow ? 8 : 11, Y = narrow ? 7 : 8, N = X * Y, S = Math.floor(Y / 2) * X, G = S + X - 1;
    let walls, heur = true, res, shown, geo, paint, last;
    const near = (c) => { const x = c % X, y = (c / X) | 0, a = []; if (x < X - 1) a.push(c + 1); if (y < Y - 1) a.push(c + X); if (x > 0) a.push(c - 1); if (y > 0) a.push(c - X); return a.filter((d) => !walls.has(d)); };
    const dist = (c) => Math.abs(c % X - G % X) + Math.abs(((c / X) | 0) - ((G / X) | 0));
    const trace = (from) => { const p = [G]; while (p[0] !== S) p.unshift(from[p[0]]); return p; };
    // 세 방법을 실제로 돌려 칸을 본 차례와 찾은 길을 적는다.
    const solve = (kind, h) => {
      const order = [], info = {};
      if (kind === 'dfs') {
        const seen = new Set([S]), st = [S], marks = [];
        order.push(S); marks.push([...st]);
        while (st.length && st[st.length - 1] !== G) {
          const c = near(st[st.length - 1]).find((d) => !seen.has(d));
          if (c == null) st.pop(); else { seen.add(c); st.push(c); order.push(c); }
          marks.push([...st]);
        }
        return { order, path: st.length ? [...st] : null, marks };
      }
      const from = {}, g = { [S]: 0 }, open = [S], shut = new Set();
      while (open.length) {
        let b = 0;
        if (kind === 'star') for (let i = 1; i < open.length; i++) { const f = (c) => g[c] + (h ? dist(c) : 0); if (f(open[i]) < f(open[b]) || (f(open[i]) === f(open[b]) && g[open[i]] > g[open[b]] && h)) b = i; }
        const c = open.splice(b, 1)[0];
        shut.add(c); order.push(c); info[c] = [g[c], dist(c)];
        if (c === G) return { order, path: trace(from), info };
        for (const d of near(c)) if (!(d in g) || (g[c] + 1 < g[d] && !shut.has(d))) { if (!(d in g)) open.push(d); g[d] = g[c] + 1; from[d] = c; }
      }
      return { order, path: null, info };
    };
    const kind = { 75: 'dfs', 76: 'bfs', 78: 'star' }[id];
    // 벽을 흩어 놓되, 길이 있고 조금은 돌아가야 하는 지도만 쓴다.
    const setMap = (seed) => {
      for (let n = 0; ; n++) {
        const r = rng(seed + n);
        walls = new Set();
        for (let c = 0; c < N; c++) if (c !== S && c !== G && r() < 0.3) walls.add(c);
        const p = solve('bfs').path;
        if (p && p.length - 1 >= X + 3) return;
      }
    };
    setMap(7);
    const plan = () => { res = solve(kind, heur); shown = 0; };
    plan();
    const total = () => (kind === 'dfs' ? res.marks.length : res.order.length);
    const report = () => {
      const c = res.order.length, L = res.path && res.path.length - 1;
      if (!res.path) return k.say(`갈 수 있는 ${c}칸을 모두 보았지만 도착 칸으로 가는 길이 없습니다. 벽을 하나 지워 보세요.`);
      if (kind === 'dfs') { const best = solve('bfs').path.length - 1; k.say(`${c}칸을 보고 <b>${L}칸짜리</b> 길을 찾았습니다. ` + (best < L ? `가장 짧은 길은 ${best}칸입니다. 한쪽으로 끝까지 가 보는 방법이라 돌아가는 길이 나오기도 합니다.` : '이번에는 가장 짧은 길입니다.')); }
      if (kind === 'bfs') k.say(`${c}칸을 보고 <b>${L}칸짜리</b> 길을 찾았습니다. 가까운 칸부터 보므로 처음 찾은 길이 가장 짧은 길입니다.`);
      if (kind === 'star') { const o = solve('star', !heur); k.say(heur ? `<b>${c}칸</b>만 보고 가장 짧은 ${L}칸짜리 길을 찾았습니다. 어림을 쓰지 않으면 ${o.order.length}칸을 봅니다.` : `어림을 쓰지 않으니 <b>${c}칸</b>을 보았습니다. 어림을 쓰면 ${o.order.length}칸이면 됩니다. 길은 둘 다 ${L}칸입니다.`); }
    };
    const step = () => {
      if (shown >= total()) { shown = 0; k.redraw(); return true; }
      shown++; k.redraw();
      if (shown >= total()) { report(); return false; }
      if (kind === 'dfs') {
        const a = res.marks[shown - 1], b = res.marks[shown - 2];
        k.say(!b || a.length > b.length ? `갈 수 있는 쪽으로 한 칸 더 들어갑니다. 지금 ${a.length - 1}칸째입니다.` : '더 갈 곳이 없어 한 칸 되돌아갑니다.');
      } else {
        const c = res.order[shown - 1], [g, h] = res.info[c];
        k.say(kind === 'bfs' ? `출발에서 <b>${g}칸</b> 떨어진 칸을 보고 있습니다.` : heur ? `온 길 ${g}칸에 남은 거리 어림 ${h}칸을 더한 ${strong(g + h, '이/가')} 가장 작은 칸입니다.` : `온 길이 <b>${g}칸</b>으로 가장 짧은 칸입니다.`);
      }
      return true;
    };
    const k = lab({
      todo: { 75: '칸을 눌러 벽을 놓거나 지우고, 한 길로 끝까지 들어가 보는 탐색을 봅니다.', 76: '칸을 눌러 벽을 놓거나 지우고, 가까운 칸부터 번져 가는 탐색을 봅니다.', 78: '칸을 눌러 벽을 놓거나 지우고, 남은 거리를 어림하며 찾는 탐색을 봅니다.' }[id],
      ratio: () => Y / X, tall: Y / X,
      draw(k) {
        const { C, W, H } = k, s = Math.floor(Math.min(W / X, H / Y)), x0 = (W - s * X) / 2, y0 = (H - s * Y) / 2;
        geo = { s, x0, y0 };
        const mid = (c) => [x0 + (c % X + 0.5) * s, y0 + (((c / X) | 0) + 0.5) * s];
        const fin = shown >= total(), m = kind === 'dfs' && shown ? res.marks[shown - 1] : null;
        const seen = kind === 'dfs' ? new Map() : new Map(res.order.slice(0, shown).map((c, i) => [c, i]));
        if (kind === 'dfs') for (let i = 0; i < shown; i++) res.marks[i].forEach((c) => { if (!seen.has(c)) seen.set(c, seen.size); });
        for (let c = 0; c < N; c++) {
          const x = x0 + (c % X) * s, y = y0 + ((c / X) | 0) * s;
          if (walls.has(c)) { k.rect(x + 1, y + 1, s - 2, s - 2, C.hole); continue; }
          k.rect(x + 1, y + 1, s - 2, s - 2, seen.has(c) ? C.gold : C.light, seen.has(c) ? { 'fill-opacity': 0.55 } : {});
        }
        const path = fin ? res.path : m;
        if (path && path.length > 1) k.path('M' + path.map((c) => mid(c).join(',')).join('L'), C.red, Math.max(5, s * 0.14), { opacity: fin ? 1 : 0.75 });
        seen.forEach((i, c) => {
          if (c === S || c === G) return;
          const [x, y] = mid(c), on = path && path.includes(c);
          if (on) k.dot(x, y, s * 0.27, C.paper);
          const t = kind === 'star' && heur ? res.info[c].join('+') : kind === 'dfs' ? i : res.info[c][0];
          k.mark(x, y, t, { size: kind === 'star' && heur ? 13 : 15, bold: on });
        });
        [[S, '출발'], [G, '도착']].forEach(([c, t]) => { const [x, y] = mid(c); k.rect(x - s / 2 + 1, y - s / 2 + 1, s - 2, s - 2, C.red); k.mark(x, y, t, { size: s < 46 ? 14 : 16, bold: true, fill: C.light }); });
        // 마지막에 본 칸
        if (!fin && shown && kind !== 'dfs') { const [x, y] = mid(res.order[shown - 1]); k.rect(x - s / 2 + 2, y - s / 2 + 2, s - 4, s - 4, 'none', { stroke: C.red, 'stroke-width': 3 }); }
      },
      down(x, y) { const c = at(x, y); if (c == null || c === S || c === G) return false; last = [x, y]; paint = !walls.has(c); edit(c); },
      // 빨리 끌어도 지나간 칸을 빠뜨리지 않는다.
      move(x, y) {
        const n = Math.ceil(Math.hypot(x - last[0], y - last[1]) / (geo.s / 3));
        for (let i = 1; i <= n; i++) { const c = at(last[0] + (x - last[0]) * i / n, last[1] + (y - last[1]) * i / n); if (c != null && c !== S && c !== G && walls.has(c) !== paint) edit(c); }
        last = [x, y];
      }
    });
    const at = (x, y) => { const c = Math.floor((x - geo.x0) / geo.s), r = Math.floor((y - geo.y0) / geo.s); return c < 0 || r < 0 || c >= X || r >= Y ? null : r * X + c; };
    const edit = (c) => { play.halt(); if (paint) walls.add(c); else walls.delete(c); plan(); k.redraw(); k.say(paint ? '벽을 놓았습니다. 길 찾기를 누르면 이 지도에서 다시 찾습니다.' : '벽을 지웠습니다. 길 찾기를 누르면 이 지도에서 다시 찾습니다.'); };
    if (kind === 'star') { k.pick('어림 쓰기', [[true, '남은 거리 어림 쓰기'], [false, '어림 쓰지 않기']], true, (v) => { heur = v; play.halt(); plan(); k.redraw(); k.say(v ? '칸에 적은 두 수는 온 길과 남은 거리 어림입니다.' : '온 길만 보고 찾습니다. 칸에 적은 수는 출발에서 온 길입니다.'); }); k.row(); }
    const play = k.play({ step, ms: 90, auto: '길 찾기' });
    k.btn('벽 모두 지우기', () => { play.halt(); walls.clear(); plan(); k.redraw(); k.say('빈 지도입니다. 벽을 직접 놓아 보세요.'); });
    k.btn('다른 지도', () => { play.halt(); setMap(newSeed()); plan(); k.redraw(); k.say('다른 지도입니다.'); });
    k.say({ 75: '칸에 적히는 수는 그 칸을 본 차례입니다.', 76: '칸에 적히는 수는 출발에서 떨어진 거리입니다.', 78: '칸에 적히는 두 수는 온 길과 남은 거리 어림입니다.' }[id]);
    k.peek = () => ({ X, Y, S, G, walls: [...walls], order: res.order, path: res.path, heur, fin: shown >= total() });
    k.start();
  };
  SIM_MAP[75] = () => gridLab(75);
  SIM_MAP[76] = () => gridLab(76);
  SIM_MAP[78] = () => gridLab(78);

  // 77 다익스트라: 마을 지도에서 가장 빨리 가는 길
  SIM_MAP[77] = function () {
    const P = { 집: [0.08, 0.5], 학교: [0.3, 0.14], 공원: [0.33, 0.84], 시장: [0.52, 0.48], 도서관: [0.7, 0.13], 병원: [0.72, 0.84], 역: [0.92, 0.48] };
    const names = Object.keys(P), NEXT = [1, 2, 4, 7, Infinity];
    const E = [['집', '학교', 4], ['집', '공원', 2], ['집', '시장', 7], ['학교', '시장', 1], ['학교', '도서관', 7], ['공원', '시장', 4], ['공원', '병원', 7], ['시장', '도서관', 2], ['시장', '병원', 1], ['도서관', '역', 4], ['병원', '역', 4], ['시장', '역', 7]];
    let goal = '역', dist, from, order, notes, fixed, geo;
    const solve = () => {
      dist = {}; from = {}; order = []; notes = [];
      names.forEach((n) => { dist[n] = Infinity; }); dist['집'] = 0;
      const snap = [{ ...dist }], left = new Set(names);
      while (left.size) {
        const c = [...left].reduce((a, b) => (dist[b] < dist[a] ? b : a));
        if (dist[c] === Infinity) break;
        left.delete(c); order.push(c);
        const fix = [];
        E.forEach((e) => {
          const d = e[0] === c ? e[1] : e[1] === c ? e[0] : null;
          if (!d || !left.has(d) || dist[c] + e[2] >= dist[d]) return;
          fix.push([d, dist[d], dist[c] + e[2]]); dist[d] = dist[c] + e[2]; from[d] = c;
        });
        notes.push(fix); snap.push({ ...dist });
      }
      solve.snap = snap;
    };
    const way = (n) => { const p = [n]; while (from[p[0]]) p.unshift(from[p[0]]); return p; };
    solve(); fixed = order.length;
    const all = () => fixed >= order.length;
    const tell = () => {
      if (dist[goal] === Infinity) return k.say(`${goal}까지 가는 길이 모두 막혔습니다. × 표시를 누르면 다시 열립니다.`);
      k.say(`집에서 ${goal}까지 가장 빠른 길은 <b>${dist[goal]}분</b>입니다. ${way(goal).join(', ')} 차례로 갑니다.`);
    };
    const step = () => {
      if (all()) { fixed = 0; k.redraw(); k.say('집에서 시작합니다. 아직 아무 곳도 정하지 않았습니다.'); return true; }
      const c = order[fixed], fx = notes[fixed];
      fixed++; k.redraw();
      k.say(`아직 정하지 않은 곳 가운데 ${josa(c, '이/가')} <b>${solve.snap[fixed - 1][c]}분</b>으로 가장 가까워서 정했습니다.` + (fx.length ? ' ' + fx.map(([d, o, n]) => (o === Infinity ? `${josa(d, '은/는')} ${n}분` : `${josa(d, '은/는')} ${o}분에서 ${n}분`)).join(', ') + '이 됩니다.' : ''));
      if (all()) { k.after(play.on ? 900 : 1600, () => { if (all()) tell(); }); return false; }
      return true;
    };
    const k = lab({
      todo: '길에 적힌 분을 누르면 시간이 바뀌거나 길이 막힙니다. 곳을 누르면 그곳까지 가는 길을 찾습니다.',
      ratio: (W) => (W < 480 ? 1.02 : 0.64),
      draw(k) {
        const { C, W, H } = k, px = 30, py = 30, r = k.narrow ? 27 : 33;
        const at = (n) => (k.narrow ? [px + P[n][1] * (W - 2 * px), py + P[n][0] * (H - 2 * py)] : [px + P[n][0] * (W - 2 * px), py + P[n][1] * (H - 2 * py)]);
        const d = solve.snap[Math.min(fixed, solve.snap.length - 1)], path = all() && dist[goal] < Infinity ? way(goal) : [], set = new Set(order.slice(0, fixed));
        geo = { E: [], P: names.map((n) => [n, ...at(n)]), r };
        const on = (a, b) => { const i = path.indexOf(a), j = path.indexOf(b); return i >= 0 && j >= 0 && Math.abs(i - j) === 1; };
        E.forEach(([a, b, w]) => { const [x1, y1] = at(a), [x2, y2] = at(b), hot = on(a, b); k.line(x1, y1, x2, y2, hot ? C.red : C.mid, hot ? 9 : 4, { 'stroke-dasharray': w === Infinity ? '2 12' : null }); });
        E.forEach(([a, b, w], i) => {
          const [x1, y1] = at(a), [x2, y2] = at(b), x = (x1 + x2) / 2, y = (y1 + y2) / 2;
          geo.E.push([i, x, y]);
          k.rect(x - 19, y - 16, 38, 32, on(a, b) ? C.red : C.light, { stroke: C.ink, 'stroke-width': 1.5 });
          k.mark(x, y, w === Infinity ? '×' : w + '분', { size: 15, bold: true, fill: on(a, b) ? C.light : C.ink });
        });
        names.forEach((n) => {
          const [x, y] = at(n), ok = set.has(n);
          k.dot(x, y, r, ok ? C.ink : C.paper, { stroke: n === goal ? C.red : C.ink, 'stroke-width': n === goal ? 5 : 2.5 });
          k.mark(x, y - 8, n, { size: n.length > 2 ? 14 : 16, bold: true, fill: ok ? C.light : C.ink });
          k.mark(x, y + 11, d[n] === Infinity ? '?' : d[n] + '분', { size: 14, fill: ok ? C.gold : C.soft });
        });
      },
      tap(x, y) {
        const near = (l) => l.map((p) => [Math.hypot(p[1] - x, p[2] - y), p[0]]).sort((a, b) => a[0] - b[0])[0];
        const e = near(geo.E), p = near(geo.P);
        if (p[0] < geo.r && p[0] < e[0]) { if (p[1] === '집') return; goal = p[1]; play.halt(); fixed = order.length; }
        else if (e[0] < 30) { const w = E[e[1]][2]; E[e[1]][2] = NEXT[(NEXT.indexOf(w) + 1) % NEXT.length]; play.halt(); solve(); fixed = order.length; }
        else return;
        k.redraw(); tell();
      }
    });
    const play = k.play({ step, ms: 1500, one: '한 곳씩 정하기', auto: '자동' });
    k.btn('길 바로 보기', () => { play.halt(); fixed = order.length; k.redraw(); tell(); });
    tell();
    k.peek = () => ({ dist: { ...dist }, path: dist[goal] < Infinity ? way(goal) : null, goal, E: E.map((e) => [e[0], e[1], e[2] === Infinity ? null : e[2]]) });
    k.start();
  };

  // 84 미니맥스: 상대가 가장 나쁜 수를 고른다고 보고 가지를 고른다
  SIM_MAP[84] = function () {
    let leaf, mine, tries = 0, sum = 0, best = 0, geo;
    const low = (i) => Math.min(...leaf[i]);
    const root = () => Math.max(low(0), low(1), low(2));
    const deal = (seed) => {
      const r = rng(seed);
      do { leaf = [0, 1, 2].map(() => shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], r).slice(0, 3)); } while (new Set([low(0), low(1), low(2)]).size < 3 || Math.max(...leaf.flat()) === Math.max(...leaf[[0, 1, 2].find((i) => low(i) === root())]));
      mine = null;
    };
    deal(3);
    const k = lab({
      todo: '내가 길을 하나 고르면 상대는 그 아래에서 나에게 가장 나쁜 점수를 고릅니다.',
      ratio: (W) => (W < 480 ? 0.95 : 0.62),
      draw(k) {
        const { C, W, H } = k, y0 = 30, y1 = H * 0.46, y2 = H - 34, bw = W / 3, lw = Math.min(bw / 3 - 6, 54);
        geo = { bw, y1 };
        const open = mine != null;
        k.text(0, 20, '내 차례', { size: 14, fill: C.soft }); k.text(0, y1 - 34, '상대 차례', { size: 14, fill: C.soft });
        leaf.forEach((l, i) => {
          const cx = (i + 0.5) * bw, pick = mine === i, good = open && low(i) === root();
          k.line(W / 2, y0, cx, y1, pick ? C.red : C.mid, pick ? 8 : 4);
          l.forEach((v, j) => {
            const x = cx + (j - 1) * (lw + 6), chosen = open && v === low(i);
            k.line(cx, y1, x, y2, chosen ? (pick ? C.red : C.ink) : C.line, chosen ? 5 : 3);
          });
          l.forEach((v, j) => {
            const x = cx + (j - 1) * (lw + 6), chosen = open && v === low(i);
            k.rect(x - lw / 2, y2 - 24, lw, 50, chosen ? (pick ? C.red : C.ink) : C.light, { stroke: C.ink, 'stroke-width': 1.5 });
            k.mark(x, y2 + 1, v, { size: 24, bold: true, fill: chosen ? C.light : C.ink });
          });
          const r = k.narrow ? 28 : 34;
          k.dot(cx, y1, r, good ? C.gold : pick ? C.red : C.light, { stroke: C.ink, 'stroke-width': 2.5 });
          k.mark(cx, y1, open ? low(i) : ['왼쪽', '가운데', '오른쪽'][i], { size: open ? 26 : 15, bold: true, fill: pick && !good ? C.light : C.ink });
        });
        k.dot(W / 2, y0, 27, open ? C.gold : C.ink, { stroke: C.ink, 'stroke-width': 2.5 });
        k.mark(W / 2, y0, open ? root() : '나', { size: open ? 24 : 18, bold: true, fill: open ? C.ink : C.light });
      },
      tap(x) { choose(clamp(Math.floor(x / geo.bw), 0, 2)); }
    });
    const choose = (i) => {
      if (mine != null) return;
      tries++; sum += low(i); best += root();
      mine = i;
      const big = Math.max(...leaf[i]);
      k.redraw();
      k.say((low(i) === root() ? `<b>${low(i)}점</b>을 얻었습니다. 세 길의 가장 나쁜 점수가 ${[0, 1, 2].map(low).join(', ')}이니 가장 큰 ${root()}점 길이 맞습니다.`
        : `${big}점을 보고 들어가도 상대가 <b>${low(i)}점</b>을 고릅니다. 가장 나쁜 점수가 ${root()}점인 길이 더 낫습니다.`) + (tries ? ` 지금까지 ${tries}판에 ${sum}점, 가장 좋게 골랐다면 ${best}점입니다.` : ''));
    };
    ['왼쪽', '가운데', '오른쪽'].forEach((t, i) => k.btn(t, () => choose(i)));
    k.btn('새 판', () => { deal(newSeed()); k.redraw(); k.say('점수를 새로 놓았습니다. 상대가 무엇을 고를지 먼저 생각하고 길을 고릅니다.'); }, true);
    k.say('아래 점수 아홉 개를 보고, 상대가 고를 점수까지 생각해서 길을 고르세요.');
    k.peek = () => ({ leaf, mine, lows: [0, 1, 2].map(low), root: root(), tries, sum, best });
    k.start();
  };

  // 95 TF-IDF: 그 글에 자주, 다른 글에는 드물게 나오는 낱말에 높은 점수를 준다
  SIM_MAP[95] = function () {
    const DOCS = ['로봇 상자 로봇 바퀴 길 공장', '고양이 길 상자 잠 고양이 집', '지도 길 학교 길 집 다리', '로봇 청소 집 먼지 길 고양이', '바퀴 자전거 길 다리 자전거 학교', '공장 먼지 상자 로봇 팔 상자'].map((d) => d.split(' '));
    const N = DOCS.length, df = {};
    DOCS.forEach((d) => new Set(d).forEach((w) => { df[w] = (df[w] || 0) + 1; }));
    const idf = (w) => Math.log(N / df[w]);
    const score = (d, w) => d.filter((x) => x === w).length / d.length * idf(w);
    const top = Math.max(...DOCS.flatMap((d) => d.map((w) => score(d, w))));
    let ask = new Set(['로봇']), geo;
    const total = (d) => [...ask].reduce((s, w) => s + score(d, w), 0);
    const two = (v) => (Math.round(v * 100) / 100).toFixed(2);
    const k = lab({
      todo: '낱말을 눌러 검색어로 고르면, 여섯 글의 점수가 바뀝니다.',
      ratio: (W) => (W < 480 ? 1.02 : 0.62),
      draw(k) {
        const { C, W, H } = k, rh = H / N, x0 = k.narrow ? 0 : 26, ww = k.narrow ? W / 6 : (W * 0.68 - x0) / 6, ch = k.narrow ? rh - 16 : Math.min(rh - 12, 70);
        const tot = DOCS.map(total), best = Math.max(...tot), max = Math.max(best, 0.3);
        geo = { rh, x0, ww };
        DOCS.forEach((d, i) => {
          const y = i * rh + 4, win = best > 0 && tot[i] === best;
          if (!k.narrow) k.mark(10, y + ch / 2, i + 1, { size: 15, bold: win, fill: win ? C.red : C.soft });
          d.forEach((w, j) => {
            const x = x0 + j * ww, on = ask.has(w), s = score(d, w) / top;
            k.rect(x + 2, y, ww - 4, ch, C.ink, { 'fill-opacity': (s > 0.45 ? 0.62 + (s - 0.45) * 0.69 : 0.04 + s * 0.84).toFixed(3), stroke: on ? C.red : C.mid, 'stroke-width': on ? 3.5 : 1 });
            k.mark(x + ww / 2, y + ch / 2, w, { size: k.narrow ? 14 : 16, bold: on, fill: s > 0.45 ? C.light : C.ink });
          });
          // 검색 점수
          if (k.narrow) { const v = tot[i] / max * (W - 64); k.text(3, y + ch + 11, i + 1, { size: 13, bold: win, fill: win ? C.red : C.soft }); k.rect(16, y + ch + 3, v, 7, win ? C.red : C.soft); if (ask.size) k.text(v + 22, y + ch + 11, two(tot[i]), { size: 13, bold: win }); }
          else { const bx = W * 0.68 + 14, bw = W - bx - 44, v = tot[i] / max * bw; k.rect(bx, y + ch / 2 - 9, v, 18, win ? C.red : C.soft); if (ask.size) k.text(bx + v + 6, y + ch / 2 + 5, two(tot[i]), { size: 15, bold: win }); }
        });
      },
      tap(x, y) {
        const i = Math.floor(y / geo.rh), j = Math.floor((x - geo.x0) / geo.ww), w = DOCS[i] && DOCS[i][j];
        if (!w || x < geo.x0) return;
        if (ask.has(w)) ask.delete(w); else ask.add(w);
        k.redraw();
        if (!ask.has(w)) return k.say(ask.size ? `검색어에서 ${josa(w, '을/를')} 뺐습니다.` : '검색어가 없습니다. 낱말을 하나 눌러 보세요.');
        const tot = DOCS.map(total), b = tot.indexOf(Math.max(...tot)) + 1;
        k.say(`${josa(w, '은/는')} 여섯 글 가운데 ${df[w]}곳에 나와서 드문 정도가 log(6÷${df[w]}) = <b>${two(idf(w))}</b>입니다. ` + (df[w] >= 5 ? '거의 모든 글에 나오는 낱말은 골라도 점수가 조금만 오릅니다.' : `지금 점수가 가장 높은 글은 ${b}번 글입니다.`));
      }
    });
    k.btn('검색어 모두 지우기', () => { ask.clear(); k.redraw(); k.say('검색어가 없습니다. 낱말을 하나 눌러 보세요.'); });
    k.say('칸이 진할수록 그 글을 잘 나타내는 낱말입니다. 지금 검색어는 로봇입니다.');
    k.peek = () => ({ docs: DOCS, ask: [...ask], tot: DOCS.map(total), idf: Object.fromEntries(Object.keys(df).map((w) => [w, idf(w)])) });
    k.start();
  };

  // 96 PageRank: 링크를 따라 점수를 나누어 주기를 되풀이한다
  SIM_MAP[96] = function () {
    const N = 6, FIRST = '12 13 23 31 43 53 54 64 65'.split(' ');
    let L, r, d = 0.85, pick = null, n, geo, stop = null;
    const reset = () => { L = new Set(FIRST); start(); };
    const start = () => { r = Array(N).fill(1 / N); n = 0; };
    const outs = (i) => [...L].filter((e) => +e[0] === i + 1).map((e) => +e[1] - 1);
    // 점수를 한 번 나눈다. 나가는 링크가 없는 페이지는 모두에게 똑같이 나눈다.
    const pass = () => {
      const next = Array(N).fill((1 - d) / N);
      r.forEach((v, i) => { const o = outs(i); if (o.length) o.forEach((j) => { next[j] += d * v / o.length; }); else for (let j = 0; j < N; j++) next[j] += d * v / N; });
      const gap = Math.max(...next.map((v, i) => Math.abs(v - r[i])));
      r = next; n++;
      return gap;
    };
    reset();
    const pct = (v) => (v * 100).toFixed(1) + '%';
    const first = () => r.indexOf(Math.max(...r)) + 1;
    const flow = (then) => {
      if (stop) stop();
      let wait = 0;
      stop = k.frames((dt) => { wait += dt; if (wait < 0.12) return true; wait = 0; const g = pass(); k.redraw(); if (g > 5e-5) return true; stop = null; k.say(then()); return false; });
    };
    const k = lab({
      todo: '페이지를 누르고 다른 페이지를 이어서 누르면 링크가 생기거나 없어집니다.',
      ratio: (W) => (W < 480 ? 0.96 : 0.64),
      draw(k) {
        const { C, W, H } = k, R = Math.min(W * 0.36, H / 2 - (k.narrow ? 46 : 58)), cx = W / 2, cy = H / 2, sx = k.narrow ? 1 : 1.5;
        const at = (i) => { const a = -Math.PI / 2 + i * Math.PI * 2 / N; return [cx + Math.cos(a) * R * sx, cy + Math.sin(a) * R]; };
        const rad = (i) => 16 + Math.sqrt(r[i]) * (k.narrow ? 42 : 54);
        geo = { at, rad };
        [...L].forEach((e) => {
          const a = +e[0] - 1, b = +e[1] - 1, [x1, y1] = at(a), [x2, y2] = at(b), g = Math.atan2(y2 - y1, x2 - x1), o = L.has(e[1] + e[0]) ? 7 : 0;
          const ox = -Math.sin(g) * o, oy = Math.cos(g) * o;
          k.arrow(x1 + Math.cos(g) * rad(a) + ox, y1 + Math.sin(g) * rad(a) + oy, x2 - Math.cos(g) * (rad(b) + 3) + ox, y2 - Math.sin(g) * (rad(b) + 3) + oy, a === pick ? C.red : C.soft, 2 + r[a] * 10 / Math.max(1, outs(a).length), 13);
        });
        const top = first() - 1;
        for (let i = 0; i < N; i++) {
          const [x, y] = at(i), q = rad(i);
          k.dot(x, y, q, i === top ? C.red : C.light, { stroke: i === pick ? C.gold : C.ink, 'stroke-width': i === pick ? 6 : 2.5 });
          k.mark(x, y - 8, i + 1, { size: 18, bold: true, fill: i === top ? C.light : C.ink });
          k.mark(x, y + 10, pct(r[i]), { size: 13, fill: i === top ? C.light : C.soft });
        }
      },
      tap(x, y) {
        let b = null, m = 1e9;
        for (let i = 0; i < N; i++) { const [a, c] = geo.at(i), q = Math.hypot(a - x, c - y); if (q < m) { m = q; b = i; } }
        if (m > Math.max(34, geo.rad(b) + 6)) { pick = null; return k.redraw(); }
        if (pick == null) { pick = b; k.redraw(); return k.say(`${b + 1}번에서 나가는 링크를 정합니다. 링크를 걸 페이지를 누르세요.`); }
        if (pick === b) { pick = null; k.redraw(); return k.say('고르기를 취소했습니다.'); }
        const e = `${pick + 1}${b + 1}`, add = !L.has(e), from = pick + 1;
        if (add) L.add(e); else L.delete(e);
        pick = null; n = 0;
        flow(() => `${from}번에서 ${b + 1}번으로 가는 링크를 ${add ? '더했습니다' : '없앴습니다'}. 지금 점수가 가장 높은 페이지는 <b>${first()}번</b>, ${pct(r[first() - 1])}입니다.`);
      }
    });
    k.btn('똑같이 나누고 시작', () => { if (stop) stop(); stop = null; start(); k.redraw(); k.say('여섯 페이지가 모두 16.7%에서 시작합니다. 한 번 나누기를 눌러 보세요.'); });
    k.btn('한 번 나누기', () => { if (stop) stop(); stop = null; const g = pass(); k.redraw(); k.say(`링크를 따라 점수를 ${n}번 나누었습니다. ` + (g < 5e-4 ? '이제 거의 바뀌지 않습니다.' : `가장 많이 바뀐 점수는 ${pct(g)}만큼 바뀌었습니다.`) + ` 여섯 점수를 더하면 늘 ${Math.round(r.reduce((a, b) => a + b, 0) * 100)}%입니다.`); }, true);
    k.btn('처음 링크로', () => { reset(); pick = null; flow(() => `처음 링크로 돌아왔습니다. 점수가 가장 높은 페이지는 <b>${first()}번</b>입니다.`); });
    k.range('링크를 따라갈 확률', 0, 0.95, 0.05, d, (v) => { d = v; flow(() => (d ? `링크를 따라갈 확률이 ${Math.round(d * 100)}%일 때 점수가 가장 높은 페이지는 <b>${first()}번</b>, ${pct(r[first() - 1])}입니다.` : '링크를 따라가지 않으면 여섯 페이지의 점수가 모두 같습니다.')); }, (v) => Math.round(v * 100) + '%');
    for (let i = 0; i < 200; i++) pass();
    n = 0;
    k.say(`링크를 많이 받고, 점수가 높은 페이지에서 링크를 받을수록 점수가 높습니다. 지금은 <b>${first()}번</b>이 가장 높습니다.`);
    k.peek = () => ({ L: [...L], r: [...r], d, n, still: !stop });
    k.start();
  };

  // 97 추천: 나와 비슷하게 점수를 준 사람의 점수로 아직 안 본 것의 점수를 어림한다
  SIM_MAP[97] = function () {
    const ITEMS = ['우주 탐험', '로봇 친구', '바다 모험', '음악 여행', '숲속 축구', '요리 대회'];
    const WHO = ['가을', '보라', '단비', '새봄'];
    const R = [[5, 4, 4, 1, 2, 1], [1, 2, 1, 5, 2, 4], [4, 5, 5, 2, 1, 2], [2, 1, 2, 1, 5, 3]];
    let me = [5, 4, 0, 1, 0, 0], geo;
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    // 둘 다 점수를 준 것만 놓고, 저마다의 평균을 뺀 다음 방향이 얼마나 같은지 잰다.
    const alike = (u) => {
      const c = me.map((v, i) => i).filter((i) => me[i] && u[i]);
      if (c.length < 2) return 0;
      const a = mean(c.map((i) => me[i])), b = mean(c.map((i) => u[i]));
      let t = 0, p = 0, q = 0;
      c.forEach((i) => { t += (me[i] - a) * (u[i] - b); p += (me[i] - a) ** 2; q += (u[i] - b) ** 2; });
      return p && q ? t / Math.sqrt(p * q) : 0;
    };
    const guess = (i) => {
      const mine = me.filter(Boolean), s = R.map(alike);
      let t = 0, w = 0;
      R.forEach((u, j) => { if (s[j] > 0) { t += s[j] * (u[i] - mean(u)); w += s[j]; } });
      return mine.length && w ? clamp(mean(mine) + t / w, 1, 5) : null;
    };
    const tell = (t = '') => {
      const g = ITEMS.map((n, i) => [me[i] ? null : guess(i), i]).filter((x) => x[0] != null).sort((a, b) => b[0] - a[0]);
      const s = R.map(alike), b = s.indexOf(Math.max(...s));
      if (!g.length) return k.say(t + (me.every(Boolean) ? '모두 점수를 주어서 추천할 것이 없습니다. 칸을 눌러 비워 보세요.' : '나와 비슷한 사람을 찾을 수 없습니다. 점수를 두세 개 더 주어 보세요.'));
      k.say(`${t}나와 가장 비슷한 사람은 ${WHO[b]}입니다. 비슷한 사람들의 점수로 어림하면 안 본 것 가운데 <b>${ITEMS[g[0][1]]}</b>에 ${g[0][0].toFixed(1)}점을 줄 것 같습니다.`);
    };
    const k = lab({
      todo: '내 줄을 눌러 점수를 1에서 5까지 바꿉니다. 빈칸은 아직 안 본 것입니다.',
      ratio: (W) => (W < 480 ? 1 : 0.6),
      draw(k) {
        const { C, W, H } = k, x0 = k.narrow ? 42 : 66, cw = (W - x0 - (k.narrow ? 50 : 110)) / 6, top = 46, rh = (H - top) / 5.2;
        geo = { x0, cw, top, rh };
        const s = R.map(alike), g = ITEMS.map((_, i) => (me[i] ? null : guess(i))), best = Math.max(...g.map((v) => v || 0));
        ITEMS.forEach((n, i) => n.split(' ').forEach((w, j) => k.mark(x0 + (i + 0.5) * cw, 12 + j * 18, w, { size: 14, fill: C.soft })));
        k.mark(W - (k.narrow ? 24 : 54), 21, k.narrow ? '비슷' : '나와 비슷한 정도', { size: 13, fill: C.soft });
        // 내 줄
        const mh = rh * 1.2;
        k.text(0, top + mh / 2 + 6, '나', { size: 18, bold: true });
        ITEMS.forEach((_, i) => {
          const x = x0 + i * cw, win = g[i] != null && g[i] === best;
          k.rect(x + 2, top + 2, cw - 4, mh - 8, me[i] ? C.ink : win ? C.red : C.light, { stroke: C.ink, 'stroke-width': 1.5 });
          if (me[i]) k.mark(x + cw / 2, top + mh / 2 - 2, me[i], { size: 22, bold: true, fill: C.light });
          else if (g[i] != null) { k.mark(x + cw / 2, top + mh / 2 - 9, g[i].toFixed(1), { size: 17, bold: true, fill: win ? C.light : C.ink }); k.mark(x + cw / 2, top + mh / 2 + 10, '어림', { size: 13, fill: win ? C.light : C.soft }); }
          else k.mark(x + cw / 2, top + mh / 2 - 2, '?', { size: 18, fill: C.soft });
        });
        R.forEach((u, j) => {
          const y = top + mh + j * rh, a = s[j], bx = x0 + 6 * cw + 8, bw = W - bx;
          k.text(0, y + rh / 2 + 5, WHO[j], { size: k.narrow ? 14 : 16, bold: a > 0 });
          u.forEach((v, i) => {
            const x = x0 + i * cw;
            k.rect(x + 2, y + 2, cw - 4, rh - 5, C.ink, { 'fill-opacity': me[i] ? (v * 0.06).toFixed(2) : (v * 0.03).toFixed(2) });
            k.mark(x + cw / 2, y + rh / 2, v, { size: 17, bold: !me[i] && a > 0, fill: a > 0 ? C.ink : C.soft });
          });
          k.mark(bx + bw / 2, y + rh / 2 - 9, a.toFixed(2), { size: 15, bold: a > 0, fill: a > 0 ? C.ink : C.soft });
          k.rect(bx, y + rh / 2 + 4, bw, 8, 'none', { stroke: C.mid });
          if (a > 0) k.rect(bx, y + rh / 2 + 4, bw * a, 8, C.red);
        });
      },
      tap(x, y) {
        const i = Math.floor((x - geo.x0) / geo.cw);
        if (i < 0 || i > 5 || y < geo.top - 6 || y > geo.top + geo.rh * 1.2 + 4) return;
        me[i] = (me[i] + 1) % 6; k.redraw();
        tell(me[i] ? `${ITEMS[i]}에 ${me[i]}점을 주었습니다. ` : `${ITEMS[i]}의 점수를 비웠습니다. `);
      }
    });
    k.btn('점수 모두 비우기', () => { me = me.map(() => 0); k.redraw(); tell(); });
    k.btn('처음 점수로', () => { me = [5, 4, 0, 1, 0, 0]; k.redraw(); tell(); });
    tell();
    k.peek = () => ({ me: [...me], R, like: R.map(alike), guess: ITEMS.map((_, i) => guess(i)) });
    k.start();
  };
})();
