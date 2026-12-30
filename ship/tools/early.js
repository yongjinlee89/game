/* 초반 속도 재기: node tools/early.js  → 초보 봇이 첫 선체까지 걸린 시간과 번 돈 */
const {play} = require('./bot.js'); for(const s of ['novice', 'mix']) for(const i of [1, 2, 3, 4]){ const r = play(i, s, 9, 1); console.log(s.padEnd(7), i, 'hull', r.hull, '| cap', r.cap, '| dead', r.dead, '| kill', r.kill, '| earn', r.earn); }
