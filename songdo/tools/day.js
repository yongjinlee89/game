/* 달, 날씨, 시간대에 따른 손님과 이익: node songdo/tools/day.js [업종] */
const {city, Z} = require('./bot.js'), W = v => Math.round(v).toLocaleString();
const g = Z.Game(city, null, 1); g.G.eco = 1; g.G.wx = 0; for(const k in g.G.tn) g.G.tn[k].v = 1;
const site = k => { const o = g.best(k, 10)[4].o; return {k, b:o.i, lv:1, p:1, s:1, rep:3, ad:0, aw:1, rk:1, hid:1}; }, only = process.argv[2], K = Object.keys(Z.SHOP).filter(k => !only || Z.SHOP[k].n === only || k === only);
const sh = (s, a, b) => { let n = 0; for(let h=a;h<b;h++) n += s[h % 24]; return n; };
for(const k of K){ const s = site(k), D = g.simu(s), hi = D.mon.reduce((a, m) => m.net > a.net ? m : a), lo = D.mon.reduce((a, m) => m.net < a.net ? m : a), J = D.mon[0];
  console.log(`\n[${Z.SHOP[k].n}] 한 해 ${W(D.mon.reduce((a, m) => a + m.net, 0))}만, 최고 ${hi.m}월 ${W(hi.net)}, 최저 ${lo.m}월 ${W(lo.net)}`);
  console.log(' 달  ' + D.mon.map(m => `${m.m}월 ${W(m.n)}명/${W(m.net)}`).join(' | ')); console.log(' 날씨 ' + D.wx.map(w => `${w.w.n}(${w.m}월) ${Math.round(w.dn*100)}%/${w.dv > 0 ? '+' : ''}${W(w.dv)}`).join(' | '));
  console.log(' 시간 ' + [['아침', 5, 11], ['점심', 11, 14], ['오후', 14, 18], ['저녁', 18, 21], ['밤', 21, 29]].map(([t, a, b]) => `${t} ${Math.round(sh(J.hs, a, b)/J.n*100)}%`).join(' ') + `, 놓친 손님 ${W(J.lost)}`); }
