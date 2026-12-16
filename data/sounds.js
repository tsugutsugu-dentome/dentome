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
  bgmTitle:   { file: "sounds/bgm-title.wav",  loop: true },
  bgmTrip:    { file: "sounds/bgm-trip.wav",   loop: true, loudness: -21 }  /* この曲だけ小さめ（ほかは -18。数字が小さいほど静か） */,
  bgmMarket:  { file: "sounds/bgm-market.wav", loop: true },
  bgmExam:    { file: "sounds/bgm-exam.wav",   loop: true }
};
