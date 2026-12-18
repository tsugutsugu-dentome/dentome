// 段位ごとのノルマを、工房ごとに順番に決める（その工房まで来た旅のうち、目安の割合が合格する点にする）
process.env.REPO = process.argv[2] || require('path').resolve(__dirname, '../..');
const { B, MODELS, playTrip } = require('./sim.js');
const N = Number(process.argv[3] || 4000);
const PLAN = [
  { ref: 'hajimete', target: [0.95, 0.88, 0.82, 0.75] },
  { ref: 'futsuu',   target: [0.95, 0.85, 0.75, 0.72] },
  { ref: 'yoku',     target: [0.95, 0.85, 0.78, 0.72] },
];
// 2けたにまるめる（下にまるめるので、少しだけやさしくなる）
const nice = v => { if (v <= 0) return 0; const d = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.floor(v / d) * d; };
const result = [];
PLAN.forEach((plan, rank) => {
  const q = [0, 0, 0, 0];
  for (let k = 0; k < 4; k++) {
    B.ranks[rank].quota = q.map((v, i) => (i < k ? v : 0));
    const scores = [];
    for (let i = 0; i < N; i++) { const t = playTrip(rank, MODELS[plan.ref]); if (t.ws.length > k) scores.push(t.ws[k]); }
    scores.sort((a, b) => a - b);
    q[k] = nice(scores[Math.floor((1 - plan.target[k]) * scores.length)]);
  }
  B.ranks[rank].quota = q;
  result.push(q);
});
console.log(JSON.stringify(result));
