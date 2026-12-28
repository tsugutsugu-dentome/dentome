// 協力してくれる工房（伝toMe への協力の許可をもらっている）。町の画面で選ぶと、工房の画面 → 修行（その工芸の問題だけ）。
// まだ届いていないもの（写真・ロゴ・ホームページ・動画）は空のまま。空のあいだは「準備中」と出る。
//   name     = 工房の名前（{漢字|よみ}）
//   craft    = 工芸（data/crafts.js の id）。修行では、この工芸の問題だけが出る
//   lead     = 町の画面のカードに出す、ひとこと
//   about    = 工房の画面の「この工房について」（空なら、工芸の説明を出す）
//   photos   = 写真（"assets/〇〇.jpg"。1枚目を大きく出す）。届くまでは、工芸の絵を出す
//   icon     = 写真がないときに出す絵
//   homepage = ホームページのアドレス（https:// から）
//   videos   = YouTube の動画：{ title: "動画の名前", url: "https://www.youtube.com/watch?v=..." }
window.DENTOME = window.DENTOME || {};
DENTOME.workshops = [
  {
    id: "tsuchiya-kasho",
    city: "kofu",
    craft: "koshu-crystal",
    name: "{土屋華章製作所|つちやかしょうせいさくしょ}",
    lead: "{水晶|すいしょう}を{彫|ほ}って{作品|さくひん}に{仕上|しあ}げる、{職人|しょくにん}の{工房|こうぼう}へ{行|い}こう！",
    about: "",
    photos: [],
    icon: "assets/item-crystal-dragon.png",
    homepage: "",
    videos: []
  },
  {
    id: "takuma",
    city: "kofu",
    craft: "koshu-crystal",
    name: "{詫間宝石彫刻|たくまほうせきちょうこく}",
    lead: "{美|うつく}しい{宝石|ほうせき}を{彫|ほ}り{上|あ}げる、{職人|しょくにん}の{技|わざ}を{見|み}に{行|い}こう！",
    about: "",
    photos: [],
    icon: "assets/item-crystal-necklace.png",
    homepage: "",
    videos: []
  }
];
