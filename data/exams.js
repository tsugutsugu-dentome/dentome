// 親方の試験（旅の最後）の特別ルール。旅ごとに1つ選ばれる。
// timeRatio=制限時間を何倍にするか  reset=始まるときにコンボと重ねた倍率を戻す  noCards=手札を使えなくする
window.DENTOME = window.DENTOME || {};
DENTOME.exams = [
  { id: "half", name: "{早業|はやわざ}の{試験|しけん}", text: "{制限時間|せいげんじかん}が{半分|はんぶん}！", rule: { timeRatio: 0.5 } },
  { id: "reset", name: "{初心|しょしん}の{試験|しけん}", text: "コンボと{重|かさ}ねた{倍率|ばいりつ}が、{最初|さいしょ}にもどる！", rule: { reset: true } },
  { id: "bare", name: "{素手|すで}の{試験|しけん}", text: "{手札|てふだ}のカードが{使|つか}えない！", rule: { noCards: true } }
];
