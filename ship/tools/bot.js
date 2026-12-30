/* 점검용 자동 항해:  node tools/bot.js [판수] [전략] [분] [난이도]   전략: mix near mid long torp novice */
require('../js/defs.js'); require('../js/map.js'); require('../js/sim.js');
const X = globalThis.HC, wrap = a => { a = (a + Math.PI) % (Math.PI*2); return a < 0 ? a + Math.PI : a - Math.PI; };
function play(seed, strat = 'mix', mins = 120, diff = 1){
  const g = X.Sea(null, diff, seed), S = g.S, M = g.M, R = X.rng(seed*7 + 1), log = {cap:[], hull:[], dead:0, deadAt:[], buys:0, raids:[0, 0], dock:0, idle:0}, nov = strat === 'novice', dt = 1/15; let T0 = null, siegeOn = 0, input = {}, next = 0, mode = 'fight', target = null, evN = 0;
  const kinds = strat === 'mix' || nov ? ['mid', 'near', 'mid', 'long', 'near', 'mid', 'torp', 'mid', 'near', 'long', 'mid', 'near'] : null, kind = i => { const k = kinds ? kinds[i] : strat; return k === 'torp' && S.era < 2 ? 'mid' : k; };
  const shop = () => { for(let n=0;n<60;n++){ const L = [], H = X.HULLS[S.hull], N = X.HULLS[S.hull + 1], add = (c, f, w = 1) => L.push({c, f, s:c/w}); const e = S.slots.indexOf(null); if(e >= 0) add(g.fitPrice(e), () => g.fit(e, kind(e)), 3);
      S.slots.forEach((w, i) => { if(w && !kinds && w.k !== kind(i)) add(g.fitPrice(i), () => g.fit(i, kind(i)), 9); if(w && w.l < g.cap()) add(g.gunPrice(i), () => g.gunUp(i), 1.3); }); if(S.arm < g.cap()) add(X.armCost(S.arm), () => g.armUp(), 1.6); if(S.eng < g.cap()) add(X.engCost(S.eng), () => g.engUp(), .55);
      S.ports.forEach((p, i) => { if(p.own && !nov){ if(p.fac < 4) add(X.facCost(i, p.fac), () => g.facUp(i), 1.1); if(i && p.bat < 4) add(X.batCost(i, p.bat), () => g.batUp(i), .5); } });
      if(N && N.era <= S.era){ if(S.cash >= N.cost){ g.hullUp(); log.hull.push([N.n, +(S.t/60).toFixed(1)]); continue; } if(S.cash > N.cost*.45 && !nov) return N.cost; }
      if(!L.length) return N && N.era <= S.era ? N.cost : 1e18; L.sort((a, b) => a.s - b.s); const b = L[0]; if(b.c > S.cash) return b.c; if(!b.f()) return 1e18; log.buys++; } return 1e18; };
  let want = X.fitCost(1);
  while(S.t < mins*60 && !(S.won && !process.env.ON)){
    if(g.t >= next){ next = g.t + (nov ? .9 : .3); const me = g.me; input.boost = false;
      if(g.over){ log.dead++; log.deadAt.push(+(S.t/60).toFixed(1)); for(let k=0;k<30;k++) g.step(dt, {}); g.revive(); mode = 'port'; continue; }
      while(S.pick){ const o = S.offer; g.pick(o[nov ? R()*o.length | 0 : Math.max(0, o.findIndex(k => 'load dmg hp crit fire'.includes(k)))]); }
      const d = g.dock(), low = me.hp < me.max*(nov ? .22 : .42); if(d >= 0 && g.t - me.hit > 2) want = shop();
      if(mode === 'port'){ if(d >= 0 && me.hp > me.max*.95){ mode = 'fight'; } } else if(low || S.cash >= want*(nov ? 2.5 : 1.6)) mode = 'port';
      if(mode === 'port'){ let b = null, bd = 1e9; M.ports.forEach((p, i) => { const e = Math.hypot(p.x - me.x, p.z - me.z); if(S.ports[i].own && e < bd){ bd = e; b = p; } }); input = {to:{x:b.x + b.dx*24, z:b.z + b.dz*24}}; if(low && g.t - me.hit < 3) input.boost = true; continue; }
      const need = M.ports.find(p => !S.ports[p.i].own), siege = need && (g.power() >= g.need(need.i)*(nov ? .8 : 1) || g.boss);
      siegeOn = siege && Math.hypot(need.x - me.x, need.z - me.z) < 500; let T = null, td = 1e9; for(const s of g.ships){ if(s.side !== 1 || s.dead) continue; const e = Math.hypot(s.x - me.x, s.z - me.z) - (s.r || 0); if(s.still && !(siege && s.port === need.i)) continue; const w = e + (s.base ? 60 : 0) + (s.zone >= S.era ? 900 : 0); if(e < (siege && !s.still ? 210 : s.flee ? 190 : 460) && w < td){ td = w; T = s; } }
      T0 = T; const c = null;
      if(c && (!T || td > 150)) input = {to:{x:c.x, z:c.z}};
      else if(T){ const e = Math.hypot(T.x - me.x, T.z - me.z) - (T.r || 0)*.6, P = {near:64, mid:115, long:200, torp:100}[kinds ? 'mid' : strat]*(kinds ? .8 : 1)*(1 + .1*(S.era - 1)), a = Math.atan2(T.z - me.z, T.x - me.x); if(nov) input = !M.clear(me.x, me.z, T.x - Math.cos(a)*(T.r || 0)*2, T.z - Math.sin(a)*(T.r || 0)*2) ? {to:{x:T.port != null && T.base ? M.ports[T.port].x + M.ports[T.port].dx*60 : T.x, z:T.port != null && T.base ? M.ports[T.port].z + M.ports[T.port].dz*60 : T.z}} : {dir:e > 70 ? a : a + 1.5, thr:1}; else { const o = wrap(me.a - a) > 0 ? 1 : -1, w = e > P*1.35 ? a + .15*o : e < P*.7 ? a + 2.2*o : a + (Math.PI/2 - (e/P - 1)*.9)*o; input = {to:null, dir:w, thr:1}; const q = M.depth(me.x + Math.cos(w)*60, me.z + Math.sin(w)*60); if(T.still && !M.clear(me.x, me.z, T.x - Math.cos(a)*(T.r || 0)*2.2, T.z - Math.sin(a)*(T.r || 0)*2.2)){ const p = M.ports[T.port]; input = {to:{x:p.x + p.dx*110, z:p.z + p.dz*110}}; } else if(q > -5) input = {to:{x:me.x + Math.cos(w)*70, z:me.z + Math.sin(w)*70}}; } }
      else { const G = siege ? {x:need.x + need.dx*150, z:need.z + need.dz*150} : g.raid ? g.goal().at : g.bounty && g.bounty.zone < S.era && R() < .9 ? g.bounty : g.near(); if(!G) { log.idle++; input = {}; } else input = {to:{x:G.x, z:G.z}}; if(siege) log.siege = (log.siege || 0) + 1; }
      if(input.to && !input.keep){ input.keep = 1; }
    }
    if(process.env.TR && (g.trN = (g.trN || 0) + dt) > 30){ g.trN = 0; const n = M.ports.find(p => !S.ports[p.i].own); console.log((S.t/60).toFixed(1), mode, 'pos', g.me.x | 0, g.me.z | 0, 'hp', (g.me.hp/g.me.max*100 | 0) + '%', 'cash', S.cash | 0, 'pow', g.power(), 'kill', S.st.kill, 'step', S.step, 'near', T0 ? (T0.type || 'fort') + (Math.hypot(T0.x - g.me.x, T0.z - g.me.z) | 0) : '-', 'port', n ? Math.hypot(n.x - g.me.x, n.z - g.me.z) | 0 : ''); }
    g.step(dt, input); for(const e of g.ev){ if(e.k === 'capture'){ log.cap.push([e.i, +(S.t/60).toFixed(1), 'P' + g.power()]); } if(e.k === 'dead') (log.how = log.how || []).push((S.t/60).toFixed(0) + (siegeOn ? 'S' : g.bounty && Math.hypot(g.bounty.x - g.me.x, g.bounty.z - g.me.z) < 250 ? 'B' : 'p')); if(e.k === 'raidwin') log.raids[0]++; if(e.k === 'raidlost') log.raids[1]++; } g.ev.length = 0; }
  return {seed, strat, t:+(S.t/60).toFixed(1), won:S.won, era:S.era, cap:log.cap.map(c => c.join(':')).join(' '), hull:log.hull.map(h => h[1]).join(' '), dead:log.dead, deadAt:log.deadAt, how:(log.how || []).join(' '), kill:S.st.kill, lv:S.lv, pow:g.power(), earn:X.num(S.st.earn), raids:log.raids.join('/'), idle:log.idle}; }
module.exports = {play};
if(require.main === module){ const [n = 3, st = 'mix', mins = 120, df = 1] = process.argv.slice(2); for(let i=1;i<=+n;i++) console.log(JSON.stringify(play(i, st, +mins, +df))); }
