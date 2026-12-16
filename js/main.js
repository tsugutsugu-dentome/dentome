// 全体の流れ：タイトル → 行き先 → 工房と市場 → 結果
(function () {
  const B = DENTOME.balance, E = DENTOME.engine, S = DENTOME.sound, FX = DENTOME.effects;
  const r = DENTOME.text.ruby, num = DENTOME.text.num, multText = DENTOME.text.mult;
  const $ = function (id) { return document.getElementById(id); };
  const screen = $("screen"), place = $("place"), panel = $("panel");
  const TAP_GUARD = 250;   // 画面が変わった直後の、うっかり2度押しを無視する時間（ミリ秒）

  // ---------- 流れの管理 ----------
  // 新しい流れを始めると、前の流れは止まる（旅を途中でやめたときなど）
  let flowId = 0, inTrip = false;
  const STOP = {};
  function run(fn, arg) {
    const id = ++flowId;
    const flow = { alive: function () { return id === flowId; } };
    fn(flow, arg).catch(function (e) { if (e !== STOP) throw e; });
  }

  // 待つ。画面をタップすると早送りできる。早送りされたら true を返す
  function wait(flow, ms) {
    return new Promise(function (done, fail) {
      const start = performance.now();
      const timer = setTimeout(function () { finish(false); }, ms);
      function onTap() { if (performance.now() - start > Math.min(TAP_GUARD, ms / 2)) finish(true); }
      function finish(skipped) {
        clearTimeout(timer);
        screen.removeEventListener("click", onTap);
        if (flow.alive()) done(skipped); else fail(STOP);
      }
      screen.addEventListener("click", onTap);
    });
  }

  // data-pick がついたボタンのどれかが押されるまで待つ
  function waitPick(flow) {
    return new Promise(function (done, fail) {
      const start = performance.now();
      screen.addEventListener("click", function onClick(e) {
        if (!flow.alive()) { screen.removeEventListener("click", onClick); return fail(STOP); }
        const b = e.target.closest("[data-pick]");
        if (!b || performance.now() - start < TAP_GUARD) return;
        screen.removeEventListener("click", onClick);
        done(b);
      });
    });
  }

  function show(html, name) {
    screen.className = "screen " + name;
    screen.innerHTML = html;
    screen.scrollTop = 0;
    screen.style.animation = "none";
    void screen.offsetWidth;      // 画面の切り替えアニメーションを最初からやり直すため
    screen.style.animation = "";
  }

  async function banner(flow, title, sub, kind) {
    const el = document.createElement("div");
    el.className = "banner " + (kind || "");
    el.innerHTML = "<div><h2>" + r(title) + "</h2><p>" + r(sub) + "</p></div>";
    screen.appendChild(el);
    await wait(flow, B.bannerMs);
    el.remove();
  }

  // ---------- タイトル ----------
  async function title(flow) {
    inTrip = false;
    place.innerHTML = "";
    S.bgm("bgmTitle");
    show(
      '<button class="title-tap" data-pick="start" type="button">' +
        '<span class="title-icons">' + DENTOME.treasures.slice(0, 5).map(icon).join("") + "</span>" +
        '<span class="logo">伝toMe</span><span class="logo-yomi">でんとーみー</span>' +
        '<span class="title-sub">' + r("{工芸|こうげい}をめぐる{旅|たび}") + "</span>" +
        '<span class="title-go">タップしてスタート</span>' +
      "</button>", "title");
    await waitPick(flow);
    S.play("start");
    run(choose);
  }

  async function choose(flow) {
    show(
      '<h1 class="heading">' + r("{旅|たび}に{出|で}よう") + "</h1>" +
      '<button class="big main" data-pick="random" type="button">' + r("ランダムに{旅|たび}に{出|で}る") + "</button>" +
      '<button class="big" data-pick="select" type="button">' + r("{行|い}き{先|さき}を{選|えら}ぶ") + "</button>", "choose");
    const b = await waitPick(flow);
    S.play("tap");
    run(b.dataset.pick === "random" ? trip : selectCity, null);
  }

  async function selectCity(flow) {
    show(
      '<h1 class="heading">' + r("{行|い}き{先|さき}を{選|えら}ぶ") + "</h1>" +
      DENTOME.cities.map(function (c) {
        return c.open
          ? '<button class="big" data-pick="' + c.id + '" type="button">' + r(c.name) + "<small>" + r(c.pref) + "</small></button>"
          : '<div class="big closed">' + r(c.name) + "<small>" + r("{準備中|じゅんびちゅう}") + "</small></div>";
      }).join("") +
      '<button class="link" data-pick="back" type="button">もどる</button>', "choose");
    const b = await waitPick(flow);
    S.play("tap");
    if (b.dataset.pick === "back") run(choose); else run(trip, b.dataset.pick);
  }

  // ---------- 旅 ----------
  // cityId が null なら、行き先はランダム
  async function trip(flow, cityId) {
    inTrip = true;
    S.bgm("bgmTrip");
    const open = DENTOME.cities.filter(function (c) { return c.open; });
    const city = DENTOME.cities.find(function (c) { return c.id === cityId; }) ||
      open[Math.floor(Math.random() * open.length)];
    place.innerHTML = "";
    await flyTo(flow, city, !cityId);

    const t = E.createTrip(city.id);
    for (;;) {
      await workshop(flow, t, city);
      if (!E.isCleared(t) || E.isLastWorkshop(t)) break;
      await market(flow, t);
      E.goNextWorkshop(t);
    }
    run(result, { trip: t, cityId: cityId });
  }

  async function flyTo(flow, city, spin) {
    show(
      '<h1 class="heading" id="fly-title">' + r("どこへ{行|い}く？") + "</h1>" +
      '<div class="map">' + DENTOME.cities.map(function (c) {
        return '<div class="pin" id="pin-' + c.id + '" style="left:' + c.x + "%;top:" + c.y + '%"><i></i><b>' + r(c.name) + "</b></div>";
      }).join("") + "</div>", "fly");
    if (spin) {
      // だんだんゆっくりになりながら、地名を順番に光らせる。最後は行き先で止まる
      const hops = 8, n = DENTOME.cities.length, last = DENTOME.cities.indexOf(city);
      for (let i = 0; i < hops; i++) {
        const c = DENTOME.cities[(((last - (hops - 1 - i)) % n) + n) % n];
        light(c);
        S.play("roulette");
        if (await wait(flow, B.rouletteMs * 2 * (i + 1) / (hops * (hops + 1)))) break;
      }
    }
    light(city);
    $("fly-title").innerHTML = r(city.name) + "へ！";
    FX.pop($("fly-title"), 1.2);
    FX.burst($("pin-" + city.id), 24, 7);
    S.play("arrive");
    await wait(flow, B.arriveMs);
  }
  function light(city) {
    document.querySelectorAll(".pin").forEach(function (p) { p.classList.toggle("on", p.id === "pin-" + city.id); });
  }

  // ---------- 工房 ----------
  async function workshop(flow, t, city) {
    show(
      '<div class="quota"><p><span>' + r("{得点|とくてん}") + ' <b id="shop-score">0</b></span><span>ノルマ <b>' + num(E.quota(t)) + '</b></span></p>' +
        '<div class="bar"><i id="quota-bar"></i></div></div>' +
      '<div class="timer"><div class="bar"><i id="time-bar"></i></div><b id="time-num"></b></div>' +
      '<div class="score" id="score"></div>' +
      '<div class="paper" id="paper"></div>' +
      '<div class="choices" id="choices"></div>' +
      '<div class="slots" id="slots">' + slots(t) + "</div>", "shop");
    place.innerHTML = r(city.name);
    clearScore(t);
    await banner(flow, (t.workshop + 1) + "つ{目|め}の{工房|こうぼう}", "ノルマ " + num(E.quota(t)) + "{点|てん}");

    for (t.number = 0; t.number < B.questionsPerWorkshop; t.number++) {
      place.innerHTML = r(city.name) + "<small>" + r("{工房|こうぼう}" + (t.workshop + 1) + "　{問|もん}" + (t.number + 1) + "/" + B.questionsPerWorkshop) + "</small>";
      await question(flow, t);
    }

    if (E.isCleared(t)) {
      S.play("quotaClear");
      FX.burst($("quota-bar"), 40, 10);
      await banner(flow, "ノルマ{達成|たっせい}！", num(t.workshopScore) + "{点|てん}", "win");
    } else {
      S.play("quotaFail");
      await banner(flow, "ノルマに{届|とど}かず…", "あと " + num(E.quota(t) - t.workshopScore) + "{点|てん}", "lose");
    }
  }

  function clearScore(t) {
    $("score").innerHTML =
      '<div class="calc"><span class="point" id="point">' + B.basePoint[t.workshop] + '</span><i>×</i><span class="mult" id="mult">1</span></div>' +
      '<div class="step" id="step">' + (t.combo >= 1 ? t.combo + r("{問|もん}{連続|れんぞく}{正解中|せいかいちゅう}") : "") + "</div>";
  }

  async function question(flow, t) {
    const cur = E.nextQuestion(t);
    clearScore(t);
    $("paper").className = "paper";
    $("paper").innerHTML = "<p>" + r(cur.question.q) + "</p>";
    $("choices").innerHTML = cur.choices.map(function (c, i) {
      return '<button class="choice" data-pick="' + i + '" type="button">' + "<span>" + r(c.text) + "</span></button>";
    }).join("");

    const got = await Promise.race([waitPick(flow), countdown(flow, cur.limit)]);
    const choice = got.button ? null : cur.choices[got.dataset.pick];
    const seconds = clock.stop();
    const before = t.workshopScore;
    const res = E.answer(t, choice, seconds);

    // 押した瞬間に、正解・不正解を見せる
    const buttons = Array.from($("choices").children);
    cur.choices.forEach(function (c, i) {
      buttons[i].removeAttribute("data-pick");
      buttons[i].classList.add(c.right ? "right" : c === choice ? "wrong" : "dim");
    });
    $("paper").className = "paper " + (res.correct ? "ok" : "ng");
    $("paper").innerHTML = "<h3>" + r(res.correct ? "{正解|せいかい}！" : choice ? "おしい！" : "{時間切|じかんぎ}れ") + "</h3><p>" + r(cur.question.explain) + "</p>";

    if (res.correct) {
      S.play("correct");
      FX.pop(buttons[cur.choices.indexOf(choice)], 1.04);
      await scoreShow(flow, t, res, before);
    } else {
      S.play("wrong");
      FX.shake(screen, 5);
      $("score").innerHTML = '<div class="gain zero">0' + r("{点|てん}") + "</div>";
    }
    await wait(flow, B.explainMs);
  }

  // 得点の演出：基本点 → 連続正解 → お宝が1つずつ発動 → 合計がはじける
  async function scoreShow(flow, t, res, before) {
    const pace = Math.min(B.stepMs, (B.scoreAnimMs - 150) / (res.steps.length + 1));
    let fast = false;
    $("point").textContent = num(res.point);
    FX.pop($("point"));
    $("step").innerHTML = "";
    fast = await wait(flow, pace);
    for (let i = 0; i < res.steps.length && !fast; i++) {
      const s = res.steps[i];
      let label;
      if (s.kind === "treasure") {
        const slot = $("slots").children[s.index];
        label = t.treasures[s.index].data.skill;
        slot.classList.remove("fire"); void slot.offsetWidth; slot.classList.add("fire");
        FX.burst(slot, 8 + i * 2, 5 + i);
      } else {
        label = s.kind === "combo" ? s.combo + "{問|もん}{連続|れんぞく}" : DENTOME.tagNames[s.tag] + "そろい";
      }
      S.play("treasure", i);
      $("step").innerHTML = r(label) + " <b>×" + multText(s.by) + "</b>";
      $("mult").textContent = multText(s.mult);
      FX.pop($("mult"), 1.3 + i * 0.08);
      fast = await wait(flow, pace);
    }
    // 点が大きいほど、派手にする
    const big = Math.max(0, Math.log10(res.gained) - 1.5);
    $("score").innerHTML = '<div class="gain" style="--big:' + Math.min(1, big / 3) + '">+' + num(res.gained) + "</div>";
    FX.burst($("score"), Math.round(14 + big * 30), 6 + big * 3);
    if (big > 1) FX.shake($("app"), big * 3);
    S.play("total");
    FX.countUp($("shop-score"), before, t.workshopScore, 350);
    const bar = $("quota-bar");
    bar.style.width = Math.min(100, 100 * t.workshopScore / E.quota(t)) + "%";
    bar.classList.toggle("full", E.isCleared(t));
  }

  // ---------- 制限時間 ----------
  const clock = {
    on: false, seconds: 0,
    stop: function () { this.on = false; return this.seconds; }
  };
  function countdown(flow, limit) {
    return new Promise(function (done) {
      let last = performance.now(), beep = 4;
      clock.on = true; clock.seconds = 0;
      const bar = $("time-bar"), text = $("time-num");
      (function step(now) {
        if (!clock.on || !flow.alive()) return;
        // 設定を開いている間と、ほかのアプリを見ている間は止まる
        if (panel.hidden) clock.seconds += Math.min(0.1, Math.max(0, now - last) / 1000);
        last = now;
        const left = Math.max(0, limit - clock.seconds);
        bar.style.width = 100 * left / limit + "%";
        bar.classList.toggle("hurry", left <= 5);
        text.textContent = Math.ceil(left);
        if (Math.ceil(left) < beep && left > 0) { beep = Math.ceil(left); S.play("tick"); }
        if (left <= 0) return done({ button: "timeout" });
        requestAnimationFrame(step);
      })(last);
    });
  }

  // ---------- 市場 ----------
  function icon(d) { return '<img src="' + d.image + '" alt="">'; }
  function slots(t) {
    let html = "";
    for (let i = 0; i < B.maxTreasures; i++) html += '<div class="slot">' + (t.treasures[i] ? icon(t.treasures[i].data) : "") + "</div>";
    return html;
  }
  function tags(d) {
    return d.tags.map(function (g) { return '<span class="tag">' + r(DENTOME.tagNames[g]) + "</span>"; }).join("");
  }

  async function market(flow, t) {
    S.bgm("bgmMarket");
    place.innerHTML = r(t.workshop + 1 + "つ{目|め}の{工房|こうぼう}のあと");
    const offer = E.marketOffer(t);
    show(
      '<h1 class="heading">' + r("{市場|いちば}") + "<small>" + r("お{宝|たから}を1つ{選|えら}ぼう") + "</small></h1>" +
      '<div class="goods">' + offer.map(function (d, i) {
        const set = E.wouldSet(t, d);
        return '<button class="good" data-pick="' + i + '" type="button">' + icon(d) +
          "<span><b>" + r(d.name) + "</b>" +
          '<em class="skill">' + r("「" + d.skill + "」") + tags(d) + "</em>" +
          '<em class="effect">' + r(d.text) + "</em>" +
          '<em class="trait">' + r(d.trait) + "</em>" +
          (set ? '<em class="set">' + r(DENTOME.tagNames[set] + "そろい！ さらに ×" + B.tagSetMult) + "</em>" : "") +
          "</span></button>";
      }).join("") + "</div>" +
      '<div class="slots" id="slots">' + slots(t) + "</div>", "market");
    const b = await waitPick(flow);
    E.takeTreasure(t, offer[b.dataset.pick]);
    S.play("getItem");
    b.classList.add("taken");
    $("slots").innerHTML = slots(t);
    FX.burst(b.querySelector("img"), 30, 8);
    await wait(flow, 500);
    S.bgm("bgmTrip");
  }

  // ---------- 結果 ----------
  async function result(flow, info) {
    inTrip = false;
    const t = info.trip, clear = E.isCleared(t);
    place.innerHTML = r("{旅|たび}の{結果|けっか}");
    S.bgm(null);
    S.play("result");
    show(
      '<h1 class="heading">' + r(clear ? "{旅|たび}を{達成|たっせい}！" : (t.workshop + 1) + "つ{目|め}の{工房|こうぼう}まで") + "</h1>" +
      '<div class="final"><b id="final">0</b>' + r("{点|てん}") + "</div>" +
      '<p class="facts">' + r("{正解|せいかい} " + t.correctCount + "/" + t.answered + "{問|もん}　{最高|さいこう}の1{問|もん} " + num(t.best) + "{点|てん}") + "</p>" +
      '<div class="slots">' + slots(t) + "</div>" +
      (t.mistakes.length
        ? '<h2 class="sub">' + r("まちがえた{問題|もんだい}のふりかえり") + "</h2>" + t.mistakes.map(review).join("")
        : '<p class="perfect">' + r("{全問|ぜんもん}{正解|せいかい}！ {職人|しょくにん}{級|きゅう}！") + "</p>") +
      '<div class="again"><button class="big main" data-pick="again" type="button">' + r("もう1{回|かい}") + "</button>" +
      '<button class="link" data-pick="title" type="button">タイトルへ</button></div>', "result");
    FX.countUp($("final"), 0, t.score, 800);
    if (clear) FX.burst($("final"), 80, 12);
    const b = await waitPick(flow);
    S.play("tap");
    if (b.dataset.pick === "again") run(trip, info.cityId); else run(title);
  }

  function review(m) {
    const q = m.question;
    return '<div class="review"><p class="q">' + r(q.q) + "</p>" +
      '<p class="you">× ' + (m.picked ? r(m.picked) : r("{時間切|じかんぎ}れ")) + "</p>" +
      '<p class="ans">○ ' + r(q.choices[0]) + "</p>" +
      "<p>" + r(q.detail) + "</p></div>";
  }

  // ---------- 右上のボタン ----------
  $("btn-ruby").addEventListener("click", function () {
    const off = document.body.classList.toggle("no-ruby");
    this.setAttribute("aria-pressed", String(!off));
    S.play("tap");
  });

  $("btn-panel").addEventListener("click", function () { S.play("tap"); openPanel(false); });

  function openPanel(confirmQuit) {
    panel.hidden = false;
    panel.innerHTML = '<div class="sheet">' + (confirmQuit
      ? "<h2>" + r("{旅|たび}をやめる？") + "</h2><p>" + r("ここまでの{得点|とくてん}は{消|き}えます。") + "</p>" +
        '<button class="big main" data-do="close" type="button">' + r("{旅|たび}を{続|つづ}ける") + "</button>" +
        '<button class="big" data-do="quit" type="button">やめる</button>'
      : "<h2>" + r("{設定|せってい}") + "</h2>" +
        '<button class="big" data-do="sound" type="button">' + r("{音|おと}：") + (S.isOn() ? "オン" : "オフ") + "</button>" +
        '<label class="vol">' + r("{音量|おんりょう}") + '<input id="vol" type="range" min="0" max="100" value="' + Math.round(S.volume() * 100) + '"></label>' +
        (inTrip ? '<button class="big" data-do="ask" type="button">' + r("{旅|たび}をやめる") + "</button>" : "") +
        '<button class="big main" data-do="close" type="button">' + r("{閉|と}じる") + "</button>") + "</div>";
    const vol = $("vol");
    if (vol) {
      vol.addEventListener("input", function () { S.setVolume(vol.value / 100); });
      vol.addEventListener("change", function () { S.play("correct"); });
    }
  }

  panel.addEventListener("click", function (e) {
    const b = e.target.closest("[data-do]");
    const act = b ? b.dataset.do : e.target === panel ? "close" : null;
    if (!act) return;
    if (act === "sound") { S.setOn(!S.isOn()); openPanel(false); }
    if (act === "ask") openPanel(true);
    if (act === "close" || act === "quit") panel.hidden = true;
    if (act === "quit") run(title);
    S.play("tap");
  });

  // ---------- 始まり ----------
  document.addEventListener("click", S.unlock, true);                        // 最初のタップで音を使えるようにする
  document.addEventListener("touchstart", function () {}, { passive: true }); // iPhoneで、押した瞬間にボタンを沈ませるため
  run(title);
})();
