// 派手な演出の部品：光の粒、画面の揺れ、数字の増えるアニメーション
window.DENTOME = window.DENTOME || {};
DENTOME.effects = (function () {
  const canvas = document.getElementById("fx");
  const g = canvas.getContext("2d");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)"); // 端末で「動きを減らす」にしている人向け
  const COLORS = ["#ffd97a", "#e0b354", "#fff4d0", "#ff8f5a"];
  let parts = [], running = false;

  // el のまわりから光の粒をはじけさせる
  function burst(el, count, power) {
    if (calm.matches || !el) return;
    const box = canvas.getBoundingClientRect(), r = el.getBoundingClientRect();
    canvas.width = box.width; canvas.height = box.height;
    const x = r.left - box.left + r.width / 2, y = r.top - box.top + r.height / 2;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, v = power * (0.3 + Math.random() * 0.7);
      parts.push({
        x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.3,
        life: 1, size: 3 + Math.random() * 5, color: COLORS[i % COLORS.length], spin: Math.random() * 6
      });
    }
    if (!running) { running = true; requestAnimationFrame(draw); }
  }

  function draw() {
    g.clearRect(0, 0, canvas.width, canvas.height);
    parts = parts.filter(function (p) { return p.life > 0; });
    parts.forEach(function (p) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.vx *= 0.98; p.life -= 0.025; p.spin += 0.2;
      g.save();
      g.globalAlpha = Math.max(0, p.life);
      g.translate(p.x, p.y); g.rotate(p.spin);
      g.fillStyle = p.color;
      g.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      g.restore();
    });
    if (parts.length) requestAnimationFrame(draw); else running = false;
  }

  function shake(el, strength) {
    if (calm.matches || !el.animate) return;
    const s = strength;
    el.animate([
      { transform: "translate(0,0)" }, { transform: "translate(" + -s + "px," + s / 2 + "px)" },
      { transform: "translate(" + s + "px," + -s / 2 + "px)" }, { transform: "translate(" + -s / 2 + "px," + s / 3 + "px)" },
      { transform: "translate(0,0)" }
    ], { duration: 260 });
  }

  // ぽんっと大きくなって戻る
  function pop(el, scale) {
    if (calm.matches || !el || !el.animate) return;
    el.animate([{ transform: "scale(1)" }, { transform: "scale(" + (scale || 1.3) + ")" }, { transform: "scale(1)" }],
      { duration: 220, easing: "ease-out" });
  }

  // 数字が from から to まで増えていく
  function countUp(el, from, to, ms) {
    const start = performance.now();
    (function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      el.textContent = DENTOME.text.num(from + (to - from) * (1 - Math.pow(1 - t, 3)));
      if (t < 1 && el.isConnected) requestAnimationFrame(step);
    })(start);
  }

  return { burst: burst, shake: shake, pop: pop, countUp: countUp };
})();
