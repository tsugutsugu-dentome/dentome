// そうびの見え方：キャラの絵（縦長 2：3）のどこに、品物の絵を重ねるか（左上からの %。w は絵のはば）
// キャラの絵（assets/chara-boy.png・chara-girl.png）が届いたら、ずれていないかを見て、数字を直す
//   name = 場所の名前、x・y = 品物の真ん中の位置、w = 品物のはば、flip = 上下さかさま（お椀をかぶる）、back = キャラのうしろに出す
window.DENTOME = window.DENTOME || {};
DENTOME.equipLook = {
  parts: {
    head:  { name: "{頭|あたま}",     x: 50, y: 8,  w: 34 },
    face:  { name: "{顔|かお}",       x: 50, y: 16, w: 30 },
    neck:  { name: "{首|くび}",       x: 50, y: 27, w: 24 },
    hand:  { name: "{手|て}",         x: 19, y: 55, w: 24 },
    back:  { name: "せなか",          x: 76, y: 36, w: 34, back: true },
    waist: { name: "こし",            x: 66, y: 55, w: 16 },
    pal:   { name: "おとも",          x: 87, y: 12, w: 26 }
  },
  flip: ["shikki-wan", "obori-aohibi"],   // 頭にかぶるもの（上下さかさまに出す）
  // キャラごとのずれ（絵が届いたら使う）。例 girl: { head: { y: 6 } }
  chara: { boy: {}, girl: {} },
  names: { boy: "{男|おとこ}の{子|こ}", girl: "{女|おんな}の{子|こ}" }
};
