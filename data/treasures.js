// お宝のデータ。draft: true は仮のしるし（名前・効果・特徴の文は、あとで見直す）
//
// name=名前  skill=効果の名前  text=効果の説明  trait=その工芸品の特徴（効果のもとになった事実）
// tags=素材や技法  image=絵のファイル  effect=効果の中身（数字を変えると強さが変わる）
window.DENTOME = window.DENTOME || {};
DENTOME.treasures = [
  {
    id: "echizen-urushi", name: "{越前漆器|えちぜんしっき}", skill: "{重|かさ}ね{塗|ぬ}り",
    tags: ["漆", "木"], image: "assets/treasure-echizen-urushi.png",
    text: "{正解|せいかい}するたびに ×1.2 が{積|つ}み{重|かさ}なる",
    trait: "{木|き}の{器|うつわ}に、{漆|うるし}を{何度|なんど}も{塗|ぬ}り{重|かさ}ねて{仕上|しあ}げる",
    effect: { type: "stack", mult: 1.2 },
    source: "https://www.kansai.meti.go.jp/3-5sangyo/densan_page/densantop/interview4.pdf", draft: true
  },
  {
    id: "koshu-crystal", name: "{甲州水晶|こうしゅうすいしょう}{貴石細工|きせきざいく}", skill: "{研磨|けんま}",
    tags: ["石"], image: "assets/treasure-koshu-crystal.png",
    text: "5{秒|びょう}{以内|いない}に{正解|せいかい}すると ×2",
    trait: "{水晶|すいしょう}などの{石|いし}を、みがいて{光|ひか}らせる",
    effect: { type: "fast", sec: 5, mult: 2 },
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/suisyo_01.html", draft: true
  },
  {
    id: "koshu-inden", name: "{甲州印伝|こうしゅういんでん}", skill: "{漆付|うるしづ}け",
    tags: ["漆", "革"], image: "assets/treasure-koshu-inden.png",
    text: "×1.3。ほかの「{漆|うるし}」のお{宝|たから}が2{回|かい}{発動|はつどう}する",
    trait: "{鹿|しか}の{革|かわ}に、{漆|うるし}で{模様|もよう}をつける",
    effect: { type: "retrigger", tag: "漆", mult: 1.3 },
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/inden_01.html", draft: true
  },
  {
    id: "koshu-seal", name: "{甲州手彫印章|こうしゅうてぼりいんしょう}", skill: "{仕上|しあ}げの{一刀|いっとう}",
    tags: ["木", "石"], image: "assets/treasure-koshu-seal.png",
    text: "{工房|こうぼう}の{最後|さいご}の{問題|もんだい}だけ ×3",
    trait: "{木|き}や{水晶|すいしょう}に{手|て}で{彫|ほ}り、{最後|さいご}に{押|お}して{直|なお}す",
    effect: { type: "last", mult: 3 },
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/insyo_01.html", draft: true
  },
  {
    id: "kofu-wine", name: "{甲府|こうふ}のワイン", skill: "{熟成|じゅくせい}",
    tags: ["食"], image: "assets/treasure-kofu-wine.png",
    text: "{後|あと}の{工房|こうぼう}ほど{強|つよ}い（2つ{目|め} ×1.5、3つ{目|め} ×2.5）",
    trait: "{時間|じかん}をかけて{寝|ね}かせると、{味|あじ}が{深|ふか}くなる",
    effect: { type: "late", mults: [1, 1.5, 2.5] },
    source: "https://www.yamanashi-kankou.jp/taste/wine/about02.html", draft: true
  },
  {
    id: "koshu-budo", name: "{甲州|こうしゅう}ぶどう", skill: "{鈴|すず}なり",
    tags: ["食"], image: "assets/treasure-koshu-budo.png",
    text: "{正解|せいかい}が{続|つづ}くほど{強|つよ}い（1{問|もん}ごとに +0.2）",
    trait: "{一|ひと}つの{房|ふさ}に、たくさんの{実|み}がなる",
    effect: { type: "combo", per: 0.2 },
    source: "https://www.pref.yamanashi.jp/oishii-mirai/nochikusanbutsu/budou.html", draft: true
  },
  {
    id: "hoto", name: "ほうとう", skill: "ことこと{煮込|にこ}み",
    tags: ["食"], image: "assets/treasure-hoto.png",
    text: "{制限時間|せいげんじかん} +5{秒|びょう}。{正解|せいかい}すると ×1.4",
    trait: "めんを{生|なま}のまま{煮込|にこ}むので、つゆにとろみが{出|で}る",
    effect: { type: "time", sec: 5, mult: 1.4 },
    source: "https://www.maff.go.jp/j/keikaku/syokubunka/traditional-foods/menu/hoto.html", draft: true
  },
  {
    id: "torimotsu", name: "{甲府鳥|こうふとり}もつ{煮|に}", skill: "{照|て}り{煮|に}",
    tags: ["食"], image: "assets/treasure-torimotsu.png",
    text: "{持|も}っている「{食|しょく}」のお{宝|たから}1つにつき ×1.4",
    trait: "{甘辛|あまから}いタレを{強火|つよび}でからめて、つやつやに{照|て}らせる",
    effect: { type: "tagCount", tag: "食", mult: 1.4 },
    source: "https://www.maff.go.jp/j/keikaku/syokubunka/traditional-foods/menu/kosyu_torimotuni.html", draft: true
  }
];

// タグのよみがな
DENTOME.tagNames = {
  "漆": "{漆|うるし}", "石": "{石|いし}", "金属": "{金属|きんぞく}", "木": "{木|き}",
  "土": "{土|つち}", "食": "{食|しょく}", "革": "{革|かわ}"
};
