// 文字の部品。{漢字|よみ} を、ふりがなつきの表示に変える。
window.DENTOME = window.DENTOME || {};
DENTOME.text = {
  // 画面に出す形にする
  ruby: function (s) {
    return String(s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/\{([^|{}]+)\|([^|{}]+)\}/g, "<ruby>$1<rt>$2</rt></ruby>");
  },
  // 1234567 → 1,234,567
  num: function (n) { return Math.round(n).toLocaleString("ja-JP"); },
  // 倍率。1.5 → 1.5、2.0736 → 2.07、123.4 → 123
  mult: function (n) {
    if (n >= 100) return DENTOME.text.num(n);
    return String(Math.round(n * 100) / 100);
  }
};
