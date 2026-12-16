// 工芸の説明と、コインで集めるコレクション品（工芸ごとに3つ）。もとは chat_data/crafts.js。
//
// price=コインの値段  image=絵のファイル
// gift=集めると起きること
//   unlock: そのお宝（t-…）やカード（c-…）が、次の旅から市場に並ぶ。集めるまでは市場に出ない
//   startCard: 旅の始まりの山札に、そのカードが1枚ふえる
//   hiddenChance: 隠しお宝が市場に並ぶ確率が上がる（0.1 = 100回に10回ふえる）
// city: "hidden" の工芸は、親方の試験に1回合格するまで「？？？」になっている
window.DENTOME = window.DENTOME || {};
DENTOME.crafts = [
  {
    id: "koshu-crystal",
    city: "kofu",
    name: "{甲州水晶貴石細工|こうしゅうすいしょうきせきざいく}",
    tags: ["石"],
    description: "{水晶|すいしょう}などの{天然|てんねん}の{石|いし}に{彫刻|ちょうこく}をし、ていねいにみがいて{作品|さくひん}に{仕上|しあ}げる{工芸|こうげい}です。{約|やく}1,100{年|ねん}{前|まえ}に{水晶|すいしょう}が{見|み}つかったことが{始|はじ}まりとされています。",
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/suisyo_01.html",
    collection: [
      { id: "crystal-dragon", name: "{水晶|すいしょう}の{龍|りゅう}の{彫刻|ちょうこく}", price: 20, image: "assets/item-crystal-dragon.png", gift: { unlock: "t-crystal-sandan" } },
      { id: "crystal-koro", name: "{水晶|すいしょう}の{香炉|こうろ}", price: 40, image: "assets/item-crystal-koro.png", gift: { unlock: "c-crystal-kongosha" } },
      { id: "crystal-necklace", name: "{水晶|すいしょう}のネックレス", price: 80, image: "assets/item-crystal-necklace.png", gift: { startCard: "c-crystal-ishidori" } }
    ]
  },
  {
    id: "koshu-inden",
    city: "kofu",
    name: "{甲州印伝|こうしゅういんでん}",
    tags: ["漆", "革"],
    description: "やわらかくてじょうぶな{鹿革|しかがわ}に、{漆|うるし}で{模様|もよう}をつける{工芸|こうげい}です。{使|つか}いこむほど{手|て}になじみ、{漆|うるし}の{模様|もよう}は{色|いろ}がさえていきます。",
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/inden_01.html",
    collection: [
      { id: "inden-shingen", name: "{印伝|いんでん}の{信玄袋|しんげんぶくろ}", price: 20, image: "assets/item-inden-shingen.png", gift: { unlock: "c-inden-shingen" } },
      { id: "inden-kinchaku", name: "{印伝|いんでん}の{巾着|きんちゃく}", price: 40, image: "assets/item-inden-kinchaku.png", gift: { unlock: "c-inden-katagami" } },
      { id: "inden-saifu", name: "{印伝|いんでん}の{財布|さいふ}", price: 80, image: "assets/item-inden-saifu.png", gift: { unlock: "t-inden-fusube" } }
    ]
  },
  {
    id: "koshu-inshou",
    city: "kofu",
    name: "{甲州手彫印章|こうしゅうてぼりいんしょう}",
    tags: ["石", "木"],
    description: "{文字|もじ}のデザインから{彫|ほ}り、{仕上|しあ}げまで、すべて{手|て}{作業|さぎょう}で{作|つく}るはんこです。{水晶|すいしょう}の{手彫|てぼ}りのはんこは、{山梨|やまなし}{以外|いがい}ではほとんど{作|つく}られていません。",
    source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/insyo_01.html",
    collection: [
      { id: "inshou-tsuge", name: "ツゲのはんこ", price: 20, image: "assets/item-inshou-tsuge.png", gift: { unlock: "t-inshou-hoto" } },
      { id: "inshou-suigyu", name: "{水牛|すいぎゅう}のはんこ", price: 40, image: "assets/item-inshou-suigyu.png", gift: { unlock: "c-inshou-gyakumoji" } },
      { id: "inshou-crystal", name: "{水晶|すいしょう}のはんこ", price: 80, image: "assets/item-inshou-crystal.png", gift: { unlock: "t-inshou-suisho" } }
    ]
  },
  {
    id: "echizen-shikki",
    city: "sabae",
    name: "{越前漆器|えちぜんしっき}",
    tags: ["漆", "木"],
    description: "{木地|きじ}に{漆|うるし}を{何度|なんど}もぬり{重|かさ}ねて{作|つく}る、{約|やく}1,500{年|ねん}の{歴史|れきし}がある{漆器|しっき}です。じょうぶな{下地|したじ}とつやのある{仕上|しあ}がりが{特|とく}ちょうです。",
    source: "https://kougeihin.jp/craft/0517/",
    collection: [
      { id: "shikki-wan", name: "{越前漆器|えちぜんしっき}のお{椀|わん}", price: 20, image: "assets/item-shikki-wan.png", gift: { unlock: "c-shikki-rokuro" } },
      { id: "shikki-bon", name: "{越前漆器|えちぜんしっき}のお{盆|ぼん}", price: 40, image: "assets/item-shikki-bon.png", gift: { unlock: "t-shikki-chinkin" } },
      { id: "shikki-jubako", name: "{越前漆器|えちぜんしっき}の{重箱|じゅうばこ}", price: 80, image: "assets/item-shikki-jubako.png", gift: { unlock: "t-shikki-makie" } }
    ]
  },
  {
    id: "sabae-megane",
    city: "sabae",
    name: "{鯖江|さばえ}のめがね",
    tags: ["金属"],
    description: "1905{年|ねん}に{福井県|ふくいけん}で{始|はじ}まっためがねづくりは、1950{年代|ねんだい}に{鯖江市|さばえし}に{集|あつ}まり、{日本|にほん}を{代表|だいひょう}する{産地|さんち}になりました。{工程|こうてい}ごとに{専門|せんもん}の{職人|しょくにん}が{受|う}けもつ{分業|ぶんぎょう}で{作|つく}られています。",
    source: "https://291jobs.pref.fukui.lg.jp/files/contents/files/6356360c0c7de_append.pdf",
    collection: [
      { id: "megane-metal", name: "メタルフレームのめがね", price: 20, image: "assets/item-megane-metal.png", gift: { unlock: "t-megane-titan" } },
      { id: "megane-cell", name: "セルフレームのめがね", price: 40, image: "assets/item-megane-cell.png", gift: { unlock: "t-megane-choba" } },
      { id: "megane-combi", name: "コンビフレームのめがね", price: 80, image: "assets/item-megane-combi.png", gift: { startCard: "c-megane-kukkiri" } }
    ]
  },
  {
    id: "obori-soma",
    city: "hidden",
    name: "{大堀相馬焼|おおぼりそうまやき}",
    tags: ["土"],
    description: "{福島県|ふくしまけん}{浪江町|なみえまち}の{大堀|おおぼり}{地区|ちく}で{作|つく}られてきた{焼き物|やきもの}です。{器|うつわ}を{二|に}{重|じゅう}にして{焼|や}いた「{二重焼|にじゅうやき}」の{湯|ゆ}のみは、お{茶|ちゃ}が{冷|さ}めにくく、{熱|あつ}くても{持|も}ちやすい{作|つく}りです。",
    source: "https://kougeihin.jp/craft/0401/",
    collection: [
      { id: "obori-aohibi", name: "{青|あお}ひびの{器|うつわ}", price: 40, image: "assets/item-obori-aohibi.png", gift: { hiddenChance: 0.1 } },
      { id: "obori-hashirigoma", name: "{走り駒|はしりごま}の{器|うつわ}", price: 80, image: "assets/item-obori-hashirigoma.png", gift: { hiddenChance: 0.1 } },
      { id: "obori-nijuyaki", name: "{二重焼|にじゅうやき}の{湯|ゆ}のみ", price: 120, image: "assets/item-obori-nijuyaki.png", gift: { hiddenChance: 0.2 } }
    ]
  }
];
