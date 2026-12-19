// 文字の部品。{漢字|よみ} を、ふりがなつきの表示（またはひらがなだけの表示）に変える。
window.DENTOME = window.DENTOME || {};
(function () {
  const HIRA = /[ぁ-ゖ]/, KATA = /[ァ-ヺ]/, DIGIT = /[0-9０-９]/, OPEN = /[「『（(]/, AFTER = /[、。！？!?]/;

  function escape(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // ひらがなだけのときに、ここで行を変えてよいか（p = 前の文字、t = この文字、n = 次の文字）。
  // ひらがなだけだと言葉の切れ目がわかりにくいので、「にほんいちの」「くだものは」のような言葉のかたまりの間だけで行を変える
  function breakBefore(p, t, n) {
    if (p.ch && AFTER.test(p.ch)) return !(t.ch && AFTER.test(t.ch));     // 「、」「。」「！」のあと
    if (t.ch && OPEN.test(t.ch)) return !(p.ch && OPEN.test(p.ch));       // 「「」の前
    if (!p.ch || !HIRA.test(p.ch)) return false;                          // ここからは、ひらがなのあとだけ
    if (t.ch && /[おご]/.test(t.ch)) return !!(n && n.ruby);              // 「おたから」「ごとうち」の「お」「ご」の前
    // 漢字の前（「の」「を」などのあと）。「つくりかた」「もちもの」「くりかえす」のような、つながった言葉の間では行を変えない
    if (t.ruby) return !/[おごりきしみちえけせべめれぎび]/.test(p.ch);
    return !!(t.ch && (KATA.test(t.ch) || DIGIT.test(t.ch)));             // カタカナや数字の前
  }

  DENTOME.text = {
    // 画面に出す形にする。ふりがなつきの漢字と、ひらがなだけの形（class="kn"）の両方を書いておき、
    // どちらを見せるかは CSS で切りかえる（.kana のときはひらがなだけ。.no-ruby のときはふりがなを消す）。
    // 言葉のかたまりは <w-b> でくくる。ひらがなだけのときだけ、かたまりの途中で行が変わらないようにする（CSS）
    ruby: function (s) {
      const tokens = [];
      String(s).replace(/\{([^|{}]+)\|([^|{}]+)\}|[\s\S]/g, function (all, kanji, yomi) {
        tokens.push(kanji
          ? { ruby: true, html: "<ruby>" + escape(kanji) + "<rt>" + escape(yomi) + '</rt></ruby><span class="kn">' + escape(yomi) + "</span>" }
          : { ch: all, html: escape(all) });
        return all;
      });
      // すき間は、かたまりの外に出す（かたまりの中の、はしのすき間は消えてしまうため）
      const chunks = [""];
      tokens.forEach(function (t, i) {
        const space = t.ch && /\s/.test(t.ch);
        if (space) chunks.push({ space: t.html }, "");
        else if (i > 0 && breakBefore(tokens[i - 1], t, tokens[i + 1])) chunks.push("");
        if (!space) chunks[chunks.length - 1] += t.html;
      });
      const words = chunks.filter(function (c) { return c && !c.space; }).length;
      return chunks.map(function (c) { return c.space || (!c ? "" : words < 2 ? c : "<w-b>" + c + "</w-b>"); }).join("");
    },
    // 見本用：見え方を決めた形にする。how = "kana"（ひらがなだけ）・"ruby"（ふりがなつき）・"kanji"（ふりがななし）
    // 画面全体の見え方の設定に左右されないように、ふりがなには別の印（class="s"）をつける
    fixed: function (s, how) {
      return escape(s).replace(/\{([^|{}]+)\|([^|{}]+)\}/g, function (all, kanji, yomi) {
        return how === "kana" ? yomi : how === "kanji" ? kanji : '<ruby class="s">' + kanji + "<rt>" + yomi + "</rt></ruby>";
      });
    },
    escape: escape,
    // 1234567 → 1,234,567
    num: function (n) { return Math.round(n).toLocaleString("ja-JP"); },
    // 倍率。1.5 → 1.5、2.0736 → 2.07、123.4 → 123
    mult: function (n) {
      if (n >= 100) return DENTOME.text.num(n);
      return String(Math.round(n * 100) / 100);
    }
  };
})();
