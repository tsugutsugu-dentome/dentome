// 旅のルールと得点の計算。画面のことは何も知らない（計算だけをする）。
window.DENTOME = window.DENTOME || {};
DENTOME.engine = (function () {
  const B = DENTOME.balance;

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function createTrip(cityId) {
    return {
      cityId: cityId,
      workshop: 0,            // 今いる工房（0 が1つ目）
      number: 0,              // 工房の中で何問目か（0 が1問目）
      score: 0,               // 旅全体の点
      workshopScore: 0,       // 今の工房の点（ノルマとくらべる）
      combo: 0,               // 続けて正解した数
      best: 0,                // 1問でとった一番高い点
      correctCount: 0,
      answered: 0,
      treasures: [],          // { data: お宝, stack: 積み重なった回数 }
      usedIds: {},            // この旅で出した問題
      mistakes: [],           // まちがえた問題（ふりかえり用）
      current: null
    };
  }

  // 工房の番号に合う難しさの問題を選ぶ。足りなければ近い難しさから選ぶ
  function nextQuestion(trip) {
    const level = trip.workshop + 1;
    const pool = DENTOME.questions.filter(function (q) {
      return q.city === trip.cityId && !trip.usedIds[q.id];
    });
    const q = shuffle(pool).sort(function (a, b) {
      return Math.abs(a.level - level) - Math.abs(b.level - level);
    })[0];
    trip.usedIds[q.id] = true;
    trip.current = {
      question: q,
      choices: shuffle(q.choices.map(function (text, i) { return { text: text, right: i === 0 }; })),
      limit: timeLimit(trip)
    };
    return trip.current;
  }

  function timeLimit(trip) {
    return trip.treasures.reduce(function (sec, t) {
      return sec + (t.data.effect.type === "time" ? t.data.effect.sec : 0);
    }, B.timeLimit[trip.workshop]);
  }

  // お宝1つの倍率。1 なら「今回は発動しない」
  function treasureMult(trip, t, seconds) {
    const e = t.data.effect;
    switch (e.type) {
      case "stack":     return Math.pow(e.mult, t.stack);
      case "fast":      return seconds <= e.sec ? e.mult : 1;
      case "last":      return trip.number === B.questionsPerWorkshop - 1 ? e.mult : 1;
      case "late":      return e.mults[trip.workshop];
      case "combo":     return 1 + e.per * trip.combo;
      case "tagCount":  return Math.pow(e.mult, countTag(trip, e.tag));
      case "time":
      case "retrigger": return e.mult;
    }
    return 1;
  }

  function countTag(trip, tag) {
    return trip.treasures.filter(function (t) { return t.data.tags.includes(tag); }).length;
  }

  // ほかのお宝の力で、もう1回発動するか
  function triggerCount(trip, t) {
    return 1 + trip.treasures.filter(function (o) {
      return o !== t && o.data.effect.type === "retrigger" && t.data.tags.includes(o.data.effect.tag);
    }).length;
  }

  // そろっているタグ（いちばん多いもの1つ）。なければ null
  function tagSet(trip) {
    const tags = Array.from(new Set(trip.treasures.flatMap(function (t) { return t.data.tags; })));
    const best = tags.sort(function (a, b) { return countTag(trip, b) - countTag(trip, a); })[0];
    return best && countTag(trip, best) >= B.tagSetCount ? best : null;
  }

  // 答え合わせ。choice は選んだもの（時間切れなら null）、seconds はかかった秒数
  // steps は、数字がどの順番で増えたか（画面の演出に使う）
  function answer(trip, choice, seconds) {
    const cur = trip.current;
    trip.answered++;
    if (!choice || !choice.right) {
      trip.combo = 0;
      trip.treasures.forEach(function (t) { t.stack = 0; });
      trip.mistakes.push({ question: cur.question, picked: choice ? choice.text : null });
      return { correct: false, gained: 0, steps: [] };
    }

    trip.combo++;
    trip.correctCount++;
    const left = Math.max(0, 1 - seconds / cur.limit);
    const point = Math.round(B.basePoint[trip.workshop] * (1 + B.speedBonus * left));
    let mult = 1;
    const steps = [];

    const comboMult = 1 + B.comboStep * (trip.combo - 1);
    if (comboMult > 1) {
      mult *= comboMult;
      steps.push({ kind: "combo", combo: trip.combo, by: comboMult, mult: mult });
    }
    trip.treasures.forEach(function (t, index) {
      t.stack++;
      const by = treasureMult(trip, t, seconds);
      if (by <= 1) return;
      for (let i = 0; i < triggerCount(trip, t); i++) {
        mult *= by;
        steps.push({ kind: "treasure", index: index, by: by, mult: mult });
      }
    });
    const set = tagSet(trip);
    if (set) {
      mult *= B.tagSetMult;
      steps.push({ kind: "set", tag: set, by: B.tagSetMult, mult: mult });
    }

    const gained = Math.round(point * mult);
    trip.score += gained;
    trip.workshopScore += gained;
    trip.best = Math.max(trip.best, gained);
    return { correct: true, point: point, gained: gained, steps: steps };
  }

  function quota(trip) { return B.quota[trip.workshop]; }
  function isCleared(trip) { return trip.workshopScore >= quota(trip); }
  function isLastWorkshop(trip) { return trip.workshop === B.quota.length - 1; }

  function goNextWorkshop(trip) {
    trip.workshop++;
    trip.number = 0;
    trip.workshopScore = 0;
  }

  // 市場に並べるお宝（まだ持っていないものから）
  function marketOffer(trip) {
    const own = trip.treasures.map(function (t) { return t.data.id; });
    return shuffle(DENTOME.treasures.filter(function (d) { return !own.includes(d.id); }))
      .slice(0, B.marketChoices);
  }

  // このお宝を取ると、タグがそろうか
  function wouldSet(trip, data) {
    return data.tags.find(function (tag) { return countTag(trip, tag) + 1 >= B.tagSetCount; }) || null;
  }

  function takeTreasure(trip, data) {
    if (trip.treasures.length < B.maxTreasures) trip.treasures.push({ data: data, stack: 0 });
  }

  return {
    createTrip: createTrip, nextQuestion: nextQuestion, answer: answer, quota: quota,
    isCleared: isCleared, isLastWorkshop: isLastWorkshop, goNextWorkshop: goNextWorkshop,
    marketOffer: marketOffer, wouldSet: wouldSet, takeTreasure: takeTreasure
  };
})();
