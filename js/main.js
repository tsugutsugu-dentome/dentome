// 全体の流れ：タイトル → 行き先 → 工房と市場 → 親方の試験 → 結果
(function () {
  const B = DENTOME.balance, E = DENTOME.engine, S = DENTOME.sound, FX = DENTOME.effects;
  const SAVE = DENTOME.save, my = SAVE.data;
  const r = DENTOME.text.ruby, num = DENTOME.text.num, multText = DENTOME.text.mult;
  const $ = function (id) { return document.getElementById(id); };
  const screen = $("screen"), place = $("place"), panel = $("panel");
  const E_PASS = "{合格|ごうかく}！";
  // テスト用：URL の最後に ?test をつけると、福引きで金の玉（浪江町への招待状）が必ず出る。
  // 金の玉は1回の旅で1つまでなので、2回目からはふつうの出やすさにもどる
  const TEST = /[?&]test(=|&|$)/.test(location.search);
  if (TEST) DENTOME.luck.fukubiki.balls.forEach(function (b) { if (b.prize.type === "bonusStage") b.weight = 1000000; });

  // ---------- 段位 ----------
  // 段位ができる前から遊んでいた人：今までの合格回数に合わせて段位を開く（1回だけ）
  if (!my.rankMigrated) {
    let left = my.passed;
    B.rankUpPasses.forEach(function (need, i) {
      const n = Math.min(left, need);
      my.rankPasses[i] = Math.max(my.rankPasses[i], n);
      left -= n;
    });
    if (my.best > my.rankBest[1]) my.rankBest[1] = my.best;   // 前の最高記録は、今までと同じ難しさの「職人」の記録にする
    my.rankMigrated = true;
    SAVE.commit();
  }
  // 選べる段位の数（テスト中は全部）
  function openRanks() { return TEST ? B.ranks.length : E.openRanks(my.rankPasses); }
  if (my.rank >= openRanks()) my.rank = 0;

  // ---------- 文字の見え方 ----------
  // 学年に合わせて、文字の見え方・制限時間・問題の難しさを変える（ノルマは変えない）。右上の「もじ」でいつでも変えられる
  // how = "kana"（ひらがなだけ）・"ruby"（漢字にふりがな）・"kanji"（ふりがななし）、big = 読む文字を大きくする
  const GRADES = [
    { id: "low", name: "1・2ねんせい", about: "ひらがなだけ・おおきい もじ", how: "kana", big: true },
    { id: "mid", name: "3・4ねんせい", about: "ふりがな・おおきい もじ", how: "ruby", big: true },
    { id: "high", name: "5・6ねんせい", about: "かんじに ふりがな", how: "ruby" },
    { id: "jh", name: "ちゅうがくせい いじょう", about: "ふりがな なし", how: "kanji" }
  ];
  const GRADE_SAMPLE = "{伝統|でんとう}{工芸|こうげい}をめぐる{旅|たび}";    // 選ぶ画面の見本
  function gradeOf(id) { return GRADES.find(function (g) { return g.id === id; }) || GRADES[2]; }   // まだ選んでいないときは、5・6年生（今までと同じ見え方）
  // 文字の見え方ができる前から遊んでいた人には聞かずに、今までと同じ見え方にする（ふりがなをオフにしていたら中学生）
  if (!my.grade && my.trips > 0) { my.grade = my.ruby ? "high" : "jh"; SAVE.commit(); }
  function applyGrade() {
    const g = gradeOf(my.grade);
    document.body.classList.toggle("kana", g.how === "kana");
    document.body.classList.toggle("no-ruby", g.how === "kanji");
    document.body.classList.toggle("big-text", !!g.big);
    my.ruby = g.how !== "kanji";
  }
  // 学年で制限時間に足す秒数（data/balance.js の gradeTime）
  function gradeSeconds() { return (B.gradeTime || {})[gradeOf(my.grade).id] || 0; }
  function setGrade(id) {
    my.grade = gradeOf(id).id;
    SAVE.commit();
    applyGrade();
  }
  // 学年の説明。「・」のところでだけ行が変わるようにする（「も／じ」のような切れ方をふせぐ）。制限時間をのばす学年は、それも書く
  function gradeAbout(g) {
    const sec = (B.gradeTime || {})[g.id], easy = ((B.gradeLevel || {})[g.id] || 0) < 0;
    return g.about.split("・").concat(sec ? ["じかん ＋" + sec + "びょう"] : [], easy ? ["もんだい やさしめ"] : [])
      .map(function (s, i, a) { return '<span class="nw">' + s + (i < a.length - 1 ? "・" : "") + "</span>"; }).join("<wbr>");
  }
  // 学年のボタン。それぞれの見え方で見本を出す。attr は押したときの印（data-pick など）
  function gradeChoices(attr) {
    return '<div class="grades">' + GRADES.map(function (g) {
      return '<button class="grade' + (g.big ? " big-text" : "") + (g.id === my.grade ? " on" : "") + '" ' + attr + '="' + g.id + '" type="button" aria-pressed="' + (g.id === my.grade) + '">' +
        "<b>" + g.name + "</b><small>" + gradeAbout(g) + "</small>" +
        '<span class="grade-sample">' + DENTOME.text.fixed(GRADE_SAMPLE, g.how) + "</span></button>";
    }).join("") + "</div>";
  }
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

  // 画面のどこかをタップするまで待つ
  function waitTap(flow) {
    return new Promise(function (done, fail) {
      const start = performance.now();
      screen.addEventListener("click", function onTap() {
        if (performance.now() - start < TAP_GUARD) return;
        screen.removeEventListener("click", onTap);
        if (flow.alive()) done(); else fail(STOP);
      });
    });
  }

  function show(html, name) {
    screen.className = "screen " + name;
    $("app").classList.toggle("wide", /(^| )(home|wide)( |$)/.test(name));     // 横向きの iPad では、ホーム・町・工房の画面だけ広く使う
    screen.innerHTML = html;
    screen.scrollTop = 0;
    screen.style.animation = "none";
    void screen.offsetWidth;      // 画面の切り替えアニメーションを最初からやり直すため
    screen.style.animation = "";
  }

  // sub は1行の文字か、[1行目, 小さい行, 小さい行…]。stamp は "win" のときのはんこの字（省くと 合格・達成）
  async function banner(flow, title, sub, kind, ms, stamp) {
    const door = !kind || kind === "master";      // 工房と試験の始まりは、ふすまが閉まって開く
    const el = document.createElement("div");
    const subs = [].concat(sub);
    el.className = "banner " + (kind || "") + (door ? " door" : "");
    el.innerHTML = (door ? '<i class="leaf"></i><i class="leaf right"></i>' : "") +
      "<div><h2>" + r(title) + "</h2><p>" + r(subs[0]) + "</p>" + subs.slice(1).filter(Boolean).map(function (n) { return '<p class="note">' + r(n) + "</p>"; }).join("") +
      (kind === "win" ? '<span class="stamp" aria-hidden="true">' + (stamp || (E_PASS === title ? "合格" : "達成")) + "</span>" : "") + "</div>";
    screen.appendChild(el);
    await wait(flow, ms || B.bannerMs);
    if (!door) return el.remove();
    el.classList.add("open");                     // 開く間に、次の問題はもう始まっている
    setTimeout(function () { el.remove(); }, 300);
  }

  // ---------- テスト用：持ち物と始め方（?test のときだけ）----------
  // 旅の最初から持っているお宝・山札のカード・今日の天気・はじめる工房を、自分で決めて試せる。
  // 決めた内容はこのブラウザに残る（ゲームの記録とは別。?reset では消えない。この画面の「ぜんぶ元にもどす」で消す）
  const SETUP_KEY = "dentome-test-setup";
  const START_NAMES = ["{工房|こうぼう}1", "{工房|こうぼう}2", "{工房|こうぼう}3", "{親方|おやかた}の{試験|しけん}"];
  const setup = { treasures: [], deck: [], weather: "", startAt: 0 };
  try { Object.assign(setup, JSON.parse(localStorage.getItem(SETUP_KEY)) || {}); } catch (e) { /* 最初の状態のまま */ }
  function saveSetup() { try { localStorage.setItem(SETUP_KEY, JSON.stringify(setup)); } catch (e) { /* 保存できなくても試せる */ } }
  function setupUsed() { return !!(setup.treasures.length || setup.deck.length || setup.weather || setup.startAt); }
  function setupSummary() {
    if (!setupUsed()) return "まだ{決|き}めていない（ふだんどおり）";
    const w = DENTOME.luck.weather.find(function (x) { return x.id === setup.weather; });
    return [setup.treasures.length ? "お{宝|たから}" + setup.treasures.length : "",
      setup.deck.length ? "カード" + setup.deck.length + "{枚|まい}" : "",
      w ? w.name : "", setup.startAt ? START_NAMES[setup.startAt] + "から" : ""].filter(Boolean).join("・");
  }

  async function testSetup(flow) {
    place.innerHTML = r("テスト") + "<small>" + r("{持|も}ち{物|もの}と{始|はじ}め{方|かた}") + "</small>";
    screen.className = "screen test-setup";
    screen.scrollTop = 0;
    for (;;) {
      paintSetup();
      const b = await waitPick(flow);
      const kind = b.dataset.pick.split(":")[0], id = b.dataset.pick.slice(kind.length + 1);
      if (kind === "done") { S.play("tap"); return run(choose); }
      if (kind === "clear") { setup.treasures = []; setup.deck = []; setup.weather = ""; setup.startAt = 0; }
      if (kind === "t") {
        const i = setup.treasures.indexOf(id);
        if (i >= 0) setup.treasures.splice(i, 1);
        else if (setup.treasures.length < B.maxTreasures) setup.treasures.push(id);
        else { FX.shake(b, 4); continue; }        // お宝は5つまで
      }
      if (kind === "c") { const i = setup.deck.indexOf(id); if (i >= 0) setup.deck.splice(i, 1); else setup.deck.push(id); }
      if (kind === "w") setup.weather = id;
      if (kind === "s") setup.startAt = Number(id);
      S.play("tap");
      saveSetup();
    }
  }
  function paintSetup() {
    const top = screen.scrollTop;
    const tile = function (kind, d, on) {
      return '<button class="ts-item' + (on ? " on" : "") + '" data-pick="' + kind + ":" + d.id + '" type="button">' + icon(d) + "<span>" + r(d.name) + "</span></button>";
    };
    const seg = function (kind, items, now) {
      return '<div class="ts-seg">' + items.map(function (x) {
        return '<button class="ts-opt' + (String(x[0]) === String(now) ? " on" : "") + '" data-pick="' + kind + ":" + x[0] + '" type="button">' + r(x[1]) + "</button>";
      }).join("") + "</div>";
    };
    screen.innerHTML =
      '<h1 class="heading">' + r("{持|も}ち{物|もの}と{始|はじ}め{方|かた}") + "<small>" + r("?test のときだけ。{決|き}めた{内容|ないよう}は、このブラウザに{残|のこ}ります") + "</small></h1>" +
      '<section class="ts"><h2><span>' + r("お{宝|たから}（{最初|さいしょ}から{持|も}っている）") + "</span><b>" + setup.treasures.length + "/" + B.maxTreasures + "</b></h2>" +
        '<div class="ts-grid">' + DENTOME.treasures.map(function (d) { return tile("t", d, setup.treasures.includes(d.id)); }).join("") + "</div></section>" +
      '<section class="ts"><h2><span>' + r("{手札|てふだ}カード（{最初|さいしょ}の{山札|やまふだ}）") + "</span><b>" + setup.deck.length + r("{枚|まい}") + "</b></h2>" +
        '<p class="ts-note">' + r("{職人|しょくにん}・{名人|めいじん}のとき。{選|えら}ばないと、ふだんの{山札|やまふだ}") + "</p>" +
        '<div class="ts-grid">' + DENTOME.cards.map(function (d) { return tile("c", d, setup.deck.includes(d.id)); }).join("") + "</div></section>" +
      '<section class="ts"><h2><span>' + r("{今日|きょう}の{天気|てんき}") + "</span></h2>" + '<p class="ts-note">' + r("{名人|めいじん}のとき") + "</p>" +
        seg("w", [["", "おまかせ"]].concat(DENTOME.luck.weather.map(function (w) { return [w.id, w.name]; })), setup.weather) + "</section>" +
      '<section class="ts"><h2><span>' + r("はじめる{工房|こうぼう}") + "</span></h2>" + seg("s", START_NAMES.map(function (n, i) { return [i, n]; }), setup.startAt) + "</section>" +
      '<button class="big main" data-pick="done" type="button">' + r("{決定|けってい}してもどる") + "</button>" +
      '<button class="link" data-pick="clear" type="button">' + r("ぜんぶ{元|もと}にもどす") + "</button>";
    screen.scrollTop = top;
  }

  // ---------- タイトル ----------
  let resetShown = false;     // ?reset で記録を消したお知らせは、最初のタイトルで1回だけ出す
  async function title(flow) {
    inTrip = false;
    setWeather(null);
    place.innerHTML = "";
    S.bgm("bgmTitle");
    show(
      '<button class="title-tap" data-pick="start" type="button">' +
        '<span class="title-icons">' + ["t-shikki-kasane", "t-inden-urushi", "t-megane-titan", "t-crystal-kenma", "t-grape-1300"].map(function (id) {
          return icon(DENTOME.treasures.find(function (d) { return d.id === id; }));
        }).join("") + "</span>" +
        '<span class="logo">伝toMe</span><span class="logo-yomi">でんとーみー</span>' +
        '<span class="title-sub">' + r("{工芸|こうげい}をめぐる{旅|たび}") + "</span>" +
        (TEST ? '<span class="test-mode">' + r("テスト{中|ちゅう}：{福引|ふくび}きで{金|きん}の{玉|たま}が{必|かなら}ず{出|で}る") + "</span>" : "") +
        (SAVE.wasReset && !resetShown ? '<span class="test-mode">' + r("{記録|きろく}をぜんぶ{消|け}しました") + "</span>" : "") +
        '<span class="title-go">タップしてスタート</span>' +
      "</button>", "title");
    resetShown = true;
    await waitPick(flow);
    S.play("start");
    run(my.grade ? choose : gradeFirst);
  }

  // はじめて遊ぶ人に、1回だけ学年を聞く。だれでも読めるように、ひらがなだけで書く
  async function gradeFirst(flow) {
    place.innerHTML = "";
    show('<h1 class="heading">なんねんせい？<small>もじの みえかたを えらんでね</small></h1>' +
      gradeChoices("data-pick") +
      '<p class="grade-note">あとから みぎうえの「もじ」で かえられるよ</p>', "choose grade-first");
    const b = await waitPick(flow);
    S.play("tap");
    setGrade(b.dataset.pick);
    run(choose);
  }

  // ホーム（旅に出よう）：地図の町をタップするか、ボタンで旅に出る
  async function choose(flow) {
    place.innerHTML = "";
    S.bgm("bgmTitle");
    const open = openRanks(), rank = B.ranks[my.rank];
    show(
      '<div class="home-search"><label class="search-box"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/></svg>' +
        '<input id="search" type="search" placeholder="まち・こうぼう・しなものを さがす" autocomplete="off" enterkeyhint="search" aria-label="さがす"></label>' +
        '<div class="search-results" id="search-results"></div></div>' +
      '<div class="home-map">' + mapHtml(true) + charaHtml("home-chara") +
        '<p class="tap-hint">' + r("{町|まち}をタップしても{行|い}けるよ") + "</p></div>" +
      '<div class="home-side">' +
      '<h1 class="heading">' + r("{旅|たび}に{出|で}よう") + "</h1>" +
      // 段位を選ぶ。まだ開いていない段位は、開く条件を出す
      '<div class="ranks">' + B.ranks.map(function (k, i) {
        if (i >= open) {
          const left = B.rankUpPasses[i - 1] - (my.rankPasses[i - 1] || 0);
          return '<div class="rank locked"><b>' + r(k.name) + "</b><small>" + r(B.ranks[i - 1].name + "で") + "</small><small>" + r("{合格|ごうかく}あと" + left + "{回|かい}") + "</small></div>";
        }
        return '<button class="rank' + (i === my.rank ? " on" : "") + '" data-pick="rank-' + i + '" type="button"><b>' + r(k.name) + "</b>" +
          "<small>" + r("{最高|さいこう} " + num(my.rankBest[i] || 0)) + "</small></button>";
      }).join("") + "</div>" +
      '<p class="rank-about">' + r(rank.about) + (rank.perfectNote ? '<small class="perfect-note">' + r(rank.perfectNote) + "</small>" : "") + "</p>" +
      '<div class="home-btns">' +
      '<button class="big main" data-pick="random" type="button">' + r("ランダムに{旅|たび}に{出|で}る") + "</button>" +
      '<button class="big" data-pick="select" type="button">' + r("{行|い}き{先|さき}を{選|えら}ぶ") + "</button>" +
      '<button class="big green" data-pick="collection" type="button">コレクション' + (canCollect() ? '<span class="new">' + r("{集|あつ}められるよ") + "</span>" : "") + "</button>" +
      '<button class="big cream" data-pick="equip" type="button">' + r("マイキャラ・そうび") + "<small>" + r("そうび " + activeEquip().length + "/" + equipSlots()) + "</small></button>" +
      '<button class="big purple" data-pick="zukan" type="button">' + r("{詳|くわ}しく{伝統|でんとう}{工芸|こうげい}を{調|しら}べる") + "</button>" +
      (TEST ? '<button class="big test-btn" data-pick="setup" type="button">' + r("テスト：{持|も}ち{物|もの}と{始|はじ}め{方|かた}") + "<small>" + r(setupSummary()) + "</small></button>" : "") +
      "</div>" +
      (my.trips ? '<p class="record">' + coinTag(my.coins) + "</p>" : "") +
      "</div>", "choose home");
    // 文字を入れるたびに、見つかったものを出す
    const box = $("search");
    box.addEventListener("input", function () { $("search-results").innerHTML = searchHtml(box.value); });
    const b = await waitPick(flow);
    S.play("tap");
    if (b.dataset.pick === "setup") return run(testSetup);
    if (b.dataset.pick === "zukan") return run(zukan);
    if (b.dataset.pick === "equip") return run(equipScreen);
    if (b.dataset.pick.startsWith("go-")) return goFound(b.dataset.pick);
    if (b.dataset.pick.startsWith("city-")) return run(cityScreen, b.dataset.pick.slice(5));
    if (b.dataset.pick.startsWith("rank-")) {
      my.rank = Number(b.dataset.pick.slice(5));
      SAVE.commit();
      return run(choose);
    }
    run({ random: trip, select: selectCity, collection: collection }[b.dataset.pick], null);
  }

  async function selectCity(flow) {
    show(
      '<h1 class="heading">' + r("{行|い}き{先|さき}を{選|えら}ぶ") + "</h1>" +
      DENTOME.cities.filter(function (c) { return !c.bonus; }).map(function (c) {
        return c.open
          ? '<button class="big" data-pick="' + c.id + '" type="button">' + r(c.name) + "<small>" + r(c.pref) + "</small></button>"
          : '<div class="big closed">' + r(c.name) + "<small>" + r("{準備中|じゅんびちゅう}") + "</small></div>";
      }).join("") +
      '<button class="link" data-pick="back" type="button">もどる</button>', "choose");
    const b = await waitPick(flow);
    S.play("tap");
    if (b.dataset.pick === "back") run(choose); else run(cityScreen, b.dataset.pick);
  }

  // ---------- マイキャラ・そうび ----------
  // コレクションで集めた品物を、キャラの頭・顔・首・手などにそうびする。そうびした品の工芸の問題で点数がアップ
  function itemInfo(id) {
    const craft = DENTOME.crafts.find(function (c) { return c.collection.some(function (i) { return i.id === id; }); });
    return craft ? { craft: craft, item: craft.collection.find(function (i) { return i.id === id; }) } : null;
  }
  function allOwned() { return DENTOME.crafts.every(function (c) { return c.collection.every(function (i) { return my.owned.includes(i.id); }); }); }
  // そうびできる数：はじめ1。段位が開くたびに+1。コレクションを全部集めると+1
  function equipSlots() {
    const k = B.equipSlots;
    return k.base + (openRanks() - 1) * k.perRank + (allOwned() ? k.allCollected : 0);
  }
  // 今そうびしているもの（持っている品だけ・同じ場所には1つ・できる数まで）
  function activeEquip() {
    const used = {};
    return (my.equip || []).filter(function (id) {
      const x = itemInfo(id);
      if (!x || !x.item.equip || !my.owned.includes(id) || used[x.item.equip.part]) return false;
      used[x.item.equip.part] = true;
      return true;
    }).slice(0, equipSlots());
  }
  function equipText(i, craft) {
    const e = i.equip.effect;
    return e.type === "craftMultAdd" ? craft.name + "の{問題|もんだい}で {倍率|ばいりつ}+" + e.add
      : e.type === "craftMult" ? craft.name + "の{問題|もんだい}で {点数|てんすう}×" + e.mult
      : e.type === "multAdd" ? "どの{問題|もんだい}でも {倍率|ばいりつ}+" + e.add
      : "{制限時間|せいげんじかん}+" + e.seconds + "{秒|びょう}";
  }
  // キャラの絵と、そうびした品物。キャラの絵が届くまでは、仮の絵（かんたんな形）を出す
  function charaHtml(cls) {
    const look = DENTOME.equipLook, who = my.chara === "girl" ? "girl" : "boy";
    const items = activeEquip().map(function (id) {
      const x = itemInfo(id), part = x.item.equip.part;
      const p = Object.assign({}, look.parts[part], (look.chara[who] || {})[part] || {});
      return '<img class="eq-on' + (p.back ? " back" : "") + (look.flip.includes(id) ? " flip" : "") + '" src="' + attr(x.item.image) + '" alt="" style="left:' + p.x + "%;top:" + p.y + "%;width:" + p.w + '%">';
    }).join("");
    return '<div class="chara-box ' + (cls || "") + ' ' + who + '">' +
      '<img class="chara-img" src="assets/chara-' + who + '.png" alt="" onload="this.parentNode.classList.add(\'art\')" onerror="this.remove()">' +
      charaPlaceholder(who) + items + "</div>";
  }
  function charaPlaceholder(who) {
    const cloth = who === "girl" ? "#6fbf73" : "#1f3f78", hair = who === "girl" ? "#8a5a2b" : "#2a2018";
    return '<svg class="chara-ph" viewBox="0 0 100 150" aria-hidden="true">' +
      '<rect x="38" y="100" width="9" height="40" rx="4" fill="#3b3b4f"/><rect x="53" y="100" width="9" height="40" rx="4" fill="#3b3b4f"/>' +
      '<ellipse cx="42" cy="141" rx="8" ry="4" fill="#fff"/><ellipse cx="58" cy="141" rx="8" ry="4" fill="#fff"/>' +
      '<rect x="16" y="44" width="12" height="40" rx="6" fill="' + cloth + '"/><rect x="72" y="44" width="12" height="40" rx="6" fill="' + cloth + '"/>' +
      '<circle cx="22" cy="86" r="6" fill="#f5d6b8"/><circle cx="78" cy="86" r="6" fill="#f5d6b8"/>' +
      '<rect x="29" y="38" width="42" height="68" rx="13" fill="' + cloth + '"/><path d="M42 38 L50 56 L58 38 Z" fill="#fff"/>' +
      '<circle cx="50" cy="24" r="15" fill="#f5d6b8"/>' +
      (who === "girl" ? '<path d="M35 22 Q50 2 65 22 Q60 12 50 12 Q40 12 35 22 Z" fill="' + hair + '"/><circle cx="70" cy="18" r="6" fill="' + hair + '"/>'
        : '<path d="M35 22 Q50 4 65 22 Q58 14 50 14 Q42 14 35 22 Z" fill="' + hair + '"/>') +
      '<circle cx="44" cy="26" r="1.8" fill="#2a2018"/><circle cx="56" cy="26" r="1.8" fill="#2a2018"/>' +
      '<path d="M45 31 Q50 35 55 31" stroke="#2a2018" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';
  }

  async function equipScreen(flow) {
    S.bgm("bgmTitle");
    place.innerHTML = r("マイキャラ・そうび");
    show(
      '<h1 class="heading">' + r("マイキャラ・そうび") + "<small>" + r("そうびした{品物|しなもの}の{工芸|こうげい}の{問題|もんだい}で、{点数|てんすう}がアップ！") + "</small></h1>" +
      '<div class="eq-wrap" id="eq-wrap"></div>' +
      '<button class="big green" data-pick="collection" type="button">' + r("コレクションで{品物|しなもの}を{集|あつ}める") + "</button>" +
      '<button class="link" data-pick="back" type="button">もどる</button>', "choose equip-screen wide");
    paintEquip("");
    // 品物とキャラのボタンは、続けて何回押してもよいように、ほかのボタンとは別に受けつける
    $("eq-wrap").addEventListener("click", function (e) {
      const c = e.target.closest("[data-chara]"), b = e.target.closest("[data-eq]");
      if (c) { my.chara = c.dataset.chara; SAVE.commit(); S.play("tap"); return paintEquip(""); }
      if (!b) return;
      const id = b.dataset.eq, now = activeEquip(), part = itemInfo(id).item.equip.part;
      let msg = "";
      if (now.includes(id)) {
        my.equip = now.filter(function (x) { return x !== id; });
      } else {
        const same = now.find(function (x) { return itemInfo(x).item.equip.part === part; });
        if (same) my.equip = now.map(function (x) { return x === same ? id : x; });      // 同じ場所のものと入れかえ
        else if (now.length < equipSlots()) my.equip = now.concat(id);
        else msg = "つけられるのは " + equipSlots() + "こまで。どれかをはずしてね";
      }
      SAVE.commit();
      S.play(msg ? "wrong" : "collect");
      paintEquip(msg);
    });
    const b = await waitPick(flow);
    S.play("tap");
    run(b.dataset.pick === "collection" ? collection : choose);
  }
  function paintEquip(msg) {
    const wrap = $("eq-wrap"), top = screen.scrollTop, now = activeEquip(), k = B.equipSlots, open = openRanks();
    const how = [
      ["{最初|さいしょ}から", true, k.base],
      ["{職人|しょくにん}の{段位|だんい}がひらく", open >= 2, k.perRank],
      ["{名人|めいじん}の{段位|だんい}がひらく", open >= 3, k.perRank],
      ["コレクションを{全部|ぜんぶ}{集|あつ}める", allOwned(), k.allCollected]
    ];
    wrap.innerHTML =
      '<div class="eq-stage">' + charaHtml("eq-chara") +
        '<div class="eq-side">' +
          '<div class="eq-pick">' + ["boy", "girl"].map(function (w) {
            return '<button class="eq-who' + ((my.chara === "girl" ? "girl" : "boy") === w ? " on" : "") + '" data-chara="' + w + '" type="button">' + r(DENTOME.equipLook.names[w]) + "</button>";
          }).join("") + "</div>" +
          '<p class="eq-slots">' + r("そうびできる{数|かず}") + " <b>" + now.length + " / " + equipSlots() + "</b></p>" +
          '<ul class="eq-how">' + how.map(function (h) { return '<li class="' + (h[1] ? "done" : "") + '">' + r(h[0]) + " <b>+" + h[2] + "</b></li>"; }).join("") + "</ul>" +
          '<p class="eq-msg" role="status">' + (msg ? r(msg) : "") + "</p>" +
        "</div></div>" +
      DENTOME.crafts.filter(isVisible).map(function (c) {
        return '<section class="eq-craft"><h2>' + r(c.name) + '</h2><div class="eq-items">' + c.collection.map(function (i) {
          const have = my.owned.includes(i.id), on = now.includes(i.id), part = DENTOME.equipLook.parts[i.equip.part].name;
          return have
            ? '<button class="eq-item' + (on ? " on" : "") + '" data-eq="' + i.id + '" type="button" aria-pressed="' + on + '"><img src="' + attr(i.image) + '" alt=""><b>' + r(i.name) + "</b>" +
              "<small>" + r(part + "・" + equipText(i, c)) + "</small><em>" + r(on ? "つけている" : "つける") + "</em></button>"
            : '<div class="eq-item locked"><img src="' + attr(i.image) + '" alt=""><b>' + r(i.name) + "</b><small>" + r(part + "・" + equipText(i, c)) + "</small><em>" + r("まだ{持|も}っていない") + "</em></div>";
        }).join("") + "</div></section>";
      }).join("");
    screen.scrollTop = top;
  }

  // ---------- 検索と図鑑 ----------
  // 検索：地名・工房名・工芸の名前・品物（コレクション）の名前を、漢字でもひらがなでもさがせる
  function plainText(s, how) { return DENTOME.text.fixed(s, how).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">"); }
  function norm(s) {
    return String(s).toLowerCase().replace(/[\u30a1-\u30f6]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); }).replace(/[\s・　「」（）()]/g, "");
  }
  function cityName(id) { const c = DENTOME.cities.find(function (x) { return x.id === id; }); return c ? c.name : ""; }
  function searchIndex() {
    const list = [];
    const add = function (kind, label, sub, pick, keys) {
      list.push({ kind: kind, label: label, sub: sub, pick: pick, terms: keys.flatMap(function (k) { return [norm(plainText(k, "kanji")), norm(plainText(k, "kana"))]; }) });
    };
    DENTOME.cities.forEach(function (c) { if (!c.bonus || my.namieVisited) add("{町|まち}", c.name, c.pref, "go-city-" + c.id, [c.name, c.pref]); });
    workshopsOf(null).forEach(function (w) { add("{工房|こうぼう}", w.name, cityName(w.city), "go-ws-" + w.id, [w.name]); });
    DENTOME.crafts.forEach(function (c) {
      if (!isVisible(c)) return;
      add("{工芸|こうげい}", c.name, cityName(c.city), "go-craft-" + c.id, [c.name]);
      c.collection.forEach(function (i) { add("{品物|しなもの}", i.name, c.name, "go-item-" + i.id, [i.name]); });
    });
    return list;
  }
  function searchHtml(q) {
    const n = norm(q);
    if (!n) return "";
    const hits = searchIndex().filter(function (x) { return x.terms.some(function (t) { return t.includes(n); }); }).slice(0, 8);
    if (!hits.length) return '<p class="search-none">' + r("{見|み}つからなかったよ。ひらがなでもさがせるよ") + "</p>";
    return hits.map(function (x) {
      return '<button class="search-hit" data-pick="' + x.pick + '" type="button"><small>' + r(x.kind) + "</small><b>" + r(x.label) + "</b><span>" + r(x.sub) + "</span></button>";
    }).join("");
  }
  // 検索で選んだものへ行く
  function goFound(pick) {
    const m = /^go-(city|ws|craft|item)-(.+)$/.exec(pick);
    if (!m) return run(choose);
    if (m[1] === "city") return workshopsOf(m[2]).length ? run(cityScreen, m[2]) : run(cityInfo, { cityId: m[2], back: "home" });
    if (m[1] === "ws") return run(workshopScreen, m[2]);
    if (m[1] === "craft") return run(craftPage, { craftId: m[2], back: "home" });
    run(collection, m[2]);
  }
  // もどる先：home・zukan・city-〇〇（町の画面）・cityinfo-〇〇（町のこと）
  function goBack(back) {
    if (back === "zukan") return run(zukan);
    if (/^city-/.test(back)) return run(cityScreen, back.slice(5));
    if (/^cityinfo-/.test(back)) return run(cityInfo, { cityId: back.slice(9), back: "zukan" });
    run(choose);
  }

  // 図鑑：町ごとに、伝統工芸を並べる（浪江町は、行ったことがあるときだけ）
  async function zukan(flow) {
    S.bgm("bgmTitle");
    place.innerHTML = r("{伝統|でんとう}{工芸|こうげい}{図鑑|ずかん}");
    show(
      '<h1 class="heading">' + r("{伝統|でんとう}{工芸|こうげい}{図鑑|ずかん}") + "<small>" + r("{調|しら}べたい{工芸|こうげい}をタップしよう") + "</small></h1>" +
      DENTOME.cities.map(function (city) {
        const crafts = DENTOME.crafts.filter(function (c) { return c.city === city.id; });
        if (!crafts.length) return "";
        if (city.bonus && !my.namieVisited) {
          return '<section class="zk-city secret"><h2>？？？</h2><p>' + r("ボーナスステージに{行|い}くと、{見|み}られるよ") + "</p></section>";
        }
        return '<section class="zk-city"><h2>' + r(city.name) + "<small>" + r(city.pref) + "</small></h2>" +
          '<div class="zk-crafts">' + crafts.map(function (c) {
            return '<button class="zk-craft" data-pick="craft-' + c.id + '" type="button"><img src="' + attr(c.collection[0].image) + '" alt=""><b>' + r(c.name) + "</b></button>";
          }).join("") + "</div>" +
          '<button class="ws-link zk-more" data-pick="info-' + city.id + '" type="button">' + r(city.name + "のことをもっと{知|し}る") + "</button>" +
          (exploreOf(city.id) ? '<button class="ws-link zk-more zk-explore" data-pick="explore-' + city.id + '" type="button">' + r(city.name + "を{探検|たんけん}する（スタンプラリー）") + "</button>" : "") + "</section>";
      }).join("") +
      '<button class="link" data-pick="back" type="button">もどる</button>', "choose zukan wide");
    const b = await waitPick(flow);
    S.play("tap");
    if (b.dataset.pick === "back") return run(choose);
    if (b.dataset.pick.startsWith("info-")) return run(cityInfo, { cityId: b.dataset.pick.slice(5), back: "zukan" });
    if (b.dataset.pick.startsWith("explore-")) return run(explore, { cityId: b.dataset.pick.slice(8), back: "zukan" });
    run(craftPage, { craftId: b.dataset.pick.slice(6), back: "zukan" });
  }

  // 豆知識：お宝とカードの豆知識から（同じ文は1回だけ）
  function factsOf(test) {
    const seen = {};
    return DENTOME.treasures.concat(DENTOME.cards).filter(function (d) { return test(d) && d.fact && !seen[d.fact] && (seen[d.fact] = true); }).map(function (d) { return d.fact; });
  }
  function factList(facts) {
    return facts.length ? '<ul class="zk-facts">' + facts.map(function (f) { return "<li>" + r(f) + "</li>"; }).join("") + "</ul>" : "";
  }

  // 工芸のページ：説明・作品・工房・豆知識
  async function craftPage(flow, arg) {
    const c = craftOf(arg.craftId), city = DENTOME.cities.find(function (x) { return x.id === c.city; });
    const ws = workshopsOf(c.city).filter(function (w) { return w.craft === c.id; });
    place.innerHTML = r("{伝統|でんとう}{工芸|こうげい}{図鑑|ずかん}");
    show(
      '<h1 class="heading">' + r(c.name) + "<small>" + r(city.pref + city.name) + "</small></h1>" +
      '<div class="zk-card"><img src="' + attr(c.collection[0].image) + '" alt=""><p>' + r(c.description) + "</p></div>" +
      '<section class="zk-sec"><h2>' + r("{作品|さくひん}") + '</h2><div class="zk-items">' + c.collection.map(function (i) {
        return '<div class="zk-item"><img src="' + attr(i.image) + '" alt=""><b>' + r(i.name) + "</b></div>";
      }).join("") + "</div></section>" +
      (ws.length ? '<section class="zk-sec"><h2>' + r("この{工芸|こうげい}の{工房|こうぼう}") + "</h2>" + ws.map(function (w) {
        return '<button class="ws-link zk-ws" data-pick="ws-' + w.id + '" type="button">' + r(w.name) + "</button>";
      }).join("") + "</section>" : "") +
      (factsOf(function (d) { return d.craft === c.id; }).length ? '<section class="zk-sec"><h2>' + r("{豆知識|まめちしき}") + "</h2>" + factList(factsOf(function (d) { return d.craft === c.id; })) + "</section>" : "") +
      (extLinkButtons(c.links) ? '<section class="zk-sec"><h2>' + r("もっと{調|しら}べる") + '</h2><div class="ws-links">' + extLinkButtons(c.links) + "</div></section>" : "") +
      '<button class="link" data-pick="back" type="button">もどる</button>', "choose craft-page wide");
    bindExtLinks(c.links);
    const b = await waitPick(flow);
    S.play("tap");
    if (b.dataset.pick === "back") return goBack(arg.back);
    run(workshopScreen, b.dataset.pick.slice(3));
  }

  // 町のこと：この町の伝統工芸・工房・町の豆知識（ぶどう・食べ物・産業など）
  async function cityInfo(flow, arg) {
    const city = DENTOME.cities.find(function (x) { return x.id === arg.cityId; });
    const crafts = DENTOME.crafts.filter(function (c) { return c.city === city.id && isVisible(c); });
    const craftIds = DENTOME.crafts.map(function (c) { return c.id; });
    // 伝統工芸ではない話題（ぶどう・ほうとう・ジュエリー・めがねの産業など）の豆知識と、問題の説明
    const facts = factsOf(function (d) { return d.city === city.id && !craftIds.includes(d.craft); })
      .concat(DENTOME.questions.filter(function (q) { return q.city === city.id && !craftIds.includes(q.craft); }).map(function (q) { return q.detail; }));
    const ws = workshopsOf(city.id);
    place.innerHTML = r(city.name);
    show(
      '<h1 class="heading">' + r(city.name + "のこと") + "<small>" + r(city.pref) + "</small></h1>" +
      '<section class="zk-sec"><h2>' + r("この{町|まち}の{伝統|でんとう}{工芸|こうげい}") + '</h2><div class="zk-crafts">' + crafts.map(function (c) {
        return '<button class="zk-craft" data-pick="craft-' + c.id + '" type="button"><img src="' + attr(c.collection[0].image) + '" alt=""><b>' + r(c.name) + "</b></button>";
      }).join("") + "</div></section>" +
      (ws.length ? '<section class="zk-sec"><h2>' + r("この{町|まち}の{工房|こうぼう}") + "</h2>" + ws.map(function (w) {
        return '<button class="ws-link zk-ws" data-pick="ws-' + w.id + '" type="button">' + r(w.name) + "</button>";
      }).join("") + "</section>" : "") +
      (facts.length ? '<section class="zk-sec"><h2>' + r("{豆知識|まめちしき}") + "</h2>" + factList(facts) + "</section>" : "") +
      (exploreOf(city.id) ? exploreButton(city.id) : "") +
      (city.open && !city.bonus ? '<button class="big main" data-pick="go" type="button">' + r(city.name + "へ{旅|たび}に{出|で}る") + "</button>"
        : city.bonus ? '<p class="zk-note">' + r("{福引|ふくび}きの{金|きん}の{玉|たま}（{招待状|しょうたいじょう}）で{行|い}けるよ") + "</p>" : "") +
      '<button class="link" data-pick="back" type="button">もどる</button>', "choose city-info wide");
    const b = await waitPick(flow);
    S.play("tap");
    if (b.dataset.pick === "back") return goBack(arg.back);
    if (b.dataset.pick === "go") return run(cityScreen, city.id);
    if (b.dataset.pick === "explore") return run(explore, { cityId: city.id, back: "cityinfo-" + city.id });
    if (b.dataset.pick.startsWith("ws-")) return run(workshopScreen, b.dataset.pick.slice(3));
    run(craftPage, { craftId: b.dataset.pick.slice(6), back: "cityinfo-" + city.id });
  }

  // ---------- 町の探検（スタンプラリー。data/explore.js）----------
  // 町の絵地図の上を、キャラが道を歩いて工房や名所をめぐる。場所で豆知識を読み、クイズに正解するとスタンプとコインがもらえる。
  // まちがえても、何度でもえらび直せる（まちがいを正解あつかいにはしない）。スタンプは1つの場所に1回だけ
  function exploreOf(cityId) { return (DENTOME.explore || {})[cityId]; }
  function stampsOf(cityId) { return (my.stamps || {})[cityId] || []; }
  function exploreButton(cityId) {
    const T = exploreOf(cityId);
    return '<button class="big green two-line" data-pick="explore" type="button">' + r("{町|まち}を{探検|たんけん}する") +
      "<small>" + r("スタンプラリー " + stampsOf(cityId).length + "/" + T.spots.length) + "</small></button>";
  }
  function questionOf(id) { return DENTOME.questions.find(function (q) { return q.id === id; }); }
  function exploreNode(T, id) {
    if (Array.isArray(id)) return { x: id[0], y: id[1] };
    return id === "start" ? T.start : T.spots.find(function (s) { return s.id === id; });
  }
  // 道に沿って a から b へ行くときに通る点（道は1周つながっているので、近いほうの向きに歩く）
  function explorePath(T, a, b) {
    const R = T.route, n = R.length, ia = R.indexOf(a), ib = R.indexOf(b);
    const fwd = (ib - ia + n) % n, back = (ia - ib + n) % n, step = fwd <= back ? 1 : -1, count = Math.min(fwd, back), pts = [];
    for (let k = 0; k <= count; k++) pts.push(exploreNode(T, R[(ia + step * k + n * 2) % n]));
    return pts;
  }
  const SNOW_ICON = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#d6eef9"/><path d="M0 44 Q16 34 32 42 T64 38 V64 H0Z" fill="#fff"/>' +
    '<g stroke="#4f9fd3" stroke-width="3.5" stroke-linecap="round"><line x1="32" y1="8" x2="32" y2="34"/><line x1="20.7" y1="14.5" x2="43.3" y2="27.5"/><line x1="20.7" y1="27.5" x2="43.3" y2="14.5"/></g></svg>';
  function spotPic(spot) { return spot.image === "snow" ? SNOW_ICON : '<img src="' + attr(spot.image) + '" alt="">'; }
  // 町の絵地図（オリジナルの絵。本当の場所や道の形とはちがう）
  function exploreArt(cityId, T) {
    const pts = T.route.map(function (id) { return exploreNode(T, id); });
    const road = pts.map(function (p) { return p.x + "," + p.y; }).join(" ");
    const tree = function (x, y, s) { return '<circle cx="' + x + '" cy="' + y + '" r="' + (s || 2.2) + '" fill="#6fae58"/><circle cx="' + (x - 0.6) + '" cy="' + (y - 0.7) + '" r="' + ((s || 2.2) * 0.45) + '" fill="#8fcf72"/>'; };
    const house = function (x, y, c) { return '<rect x="' + (x - 2.4) + '" y="' + (y - 1.6) + '" width="4.8" height="3.6" rx="0.6" fill="#fbf6ea"/><path d="M' + (x - 3) + " " + (y - 1.4) + " L" + x + " " + (y - 4) + " L" + (x + 3) + " " + (y - 1.4) + 'Z" fill="' + (c || "#d9774f") + '"/>'; };
    let deco = "";
    if (cityId === "kofu") {
      deco = '<path d="M0 0 H100 V22 L92 12 L84 24 L74 9 L64 22 L56 6 L48 20 L38 7 L28 22 L18 10 L8 24 L0 14Z" fill="#8cbd73"/>' +
        '<path d="M56 6 L60 12 L52 12Z M38 7 L42 12 L34 12Z M74 9 L78 14 L70 14Z" fill="#f4f7f0"/>' +
        '<path d="M-2 40 C 14 46, 10 62, 30 70 S 40 96, 46 104" fill="none" stroke="#8fd0ee" stroke-width="4.5" stroke-linecap="round"/>' +
        '<path d="M-2 40 C 14 46, 10 62, 30 70 S 40 96, 46 104" fill="none" stroke="#c4e8f7" stroke-width="1.4" stroke-linecap="round"/>' +
        [[44, 54], [56, 54], [44, 67], [57, 67], [62, 60]].map(function (p) { return house(p[0], p[1]); }).join("") +
        [42, 46, 50, 54, 58, 62].map(function (x) { return [84, 89, 94].map(function (y) { return '<circle cx="' + x + '" cy="' + y + '" r="1.3" fill="#8e5aa8"/>'; }).join(""); }).join("") +
        [[8, 30], [12, 86], [30, 50], [66, 44], [92, 86], [88, 40], [34, 90], [68, 74]].map(function (p) { return tree(p[0], p[1]); }).join("");
    } else {
      deco = '<path d="M100 0 V100 H92 L86 84 L94 70 L84 56 L92 42 L82 28 L90 16 L80 4 L70 0Z" fill="#8cbd73"/>' +
        '<path d="M0 0 H70 L62 10 L52 4 L42 12 L30 3 L20 11 L8 4 L0 10Z" fill="#9ccb80"/>' +
        '<path d="M62 -2 C 58 20, 66 34, 60 50 S 58 80, 64 104" fill="none" stroke="#8fd0ee" stroke-width="4.5" stroke-linecap="round"/>' +
        '<path d="M62 -2 C 58 20, 66 34, 60 50 S 58 80, 64 104" fill="none" stroke="#c4e8f7" stroke-width="1.4" stroke-linecap="round"/>' +
        [[34, 52], [46, 52], [34, 66], [47, 65]].map(function (p) { return house(p[0], p[1]); }).join("") +
        '<rect x="8" y="76" width="12" height="8" rx="1" fill="#c9ced8"/><rect x="16" y="70" width="2.4" height="8" fill="#aab1bf"/>' +
        '<ellipse cx="44" cy="92" rx="12" ry="5" fill="#ffffff"/><ellipse cx="58" cy="93" rx="9" ry="4" fill="#f4fbff"/>' +
        [[10, 22], [26, 26], [44, 30], [74, 72], [30, 94], [6, 48], [52, 72], [76, 92]].map(function (p) { return tree(p[0], p[1]); }).join("");
    }
    return '<svg class="ex-art" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="100" fill="#cfe6a8"/>' + deco +
      '<polygon points="' + road + '" fill="none" stroke="#e7d39f" stroke-width="5" stroke-linejoin="round"/>' +
      '<polygon points="' + road + '" fill="none" stroke="#f6e8c2" stroke-width="3.6" stroke-linejoin="round"/>' +
      '<polygon points="' + road + '" fill="none" stroke="#ffffff" stroke-width="0.5" stroke-dasharray="1.6 1.8" stroke-linejoin="round"/></svg>';
  }
  function exploreBook(T, cityId) {
    const have = stampsOf(cityId), ex = B.explore || {};
    return '<h2>' + r("スタンプ{帳|ちょう}") + " <b>" + have.length + "/" + T.spots.length + "</b></h2>" +
      '<div class="ex-stamps">' + T.spots.map(function (s) {
        const on = have.includes(s.id);
        return '<div class="ex-stamp' + (on ? " on" : "") + '"><span class="ex-mark">' + (on ? spotPic(s) : "") + "</span><small>" + r(s.short || s.name) + "</small></div>";
      }).join("") + "</div>" +
      '<p class="ex-rule">' + r("スタンプ1つでコイン" + (ex.stampCoins || 0) + "{枚|まい}。ぜんぶ{集|あつ}めるとコイン" + (ex.completeCoins || 0) + "{枚|まい}") + "</p>" +
      '<p class="ex-coins">' + r("{持|も}っているコイン") + " " + coinTag(my.coins) + "</p>";
  }
  async function explore(flow, arg) {
    const T = exploreOf(arg.cityId), city = DENTOME.cities.find(function (c) { return c.id === arg.cityId; });
    S.bgm("bgmTitle");
    my.exploreAt = my.exploreAt || {};
    let at = my.exploreAt[city.id];
    if (at !== "start" && !T.spots.some(function (s) { return s.id === at; })) at = "start";
    const here = exploreNode(T, at);
    place.innerHTML = r(city.name) + "<small>" + r("{町|まち}の{探検|たんけん}") + "</small>";
    show(
      '<h1 class="heading">' + r(city.name + "を{探検|たんけん}しよう") + "<small>" + r("{行|い}きたい{場所|ばしょ}をタップしよう") + "</small></h1>" +
      '<div class="ex-map" id="ex-map">' + exploreArt(city.id, T) +
        '<div class="ex-start" style="left:' + T.start.x + "%;top:" + T.start.y + '%"><i></i><b>' + r(T.start.name) + "</b></div>" +
        T.spots.map(function (s) {
          return '<button class="ex-spot' + (stampsOf(city.id).includes(s.id) ? " done" : "") + '" id="ex-' + s.id + '" data-pick="spot-' + s.id + '" type="button" style="left:' + s.x + "%;top:" + s.y + '%">' +
            '<span class="ex-ico">' + spotPic(s) + "</span><b>" + r(s.short || s.name) + "</b></button>";
        }).join("") +
        '<div class="ex-walker" id="ex-walker" style="left:' + here.x + "%;top:" + here.y + '%">' + charaHtml("ex-chara") + "</div>" +
      "</div>" +
      '<section class="ex-book" id="ex-book">' + exploreBook(T, city.id) + "</section>" +
      '<button class="link" data-pick="back" type="button">もどる</button>', "choose explore wide");
    for (;;) {
      const b = await waitPick(flow);
      const pick = b.dataset.pick;
      if (pick === "back") { S.play("tap"); return goBack(arg.back); }
      const spot = T.spots.find(function (s) { return pick === "spot-" + s.id; });
      if (!spot) continue;
      S.play("tap");
      if (at !== spot.id) {
        await walkTo(flow, T, at, spot.id);
        at = spot.id; my.exploreAt[city.id] = at; SAVE.commit();
      }
      const res = await spotCard(flow, T, city, spot);
      if (res === "workshop") return run(workshopScreen, spot.workshop);
      $("ex-book").innerHTML = exploreBook(T, city.id);
      T.spots.forEach(function (s) { $("ex-" + s.id).classList.toggle("done", stampsOf(city.id).includes(s.id)); });
    }
  }
  // キャラが道を歩く（1.5秒以内。タップで早送り）
  async function walkTo(flow, T, from, to) {
    const pts = explorePath(T, from, to), el = $("ex-walker");
    if (!el || pts.length < 2) return;
    const d = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += d(pts[i - 1], pts[i]);
    const ms = Math.min((B.explore || {}).walkMs || 1200, 300 + len * 6);
    let acc = 0;
    const frames = pts.map(function (p, i) { if (i) acc += d(pts[i - 1], p); return { left: p.x + "%", top: p.y + "%", offset: len ? acc / len : 1 }; });
    el.classList.add("walking");
    const anim = el.animate ? el.animate(frames, { duration: ms, easing: "linear", fill: "forwards" }) : null;
    await wait(flow, ms);
    const last = pts[pts.length - 1];
    el.style.left = last.x + "%"; el.style.top = last.y + "%";
    if (anim) anim.cancel();
    el.classList.remove("walking");
  }
  // 場所の札：豆知識 → クイズ → スタンプ
  async function spotCard(flow, T, city, spot) {
    const q = questionOf(spot.quiz), ex = B.explore || {};
    const facts = spot.facts.map(function (id) { return (questionOf(id) || {}).detail; }).filter(Boolean);
    const order = [0, 1, 2, 3];
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const k = order[i]; order[i] = order[j]; order[j] = k; }
    let had = stampsOf(city.id).includes(spot.id), quiz = !had, replay = had, solved = false, msg = "", missed = [];
    const wrap = document.createElement("div");
    wrap.className = "ex-card-wrap";
    wrap.style.top = screen.scrollTop + "px";
    screen.appendChild(wrap);
    screen.style.overflowY = "hidden";
    const paint = function () {
      wrap.innerHTML = '<div class="ex-card">' +
        '<div class="ex-card-head"><span class="ex-ico lg">' + spotPic(spot) + "</span><h2>" + r(spot.name) + "</h2>" +
          (had ? '<span class="ex-mark small on">' + spotPic(spot) + "</span>" : "") + "</div>" +
        facts.map(function (f) { return '<p class="ex-fact">' + r(f) + "</p>"; }).join("") +
        (quiz ? '<div class="ex-quiz"><p class="ex-q-lead">' + r(replay ? "クイズにもう{一度|いちど}ちょうせん" : "クイズに{答|こた}えて、スタンプをもらおう！") + "</p>" +
          '<p class="ex-q">' + r(q.q) + "</p>" +
          '<div class="ex-answers">' + order.map(function (k) {
            const ok = solved && k === 0, ng = missed.includes(k);
            return '<button class="ex-ans' + (ok ? " ok" : "") + (ng ? " ng" : "") + '" ' + (solved || ng ? "disabled " : "") + 'data-pick="ans-' + k + '" type="button">' + r(q.choices[k]) + "</button>";
          }).join("") + "</div>" +
          (msg ? '<div class="ex-msg' + (solved ? " good" : "") + '">' + msg + "</div>" : "") + "</div>"
          : "") +
        '<div class="ex-card-btns">' +
          (!quiz && had ? '<button class="big" data-pick="again" type="button">' + r("クイズにもう{一度|いちど}ちょうせん") + "</button>" : "") +
          (spot.workshop ? '<button class="big green" data-pick="ws" type="button">' + r("この{工房|こうぼう}へ{行|い}く") + "</button>" : "") +
          '<button class="big cream" data-pick="close" type="button">' + r("とじる") + "</button>" +
        "</div></div>";
    };
    paint();
    for (;;) {
      const b = await waitPick(flow);
      const pick = b.dataset.pick;
      if (pick === "close" || pick === "ws") {
        S.play("tap");
        wrap.remove(); screen.style.overflowY = "";
        return pick === "ws" ? "workshop" : "";
      }
      if (pick === "again") { S.play("tap"); quiz = true; replay = true; solved = false; missed = []; msg = ""; paint(); continue; }
      if (!pick.startsWith("ans-") || solved) continue;
      const k = Number(pick.slice(4));
      if (k !== 0) {
        S.play("wrong");
        missed.push(k);
        msg = "<p>" + r("ちがうみたい。{上|うえ}の{文|ぶん}を{読|よ}んで、もう{一度|いちど}えらんでね") + "</p>";
        paint();
        continue;
      }
      S.play("correct");
      solved = true;
      msg = "<p>" + r(q.explain || "") + "</p>";
      if (!had) {
        my.stamps = my.stamps || {};
        const list = my.stamps[city.id] = stampsOf(city.id).concat([spot.id]);
        let gain = ex.stampCoins || 0;
        const complete = list.length === T.spots.length;
        if (complete) gain += ex.completeCoins || 0;
        my.coins += gain;
        SAVE.commit();
        had = true;
        msg = '<p class="ex-got">' + r("スタンプをもらった！") + (gain ? ' <span class="ex-gain">+' + coinTag(complete ? gain - (ex.completeCoins || 0) : gain) + "</span>" : "") + "</p>" +
          (complete ? '<p class="ex-got">' + r("スタンプ{帳|ちょう}がいっぱいになった！") + ' <span class="ex-gain">+' + coinTag(ex.completeCoins || 0) + "</span></p>" : "") +
          "<p>" + r(q.explain || "") + "</p>";
        paint();
        const mark = wrap.querySelector(".ex-mark");
        if (mark) mark.classList.add("pop");
        setTimeout(function () { if (flow.alive()) { S.play(complete ? "quotaClear" : "coin"); if (complete) FX.goldRain(60, 18); } }, 250);
        continue;
      }
      paint();
    }
  }

  // ---------- 町と工房 ----------
  // 協力してくれる工房がある町（今は甲府市）では、工房を選ぶ画面を出す。ない町は、そのまま旅に出る
  function workshopsOf(cityId) { return (DENTOME.workshops || []).filter(function (w) { return !cityId || w.city === cityId; }); }
  function craftOf(id) { return DENTOME.crafts.find(function (c) { return c.id === id; }) || {}; }
  async function cityScreen(flow, cityId) {
    const city = DENTOME.cities.find(function (c) { return c.id === cityId; });
    const list = workshopsOf(cityId);
    if (!list.length) return run(trip, cityId);
    place.innerHTML = r(city.name);
    show(
      '<h1 class="heading">' + r(city.name) + "<small>" + r("{行|い}きたい{工房|こうぼう}をえらぼう！") + "</small></h1>" +
      '<div class="ws-list">' + list.map(function (w) {
        return '<button class="ws-card" data-pick="ws-' + w.id + '" type="button">' + wsPicture(w) +
          "<b>" + r(w.name) + "</b><small>" + r(craftOf(w.craft).name || "") + "</small><span>" + r(w.lead) + "</span>" +
          '<em class="ws-go">' + r("{行|い}く") + "</em></button>";
      }).join("") + "</div>" +
      '<button class="big two-line" data-pick="all" type="button">' + r("{工房|こうぼう}を{選|えら}ばずに{旅|たび}に{出|で}る") + "<small>" + r(city.name + "の{工芸|こうげい}をぜんぶまわる") + "</small></button>" +
      (exploreOf(cityId) ? exploreButton(cityId) : "") +
      '<button class="big purple" data-pick="info" type="button">' + r(city.name + "のことをもっと{知|し}る") + "</button>" +
      '<button class="link" data-pick="back" type="button">もどる</button>', "choose city wide");
    const b = await waitPick(flow);
    S.play("tap");
    if (b.dataset.pick === "back") return run(choose);
    if (b.dataset.pick === "info") return run(cityInfo, { cityId: cityId, back: "city-" + cityId });
    if (b.dataset.pick === "explore") return run(explore, { cityId: cityId, back: "city-" + cityId });
    if (b.dataset.pick === "all") return run(trip, cityId);
    run(workshopScreen, b.dataset.pick.slice(3));
  }
  // 工房の写真（届くまでは、工芸の絵を和紙の上に出す）
  function wsPicture(w, big) {
    return w.photos && w.photos.length
      ? '<span class="ws-pic photo"><img src="' + attr(w.photos[0]) + '" alt=""></span>'
      : '<span class="ws-pic"><img src="' + attr(w.icon) + '" alt="">' + (big ? "<small>" + r("{写真|しゃしん}は{準備中|じゅんびちゅう}") + "</small>" : "") + "</span>";
  }

  // 工房の画面：写真・この工房について・動画・ホームページ・修行する（1分・3分・5分）
  const TRAIN = [
    { min: 1, stages: 1, about: "{工房|こうぼう}1つ" },
    { min: 3, stages: 3, about: "{工房|こうぼう}3つ" },
    { min: 5, stages: 4, about: "{親方|おやかた}の{試験|しけん}まで" }
  ];
  async function workshopScreen(flow, id) {
    const w = (DENTOME.workshops || []).find(function (x) { return x.id === id; });
    const city = DENTOME.cities.find(function (c) { return c.id === w.city; }), craft = craftOf(w.craft);
    const video = (w.videos || []).find(function (v) { return safeUrl(v.url); });
    place.innerHTML = r(city.name) + "<small>" + r(w.name) + "</small>";
    show(
      '<h1 class="heading">' + r(w.name) + "<small>" + r(craft.name + "・" + city.pref + city.name) + "</small></h1>" +
      wsPicture(w, true) +
      '<div class="ws-train">' +
        '<button class="big main ws-start" data-pick="train" type="button">' + r("{修行|しゅぎょう}する") + "</button>" +
        '<p class="ws-time-head">' + r("ゲームの{時間|じかん}をえらぼう") + "</p>" +
        '<div class="ws-times">' + TRAIN.map(function (x) {
          return '<button class="ws-time' + (x.min === my.trainTime ? " on" : "") + '" data-time="' + x.min + '" type="button" aria-pressed="' + (x.min === my.trainTime) + '"><b>' + x.min + r("{分|ふん}") + "</b><small>" + r(x.about) + "</small></button>";
        }).join("") + "</div>" +
      "</div>" +
      '<div class="ws-about"><h2>' + r("この{工房|こうぼう}について") + "</h2><p>" + r(w.about || craft.description || "") + "</p>" +
        '<div class="ws-links">' +
          '<button class="ws-link" data-ext-site="video" type="button">' + r(video ? "{動画|どうが}を{見|み}る" : "{動画|どうが}（{準備中|じゅんびちゅう}）") + "</button>" +
          '<button class="ws-link" data-ext-site="home" type="button">' + r(safeUrl(w.homepage) ? (w.homepageName || "ホームページ") : "ホームページ（{準備中|じゅんびちゅう}）") + "</button>" +
          extLinkButtons(w.links) +
        "</div></div>" +
      '<button class="link" data-pick="back" type="button">もどる</button>', "choose workshop-screen wide");
    // ゲームの時間を選ぶ（選んだあと、すぐに「修行する」を押せるように、ほかのボタンとは別に受けつける）
    screen.querySelectorAll("[data-time]").forEach(function (b) {
      b.addEventListener("click", function () {
        my.trainTime = Number(b.dataset.time);
        SAVE.commit();
        S.play("tap");
        screen.querySelectorAll(".ws-time").forEach(function (x) {
          const on = x === b;
          x.classList.toggle("on", on);
          x.setAttribute("aria-pressed", String(on));
        });
      });
    });
    // 動画とホームページは、ゲームの外のページなので、ひと言はさんでから開く
    screen.querySelectorAll("[data-ext-site]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.dataset.extSite === "video") openExt(video ? (video.title || "{動画|どうが}") : "{動画|どうが}", video && video.url, "YouTube");
        else openExt(w.name + (w.homepageName ? "：" + w.homepageName : "のホームページ"), w.homepage, "home");
      });
    });
    bindExtLinks(w.links, w.name + "：");
    const b = await waitPick(flow);
    S.play("tap");
    if (b.dataset.pick === "back") return run(cityScreen, w.city);
    const tr = TRAIN.find(function (x) { return x.min === my.trainTime; }) || TRAIN[1];
    run(trip, { cityId: w.city, workshopId: w.id, craft: w.craft, stages: tr.stages });
  }

  // ---------- 旅 ----------
  // arg：町の id（null なら、行き先はランダム）、または工房で修行するとき { cityId, workshopId, craft, stages }
  async function trip(flow, arg) {
    inTrip = true;
    S.bgm("bgmTrip");
    const ws = arg && typeof arg === "object" ? arg : null, cityId = ws ? ws.cityId : arg;
    const open = DENTOME.cities.filter(function (c) { return c.open; });
    const city = DENTOME.cities.find(function (c) { return c.id === cityId; }) ||
      open[Math.floor(Math.random() * open.length)];
    place.innerHTML = "";
    if (!ws) await flyTo(flow, city, !cityId);     // 工房から修行に入るときは、もう町にいるので飛ばない

    const t = E.createTrip(city.id, my.owned, my.rank, Object.assign({ equip: activeEquip() }, ws || {}));
    if (TEST && setupUsed()) E.applySetup(t, setup);     // テスト用：自分で決めた持ち物と始め方
    if (E.has(t, "weather")) await weatherRoulette(flow, t, city);
    for (;;) {
      await workshop(flow, t, city);
      if (E.stoneEarned(t)) await stoneBreak(flow, t, city);             // 甲府の旅だけ：全問正解・試験合格で原石
      if (!E.isCleared(t) || E.isFinal(t)) break;
      await fukubiki(flow, t);
      await market(flow, t);
      if (t.invitation && !t.bonusDone) await bonusStage(flow, t, city);   // 招待状があれば、次の工房の前に寄り道
      E.goNextWorkshop(t);
    }
    run(result, { trip: t, arg: arg });
  }

  async function flyTo(flow, city, spin) {
    show(
      '<h1 class="heading" id="fly-title">' + r("どこへ{行|い}く？") + "</h1>" + mapHtml(), "fly");
    if (spin) {
      // だんだんゆっくりになりながら、地名を順番に光らせる。最後は行き先で止まる（ボーナスステージの町は光らせない）
      const towns = DENTOME.cities.filter(function (c) { return !c.bonus; });
      const hops = 8, n = towns.length, last = towns.indexOf(city);
      for (let i = 0; i < hops; i++) {
        const c = towns[(((last - (hops - 1 - i)) % n) + n) % n];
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
  // 地図。ボーナスステージの町は、行ったことがないうちは「？」
  // pick が true のとき（ホーム）は、行ける町をボタンにする（タップでその町へ）
  function mapHtml(pick) {
    return '<div class="map">' + DENTOME.cities.map(function (c) {
      const secret = c.bonus && !my.namieVisited, can = pick && c.open && !c.bonus;
      const tag = can ? "button" : "div";
      return "<" + tag + ' class="pin' + (c.bonus ? " bonus" : "") + (secret ? " secret" : "") + '" id="pin-' + c.id + '" style="left:' + c.x + "%;top:" + c.y + '%"' +
        (can ? ' data-pick="city-' + c.id + '" type="button"' : "") + "><i></i><b>" + (secret ? "？" : r(c.name)) + "</b></" + tag + ">";
    }).join("") + "</div>";
  }
  function light(city) {
    document.querySelectorAll(".pin").forEach(function (p) { p.classList.toggle("on", p.id === "pin-" + city.id); });
  }

  // ---------- 工房と、親方の試験 ----------
  async function workshop(flow, t, city) {
    const exam = E.isExam(t);
    S.bgm(exam ? "bgmExam" : "bgmTrip");
    show(
      '<div class="quota"><i id="quota-bar"></i><p><b id="shop-score">0</b><span>ノルマ <b>' + num(E.quota(t)) + "</b></span></p></div>" +
      '<div class="stage"><div class="owned' + (t.treasures.length > 4 ? " many" : "") + '" id="owned">' + t.treasures.map(function (x) { return slot(t, x.data); }).join("") + "</div>" +
        '<div class="score" id="score"></div></div>' +
      '<div class="timer"><div class="bar"><i id="time-bar"></i></div><b id="time-num"></b></div>' +
      '<div class="paper" id="paper"></div>' +
      '<div class="choices" id="choices"></div>' +
      (E.has(t, "cards") ? '<div class="hand" id="hand"></div>' : ""), exam ? "shop exam" : "shop");
    const stage = t.workshopId ? "{修行|しゅぎょう}" : "{工房|こうぼう}";      // 工房を選んで修行しているときは「修行1」
    const name = exam ? "{親方|おやかた}の{試験|しけん}" : stage + (t.workshop + 1);
    place.innerHTML = r(exam ? name : city.name);
    renderHand(t, false);
    if (exam) {
      S.play("examStart");
      FX.shake($("app"), 8);
      await banner(flow, name, [!t.exam ? "ノルマ " + num(E.quota(t)) + "{点|てん}"
        : t.exam.name + "：" + (E.bossCanceled(t) ? "{二重焼|にじゅうやき}（{幻|まぼろし}）がルールを{消|け}した！" : t.exam.text)].concat(helpNotes(t)), "master", B.examBannerMs);
    } else {
      await banner(flow, (t.workshop + 1) + "つ{目|め}の" + stage, ["ノルマ " + num(E.quota(t)) + "{点|てん}"].concat(helpNotes(t)));
    }

    for (t.number = 0; t.number < B.questionsPerWorkshop; t.number++) {
      const count = "{問|もん}" + (t.number + 1) + "/" + B.questionsPerWorkshop;
      place.innerHTML = exam ? r(name) + "<small>" + r(count) + "</small>"
        : r(city.name) + "<small>" + r(name + " " + count) + "</small>";
      if (E.isMini(t)) await miniGame(flow, t); else await question(flow, t);
    }

    if (E.isCleared(t)) {
      const help = E.clearedByHelp(t);     // ノルマには届かなかったが、助けで通った（"perfect" 全問正解・"oneMiss" 1問まちがえ）
      const how = help === "perfect" ? "{全問|ぜんもん}{正解|せいかい}" : help === "oneMiss" ? "ノルマ{半分|はんぶん}" : "";
      S.play("quotaClear");
      FX.goldRain(exam ? 90 : 40, exam ? 22 : 15);
      await banner(flow, exam ? E_PASS : how ? how + "で{通過|つうか}！" : "ノルマ{達成|たっせい}！",
        (how && exam ? how + "で！ " : "") + num(t.workshopScore) + "{点|てん}", "win", 0, exam ? "" : help === "perfect" ? "正" : help === "oneMiss" ? "良" : "");
    } else {
      S.play("quotaFail");
      await banner(flow, "ノルマに{届|とど}かず…", "あと " + num(E.need(t) - t.workshopScore) + "{点|てん}", "lose");
    }
  }

  // 助け（data/balance.js の段位の perfectQuota・oneMissQuota）を、工房の始まりに小さく知らせる
  function helpNotes(t) {
    const p = E.perfectRate(t), m = E.oneMissRate(t), out = [];
    if (p <= 0) out.push("{全問|ぜんもん}{正解|せいかい}なら、{必|かなら}ず{通過|つうか}");
    else if (p < 1) out.push("{全問|ぜんもん}{正解|せいかい}なら " + num(Math.floor(E.quota(t) * p)) + "{点|てん}でOK");
    if (m < 1) out.push("1{問|もん}まちがえても " + num(Math.floor(E.quota(t) * m)) + "{点|てん}でOK");
    return out;
  }

  // ミニゲーム：動く針を、緑のところで止める
  async function miniGame(flow, t) {
    const d = DENTOME.minigames[t.cityId], m = E.createMini(t);
    place.innerHTML = r("ミニゲーム");
    const band = function (size) { return "left:" + 100 * (m.center - size / 2) + "%;width:" + 100 * size + "%"; };
    const el = document.createElement("div");
    el.className = "mini";
    el.innerHTML = "<h2>" + r(d.name) + '</h2><p class="how" id="mini-how">' + r(d.how) + "</p>" +
      '<img class="wheel" src="' + d.image + '" alt="">' +
      '<div class="gauge"><i class="z-green" style="' + band(B.miniGood.size) + '"></i><i class="z-gold" style="' + band(B.miniGreat.size) + '"></i><b id="needle"></b></div>' +
      '<p class="rates"><span class="z-green">' + r("{緑|みどり}") + " ×" + B.miniGood.mult + '</span><span class="z-gold">' + r("{金|きん}") + " ×" + B.miniGreat.mult + "</span></p>" +
      '<div class="big main stop">' + r("{止|と}める！") + "</div>";
    screen.appendChild(el);

    const pos = await new Promise(function (done) {
      const opened = performance.now(), needle = $("needle");
      let last = opened, time = 0, now01 = 0, over = false;
      function finish(v) { over = true; done(v); }
      el.addEventListener("pointerdown", function () {     // 押した瞬間に止める
        if (!over && performance.now() - opened > 350) finish(now01);
      });
      (function step(now) {
        if (over || !flow.alive()) return;
        if (panel.hidden) time += Math.min(0.1, Math.max(0, now - last) / 1000);
        last = now;
        const x = (time / m.sweep) % 2;
        now01 = x < 1 ? x : 2 - x;
        needle.style.left = 100 * now01 + "%";
        if (time >= B.miniLimit) return finish(null);
        requestAnimationFrame(step);
      })(opened);
    });

    const res = E.finishMini(t, m, pos);
    el.classList.add("done", "r-" + res.kind);
    $("mini-how").innerHTML = r(d.fact);
    el.querySelector("h2").innerHTML = r({ great: "{大成功|だいせいこう}！", good: "{成功|せいこう}！", miss: "おしい！" }[res.kind]);
    el.querySelector(".stop").innerHTML = r("この{工房|こうぼう}の{得点|とくてん} ×" + res.mult);
    if (res.kind === "miss") S.play("gaugeMiss");
    else {
      S.play("gaugeHit");
      FX.burst($("needle"), res.kind === "great" ? 70 : 36, res.kind === "great" ? 12 : 8);
      FX.ring($("needle"), res.kind === "great" ? 190 : 110);
      if (res.kind === "great") { FX.shake($("app"), 6); FX.flash(); FX.goldRain(50, 18); }
    }
    FX.pop(el.querySelector(".stop"), 1.15);
    await wait(flow, B.explainMs);
    el.remove();
  }

  // 答える前の「基本点 × 倍率」と、その下のひとこと
  function showCalc(t, note) {
    const p = E.preview(t);
    $("score").innerHTML =
      '<div class="calc"><span class="point" id="point">' + num(p.point) + '</span><i>×</i><span class="mult" id="mult">' + multText(p.mult) + "</span></div>" +
      '<div class="step" id="step">' + r(note || "") + "</div>";
  }

  function showShopScore(t, before) {
    FX.countUp($("shop-score"), before, t.workshopScore, 350);
    const bar = $("quota-bar");
    bar.style.width = Math.min(100, 100 * t.workshopScore / E.quota(t)) + "%";
    if (t.workshopScore >= E.quota(t) && !bar.classList.contains("full")) {     // ノルマを超えた瞬間
      bar.classList.add("full");
      FX.burst(bar.parentNode, 30, 9);
      FX.pop(bar.parentNode, 1.05);
    }
  }

  // 手札。active が false の間（答えたあとなど）は使えない
  function renderHand(t, active) {
    if (!$("hand")) return;      // 手札カードが使えない段位
    let html = "";
    for (let i = 0; i < B.handMax; i++) {
      const c = t.hand[i];
      html += !c ? '<div class="fuda empty"></div>'
        : '<button class="fuda ' + c.craft + (active && E.canUse(t, c) ? "" : " off") + '" data-card="' + i + '" type="button">' +
          "<small>" + r(c.name) + "</small><b>" + r(c.short) + "</b></button>";
    }
    $("hand").innerHTML = html;
  }

  function firstNote(t, cur) {
    if (cur.retry) return "もう{一度|いちど}！ {正解|せいかい}で{得点|とくてん}アップ";
    if (t.answered === 0 && E.has(t, "cards")) return "{下|した}のカードは、タップで{使|つか}えるよ";
    if (t.miniMult > 1 && t.workshopAsked === 1) return DENTOME.minigames[t.cityId].name + " ×" + t.miniMult;
    if (E.isExam(t) && t.number === 0 && t.exam) return E.bossCanceled(t) ? "{特別|とくべつ}ルールなし" : t.exam.name;
    return t.combo >= 1 ? t.combo + "{問|もん}{連続|れんぞく}{正解中|せいかいちゅう}" : "";
  }

  // 連続正解が続くほど、画面のふちが燃えるように光る
  function showHeat(t) { screen.style.setProperty("--heat", Math.min(1, Math.max(0, t.combo - 1) / 8)); }

  async function question(flow, t) {
    t.gradeSeconds = gradeSeconds();     // 学年で足す制限時間（旅の途中で「もじ」から学年を変えても、次の問題から合う）
    t.levelShift = (B.gradeLevel || {})[gradeOf(my.grade).id] || 0;     // 学年で問題を1段やさしくする
    const cur = E.nextQuestion(t);
    let rained = false;       // 金粉が降ったら、そのぶん解説を長く見せる
    showHeat(t);
    showCalc(t, firstNote(t, cur));
    $("paper").className = "paper";
    $("paper").innerHTML = "<p>" + r(cur.question.q) + "</p>";
    $("choices").innerHTML = cur.choices.map(function (c, i) {
      return '<button class="choice" data-pick="' + i + '" type="button">' + "<span>" + r(c.text) + "</span></button>";
    }).join("");
    const buttons = Array.from($("choices").children);
    renderHand(t, true);

    // 手札を使う（答えるまでの間、何枚でも使える）
    let lastTap = performance.now();
    function onCard(e) {
      if (!flow.alive()) return screen.removeEventListener("click", onCard);
      const b = e.target.closest("[data-card]");
      if (!b || !clock.on || performance.now() - lastTap < TAP_GUARD) return;
      const card = t.hand[b.dataset.card];
      if (!E.canUse(t, card)) return FX.shake(b, 4);
      lastTap = performance.now();
      const before = t.workshopScore;
      FX.throwCard(b, $("score"));
      const gained = E.useCard(t, Number(b.dataset.card));
      S.play("card");
      cur.choices.forEach(function (c, i) {
        if (c.removed) { buttons[i].classList.add("gone"); buttons[i].removeAttribute("data-pick"); }
      });
      showCalc(t, card.name + (gained ? " +" + num(gained) + "{点|てん}" : "：" + card.short));
      FX.pop($(card.effect.type === "baseAdd" ? "point" : "mult"));
      if (gained) showShopScore(t, before);
      renderHand(t, true);
    }
    screen.addEventListener("click", onCard);

    const got = await Promise.race([waitPick(flow), countdown(flow, cur)]);
    screen.removeEventListener("click", onCard);
    const choice = got.button ? null : cur.choices[got.dataset.pick];
    const seconds = clock.stop();
    const before = t.workshopScore;
    const res = E.answer(t, choice, seconds);

    // 押した瞬間に、正解・不正解を見せる
    renderHand(t, false);
    cur.choices.forEach(function (c, i) {
      buttons[i].removeAttribute("data-pick");
      buttons[i].classList.add(c.right ? "right" : c === choice ? "wrong" : "dim");
    });
    $("paper").className = "paper " + (res.correct ? "ok" : "ng");
    $("paper").innerHTML = "<h3>" + r(res.correct ? "{正解|せいかい}！" : choice ? "おしい！" : "{時間切|じかんぎ}れ") + "</h3><p>" + r(cur.question.explain) + "</p>" +
      (res.correct ? '<span class="stamp" aria-hidden="true">' + (t.combo >= 9 ? "極" : t.combo >= 6 ? "匠" : t.combo >= 3 ? "良" : "正") + "</span>" : "");

    showHeat(t);
    const kept = res.saved !== undefined ? res.saved : res.kept;      // まちがいから倍率を守ったお宝
    const keeper = kept === undefined ? null : t.treasures[kept].data;
    if (res.correct) {
      S.play("correct");
      FX.pop(buttons[cur.choices.indexOf(choice)], 1.04);
      if (res.fast !== undefined) fire(res.fast);                  // 走り駒：速さボーナスが何倍にも
      const fastOne = res.fast === undefined ? null : t.treasures[res.fast].data;
      rained = await scoreShow(flow, t, res, before, res.grow ? t.treasures[res.grow.index].data.name + " {基本点|きほんてん}+" + num(res.grow.add)
        : fastOne ? fastOne.name + " {速|はや}さボーナス×" + fastOne.effect.mult : "");
    } else {
      S.play("wrong");
      FX.shake(screen, 5);
      if (keeper) { fire(kept); FX.burst($("owned").children[kept], 24, 7); }
      const note = keeper ? keeper.name + "が{倍率|ばいりつ}を{守|まも}った！" : t.nextMult < 1 ? "{次|つぎ}の{問題|もんだい}は{得点|とくてん}が{半分|はんぶん}…" : "";
      $("score").innerHTML = '<div class="gain zero">0' + r("{点|てん}") + '</div><div class="step">' + r(note) + "</div>";
    }
    await wait(flow, B.explainMs + (rained ? B.goldRainMs : 0));
  }

  // お宝の絵をはねさせる
  function fire(index) {
    const el = $("owned").children[index];
    el.classList.remove("fire"); void el.offsetWidth; el.classList.add("fire");
    return el;
  }

  // 得点の演出：基本点 → 連続正解 → お宝が1つずつ発動 → 合計がはじける
  async function scoreShow(flow, t, res, before, note) {
    const pace = Math.min(B.stepMs, (B.scoreAnimMs - 150) / (res.steps.length + 1));
    $("score").innerHTML = '<div class="calc"><span class="point" id="point">' + num(res.point) + '</span><i>×</i><span class="mult" id="mult">' + multText(res.start) + '</span></div><div class="step" id="step"></div>';
    FX.pop($("point"));
    let fast = await wait(flow, pace), rained = false;
    for (let i = 0; i < res.steps.length && !fast; i++) {
      const s = res.steps[i];
      let label, lucky = false;
      if (s.kind === "treasure") {
        const d = t.treasures[s.index].data;
        label = d.name;
        FX.fly(fire(s.index), $("mult"));
        if (d.effect.type === "randomMult") {           // 蒔絵が当たった：画面いっぱいに金粉が降る
          label = "{金粉|きんぷん}が{舞|ま}った！";
          lucky = rained = true;
          FX.flash();
          FX.goldRain(95, 26);
        }
      } else {
        label = s.kind === "equip" ? "そうび：" + s.name
          : s.kind === "combo" ? s.combo + "{問|もん}{連続|れんぞく}"
          : s.kind === "set" ? DENTOME.tagNames[s.tag] + "そろい"
          : s.kind === "mini" ? DENTOME.minigames[t.cityId].name
          : s.kind === "card" ? "カード" : "{前|まえ}のまちがい";
      }
      S.play("treasure", i);
      $("step").innerHTML = r(label) + " <b>" + s.op + multText(s.by) + "</b>";
      $("step").classList.toggle("lucky", lucky);
      $("mult").textContent = multText(s.mult);
      FX.pop($("mult"), Math.min(1.7, 1.3 + i * 0.08));
      FX.ring($("mult"), 46 + i * 8);
      fast = await wait(flow, pace + (lucky ? B.goldRainMs : 0));
    }
    // 点が大きいほど、派手にする
    const big = Math.max(0, Math.log10(Math.max(1, res.gained)) - 1.5);
    $("score").innerHTML = '<div class="gain' + (big > 1 ? " brush" : "") + '" style="--big:' + Math.min(1, big / 3) + '"><span>+' + num(res.gained) + '</span></div><div class="step">' + r(note) + "</div>";
    FX.burst($("score"), Math.round(12 + big * 22), 6 + big * 3);
    if (big > 1) { FX.shake($("app"), big * 3); FX.ring($("score"), 90 + big * 50); }
    if (big > 2.5 && !rained) { FX.flash(); FX.goldRain(40, 18); rained = true; }
    const praise = B.praise.find(function (p) { return res.gained >= p.over; });
    if (praise) {
      const el = document.createElement("div");
      el.className = "praise";
      el.innerHTML = "<span>" + r(praise.text) + "</span>";
      screen.appendChild(el);
      setTimeout(function () { el.remove(); }, 950);
    }
    S.play("total");
    showShopScore(t, before);
    return rained;
  }

  // ---------- 制限時間 ----------
  const clock = {
    on: false, seconds: 0,
    stop: function () { this.on = false; return this.seconds; }
  };
  function countdown(flow, cur) {
    return new Promise(function (done) {
      let last = performance.now(), beep = 4;
      clock.on = true; clock.seconds = 0;
      const bar = $("time-bar"), text = $("time-num");
      (function step(now) {
        if (!clock.on || !flow.alive()) return;
        // 設定を開いている間と、ほかのアプリを見ている間は止まる
        if (panel.hidden) clock.seconds += Math.min(0.1, Math.max(0, now - last) / 1000);
        last = now;
        const left = Math.max(0, cur.limit - clock.seconds);   // カードで時間がふえることがある
        bar.style.width = 100 * left / cur.limit + "%";
        bar.classList.toggle("hurry", left <= 5);
        text.textContent = Math.ceil(left);
        if (Math.ceil(left) < beep && left > 0) { beep = Math.ceil(left); S.play("tick"); }
        if (left <= 0) return done({ button: "timeout" });
        requestAnimationFrame(step);
      })(last);
    });
  }

  // ---------- 運の要素（共通の部品）----------
  // 仮の絵。運の要素の絵はまだないので、CSSで描いた形を出す。
  // assets/ に「名前.png」を置くと、その絵にそのまま差しかわる（.drawn がつく）
  const artFound = {};      // 名前 → true（絵がある）・false（ない）。2回目からは確かめない
  function art(name, cls, style) {
    const found = artFound[name];
    return '<span class="art ' + cls + (found ? " drawn" : "") + '"' + (style ? ' style="' + style + '"' : "") + ">" +
      (found === false ? "" : '<img src="assets/' + name + '.png" alt="" data-art="' + name + '">') + "</span>";
  }
  function onArt(e) {
    const img = e.target, name = img && img.dataset && img.dataset.art;
    if (img && img.dataset && img.dataset.ph && e.type === "error") {      // お宝の仮の絵（icon を見る）
      iconMissing[img.dataset.id] = true;
      const span = document.createElement("span");
      span.className = "art icon-ph " + img.dataset.ph;
      return img.replaceWith(span);
    }
    if (!name) return;
    artFound[name] = e.type === "load";
    if (e.type === "load") img.parentNode.classList.add("drawn"); else img.remove();
  }
  document.addEventListener("load", onArt, true);
  document.addEventListener("error", onArt, true);

  // 運で出たものを見せる札。豆知識（fact）を必ずいっしょに出す（運で出た瞬間に学べるように）。タップで閉じる
  // rows：[{ pic: 絵, label: 小さい見出し, name: 何が出たか, effect: 効果の説明, fact: 豆知識, kind: 見た目の種類 }]
  async function luckCard(flow, heading, rows, kind) {
    const el = document.createElement("div");
    el.className = "luck" + (kind ? " luck-" + kind : "");     // 種類の名前は luck- をつけて、絵の名前とぶつからないようにする
    el.innerHTML = '<div class="luck-card">' + (heading ? "<h2>" + r(heading) + "</h2>" : "") +
      rows.map(function (x) {
        return '<div class="luck-row ' + (x.kind || "") + '"><span class="prize-pic">' + x.pic + "</span>" +
          "<div>" + (x.label ? "<small>" + r(x.label) + "</small>" : "") + "<b>" + r(x.name) + "</b>" + (x.effect ? "<p>" + r(x.effect) + "</p>" : "") + "</div>" +
          '<p class="mame"><span>' + r("{豆知識|まめちしき}") + "</span>" + r(x.fact) + "</p></div>";
      }).join("") +
      '<p class="luck-next">' + r("タップでつぎへ") + "</p></div>";
    screen.appendChild(el);
    await waitTap(flow);
    el.remove();
  }

  // その町の工芸の豆知識を1つ（コインなど、それ自体に豆知識がないものが出たとき用）
  function cityFact(cityId) {
    const list = DENTOME.treasures.concat(DENTOME.cards).filter(function (d) { return d.city === cityId && d.fact; });
    return list[Math.floor(Math.random() * list.length)].fact;
  }

  // ---------- 今日の天気 ----------
  // 行き先が決まったら、天気のルーレットを1回回す。天気は旅のあいだ、上の帯のすみに出る（タップで豆知識）
  let weatherNow = null;
  function weatherArt(w, cls) { return art("luck-weather-" + w.id, "weather " + w.id + " " + (cls || "")); }

  async function weatherRoulette(flow, t, city) {
    const list = DENTOME.luck.weather, w = t.weather || E.chooseWeather(t);    // テストで天気を決めていたら、その天気で止まる
    place.innerHTML = r(city.name) + "<small>" + r("{今日|きょう}の{天気|てんき}") + "</small>";
    show(
      '<h1 class="heading">' + r("{今日|きょう}の{天気|てんき}は？") + "</h1>" +
      '<div class="sky">' + list.map(function (x) {
        return '<div class="sky-cell" id="sky-' + x.id + '">' + weatherArt(x) + "<b>" + r(x.name) + "</b></div>";
      }).join("") + "</div>", "fly weather-pick");
    // だんだんゆっくりになりながら、天気を順番に光らせる。最後は今日の天気で止まる
    const hops = 7, n = list.length, last = list.indexOf(w);
    for (let i = 0; i < hops; i++) {
      lightSky(list[(((last - (hops - 1 - i)) % n) + n) % n]);
      S.play("weatherSpin");
      if (await wait(flow, B.weatherSpinMs * 2 * (i + 1) / (hops * (hops + 1)))) break;
    }
    lightSky(w);
    S.play("weatherStop");
    FX.pop($("sky-" + w.id), 1.15);
    FX.burst($("sky-" + w.id), 18, 6);
    setWeather(w);
    await wait(flow, B.weatherStopMs);
    await luckCard(flow, "{今日|きょう}の{天気|てんき}", [weatherRow(w)], "weather");
  }
  function lightSky(w) {
    document.querySelectorAll(".sky-cell").forEach(function (c) { c.classList.toggle("on", c.id === "sky-" + w.id); });
  }
  function weatherRow(w) { return { pic: weatherArt(w), name: w.name, effect: w.text, fact: w.fact }; }

  // 上の帯の天気のボタン。旅のあいだだけ出る
  function setWeather(w) {
    weatherNow = w;
    const b = $("btn-weather");
    b.hidden = !w;
    b.innerHTML = w ? weatherArt(w) : "";
    b.parentNode.classList.toggle("has-weather", !!w);    // スマホでは、上の帯を少しつめて場所の名前を入れる
    b.setAttribute("aria-label", "今日の天気" + (w ? "：" + w.name.replace(/\{([^|{}]+)\|[^|{}]+\}/g, "$1") : ""));
  }
  // 天気の豆知識を見せる。設定と同じ板を使うので、見ている間は制限時間が止まる
  function openWeather() {
    const w = weatherNow;
    if (!w) return;
    panel.hidden = false;
    panel.innerHTML = '<div class="sheet weather-sheet"><h2>' + r("{今日|きょう}の{天気|てんき}：" + w.name) + "</h2>" +
      '<div class="w-big">' + weatherArt(w) + "<p>" + r(w.text) + "</p></div>" +
      '<p class="mame"><span>' + r("{豆知識|まめちしき}") + "</span>" + r(w.fact) + "</p>" +
      '<button class="big main" data-do="close" type="button">' + r("{閉|と}じる") + "</button></div>";
  }
  $("btn-weather").addEventListener("click", function () { S.play("tap"); openWeather(); });

  // ---------- 福引き ----------
  // 工房をクリアしたあと、市場の前に。工房で正解した数だけ回せる
  const BALL_RANK = ["white", "red", "blue", "gold"];   // うしろほど良い玉。いちばん良い玉の音を鳴らす
  const BALL_SOUND = { white: "ballWhite", red: "ballRed", blue: "ballBlue", gold: "ballGold" };
  function ball(b, cls, style) { return art("luck-ball-" + b.id, "ball " + b.id + " " + (cls || ""), style); }

  async function fukubiki(flow, t) {
    let left = E.fukubikiSpins(t);
    if (!left) return;         // 1問も正解していなければ回せない
    S.bgm("bgmMarket");
    show(
      '<h1 class="heading">' + r("{福引|ふくび}き") + "<small>" + r("{工房|こうぼう}で{正解|せいかい}した{数|かず}だけ{回|まわ}せるよ") + "</small></h1>" +
      '<div class="gara-box">' + art("luck-garagara", "garagara") + '<div class="tray" id="tray"></div></div>' +
      '<p class="spins" id="spins"></p>' +
      '<div class="fuku-buttons" id="fuku-buttons"></div>', "fukubiki");
    function paintLeft() {
      place.innerHTML = r("{福引|ふくび}き") + "<small>" + r("のこり " + left + "{回|かい}") + "</small>";
      $("spins").innerHTML = r("のこり ") + "<b>" + left + "</b>" + r("{回|かい}");
    }
    while (left > 0) {
      paintLeft();
      $("fuku-buttons").innerHTML = '<button class="big main" data-pick="one" type="button">' + r("{回|まわ}す") + "</button>" +
        (left > 1 ? '<button class="big" data-pick="all" type="button">' + r("まとめて{回|まわ}す（" + left + "{回|かい}）") + "</button>" : "");
      const n = (await waitPick(flow)).dataset.pick === "all" ? left : 1;
      $("fuku-buttons").innerHTML = "";
      const results = [];
      for (let i = 0; i < n; i++) results.push(E.spinFukubiki(t));
      left -= n;
      paintLeft();
      await spinShow(flow, results);
      const gold = results.some(function (x) { return x.type === "invitation"; });
      await luckCard(flow, n > 1 ? "{福引|ふくび}きの{結果|けっか}" : "", results.map(function (x) { return prizeRow(x, t); }), gold ? "gold" : "");
    }
  }

  // ガラガラを回して、玉を出す（タップで早送り。ぜんぶで B.luckMs 以内）
  async function spinShow(flow, results) {
    const gara = document.querySelector(".garagara");
    gara.classList.remove("turn"); void gara.offsetWidth; gara.classList.add("turn");
    S.play("fukuSpin");
    const skipped = await wait(flow, B.fukuSpinMs);
    gara.classList.remove("turn");
    $("tray").innerHTML = results.map(function (x, i) {
      return ball(x.ball, "out", "animation-delay:" + i * 0.05 + "s");
    }).join("");
    const best = results.reduce(function (a, x) { return Math.max(a, BALL_RANK.indexOf(x.ball.id)); }, 0);
    S.play(BALL_SOUND[BALL_RANK[best]]);
    FX.burst($("tray").lastChild, best >= 2 ? 26 : 12, best >= 2 ? 8 : 5);
    if (BALL_RANK[best] === "gold") { S.play("invite"); FX.flash(); FX.goldRain(60, 18); }
    if (!skipped) await wait(flow, B.fukuBallMs);
  }

  // 福引きで出たものを、札の1行にする
  function prizeRow(x, t) {
    const b = x.ball, mark = ball(b, "badge");
    if (x.type === "card") return {
      pic: icon(x.data) + mark, kind: b.id, fact: x.data.fact, effect: x.data.text,
      label: b.name + "　カードを1{枚|まい}", name: x.data.name
    };
    if (x.type === "treasure") return {
      pic: icon(x.data) + mark, kind: b.id, fact: x.data.fact, effect: x.data.text,
      label: b.name + "　お{宝|たから}を1つ", name: x.data.name
    };
    if (x.type === "invitation") return {
      pic: art("luck-invitation", "invitation") + mark, kind: "gold",
      effect: "{次|つぎ}の{工房|こうぼう}の{前|まえ}に、ボーナスステージ（{福島県|ふくしまけん}{浪江町|なみえまち}）へ{寄|よ}り{道|みち}できる",
      fact: DENTOME.crafts.find(function (c) { return c.id === "obori-soma"; }).description,
      label: b.name, name: "{浪江町|なみえまち}への{招待状|しょうたいじょう}！"
    };
    return {
      pic: '<img src="assets/coin.png" alt="">' + mark, kind: b.id, fact: cityFact(t.cityId),
      effect: x.full ? "お{宝|たから}がいっぱいなので、かわりにコイン。{旅|たび}のあとにもらえるよ" : "{旅|たび}のあとに、ほかのコインといっしょにもらえるよ",
      label: b.name, name: "コイン" + x.coins + "{枚|まい}"
    };
  }

  // ---------- 原石わり（甲府の旅だけ）----------
  // 原石をタップすると割れて、中の石が運で決まる。めずらしい石ほど派手に光る
  const RARITY = ["", "ふつうの{石|いし}", "めずらしい{石|いし}", "とてもめずらしい{石|いし}"];
  function gemArt(s) { return art("luck-gem-" + s.id, "gem " + s.id); }

  async function stoneBreak(flow, t, city) {
    const exam = E.isExam(t);
    place.innerHTML = r(city.name) + "<small>" + r("{原石|げんせき}わり") + "</small>";
    show(
      '<h1 class="heading">' + r("{原石|げんせき}をもらった！") + "<small>" +
        r(exam ? "{親方|おやかた}の{試験|しけん}に{合格|ごうかく}したごほうび" : "{問題|もんだい}に{全部|ぜんぶ}{正解|せいかい}したごほうび") + "</small></h1>" +
      '<button class="stone-box" id="stone-box" data-pick="crack" type="button" aria-label="原石を割る">' +
        art("luck-stone", "stone") + '<span class="gem-slot" id="gem-slot"></span></button>' +
      '<p class="stone-tap" id="stone-tap">' + r("タップして{割|わ}ろう") + "</p>", "stone-screen");
    await waitPick(flow);
    const res = E.breakStone(t), s = res.stone, box = $("stone-box");
    // ひびが入る → 割れて石が出る（タップで早送り。ぜんぶで B.luckMs 以内）
    $("stone-tap").innerHTML = "";
    box.removeAttribute("data-pick");      // 1回割ったら、もう押せない
    box.classList.add("crack");
    FX.shake(box, 6);
    S.play("tap");
    const skipped = await wait(flow, B.stoneCrackMs);
    box.classList.add("open", "r" + s.rarity);
    $("gem-slot").innerHTML = gemArt(s);
    S.play("stone" + Math.min(3, s.rarity));
    FX.burst($("gem-slot"), 10 + s.rarity * 10, 4 + s.rarity * 2);
    if (s.rarity >= 2) FX.ring($("gem-slot"), 70 + s.rarity * 20);
    if (s.rarity >= 3) { FX.flash(); FX.goldRain(70, 20); }
    $("stone-tap").innerHTML = r(s.name + "！");
    if (!skipped) await wait(flow, B.stoneShowMs);
    await luckCard(flow, "{原石|げんせき}の{中|なか}から…", stoneRows(res), s.rarity >= 3 ? "gold" : "");
  }
  function stoneRows(x) {
    const s = x.stone;
    const effect = x.afterExam ? "{試験|しけん}のあとなので、{効果|こうか}のかわりにコイン" + x.coins + "{枚|まい}（{旅|たび}のあとにもらえる）"
      : x.full ? "お{宝|たから}がいっぱいなので、かわりにコイン" + x.coins + "{枚|まい}（{旅|たび}のあとにもらえる）" : s.text;
    const rows = [{ pic: gemArt(s), label: RARITY[s.rarity] || "", name: s.name, effect: effect, fact: s.fact, kind: "r" + s.rarity }];
    if (x.type === "treasure") rows.push({ pic: icon(x.data), label: "{甲府|こうふ}のお{宝|たから}", name: x.data.name, effect: x.data.text, fact: x.data.fact });
    return rows;
  }

  // ---------- ボーナスステージ（浪江町・大堀相馬焼）----------
  // 福引きの金の玉（招待状）をもらったら、次の工房へ行く前に寄り道する。
  // チームが取材した工芸なので、落ち着いた雰囲気にする（得点・制限時間・手札はない。まちがえても旅は終わらない）
  async function bonusStage(flow, t, city) {
    const town = DENTOME.cities.find(function (c) { return c.bonus; });
    const craft = DENTOME.crafts.find(function (c) { return c.bonus; });
    t.bonusDone = true;
    S.bgm("bgmTitle");
    await flyBonus(flow, t, town);
    my.namieVisited = true;
    SAVE.commit();

    place.innerHTML = r(town.name) + "<small>ボーナスステージ</small>";
    await banner(flow, "ボーナスステージ", town.pref + town.name + "・" + craft.name);
    const qs = E.namieQuestions(my.namieSeen);
    let correct = 0;
    for (let i = 0; i < qs.length; i++) {
      if (await namieQuestion(flow, town, qs[i], i, qs.length)) correct++;
    }
    await kiln(flow, t, town, craft, correct);
    if (correct === qs.length) await maboroshiShow(flow, t);

    place.innerHTML = r(city.name);
    await banner(flow, city.name + "にもどる", "{旅|たび}のつづき", "back");
  }

  // 浪江町へ飛ぶ（短い演出。タップで早送り）
  async function flyBonus(flow, t, town) {
    show('<h1 class="heading" id="fly-title">' + r("{寄|よ}り{道|みち}") + "</h1>" + mapHtml(), "fly");
    place.innerHTML = r("{寄|よ}り{道|みち}");
    const pin = $("pin-" + town.id);
    light(DENTOME.cities.find(function (c) { return c.id === t.cityId; }));
    S.play("invite");
    if (await wait(flow, B.bonusFlyMs / 2)) return;
    FX.fly($("pin-" + t.cityId), pin);
    pin.classList.remove("secret");
    pin.querySelector("b").innerHTML = r(town.name);
    light(town);
    $("fly-title").innerHTML = r(town.name + "へ！");
    FX.pop($("fly-title"), 1.2);
    FX.burst(pin, 24, 7);
    S.play("arrive");
    await wait(flow, B.bonusFlyMs / 2);
  }

  // 大堀相馬焼の問題を1問。制限時間はなく、解説を読んだら自分で「つぎへ」を押す。正解なら true
  async function namieQuestion(flow, town, q, i, n) {
    place.innerHTML = r(town.name) + "<small>" + r("{問|もん}" + (i + 1) + "/" + n) + "</small>";
    const choices = E.shuffle(q.choices.map(function (c, k) { return { text: c, right: k === 0 }; }));
    show(
      '<h2 class="namie-head">' + r("{大堀相馬焼|おおぼりそうまやき}の{問題|もんだい}　" + (i + 1) + "/" + n) + "</h2>" +
      '<div class="paper" id="paper"><p>' + r(q.q) + "</p></div>" +
      '<div class="choices" id="choices">' + choices.map(function (c, k) {
        return '<button class="choice" data-pick="' + k + '" type="button"><span>' + r(c.text) + "</span></button>";
      }).join("") + "</div>" +
      '<div class="namie-next" id="namie-next"></div>', "namie");
    const b = await waitPick(flow), choice = choices[b.dataset.pick];
    Array.from($("choices").children).forEach(function (el, k) {
      el.removeAttribute("data-pick");
      el.classList.add(choices[k].right ? "right" : choices[k] === choice ? "wrong" : "dim");
    });
    $("paper").className = "paper " + (choice.right ? "ok" : "ng");
    $("paper").innerHTML = "<h3>" + r(choice.right ? "{正解|せいかい}！" : "{答|こた}えを{見|み}てみよう") + "</h3><p>" + r(q.explain) + "</p>";
    S.play(choice.right ? "correct" : "wrong");
    if (!my.namieSeen.includes(q.id)) { my.namieSeen.push(q.id); SAVE.commit(); }
    $("namie-next").innerHTML = '<button class="big main" data-pick="next" type="button">' + r(i + 1 < n ? "つぎへ" : "{窯出|かまだ}しへ") + "</button>";
    await waitPick(flow);
    S.play("tap");
    return choice.right;
  }

  // 窯出し。正解した数だけ器を焼いて、器ごとに青ひびの出かたが運で決まる
  async function kiln(flow, t, town, craft, count) {
    place.innerHTML = r(town.name) + "<small>" + r("{窯出|かまだ}し") + "</small>";
    show(
      '<h1 class="heading">' + r("{窯出|かまだ}し") + "<small>" + r(count ? "{正解|せいかい}した{数|かず}だけ、{器|うつわ}を{窯|かま}に{入|い}れたよ" : "{今回|こんかい}は、{器|うつわ}を{焼|や}けなかった") + "</small></h1>" +
      '<div class="kiln-box" id="kiln-box">' + art("luck-kiln", "kiln") +
        '<div class="wares" id="wares">' + Array.from({ length: count }, function (_, i) { return art("luck-ware", "ware", "animation-delay:" + i * 0.12 + "s"); }).join("") + "</div></div>" +
      '<div id="kiln-next"></div>', "namie kiln-screen");
    if (!count) {
      // 正解が0のときは運を回さない（運が回るのは、正解したあとだけ）。工芸の説明だけ読んで、旅にもどる
      $("kiln-next").innerHTML = '<p class="mame"><span>' + r("{豆知識|まめちしき}") + "</span>" + r(craft.description) + "</p>" +
        '<button class="big main" data-pick="next" type="button">' + r("{旅|たび}にもどる") + "</button>";
      await waitPick(flow);
      return;
    }
    const results = E.fireKiln(t, count);
    $("kiln-box").classList.add("fire");
    S.play("kiln");
    const skipped = await wait(flow, B.kilnMs / 2);
    // 器を出して、青ひびの入りかたを見せる
    $("wares").innerHTML = results.map(function (x, i) {
      return art("luck-ware-" + x.kiln.id, "ware out " + x.kiln.id, "animation-delay:" + i * 0.08 + "s");
    }).join("");
    $("kiln-box").classList.remove("fire");
    const best = results.some(function (x) { return x.kiln.id === "migoto"; });
    if (best) { S.play("ballGold"); FX.burst($("wares"), 30, 8); } else S.play("getItem");
    if (!skipped) await wait(flow, B.kilnMs / 2);
    await luckCard(flow, "{窯出|かまだ}しの{結果|けっか}", results.map(kilnRow), best ? "gold" : "");
  }
  function kilnRow(x, i) {
    const k = x.kiln, ware = art("luck-ware-" + k.id, "ware " + k.id + (x.type === "treasure" ? " badge" : ""));
    const label = "{器|うつわ}" + (i + 1) + "：" + k.name;
    if (x.type === "treasure") return { pic: icon(x.data) + ware, label: label, name: x.data.name, effect: x.data.text, fact: x.data.fact, kind: "migoto" };
    if (x.type === "mult") return { pic: ware, label: label, name: "{倍率|ばいりつ}+" + x.add, effect: k.text, fact: k.fact };
    return {
      pic: ware, label: label, name: "コイン" + x.coins + "{枚|まい}", fact: k.fact,
      effect: x.full === "all" ? "{大堀相馬焼|おおぼりそうまやき}のお{宝|たから}はもう{持|も}っているので、かわりにコイン（{旅|たび}のあとにもらえる）"
        : x.full ? "お{宝|たから}がいっぱいなので、かわりにコイン（{旅|たび}のあとにもらえる）" : k.text
    };
  }

  // 3問とも正解：大堀相馬焼の二重焼（幻）を必ずもらえる（知識で確定できるように）
  async function maboroshiShow(flow, t) {
    const res = E.maboroshi(t), d = res.data;
    S.play("maboroshi");
    FX.flash();
    FX.goldRain(80, 22);
    await luckCard(flow, "{全問|ぜんもん}{正解|せいかい}のごほうび", [{
      pic: '<span class="mabo-pic">' + icon(d) + "</span>", kind: "maboroshi",
      label: "{幻|まぼろし}のお{宝|たから}", name: d.name, fact: d.fact,
      effect: res.type === "coin" ? "もう{持|も}っているので、かわりにコイン" + res.coins + "{枚|まい}（{旅|たび}のあとにもらえる）"
        : res.type === "full" ? d.text + "　お{宝|たから}がいっぱいなので、{次|つぎ}の{画面|がめん}で{入|い}れかえるか{決|き}めよう" : d.text
    }], "maboroshi");
    if (res.type !== "full") return;
    // お宝がいっぱいのとき：どれと入れかえるか選ぶ（入れかえないなら、かわりにコイン）
    place.innerHTML = r("どれと{入|い}れかえる？");
    show(
      '<h1 class="heading">' + r("どれと{入|い}れかえる？") + "<small>" + r(d.name) + "</small></h1>" +
      '<div class="goods">' + t.treasures.map(function (x, i) {
        return '<button class="good treasure" data-pick="' + i + '" type="button">' + icon(x.data) +
          "<span><b>" + r(x.data.name) + '</b><em class="effect">' + r(x.data.text) + "</em></span></button>";
      }).join("") + "</div>" +
      '<button class="big" data-pick="keep" type="button">' + r("{入|い}れかえない（コイン" + B.nijuyakiCoins + "{枚|まい}）") + "</button>", "market");
    const b = await waitPick(flow);
    const index = b.dataset.pick === "keep" ? null : Number(b.dataset.pick);
    E.swapTreasure(t, index, d);
    S.play(index === null ? "coin" : "getItem");
    b.classList.add("taken");
    await wait(flow, 500);
  }

  // ---------- 市場 ----------
  // 絵がまだないお宝（浪江町の青ひび・走り駒）は、CSSで描いた仮の器にする。絵を assets/ に置けば、その絵が出る
  const ICON_PH = { "t-obori-aohibi": "aohibi", "t-obori-hashirigoma": "koma" };
  const iconMissing = {};
  function icon(d) {
    const ph = ICON_PH[d.id];
    if (ph && iconMissing[d.id]) return '<span class="art icon-ph ' + ph + '"></span>';
    return '<img src="' + d.image + '" alt=""' + (ph ? ' data-ph="' + ph + '" data-id="' + d.id + '"' : "") + ">";
  }
  function slots(t) {
    let html = "";
    for (let i = 0; i < B.maxTreasures; i++) html += t.treasures[i] ? slot(t, t.treasures[i].data) : '<div class="slot"></div>';
    return html;
  }
  // 持っているお宝1つ。今日の天気で強くなっているお宝には、天気の印をつける
  function slot(t, d) {
    const boosted = E.weatherBoost(t, d) > 1;
    return '<div class="slot' + (boosted ? " boost" : "") + (d.rarity === "maboroshi" ? " maboroshi" : "") + '">' + icon(d) + (boosted ? weatherArt(t.weather, "w-badge") : "") + "</div>";
  }
  function badges(t, item) {
    if (item.type === "card") return '<span class="tag card-tag">カード ' + r(B.cardCopies + "{枚|まい}") + "</span>";
    return item.data.tags.map(function (g) { return '<span class="tag">' + r(DENTOME.tagNames[g]) + "</span>"; }).join("") +
      (E.weatherBoost(t, item.data) > 1 ? '<span class="tag weather-tag">' + r(t.weather.name + "で{効果|こうか}×" + t.weather.mult) + "</span>" : "");
  }

  function goods(t, offer) {
    return offer.map(function (item, i) {
      const d = item.data, set = item.type === "treasure" && E.wouldSet(t, d);
      return '<button class="good ' + item.type + '" data-pick="' + i + '" type="button">' + icon(d) +
        "<span><b>" + r(d.name) + "</b>" +
        '<em class="tags">' + badges(t, item) + "</em>" +
        '<em class="effect">' + r(d.text) + "</em>" +
        '<em class="fact">' + r(d.fact) + "</em>" +
        (set ? '<em class="set">' + r(DENTOME.tagNames[set] + "そろい！ さらに ×" + B.tagSetMult) + "</em>" : "") +
        "</span></button>";
    }).join("");
  }

  async function market(flow, t) {
    S.bgm("bgmMarket");
    place.innerHTML = r("{市場|いちば}") + "<small>" + r("1つ{選|えら}ぼう") + "</small>";
    let offer = E.marketOffer(t), seen = offer.map(function (o) { return o.data; }), b;
    show(
      '<div class="stall"><div class="slots" id="slots">' + slots(t) + '</div><div id="reroll"></div></div>' +
      '<div class="goods" id="goods">' + goods(t, offer) + "</div>", "market");

    for (;;) {
      // 入れかえボタン。コインが足りないときは押せない（入れかえが使えない段位では出さない）
      const cost = E.rerollCost(t), can = my.coins >= cost;
      if (E.has(t, "reroll")) $("reroll").innerHTML = "<" + (can ? 'button type="button" data-pick="reroll"' : "div") + ' class="reroll' + (can ? "" : " off") + '">' +
        "<b><span>" + r("{品|しな}を{入|い}れかえる") + "</span>" + coinTag(cost) + "</b><small>" + r("{持|も}っているコイン " + num(my.coins)) + "</small></" + (can ? "button" : "div") + ">";
      b = await waitPick(flow);
      if (b.dataset.pick !== "reroll") break;
      my.coins -= cost;
      SAVE.commit();
      S.play("coin");
      FX.coins(b, 12);
      offer = E.reroll(t, seen);
      seen = seen.concat(offer.map(function (o) { return o.data; }));
      $("goods").innerHTML = goods(t, offer);
      $("goods").classList.remove("deal"); void $("goods").offsetWidth; $("goods").classList.add("deal");
      screen.scrollTop = 0;
    }

    E.take(t, offer[b.dataset.pick]);
    S.play("getItem");
    b.classList.add("taken");
    $("slots").innerHTML = slots(t);
    FX.burst(b.querySelector("img"), 30, 8);
    await wait(flow, 500);
  }

  // ---------- 結果 ----------
  async function result(flow, info) {
    inTrip = false;
    setWeather(null);
    const t = info.trip, ri = t.rankIndex, clear = E.passedExam(t), gain = E.coins(t), record = t.score > (my.rankBest[ri] || 0);
    const finished = E.isCleared(t) && E.isFinal(t);     // 選んだ長さの修行を、最後までやりとげた
    const before = openRanks();
    my.coins += gain;
    my.trips++;
    if (clear) { my.passed++; my.rankPasses[ri] = (my.rankPasses[ri] || 0) + 1; }
    if (record) my.rankBest[ri] = t.score;
    if (t.score > my.best) my.best = t.score;
    SAVE.commit();
    const opened = openRanks() > before ? before : -1;     // 新しく開いた段位（なければ -1）
    place.innerHTML = r("{旅|たび}の{結果|けっか}");
    S.bgm("bgmTitle");
    S.play("result");
    show(
      '<h1 class="heading">' + r(clear ? "{親方|おやかた}に{認|みと}められた！" : finished ? "{修行|しゅぎょう}をやりとげた！" : E.isExam(t) ? "{親方|おやかた}の{試験|しけん}まで" : (t.workshop + 1) + "つ{目|め}の" + (t.workshopId ? "{修行|しゅぎょう}" : "{工房|こうぼう}") + "まで") + "</h1>" +
      '<div class="final"><b id="final">0</b>' + r("{点|てん}") + "</div>" +
      '<p class="facts">' + r(t.rank.name + "　{正解|せいかい} " + t.correctCount + "/" + t.answered + "{問|もん}　{最高|さいこう}の1{問|もん} " + num(t.best) + "{点|てん}") + "</p>" +
      (record ? '<p class="newbest">' + r(t.rank.name + "の{最高|さいこう}{記録|きろく}！") + "</p>" : "") +
      (opened >= 0 ? rankUpBox(opened) : "") +
      '<p class="gaincoin" id="gaincoin"><img src="assets/coin.png" alt="">+<b id="coin-num">0</b><small>' + r("ぜんぶで " + num(my.coins) + "{枚|まい}") + "</small></p>" +
      '<div class="slots">' + slots(t) + "</div>" +
      linksBox() +
      (t.mistakes.length
        ? '<h2 class="sub">' + r("まちがえた{問題|もんだい}のふりかえり") + "</h2>" + t.mistakes.map(review).join("")
        : '<p class="perfect">' + r("{全問|ぜんもん}{正解|せいかい}！ お{見事|みごと}！") + "</p>") +
      '<div class="again"><button class="big main" data-pick="again" type="button">' + r("もう1{回|かい}") + "</button>" +
      '<div class="pair"><button class="small" data-pick="collection" type="button">コレクション' + (canCollect() ? '<span class="new">' + r("{集|あつ}められるよ") + "</span>" : "") + "</button>" +
      '<button class="small" data-pick="title" type="button">タイトルへ</button></div></div>', "result");
    FX.countUp($("final"), 0, t.score, 800);
    FX.countUp($("coin-num"), 0, gain, 900);
    if (clear) { FX.flash(); FX.goldRain(90, 22); }
    if (opened >= 0) setTimeout(function () { if (flow.alive()) S.play("collect"); }, 900);
    setTimeout(function () { if (flow.alive()) { S.play("coin"); FX.coins($("gaincoin"), Math.min(24, 6 + Math.round(gain / 5))); } }, 500);
    const b = await waitPick(flow);
    S.play("tap");
    if (b.dataset.pick === "rankup") { my.rank = opened; SAVE.commit(); return run(trip, info.arg); }
    if (b.dataset.pick === "again") run(trip, info.arg);
    else run(b.dataset.pick === "collection" ? collection : title);
  }

  // ---------- ワークショップと購入ページ（中学生以上の人だけ） ----------
  // data/links.js でリンクが入っているものだけを、学年が「中学生以上」の人に、旅の結果の画面で出す。
  // DENTOME.linksPreview が true のときは、リンクがまだ空のものも「準備中」として出す（公開前の仮のページ用）
  function linkList(kind) {
    return ((DENTOME.links || {})[kind] || []).filter(function (l) { return safeUrl(l.url) || DENTOME.linksPreview; });
  }
  // 開いてよいアドレス：https:// から始まるもの、またはこのゲームの中のページ（shop.html#shop など）
  function safeUrl(u) { return /^(https?:\/\/[^\s"'<>]+|[a-z0-9_-]+\.html(#[a-z0-9_-]+)?)$/i.test(u || "") ? u : ""; }
  function attr(s) { return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
  function linksBox() {
    if (gradeOf(my.grade).id !== "jh") return "";
    const ws = linkList("workshop"), shop = linkList("shop");
    if (!ws.length && !shop.length) return "";
    return '<section class="ext-links"><h2 class="ext-head">' + r("{工芸|こうげい}にふれてみよう") + "</h2>" +
      ws.map(function (l, i) {
        return '<button class="ext-card" data-ext="workshop-' + i + '" type="button">' + (l.image ? '<img src="' + attr(l.image) + '" alt="">' : "") +
          "<span><em>ワークショップ</em><b>" + r(l.name) + "</b>" + (l.about ? "<small>" + r(l.about) + "</small>" : "") + "</span></button>";
      }).join("") +
      shop.map(function (l, i) {
        return '<button class="ext-btn" data-ext="shop-' + i + '" type="button"><b>' + r(l.name) + "</b>" + (l.about ? "<small>" + r(l.about) + "</small>" : "") + "</button>";
      }).join("") +
      (ws.concat(shop).some(function (l) { return !safeUrl(l.url); }) ? '<p class="ext-note">' + r("{仮|かり}のページ：リンクは{準備中|じゅんびちゅう}です") + "</p>" : "") +
      "</section>";
  }
  // ボタンを押したら「ゲームの外のページをひらきます」の板を出す。開くのは「ひらく」を押したときだけ
  screen.addEventListener("click", function (e) {
    const b = e.target.closest("[data-ext]");
    if (!b) return;
    const p = b.dataset.ext.split("-"), l = linkList(p[0])[Number(p[1])];
    if (l) openExt(l.site || l.name, l.url, p[0]);
  });
  // 「ゲームの外のページをひらきます」の板。開くのは「ひらく」を押したときだけ（kind：shop・workshop・YouTube・home）
  // そのほかのページのボタン（工房・工芸の links。{ name, url }）。押すと「ゲームの外のページをひらきます」の板
  function extLinkButtons(list) {
    return (list || []).filter(function (l) { return safeUrl(l.url); }).map(function (l, i) {
      return '<button class="ws-link" data-ext-link="' + i + '" type="button">' + r(l.name) + "</button>";
    }).join("");
  }
  function bindExtLinks(list, prefix) {
    const ok = (list || []).filter(function (l) { return safeUrl(l.url); });
    screen.querySelectorAll("[data-ext-link]").forEach(function (b) {
      b.addEventListener("click", function () { const l = ok[Number(b.dataset.extLink)]; openExt((prefix || "") + l.name, l.url, "home"); });
    });
  }
  function openExt(site, link, kind) {
    const url = safeUrl(link);
    const note = {
      shop: "{中学生|ちゅうがくせい}・{高校生|こうこうせい}のみなさんは、お{買|か}い{物|もの}をするときは、おうちの{人|ひと}と{相談|そうだん}してね。",
      workshop: "{中学生|ちゅうがくせい}・{高校生|こうこうせい}のみなさんは、{申|もう}しこむときは、おうちの{人|ひと}と{相談|そうだん}してね。",
      YouTube: "YouTube のページが{開|ひら}きます。{見|み}おわったら、このページにもどってきてね。",
      home: "{見|み}おわったら、このページにもどってきてね。"
    }[kind] || "";
    S.play("tap");
    panel.hidden = false;
    panel.innerHTML = '<div class="sheet"><h2>' + r("ゲームの{外|そと}のページをひらきます") + "</h2>" +
      '<p class="ext-site">' + r(site) + "</p>" +
      (url
        ? (note ? '<p class="ext-small">' + r(note) + "</p>" : "") +
          '<a class="big main" href="' + attr(url) + '" target="_blank" rel="noopener" data-do="close">ひらく</a>'
        : '<p class="ext-small">' + r("リンクは{準備中|じゅんびちゅう}です。") + "</p>") +
      '<button class="big" data-do="close" type="button">もどる</button></div>';
  }

  // 新しい段位が開いたお知らせ。新しく出てくるしくみを1行ずつ説明する
  function rankUpBox(i) {
    const k = B.ranks[i], prev = B.ranks[i - 1].systems;
    return '<div class="rankup"><h2>' + r(k.name + "の{段位|だんい}がひらいた！") + "</h2>" +
      '<p class="rankup-about">' + r(k.name + "では、こんなしくみが{加|くわ}わるよ") + "</p><ul>" +
      k.systems.filter(function (x) { return !prev.includes(x); }).map(function (x) { return "<li>" + r(B.systemNames[x]) + "</li>"; }).join("") +
      '</ul><button class="big main" data-pick="rankup" type="button">' + r(k.name + "で{旅|たび}に{出|で}る") + "</button>" +
      '<p class="rankup-note">' + r("{旅|たび}に{出|で}る{前|まえ}の{画面|がめん}で、いつでも{段位|だんい}を{選|えら}べるよ") + "</p></div>";
  }

  function review(m) {
    const q = m.question;
    return '<div class="review"><p class="q">' + r(q.q) + "</p>" +
      '<p class="you">× ' + (m.picked ? r(m.picked) : r("{時間切|じかんぎ}れ")) + "</p>" +
      '<p class="ans">○ ' + r(q.choices[0]) + "</p>" +
      "<p>" + r(q.detail) + "</p></div>";
  }

  // ---------- コレクション ----------
  function coinTag(n) { return '<span class="coins"><img src="assets/coin.png" alt="コイン">' + num(n) + "</span>"; }
  // ボーナスステージの工芸（大堀相馬焼）は、浪江町に1回行くと見られる
  function isVisible(craft) {
    return !craft.bonus || my.namieVisited || craft.collection.some(function (i) { return my.owned.includes(i.id); });
  }
  function canCollect() {
    return DENTOME.crafts.some(function (c) {
      return isVisible(c) && c.collection.some(function (i) { return !my.owned.includes(i.id) && i.price <= my.coins; });
    });
  }

  async function collection(flow, focus) {
    S.bgm("bgmTitle");
    place.innerHTML = "コレクション";
    show("", "collection");
    paintCollection();
    if (focus) openItem(focus, false);       // 検索で品物を選んだとき
    for (;;) {
      const b = await waitPick(flow);
      S.play("tap");
      if (b.dataset.pick === "back") return run(choose);
      openItem(b.dataset.pick, false);
    }
  }

  function paintCollection() {
    const total = DENTOME.crafts.reduce(function (n, c) { return n + c.collection.length; }, 0);
    const top = screen.scrollTop;
    screen.innerHTML =
      '<p class="purse">' + coinTag(my.coins) + "<span>" + r("{集|あつ}めた ") + "<b>" + my.owned.length + "/" + total + "</b></span>" +
        "<span>" + r("{倍率|ばいりつ}") + " <b>+" + multText(my.owned.length * B.collectMult) + "</b></span></p>" +
      DENTOME.crafts.map(function (c) {
        if (!isVisible(c)) {
          return '<section class="craft secret"><h2>？？？</h2><p>' + r("ボーナスステージに{行|い}くと、{見|み}られるよ") + "</p></section>";
        }
        return '<section class="craft"><h2>' + r(c.name) + '</h2><div class="shelf">' + c.collection.map(function (i) {
          const have = my.owned.includes(i.id);
          return '<button class="item' + (have ? " have" : i.price <= my.coins ? " can" : "") + '" data-pick="' + i.id + '" type="button">' + icon(i) +
            (have ? "<b>" + r("{集|あつ}めた") + "</b>" : coinTag(i.price)) + "</button>";
        }).join("") + "</div></section>";
      }).join("") +
      '<button class="big" data-pick="back" type="button">もどる</button>';
    screen.scrollTop = top;
  }

  // 集めると起きることの説明
  function giftText(g) {
    const find = function (id) { return DENTOME.treasures.concat(DENTOME.cards).find(function (d) { return d.id === id; }); };
    if (g.unlock) return "{市場|いちば}に、" + (g.unlock[0] === "t" ? "お{宝|たから}" : "カード") + "「" + find(g.unlock).name + "」がならぶ";
    if (g.startCard) return "{最初|さいしょ}の{山札|やまふだ}に、カード「" + find(g.startCard).name + "」が1{枚|まい}ふえる";
    return "{福引|ふくび}きで、{金|きん}の{玉|たま}（{招待状|しょうたいじょう}）が{出|で}やすくなる";
  }

  function openItem(id, justGot) {
    const craft = DENTOME.crafts.find(function (c) { return c.collection.some(function (i) { return i.id === id; }); });
    const i = craft.collection.find(function (x) { return x.id === id; });
    const have = my.owned.includes(id), lack = i.price - my.coins;
    panel.hidden = false;
    panel.innerHTML = '<div class="sheet detail' + (have ? " have" : "") + '">' +
      (justGot ? '<p class="got">' + r("{手|て}に{入|い}れた！") + "</p>" : "") +
      '<img id="item-pic" src="' + i.image + '" alt=""><h2>' + r(i.name) + "</h2>" +
      '<p class="about">' + r(craft.description) + "</p>" +
      (i.equip ? '<p class="gift equip-note">' + r("そうび（" + DENTOME.equipLook.parts[i.equip.part].name + "）：" + equipText(i, craft)) + "</p>" : "") +
      '<p class="gift">' + r((have ? "" : "{集|あつ}めると…") + giftText(i.gift) + "。{倍率|ばいりつ}もいつも +" + B.collectMult + "。") + "</p>" +
      (have ? "" : lack > 0
        ? '<div class="big closed">' + r("あとコイン" + num(lack) + "{枚|まい}") + "</div>"
        : '<button class="big main" data-do="buy" data-id="' + id + '" type="button">' + r("コイン" + i.price + "{枚|まい}で{集|あつ}める") + "</button>") +
      '<button class="big' + (have ? " main" : "") + '" data-do="close" type="button">' + r("{閉|と}じる") + "</button></div>";
  }

  function buy(id) {
    const i = DENTOME.crafts.flatMap(function (c) { return c.collection; }).find(function (x) { return x.id === id; });
    if (my.owned.includes(id) || i.price > my.coins) return;
    my.coins -= i.price;
    my.owned.push(id);
    SAVE.commit();
    paintCollection();
    openItem(id, true);
    S.play("collect");
    FX.pop($("item-pic"), 1.3);
    FX.flash();
    FX.burst($("item-pic"), 40, 12);
    FX.goldRain(60, 20);
  }

  // ---------- 右上のボタン ----------
  // 文字の見え方を選ぶ板。設定と同じ板を使うので、見ている間は制限時間が止まる
  function openMoji() {
    panel.hidden = false;
    panel.innerHTML = '<div class="sheet"><h2>もじの みえかた</h2>' + gradeChoices('data-do="grade" data-id') +
      '<button class="big main" data-do="close" type="button">とじる</button></div>';
  }
  $("btn-moji").addEventListener("click", function () { S.play("tap"); openMoji(); });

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
        '<button class="big main" data-do="close" type="button">' + r("{閉|と}じる") + "</button>" +
        '<p class="credit">' + r("{音楽|おんがく}：PeriTune（CC BY 4.0）") + "</p>") + "</div>";
    const vol = $("vol");
    if (vol) {
      vol.addEventListener("input", function () { my.volume = vol.value / 100; S.setVolume(my.volume); });
      vol.addEventListener("change", function () { SAVE.commit(); S.play("correct"); });
    }
  }

  panel.addEventListener("click", function (e) {
    const b = e.target.closest("[data-do]");
    const act = b ? b.dataset.do : e.target === panel ? "close" : null;
    if (!act) return;
    if (act === "buy") return buy(b.dataset.id);
    if (act === "sound") { my.sound = !S.isOn(); S.setOn(my.sound); SAVE.commit(); openPanel(false); }
    if (act === "ask") openPanel(true);
    if (act === "grade") { setGrade(b.dataset.id); panel.hidden = true; }
    if (act === "close" || act === "quit") panel.hidden = true;
    if (act === "quit") run(title);
    S.play("tap");
  });

  // ---------- 始まり ----------
  applyGrade();
  S.setOn(my.sound);
  S.setVolume(my.volume);
  document.addEventListener("click", S.unlock, true);                        // 最初のタップで音を使えるようにする
  document.addEventListener("touchstart", function () {}, { passive: true }); // iPhoneで、押した瞬間にボタンを沈ませるため
  run(title);
})();
