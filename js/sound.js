// 音の部品。用意した音があればそれを、なければ仮の電子音を鳴らす。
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

  // 音の優先順位
  //   Macで index.html を直接開いたとき … sounds/ のファイル → まとめた音 → 仮の電子音
  //   公開したURLで開いたとき ………………… まとめた音（data/sound-files.js と data/bgm/） → 仮の電子音
  const buffers = {};           // まとめた音を、すぐ鳴らせる形にしたもの
  let bgmGain = null, bgmSource = null;

  if (location.protocol === "file:") Object.keys(list).forEach(function (name) {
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
  function player(name) { return players[name] && players[name].ready ? players[name].el : null; }

  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) {
    ctx = new AC();
    master = ctx.createGain();
    master.connect(ctx.destination);
    bgmGain = ctx.createGain();
    bgmGain.gain.value = 0.5;
    bgmGain.connect(master);
    Object.keys(DENTOME.soundFiles || {}).forEach(function (name) {
      decode(DENTOME.soundFiles[name], function (b) { buffers[name] = b; });
    });
  }

  // 文字の形でしまってある音を、鳴らせる形に変える。こわれていたら何もしない（仮の電子音が鳴る）
  function decode(base64, done) {
    const text = atob(base64), bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
    ctx.decodeAudioData(bytes.buffer, done, function () {});
  }

  // ---------- BGMの読み込み ----------
  // 曲は大きいので、ページが出たあとに1曲ずつ読み込む
  const ORDER = ["bgmTitle", "bgmTrip", "bgmMarket", "bgmExam"];
  const songs = {};             // 読み込んだ曲 { wrap: のりしろ, length: 1周の長さ, data: 中身 }
  const asked = {};
  function loadSong(name) {
    if (!name || asked[name] || !(DENTOME.songs || []).includes(name)) return;
    asked[name] = true;
    const s = document.createElement("script");
    s.src = "data/bgm/" + name + ".js";
    s.onload = s.onerror = function () { loadSong(ORDER.find(function (n) { return !asked[n]; })); };
    document.body.appendChild(s);
  }
  // 曲のファイルから呼ばれる
  function addSong(name, wrap, length, data) {
    songs[name] = { wrap: wrap, length: length, data: data };
    if (name === bgmName) prepareSong(name);
  }
  // 鳴らせる形の曲はメモリをたくさん使うので、今の曲と、いちばんよく使う工房の曲だけを残す
  function prepareSong(name) {
    if (!ctx || !songs[name] || buffers[name]) return playBgm();
    decode(songs[name].data, function (b) {
      if (name !== bgmName && name !== "bgmTrip") return;
      buffers[name] = b;
      if (name === bgmName) playBgm();
    });
  }
  window.addEventListener("load", function () { loadSong(ORDER[0]); });

  // iPhoneは、画面を一度タップするまで音が鳴らない。タップのたびに呼んで、音を使える状態にする
  let unlocked = false;
  function unlock() {
    if (!ctx) return;
    if (ctx.state !== "running") ctx.resume().catch(function () {});
    if (!unlocked) { unlocked = true; playBgm(); }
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
    result:     function () { [392, 523, 659, 784].forEach(function (f, i) { tone(f, i * 0.1, 0.6, "triangle", 0.14); }); },
    // 運の要素
    weatherSpin: function () { tone(1320, 0, 0.05, "sine", 0.08); },
    weatherStop: function () { tone(784, 0, 0.18, "triangle", 0.18); tone(1175, 0.1, 0.4, "triangle", 0.16); },
    fukuSpin:   function () { for (let i = 0; i < 9; i++) tone(260 + 90 * (i % 3), i * 0.08, 0.05, "square", 0.05); },
    ballWhite:  function () { tone(880, 0, 0.2, "sine", 0.2); },
    ballRed:    function () { tone(659, 0, 0.14, "triangle", 0.2); tone(988, 0.08, 0.3, "triangle", 0.18); },
    ballBlue:   function () { [784, 988, 1319].forEach(function (f, i) { tone(f, i * 0.07, 0.35, "triangle", 0.17); }); },
    ballGold:   function () { [784, 988, 1175, 1568, 1976].forEach(function (f, i) { tone(f, i * 0.07, 0.5, "triangle", 0.17); }); },
    invite:     function () { [0, 0.45].forEach(function (d) { tone(1568, d, 1.2, "sine", 0.22); tone(2350, d, 0.8, "sine", 0.08); }); },
    stone1:     function () { tone(500, 0, 0.12, "square", 0.08, 200); tone(1046, 0.08, 0.3, "triangle", 0.16); },
    stone2:     function () { tone(500, 0, 0.12, "square", 0.08, 200); [1046, 1319, 1568].forEach(function (f, i) { tone(f, 0.08 + i * 0.07, 0.4, "triangle", 0.16); }); },
    stone3:     function () { tone(500, 0, 0.12, "square", 0.08, 200); [1046, 1319, 1568, 2093, 2637].forEach(function (f, i) { tone(f, 0.08 + i * 0.07, 0.6, "triangle", 0.16); }); },
    kiln:       function () { tone(110, 0, 0.5, "sine", 0.35, 70); tone(587, 0.2, 0.5, "triangle", 0.14); },
    maboroshi:  function () { [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { tone(f, i * 0.1, 0.9, "sine", 0.15); }); }
  };

  // n は「続けて何回目か」。お宝の発動音だけに使う
  function play(name, n) {
    if (!on) return;
    const rate = n ? Math.pow(2, climb(n) / 12) : 1;
    const el = player(name);
    if (el) {
      el.preservesPitch = el.webkitPreservesPitch = false;
      el.playbackRate = rate;
      el.currentTime = 0;
      el.play().catch(function () {});
    } else if (buffers[name]) {
      const src = ctx.createBufferSource();
      src.buffer = buffers[name];
      src.playbackRate.value = rate;
      src.connect(master);
      src.start();
    } else if (ctx && synth[name]) {
      synth[name](rate);
    }
  }

  // BGMを切り替える。null なら止める
  function bgm(name) {
    if (name === bgmName) return;
    stopBgm();
    Object.keys(songs).forEach(function (n) { if (n !== name && n !== "bgmTrip") delete buffers[n]; });
    bgmName = name;
    if (player(name)) player(name).currentTime = 0;
    loadSong(name);
    if (name) prepareSong(name);
  }
  function stopBgm() {
    if (bgmName && players[bgmName]) players[bgmName].el.pause();
    if (bgmSource) {            // ふっと消えるように止める
      const t = ctx.currentTime;
      bgmSource.fade.gain.setValueAtTime(1, t);
      bgmSource.fade.gain.linearRampToValueAtTime(0.0001, t + 0.35);
      bgmSource.stop(t + 0.4);
      bgmSource = null;
    }
  }
  function playBgm() {
    if (!bgmName || !unlocked) return;
    if (player(bgmName)) {
      player(bgmName).play().catch(function () {});
    } else if (buffers[bgmName] && !bgmSource) {
      const song = songs[bgmName], fade = ctx.createGain();
      fade.connect(bgmGain);
      bgmSource = ctx.createBufferSource();
      bgmSource.fade = fade;
      bgmSource.buffer = buffers[bgmName];
      bgmSource.loop = true;
      // 前後の「のりしろ」の内側で、ちょうど1周分をくり返す（どこで区切っても、つなぎ目は途切れない）
      bgmSource.loopStart = song.wrap / 2;
      bgmSource.loopEnd = song.wrap / 2 + song.length;
      bgmSource.connect(fade);
      bgmSource.start(0, song.wrap);
    }
  }

  // ほかのアプリに切り替えたら音を止め、戻ったら続ける
  document.addEventListener("visibilitychange", function () {
    if (!unlocked) return;
    if (document.hidden) {
      if (player(bgmName)) player(bgmName).pause();
      ctx.suspend().catch(function () {});
    } else {
      ctx.resume().catch(function () {});
      playBgm();
    }
  });
  applyVolume();

  return {
    unlock: unlock, play: play, bgm: bgm, addSong: addSong,
    isOn: function () { return on; },
    volume: function () { return volume; },
    setOn: function (v) { on = v; applyVolume(); },
    setVolume: function (v) { volume = v; applyVolume(); }
  };
})();
