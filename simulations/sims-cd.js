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
        const { C } = k, n = 8, cw = Math.min(k.W / n, 66), x0 = (k.W - cw * n) / 2, ty = 52, ch = Math.min(cw, 54);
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
        const rs = rules(), top = ty + ch + 18, rh = Math.min(36, (k.H - top) / (rs.length + 1)), col = [0.14, 0.36, 0.53, 0.7, 0.88].map((c) => c * k.W);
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
})();
