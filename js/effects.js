// 派手な演出の部品：金箔・光の粒・輪・玉・コイン、画面の揺れ、数字の増えるアニメーション
window.DENTOME = window.DENTOME || {};
DENTOME.effects = (function () {
  const app = document.getElementById("app");
  const canvas = document.getElementById("fx");
  const g = canvas.getContext("2d");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)"); // 端末で「動きを減らす」にしている人向け
  const GOLD = ["#fff2c0", "#ffd97a", "#e8b84c", "#c9922e"];          // 金箔の、光の当たり方による色
  const FIRE = ["#ffd97a", "#fff4d0", "#ff8f5a", "#e8b84c"];
  const MAX = 260;                                                    // 粒の数の上限（重くならないように）
  const coinPic = new Image();
  coinPic.src = "assets/coin.png";

  let parts = [], running = false, last = 0, wide = 0, high = 0;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function center(el) {
    const b = canvas.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2 };
  }
  function add(p) {
    if (parts.length < MAX) parts.push(p);
    if (running) return;
    // 画面の細かさに合わせて、にじまないように描く
    const b = canvas.getBoundingClientRect(), fine = Math.min(2, window.devicePixelRatio || 1);
    wide = b.width; high = b.height;
    canvas.width = wide * fine; canvas.height = high * fine;
    g.setTransform(fine, 0, 0, fine, 0, 0);
    running = true; last = performance.now();
    requestAnimationFrame(draw);
  }

  // 金箔1枚。ふちがぎざぎざの形で、ひらひら裏返りながら光る
  function flake(x, y, vx, vy, size, life) {
    const shape = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * 2 * i / 6 + rnd(-0.3, 0.3), d = rnd(0.55, 1);
      shape.push([Math.cos(a) * d, Math.sin(a) * d]);
    }
    add({ type: "flake", x: x, y: y, vx: vx, vy: vy, size: size, shape: shape, age: 0, life: life,
      turn: rnd(0, 6), turnV: rnd(-0.07, 0.07), flip: rnd(0, 6), flipV: rnd(0.1, 0.22), sway: rnd(0, 6) });
  }

  // ---------- 外から使う演出 ----------
  // el のまわりから、金箔と光の筋をはじけさせる
  function burst(el, count, power) {
    if (calm.matches || !el) return;
    const c = center(el);
    for (let i = 0; i < count; i++) {
      const a = rnd(0, Math.PI * 2), v = power * rnd(0.35, 1.1);
      if (i % 3 === 0) {
        add({ type: "spark", x: c.x, y: c.y, vx: Math.cos(a) * v * 1.5, vy: Math.sin(a) * v * 1.5, size: rnd(2, 3.5), color: FIRE[i % 4], age: 0, life: rnd(0.25, 0.5) });
      } else {
        flake(c.x, c.y, Math.cos(a) * v, Math.sin(a) * v - power * 0.35, rnd(5, 10), rnd(0.6, 1.1));
      }
    }
  }

  // 広がる輪
  function ring(el, size, color) {
    if (calm.matches || !el) return;
    const c = center(el);
    add({ type: "ring", x: c.x, y: c.y, size: size, color: color || "#ffd97a", age: 0, life: 0.45 });
  }

  // 金粉：画面の上から、大きな金箔がひらひら降る
  function goldRain(count, biggest) {
    if (calm.matches) return;
    const w = app.clientWidth;
    for (let i = 0; i < count; i++) {
      const size = rnd(0.45, 1) * biggest;
      flake(rnd(-10, w + 10), rnd(-app.clientHeight * 0.55, -20), rnd(-0.8, 0.8), rnd(6.5, 10), size, 2.2);
    }
  }

  // from から to へ、光の玉を飛ばす（お宝の力が倍率に入る）
  function fly(from, to) {
    if (calm.matches || !from || !to) return;
    const a = center(from), b = center(to);
    add({ type: "orb", ax: a.x, ay: a.y, bx: b.x, by: b.y, x: a.x, y: a.y, size: 7, age: 0, life: 0.17 });
  }

  // コインが飛び出す
  function coins(el, count) {
    if (calm.matches || !el) return;
    const c = center(el);
    for (let i = 0; i < count; i++) {
      add({ type: "coin", x: c.x, y: c.y, vx: rnd(-5, 5), vy: rnd(-13, -7), size: rnd(11, 16), flip: rnd(0, 6), flipV: rnd(0.2, 0.35), age: 0, life: 1.3 });
    }
  }

  // 画面全体が一瞬光る
  function flash(color) {
    if (calm.matches || !app.animate) return;
    const d = document.createElement("div");
    d.className = "flash";
    d.style.background = color || "radial-gradient(circle, rgba(255,236,170,.85), rgba(224,179,84,.35))";
    app.appendChild(d);
    d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: "ease-out" }).onfinish = function () { d.remove(); };
  }

  // ---------- 粒を動かして描く ----------
  function draw(now) {
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000), k = dt * 60;
    last = now;
    g.clearRect(0, 0, wide, high);
    parts = parts.filter(function (p) { return (p.age += dt) < p.life && p.y < high + 40; });
    parts.forEach(function (p) {
      const t = p.age / p.life;
      g.save();
      if (p.type === "flake") {
        p.vx *= Math.pow(0.97, k);
        p.vy += (p.vy < 6 ? 0.28 : 0) * k;             // 紙のように、ゆっくり落ちる
        p.x += (p.vx + Math.sin(p.age * 5 + p.sway) * 1.1) * k;
        p.y += p.vy * k;
        p.turn += p.turnV * k; p.flip += p.flipV * k;
        const face = Math.cos(p.flip);
        g.globalAlpha = Math.min(1, (1 - t) * 3);
        g.translate(p.x, p.y); g.rotate(p.turn); g.scale(p.size, p.size * (0.25 + 0.75 * Math.abs(face)));
        g.fillStyle = GOLD[face > 0.75 ? 0 : face > 0.1 ? 1 : face > -0.6 ? 2 : 3];
        g.beginPath();
        p.shape.forEach(function (s, i) { if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); });
        g.fill();
      } else if (p.type === "spark") {
        p.vx *= Math.pow(0.93, k); p.vy *= Math.pow(0.93, k);
        p.x += p.vx * k; p.y += p.vy * k;
        g.globalAlpha = 1 - t; g.strokeStyle = p.color; g.lineWidth = p.size; g.lineCap = "round";
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 2.6, p.y - p.vy * 2.6); g.stroke();
      } else if (p.type === "ring") {
        const r = p.size * (1 - Math.pow(1 - t, 3));
        g.globalAlpha = 1 - t; g.strokeStyle = p.color; g.lineWidth = 10 * (1 - t) + 1;
        g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.stroke();
      } else if (p.type === "orb") {
        const lift = Math.sin(Math.PI * t) * 26;
        for (let i = 0; i < 6; i++) {                  // うしろほど小さい、光の尾
          const u = Math.max(0, t - i * 0.07);
          g.globalAlpha = 0.9 - i * 0.14; g.fillStyle = i ? "#ffd97a" : "#fffbe6";
          g.beginPath();
          g.arc(p.ax + (p.bx - p.ax) * u, p.ay + (p.by - p.ay) * u - lift, p.size * (1 - i * 0.13), 0, Math.PI * 2);
          g.fill();
        }
      } else if (p.type === "coin") {
        p.vy += 0.55 * k; p.x += p.vx * k; p.y += p.vy * k; p.flip += p.flipV * k;
        g.globalAlpha = Math.min(1, (1 - t) * 4);
        g.translate(p.x, p.y); g.scale(Math.max(0.12, Math.abs(Math.cos(p.flip))), 1);
        g.drawImage(coinPic, -p.size, -p.size, p.size * 2, p.size * 2);
      }
      g.restore();
    });
    if (parts.length) requestAnimationFrame(draw); else { running = false; g.clearRect(0, 0, wide, high); }
  }

  // ---------- 部品そのものの動き ----------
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

  // 使ったカードが、得点の所へ飛んでいく
  function throwCard(card, to) {
    if (calm.matches || !card.animate) return;
    const b = app.getBoundingClientRect(), r = card.getBoundingClientRect(), d = to.getBoundingClientRect();
    const copy = card.cloneNode(true);
    copy.classList.add("thrown");
    copy.style.left = r.left - b.left + "px"; copy.style.top = r.top - b.top + "px";
    copy.style.width = r.width + "px"; copy.style.height = r.height + "px";
    app.appendChild(copy);
    const x = d.left + d.width / 2 - r.left - r.width / 2, y = d.top + d.height / 2 - r.top - r.height / 2;
    copy.animate([
      { transform: "none", opacity: 1 },
      { transform: "translate(" + x * 0.55 + "px," + (y * 0.6 - 20) + "px) scale(1.25) rotate(-10deg)", opacity: 1, offset: 0.55 },
      { transform: "translate(" + x + "px," + y + "px) scale(.3) rotate(14deg)", opacity: 0.2 }
    ], { duration: 280, easing: "ease-in" }).onfinish = function () { copy.remove(); ring(to, 70); };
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

  return { burst: burst, ring: ring, goldRain: goldRain, fly: fly, coins: coins, flash: flash, shake: shake, pop: pop, throwCard: throwCard, countUp: countUp };
})();
