// 伝toMe データファイル（チャットのClaudeが作成）
// ・{漢字|よみ} の形でふりがなをつけています。
// ・choices は1つ目が正解です。表示するときに並べ替えてください。
// ・reviewed: false は「出典は確認ずみ、チームの確認はまだ」という意味です。
// ・もとは chat_data_v2/luck.js。運のデータ（天気・福引き・原石）。
// ・weight は「出やすさの比」。たとえば 55 と 5 なら、55 のほうが 11 倍出やすい。
// ・fact は、運で出たときに必ず画面に出す豆知識。
// ・kiln（浪江町の窯出し）は Claude Code が足した。出やすさはユーザーが決めた 60：30：10。豆知識は questions_namie.js と treasures.js の文から。
window.DENTOME = window.DENTOME || {};
window.DENTOME.luck = {
  "weather": [
    {
      "id": "rain",
      "name": "{雨|あめ}",
      "weight": 40,
      "tag": "漆",
      "mult": 1.5,
      "text": "「{漆|うるし}」のお{宝|たから}の{効果|こうか}×1.5",
      "fact": "{漆|うるし}は、{温度|おんど}25{度|ど}・{湿度|しつど}75%くらいでよく{乾|かわ}きます。だから、{雨|あめ}の{日|ひ}ほど{早|はや}く{乾|かわ}きます。",
      "source": "https://www.pref.kagawa.lg.jp/shitsugei/sitsugei/history/urushi.html"
    },
    {
      "id": "sunny",
      "name": "{晴|は}れ",
      "weight": 40,
      "tag": "食",
      "mult": 1.5,
      "text": "「{食|しょく}」のお{宝|たから}の{効果|こうか}×1.5",
      "fact": "{甲府|こうふ}{市|し}は、1{年間|ねんかん}の{日照時間|にっしょうじかん}が{全国|ぜんこく}トップクラスの{長|なが}さ。たっぷりの{日|ひ}の{光|ひかり}で、{果物|くだもの}があまく{育|そだ}ちます。",
      "source": "https://www.pref.yamanashi.jp/ninaite/nogyolife/yamanashiwoshiru/tokucho-tsuyomi.html"
    },
    {
      "id": "snow",
      "name": "{雪|ゆき}",
      "weight": 20,
      "tag": "金属",
      "mult": 1.5,
      "text": "「{金属|きんぞく}」のお{宝|たから}の{効果|こうか}×1.5",
      "fact": "{鯖江|さばえ}のめがねづくりは、{雪|ゆき}が{深|ふか}くて{冬|ふゆ}に{農業|のうぎょう}ができない{地域|ちいき}の{副業|ふくぎょう}として{始|はじ}まりました。",
      "source": "https://www.nichibun-g.co.jp/data/case-study/cs_c-chiri/pdf/cs_c-chiri002_08.pdf"
    }
  ],
  "fukubiki": {
    "spinsPerCorrect": 1,
    "balls": [
      {
        "id": "white",
        "name": "{白|しろ}い{玉|たま}",
        "weight": 55,
        "prize": {
          "type": "coin",
          "min": 3,
          "max": 5
        },
        "text": "コインが{少|すこ}しもらえる"
      },
      {
        "id": "red",
        "name": "{赤|あか}い{玉|たま}",
        "weight": 25,
        "prize": {
          "type": "card"
        },
        "text": "その{町|まち}のカードを1{枚|まい}もらえる"
      },
      {
        "id": "blue",
        "name": "{青|あお}い{玉|たま}",
        "weight": 15,
        "prize": {
          "type": "treasure"
        },
        "text": "その{町|まち}のお{宝|たから}を1つもらえる"
      },
      {
        "id": "gold",
        "name": "{金|きん}の{玉|たま}",
        "weight": 5,
        "prize": {
          "type": "bonusStage",
          "stage": "namie"
        },
        "text": "{浪江町|なみえまち}への{招待状|しょうたいじょう}！ボーナスステージへ{行|い}ける"
      }
    ]
  },
  "stones": [
    {
      "id": "suisho",
      "name": "{水晶|すいしょう}",
      "rarity": 1,
      "weight": 40,
      "reward": {
        "type": "baseAddRun",
        "add": 50
      },
      "text": "この{旅|たび}のあいだ、{基本点|きほんてん}+50",
      "fact": "{水晶|すいしょう}は、{石英|せきえい}という{鉱物|こうぶつ}が、すきとおった{結晶|けっしょう}になったもの。{山梨|やまなし}では{古|ふる}くから{宝飾品|ほうしょくひん}や{彫刻|ちょうこく}の{材料|ざいりょう}に{使|つか}われてきました。",
      "source": "https://edu.csj.jp/chemedu/colorimage/64/64_k11.pdf"
    },
    {
      "id": "menou",
      "name": "めのう",
      "rarity": 1,
      "weight": 30,
      "reward": {
        "type": "baseAddRun",
        "add": 50
      },
      "text": "この{旅|たび}のあいだ、{基本点|きほんてん}+50",
      "fact": "めのうも{水晶|すいしょう}と{同|おな}じ{石英|せきえい}の{仲間|なかま}。とても{細|こま}かい{結晶|けっしょう}が{集|あつ}まってできていて、{色|いろ}や{模様|もよう}がさまざまです。",
      "source": "https://edu.csj.jp/chemedu/colorimage/64/64_k11.pdf"
    },
    {
      "id": "murasaki-suisho",
      "name": "{紫水晶|むらさきずいしょう}",
      "rarity": 2,
      "weight": 15,
      "reward": {
        "type": "multAddRun",
        "add": 0.5
      },
      "text": "この{旅|たび}のあいだ、{倍率|ばいりつ}+0.5",
      "fact": "{水晶|すいしょう}には、{無色|むしょく}{透明|とうめい}のものだけでなく、{紫|むらさき}や{黄色|きいろ}、{茶色|ちゃいろ}などの{色|いろ}がついたものもあります。",
      "source": "https://edu.csj.jp/chemedu/colorimage/64/64_k11.pdf"
    },
    {
      "id": "kokuyoseki",
      "name": "{黒曜石|こくようせき}",
      "rarity": 2,
      "weight": 10,
      "reward": {
        "type": "multAddRun",
        "add": 0.5
      },
      "text": "この{旅|たび}のあいだ、{倍率|ばいりつ}+0.5",
      "fact": "{黒曜石|こくようせき}は、マグマが{冷|ひ}えるときに{結晶|けっしょう}をほとんど{作|つく}らずに{固|かた}まった、{天然|てんねん}のガラス。むかしは{矢|や}じりなどの{石器|せっき}に{使|つか}われました。",
      "source": "https://www.city.asahikawa.hokkaido.jp/hakubutukan/navi/d082686_d/fil/tigaku_sheets_chousa_1.pdf"
    },
    {
      "id": "hisui",
      "name": "ひすい",
      "rarity": 3,
      "weight": 5,
      "reward": {
        "type": "treasure"
      },
      "text": "{甲府|こうふ}のお{宝|たから}を1つもらえる",
      "fact": "ひすいは{日本|にほん}の「{国石|こくせき}」。2016{年|ねん}に{日本鉱物科学会|にほんこうぶつかがっかい}が{選|えら}びました。{新潟|にいがた}{県|けん}の{糸魚川|いといがわ}{地域|ちいき}がおもな{産地|さんち}です。",
      "source": "https://www.gov-online.go.jp/eng/publicity/book/hlj/html/202110/202110_02_jp.html"
    }
  ],
  "kiln": [
    {
      "id": "futsu",
      "name": "ふつうの{青|あお}ひび",
      "weight": 60,
      "reward": {
        "type": "coin",
        "add": 10
      },
      "text": "コイン+10（{旅|たび}のあとにもらえる）",
      "fact": "{大堀相馬焼|おおぼりそうまやき}では、{素焼|すや}きを{約|やく}900〜950{度|ど}、{本焼|ほんや}きを{約|やく}1,250〜1,300{度|ど}で{行|おこな}います。",
      "source": "https://kougeihin.jp/craft/0401/"
    },
    {
      "id": "kirei",
      "name": "きれいな{青|あお}ひび",
      "weight": 30,
      "reward": {
        "type": "multAddRun",
        "add": 0.5
      },
      "text": "この{旅|たび}のあいだ、{倍率|ばいりつ}+0.5",
      "fact": "{青|あお}ひびは、{青磁釉|せいじゆう}という、うわぐすりをかけた{器|うつわ}の{表面|ひょうめん}に、{細|こま}かいひびが{模様|もよう}のように{広|ひろ}がるものです。",
      "source": "https://kougeihin.jp/craft/0401/"
    },
    {
      "id": "migoto",
      "name": "みごとな{青|あお}ひび",
      "weight": 10,
      "reward": {
        "type": "treasure",
        "ids": [
          "t-obori-aohibi",
          "t-obori-hashirigoma"
        ]
      },
      "text": "{大堀相馬焼|おおぼりそうまやき}のお{宝|たから}を1つ（{青|あお}ひび、または{走り駒|はしりごま}）",
      "fact": "{青|あお}ひびは、{器|うつわ}の{表面|ひょうめん}に{細|こま}かいひびが{模様|もよう}のように{広|ひろ}がる、{大堀相馬焼|おおぼりそうまやき}の{特|とく}ちょうです。",
      "source": "https://kougeihin.jp/craft/0401/"
    }
  ]
};
