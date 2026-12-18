// ノルマを決めたあとの確認：段位 × 答える人 × 選び方 × コレクション ごとに、合格する割合と「早すぎるクリア」を数える
// node eval2.js <リポジトリ> '{"1":[...],"2":[...]}'
const { makeSim } = require('./sim2.js');
const S = makeSim(process.argv[2] || require('path').resolve(__dirname, '../..'))   // リポジトリのフォルダ（省略するとこの道具のある dentome）;
const Q = JSON.parse(process.argv[3] || '{}');
Object.entries(Q).forEach(([r, q]) => { S.B.ranks[r].quota = q; });
const ranks = process.argv[4] ? JSON.parse(process.argv[4]) : [1, 2];
for (const rank of ranks) {
  console.log('==== 段位', ['見習い', '職人', '名人'][rank], JSON.stringify(S.B.ranks[rank].quota));
  console.log('プレイヤー'.padEnd(22), '工房1 工房2 工房3 合格 | 1問で達成 2問で達成 | コイン');
  for (const skill of ['kid', 'good', 'expert']) for (const strategy of ['random', 'smart']) for (const collection of ['none', 'part', 'full']) {
    const N = strategy === 'smart' ? 300 : 3000;
    const coins = collection === 'full' ? 600 : collection === 'part' ? 150 : 0;
    let c = [0, 0, 0, 0], one = 0, two = 0, ws = 0, coin = 0;
    for (let i = 0; i < N; i++) {
      const r = S.trip({ rank, skill, strategy, collection, coins });
      for (let k = 1; k <= 3; k++) if (r.reached >= k) c[k - 1]++;
      if (r.passed) c[3]++;
      r.early.forEach(e => { ws++; if (e === 1) one++; if (e === 2) two++; });
      coin += r.coins;
    }
    const f = x => (x / N).toFixed(2);
    console.log((skill + '/' + strategy + '/' + collection).padEnd(22), c.map(f).join('  '), ' |', (one / ws).toFixed(2), '     ', (two / ws).toFixed(2), '     |', Math.round(coin / N));
  }
}
