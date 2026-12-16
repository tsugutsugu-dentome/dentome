// ゲームの数値をまとめるファイル。数字を変えて保存し、ページを開き直すと反映される。
// [ , , , ] と4つ並んでいるものは、左から 1つ目・2つ目・3つ目の工房、親方の試験 の値。
window.DENTOME = window.DENTOME || {};
DENTOME.balance = {
  // --- 旅の長さ ---
  questionsPerWorkshop: 3,            // 1つの工房（と試験）で出る問題の数
  maxTreasures: 5,                    // 持てるお宝の数

  // --- 工房ごとの値 ---
  quota:     [200, 700, 2500, 4500],  // ノルマ（その工房の3問でとる点）
  basePoint: [80, 160, 320, 640],     // 1問の基本点
  timeLimit: [20, 18, 16, 20],        // 制限時間（秒）

  // --- 得点 ---
  speedBonus: 0.5,                    // 速さのボーナス。すぐ答えると基本点の +50%、時間切れ直前で 0
  comboStep: 0.25,                    // 続けて正解するたびに倍率が増える量（2連続 ×1.25、3連続 ×1.5 …）
  tagSetCount: 2,                     // 同じタグのお宝が何個で「そろい」になるか
  tagSetMult: 1.5,                    // 「そろい」の倍率

  // --- 市場 ---
  marketChoices: 3,                   // 市場に並ぶ数（お宝とカードの合計）
  marketCards: 1,                     // そのうちカードの数
  cardCopies: 2,                      // カードを1つ選ぶと、同じカードが何枚もらえるか
  hiddenChance: 0.08,                 // 隠しお宝が並ぶ確率（0.08 = 100回に8回）

  // --- 手札 ---
  handMax: 3,                         // 手札の最大の枚数
  drawPerQuestion: 1,                 // 1問ごとに山札から引く枚数
  startDeck: [                        // 旅の始まりに持っている山札
    "c-megane-kukkiri", "c-shikki-furo", "c-crystal-ishidori", "c-shikki-chinkinto", "c-megane-choba-ouen"
  ],

  // --- テンポ（ミリ秒。1000 = 1秒）---
  explainMs: 1500,                    // 解説を見せる時間（数字の演出が終わってから）
  scoreAnimMs: 1300,                  // 得点演出の長さの上限
  stepMs: 190,                        // お宝が1つ発動する間隔
  bannerMs: 1100,                     // 「1つ目の工房」などの見出しを見せる時間
  examBannerMs: 1500,                 // 「親方の試験」の見出しを見せる時間
  rouletteMs: 900,                    // 行き先ルーレットの長さ
  arriveMs: 600                       // 「甲府市へ！」を見せる時間
};
