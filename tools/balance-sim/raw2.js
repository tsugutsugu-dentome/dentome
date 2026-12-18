// ノルマなしで旅をさせて、工房ごとの点（1問目まで・2問目まで・3問目まで）の分かれ方を記録する
const { makeSim } = require('./sim2.js');
const S = makeSim(process.argv[2] || require('path').resolve(__dirname, '../..'))   // リポジトリのフォルダ（省略するとこの道具のある dentome）;
const out = {};
const pct = (a, q) => a[Math.min(a.length - 1, Math.floor(q * a.length))];
for (const rank of [0, 1, 2]) for (const skill of ['kid', 'good', 'expert']) for (const strategy of ['random', 'smart']) for (const collection of ['none', 'part', 'full']) {
  const N = strategy === 'smart' ? 400 : 3000;
  const coins = collection === 'full' ? 600 : collection === 'part' ? 150 : 0;
  const rows = [0, 1, 2, 3].map(() => [[], [], []]);
  for (let i = 0; i < N; i++) {
    const r = S.trip({ rank, skill, strategy, collection, coins, noQuota: true });
    r.partial.forEach((sums, k) => sums.forEach((v, q) => rows[k][q].push(v)));
  }
  out[[rank, skill, strategy, collection].join(':')] = rows.map(qs => qs.map(a => { a.sort((x, y) => x - y); return [0.1, 0.25, 0.5, 0.75, 0.9].map(q => pct(a, q)); }));
}
require('fs').writeFileSync(process.argv[3] || 'raw2.json', JSON.stringify(out));
console.log('done', Object.keys(out).length);
