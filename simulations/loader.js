// 만져 볼 수 있는 기술의 목록. 첫 화면, 갈래 화면, 기술 화면이 모두 이 표 하나만 본다.
// 새 실험을 더할 때는 파일에 SIM_MAP[번호]를 만들고 여기에 번호를 적는다.
window.SIM_FILES = {
  'sims-a': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
  'sims-b': [18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32],
  'sims-cd': [36, 39, 40, 51, 55, 63],
  'sims-ef': [73, 74, 75, 76, 77, 78, 84, 95, 96, 97],
  'sims-gh': [103, 105, 108, 125, 131],
  'sims-ij': [139, 140, 146, 150, 155, 156, 157, 161, 166],
  'sims-klm': [175, 179, 183, 194, 196, 210, 219]
};
window.SIM_MAP = {};
window.SIM_WHITELIST = new Set(Object.values(window.SIM_FILES).flat());

// 같은 주제를 더 크게 다루는 AI 학습 실험실의 실험
window.SIM_MORE_URL = 'https://emelmusekor.github.io/AIwebapp_260618/module/';
window.SIM_MORE = {
  75: [['pathfinding', '미로 탐색']], 76: [['pathfinding', '미로 탐색']], 77: [['pathfinding', '미로 탐색']],
  78: [['pathfinding', '미로 탐색']], 84: [['tic-tac-toe', '틱택토']], 85: [['tic-tac-toe', '틱택토']],
  139: [['supervised-boundary', '결정경계']], 140: [['linear-regression', '선형 회귀']],
  143: [['supervised-boundary', '결정경계']], 144: [['supervised-boundary', '결정경계']],
  146: [['supervised-boundary', '결정경계']], 150: [['kmeans', 'k-평균']],
  142: [['perceptron', '퍼셉트론']], 155: [['perceptron', '퍼셉트론']], 156: [['perceptron', '퍼셉트론']],
  157: [['small-network', '작은 신경망']], 158: [['small-network', '작은 신경망']], 159: [['small-network', '작은 신경망']],
  166: [['image-filter', '사진 필터'], ['digit-recognition', '숫자 인식']], 168: [['digit-recognition', '숫자 인식']],
  183: [['token-attention', '토큰과 주의집중']], 184: [['token-attention', '토큰과 주의집중']],
  207: [['gridworld', '강화학습']], 210: [['gridworld', '강화학습']]
};

// 캔버스는 CSS 변수를 못 읽으므로 실험 칸에 정해진 색을 값으로 꺼내 준다.
window.simColor = function (name) {
  const box = document.getElementById('simContainer') || document.documentElement;
  return getComputedStyle(box).getPropertyValue(name || '--c').trim() || '#a8341a';
};

// 기술 하나를 열 때 공통 도구와 그 번호가 든 파일만 부른다.
(function () {
  const V = '0102e', got = {};
  const load = (name) => got[name] || (got[name] = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = `simulations/${name}.js?v=${V}`;
    s.onload = ok;
    s.onerror = () => { delete got[name]; no(new Error(name)); };
    document.head.appendChild(s);
  }));
  window.loadSim = function (id) {
    const file = Object.keys(window.SIM_FILES).find((f) => window.SIM_FILES[f].includes(id));
    return file ? load('kit').then(() => load(file)).then(() => window.SIM_MAP[id]) : Promise.resolve(null);
  };
})();

// 옛 실험(sims-a, sims-b)의 글 안에 적힌 onclick 따위를 함수 안 변수에 묶어 준다.
window.bindSim = function (evaluate) {
  const box = document.getElementById('simContainer');
  const bind = () => box.querySelectorAll('[onclick],[oninput],[onchange]').forEach((el) => {
    ['onclick', 'oninput', 'onchange'].forEach((name) => {
      const code = el.getAttribute(name);
      if (code === null) return;
      el.removeAttribute(name);
      el[name] = evaluate('(function () {' + code + '})');
    });
  });
  if (window.simObserver) window.simObserver.disconnect();
  window.simObserver = new MutationObserver(bind);
  window.simObserver.observe(box, { childList: true, subtree: true });
  bind();
};
