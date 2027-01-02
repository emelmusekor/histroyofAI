// C 논리·디지털 하드웨어, D 운영체제·프로그래밍 언어
(function () {
  const { josa } = simTool;

  // 36 튜링 기계: 상태와 읽은 글자만 보고 규칙표대로 움직인다
  SIM_MAP[36] = function () {
    const M = {
      add: ['1 더하기', [['끝 찾기', '0', '0', 1, '끝 찾기'], ['끝 찾기', '1', '1', 1, '끝 찾기'], ['끝 찾기', ' ', ' ', -1, '더하기'],
        ['더하기', '1', '0', -1, '더하기'], ['더하기', '0', '1', 0, '멈춤'], ['더하기', ' ', '1', 0, '멈춤']]],
      flip: ['0과 1 바꾸기', [['바꾸기', '0', '1', 1, '바꾸기'], ['바꾸기', '1', '0', 1, '바꾸기'], ['바꾸기', ' ', ' ', 0, '멈춤']]],
      even: ['1이 홀수 개인지', [['짝수', '0', '0', 1, '짝수'], ['짝수', '1', '1', 1, '홀수'], ['짝수', ' ', '0', 0, '멈춤'],
        ['홀수', '0', '0', 1, '홀수'], ['홀수', '1', '1', 1, '짝수'], ['홀수', ' ', '1', 0, '멈춤']]]
    };
    let kind = 'add', input = [...' 1011   '], tape, head, state, steps;
    const rules = () => M[kind][1];
    const rule = () => rules().findIndex((r) => r[0] === state && r[1] === tape[head]);
    const bits = (t) => t.join('').trim();
    const reset = () => { tape = [...input]; head = Math.max(1, tape.findIndex((c) => c !== ' ')); state = rules()[0][0]; steps = 0; };
    reset();

    const sym = (c) => (c === ' ' ? '빈칸' : c);
    const way = (d) => (d > 0 ? '오른쪽' : d < 0 ? '왼쪽' : '그대로');
    const step = () => {
      if (state === '멈춤') { reset(); k.redraw(); k.say('처음으로 돌아왔습니다.'); return true; }
      const r = rules()[rule()];
      const was = `상태 <b>${state}</b>에서 ${r[1] === ' ' ? '빈칸을' : josa(r[1], '을/를')} 읽었습니다. `;
      tape[head] = r[2]; head += r[3]; state = r[4]; steps++;
      k.redraw();
      if (state !== '멈춤') {
        k.say(was + (r[2] === r[1] ? '글자는 그대로 두고 ' : `${josa(r[2], '을/를')} 쓰고 `) + `${way(r[3])}으로 한 칸 갑니다.`);
        return true;
      }
      const a = bits(input), b = bits(tape);
      if (/\s/.test(a)) k.say(`빈칸을 만나 ${steps}걸음 만에 멈췄습니다.`);
      else if (kind === 'add') k.say(`${steps}걸음 만에 멈췄습니다. ${a}에 1을 더해 <b>${b}</b>이 되었습니다. 십진수로는 ${a ? parseInt(a, 2) : 0} + 1 = ${parseInt(b, 2)}입니다.`);
      else if (kind === 'flip') k.say(`${steps}걸음 만에 멈췄습니다. ${a}의 0과 1이 서로 바뀌어 <b>${b}</b>이 되었습니다.`);
      else k.say(`${steps}걸음 만에 멈췄습니다. 1이 ${a.split('1').length - 1}개, ${b.slice(-1) === '1' ? '홀수라서 끝에 1' : '짝수라서 끝에 0'}을 적었습니다.`);
      return false;
    };

    let geo;
    const k = lab({
      todo: '칸을 눌러 0과 1을 적고, 규칙표대로 기계를 움직입니다.',
      ratio: (W) => (W < 480 ? 1 : 0.66),
      draw(k) {
        const { C } = k, n = 8, cw = Math.min(k.W / n, 76), x0 = (k.W - cw * n) / 2, ty = 52, ch = Math.min(cw, Math.max(50, k.H * 0.18));
        geo = { cw, x0, ty, ch };
        for (let i = 0; i < n; i++) {
          const edit = i > 0 && i < n - 1;
          k.rect(x0 + i * cw + 1, ty, cw - 2, ch, i === head ? C.light : 'none', { stroke: edit ? C.ink : C.mid, 'stroke-width': i === head ? 3 : 1.5, 'stroke-dasharray': edit ? null : '4 4' });
          k.mark(x0 + (i + 0.5) * cw, ty + ch / 2, tape[i], { size: 26, bold: true, mono: true });
        }
        // 읽는 자리와 지금 상태
        const hx = x0 + (head + 0.5) * cw, bw = state.length * 16 + 26, bx = simTool.clamp(hx - bw / 2, 0, k.W - bw);
        k.rect(bx, 4, bw, 30, C.red);
        k.mark(bx + bw / 2, 19, state, { size: 16, bold: true, fill: C.light });
        k.path(`M${hx - 9},33L${hx + 9},33L${hx},47Z`, null, 0, { fill: C.red });
        // 규칙표
        const rs = rules(), top = ty + ch + 18, rh = Math.min(50, (k.H - top) / (rs.length + 1)), col = [0.14, 0.36, 0.53, 0.7, 0.88].map((c) => c * k.W);
        ['지금 상태', '읽으면', '쓰고', '움직여', '다음 상태'].forEach((t, i) => k.mark(col[i], top + rh / 2, t, { size: 13, fill: C.soft }));
        const on = state === '멈춤' ? -1 : rule();
        rs.forEach((r, i) => {
          const y = top + rh * (i + 1);
          if (i === on) k.rect(0, y, k.W, rh, C.ink);
          else k.line(0, y, k.W, y, C.line, 1);
          [r[0], sym(r[1]), sym(r[2]), way(r[3]), r[4]].forEach((t, j) => k.mark(col[j], y + rh / 2, t, { size: 15, bold: i === on, fill: i === on ? C.light : C.ink }));
        });
      },
      tap(x, y) {
        const i = Math.floor((x - geo.x0) / geo.cw);
        if (y > geo.ty + geo.ch + 6 || i < 1 || i > 6) return;
        play.halt();
        input[i] = { 0: '1', 1: ' ', ' ': '0' }[input[i]];
        reset(); k.redraw(); k.say('적은 글자로 처음부터 시작합니다. 한 걸음을 눌러 보세요.');
      }
    });
    k.pick('기계 고르기', Object.keys(M).map((m) => [m, M[m][0]]), kind, (v) => { kind = v; play.halt(); reset(); k.redraw(); k.say('규칙표가 바뀌었습니다. 같은 테이프에서 다른 일을 합니다.'); });
    k.row();
    const play = k.play({ step, ms: 650 });
    k.btn('처음부터', () => { play.halt(); reset(); k.redraw(); k.say('처음으로 돌아왔습니다.'); });
    k.say('까맣게 칠한 줄이 지금 맞는 규칙입니다. 한 걸음을 누르면 그 줄대로 합니다.');
    k.peek = () => ({ kind, input: bits(input), tape: bits(tape), state, steps });
    k.start();
  };

  // 게이트 모양. (x, y)는 왼쪽 위, 너비 w 높이 h
  const gate = (k, type, x, y, w, h, on) => {
    const fill = on ? k.C.gold : k.C.light, a = { fill }, b = w * 0.14;
    if (type === 'AND' || type === 'NAND') k.path(`M${x},${y}H${x + w - h / 2}A${h / 2},${h / 2} 0 0 1 ${x + w - h / 2},${y + h}H${x}Z`, k.C.ink, 2.5, a);
    else {
      k.path(`M${x},${y}Q${x + w * 0.62},${y} ${x + w},${y + h / 2}Q${x + w * 0.62},${y + h} ${x},${y + h}Q${x + w * 0.24},${y + h / 2} ${x},${y}Z`, k.C.ink, 2.5, a);
      if (type === 'XOR') k.path(`M${x - b},${y}Q${x - b + w * 0.24},${y + h / 2} ${x - b},${y + h}`, k.C.ink, 2.5);
    }
    if (type === 'NAND' || type === 'NOR') k.dot(x + w + 6, y + h / 2, 6, k.C.light, { stroke: k.C.ink, 'stroke-width': 2.5 });
  };
  const wire = (k, pts, on) => k.path('M' + pts.map((p) => p.join(',')).join('L'), on ? k.C.red : k.C.mid, on ? 5 : 3);
  const lamp = (k, x, y, r, on, label) => {
    if (on) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; k.line(x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5), x + Math.cos(a) * (r + 13), y + Math.sin(a) * (r + 13), k.C.red, 2.5); }
    k.dot(x, y, r, on ? k.C.gold : k.C.paper, { stroke: k.C.ink, 'stroke-width': 2.5 });
    k.mark(x, y, on ? '1' : '0', { size: r, bold: true });
    if (label) k.mark(x, y + r + 24, label, { size: 15 });
  };

  // 39 논리 게이트
  SIM_MAP[39] = function () {
    const F = { AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b, NAND: (a, b) => 1 - (a & b) };
    const SAY = { AND: 'AND는 둘 다 1일 때만 1을 내보냅니다.', OR: 'OR는 하나라도 1이면 1을 내보냅니다.', XOR: 'XOR는 둘이 서로 다를 때만 1을 내보냅니다.', NAND: 'NAND는 둘 다 1일 때만 0을 내보냅니다.' };
    let type = 'AND', A = 1, B = 0, geo;
    const out = (a, b) => (type === 'ADD' ? `${a & b}${a ^ b}` : String(F[type](a, b)));
    const tell = () => k.say(type === 'ADD'
      ? `${A} + ${B} = <b>${out(A, B)}</b>입니다. 이진수 ${josa(out(A, B), '은/는')} 십진수 ${josa(A + B, '이고/고')}, XOR가 1의 자리를, AND가 올림을 만듭니다.`
      : `A는 ${A}, B는 ${B}입니다. ${SAY[type]} 그래서 <b>${out(A, B)}</b>입니다.`);
    const k = lab({
      todo: '왼쪽 A와 B를 눌러 켜고 끄면서 등이 언제 켜지는지 봅니다.',
      draw(k) {
        const { C, W, H } = k, th = 54, h = H - th - 14, s = k.narrow ? 54 : 64, sx = 6, ya = h * 0.27, yb = h * 0.73;
        geo = { s, sx, ya, yb, th, H };
        const lx = W - (k.narrow ? 46 : 80), gw = k.narrow ? 84 : 116, gh = type === 'ADD' ? h * 0.3 : Math.min(h * 0.46, 110), gx = (W - gw) / 2 - 6;
        const pin = sx + s;
        if (type === 'ADD') {
          const g1 = h * 0.06, g2 = h * 0.62, xa = pin + (gx - pin) * 0.35, xb = pin + (gx - pin) * 0.62;
          wire(k, [[pin, ya], [xa, ya], [xa, g1 + gh * 0.28], [gx + 4, g1 + gh * 0.28]], A);
          wire(k, [[xa, ya], [xa, g2 + gh * 0.28], [gx, g2 + gh * 0.28]], A);
          wire(k, [[pin, yb], [xb, yb], [xb, g1 + gh * 0.72], [gx + 4, g1 + gh * 0.72]], B);
          wire(k, [[xb, yb], [xb, g2 + gh * 0.72], [gx, g2 + gh * 0.72]], B);
          k.dot(xa, ya, 5, A ? C.red : C.mid); k.dot(xb, yb, 5, B ? C.red : C.mid);
          wire(k, [[gx + gw, g1 + gh / 2], [lx, g1 + gh / 2]], A ^ B); wire(k, [[gx + gw, g2 + gh / 2], [lx, g2 + gh / 2]], A & B);
          gate(k, 'XOR', gx, g1, gw, gh, A ^ B); gate(k, 'AND', gx, g2, gw, gh, A & B);
          k.mark(gx + gw * 0.46, g1 + gh / 2, 'XOR', { size: 15, bold: true }); k.mark(gx + gw * 0.42, g2 + gh / 2, 'AND', { size: 15, bold: true });
          lamp(k, lx, g1 + gh / 2, 20, A ^ B, '1의 자리'); lamp(k, lx, g2 + gh / 2, 20, A & B, '올림');
        } else {
          const y = h / 2, on = F[type](A, B), xm = pin + (gx - pin) * 0.5;
          wire(k, [[pin, ya], [xm, ya], [xm, y - gh * 0.24], [gx + 6, y - gh * 0.24]], A);
          wire(k, [[pin, yb], [xm, yb], [xm, y + gh * 0.24], [gx + 6, y + gh * 0.24]], B);
          wire(k, [[gx + gw, y], [lx, y]], on);
          gate(k, type, gx, y - gh / 2, gw, gh, on);
          k.mark(gx + gw * 0.46, y, type, { size: k.narrow ? 17 : 21, bold: true });
          lamp(k, lx, y, k.narrow ? 24 : 32, on);
        }
        [['A', A, ya], ['B', B, yb]].forEach(([n, v, y]) => {
          k.rect(sx, y - s / 2, s, s, v ? C.red : C.light, { stroke: C.ink, 'stroke-width': 2.5 });
          k.mark(sx + s / 2, y + 7, v, { size: 28, bold: true, fill: v ? C.light : C.ink });
          k.mark(sx + 11, y - s / 2 + 12, n, { size: 14, bold: true, fill: v ? C.light : C.ink });
        });
        // 네 가지 경우
        const cw = W / 4;
        [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([a, b], i) => {
          const on = a === A && b === B;
          k.rect(i * cw + 2, H - th, cw - 4, th - 2, on ? C.ink : 'none', { stroke: C.ink, 'stroke-width': 1.5 });
          k.mark((i + 0.5) * cw, H - th + 16, `A ${a} · B ${b}`, { size: 14, fill: on ? C.light : C.soft });
          k.mark((i + 0.5) * cw, H - th + 37, out(a, b), { size: 20, bold: true, fill: on ? C.light : C.ink });
        });
      },
      tap(x, y) {
        if (y > geo.H - geo.th) { const i = simTool.clamp(Math.floor(x / (k.W / 4)), 0, 3); A = i >> 1; B = i & 1; }
        else if (x < geo.sx + geo.s + 24) { if (y < (geo.ya + geo.yb) / 2) A ^= 1; else B ^= 1; }
        else return;
        k.redraw(); tell();
      }
    });
    k.pick('게이트 고르기', [['AND', 'AND'], ['OR', 'OR'], ['XOR', 'XOR'], ['NAND', 'NAND'], ['ADD', '덧셈기']], type, (v) => { type = v; k.redraw(); tell(); });
    tell();
    k.peek = () => ({ type, A, B, out: out(A, B) });
    k.start();
  };

  // 40 플립플롭: NOR 게이트 둘의 출력을 서로의 입력에 되돌려 1비트를 기억한다
  SIM_MAP[40] = function () {
    let S = 0, R = 0, Q = 0, N = 1;
    // 더 바뀌지 않을 때까지 두 게이트를 번갈아 계산한다.
    const settle = () => { for (let i = 0; i < 8; i++) { const q = +!(R | N), n = +!(S | q); if (q === Q && n === N) break; Q = q; N = n; } };
    const k = lab({
      todo: '켜기와 끄기를 눌렀다 떼면서, 손을 뗀 뒤에도 등이 그대로인지 봅니다.',
      draw(k) {
        const { C, W, H } = k, gw = k.narrow ? 76 : 112, gh = Math.min(H * 0.27, 84), gx = W * 0.46 - gw / 2, y1 = H * 0.24, y2 = H * 0.76;
        const ox = gx + gw + 14, fx = ox + (k.narrow ? 16 : 34), bx = gx - (k.narrow ? 20 : 40), lx = W - (k.narrow ? 38 : 70), d = gh * 0.24;
        wire(k, [[36, y1 - d], [gx + 6, y1 - d]], R);
        wire(k, [[36, y2 + d], [gx + 6, y2 + d]], S);
        // 되돌아가는 두 전선
        const m1 = H / 2 - 16, m2 = H / 2 + 16;
        wire(k, [[fx, y1], [fx, m1], [bx, m2], [bx, y2 - d], [gx + 6, y2 - d]], Q);
        wire(k, [[fx, y2], [fx, m2], [bx, m1], [bx, y1 + d], [gx + 6, y1 + d]], N);
        wire(k, [[ox, y1], [lx, y1]], Q); wire(k, [[ox, y2], [lx - 16, y2]], N);
        k.dot(fx, y1, 5, Q ? C.red : C.mid); k.dot(fx, y2, 5, N ? C.red : C.mid);
        gate(k, 'NOR', gx, y1 - gh / 2, gw, gh, Q); gate(k, 'NOR', gx, y2 - gh / 2, gw, gh, N);
        k.mark(gx + gw * 0.46, y1, 'NOR', { size: 15, bold: true }); k.mark(gx + gw * 0.46, y2, 'NOR', { size: 15, bold: true });
        [['끄기', R, y1 - d], ['켜기', S, y2 + d]].forEach(([t, v, y]) => {
          k.rect(0, y - 20, 62, 40, v ? C.red : C.light, { stroke: C.ink, 'stroke-width': 2 });
          k.mark(31, y, `${t} ${v}`, { size: 15, bold: true, fill: v ? C.light : C.ink });
        });
        lamp(k, lx, y1, k.narrow ? 23 : 30, Q, '기억한 값');
        k.mark(lx, y2, N, { size: 20, bold: true, fill: C.soft });
      }
    });
    const tell = (t) => { settle(); k.redraw(); k.say(t); };
    // 누르고 있는 동안만 1이 되는 단추
    const hold = (label, set, down, up) => {
      const b = k.btn(label, () => {}, true);
      let on = false;
      const press = (e) => { if (e.type === 'keydown' && (e.repeat || !/^( |Enter)$/.test(e.key))) return; on = true; b.classList.add('down'); set(1); tell(down()); };
      const free = (e) => { if (!on || (e.type === 'keyup' && !/^( |Enter)$/.test(e.key))) return; on = false; b.classList.remove('down'); set(0); tell(up()); };
      b.addEventListener('pointerdown', press); b.addEventListener('keydown', press);
      ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur'].forEach((n) => b.addEventListener(n, free));
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      b.style.cssText = 'touch-action:none;flex:1;min-height:52px';
    };
    hold('켜기', (v) => { S = v; }, () => (R ? '켜기와 끄기를 함께 누르면 두 게이트가 모두 0이 됩니다. 쓰지 않는 입력입니다.' : '켜기가 1인 동안 아래 게이트가 0이 되고, 그 0을 받은 위 게이트가 1이 됩니다.'), () => `손을 떼어 켜기는 0이 되었지만 기억한 값은 <b>${Q}</b>입니다. 두 게이트가 서로의 출력을 받아 값을 지킵니다.`);
    hold('끄기', (v) => { R = v; }, () => (S ? '켜기와 끄기를 함께 누르면 두 게이트가 모두 0이 됩니다. 쓰지 않는 입력입니다.' : '끄기가 1이 되면 위 게이트가 곧바로 0을 내보냅니다.'), () => `손을 떼어도 기억한 값은 <b>${Q}</b>입니다. 다시 켤 때까지 바뀌지 않습니다.`);
    k.say('지금 기억한 값은 0입니다. 켜기를 눌렀다 떼어 보세요.');
    k.peek = () => ({ S, R, Q, N });
    k.start();
  };

  // 51 어셈블리어: 낱말로 적은 명령 한 줄이 기계어 한 줄로 바뀌는 작은 컴퓨터
  SIM_MAP[51] = function () {
    const OP = { LOAD: '0001', SUB: '0010', ADD: '0011', JNEG: '0100', JPOS: '0101', OUT: '0110', HALT: '1111' };
    const ARG = { 거리: '1110', 기준: '1111', 전진: '0001', 정지: '0000' };
    const P = [['LOAD', '거리'], ['SUB', '기준'], ['JNEG', 5], ['OUT', '전진'], ['HALT'], ['OUT', '정지'], ['HALT']];
    const FLIP = { SUB: 'ADD', ADD: 'SUB', JNEG: 'JPOS', JPOS: 'JNEG', 전진: '정지', 정지: '전진' };
    const code = ([o, a]) => OP[o] + ' ' + (a == null ? '0000' : ARG[a] || a.toString(2).padStart(4, '0'));
    let D = 70, L = 50, pc, A, motor, over, geo;
    const reset = () => { pc = 0; A = null; motor = null; over = false; };
    reset();
    const step = () => {
      if (over) { reset(); k.redraw(); k.say('0번 줄부터 다시 시작합니다.'); return true; }
      const [o, a] = P[pc], v = { 거리: D, 기준: L }[a], was = A;
      let t;
      if (o === 'LOAD') { A = v; pc++; t = `${a} ${josa(v, '을/를')} 계산 칸 A로 가져왔습니다.`; }
      if (o === 'SUB') { A -= v; pc++; t = `A에서 ${a} ${josa(v, '을/를')} 뺐습니다. ${was} − ${v} = <b>${A}</b>입니다.`; }
      if (o === 'ADD') { A += v; pc++; t = `A에 ${a} ${josa(v, '을/를')} 더했습니다. ${was} + ${v} = <b>${A}</b>입니다.`; }
      if (o === 'JNEG' || o === 'JPOS') {
        const go = o === 'JNEG' ? A < 0 : A > 0, c = o === 'JNEG' ? '0보다 작' : '0보다 크';
        pc = go ? a : pc + 1;
        t = go ? `A가 ${c}${o === 'JNEG' ? '아서' : '므로'} ${a}번 줄로 건너뜁니다.` : `A가 ${c}지 않아서 다음 줄로 갑니다.`;
      }
      if (o === 'OUT') { motor = a; pc++; t = `모터에 <b>${a}</b> 신호를 보냈습니다.`; }
      if (o === 'HALT') { over = true; t = `프로그램이 끝났습니다. 거리 ${D}, 기준 ${L}일 때 로봇은 <b>${motor}</b>입니다.` + (motor === '전진' && D < L ? ' 기준보다 가까운데도 앞으로 갑니다. 바꾼 명령을 다시 보세요.' : ''); }
      k.redraw(); k.say(t);
      return !over;
    };
    const k = lab({
      todo: '장애물을 끌어 거리를 정하고, 명령을 한 줄씩 실행합니다.',
      ratio: (W) => (W < 480 ? 1 : 0.66),
      draw(k) {
        const { C, W, H } = k, road = 74, x0 = 60, px = (v) => x0 + v / 100 * (W - x0 - 24);
        // 길: 로봇, 기준 거리, 장애물
        k.line(0, 58, W, 58, C.ink, 2);
        k.rect(10, 26, 44, 24, motor === '정지' ? C.red : C.ink); k.dot(20, 52, 7, C.ink, { stroke: C.paper, 'stroke-width': 2 }); k.dot(44, 52, 7, C.ink, { stroke: C.paper, 'stroke-width': 2 });
        if (motor) k.text(8, 18, motor, { size: 15, bold: true, fill: motor === '정지' ? C.red : C.ink });
        k.line(px(L), 22, px(L), 58, C.soft, 2, { 'stroke-dasharray': '4 5' }); k.mark(px(L), 12, '기준 ' + L, { size: 14, fill: C.soft });
        k.tri(px(D), 42, 20, C.red); if (Math.abs(px(D) - px(L)) > 62) k.mark(px(D), 12, '거리 ' + D, { size: 14, bold: true });
        // 프로그램
        const side = k.narrow ? 92 : 170, tw = W - side - (k.narrow ? 10 : 22), rh = Math.min(50, (H - road) / 8), cx = [14, k.narrow ? 36 : 56, tw - (k.narrow ? 84 : 110)];
        geo = { top: road + rh, rh, tw, px0: x0, pw: W - x0 - 24, road };
        ['', '명령', '기계어'].forEach((t, i) => k.text(cx[i], road + rh * 0.62, t, { size: 14, fill: C.soft }));
        P.forEach((l, i) => {
          const y = road + rh * (i + 1), on = i === pc, f = on ? C.light : C.ink, yy = y + rh / 2 + 5;
          if (on) k.rect(0, y, tw, rh, C.ink); else k.line(0, y, tw, y, C.line, 1);
          k.mark(cx[0], y + rh / 2, i, { size: 14, fill: on ? C.light : C.soft, mono: true });
          k.text(cx[1], yy, l[0], { size: 16, bold: true, fill: f, mono: true });
          if (l[1] != null) k.text(cx[1] + 50, yy, l[1], { size: 15, fill: f });
          const fl = FLIP[l[0]] ? [cx[1], l[0].length * 9] : FLIP[l[1]] ? [cx[1] + 50, 30] : null;
          if (fl) k.line(fl[0], yy + 5, fl[0] + fl[1], yy + 5, f, 1.5, { 'stroke-dasharray': '2 3' });
          k.text(cx[2], yy, code(l), { size: 15, fill: f, mono: true });
        });
        // 계산 칸과 모터
        const bx = W - side, bh = (H - road - 16) / 2 - 22;
        [['계산 칸 A', A == null ? '빈칸' : A, 0], ['모터', motor || '빈칸', 1]].forEach(([t, v, i]) => {
          const y = road + i * (bh + 30);
          k.text(bx, y + 16, t, { size: 14, fill: C.soft });
          k.rect(bx, y + 24, side, bh - 4, C.light, { stroke: C.ink, 'stroke-width': 2 });
          k.mark(bx + side / 2, y + 22 + bh / 2, v, { size: v === '빈칸' ? 15 : k.narrow ? 24 : 32, bold: v !== '빈칸', fill: v === '빈칸' ? C.dim : C.ink });
        });
      },
      down(x, y) { if (y > geo.road) return false; this.move(x); },
      move(x) { const v = simTool.clamp(Math.round((x - geo.px0) / geo.pw * 20) * 5, 0, 100); if (v === D && over === false && pc === 0) return; D = v; play.halt(); reset(); k.redraw(); k.say(`장애물까지 거리는 ${D}입니다. 한 줄 실행을 눌러 보세요.`); },
      tap(x, y) {
        const i = Math.floor((y - geo.top) / geo.rh);
        if (x > geo.tw || !P[i]) return;
        const j = FLIP[P[i][0]] ? 0 : FLIP[P[i][1]] ? 1 : -1;
        if (j < 0) return k.say('이 줄은 바꿀 수 없습니다. 점선을 그은 낱말만 바뀝니다.');
        const old = code(P[i]);
        P[i][j] = FLIP[P[i][j]]; play.halt(); reset(); k.redraw();
        k.say(`${i}번 줄을 <b>${P[i].join(' ')}</b>로 바꾸었습니다. 기계어도 ${old}에서 ${josa(code(P[i]), '으로/로')} 바뀌었습니다.`);
      }
    });
    const play = k.play({ step, ms: 1100, one: '한 줄 실행', auto: '끝까지 실행' });
    k.btn('처음부터', () => { play.halt(); reset(); k.redraw(); k.say('0번 줄부터 다시 시작합니다.'); });
    k.range('기준', 0, 100, 5, L, (v) => { L = v; play.halt(); reset(); k.redraw(); k.say(`기준 거리를 ${josa(L, '으로/로')} 정했습니다.`); });
    k.say('점선을 그은 낱말을 누르면 명령이 바뀌고, 오른쪽 기계어도 함께 바뀝니다.');
    k.peek = () => ({ D, L, pc, A, motor, over, P: P.map((l) => [...l]), code: P.map(code) });
    k.start();
  };

  // 55 시분할: 컴퓨터 한 대를 네 사람이 짧게 돌아가며 쓴다
  SIM_MAP[55] = function () {
    const WHO = ['첫째', '둘째', '셋째', '넷째'], MAX = 8;
    const job = [6, 2, 4, 1];
    let q = 1, cost = 0.1, res, seq, t, stop = null, geo;
    const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length, sec = (v) => (Math.round(v * 10) / 10) + '초';
    const run = (q) => {
      const left = [...job], bars = [], first = [], end = [], line = [0, 1, 2, 3];
      let now = 0, turns = 0;
      while (line.length) {
        const u = line.shift(), d = Math.min(q, left[u]);
        if (first[u] == null) first[u] = now;
        bars.push([u, now, now + d]); now += d; left[u] -= d;
        if (left[u] > 1e-9) line.push(u); else end[u] = now;
        if (line.length && line[0] !== u) { now += cost; turns++; }
      }
      return { bars, first, end, total: now, turns };
    };
    const calc = () => { res = run(q); seq = run(Infinity); t = res.total; };
    calc();
    const tell = () => k.say(q === Infinity
      ? `한 사람씩 끝까지 하면 첫 차례가 오기까지 평균 <b>${sec(avg(res.first))}</b> 기다립니다. 넷째는 ${sec(res.first[3])}를 기다려 ${sec(job[3])}를 씁니다.`
      : `${sec(q)}씩 돌아가며 쓰면 첫 차례가 평균 <b>${sec(avg(res.first))}</b> 만에 옵니다. 한 사람씩 끝까지 하면 ${sec(avg(seq.first))}입니다. 사람을 바꾸는 데 모두 ${sec(res.turns * cost)} 들었습니다.`);
    const halt = () => { if (stop) { stop(); stop = null; } go.textContent = '돌려 보기'; };
    const fresh = () => { halt(); calc(); k.redraw(); tell(); };
    const k = lab({
      todo: '컴퓨터 한 대를 몇 초씩 나눠 쓸지 고릅니다. 줄을 누르면 그 사람의 일이 1초 늘어납니다.',
      ratio: (W) => (W < 480 ? 0.86 : 0.56),
      draw(k) {
        const { C, W, H } = k, x0 = k.narrow ? 62 : 96, pw = W - x0 - 54, rh = (H - 30) / 4, T = Math.max(res.total, seq.total), px = (v) => x0 + v / T * pw;
        geo = { rh };
        for (let s = 0; s <= T; s += T > 16 ? 4 : 2) { k.line(px(s), 0, px(s), H - 26, C.line, 1); k.mark(px(s), H - 12, s + '초', { size: 13, fill: C.soft }); }
        WHO.forEach((w, u) => {
          const y = u * rh, h = Math.min(rh - 14, 62), by = y + (rh - h) / 2, done = res.end[u] <= t + 1e-9;
          k.text(0, y + rh / 2 - 4, w, { size: 18, bold: true });
          k.text(0, y + rh / 2 + 16, `일 ${job[u]}초`, { size: 14, fill: C.soft });
          k.line(px(0), y + rh / 2, px(Math.min(t, res.end[u])), y + rh / 2, C.mid, 2, { 'stroke-dasharray': '2 5' });
          let n = 0;
          res.bars.forEach(([v, a, b]) => {
            if (v !== u || a >= t) return;
            k.rect(px(a), by, Math.max(1.5, px(Math.min(b, t)) - px(a) - 1), h, n++ ? C.ink : C.red);
          });
          if (done) k.text(px(res.end[u]) + 6, y + rh / 2 + 5, sec(res.end[u]), { size: 14, bold: true });
        });
        if (t < res.total) k.line(px(t), 0, px(t), H - 26, C.red, 3);
      },
      tap(x, y) { const u = Math.floor(y / geo.rh); if (u > 3) return; job[u] = job[u] % MAX + 1; fresh(); }
    });
    k.pick('한 번에 쓰는 시간', [[Infinity, '끝까지'], [2, '2초씩'], [1, '1초씩'], [0.5, '0.5초씩']], q, (v) => { q = v; fresh(); });
    k.row();
    const go = k.btn('돌려 보기', () => {
      if (stop) { halt(); t = res.total; k.redraw(); return; }
      t = 0; go.textContent = '멈추기';
      stop = k.frames((dt) => { t += dt * res.total / 5; if (t >= res.total) { t = res.total; halt(); tell(); } k.redraw(); return !!stop; });
    }, true);
    k.range('사람을 바꾸는 시간', 0, 0.5, 0.1, cost, (v) => { cost = v; fresh(); }, sec);
    tell();
    k.peek = () => ({ job: [...job], q, cost, first: res.first, end: res.end, total: res.total, turns: res.turns, seq: seq.first });
    k.start();
  };

  // 63 SQL: 고른 조건이 SQL 문장이 되고, 표에서 그대로 걸러진다
  SIM_MAP[63] = function () {
    const ROWS = [[1, '사람', 35], [2, '상자', 80], [3, '자전거', 55], [4, '사람', 20], [5, '상자', 45], [6, '자전거', 90], [7, '사람', 70], [8, '상자', 15]];
    let kind = '', far = 60, sort = '';
    const pass = (r) => r[2] < far && (!kind || r[1] === kind);
    const query = () => {
      const hit = ROWS.filter(pass);
      if (sort === 'group') {
        const g = new Map();
        hit.forEach((r) => g.set(r[1], [...(g.get(r[1]) || []), r[2]]));
        return { head: ['종류', '개수', '평균'], rows: [...g].map(([t, a]) => [t, a.length, Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10]) };
      }
      return { head: ['번호', '종류', '거리'], rows: sort ? [...hit].sort((a, b) => a[2] - b[2]) : hit };
    };
    const table = (title, head, rows, cls) => `<table><caption>${title}</caption><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr${cls ? cls(r) : ''}>${r.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</table>`;
    const k = lab({
      html: true,
      todo: '아래에서 조건을 고르면 SQL 문장이 바뀌고, 표에서 그 줄만 나옵니다.',
      draw(k) {
        const r = query(), w = (s) => `<b>${s}</b>`;
        const sql = [
          `${w('SELECT')} ${sort === 'group' ? '종류, COUNT(*), AVG(거리)' : '번호, 종류, 거리'}`, `${w('FROM')} 장애물`,
          `${w('WHERE')} 거리 &lt; ${far}${kind ? ` ${w('AND')} 종류 = '${kind}'` : ''}`,
          sort === 'group' ? `${w('GROUP BY')} 종류;` : sort ? `${w('ORDER BY')} 거리;` : ''
        ].filter(Boolean);
        if (!sort) sql[sql.length - 1] += ';';
        k.board.innerHTML = `<pre class="sql">${sql.join('\n')}</pre><div class="two">${table('장애물 표', ['번호', '종류', '거리'], ROWS, (x) => (pass(x) ? ' class="hit"' : ' class="off"'))}${table(`결과 ${r.rows.length}줄`, r.head, r.rows)}</div>`;
      }
    });
    const tell = () => {
      const n = ROWS.filter(pass).length, t = `거리가 ${far}보다 짧은 ${kind || '장애물'}`;
      k.redraw();
      if (!n) return k.say(`${josa(t, '은/는')} 없습니다. 거리 조건을 늘려 보세요.`);
      k.say(sort === 'group' ? `${t} ${n}줄을 종류별로 묶어 개수와 평균 거리를 구했습니다.` : `여덟 줄 가운데 ${josa(t, '은/는')} <b>${n}줄</b>입니다.` + (sort ? ' 가까운 것부터 늘어놓았습니다.' : ''));
    };
    k.pick('종류', [['', '모두'], ['사람', '사람'], ['상자', '상자'], ['자전거', '자전거']], kind, (v) => { kind = v; tell(); });
    k.range('거리', 10, 100, 5, far, (v) => { far = v; tell(); }, (v) => v + ' 미만');
    k.row();
    k.pick('결과 모양', [['', '찾은 차례'], ['near', '가까운 차례'], ['group', '종류별로 세기']], sort, (v) => { sort = v; tell(); });
    tell();
    k.peek = () => ({ kind, far, sort, ...query(), all: ROWS });
    k.start();
  };
})();
