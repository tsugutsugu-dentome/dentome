// 手札カード（1問ごとに使うか選ぶ）のデータ。もとは chat_data/cards.js。
//
// name=名前  short=手札に出す短い説明  text=市場に出す説明  fact=工芸の特徴
// effect=効果の中身  open: false は、まだ市場に並べないもの（コインはフェーズ4で作る）
window.DENTOME = window.DENTOME || {};
DENTOME.cards = [
  {
    id: "c-megane-kukkiri",
    city: "sabae",
    craft: "sabae-megane",
    name: "めがねでくっきり",
    text: "まちがいの{選択肢|せんたくし}を1つ{消|け}す。",
    fact: "{鯖江|さばえ}は、{日本|にほん}のめがねフレームの9{割|わり}{以上|いじょう}を{作|つく}る、めがねのまちです。",
    effect: { type: "removeWrongChoice", count: 1 },
    source: "https://hokugin.co.jp/business/management/data/project_F03.pdf",
    short: "1つ{消|け}す",
    image: "assets/card-megane.png"
  },
  {
    id: "c-megane-choba-ouen",
    city: "sabae",
    craft: "sabae-megane",
    name: "{帳場|ちょうば}の{応援|おうえん}",
    text: "コンボ+2。",
    fact: "{帳場|ちょうば}どうしがきそいあうことで、{職人|しょくにん}たちの{腕|うで}が{上|あ}がっていきました。",
    effect: { type: "comboAdd", add: 2 },
    source: "https://www.nichibun-g.co.jp/data/case-study/cs_c-chiri/pdf/cs_c-chiri002_08.pdf",
    short: "コンボ+2",
    image: "assets/card-megane.png"
  },
  {
    id: "c-shikki-rokuro",
    city: "sabae",
    craft: "echizen-shikki",
    name: "ろくろ",
    text: "{手札|てふだ}を{全部|ぜんぶ}すてて、3{枚|まい}{引|ひ}きなおす。",
    fact: "お{椀|わん}の{木地|きじ}は、ろくろで{木|き}を{回|まわ}しながらけずって{作|つく}ります。",
    effect: { type: "redrawHand", count: 3 },
    source: "https://kougeihin.jp/craft/0517/",
    short: "{引|ひ}きなおす",
    image: "assets/card-shikki.png"
  },
  {
    id: "c-shikki-chinkinto",
    city: "sabae",
    craft: "echizen-shikki",
    name: "{沈金刀|ちんきんとう}",
    text: "この{問題|もんだい}の{基本点|きほんてん}+300。",
    fact: "{沈金刀|ちんきんとう}で{線|せん}や{点|てん}をほって、{金|きん}をうめこみます。",
    effect: { type: "baseAdd", add: 300 },
    source: "https://kougeihin.jp/craft/0517/",
    short: "{基本点|きほんてん}+300",
    image: "assets/card-shikki.png"
  },
  {
    id: "c-shikki-furo",
    city: "sabae",
    craft: "echizen-shikki",
    name: "{漆|うるし}の{乾燥庫|かんそうこ}",
    text: "{制限時間|せいげんじかん}+5{秒|びょう}。",
    fact: "{上塗|うわぬ}りのあとは、しめり{気|け}をたもった{乾燥庫|かんそうこ}で、{回|まわ}しながらじっくり{乾|かわ}かします。",
    effect: { type: "timeAdd", seconds: 5 },
    source: "https://kougeihin.jp/craft/0517/",
    short: "+5{秒|びょう}",
    image: "assets/card-shikki.png"
  },
  {
    id: "c-crystal-kongosha",
    city: "kofu",
    craft: "koshu-crystal",
    name: "{金剛砂|こんごうしゃ}",
    text: "この{問題|もんだい}で{正解|せいかい}すると、お{宝|たから}の{効果|こうか}がもう{一度|いちど}{発動|はつどう}する。",
    fact: "{江戸|えど}{時代|じだい}、{鉄|てつ}の{板|いた}に{金剛砂|こんごうしゃ}をまいて{水晶|すいしょう}をみがく{方法|ほうほう}が{考え出|かんがえだ}されました。",
    effect: { type: "retriggerTreasures", count: 1 },
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/suisyo_01.html",
    short: "お{宝|たから}2{回|かい}",
    image: "assets/card-crystal.png"
  },
  {
    id: "c-crystal-ishidori",
    city: "kofu",
    craft: "koshu-crystal",
    name: "{石取|いしど}り",
    text: "この{問題|もんだい}の{得点|とくてん}×2。",
    fact: "{石取|いしど}りでは、{原石|げんせき}の{形|かたち}やきずをよく{見|み}て、{何|なに}を{作|つく}るかを{決|き}めます。",
    effect: { type: "questionMult", mult: 2 },
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/suisyo_01.html",
    short: "{得点|とくてん}×2",
    image: "assets/card-crystal.png"
  },
  {
    id: "c-inden-katagami",
    city: "kofu",
    craft: "koshu-inden",
    name: "{印伝|いんでん}の{型紙|かたがみ}",
    text: "ひとつ{前|まえ}の{問題|もんだい}の{得点|とくてん}を、もう{一度|いちど}もらう。",
    fact: "{型紙|かたがみ}を{鹿革|しかがわ}に{重|かさ}ねて{漆|うるし}をすりこむと、{型紙|かたがみ}の{模様|もよう}が{革|かわ}にうつります。",
    effect: { type: "copyLastScore" },
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/inden_01.html",
    short: "{前|まえ}の{点|てん}",
    image: "assets/card-inden.png"
  },
  {
    id: "c-inden-shingen",
    city: "kofu",
    craft: "koshu-inden",
    name: "{信玄袋|しんげんぶくろ}",
    text: "{山札|やまふだ}から2{枚|まい}{引|ひ}く。",
    fact: "{明治|めいじ}{時代|じだい}、{甲州印伝|こうしゅういんでん}の{信玄袋|しんげんぶくろ}や{巾着袋|きんちゃくぶくろ}が{博覧|はくらん}{会|かい}で{賞|しょう}をもらいました。",
    effect: { type: "draw", count: 2 },
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/inden_01.html",
    short: "2{枚|まい}{引|ひ}く",
    image: "assets/card-inden.png"
  },
  {
    id: "c-inshou-gyakumoji",
    city: "kofu",
    craft: "koshu-inshou",
    name: "{逆文字|ぎゃくもじ}",
    text: "この{問題|もんだい}の{得点|とくてん}×4。ただし、まちがえると{次|つぎ}の{問題|もんだい}の{得点|とくてん}が{半分|はんぶん}。",
    fact: "はんこの{面|めん}には、{押|お}したときに{正|ただ}しい{向|む}きになるよう、{左右|さゆう}{反対|はんたい}の{文字|もじ}を{書|か}きます。",
    effect: { type: "riskyMult", mult: 4, penaltyNextMult: 0.5 },
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/insyo_01.html",
    short: "×4か{半分|はんぶん}",
    image: "assets/card-inshou.png"
  },
  {
    id: "c-grape-budogari",
    city: "kofu",
    craft: "yamanashi-grape",
    name: "ぶどう{狩|か}り",
    text: "コイン+10（{旅|たび}のあとのコレクション{用|よう}）。",
    fact: "{山梨県|やまなしけん}のぶどうの{収穫量|しゅうかくりょう}は{全国|ぜんこく}1{位|い}です。",
    effect: { type: "coinAdd", add: 10 },
    source: "https://www.maff.go.jp/kanto/chiikinet/yamanashi/gaiyou/pdf/202507_gaiyou.pdf",
    short: "コイン+10",
    image: "assets/card-grape.png",
    open: false
  }
];
