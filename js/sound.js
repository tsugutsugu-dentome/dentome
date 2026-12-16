// 音の部品。sounds/ に音ファイルがあればそれを、なければ仮の電子音を鳴らす。
window.DENTOME = window.DENTOME || {};
DENTOME.sound = (function () {
  const list = DENTOME.sounds;
  const players = {};           // 音ファイルを鳴らす係
  let ctx = null, master = null;
  let on = true, volume = 0.7;
  let bgmName = null;

  // お宝が続けて発動するときに上がっていく音の高さ（半音の数。和風の音階「ヨナ抜き」）
  const SCALE = [0, 2, 4, 7, 9];
  function climb(n) { return SCALE[n % 5] + 12 * Math.floor(n / 5); }

  Object.keys(list).forEach(function (name) {
    const a = new Audio();
    const p = { el: a, ready: false };
    a.preload = "auto";
    a.loop = !!list[name].loop;
    a.addEventListener("canplaythrough", function () {
      if (p.ready) return;
      p.ready = true;
      if (name === bgmName) playBgm();
    });
    a.src = list[name].file;
    players[name] = p;
  });

  // iPhoneは、画面を一度タップするまで音が鳴らない。タップのたびに呼んで、音を使える状態にする
  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.connect(ctx.destination);
      applyVolume();
      playBgm();
    }
    if (ctx.state !== "running") ctx.resume().catch(function () {});
  }

  function applyVolume() {
    if (master) master.gain.value = on ? volume : 0;
    Object.keys(players).forEach(function (name) {
      players[name].el.muted = !on;
      players[name].el.volume = volume * (list[name].loop ? 0.5 : 1);
    });
  }

  // 仮の電子音を1つ鳴らす
  function tone(freq, start, length, type, vol, endFreq) {
    const t = ctx.currentTime + start;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "triangle";
    o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + length + 0.02);
  }

  const synth = {
    tap:        function () { tone(660, 0, 0.06, "triangle", 0.15); },
    start:      function () { [392, 523, 659, 784].forEach(function (f, i) { tone(f, i * 0.07, 0.25, "triangle", 0.18); }); },
    roulette:   function () { tone(880, 0, 0.04, "square", 0.05); },
    arrive:     function () { tone(523, 0, 0.3, "triangle", 0.2); tone(784, 0.08, 0.45, "triangle", 0.2); },
    correct:    function () { tone(784, 0, 0.12, "triangle", 0.2); tone(1047, 0.08, 0.25, "triangle", 0.2); },
    wrong:      function () { tone(220, 0, 0.3, "sawtooth", 0.09, 130); },
    treasure:   function (rate) { tone(523 * rate, 0, 0.22, "triangle", 0.24); tone(1046 * rate, 0, 0.12, "sine", 0.1); },
    total:      function () { [523, 659, 784, 1047].forEach(function (f) { tone(f, 0, 0.5, "triangle", 0.1); }); tone(110, 0, 0.3, "sine", 0.35, 50); },
    tick:       function () { tone(1200, 0, 0.04, "square", 0.05); },
    quotaClear: function () { [523, 587, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.08, 0.3, "triangle", 0.18); }); },
    quotaFail:  function () { [392, 330, 262].forEach(function (f, i) { tone(f, i * 0.16, 0.35, "triangle", 0.16); }); },
    getItem:    function () { tone(659, 0, 0.12, "triangle", 0.2); tone(988, 0.07, 0.35, "triangle", 0.2); },
    card:       function () { tone(330, 0, 0.16, "triangle", 0.18, 880); tone(1319, 0.1, 0.2, "sine", 0.12); },
    examStart:  function () { [0, 0.22, 0.38, 0.5].forEach(function (d) { tone(98, d, 0.3, "sine", 0.4, 55); }); tone(294, 0.6, 0.7, "triangle", 0.16); tone(440, 0.6, 0.7, "triangle", 0.12); },
    gaugeHit:   function () { [659, 880, 1175, 1568].forEach(function (f, i) { tone(f, i * 0.06, 0.35, "triangle", 0.18); }); },
    gaugeMiss:  function () { tone(300, 0, 0.18, "triangle", 0.18, 200); tone(220, 0.14, 0.25, "triangle", 0.15, 160); },
    coin:       function () { tone(988, 0, 0.08, "square", 0.07); tone(1319, 0.07, 0.3, "square", 0.07); },
    collect:    function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * 0.09, 0.5, "triangle", 0.16); }); },
    result:     function () { [392, 523, 659, 784].forEach(function (f, i) { tone(f, i * 0.1, 0.6, "triangle", 0.14); }); }
  };

  // n は「続けて何回目か」。お宝の発動音だけに使う
  function play(name, n) {
    if (!on) return;
    const rate = n ? Math.pow(2, climb(n) / 12) : 1;
    const p = players[name];
    if (p.ready) {
      p.el.preservesPitch = p.el.webkitPreservesPitch = false;
      p.el.playbackRate = rate;
      p.el.currentTime = 0;
      p.el.play().catch(function () {});
    } else if (ctx && synth[name]) {
      synth[name](rate);
    }
  }

  function bgm(name) {
    if (name === bgmName) return;
    if (bgmName) players[bgmName].el.pause();
    bgmName = name;
    if (name) players[name].el.currentTime = 0;
    playBgm();
  }
  function playBgm() {
    if (bgmName && ctx && players[bgmName].ready) players[bgmName].el.play().catch(function () {});
  }

  // ほかのアプリに切り替えたらBGMを止め、戻ったら続ける
  document.addEventListener("visibilitychange", function () {
    if (!bgmName) return;
    if (document.hidden) players[bgmName].el.pause(); else playBgm();
  });
  applyVolume();

  return {
    unlock: unlock, play: play, bgm: bgm,
    isOn: function () { return on; },
    volume: function () { return volume; },
    setOn: function (v) { on = v; applyVolume(); },
    setVolume: function (v) { volume = v; applyVolume(); }
  };
})();
