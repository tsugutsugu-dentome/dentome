// 伝toMe のバランス検査用シミュレーター（ゲームには入れない）。
// ゲームの計算部分（data/*.js と js/engine.js）をそのまま読み込み、子どもの遊び方をまねて何千回も旅をさせる。
// 使い方: node sim.js <リポジトリのフォルダ> <mode: raw|real> [旅の数] [quota の JSON（段位ごとの配列）]
const fs = require('fs'), vm = require('vm'), path = require('path');
const [repo, mode, nArg, quotaArg] = require.main === module ? process.argv.slice(2) : [process.env.REPO, 'lib'];
const N = Number(nArg || 2000);

function load() {
  const ctx = { window: {}, Math, console };
  ctx.window.DENTOME = {}; ctx.DENTOME = ctx.window.DENTOME;
  vm.createContext(ctx);
  for (const f of ['data/balance.js', 'data/cities.js', 'data/treasures.js', 'data/cards.js', 'data/exams.js', 'data/crafts.js',
    'data/minigames.js', 'data/questions_kofu.js', 'data/questions_sabae.js', 'data/questions_namie.js', 'data/luck.js', 'js/engine.js']) {
    vm.runInContext(fs.readFileSync(path.join(repo, f), 'utf8'), ctx, { filename: f });
  }
  return ctx.DENTOME;
}
const D = load(), E = D.engine, B = D.balance;
if (mode === 'raw') B.ranks.forEach(r => { r.quota = r.quota.map(() => 0); });       // ノルマなし：工房ごとの点の分かれ方を見る
if (quotaArg) JSON.parse(quotaArg).forEach((q, i) => { B.ranks[i].quota = q; });

// 子どものモデル。acc=問題の難しさ（1〜3）ごとの正解率、time=制限時間のうち使う割合、card=カードを使う確率、mini=ミニゲームのずれ
const MODELS = {
  hajimete: { acc: { 1: 0.70, 2: 0.55, 3: 0.40 }, time: [0.35, 0.90], timeout: 0.04, card: 0.3, mini: 0.12 },
  futsuu:   { acc: { 1: 0.85, 2: 0.70, 3: 0.55 }, time: [0.25, 0.70], timeout: 0.02, card: 0.5, mini: 0.08 },
  yoku:     { acc: { 1: 0.95, 2: 0.85, 3: 0.75 }, time: [0.15, 0.50], timeout: 0.01, card: 0.7, mini: 0.05 },
};
const rnd = (a, b) => a + Math.random() * (b - a);
function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const pick = list => list[Math.floor(Math.random() * list.length)];

function answerOne(t, m) {
  const cur = E.nextQuestion(t);
  // カード：ときどき、使えるカードを1枚使う
  if (t.hand.length && Math.random() < m.card) {
    const i = t.hand.findIndex(c => E.canUse(t, c));
    if (i >= 0) E.useCard(t, i);
  }
  const left = cur.choices.filter(c => !c.removed);
  const wrong = left.filter(c => !c.right);
  let p = m.acc[cur.question.level] || 0.6;
  p = 1 - (1 - p) * (wrong.length / 3);                                   // 選択肢が減ると当たりやすい
  if (Math.random() < m.timeout) return E.answer(t, null, cur.limit);
  const frac = rnd(m.time[0], m.time[1]);
  const choice = Math.random() < p ? left.find(c => c.right) : pick(wrong);
  return E.answer(t, choice, frac * cur.limit);
}

function playTrip(rank, m) {
  const t = E.createTrip(Math.random() < 0.5 ? 'kofu' : 'sabae', [], rank);
  if (E.has(t, 'weather')) E.chooseWeather(t);
  const ws = [];
  let namie = 0;
  for (;;) {
    for (t.number = 0; t.number < B.questionsPerWorkshop; t.number++) {
      if (E.isMini(t)) { const mini = E.createMini(t); E.finishMini(t, mini, Math.min(1, Math.max(0, mini.center + gauss() * m.mini))); }
      else answerOne(t, m);
    }
    ws.push(t.workshopScore);
    if (E.stoneEarned(t)) E.breakStone(t);
    if (!E.isCleared(t) || E.isExam(t)) break;
    for (let i = E.fukubikiSpins(t); i > 0; i--) E.spinFukubiki(t);
    const offer = E.marketOffer(t);
    E.take(t, pick(offer));
    if (t.invitation && !t.bonusDone) {
      t.bonusDone = true; namie = 1;
      const qs = E.namieQuestions([]);
      const ok = qs.filter(q => Math.random() < (m.acc[q.level] || 0.6)).length;
      E.fireKiln(t, ok);
      if (ok === qs.length) { const r = E.maboroshi(t); if (r.type === 'full') E.swapTreasure(t, 0, r.data); }
    }
    E.goNextWorkshop(t);
  }
  return { ws, passed: E.isExam(t) && E.isCleared(t), reached: t.workshop, score: t.score, coins: E.coins(t), namie };
}

module.exports = { D, E, B, MODELS, playTrip };
if (require.main !== module) return;
const pct = (arr, q) => { const a = arr.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(q * a.length))]; };
const out = {};
for (let rank = 0; rank < B.ranks.length; rank++) {
  for (const [name, m] of Object.entries(MODELS)) {
    const trips = Array.from({ length: N }, () => playTrip(rank, m));
    const key = rank + ':' + name;
    if (mode === 'raw') {
      // 工房ごとの点の分かれ方（その工房まで来た旅だけ）
      out[key] = [0, 1, 2, 3].map(k => { const s = trips.filter(x => x.ws.length > k).map(x => x.ws[k]); return { p10: pct(s, 0.1), p20: pct(s, 0.2), p30: pct(s, 0.3), p50: pct(s, 0.5), p70: pct(s, 0.7) }; });
    } else {
      const reach = [1, 2, 3, 4].map(k => trips.filter(x => x.reached >= k || (k === 4 && x.passed)).length / N);
      out[key] = {
        clear1: +(trips.filter(x => x.reached >= 1).length / N).toFixed(2),
        clear2: +(trips.filter(x => x.reached >= 2).length / N).toFixed(2),
        clear3: +(trips.filter(x => x.reached >= 3).length / N).toFixed(2),
        pass: +(trips.filter(x => x.passed).length / N).toFixed(2),
        coins: Math.round(trips.reduce((s, x) => s + x.coins, 0) / N),
        namie: +(trips.filter(x => x.namie).length / N).toFixed(2),
        medianScore: pct(trips.map(x => x.score), 0.5),
      };
    }
  }
}
console.log(JSON.stringify(out, null, mode === 'raw' ? 0 : 1));
