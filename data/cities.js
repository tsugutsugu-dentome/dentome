// 行き先の街。x, y は地図の絵の上の位置（左上が 0, 0、右下が 100, 100）
window.DENTOME = window.DENTOME || {};
DENTOME.cities = [
  { id: "kofu",  name: "{甲府市|こうふし}", pref: "{山梨県|やまなしけん}", x: 68, y: 60, open: true },
  { id: "sabae", name: "{鯖江市|さばえし}", pref: "{福井県|ふくいけん}",   x: 30, y: 36, open: false } // フェーズ3で open: true にする
];
