// 音の一覧。file の名前の音を sounds/ に置くと、仮の音のかわりに鳴る。
// くわしい説明は SOUNDS.md
window.DENTOME = window.DENTOME || {};
DENTOME.sounds = {
  tap:        { file: "sounds/tap.wav" },
  start:      { file: "sounds/start.wav" },
  roulette:   { file: "sounds/roulette.wav" },
  arrive:     { file: "sounds/arrive.wav" },
  correct:    { file: "sounds/correct.wav" },
  wrong:      { file: "sounds/wrong.wav" },
  treasure:   { file: "sounds/treasure.wav" },    // 発動するたびに、プログラムが音程を上げて鳴らす
  total:      { file: "sounds/total.wav" },
  tick:       { file: "sounds/tick.wav" },
  quotaClear: { file: "sounds/quota-clear.wav" },
  quotaFail:  { file: "sounds/quota-fail.wav" },
  getItem:    { file: "sounds/get-item.wav" },
  card:       { file: "sounds/card.wav" },
  examStart:  { file: "sounds/exam-start.wav" },
  gaugeHit:   { file: "sounds/gauge-hit.wav" },
  gaugeMiss:  { file: "sounds/gauge-miss.wav" },
  coin:       { file: "sounds/coin.wav" },
  collect:    { file: "sounds/collect.wav" },
  result:     { file: "sounds/result.wav" },
  // --- 運の要素（音ができるまでは仮の電子音が鳴る）---
  weatherSpin: { file: "sounds/weather-spin.wav" },   // 天気のルーレットが回る
  weatherStop: { file: "sounds/weather-stop.wav" },   // 天気が決まる
  fukuSpin:   { file: "sounds/fukubiki-spin.wav" },   // 福引きのガラガラ
  ballWhite:  { file: "sounds/ball-white.wav" },      // 白い玉が出た
  ballRed:    { file: "sounds/ball-red.wav" },        // 赤い玉が出た
  ballBlue:   { file: "sounds/ball-blue.wav" },       // 青い玉が出た
  ballGold:   { file: "sounds/ball-gold.wav" },       // 金の玉が出た
  invite:     { file: "sounds/invite-bell.wav" },     // 浪江町への招待状の鐘
  stone1:     { file: "sounds/stone-1.wav" },         // 原石が割れる（ふつうの石）
  stone2:     { file: "sounds/stone-2.wav" },         // 原石が割れる（めずらしい石）
  stone3:     { file: "sounds/stone-3.wav" },         // 原石が割れる（とてもめずらしい石）
  kiln:       { file: "sounds/kiln.wav" },            // 窯出し
  maboroshi:  { file: "sounds/maboroshi.wav" },       // 二重焼（幻）が出た
  bgmTitle:   { file: "sounds/bgm-title.wav",  loop: true },
  bgmTrip:    { file: "sounds/bgm-trip.wav",   loop: true, loudness: -21 }  /* この曲だけ小さめ（ほかは -18。数字が小さいほど静か） */,
  bgmMarket:  { file: "sounds/bgm-market.wav", loop: true },
  bgmExam:    { file: "sounds/bgm-exam.wav",   loop: true }
};
