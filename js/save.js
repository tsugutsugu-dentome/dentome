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
    ruby: true, sound: true, volume: 0.7
  };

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
  return { data: data, commit: commit };
})();
