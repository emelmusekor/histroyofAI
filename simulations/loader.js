// Simulation loader + registry

window.SIM_MAP = {};
window.simLoaded = false;

// Nodes with genuine, tested, verified-working interactive simulations.
// Only these show the "체험" badge; other nodes show a concept flow.
// (목록에 없는 노드는 개념 흐름을 보여 준다.)
window.SIM_WHITELIST = new Set([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,        // A
  18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32        // B
]);

// Canvas cannot read CSS variables (var(--c)). Resolve the active
// category color at runtime so canvas drawings render correctly.
window.simColor = function () {
  return (getComputedStyle(document.documentElement).getPropertyValue('--c').trim() || '#6366f1');
};

async function loadSimulations() {
  const categories = ['a', 'b'];

  for (const cat of categories) {
    try {
      const url = `simulations/sims-${cat}.js?v=1226`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const code = await response.text();
      const script = document.createElement('script');
      script.textContent = code;
      document.head.appendChild(script);
    } catch (e) {
      console.error(`Failed to load sims-${cat}.js:`, e.message);
    }
  }

  window.simLoaded = true;
  console.log(`✓ Simulations loaded. SIM_MAP has ${Object.keys(window.SIM_MAP).length} functions`);
}

loadSimulations();

// 시뮬레이션 안의 on... 속성은 전역에서 실행되어 함수 안의 변수를 찾지 못하므로,
// 각 시뮬레이션 함수 안에서 다시 묶어 준다.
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
