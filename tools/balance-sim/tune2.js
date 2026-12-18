// ノルマを工房ごとに順番に決める（第2版）。工房ごとに「基準にするプレイヤー」と「通る割合」を決めて、
// その工房まで来た基準のプレイヤーのうち、目安の割合が通る点をノルマにする（2けたに下にまるめる）
const { makeSim } = require('./sim2.js');
const S = makeSim(process.argv[2] || require('path').resolve(__dirname, '../..'))   // リポジトリのフォルダ（省略するとこの道具のある dentome）;
const nice = v => { if (v <= 0) return 0; const d = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.floor(v / d) * d; };
const P = (skill, strategy, collection) => ({ skill, strategy, collection, coins: collection === 'full' ? 600 : collection === 'part' ? 150 : 0 });
const PLAN = {
  // 職人：工房1は、ふつうの子（ランダム・コレクションなし）の7割が通る（福引きや浪江町に会えるように）。
  //       工房2からは、よくできる子がうまく選んで（コレクション一部）通る割合で決める
  1: [[P('kid', 'random', 'none'), 0.70], [P('good', 'smart', 'part'), 0.85], [P('good', 'smart', 'part'), 0.72], [P('good', 'smart', 'part'), 0.62]],
  // 名人：答えを知っている大人がうまく選ぶ（コレクション一部）で決める
  //   （工房1を「1問では届かない高さ」にすると、手札を1問目に全部使ったときの点が高すぎて、強い人でも工房1で8割落ちる。だから3問の合計で決める）
  2: [[P('expert', 'smart', 'part'), 0.95], [P('expert', 'smart', 'part'), 0.85], [P('expert', 'smart', 'part'), 0.75], [P('expert', 'smart', 'part'), 0.65]],
};
const result = {};
for (const rank of Object.keys(PLAN).map(Number)) {
  const q = [0, 0, 0, 0];
  for (let k = 0; k < 4; k++) {
    const [prof, target] = PLAN[rank][k];
    S.B.ranks[rank].quota = q.map((v, i) => (i < k ? v : 0));
    const N = prof.strategy === 'smart' ? 500 : 4000, scores = [], first = [];
    for (let i = 0; i < N; i++) { const r = S.trip(Object.assign({ rank }, prof)); if (r.ws.length > k) { scores.push(r.ws[k]); first.push(r.partial[k][0]); } }
    scores.sort((a, b) => a - b); first.sort((a, b) => a - b);
    let v = nice(scores[Math.floor((1 - target) * scores.length)]);
    q[k] = nice(v);
    console.error('rank', rank, 'W' + (k + 1), 'quota', q[k], '(survivors', scores.length + ')');
  }
  S.B.ranks[rank].quota = q;
  result[rank] = q;
}
console.log(JSON.stringify(result));
