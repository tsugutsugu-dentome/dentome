// お宝（持っているだけで効く）のデータ。もとは chat_data/treasures.js。
//
// name=名前  text=効果の説明  fact=工芸の特徴（効果のもとになった事実）  tags=素材や技法
// effect=効果の中身。数字を変えると強さが変わる（text の数字も一緒に直すこと）
// image=絵のファイル  rarity: "maboroshi"=幻のお宝（特別な光り方で見せる）
// city: "namie" のお宝は、ボーナスステージ（浪江町）でだけもらえる。市場には並ばない（もとは chat_data_v2/treasures.js）
// draft: true は、Claude Code が作った仮のお宝（内容は出典で確認したが、チームの確認はまだ）
window.DENTOME = window.DENTOME || {};
DENTOME.treasures = [
  {
    id: "t-crystal-sandan",
    city: "kofu",
    craft: "koshu-crystal",
    tags: ["石"],
    name: "{水晶|すいしょう}の{三|さん}{段|だん}みがき",
    text: "{工房|こうぼう}の1{問|もん}{目|め}は×1.2、2{問|もん}{目|め}は×1.6、3{問|もん}{目|め}は×2.5。",
    fact: "{水晶|すいしょう}は、{研磨剤|けんまざい}のつぶを0.5mm、0.05mm、0.005mmとだんだん{細|こま}かくしてみがき{上|あ}げます。",
    effect: { type: "perStageQuestionMult", values: [1.2, 1.6, 2.5] },
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/suisyo_01.html",
    image: "assets/treasure-crystal-sandan.png"
  },
  {
    id: "t-inden-urushi",
    city: "kofu",
    craft: "koshu-inden",
    tags: ["漆", "革"],
    name: "{印伝|いんでん}の{漆付|うるしづ}け",
    text: "×1.3。ほかの「{漆|うるし}」のお{宝|たから}が、2{回|かい}ずつ{発動|はつどう}する。",
    fact: "{甲州印伝|こうしゅういんでん}は、{鹿革|しかがわ}に{漆|うるし}で{模様|もよう}をつけます。{漆|うるし}は{越前漆器|えちぜんしっき}にも{使|つか}われる、{日本|にほん}の{工芸|こうげい}をつなぐ{素材|そざい}です。",
    effect: { type: "tagBoost", tag: "漆", mult: 1.3 },
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/inden_01.html",
    image: "assets/treasure-inden-urushi.png"
  },
  {
    id: "t-inden-fusube",
    city: "kofu",
    craft: "koshu-inden",
    tags: ["革"],
    name: "{印伝|いんでん}の{燻|ふす}べ",
    text: "{残|のこ}り{時間|じかん}が{半分|はんぶん}{以下|いか}で{正解|せいかい}すると、×2。じっくり{考|かんが}えてOK。",
    fact: "{燻|ふす}べ{技法|ぎほう}では、わらをもやした{煙|けむり}で、{鹿革|しかがわ}をじっくりいぶして{色|いろ}をつけます。",
    effect: { type: "slowAnswerMult", timeRatio: 0.5, mult: 2 },
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/inden_01.html",
    image: "assets/treasure-inden-fusube.png"
  },
  {
    id: "t-inshou-hoto",
    city: "kofu",
    craft: "koshu-inshou",
    tags: ["石", "木"],
    name: "はんこの{補刀|ほとう}",
    text: "まちがえた{問題|もんだい}が、{同|おな}じ{旅|たび}のあとでもう{一度|いちど}{出|で}る。そこで{正解|せいかい}すると{得点|とくてん}×3。",
    fact: "{補刀|ほとう}は、{一度|いちど}{押|お}してみて、うまく{出|で}ないところを{直|なお}す{最後|さいご}の{工程|こうてい}です。",
    effect: { type: "retryWrong", mult: 3 },
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/insyo_01.html",
    image: "assets/treasure-inshou-hoto.png"
  },
  {
    id: "t-inshou-suisho",
    city: "kofu",
    craft: "koshu-inshou",
    tags: ["石"],
    name: "{水晶|すいしょう}のはんこ",
    text: "「{石|いし}」のお{宝|たから}1つにつき、{倍率|ばいりつ}+1。",
    fact: "{山梨|やまなし}のはんこづくりは、{水晶|すいしょう}の{鉱山|こうざん}が{見|み}つかったことから{始|はじ}まりました。{水晶|すいしょう}の{手彫|てぼ}りのはんこは、{山梨|やまなし}{以外|いがい}ではほとんど{作|つく}られていません。",
    effect: { type: "tagCountMultAdd", tag: "石", add: 1 },
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/insyo_01.html",
    image: "assets/treasure-inshou-suisho.png"
  },
  {
    id: "t-grape-1300",
    city: "kofu",
    craft: "yamanashi-grape",
    tags: ["食"],
    name: "{山梨|やまなし}のぶどう",
    text: "{工房|こうぼう}を1つ{進|すす}むごとに、{基本点|きほんてん}+100。",
    fact: "{山梨|やまなし}のぶどう{栽培|さいばい}は{約|やく}1,300{年|ねん}{前|まえ}からともいわれ、{収穫量|しゅうかくりょう}は{全国|ぜんこく}1{位|い}です。",
    effect: { type: "basePerStage", add: 100 },
    source: "https://www.maff.go.jp/kanto/chiikinet/yamanashi/gaiyou/pdf/202507_gaiyou.pdf",
    image: "assets/treasure-grape-1300.png"
  },
  {
    id: "t-shikki-kasane",
    city: "sabae",
    craft: "echizen-shikki",
    tags: ["漆", "木"],
    name: "{越前漆器|えちぜんしっき}の{重|かさ}ね{塗|ぬ}り",
    text: "{正解|せいかい}するたびに{倍率|ばいりつ}×1.2が{重|かさ}なっていく。まちがえると{元|もと}にもどる。",
    fact: "{越前漆器|えちぜんしっき}は、{漆|うるし}を{塗|ぬ}っては{研|と}ぐ{作業|さぎょう}を{何度|なんど}もくり{返|かえ}して{作|つく}ります。",
    effect: { type: "multPerCorrectStack", mult: 1.2, resetOnMiss: true },
    source: "https://kougeihin.jp/craft/0517/",
    image: "assets/treasure-shikki-kasane.png"
  },
  {
    id: "t-shikki-makie",
    city: "sabae",
    craft: "echizen-shikki",
    tags: ["漆", "金"],
    name: "{越前漆器|えちぜんしっき}の{蒔絵|まきえ}",
    text: "{正解|せいかい}したとき、3{回|かい}に1{回|かい}くらい{金粉|きんぷん}が{舞|ま}って{得点|とくてん}×3。",
    fact: "{蒔絵|まきえ}では、{漆|うるし}でかいた{模様|もよう}に{金|きん}や{銀|ぎん}の{粉|こな}を{蒔|ま}いてかざります。",
    effect: { type: "randomMult", chance: 0.33, mult: 3 },
    source: "https://kougeihin.jp/craft/0517/",
    image: "assets/treasure-shikki-makie.png"
  },
  {
    id: "t-shikki-chinkin",
    city: "sabae",
    craft: "echizen-shikki",
    tags: ["漆", "金"],
    name: "{越前漆器|えちぜんしっき}の{沈金|ちんきん}",
    text: "3{問|もん}{続|つづ}けて{正解|せいかい}するたびに、{基本点|きほんてん}がずっと+150。",
    fact: "{沈金|ちんきん}では、{沈金刀|ちんきんとう}でほったところに{金箔|きんぱく}や{金粉|きんぷん}をうめこみます。",
    effect: { type: "streakBasePermanent", streak: 3, add: 150 },
    source: "https://kougeihin.jp/craft/0517/",
    image: "assets/treasure-shikki-chinkin.png"
  },
  {
    id: "t-shikki-gyomu",
    city: "sabae",
    craft: "echizen-shikki",
    tags: ["漆"],
    name: "{業務用|ぎょうむよう}{漆器|しっき}の{品|しな}ぞろえ",
    text: "{市場|いちば}にならぶ{品|しな}が、3つから4つにふえる。",
    fact: "{越前漆器|えちぜんしっき}は、{旅館|りょかん}やお{店|みせ}で{使|つか}う{業務用|ぎょうむよう}{漆器|しっき}で{全国|ぜんこく}の8{割|わり}をこえる{産地|さんち}です。",
    effect: { type: "marketChoicesAdd", add: 1 },
    source: "https://www.kansai.meti.go.jp/3-5sangyo/densan_page/densantop/densankakeru/case4hakoa.pdf",
    image: "assets/treasure-shikki-gyomu.png"
  },
  {
    id: "t-megane-titan",
    city: "sabae",
    craft: "sabae-megane",
    tags: ["金属"],
    name: "チタンのめがね",
    text: "{工房|こうぼう}ごとに1{回|かい}だけ、まちがえても{倍率|ばいりつ}とコンボが{消|き}えない。",
    fact: "{鯖江|さばえ}では、{軽|かる}くて{強|つよ}く、さびにくいチタンのめがねフレームが、{世界|せかい}ではじめて{実用|じつよう}{化|か}されました。",
    effect: { type: "missGuardPerStage", count: 1 },
    source: "https://291jobs.pref.fukui.lg.jp/files/contents/files/6356360c0c7de_append.pdf",
    image: "assets/treasure-megane-titan.png"
  },
  {
    id: "t-megane-choba",
    city: "sabae",
    craft: "sabae-megane",
    tags: ["金属"],
    name: "{帳場|ちょうば}のきそいあい",
    text: "{工房|こうぼう}で{全問|ぜんもん}{正解|せいかい}すると、{次|つぎ}の{工房|こうぼう}の{倍率|ばいりつ}+2。",
    fact: "はじめのころ、{職人|しょくにん}のグループ「{帳場|ちょうば}」どうしがきそいあって{腕|うで}をみがきました。",
    effect: { type: "perfectStageNextMultAdd", add: 2 },
    source: "https://www.nichibun-g.co.jp/data/case-study/cs_c-chiri/pdf/cs_c-chiri002_08.pdf",
    image: "assets/treasure-megane-choba.png"
  },
  {
    id: "t-megane-bungyo",
    city: "sabae",
    craft: "sabae-megane",
    tags: ["金属"],
    name: "まちじゅうの{分業|ぶんぎょう}",
    text: "{持|も}っているお{宝|たから}1つにつき、{倍率|ばいりつ}+0.5。",
    fact: "{鯖江|さばえ}では、200をこえることもある{工程|こうてい}を、{専門|せんもん}の{工場|こうじょう}や{職人|しょくにん}が{分業|ぶんぎょう}して{受|う}けもっています。",
    effect: { type: "treasureCountMultAdd", add: 0.5 },
    source: "https://291jobs.pref.fukui.lg.jp/files/contents/files/6356360c0c7de_append.pdf",
    image: "assets/treasure-megane-bungyo.png"
  },
  {
    id: "t-obori-nijuyaki",
    city: "namie",
    craft: "obori-soma",
    tags: ["土"],
    rarity: "maboroshi",
    name: "{大堀相馬焼|おおぼりそうまやき}の{二重焼|にじゅうやき}（{幻|まぼろし}）",
    text: "まちがえても{倍率|ばいりつ}が{冷|さ}めない（{何|なん}{回|かい}でも）。さらに、{親方|おやかた}の{試験|しけん}のきびしいルールを1つ{消|け}す。",
    fact: "{二重焼|にじゅうやき}は、{大|おお}きさのちがう{器|うつわ}を{二|ふた}つ{重|かさ}ねて{焼|や}いた{湯|ゆ}のみ。お{茶|ちゃ}が{冷|さ}めにくく、{熱|あつ}いお{茶|ちゃ}を{入|い}れても{持|も}ちやすい{作|つく}りです。",
    effect: { type: "keepMultOnMiss", cancelBossRules: 1 },
    source: "https://kougeihin.jp/craft/0401/",
    image: "assets/treasure-obori-nijuyaki.png"
  },
  {
    id: "t-crystal-kenma",
    city: "kofu",
    craft: "koshu-crystal",
    tags: ["石"],
    name: "{水晶|すいしょう}の{研磨|けんま}",
    text: "5{秒|びょう}{以内|いない}に{正解|せいかい}すると、×2.5。",
    fact: "{水晶|すいしょう}などの{石|いし}を、ていねいにみがいて{光|ひか}らせます。",
    effect: { type: "fastAnswerMult", seconds: 5, mult: 2.5 },
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/suisyo_01.html",
    draft: true,
    image: "assets/treasure-crystal-kenma.png"
  },
  {
    id: "t-kofu-wine",
    city: "kofu",
    craft: "kofu-food",
    tags: ["食"],
    name: "{甲府|こうふ}のワイン",
    text: "{後|あと}の{工房|こうぼう}ほど{強|つよ}くなる。2つ{目|め}×1.3、3つ{目|め}×1.7、{試験|しけん}×2.3。",
    fact: "ワインは、{時間|じかん}をかけて{寝|ね}かせると、{味|あじ}が{深|ふか}くなります。{甲府|こうふ}は、{明治|めいじ}のはじめに{日本|にほん}でいち{早|はや}くワインが{作|つく}られた{町|まち}といわれます。",
    effect: { type: "lateStageMult", values: [1, 1.3, 1.7, 2.3] },
    source: "https://www.yamanashi-kankou.jp/taste/wine/about02.html",
    draft: true,
    image: "assets/treasure-kofu-wine.png"
  },
  {
    id: "t-hoto",
    city: "kofu",
    craft: "kofu-food",
    tags: ["食"],
    name: "ほうとう",
    text: "{制限時間|せいげんじかん}+5{秒|びょう}。{正解|せいかい}すると×1.4。",
    fact: "めんを{生|なま}のまま{煮込|にこ}むので、つゆにとろみが{出|で}ます。",
    effect: { type: "timeAndMult", seconds: 5, mult: 1.4 },
    source: "https://www.maff.go.jp/j/keikaku/syokubunka/traditional-foods/menu/hoto.html",
    draft: true,
    image: "assets/treasure-hoto.png"
  },
  {
    id: "t-torimotsu",
    city: "kofu",
    craft: "kofu-food",
    tags: ["食"],
    name: "{甲府|こうふ}{鳥|とり}もつ{煮|に}",
    text: "「{食|しょく}」のお{宝|たから}1つにつき、×1.4。",
    fact: "{甘辛|あまから}いタレを{強火|つよび}でからめて、つやつやに{照|て}らせます。",
    effect: { type: "tagCountMult", tag: "食", mult: 1.4 },
    source: "https://www.maff.go.jp/j/keikaku/syokubunka/traditional-foods/menu/kosyu_torimotuni.html",
    draft: true,
    image: "assets/treasure-torimotsu.png"
  },
  {
    id: "t-obori-aohibi",
    city: "namie",
    craft: "obori-soma",
    tags: ["土"],
    name: "{大堀相馬焼|おおぼりそうまやき}の{青|あお}ひび",
    text: "{正解|せいかい}するたびに、{倍率|ばいりつ}が+0.1〜+0.3のどれかだけ{広|ひろ}がっていく（{旅|たび}の{終|お}わりまで）。{広|ひろ}がり{方|かた}は{運|うん}しだい。",
    fact: "{青|あお}ひびは、{器|うつわ}の{表面|ひょうめん}に{細|こま}かいひびが{模様|もよう}のように{広|ひろ}がる、{大堀相馬焼|おおぼりそうまやき}の{特|とく}ちょうです。",
    effect: { type: "randomMultGrowPerCorrect", min: 0.1, max: 0.3 },
    source: "https://kougeihin.jp/craft/0401/",
    image: "assets/treasure-obori-aohibi.png"
  },
  {
    id: "t-obori-hashirigoma",
    city: "namie",
    craft: "obori-soma",
    tags: ["土"],
    name: "{大堀相馬焼|おおぼりそうまやき}の{走り駒|はしりごま}",
    text: "5{秒|びょう}{以内|いない}に{正解|せいかい}すると、{速|はや}さボーナスが2{倍|ばい}。",
    fact: "{走り駒|はしりごま}は、{走|はし}る{馬|うま}の{絵柄|えがら}。この{産地|さんち}にしかない{模様|もよう}です。",
    effect: { type: "speedBonusMult", seconds: 5, mult: 2 },
    source: "https://kougeihin.jp/craft/0401/",
    image: "assets/treasure-obori-hashirigoma.png"
  }
];

// タグのよみがな
DENTOME.tagNames = {
  "漆": "{漆|うるし}", "石": "{石|いし}", "木": "{木|き}", "革": "{革|かわ}",
  "金": "{金|きん}", "金属": "{金属|きんぞく}", "土": "{土|つち}", "食": "{食|しょく}"
};
