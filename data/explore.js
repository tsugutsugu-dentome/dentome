// 町の探検（スタンプラリー）。2026年12月31日 第2弾 第7段階
// 町の絵地図の上を、キャラが道を歩いて、工房や名所をめぐる。着いた場所で豆知識を読み、1問のクイズに正解するとスタンプがもらえる。
// ・新しい事実は足さない。場所で読む文（facts）とクイズ（quiz）は、ゲームの中にある問題の id（そのくわしい説明 detail と問題そのもの）を使う
// ・地図は「絵地図」（本当の場所や道の形とはちがう）。x・y は地図の上の位置（左上が 0, 0、右下が 100, 100）
// ・route は道の順番（ぐるっと1周つながる）。場所の id か、曲がり角 [x, y]。キャラは道に沿って歩く
// ・short は地図の上に出す短い名前（なければ name）。image は場所の絵（assets/ の絵）。workshop は data/workshops.js の工房（場所の札から、その工房の画面へ行ける）
// ・ごほうびのコインの数は data/balance.js の explore
window.DENTOME = window.DENTOME || {};
DENTOME.explore = {
  kofu: {
    start: { name: "{甲府駅|こうふえき}", x: 50, y: 60 },
    spots: [
      { id: "shousenkyo", name: "{昇仙峡|しょうせんきょう}のおくの{山|やま}", short: "{昇仙峡|しょうせんきょう}", x: 50, y: 13, image: "assets/treasure-crystal-sandan.png",
        facts: ["kofu-001"], quiz: "kofu-001" },
      { id: "tsuchiya", name: "{土屋華章製作所|つちやかしょうせいさくしょ}", x: 76, y: 34, image: "assets/item-crystal-dragon.png", workshop: "tsuchiya-kasho",
        facts: ["kofu-002"], quiz: "kofu-002" },
      { id: "takuma", name: "{詫間宝石彫刻|たくまほうせきちょうこく}", x: 24, y: 34, image: "assets/item-crystal-necklace.png", workshop: "takuma",
        facts: ["kofu-043"], quiz: "kofu-043" },
      { id: "inden", name: "{甲州印伝|こうしゅういんでん}の{工房|こうぼう}", short: "{印伝|いんでん}の{工房|こうぼう}", x: 18, y: 70, image: "assets/item-inden-shingen.png",
        facts: ["kofu-014"], quiz: "kofu-014" },
      { id: "inshou", name: "はんこの{工房|こうぼう}", x: 82, y: 70, image: "assets/item-inshou-tsuge.png",
        facts: ["kofu-028"], quiz: "kofu-052" },
      { id: "budo", name: "ぶどう{畑|ばたけ}", x: 52, y: 88, image: "assets/treasure-grape-1300.png",
        facts: ["kofu-034", "kofu-056"], quiz: "kofu-056" }
    ],
    route: ["start", [34, 62], "inden", [16, 52], "takuma", [36, 20], "shousenkyo", [64, 20], "tsuchiya", [84, 52], "inshou", [70, 86], "budo", [40, 80]]
  },
  sabae: {
    start: { name: "{鯖江駅|さばええき}", x: 40, y: 58 },
    spots: [
      { id: "museum", name: "めがねミュージアム", x: 22, y: 36, image: "assets/item-megane-cell.png",
        facts: ["sabae-031"], quiz: "sabae-040" },
      { id: "katayama", name: "{片山町|かたやまちょう}の{言|い}い{伝|つた}え", short: "{片山町|かたやまちょう}", x: 54, y: 13, image: "assets/treasure-shikki-kasane.png",
        facts: ["sabae-004"], quiz: "sabae-004" },
      { id: "urushi", name: "うるしの{里|さと}{会館|かいかん}", x: 80, y: 30, image: "assets/item-shikki-wan.png",
        facts: ["sabae-018"], quiz: "sabae-039" },
      { id: "kiji", name: "{漆器|しっき}の{木地|きじ}の{工房|こうぼう}", short: "{木地|きじ}の{工房|こうぼう}", x: 82, y: 64, image: "assets/mini-rokuro.png",
        facts: ["sabae-009"], quiz: "sabae-009" },
      { id: "yuki", name: "{冬|ふゆ}の{畑|はたけ}", x: 50, y: 88, image: "snow",
        facts: ["sabae-023"], quiz: "sabae-041" },
      { id: "kojo", name: "めがねの{工場|こうじょう}", x: 16, y: 70, image: "assets/treasure-megane-bungyo.png",
        facts: ["sabae-028"], quiz: "sabae-028" }
    ],
    route: ["start", [30, 50], "museum", [34, 16], "katayama", [70, 14], "urushi", [88, 46], "kiji", [70, 84], "yuki", [28, 86], "kojo", [24, 60]]
  }
};
