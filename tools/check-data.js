// データの点検（ゲームには入れない。.gitignore で GitHub にも入らない）
// 使い方: node tools/check-data.js
// 問題・お宝・カード・コレクション・運・段位のデータと、絵や音のファイル名に、まちがいや抜けがないかを調べる
const fs = require('fs'), vm = require('vm'), path = require('path');
const repo = path.join(__dirname, '..');
const ctx = { window: {}, Math, console };
ctx.window.DENTOME = {}; ctx.DENTOME = ctx.window.DENTOME;
vm.createContext(ctx);
const html = fs.readFileSync(path.join(repo, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)].map(m => m[1]);
// ファイルの版（?v=）。全部そろっているか（古いファイルがブラウザに残って、まっ白になるのをふせぐため）
const versionsOf = h => [...h.matchAll(/<(?:script src|link rel="stylesheet" href)="[^"]+?(?:\?v=([^"]*))?"/g)].map(m => m[1] || '（なし）');
const shopPath = path.join(repo, 'shop.html');
const versions = new Set(versionsOf(html).concat(fs.existsSync(shopPath) ? versionsOf(fs.readFileSync(shopPath, 'utf8')) : []));
for (const f of scripts.filter(s => s.startsWith('data/'))) vm.runInContext(fs.readFileSync(path.join(repo, f), 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(path.join(repo, 'js/engine.js'), 'utf8'), ctx);
const D = ctx.DENTOME, B = D.balance;
const problems = [];
const bad = (where, msg) => problems.push(where + '：' + msg);
const exists = p => fs.existsSync(path.join(repo, p));
const engineSrc = fs.readFileSync(path.join(repo, 'js/engine.js'), 'utf8');
const mainSrc = fs.readFileSync(path.join(repo, 'js/main.js'), 'utf8');
const cssSrc = fs.readFileSync(path.join(repo, 'css/style.css'), 'utf8');

// ふりがなの書き方 {漢字|よみ}。かっこの数がそろっているか、中身が空でないか
function ruby(where, s) {
  if (typeof s !== 'string') return;
  const open = (s.match(/\{/g) || []).length, close = (s.match(/\}/g) || []).length;
  if (open !== close) bad(where, 'ふりがなの { } の数がそろっていない：' + s.slice(0, 40));
  for (const m of s.matchAll(/\{([^{}]*)\}/g)) {
    const parts = m[1].split('|');
    if (parts.length !== 2 || !parts[0] || !parts[1]) bad(where, 'ふりがなの形がおかしい：' + m[0]);
    else if (/[ぁ-ゖ]/.test(parts[0]) && !/[一-龯々]/.test(parts[0])) bad(where, '漢字のないところにふりがな：' + m[0]);
  }
}
function textFields(where, obj, keys) { keys.forEach(k => { if (obj[k] !== undefined) ruby(where + '.' + k, obj[k]); }); }

// --- 問題 ---
const qids = new Set();
for (const q of D.questions) {
  const w = '問題 ' + q.id;
  if (qids.has(q.id)) bad(w, 'id が重なっている'); qids.add(q.id);
  if (!['kofu', 'sabae', 'namie'].includes(q.city)) bad(w, '町がおかしい：' + q.city);
  if (![1, 2, 3].includes(q.level)) bad(w, '難しさがおかしい：' + q.level);
  if (!Array.isArray(q.choices) || q.choices.length !== 4) bad(w, '選択肢が4つでない');
  if (new Set(q.choices).size !== q.choices.length) bad(w, '同じ選択肢がある');
  ['q', 'explain', 'detail'].forEach(k => { if (!q[k]) bad(w, k + ' が空'); });
  textFields(w, q, ['q', 'explain', 'detail']);
  q.choices.forEach((c, i) => ruby(w + '.choices[' + i + ']', c));
  if (/\{何\|なん\}[がをにも]/.test([q.q, q.explain, q.detail].concat(q.choices).join(' '))) bad(w, '「何が・何を・何に・何も」の読みが「なん」になっている');
}
const perCity = {}; D.questions.forEach(q => { const k = q.city + ' L' + q.level; perCity[k] = (perCity[k] || 0) + 1; });

// --- お宝 ---
const handled = new Set([...engineSrc.matchAll(/"([a-zA-Z]+)"/g)].map(m => m[1]));
const phIds = [...(mainSrc.match(/const ICON_PH = \{[^}]*\}/) || [''])[0].matchAll(/"(t-[\w-]+)"/g)].map(m => m[1]);   // CSSの仮の絵があるお宝
const tids = new Set();
for (const t of D.treasures) {
  const w = 'お宝 ' + t.id;
  if (tids.has(t.id)) bad(w, 'id が重なっている'); tids.add(t.id);
  if (!handled.has(t.effect.type)) bad(w, '効果の種類をエンジンが知らない：' + t.effect.type);
  if (!t.image) bad(w, '絵がない');
  else if (!exists(t.image) && !phIds.includes(t.id)) bad(w, '絵のファイルがない（仮の絵もない）：' + t.image);
  (t.tags || []).forEach(g => { if (!D.tagNames[g]) bad(w, 'タグの読みがない：' + g); });
  if (!t.fact) bad(w, '豆知識（fact）がない');
  textFields(w, t, ['name', 'text', 'fact']);
}
// --- カード ---
const cids = new Set();
for (const c of D.cards) {
  const w = 'カード ' + c.id;
  if (cids.has(c.id)) bad(w, 'id が重なっている'); cids.add(c.id);
  if (!handled.has(c.effect.type)) bad(w, '効果の種類をエンジンが知らない：' + c.effect.type);
  if (!c.image || !exists(c.image)) bad(w, '絵のファイルがない：' + c.image);
  if (!c.short) bad(w, '手札の短い説明（short）がない');
  if (!c.fact) bad(w, '豆知識（fact）がない');
  textFields(w, c, ['name', 'text', 'fact', 'short']);
}
// --- コレクション ---
for (const cr of D.crafts) {
  textFields('工芸 ' + cr.id, cr, ['name', 'description']);
  for (const i of cr.collection) {
    const w = 'コレクション ' + i.id;
    if (!i.image || !exists(i.image)) bad(w, '絵のファイルがない：' + i.image);
    if (!(i.price > 0)) bad(w, '値段がない');
    const g = i.gift || {};
    if (g.unlock && !tids.has(g.unlock) && !cids.has(g.unlock)) bad(w, '開くもの（unlock）が見つからない：' + g.unlock);
    if (g.startCard && !cids.has(g.startCard)) bad(w, '山札にふえるカードが見つからない：' + g.startCard);
    if (!g.unlock && !g.startCard && !g.goldWeight) bad(w, '集めたときの効果（gift）がない');
    textFields(w, i, ['name']);
  }
}
// --- 運 ---
const L = D.luck;
L.weather.forEach(x => { if (!(x.weight > 0) || !x.fact || !D.tagNames[x.tag]) bad('天気 ' + x.id, 'weight・fact・tag のどれかがおかしい'); textFields('天気 ' + x.id, x, ['name', 'text', 'fact']); });
L.fukubiki.balls.forEach(x => { if (!(x.weight > 0) || !['coin', 'card', 'treasure', 'bonusStage'].includes(x.prize.type)) bad('玉 ' + x.id, 'weight か prize がおかしい'); textFields('玉 ' + x.id, x, ['name', 'text']); });
L.stones.forEach(x => { if (!(x.weight > 0) || !x.fact || !['baseAddRun', 'multAddRun', 'treasure'].includes(x.reward.type)) bad('石 ' + x.id, 'weight・fact・reward のどれかがおかしい'); textFields('石 ' + x.id, x, ['name', 'text', 'fact']); });
L.kiln.forEach(x => {
  if (!(x.weight > 0) || !x.fact) bad('窯出し ' + x.id, 'weight か fact がおかしい');
  if (x.reward.type === 'treasure') x.reward.ids.forEach(id => { if (!tids.has(id)) bad('窯出し ' + x.id, 'お宝が見つからない：' + id); });
  textFields('窯出し ' + x.id, x, ['name', 'text', 'fact']);
});
if (!D.treasures.some(t => t.rarity === 'maboroshi')) bad('お宝', '幻のお宝がない');
// --- 段位 ---
B.startDeck.forEach(id => { if (!cids.has(id)) bad('最初の山札', 'カードが見つからない：' + id); });
B.ranks.forEach((r, i) => {
  const w = '段位 ' + i;
  r.systems.forEach(s => { if (!B.systemNames[s]) bad(w, 'しくみの説明がない：' + s); });
  const qs = [r.quota].concat(Object.values(r.quotaByCity || {}));
  qs.forEach(q => { if (q.length !== 4 || q.some((v, k) => k > 0 && v <= q[k - 1])) bad(w, 'ノルマが4つでないか、だんだん上がっていない：' + q); });
  if (r.levels.length !== 4 || r.timeLimit.length !== 4) bad(w, 'levels か timeLimit が4つでない');
  textFields(w, r, ['name', 'about']);
});
B.ranks.forEach((r, i) => {
  ['perfectQuota', 'oneMissQuota'].forEach(k => {
    if (r[k] && (r[k].length !== 4 || r[k].some(x => typeof x !== 'number' || x < 0 || x > 1))) bad('段位 ' + i, k + ' は 0〜1 の数を4つ');
  });
  textFields('段位 ' + i, r, ['perfectNote']);
});
if (B.gradeTime && ['low', 'mid', 'high', 'jh'].some(k => typeof B.gradeTime[k] !== 'number' || B.gradeTime[k] < 0)) bad('balance', 'gradeTime は low・mid・high・jh の秒数（0以上）');
if (B.gradeLevel && ['low', 'mid', 'high', 'jh'].some(k => !Number.isInteger(B.gradeLevel[k]))) bad('balance', 'gradeLevel は low・mid・high・jh の整数');
if (B.rankUpPasses.length !== B.ranks.length - 1) bad('段位', 'rankUpPasses の数が合わない');
Object.entries(B.systemNames).forEach(([k, v]) => ruby('しくみの説明 ' + k, v));
// --- ミニゲーム・町 ---
D.cities.filter(c => !c.bonus).forEach(c => { if (!D.minigames[c.id]) bad('町 ' + c.id, 'ミニゲームがない'); });
Object.values(D.minigames).forEach(m => { if (!exists(m.image)) bad('ミニゲーム', '絵のファイルがない：' + m.image); });
// --- 音 ---
const synthNames = new Set([...fs.readFileSync(path.join(repo, 'js/sound.js'), 'utf8').matchAll(/^\s+(\w+):\s+function/gm)].map(m => m[1]));
const played = new Set([...mainSrc.matchAll(/S\.play\("(\w+)"[,)]/g)].map(m => m[1]));
for (const m of mainSrc.matchAll(/S\.play\("stone" \+/g)) ['stone1', 'stone2', 'stone3'].forEach(n => played.add(n));
for (const m of mainSrc.matchAll(/BALL_SOUND = \{([^}]*)\}/g)) [...m[1].matchAll(/"(\w+)"/g)].forEach(x => played.add(x[1]));
played.forEach(n => { if (!D.sounds[n]) bad('音', 'sounds.js にない名前で鳴らしている：' + n); if (!synthNames.has(n) && !/^bgm/.test(n)) bad('音', '仮の電子音がない：' + n); });
Object.keys(D.sounds).forEach(n => { if (!/^bgm/.test(n) && !synthNames.has(n)) bad('音', '仮の電子音がない：' + n); });
// --- CSS の絵 ---
for (const m of cssSrc.matchAll(/url\("\.\.\/([^"]+)"\)/g)) if (!exists(m[1])) bad('CSS', '絵のファイルがない：' + m[1]);
// --- ワークショップと購入ページのリンク（data/links.js）---
const LK = D.links || {};
['workshop', 'shop'].forEach(kind => (LK[kind] || []).forEach((l, i) => {
  const w = 'リンク ' + kind + '[' + i + ']';
  if (!l.name) bad(w, 'name がない');
  textFields(w, l, ['name', 'about', 'site']);
  if (l.url && !/^(https?:\/\/[^\s"'<>]+|[a-z0-9_-]+\.html(#[a-z0-9_-]+)?)$/i.test(l.url)) bad(w, 'url の形がおかしい（https:// から書く。ゲームの中のページなら shop.html#shop の形）：' + l.url);
  if (/^[a-z0-9_-]+\.html/i.test(l.url || '') && !exists(l.url.split('#')[0])) bad(w, 'ページのファイルがない：' + l.url);
  if (l.image && !exists(l.image)) bad(w, '絵のファイルがない：' + l.image);
}));

// --- そうび（data/crafts.js の equip と data/equip.js）---
const LOOK = D.equipLook || { parts: {} };
D.crafts.forEach(c => c.collection.forEach(i => {
  const where = 'そうび ' + i.id;
  if (!i.equip) return bad(where, 'equip がない');
  if (!LOOK.parts[i.equip.part]) bad(where, '場所がない：' + i.equip.part);
  const e = i.equip.effect || {};
  const ok = { craftMultAdd: 'add', multAdd: 'add', craftMult: 'mult', time: 'seconds' }[e.type];
  if (!ok) bad(where, '効果の種類がおかしい：' + e.type);
  else if (typeof e[ok] !== 'number') bad(where, ok + ' の数がない');
}));
if (!B.equipSlots || typeof B.equipSlots.base !== 'number') bad('balance', 'equipSlots がない');

// --- 町の探検（data/explore.js）---
Object.entries(D.explore || {}).forEach(([cityId, T]) => {
  const w = '探検 ' + cityId;
  if (!D.cities.some(c => c.id === cityId)) bad(w, '町が見つからない');
  textFields(w + ' start', T.start, ['name']);
  const ids = new Set(['start']);
  T.spots.forEach(s => {
    const ws = w + ' ' + s.id;
    if (ids.has(s.id)) bad(ws, 'id が重なっている'); ids.add(s.id);
    textFields(ws, s, ['name'].concat(s.short ? ['short'] : []));
    if (s.image !== 'snow' && !exists(s.image)) bad(ws, '絵のファイルがない：' + s.image);
    if (s.workshop && !(D.workshops || []).some(x => x.id === s.workshop)) bad(ws, '工房が見つからない：' + s.workshop);
    const q = D.questions.find(x => x.id === s.quiz);
    if (!q) bad(ws, 'クイズの問題が見つからない：' + s.quiz);
    else if (q.city !== cityId) bad(ws, 'クイズの問題が別の町：' + s.quiz);
    (s.facts || []).forEach(id => { const f = D.questions.find(x => x.id === id); if (!f || !f.detail) bad(ws, '豆知識（問題のくわしい説明）が見つからない：' + id); });
    [s.x, s.y].forEach(v => { if (!(v >= 0 && v <= 100)) bad(ws, '位置は 0〜100'); });
  });
  const onRoute = T.route.filter(r => typeof r === 'string');
  ids.forEach(id => { if (!onRoute.includes(id)) bad(w, '道（route）に入っていない場所：' + id); });
  onRoute.forEach(id => { if (!ids.has(id)) bad(w, '道（route）に知らない場所：' + id); });
});
if (D.explore && !(B.explore && typeof B.explore.stampCoins === 'number')) bad('balance', 'explore（スタンプのコイン）がない');

// --- 工芸のページのボタン（data/crafts.js の links）---
D.crafts.forEach(c => (c.links || []).forEach(l => {
  textFields('工芸 ' + c.id + ' links', l, ['name']);
  if (!/^https:\/\/[^\s"'<>]+$/.test(l.url || '')) bad('工芸 ' + c.id, 'links のアドレスの形がおかしい（https:// から）：' + l.url);
}));

// --- 協力してくれる工房（data/workshops.js）---
(D.workshops || []).forEach(w => {
  const where = '工房 ' + w.id;
  if (!D.cities.some(c => c.id === w.city)) bad(where, '町がない：' + w.city);
  if (!D.crafts.some(c => c.id === w.craft)) bad(where, '工芸がない：' + w.craft);
  textFields(where, w, ['name', 'lead', 'about'].concat(w.homepageName ? ['homepageName'] : []));
  (w.links || []).forEach(l => { textFields(where + ' links', l, ['name']); if (!/^https:\/\/[^\s"'<>]+$/.test(l.url || '')) bad(where, 'links のアドレスの形がおかしい（https:// から）：' + l.url); });
  (w.source || []).forEach(u => { if (!/^https?:\/\//.test(u)) bad(where, 'source のアドレスの形がおかしい：' + u); });
  if (D.questions.filter(q => q.craft === w.craft).length < 16) bad(where, 'この工芸の問題が少ない（修行で同じ問題がすぐ出る）：' + D.questions.filter(q => q.craft === w.craft).length + '問');
  [w.icon].concat(w.photos || []).filter(Boolean).forEach(f => { if (!exists(f)) bad(where, '絵のファイルがない：' + f); });
  if (w.homepage && !/^https?:\/\/[^\s"'<>]+$/.test(w.homepage)) bad(where, 'ホームページのアドレスの形がおかしい：' + w.homepage);
  (w.videos || []).forEach(v => { if (!/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(v.url || '')) bad(where, '動画のアドレスが YouTube ではない：' + v.url); });
});

// --- index.html の読み込み ---
scripts.forEach(s => { if (!exists(s)) bad('index.html', 'ファイルがない：' + s); });
if (versions.size !== 1 || versions.has('（なし）')) bad('index.html・shop.html', 'ファイルの版（?v=）がそろっていない：' + [...versions].join('、'));

console.log('問題の数：', JSON.stringify(perCity));
console.log('お宝', D.treasures.length, 'カード', D.cards.length, '工芸', D.crafts.length, 'コレクション', D.crafts.reduce((n, c) => n + c.collection.length, 0));
console.log(problems.length ? '見つかった問題 ' + problems.length + ' 件：\n' + problems.join('\n') : '問題は見つからなかった');
