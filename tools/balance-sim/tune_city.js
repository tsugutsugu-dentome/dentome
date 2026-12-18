// 名人の町の差をなくす：甲府で工房ごとに通る割合を測り、鯖江で同じ割合が通るノルマを決める
const { makeSim } = require('./sim2.js');
const S = makeSim(process.argv[2] || require('path').resolve(__dirname, '../..'))   // リポジトリのフォルダ（省略するとこの道具のある dentome）;
const rank = 2, prof = { skill: 'expert', strategy: 'smart', collection: 'part', coins: 150 };
const N = Number(process.argv[3] || 800);
const nice = v => { if (v <= 0) return 0; const d = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.floor(v / d) * d; };
const base = S.B.ranks[rank].quota.slice();
// 1) 甲府：工房ごとの「そこまで来た旅のうち通った割合」
const reach = [0, 0, 0, 0], pass = [0, 0, 0, 0];
for (let i = 0; i < N; i++) {
  const r = S.trip(Object.assign({ rank, city: 'kofu' }, prof));
  r.ws.forEach((w, k) => { reach[k]++; if (w >= base[k]) pass[k]++; });
}
const target = pass.map((p, k) => p / reach[k]);
console.error('甲府の通る割合', target.map(x => x.toFixed(2)).join(' '), '合格', (pass[3] / N).toFixed(2));
// 2) 鯖江：工房ごとに順番に、同じ割合が通るノルマ
const q = [0, 0, 0, 0];
for (let k = 0; k < 4; k++) {
  S.B.ranks[rank].quotaByCity = { sabae: q.map((v, i) => (i < k ? v : 0)) };
  const scores = [];
  for (let i = 0; i < N; i++) { const r = S.trip(Object.assign({ rank, city: 'sabae' }, prof)); if (r.ws.length > k) scores.push(r.ws[k]); }
  scores.sort((a, b) => a - b);
  q[k] = Math.min(base[k], nice(scores[Math.floor((1 - target[k]) * scores.length)]));
  console.error('鯖江 W' + (k + 1), q[k], '(来た旅', scores.length + ')');
}
console.log(JSON.stringify(q));
