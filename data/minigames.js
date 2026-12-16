// ミニゲーム（動く針を、緑のところで止める）。しくみは同じで、街ごとに題材を変える。
// name=名前  how=遊び方  fact=工芸の特徴  image=絵のファイル
window.DENTOME = window.DENTOME || {};
DENTOME.minigames = {
  sabae: {
    name: "ろくろの{技|わざ}", how: "ろくろを、ちょうどよいところで{止|と}めよう！",
    fact: "お{椀|わん}の{木地|きじ}は、ろくろで{木|き}を{回|まわ}しながら、けずって{作|つく}ります。",
    image: "assets/mini-rokuro.png", source: "https://kougeihin.jp/craft/0517/"
  },
  kofu: {
    name: "{水晶|すいしょう}みがきの{技|わざ}", how: "みがく{手|て}を、ちょうどよいところで{止|と}めよう！",
    fact: "{水晶|すいしょう}は、{鉄|てつ}の{板|いた}に{金剛砂|こんごうしゃ}をまいてみがく{方法|ほうほう}が、{江戸|えど}{時代|じだい}に{考え出|かんがえだ}されました。",
    image: "assets/mini-migaki.png", source: "https://www.pref.yamanashi.jp/shouko/kogyo/densan/suisyo_01.html"
  }
};
