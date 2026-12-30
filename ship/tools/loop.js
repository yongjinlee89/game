/* 되살아난 뒤 45초 안에 또 침몰하는 일이 있는지: node tools/loop.js 난이도 전략 씨앗... */
const {play} = require('./bot.js'), [d, st, ...L] = process.argv.slice(2); for(const s of L){ const r = play(+s, st, 25, +d), a = r.deadAt; let n = 0; for(let i=1;i<a.length;i++) if(a[i] - a[i - 1] < .75) n++; console.log('난이도', d, st, s, '침몰', a.join(' ') || '없음', '| 연달아', n, '| 시대', r.era); }
