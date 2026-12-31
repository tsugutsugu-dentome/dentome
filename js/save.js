// 記録の保存。コイン・コレクション・最高スコア・設定を、このブラウザの中（localStorage）に残す。
window.DENTOME = window.DENTOME || {};
DENTOME.save = (function () {
  const KEY = "dentome-save-1";
  const data = {
    coins: 0,        // 持っているコイン
    owned: [],       // 集めた工芸品の id
    best: 0,         // 最高スコア
    passed: 0,       // 親方の試験に合格した回数
    trips: 0,        // 終えた旅の数
    namieVisited: false,  // ボーナスステージ（浪江町）に行ったことがあるか
    namieSeen: [],   // 浪江町で出た問題の id（まだ見ていない問題を先に出すため）
    rank: 0,         // 選んでいる段位（0=見習い 1=職人 2=名人）
    rankPasses: [0, 0, 0],  // 段位ごとの、親方の試験に合格した回数（次の段位が開くかどうかに使う）
    rankBest: [0, 0, 0],    // 段位ごとの最高スコア
    rankMigrated: false,    // 段位ができる前の記録を、段位に引きついだか
    equip: [],       // キャラにそうびしている品物（コレクションの id）
    chara: "boy",    // キャラ（"boy" 男の子・"girl" 女の子）
    stamps: {},      // 町の探検で集めたスタンプ（町の id → 場所の id のならび）
    exploreAt: {},   // 町の探検で、キャラがいる場所（町の id → 場所の id。"start" は駅）
    trainTime: 3,    // 工房で修行するときの長さ（1=工房1つ 3=工房3つ 5=親方の試験まで）
    grade: "",       // 文字の見え方（"low"=1・2年生 "mid"=3・4年生 "high"=5・6年生 "jh"=中学生）。"" はまだ選んでいない
    ruby: true, sound: true, volume: 0.7
  };

  // 調整用：URL の最後に ?reset をつけて開くと、確認のあと記録をぜんぶ消して、はじめの状態にもどす。
  // 消したら URL から reset を取りのぞく（再読み込みのたびに消えないように）。?test&reset のように、ほかの指定と組み合わせてもよい
  let wasReset = false;
  try {
    const params = new URLSearchParams(location.search);
    if (params.has("reset")) {
      if (window.confirm("記録をぜんぶ消して、はじめの状態にもどしますか？\n（コイン・コレクション・段位・最高記録・設定が消えます）")) {
        localStorage.removeItem(KEY);
        wasReset = true;
      }
      params.delete("reset");
      const rest = params.toString().replace(/=(&|$)/g, "$1");     // ?test= を ?test にもどす
      history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + location.hash);
    }
  } catch (e) { /* URL や保存が使えなくても遊べるようにする */ }

  // 前の記録を読む。こわれていたり、保存が使えない設定だったりしたら、最初の状態で始める
  try {
    const old = JSON.parse(localStorage.getItem(KEY)) || {};
    Object.keys(data).forEach(function (k) {
      if (Array.isArray(data[k]) ? Array.isArray(old[k]) : typeof old[k] === typeof data[k]) data[k] = old[k];
    });
  } catch (e) { /* 最初の状態のまま */ }

  function commit() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* 保存できなくても遊べるようにする */ }
  }
  return { data: data, commit: commit, wasReset: wasReset };
})();
