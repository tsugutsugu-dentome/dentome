// 旅のルールと得点の計算。画面のことは何も知らない（計算だけをする）。
window.DENTOME = window.DENTOME || {};
DENTOME.engine = (function () {
  const B = DENTOME.balance;
  const LAST = B.ranks[0].quota.length - 1;      // 最後は親方の試験

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  // weight（出やすさの比）にしたがって1つ選ぶ。運の要素（天気・福引き・原石）はすべてこれを使う
  function pickWeighted(list) {
    const total = list.reduce(function (sum, x) { return sum + x.weight; }, 0);
    let roll = Math.random() * total;
    for (let i = 0; i < list.length; i++) {
      roll -= list[i].weight;
      if (roll < 0) return list[i];
    }
    return list[list.length - 1];
  }

  // ---------- 旅の始まり ----------
  // owned は、集めた工芸品の id の一覧（コレクション）。rankIndex は段位（0=見習い 1=職人 2=名人）
  // opts（工房を選んで修行するとき）：{ workshopId, craft: 出す問題の工芸, stages: 1（工房1つ）・3（工房3つ）・4（親方の試験まで） }
  function createTrip(cityId, owned, rankIndex, opts) {
    opts = opts || {};
    const gifts = ownedGifts(owned || []);
    const rank = B.ranks[rankIndex || 0];
    const on = function (name) { return rank.systems.includes(name); };
    const trip = {
      cityId: cityId,
      rankIndex: rankIndex || 0,
      rank: rank,             // 段位。ノルマ・問題の難しさ・使えるしくみが決まる
      gifts: gifts,           // 集めた工芸品の力
      miniAt: on("mini") ? shuffle([0, 1, 2]).slice(0, B.miniPerTrip) : [],   // ミニゲームが出る工房
      miniMult: 1,            // ミニゲームでついた、今の工房だけの倍率
      extraCoins: 0,          // カードでふえたコイン
      rerolls: 0,             // この旅で、市場の品を入れかえた回数
      workshop: 0,            // 今いる工房（0 が1つ目、LAST が親方の試験）
      number: 0,              // 工房の中で何問目か（0 が1問目）
      score: 0,               // 旅全体の点
      workshopScore: 0,       // 今の工房の点（ノルマとくらべる）
      workshopAsked: 0,       // 今の工房で出た問題の数
      workshopCorrect: 0,     // 今の工房で正解した数
      perfectBefore: false,   // ひとつ前の工房で全問正解したか
      combo: 0,               // 続けて正解した数
      best: 0,                // 1問でとった一番高い点
      lastGained: 0,          // ひとつ前の問題でとった点
      nextMult: 1,            // 次の問題だけにかかる倍率（逆文字カードの失敗）
      correctCount: 0,
      answered: 0,
      treasures: [],          // { data, stack: 重ねた回数, bonus: ふえた基本点, used: 使った回数 }
      draw: [], hand: [], discard: [],   // 山札・手札・使い終わったカード
      usedIds: {},            // この旅で出した問題
      mistakes: [],           // まちがえた問題（ふりかえり用）
      retried: {},            // もう一度出した問題
      invitation: null,       // 福引きの金の玉でもらった招待状（行けるボーナスステージ）。1回の旅で1枚まで
      weather: null,          // 今日の天気（data/luck.js の weather の1つ）。旅の始まりに決まる
      bonusDone: false,       // この旅で、もうボーナスステージ（浪江町）に寄ったか
      runMult: 0,             // この旅のあいだ、倍率に足す数（窯出しの「きれい」・原石など）
      runBase: 0,             // この旅のあいだ、基本点に足す数（原石など）
      exam: on("examRules") ? pick(DENTOME.exams) : null,   // 親方の試験の特別ルール（名人だけ）
      workshopId: opts.workshopId || null,   // 工房を選んで修行しているとき、その工房（data/workshops.js）
      craft: opts.craft || null,             // 出す問題の工芸（null なら、その町の問題ぜんぶ）
      lastStage: Math.min(LAST, Math.max(1, opts.stages || LAST + 1) - 1),   // 最後の工房（LAST なら親方の試験まで）
      equip: equipItems(opts.equip),         // キャラにそうびした品物（コレクション）
      current: null
    };
    // 手札カードが使えない段位では、山札を持たない
    trip.draw = !on("cards") ? [] : shuffle(B.startDeck.concat(gifts.map(function (g) { return g.startCard; }).filter(Boolean)).map(function (id) {
      return DENTOME.cards.find(function (c) { return c.id === id; });
    }));
    drawCards(trip, B.handMax);
    return trip;
  }

  // この旅（の段位）で、そのしくみが使えるか。cards・fukubiki・reroll・weather・stone・mini・examRules
  function has(trip, name) { return trip.rank.systems.includes(name); }

  // ---------- テスト用：持ち物と始め方 ----------
  // ?test のときだけ main から呼ぶ。setup = { treasures: [お宝の id], deck: [カードの id], weather: 天気の id, startAt: 0〜3 }
  // お宝は5つまで。カードと天気は、その段位で使えるときだけ。startAt は、はじめる工房（3 は親方の試験）
  function applySetup(trip, setup) {
    const find = function (list, id) { return list.find(function (d) { return d.id === id; }); };
    if (setup.treasures && setup.treasures.length) {
      trip.treasures = [];
      setup.treasures.slice(0, B.maxTreasures).forEach(function (id) {
        const d = find(DENTOME.treasures, id);
        if (d) take(trip, { type: "treasure", data: d });
      });
    }
    if (has(trip, "cards") && setup.deck && setup.deck.length) {
      trip.hand = []; trip.discard = [];
      trip.draw = shuffle(setup.deck.map(function (id) { return find(DENTOME.cards, id); }).filter(Boolean));
      drawCards(trip, B.handMax);
    }
    if (has(trip, "weather") && setup.weather) trip.weather = find(DENTOME.luck.weather, setup.weather) || null;
    if (setup.startAt > 0) trip.workshop = Math.min(LAST, setup.startAt);
  }

  // ---------- 段位 ----------
  // 選べる段位の数。段位ごとの合格回数（passes）が B.rankUpPasses に届くと、次の段位が開く
  function openRanks(passes) {
    let n = 1;
    while (n < B.ranks.length && (passes[n - 1] || 0) >= B.rankUpPasses[n - 1]) n++;
    return n;
  }

  // ---------- そうび ----------
  // ids（コレクションの品の id）から、そうびの力を持つ品を取り出す
  function equipItems(ids) {
    return (ids || []).map(function (id) {
      const c = DENTOME.crafts.find(function (x) { return x.collection.some(function (i) { return i.id === id; }); });
      const i = c && c.collection.find(function (x) { return x.id === id; });
      return i && i.equip ? { id: id, craft: c.id, name: i.name, effect: i.equip.effect } : null;
    }).filter(Boolean);
  }
  // 今の問題で力を出すそうび（工芸の問題でだけ効くものは、その工芸の問題のときだけ）
  function equipNow(trip) {
    const q = trip.current && trip.current.question;
    return (trip.equip || []).filter(function (e) { return !/^craft/.test(e.effect.type) || (q && q.craft === e.craft); });
  }

  // ---------- コレクション ----------
  function allItems() { return DENTOME.crafts.flatMap(function (c) { return c.collection; }); }
  function ownedGifts(owned) {
    return allItems().filter(function (i) { return owned.includes(i.id); }).map(function (i) { return i.gift; });
  }
  // このお宝やカードは、もう市場に出てよいか（コレクションで開くものは、集めてから）
  function isOpen(trip, d) {
    const locked = allItems().some(function (i) { return i.gift.unlock === d.id; });
    return !locked || trip.gifts.some(function (g) { return g.unlock === d.id; });
  }

  // 旅のあとにもらえるコイン
  function coins(trip) {
    const passed = isExam(trip) && isCleared(trip);
    const cleared = trip.workshop + (isCleared(trip) ? 1 : 0);
    return Math.round(trip.rank.coinRate * (B.coinBase + B.coinPerWorkshop * cleared + (passed ? B.coinPass : 0) +
      Math.round(Math.sqrt(trip.score) * B.coinScoreRate) + trip.extraCoins));
  }

  // ---------- ミニゲーム ----------
  // 工房の1問目の代わりに出す
  function isMini(trip) { return trip.number === 0 && trip.miniAt.includes(trip.workshop); }
  // 緑の帯の真ん中の位置（0〜1）。毎回変わる
  function createMini(trip) {
    const half = B.miniGood.size / 2;
    return { center: 0.2 + half + Math.random() * (0.8 - B.miniGood.size), sweep: B.miniSweep[trip.workshop] };
  }
  // 針の位置 pos（0〜1。時間切れなら null）から結果を決める
  function finishMini(trip, mini, pos) {
    const gap = pos === null ? 1 : Math.abs(pos - mini.center);
    const kind = gap <= B.miniGreat.size / 2 ? "great" : gap <= B.miniGood.size / 2 ? "good" : "miss";
    trip.miniMult = kind === "great" ? B.miniGreat.mult : kind === "good" ? B.miniGood.mult : B.miniMiss;
    return { kind: kind, mult: trip.miniMult };
  }

  // ---------- 工房の進み方 ----------
  function isExam(trip) { return trip.workshop === LAST; }
  // 最後の工房か（短い修行では、親方の試験の前で終わる）
  function isFinal(trip) { return trip.workshop >= trip.lastStage; }
  // 親方の試験に合格したか（段位が開くのは、これだけ）
  function passedExam(trip) { return isExam(trip) && isCleared(trip); }
  // 親方の試験の特別ルール。二重焼（幻）があると消える
  function bossCanceled(trip) {
    return trip.treasures.some(function (t) { return (t.data.effect.cancelBossRules || 0) > 0; });
  }
  function bossRule(trip) { return !trip.exam || bossCanceled(trip) ? {} : trip.exam.rule; }
  function examRule(trip) { return isExam(trip) ? bossRule(trip) : {}; }
  // ノルマ。段位に町ごとのノルマ（quotaByCity）があれば、そちらを使う
  function quota(trip) {
    const byCity = trip.rank.quotaByCity && trip.rank.quotaByCity[trip.cityId];
    return (byCity || trip.rank.quota)[trip.workshop];
  }
  // 工房の問題（ミニゲームもふくめて）を、ぜんぶ出し終えたか
  function workshopDone(trip) {
    return trip.workshopAsked + (trip.miniAt.includes(trip.workshop) ? 1 : 0) >= B.questionsPerWorkshop;
  }
  // 助けの割合：通るのに要る点の、ノルマに対する割合（0 なら必ず通る。書いていなければ 1 = 助けなし）
  //   perfectQuota＝その工房の問題に全問正解したとき、oneMissQuota＝1問だけまちがえたとき（時間切れもまちがえに数える）
  function rateOf(list, trip) { return list && typeof list[trip.workshop] === "number" ? list[trip.workshop] : 1; }
  function perfectRate(trip) { return rateOf(trip.rank.perfectQuota, trip); }
  function oneMissRate(trip) { return rateOf(trip.rank.oneMissQuota, trip); }
  // 工房の問題をぜんぶ出し終えたとき、受けられる助け："perfect"・"oneMiss"・""（ミニゲームは数えない）
  function helpKind(trip) {
    if (trip.workshopAsked === 0 || !workshopDone(trip)) return "";
    const miss = trip.workshopAsked - trip.workshopCorrect;
    return miss === 0 && perfectRate(trip) < 1 ? "perfect" : miss === 1 && oneMissRate(trip) < 1 ? "oneMiss" : "";
  }
  // 通るのに要る点
  function need(trip) {
    const k = helpKind(trip);
    return k ? Math.floor(quota(trip) * (k === "perfect" ? perfectRate(trip) : oneMissRate(trip))) : quota(trip);
  }
  function isCleared(trip) { return trip.workshopScore >= need(trip); }
  // ノルマには届かなかったが、助けで通った："perfect"・"oneMiss"・""
  function clearedByHelp(trip) { return isCleared(trip) && trip.workshopScore < quota(trip) ? helpKind(trip) : ""; }

  function goNextWorkshop(trip) {
    trip.perfectBefore = isPerfect(trip);
    trip.workshop++;
    trip.number = 0;
    trip.workshopScore = 0;
    trip.workshopCorrect = 0;
    trip.workshopAsked = 0;
    trip.miniMult = 1;
    trip.treasures.forEach(function (t) { if (t.data.effect.type === "missGuardPerStage") t.used = 0; });
    if (examRule(trip).reset) resetMult(trip);
  }

  function isPerfect(trip) { return trip.workshopCorrect === trip.workshopAsked; }

  function resetMult(trip) {
    trip.combo = 0;
    trip.treasures.forEach(function (t) { t.stack = 0; });
  }

  // ---------- 問題 ----------
  function nextQuestion(trip) {
    if (trip.answered > 0) drawCards(trip, B.drawPerQuestion);
    const retry = trip.workshopAsked === 0 && retryTarget(trip);
    let q = retry;
    if (retry) {
      trip.retried[retry.id] = true;
    } else {
      // 工房の番号に合う難しさの問題を選ぶ。足りなければ近い難しさから選ぶ
      // 工房を選んで修行しているときは、その工房の工芸の問題だけ。出しきったら、その町のほかの問題、それもなければもう一度
      const level = Math.max(1, trip.rank.levels[trip.workshop] + (trip.levelShift || 0));   // 学年で1段やさしくすることがある
      const fresh = function (x) { return x.city === trip.cityId && !trip.usedIds[x.id]; };
      const pool = [
        DENTOME.questions.filter(function (x) { return fresh(x) && (!trip.craft || x.craft === trip.craft); }),
        DENTOME.questions.filter(fresh),
        DENTOME.questions.filter(function (x) { return x.city === trip.cityId && (!trip.craft || x.craft === trip.craft); })
      ].find(function (list) { return list.length; });
      q = shuffle(pool).sort(function (a, b) {
        return Math.abs(a.level - level) - Math.abs(b.level - level);
      })[0];
      trip.usedIds[q.id] = true;
    }
    const extra = trip.treasures.reduce(function (sec, t) {
      return sec + (t.data.effect.type === "timeAndMult" ? t.data.effect.seconds : 0);
    }, 0) + (trip.equip || []).reduce(function (sec, e) { return sec + (e.effect.type === "time" ? e.effect.seconds : 0); }, 0);
    trip.workshopAsked++;
    trip.current = {
      question: q,
      retry: !!retry,
      choices: shuffle(q.choices.map(function (text, i) { return { text: text, right: i === 0, removed: false }; })),
      limit: (trip.rank.timeLimit[trip.workshop] + extra + (trip.gradeSeconds || 0)) * (examRule(trip).timeRatio || 1),
      baseAdd: 0, mult: 1, repeat: 0, penalty: 1,   // この問題で使ったカードの効果
      cards: []
    };
    return trip.current;
  }

  // 「はんこの補刀」を持っていれば、もう一度出す問題を返す
  function retryTarget(trip) {
    if (!findTreasure(trip, "retryWrong")) return null;
    const m = trip.mistakes.find(function (x) { return !trip.retried[x.question.id]; });
    return m ? m.question : null;
  }

  // ---------- 手札 ----------
  function drawCards(trip, n) {
    for (let i = 0; i < n && trip.hand.length < B.handMax; i++) {
      if (!trip.draw.length) { trip.draw = shuffle(trip.discard); trip.discard = []; }
      if (!trip.draw.length) return;
      trip.hand.push(trip.draw.pop());
    }
  }

  function canUse(trip, card) {
    if (examRule(trip).noCards) return false;
    const e = card.effect;
    if (e.type === "copyLastScore") return trip.lastGained > 0;
    if (e.type === "retriggerTreasures") return trip.treasures.length > 0;
    if (e.type === "removeWrongChoice") return trip.current.choices.filter(function (c) { return !c.removed; }).length > 2;
    return true;
  }

  // 手札の index 番目を使う。点がすぐ入るカードなら、その点を返す
  function useCard(trip, index) {
    const card = trip.hand[index], cur = trip.current, e = card.effect;
    trip.hand.splice(index, 1);
    cur.cards.push(card);
    let gained = 0;
    switch (e.type) {
      case "removeWrongChoice":
        shuffle(cur.choices.filter(function (c) { return !c.right && !c.removed; }))
          .slice(0, e.count).forEach(function (c) { c.removed = true; });
        break;
      case "comboAdd":           trip.combo += e.add; break;
      case "baseAdd":            cur.baseAdd += e.add; break;
      case "timeAdd":            cur.limit += e.seconds; break;
      case "retriggerTreasures": cur.repeat += e.count; break;
      case "questionMult":       cur.mult *= e.mult; break;
      case "riskyMult":          cur.mult *= e.mult; cur.penalty = Math.min(cur.penalty, e.penaltyNextMult); break;
      case "copyLastScore":
        gained = trip.lastGained;
        trip.score += gained; trip.workshopScore += gained;
        break;
      case "redrawHand":
        trip.discard = trip.discard.concat(trip.hand); trip.hand = [];
        drawCards(trip, e.count);
        break;
      case "coinAdd":            trip.extraCoins += e.add; break;
      case "draw":               drawCards(trip, e.count); break;
    }
    trip.discard.push(card);
    return gained;
  }

  // ---------- お宝 ----------
  function findTreasure(trip, type) {
    return trip.treasures.find(function (t) { return t.data.effect.type === type; });
  }
  function countTag(trip, tag) {
    return trip.treasures.filter(function (t) { return t.data.tags.includes(tag); }).length;
  }
  // 1問で何回発動するか（ほかのお宝やカードの力で増える）
  function triggerCount(trip, t) {
    return 1 + (trip.current ? trip.current.repeat : 0) + trip.treasures.filter(function (o) {
      return o !== t && o.data.effect.type === "tagBoost" && t.data.tags.includes(o.data.effect.tag);
    }).length;
  }

  // 倍率に足すお宝。0 なら発動しない
  function treasureAdd(trip, t) {
    const e = t.data.effect;
    switch (e.type) {
      case "tagCountMultAdd":        return e.add * countTag(trip, e.tag);
      case "treasureCountMultAdd":   return e.add * trip.treasures.length;
      case "perfectStageNextMultAdd": return trip.perfectBefore ? e.add : 0;
      case "randomMultGrowPerCorrect": return t.grow;
    }
    return 0;
  }
  // 倍率にかけるお宝。1 なら発動しない
  function treasureMult(trip, t, seconds) {
    const e = t.data.effect, cur = trip.current;
    switch (e.type) {
      case "perStageQuestionMult": return e.values[trip.number];
      case "lateStageMult":        return e.values[trip.workshop];
      case "multPerCorrectStack":  return Math.pow(e.mult, t.stack);
      case "randomMult":           return Math.random() < e.chance ? e.mult : 1;
      case "fastAnswerMult":       return seconds <= e.seconds ? e.mult : 1;
      case "slowAnswerMult":       return cur.limit - seconds <= cur.limit * e.timeRatio ? e.mult : 1;
      case "tagCountMult":         return Math.pow(e.mult, countTag(trip, e.tag));
      case "retryWrong":           return cur.retry ? e.mult : 1;
      case "tagBoost":
      case "timeAndMult":          return e.mult;
    }
    return 1;
  }

  // ---------- 今日の天気 ----------
  // 旅の始まりに1回だけ選ぶ。天気の tag を持つお宝の効果が mult 倍になる
  function chooseWeather(trip) {
    trip.weather = pickWeighted(DENTOME.luck.weather);
    return trip.weather;
  }
  // 数字で強くできない効果（市場の品がふえる・まちがいから守る など）は、天気では変わらない
  const NOT_BOOSTED = ["marketChoicesAdd", "missGuardPerStage", "keepMultOnMiss"];
  // 天気で、このお宝（d はお宝のデータ）の効果が何倍になるか。関係なければ 1
  function weatherBoost(trip, d) {
    const w = trip.weather;
    return w && d.tags.includes(w.tag) && !NOT_BOOSTED.includes(d.effect.type) ? w.mult : 1;
  }
  // 「効果を k 倍」は、お宝が増やす分を k 倍にすること（×2 を 1.5 倍すると ×2.5）
  function boostMult(by, k) { return k === 1 || by === 1 ? by : 1 + (by - 1) * k; }

  // そろっているタグ（いちばん多いもの1つ）。なければ null
  function tagSet(trip) {
    const tags = Array.from(new Set(trip.treasures.flatMap(function (t) { return t.data.tags; })));
    const best = tags.sort(function (a, b) { return countTag(trip, b) - countTag(trip, a); })[0];
    return best && countTag(trip, best) >= B.tagSetCount ? best : null;
  }

  // ---------- 得点 ----------
  // 答える前の基本点と倍率（画面に出しておく数字）
  function basePoint(trip) {
    return B.basePoint[trip.workshop] + trip.runBase + trip.current.baseAdd + trip.treasures.reduce(function (sum, t) {
      const e = t.data.effect;
      return sum + t.bonus + (e.type === "basePerStage" ? e.add * weatherBoost(trip, t.data) * trip.workshop * triggerCount(trip, t) : 0);
    }, 0);
  }
  // 最初の倍率：1 ＋ コレクションの力 ＋ この旅のあいだの力（窯出し・原石）＋ 連続正解
  function startMult(trip, combo) { return 1 + B.collectMult * trip.gifts.length + trip.runMult + B.comboStep * Math.max(0, combo - 1); }
  function preview(trip) {
    const cur = trip.current;
    return { point: basePoint(trip), mult: startMult(trip, trip.combo + 1) * cur.mult * trip.miniMult * trip.nextMult };
  }

  // 1問の得点。steps は、数字がどの順番で増えたか（画面の演出に使う）
  // 足すもの → かけるもの の順に計算する
  function scoreNow(trip, seconds) {
    const cur = trip.current, steps = [];
    const left = Math.max(0, 1 - seconds / cur.limit);
    // 走り駒：決まった秒数より速く正解すると、速さのボーナスが何倍にもなる
    const fast = trip.treasures.find(function (t) { return t.data.effect.type === "speedBonusMult" && seconds <= t.data.effect.seconds; });
    const point = Math.round(basePoint(trip) * (1 + B.speedBonus * left * (fast ? fast.data.effect.mult : 1)));
    let mult = startMult(trip, trip.combo);
    if (trip.combo > 1) steps.push({ kind: "combo", combo: trip.combo, op: "×", by: mult, mult: mult });

    trip.treasures.forEach(function (t, index) {
      const by = treasureAdd(trip, t) * weatherBoost(trip, t.data);
      for (let i = 0; by > 0 && i < triggerCount(trip, t); i++) {
        mult += by;
        steps.push({ kind: "treasure", index: index, op: "+", by: by, mult: mult });
      }
    });
    // そうび（足すもの）
    const worn = equipNow(trip);
    worn.forEach(function (e) {
      if (e.effect.type !== "craftMultAdd" && e.effect.type !== "multAdd") return;
      mult += e.effect.add;
      steps.push({ kind: "equip", name: e.name, op: "+", by: e.effect.add, mult: mult });
    });
    trip.treasures.forEach(function (t, index) {
      for (let i = 0; i < triggerCount(trip, t); i++) {
        const by = boostMult(treasureMult(trip, t, seconds), weatherBoost(trip, t.data));
        if (by === 1) continue;
        mult *= by;
        steps.push({ kind: "treasure", index: index, op: "×", by: by, mult: mult });
      }
    });
    // そうび（かけるもの）
    worn.forEach(function (e) {
      if (e.effect.type !== "craftMult") return;
      mult *= e.effect.mult;
      steps.push({ kind: "equip", name: e.name, op: "×", by: e.effect.mult, mult: mult });
    });
    const set = tagSet(trip);
    if (set) { mult *= B.tagSetMult; steps.push({ kind: "set", tag: set, op: "×", by: B.tagSetMult, mult: mult }); }
    if (trip.miniMult !== 1) { mult *= trip.miniMult; steps.push({ kind: "mini", op: "×", by: trip.miniMult, mult: mult }); }
    if (cur.mult !== 1) { mult *= cur.mult; steps.push({ kind: "card", op: "×", by: cur.mult, mult: mult }); }
    if (trip.nextMult !== 1) { mult *= trip.nextMult; steps.push({ kind: "penalty", op: "×", by: trip.nextMult, mult: mult }); }
    return { point: point, start: startMult(trip, 1), gained: Math.round(point * mult), steps: steps, fast: fast ? trip.treasures.indexOf(fast) : undefined };
  }

  // 答え合わせ。choice は選んだもの（時間切れなら null）、seconds はかかった秒数
  function answer(trip, choice, seconds) {
    const cur = trip.current, correct = !!choice && choice.right;
    let res = { point: 0, gained: 0, steps: [] };
    trip.answered++;

    if (correct) {
      trip.combo++;
      trip.correctCount++;
      trip.workshopCorrect++;
      trip.treasures.forEach(function (t) {
        t.stack++;
        // 青ひび：正解するたびに、倍率に足す数が 0.1〜0.3 のどれかだけ広がる
        const e = t.data.effect;
        if (e.type === "randomMultGrowPerCorrect") t.grow += Math.round((e.min + Math.random() * (e.max - e.min)) * 10) / 10;
      });
      res = scoreNow(trip, seconds);
      trip.nextMult = 1;
      // 沈金：続けて正解するたびに、次の問題から基本点がずっとふえる
      trip.treasures.forEach(function (t, index) {
        const e = t.data.effect;
        if (e.type !== "streakBasePermanent" || ++t.streak < e.streak) return;
        t.streak = 0;
        const add = e.add * triggerCount(trip, t) * weatherBoost(trip, t.data);
        t.bonus += add;
        res.grow = { index: index, add: add };
      });
    } else {
      trip.mistakes.push({ question: cur.question, picked: choice ? choice.text : null });
      const keeper = trip.treasures.find(function (t) { return t.data.effect.type === "missGuardPerStage" && t.used < t.data.effect.count; });
      trip.nextMult = cur.penalty;
      const warm = findTreasure(trip, "keepMultOnMiss");
      if (keeper) {
        keeper.used++;
        res.saved = trip.treasures.indexOf(keeper);   // コンボと倍率を守ったお宝
      } else if (warm) {
        // 二重焼（幻）：コンボは切れるが、重ねた倍率は冷めない（何回でも）
        trip.combo = 0;
        trip.treasures.forEach(function (t) { t.streak = 0; });
        res.kept = trip.treasures.indexOf(warm);
      } else {
        resetMult(trip);
        trip.treasures.forEach(function (t) { t.streak = 0; });
      }
    }

    res.correct = correct;
    trip.score += res.gained;
    trip.workshopScore += res.gained;
    trip.lastGained = res.gained;
    trip.best = Math.max(trip.best, res.gained);
    return res;
  }

  // ---------- 市場 ----------
  // 今から取っても役に立たないお宝は並べない
  function isUseful(trip, d) {
    const toExam = trip.workshop === LAST - 1;
    switch (d.effect.type) {
      case "marketChoicesAdd":        return !toExam;
      case "perfectStageNextMultAdd": return !toExam || isPerfect(trip);
      case "retryWrong":              return trip.mistakes.length > 0;
    }
    return true;
  }

  // 市場に並べるもの。{ type: "treasure" か "card", data }
  // seen は、この市場でもう見た品。なるべく並べない（入れかえたのに同じ品が出ると、がっかりするため）
  function marketOffer(trip, seen) {
    const isNew = function (d) { return !(seen || []).includes(d); };
    const newFirst = function (list) { return shuffle(list).sort(function (a, b) { return isNew(b) - isNew(a); }); };
    const own = trip.treasures.map(function (t) { return t.data; });
    // 浪江町（ボーナスステージ）のお宝は、市場には並ばない
    const pool = DENTOME.treasures.filter(function (d) { return d.city !== "namie" && !own.includes(d) && isOpen(trip, d) && isUseful(trip, d); });
    const normal = newFirst(pool);
    const more = trip.treasures.reduce(function (n, t) {
      return n + (t.data.effect.type === "marketChoicesAdd" ? t.data.effect.add : 0);
    }, 0);
    const cardSlots = has(trip, "cards") ? B.marketCards : 0;           // 手札カードが使えない段位では、お宝だけを並べる
    const list = normal.slice(0, B.marketChoices - cardSlots + more);
    const noCards = trip.workshop === LAST - 1 && bossRule(trip).noCards;   // 次の試験でカードが使えないなら、お宝だけ
    const cards = noCards ? [] : newFirst(DENTOME.cards.filter(function (c) {
      return isOpen(trip, c) && (c.effect.type !== "retriggerTreasures" || trip.treasures.length > 0);
    })).slice(0, cardSlots);
    if (noCards) list.push.apply(list, normal.filter(function (d) { return !list.includes(d); }).slice(0, cardSlots));
    return list.map(function (d) { return { type: "treasure", data: d }; })
      .concat(cards.map(function (d) { return { type: "card", data: d }; }));
  }

  // ---------- 福引き ----------
  // 工房をクリアしたあと、市場の前に回す。正解した数だけ回せる（運が回るのは、正解したあとだけ）
  function fukubikiSpins(trip) { return has(trip, "fukubiki") ? trip.workshopCorrect * DENTOME.luck.fukubiki.spinsPerCorrect : 0; }

  // 1回まわして、出た玉のものを渡す。
  // 返すもの：{ ball: 出た玉, type: "coin" | "card" | "treasure" | "invitation", coins, data, full }
  function spinFukubiki(trip) {
    // 招待状（金の玉）は1回の旅で1枚まで。もう持っていたら、金の玉は入っていないものとして選ぶ
    // コレクションで大堀相馬焼を集めると、金の玉が出やすくなる（goldWeight）
    const more = trip.gifts.reduce(function (n, g) { return n + (g.goldWeight || 0); }, 0);
    const balls = DENTOME.luck.fukubiki.balls.filter(function (b) { return b.prize.type !== "bonusStage" || !trip.invitation; })
      .map(function (b) { return b.prize.type === "bonusStage" && more ? Object.assign({}, b, { weight: b.weight + more }) : b; });
    const ball = pickWeighted(balls), prize = ball.prize;
    if (prize.type === "card" && has(trip, "cards")) {
      const cards = DENTOME.cards.filter(function (c) { return c.city === trip.cityId && isOpen(trip, c); });
      if (cards.length) {
        const card = pick(cards);
        if (trip.hand.length < B.handMax) trip.hand.push(card); else trip.draw.push(card);   // 手札がいっぱいなら、次に引くカードになる
        return { ball: ball, type: "card", data: card };
      }
    }
    if (prize.type === "treasure") {
      const own = trip.treasures.map(function (t) { return t.data; });
      const pool = DENTOME.treasures.filter(function (d) { return d.city === trip.cityId && !own.includes(d) && isOpen(trip, d) && isUseful(trip, d); });
      if (pool.length && trip.treasures.length < B.maxTreasures) {
        const d = pick(pool);
        take(trip, { type: "treasure", data: d });
        return { ball: ball, type: "treasure", data: d };
      }
      // お宝がいっぱいのときは、かわりにコイン（運が悪くても、少しはもらえる）
      trip.extraCoins += B.fukuFullCoins;
      return { ball: ball, type: "coin", coins: B.fukuFullCoins, full: true };
    }
    if (prize.type === "bonusStage") {
      trip.invitation = prize.stage;
      return { ball: ball, type: "invitation", stage: prize.stage };
    }
    const n = prize.type === "coin" ? prize.min + Math.floor(Math.random() * (prize.max - prize.min + 1)) : B.fukuFullCoins;
    trip.extraCoins += n;     // 旅のあとに、ほかのコインといっしょにもらえる
    return { ball: ball, type: "coin", coins: n };
  }

  // ---------- ボーナスステージ（浪江町）----------
  // 出す問題。まだ見ていない問題を先に、やさしい順に（seen は、前の旅までに見た問題の id）
  function namieQuestions(seen) {
    const list = shuffle(DENTOME.questions.filter(function (q) { return q.city === "namie"; }));
    return list.sort(function (a, b) { return seen.includes(a.id) - seen.includes(b.id); })
      .slice(0, B.namieQuestions).sort(function (a, b) { return a.level - b.level; });
  }

  // お宝を渡す。いっぱいなら渡さずに false
  function giveTreasure(trip, d) {
    if (trip.treasures.length >= B.maxTreasures) return false;
    take(trip, { type: "treasure", data: d });
    return true;
  }

  // 窯出し。正解した数（count）だけ器を焼き、器ごとに青ひびの出かたを運で決めて、ものを渡す
  // 返すもの：[{ kiln: 出かた, type: "coin" | "mult" | "treasure", coins, add, data, full }]
  function fireKiln(trip, count) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const k = pickWeighted(DENTOME.luck.kiln), rw = k.reward;
      if (rw.type === "multAddRun") {
        trip.runMult += rw.add;
        out.push({ kiln: k, type: "mult", add: rw.add });
        continue;
      }
      if (rw.type === "treasure") {
        const own = trip.treasures.map(function (t) { return t.data; });
        const pool = rw.ids.map(function (id) { return DENTOME.treasures.find(function (d) { return d.id === id; }); })
          .filter(function (d) { return d && !own.includes(d); });
        const d = pool.length ? pick(pool) : null;
        if (d && giveTreasure(trip, d)) { out.push({ kiln: k, type: "treasure", data: d }); continue; }
        // 持てない（full）・もう全部持っている（all）ときは、かわりにコイン（運が悪くても、少しはもらえる）
        trip.extraCoins += B.fukuFullCoins;
        out.push({ kiln: k, type: "coin", coins: B.fukuFullCoins, full: d ? "full" : "all" });
        continue;
      }
      trip.extraCoins += rw.add;
      out.push({ kiln: k, type: "coin", coins: rw.add });
    }
    return out;
  }

  // 3問とも正解したときの二重焼（幻）。知識で確定できるように、運は使わない
  // 返すもの：{ type: "treasure" | "coin" | "full", data, coins }。"full" のときは、入れかえるお宝を選んでもらう
  function maboroshi(trip) {
    const d = DENTOME.treasures.find(function (x) { return x.rarity === "maboroshi"; });
    if (trip.treasures.some(function (t) { return t.data === d; })) {
      trip.extraCoins += B.nijuyakiCoins;
      return { type: "coin", data: d, coins: B.nijuyakiCoins };
    }
    return giveTreasure(trip, d) ? { type: "treasure", data: d } : { type: "full", data: d };
  }
  // お宝がいっぱいのとき：index 番目のお宝と入れかえる。index が null なら入れかえずにコイン
  function swapTreasure(trip, index, d) {
    if (index === null) { trip.extraCoins += B.nijuyakiCoins; return; }
    trip.treasures.splice(index, 1, { data: d, stack: 0, bonus: 0, streak: 0, used: 0, grow: 0 });
  }

  // ---------- 原石わり（甲府の旅だけ）----------
  // 甲府の工房で問題に全部正解したとき（ミニゲームは数えない）、または親方の試験に合格したときに、原石を1つもらえる。
  // どちらも、ノルマを達成したときだけ（旅が続かないと、石の効果が使えないため）
  function stoneEarned(trip) {
    if (trip.cityId !== "kofu" || !has(trip, "stone") || !isCleared(trip)) return false;
    return isExam(trip) || (trip.workshopAsked > 0 && isPerfect(trip));
  }
  // 原石を割る。中の石を weight の比で選び、ものを渡す
  // 返すもの：{ stone: 石, type: "base" | "mult" | "treasure" | "coin", add, data, coins, full, afterExam }
  function breakStone(trip) {
    const s = pickWeighted(DENTOME.luck.stones), rw = s.reward;
    // 親方の試験のあとは、もう旅が終わる。効果のかわりにコイン（めずらしい石ほど多い）
    if (isExam(trip)) {
      const c = B.stoneExamCoins[Math.min(s.rarity, B.stoneExamCoins.length) - 1];
      trip.extraCoins += c;
      return { stone: s, type: "coin", coins: c, afterExam: true };
    }
    if (rw.type === "baseAddRun") { trip.runBase += rw.add; return { stone: s, type: "base", add: rw.add }; }
    if (rw.type === "multAddRun") { trip.runMult += rw.add; return { stone: s, type: "mult", add: rw.add }; }
    // treasure：甲府のお宝を1つ。持てない・もらえるものがないときは、かわりにコイン
    const own = trip.treasures.map(function (t) { return t.data; });
    const pool = DENTOME.treasures.filter(function (d) { return d.city === trip.cityId && !own.includes(d) && isOpen(trip, d) && isUseful(trip, d); });
    const d = pool.length ? pick(pool) : null;
    if (d && giveTreasure(trip, d)) return { stone: s, type: "treasure", data: d };
    trip.extraCoins += B.fukuFullCoins;
    return { stone: s, type: "coin", coins: B.fukuFullCoins, full: true };
  }

  // コインで品を入れかえる。使うたびに高くなる
  function rerollCost(trip) { return B.rerollCost + B.rerollStep * trip.rerolls; }
  function reroll(trip, seen) { trip.rerolls++; return marketOffer(trip, seen); }

  // このお宝を取ると、タグがそろうか
  function wouldSet(trip, data) {
    return data.tags.find(function (tag) { return countTag(trip, tag) + 1 >= B.tagSetCount; }) || null;
  }

  function take(trip, item) {
    if (item.type === "card") {
      // もらったカードは、すぐ使えるように手札に入れる。いっぱいなら、次に引くカードになる
      for (let i = 0; i < B.cardCopies; i++) {
        if (trip.hand.length < B.handMax) trip.hand.push(item.data); else trip.draw.push(item.data);
      }
    } else if (trip.treasures.length < B.maxTreasures) {
      trip.treasures.push({ data: item.data, stack: 0, bonus: 0, streak: 0, used: 0, grow: 0 });
    }
  }

  return {
    has: has, openRanks: openRanks, applySetup: applySetup, shuffle: shuffle, pickWeighted: pickWeighted, fukubikiSpins: fukubikiSpins, spinFukubiki: spinFukubiki,
    chooseWeather: chooseWeather, weatherBoost: weatherBoost,
    stoneEarned: stoneEarned, breakStone: breakStone,
    bossCanceled: bossCanceled, namieQuestions: namieQuestions, fireKiln: fireKiln, maboroshi: maboroshi, swapTreasure: swapTreasure,
    createTrip: createTrip, nextQuestion: nextQuestion, answer: answer, preview: preview,
    coins: coins, isMini: isMini, createMini: createMini, finishMini: finishMini,
    equipItems: equipItems,
    canUse: canUse, useCard: useCard, quota: quota, isCleared: isCleared, need: need, perfectRate: perfectRate, oneMissRate: oneMissRate, helpKind: helpKind, clearedByHelp: clearedByHelp, isExam: isExam, isFinal: isFinal, passedExam: passedExam,
    goNextWorkshop: goNextWorkshop, marketOffer: marketOffer, rerollCost: rerollCost, reroll: reroll, wouldSet: wouldSet, take: take
  };
})();
