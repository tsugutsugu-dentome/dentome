// 伝toMe のバランス検査用シミュレーター 第2版（ゲームには入れない。.gitignore で GitHub にも入らない）
// ゲームの計算部分（data/*.js と js/engine.js）をそのまま読み込み、いろいろな遊び方で旅をさせる。
// 第1版との違い：
//   ・コレクションの集まりぐあい（なし／一部／全部）を入れた（倍率と、市場に並ぶお宝・カードが変わる）
//   ・お宝の選び方：ランダム／うまい（候補ごとに、取ったあとの旅を何回か試して、いちばん点がのびるものを選ぶ）
//   ・カードの使い方：ときどき／うまい（役に立つカードは毎回使う）
//   ・答える人：ふつうの子・よくできる子・答えを知っている大人（ほぼ全問正解・とても速い）
//   ・コインが多い人は、市場の入れかえも使う
//   ・1問目・2問目でもうノルマに届いた（早すぎるクリア）かも数える
const fs = require('fs'), vm = require('vm'), path = require('path');

function load(repo) {
  const ctx = { window: {}, Math, console };
  ctx.window.DENTOME = {}; ctx.DENTOME = ctx.window.DENTOME;
  vm.createContext(ctx);
  for (const f of ['data/balance.js', 'data/cities.js', 'data/treasures.js', 'data/cards.js', 'data/exams.js', 'data/crafts.js',
    'data/minigames.js', 'data/questions_kofu.js', 'data/questions_sabae.js', 'data/questions_namie.js', 'data/luck.js', 'js/engine.js']) {
    vm.runInContext(fs.readFileSync(path.join(repo, f), 'utf8'), ctx, { filename: f });
  }
  return ctx.DENTOME;
}

// 答える人。acc=問題の難しさ1〜3の正解率、time=制限時間のうち使う割合、timeout=時間切れの確率、mini=ミニゲームのずれ
const SKILLS = {
  kid:    { acc: { 1: 0.85, 2: 0.70, 3: 0.55 }, time: [0.25, 0.70], timeout: 0.02, mini: 0.08 },
  good:   { acc: { 1: 0.95, 2: 0.85, 3: 0.75 }, time: [0.15, 0.50], timeout: 0.01, mini: 0.05 },
  expert: { acc: { 1: 0.99, 2: 0.98, 3: 0.96 }, time: [0.06, 0.22], timeout: 0.0, mini: 0.03 },
};

function makeSim(repo) {
  const D = load(repo), E = D.engine, B = D.balance;
  const allItems = D.crafts.flatMap(c => c.collection.map(i => i.id));
  const COLLECTIONS = {
    none: [],
    part: D.crafts.map(c => c.collection[0].id),     // 工芸ごとに1つずつ（6つ）
    full: allItems,                                   // 全部（18）
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  // 旅の状態を写す（先読みのため）。お宝やカードのデータそのものは同じものを指す
  function clone(t) {
    return Object.assign({}, t, {
      treasures: t.treasures.map(x => Object.assign({}, x)),
      draw: t.draw.slice(), hand: t.hand.slice(), discard: t.discard.slice(),
      mistakes: t.mistakes.slice(), usedIds: Object.assign({}, t.usedIds), retried: Object.assign({}, t.retried),
      miniAt: t.miniAt.slice(), current: null,
    });
  }

  function useCards(t, p, smart) {
    if (!smart) {
      if (t.hand.length && Math.random() < 0.5) { const i = t.hand.findIndex(c => E.canUse(t, c)); if (i >= 0) E.useCard(t, i); }
      return;
    }
    // うまい人：役に立つカードは毎回ぜんぶ使う（手札はすぐ補充されるため）。まちがえそうなら「逆文字」（riskyMult）は使わない
    // CARD_LIMIT を決めると「1問で使えるカードは N 枚まで」というルールのときを試せる（強い順に使う）
    const limit = Number(process.env.CARD_LIMIT || 6);
    const order = ['riskyMult', 'questionMult', 'baseAdd', 'retriggerTreasures', 'comboAdd', 'copyLastScore', 'removeWrongChoice', 'timeAdd', 'coinAdd', 'draw'];
    if (limit < 6) {
      for (let n = 0; n < limit; n++) {
        const ok = t.hand.map((c, i) => i).filter(i => E.canUse(t, t.hand[i]) && !(t.hand[i].effect.type === 'riskyMult' && p < 0.85) && t.hand[i].effect.type !== 'redrawHand');
        if (!ok.length) break;
        ok.sort((a, b) => order.indexOf(t.hand[a].effect.type) - order.indexOf(t.hand[b].effect.type));
        E.useCard(t, ok[0]);
      }
      return;
    }
    for (let guard = 0; guard < 6; guard++) {
      const i = t.hand.findIndex(c => E.canUse(t, c) && !(c.effect.type === 'riskyMult' && p < 0.85) && !(c.effect.type === 'redrawHand'));
      if (i < 0) break;
      E.useCard(t, i);
    }
  }

  function answer(t, sk, smart) {
    const cur = E.nextQuestion(t);
    const base = sk.acc[cur.question.level] || 0.7;
    useCards(t, base, smart);
    const left = cur.choices.filter(c => !c.removed), wrong = left.filter(c => !c.right);
    const p = 1 - (1 - base) * (wrong.length / 3);
    if (Math.random() < sk.timeout) return E.answer(t, null, cur.limit);
    const choice = Math.random() < p ? left.find(c => c.right) : pick(wrong);
    return E.answer(t, choice, rnd(sk.time[0], sk.time[1]) * cur.limit);
  }

  // 1つの工房（または試験）。early = 何問目でノルマに届いたか（届かなければ null）
  function workshop(t, sk, smart) {
    let early = null;
    for (t.number = 0; t.number < B.questionsPerWorkshop; t.number++) {
      if (E.isMini(t)) { const m = E.createMini(t); E.finishMini(t, m, Math.min(1, Math.max(0, m.center + gauss() * sk.mini))); }
      else answer(t, sk, smart);
      if (early === null && E.quota(t) > 0 && t.workshopScore >= E.quota(t)) early = t.number + 1;
    }
    return early;
  }

  // 市場のあと〜次の工房の前（福引き・浪江町）までの、運のしくみ
  function between(t, sk, before) {
    if (E.stoneEarned(t)) E.breakStone(t);
    if (before === 'stone') return;
    for (let i = E.fukubikiSpins(t); i > 0; i--) E.spinFukubiki(t);
  }
  function bonus(t, sk) {
    if (!t.invitation || t.bonusDone) return;
    t.bonusDone = true;
    const qs = E.namieQuestions([]);
    const ok = qs.filter(q => Math.random() < (sk.acc[q.level] || 0.7)).length;
    E.fireKiln(t, ok);
    if (ok === qs.length) { const r = E.maboroshi(t); if (r.type === 'full') E.swapTreasure(t, 0, r.data); }
  }

  // 残りの旅を、ノルマを気にせず最後までやったときの点（先読み用）
  function rollout(t, sk, smart) {
    const quotas = t.rank.quota; t.rank = Object.assign({}, t.rank, { quota: quotas.map(() => 0), quotaByCity: null });
    for (;;) {
      E.goNextWorkshop(t);
      workshop(t, sk, smart);
      if (E.isExam(t)) break;
      between(t, sk);
      E.take(t, pick(E.marketOffer(t)));
      bonus(t, sk);
    }
    return t.score;
  }
  function valueOf(t, item, sk, smart, R) {
    let sum = 0;
    for (let r = 0; r < R; r++) { const c = clone(t); E.take(c, item); sum += rollout(c, sk, smart); }
    return sum / R;
  }

  function market(t, sk, cfg, wallet) {
    let offer = E.marketOffer(t);
    if (cfg.strategy !== 'smart') return E.take(t, pick(offer));
    const R = cfg.rollouts || 6;
    let best = null, bestV = -1;
    for (let round = 0; round < 3; round++) {
      for (const item of offer) { const v = valueOf(t, item, sk, true, R); if (v > bestV) { bestV = v; best = item; } }
      // コインが多い人は、品を入れかえてもっと良いものをさがす（入れかえても、前の品にはもどれない）
      const cost = E.rerollCost(t);
      if (!E.has(t, 'reroll') || wallet.coins < cost || round === 2) break;
      const keepV = bestV;
      if (Math.random() < 0.5) break;      // いつも入れかえるわけではない
      wallet.coins -= cost; offer = E.reroll(t, []); best = null; bestV = -1;
      if (keepV < 0) break;
    }
    E.take(t, best);
  }

  // 旅を1回。cfg = { rank, skill, strategy, collection, coins, noQuota }
  function trip(cfg) {
    const sk = SKILLS[cfg.skill], smart = cfg.strategy === 'smart';
    const t = E.createTrip(cfg.city || (Math.random() < 0.5 ? 'kofu' : 'sabae'), COLLECTIONS[cfg.collection], cfg.rank);
    if (cfg.noQuota) t.rank = Object.assign({}, t.rank, { quota: t.rank.quota.map(() => 0), quotaByCity: null });
    if (E.has(t, 'weather')) E.chooseWeather(t);
    const wallet = { coins: cfg.coins || 0 };
    const ws = [], early = [], partial = [];
    for (;;) {
      const sums = [];
      const e = (function () {
        let first = null;
        for (t.number = 0; t.number < B.questionsPerWorkshop; t.number++) {
          if (E.isMini(t)) { const m = E.createMini(t); E.finishMini(t, m, Math.min(1, Math.max(0, m.center + gauss() * sk.mini))); }
          else answer(t, sk, smart);
          sums.push(t.workshopScore);
          if (first === null && E.quota(t) > 0 && t.workshopScore >= E.quota(t)) first = t.number + 1;
        }
        return first;
      })();
      ws.push(t.workshopScore); early.push(e); partial.push(sums);
      between(t, sk, 'stone');
      if (!E.isCleared(t) || E.isExam(t)) break;
      for (let i = E.fukubikiSpins(t); i > 0; i--) E.spinFukubiki(t);
      market(t, sk, cfg, wallet);
      bonus(t, sk);
      E.goNextWorkshop(t);
    }
    return { ws, early, partial, passed: E.isExam(t) && E.isCleared(t), reached: t.workshop, score: t.score, coins: E.coins(t), treasures: t.treasures.map(x => x.data.id) };
  }

  return { D, E, B, trip, SKILLS, COLLECTIONS };
}

module.exports = { makeSim, SKILLS };
