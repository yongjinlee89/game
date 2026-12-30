/* 한 척: 규칙 엔진. 화면 없이 node 로도 돈다. 화면은 g.ev 에 쌓이는 사건만 보고 그린다 */
(() => {
const X = globalThis.HC, {HULLS, KINDS, KEYS, ZONES, FOES, PERKS, SMALL, TRADE, FAC, BAT, DIFF} = X;
const TAU = Math.PI*2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
const FACE = {F:0, A:Math.PI}, ARC = {F:2.35, A:2.35, S:1.22};

X.Sea = (save, diffI = 1, seed = 0) => {
  const M = X.Map(), D = DIFF[save ? save.diff : diffI], rnd = seed ? X.rng(seed) : Math.random, gauss = () => (rnd() + rnd() + rnd() - 1.5)*1.15;
  const S = save ? JSON.parse(JSON.stringify(save)) : {v:X.VER, diff:diffI, cash:0, hull:0, slots:[{k:'mid', l:1}, null], arm:0, eng:0, perks:{}, lv:0, xp:0, pick:0, offer:null, era:1, danger:0, step:0, bounty:0, t:0, x:0, z:0, port:0, ports:M.ports.map((p, i) => ({own:i === 0, fac:0, bat:0})), st:{kill:0, dead:0, earn:0, dealt:0, best:0}, won:false};
  const g = {S, M, ev:[], ships:[], shots:[], loot:[], me:null, packs:M.packs.map(p => ({...p, up:false, cd:0})), forts:[], raid:null, raidCd:150, bounty:null, combo:0, comboT:0, zone:0, over:false, rnd};
  let uid = 1; const ev = (k, o) => { g.ev.push({k, ...o}); if(g.ev.length > 4000) g.ev.splice(0, 2000); };
  const perk = id => S.perks[id] || 0, cap = g.cap = () => S.era*X.STEP + S.danger*2;
  const scale = () => Math.pow(1.3, S.danger);

  /* ================= 배 만들기 ================= */
  const mounts = (H, slots) => { const G = []; H.slots.forEach((s, i) => { const w = slots[i]; if(!w) return; const add = side => G.push({i, k:w.k, l:w.l, side, x:s.t*H.len, z:side*s.w*H.beam/2, f:s.k === 'S' ? side*Math.PI/2 : FACE[s.k], arc:ARC[s.k], a:0, cd:rnd()*KINDS[w.k].cd}); if(s.k === 'S'){ add(-1); add(1); } else add(0); }); for(const q of G) q.a = q.f; return G; };
  const myMax = () => Math.round(HULLS[S.hull].hp*(1 + X.ARM*S.arm)*(1 + .12*perk('hp')));
  function build(keep){ const H = HULLS[S.hull], o = g.me, r = o ? o.hp/o.max : 1, max = myMax(); g.me = {id:0, side:0, me:true, hull:S.hull, len:H.len, beam:H.beam, x:o ? o.x : S.x, z:o ? o.z : S.z, a:o ? o.a : M.ports[0] ? Math.atan2(M.ports[S.port].dz, M.ports[S.port].dx) : 0, v:o ? o.v : 0, w:0, hp:keep ? max*r : max, max, sp:H.sp*(1 + X.ENG*S.eng)*(1 + .08*perk('sail')), turn:H.turn*(1 + .02*S.eng)*(1 + .08*perk('sail')), guns:mounts(H, S.slots), hit:-99, burn:0, burnT:0, ram:0, boost:0, boostCd:o ? o.boostCd : 0, n:0};
    if(o){ const i = g.ships.indexOf(o); if(i >= 0) g.ships[i] = g.me; else g.ships.unshift(g.me); } else g.ships.unshift(g.me); return g.me; }
  g.rebuild = () => build(true);
  /* 배의 힘 하나로 견주기: 내구도와 1초 화력을 곱해 만든 숫자 */
  const dps = (G, side = 1) => { let d = 0; for(const q of G) d += X.wDmg(q.k, q.l)/KINDS[q.k].cd*(q.side ? .62 : .9)*({near:.85, mid:.62, long:.42, torp:.5})[q.k]; return d*side; };
  g.power = () => Math.round(Math.sqrt(g.me.max*Math.max(1, dps(g.me.guns)*(1 + .1*perk('dmg'))*(1 + .09*perk('load'))))*2);

  function foe(type, zone, lv, x, z, o = {}){ const F = FOES[type], Z = ZONES[zone], era = zone + 1, k = scale(), H = F.body === 'small' ? SMALL[zone] : F.body === 'trade' ? TRADE[zone] : HULLS[zone*2 + (F.body === 'high' ? 1 : 0)];
    const up = (1 + lv*.75)*k, hp = Z.hp*F.hp*up*D.hp*(o.hp || 1), dmg = Z.dmg*(1 + lv*.55)*k*D.dmg*(o.dmg || 1)*(zone === 0 && S.step < 3 ? .6 : 1), G = [], L = era*X.STEP - 2 + Math.round(lv*2);
    const gun = (kd, side, t) => G.push({k:kd, l:clamp(L, 1, 15), side, x:t*H.len, z:side*.4*H.beam, f:side ? side*Math.PI/2 : t > 0 ? 0 : Math.PI, arc:side ? 1.3 : 2.35, a:side ? side*Math.PI/2 : t > 0 ? 0 : Math.PI, cd:rnd()*KINDS[kd].cd, dmg:KINDS[kd].dmg*dmg});
    for(let i=0;i<(F.near || 0);i++){ gun('near', -1, .18 - i*.22); gun('near', 1, .18 - i*.22); } for(let i=0;i<(F.mid || 0);i++) gun('mid', 0, i ? -.34 : .33); for(let i=0;i<(F.long || 0);i++) gun('long', 0, F.mid ? .22 : i ? -.3 : .3); for(let i=0;i<(F.torp || 0);i++){ gun('torp', -1, 0); gun('torp', 1, 0); }
    const base = 21 + zone*2.1, s = {id:uid++, side:1, type, zone, lv, hull:F.body === 'small' ? 's' + era : F.body === 'trade' ? 'm' + era : zone*2 + (F.body === 'high' ? 1 : 0), len:H.len, beam:H.beam, x, z, a:rnd()*TAU, v:0, w:0, hp, max:hp, sp:base*F.sp*(o.sp || 1), turn:(H.turn || F.turn)*.95, guns:G, hit:-99, burn:0, burnT:0, ram:0, boost:0, n:0, pref:F.pref*(1 + .12*zone), flee:F.flee, gold:Z.g*F.g*(1 + lv*.6)*Math.pow(1.2, S.danger)*(o.gold || 1), xp:F.xp*(1 + zone*.75)*(o.xp || 1), hx:x, hz:z, wx:x, wz:z, wt:0, orb:rnd() < .5 ? 1 : -1, ...o.set};
    g.ships.push(s); return s; }
  /* 움직이지 않는 것: 해상 포대와 요새. 우리 항구의 포대도 같다 */
  function fort(p, i, base){ const own = S.ports[p.i].own, z = p.i ? p.zone : clamp(S.era - 1, 0, 1), Z = ZONES[z], lv = own ? S.ports[p.i].bat : 1, k = scale(), b = p.bats[i];
    const hp = own ? Z.hp*(base ? 9 : 2.2 + lv*1.6) : Z.hp*(base ? 8 : 3)*k*D.hp, s = {id:uid++, side:own ? 0 : 1, still:true, port:p.i, base:!!base, zone:z, len:base ? 40 : 15, beam:base ? 40 : 15, r:base ? 25 : 8.5, x:base ? p.cx : b.x, z:base ? p.cz : b.z, a:Math.atan2(p.dz, p.dx), v:0, hp, max:hp, guns:[], hit:-99, burn:0, burnT:0, ram:0, n:base ? p.n : '', gold:base ? 0 : Z.g*1.6, xp:base ? 0 : 2 + z, lv:own ? lv : z + 1, bi:i};
    if(!base){ const dm = own ? Z.dmg*(1 + lv*.5)*1.5 : Z.dmg*1.15*k*D.dmg, add = (kd, dx) => s.guns.push({k:kd, l:clamp(z*3 + 2, 1, 15), side:0, x:dx, z:0, f:0, arc:9, a:0, cd:rnd()*3, dmg:KINDS[kd].dmg*dm}); add('mid', 0); if(i % 2 === 0 || own && lv > 1) add('long', 0); }
    g.ships.push(s); g.forts.push(s); return s; }
  function setPort(i){ const p = M.ports[i], q = S.ports[i]; for(const f of g.forts) if(f.port === i){ f.gone = true; } g.ships = g.ships.filter(s => !s.gone); g.forts = g.forts.filter(s => !s.gone); if(q.own){ if(q.bat) p.bats.slice(0, 2).forEach((_, k) => fort(p, k)); if(i) fort(p, 0, true); } else { p.bats.forEach((_, k) => fort(p, k)); fort(p, 0, true); } }
  g.setPort = setPort;

  /* ================= 피해 ================= */
  function hurt(s, d, by, x, z, crit){ if(s.dead || s.hp <= 0) return; if(s.base && s.side === 1 && g.forts.some(f => f.port === s.port && !f.base && f.side === 1)) d *= .35;      // 해상 포대가 남아 있으면 요새가 잘 버틴다
    s.hp -= d; s.hit = g.t; if(by && by.me) S.st.dealt += d; ev('hit', {x, z, d, s, crit, me:!!(by && by.me)}); if(s.hp <= 0) kill(s, by); }
  /* 전리품은 격침한 순간 바로 들어온다. 물에 뜬 상자는 보기만 하는 잔해다 */
  function drop(x, z, v, n){ v *= D.gold*(1 + .12*perk('gold')); S.cash += v; S.st.earn += v; ev('gold', {v, x, z}); for(let i=0;i<n;i++){ const a = rnd()*TAU, r = 3 + rnd()*13; g.loot.push({x:x + Math.cos(a)*r, z:z + Math.sin(a)*r, t:0, s:rnd()*9}); } }
  function gain(xp){ S.xp += xp; while(S.xp >= X.xpNeed(S.lv)){ S.xp -= X.xpNeed(S.lv); S.lv++; S.pick++; ev('lv', {n:S.lv}); } if(S.pick && !S.offer) deal(); }
  function deal(){ const L = Object.keys(PERKS).filter(k => !PERKS[k].max || perk(k) < PERKS[k].max), o = []; while(o.length < 3 && L.length){ o.push(L.splice(rnd()*L.length | 0, 1)[0]); } S.offer = o; }
  g.pick = id => { if(!S.pick || !S.offer || !S.offer.includes(id)) return false; S.perks[id] = perk(id) + 1; S.pick--; S.offer = null; if(S.pick) deal(); build(true); ev('pick', {id}); return true; };
  function kill(s, by){ s.dead = true; s.hp = 0; ev('sink', {s, by});
    if(s.me){ const lost = Math.round(S.cash*D.lose); S.cash -= lost; S.st.dead++; g.over = true; g.lost = lost; ev('dead', {lost}); return; }
    if(s.side === 0){ if(!s.base) s.back = 50; return; }
    g.combo = g.comboT > 0 ? Math.min(10, g.combo + 1) : 1; g.comboT = 14; const bonus = 1 + (g.combo - 1)*.05;
    if(s.gold) drop(s.x, s.z, s.gold*bonus, s.type === 'trade' ? 5 : s.boss || s.bounty ? 9 : 3); if(!s.still) S.st.kill++;
    const near = Math.hypot(s.x - g.me.x, s.z - g.me.z) < 700; if(near) gain(s.xp);
    if(near && !s.boss && !g.over && g.me.hp < g.me.max*.97 && rnd() < (s.still ? 1 : .2)){ g.me.hp = Math.min(g.me.max, g.me.hp + g.me.max*(s.still ? .14 : .12)); ev('fix', {x:s.x, z:s.z}); }
    const b = perk('boom'); if(b && !s.still && by && by.me) for(const o of g.ships) if(o.side === 1 && !o.dead && o !== s && Math.hypot(o.x - s.x, o.z - s.z) < 34 + s.len*.5 + (o.r || 0)) hurt(o, s.max*.16*b, by, o.x, o.z);
    if(s.bounty){ S.bounty++; const v = Math.round(s.reward); S.cash += v; S.st.earn += v; ev('bounty', {n:s.n, v}); g.bounty = null; g.bountyCd = 6; if(S.won && s.great){ S.danger++; ev('danger', {n:S.danger}); for(const p of g.packs) p.fresh = true; } }
    if(s.still || s.boss) fortCheck(s.port); }
  function fortCheck(i){ const base = g.forts.find(f => f.port === i && f.base), P = S.ports[i]; if(P.own) return;
    if(!P.boss && base && (base.dead || base.hp < base.max*.55 || !g.forts.some(f => f.port === i && !f.base && !f.dead))) callBoss(i);
    if(base && base.dead && g.boss && g.boss.port === i && g.boss.dead) capture(i); }
  function callBoss(i){ const p = M.ports[i]; S.ports[i].boss = 1; const b = foe('cap', p.zone, 1.6, p.x + p.dx*24, p.z + p.dz*24, {hp:1.75, dmg:.85, gold:3, xp:3, sp:1.12, set:{boss:true, port:i, n:ZONES[p.zone].boss, a:Math.atan2(p.dz, p.dx), v:12}}); b.leash = 620; g.boss = b; ev('boss', {s:b}); }
  function capture(i){ const P = S.ports[i], z = M.ports[i].zone; P.own = true; delete P.boss; g.boss = null; const v = Math.round(ZONES[z].g*14*D.gold); S.cash += v; S.st.earn += v; for(const s of g.ships) if(s.pk != null && s.zone === z && !s.bounty && Math.hypot(s.x - M.ports[i].x, s.z - M.ports[i].z) < 420) s.flee = true;
    const up = S.era < 5 && z + 2 > S.era; if(up) S.era = z + 2; setPort(i); if(z === 4 && !S.won){ S.won = true; S.wonT = S.t; } ev('capture', {i, v, era:up ? S.era : 0, won:z === 4}); g.bounty && (g.bounty.dead ? 0 : (g.bounty.gone = true)); g.ships = g.ships.filter(s => !s.gone); g.bounty = null; g.bountyCd = 5; }

  /* ================= 쏘기 ================= */
  function fire(s, q, T, dist){ const K = KINDS[q.k], era = X.lvEra(q.l), ca = Math.cos(s.a), sa = Math.sin(s.a), gx = s.x + ca*q.x - sa*q.z, gz = s.z + sa*q.x + ca*q.z, me = s.me;
    let dmg = q.dmg || X.wDmg(q.k, q.l); if(me) dmg *= 1 + .1*perk('dmg'); const crit = me && rnd() < .08*perk('crit'); if(crit) dmg *= 3;
    const v = K.v*(q.k === 'torp' ? 1 + .12*(era - 1) : 1 + .08*(era - 1)), tof = dist/v, spr = K.spr*(me ? Math.pow(.85, perk('aim')) : 1.12), er = spr*dist, tx = T.x + (T.v ? Math.cos(T.a)*T.v*tof*.92 : 0), tz = T.z + (T.v ? Math.sin(T.a)*T.v*tof*.92 : 0);
    if(q.k === 'torp'){ const a = Math.atan2(tz - gz, tx - gx) + gauss()*spr*2; g.shots.push({k:'torp', x:gx, z:gz, a, v, t:0, T:X.wRange('torp', q.l)*1.25/v, dmg, by:s, side:s.side, era, crit, u:uid++}); ev('fire', {s, q, x:gx, z:gz, a, w:q.k, era}); return; }
    const x1 = tx + gauss()*er*1.25, z1 = tz + gauss()*er*1.25, a = Math.atan2(z1 - gz, x1 - gx), L = Math.hypot(x1 - gx, z1 - gz);
    const o = {k:q.k, x:gx, z:gz, x0:gx, z0:gz, x1, z1, t:0, T:Math.max(.06, L/v), dmg, by:s, side:s.side, era, crit, L, u:uid++}; if(q.k === 'long' && era >= 4){ o.home = T; o.ex = x1 - tx; o.ez = z1 - tz; } g.shots.push(o); ev('fire', {s, q, x:gx, z:gz, a, w:q.k, era}); }
  /* 두목의 일제 사격: 내가 갈 자리를 겨눠 한 줄로 쏟아붓는다. 떨어질 자리가 먼저 보이므로 배를 돌리거나 속력을 바꿔 피한다 */
  function salvo(s){ const me = g.me, Z = ZONES[s.zone], T = 2.5 + me.len*.007, x = me.x + Math.cos(me.a)*me.v*T*.8, z = me.z + Math.sin(me.a)*me.v*T*.8, a = Math.atan2(z - s.z, x - s.x), c = Math.cos(a), d = Math.sin(a), n = 7, gap = 17 + me.len*.06, era = s.zone + 1, dmg = KINDS.long.dmg*Z.dmg*scale()*D.dmg*1.7, w = 13; for(let i=0;i<n;i++){ const f = (i - (n - 1)/2)*gap, j = (rnd() - .5)*9, x1 = x + c*f - d*j, z1 = z + d*f + c*j, L = Math.hypot(x1 - s.x, z1 - s.z); g.shots.push({k:'long', x:s.x, z:s.z, x0:s.x, z0:s.z, x1, z1, t:0, T:T + i*.09, dmg, by:s, side:1, era, L, u:uid++}); } const h = (n - 1)/2*gap + w; ev('salvo', {s, a, era, T:T + .3, w, x0:x - c*h, z0:z - d*h, x1:x + c*h, z1:z + d*h}); }
  const inside = (o, x, z, m) => { if(o.r) return Math.hypot(o.x - x, o.z - z) < o.r + m; const dx = x - o.x, dz = z - o.z, c = Math.cos(o.a), s = Math.sin(o.a), l = dx*c + dz*s, w = -dx*s + dz*c; return Math.abs(l) < o.len*.5 + m && Math.abs(w) < o.beam*.5 + m; };
  function land(b){ const mg = b.k === 'near' ? 1.6 : 2.4; let hit = false;
    for(const o of g.ships){ if(o.side === b.side || o.dead || Math.abs(o.x - b.x) > 90 || Math.abs(o.z - b.z) > 90) continue;
      if(inside(o, b.x, b.z, mg)){ hurt(o, b.dmg, b.by, b.x, b.z, b.crit); burn(o, b); hit = true; if(b.k !== 'long') break; } else if(b.k === 'long'){ const d = Math.hypot(o.x - b.x, o.z - b.z) - (o.r || o.beam); if(d < KINDS.long.splash){ hurt(o, b.dmg*.4, b.by, b.x, b.z); hit = true; } } }
    if(!hit) ev('miss', {x:b.x, z:b.z, w:b.k, era:b.era, land:M.depth(b.x, b.z) > 0}); }
  function burn(o, b){ const f = b.by.me ? perk('fire') : 0; if(f && !o.dead){ o.burn = Math.max(o.burn, b.dmg*.25*f/4); o.burnT = 4; } }
  function shots(dt){ for(let i=g.shots.length-1;i>=0;i--){ const b = g.shots[i]; b.t += dt; let end = b.t >= b.T;
      if(b.k === 'torp'){ b.x += Math.cos(b.a)*b.v*dt; b.z += Math.sin(b.a)*b.v*dt; if(b.t > .35) for(const o of g.ships){ if(o.side === b.side || o.dead || !inside(o, b.x, b.z, 1.2)) continue; hurt(o, b.dmg, b.by, b.x, b.z, b.crit); burn(o, b); ev('boom', {x:b.x, z:b.z}); end = true; break; } if(!end && M.depth(b.x, b.z) > -1){ ev('boom', {x:b.x, z:b.z}); end = true; if(b.by && b.by.me){ const f = g.forts.find(o => o.base && o.side === 1 && !o.dead && Math.hypot(o.x - b.x, o.z - b.z) < 82); if(f) hurt(f, b.dmg*.6, b.by, b.x, b.z, b.crit); } /* 부두에서 터진 어뢰는 뒤쪽 요새에도 피해를 준다 */ } }
      else { if(b.home && !b.home.dead){ const k = 1 - Math.exp(-dt*1.6); b.x1 += (b.home.x + b.ex - b.x1)*k; b.z1 += (b.home.z + b.ez - b.z1)*k; } const f = Math.min(1, b.t/b.T); b.x = b.x0 + (b.x1 - b.x0)*f; b.z = b.z0 + (b.z1 - b.z0)*f; if(end) land(b); }
      if(end) g.shots.splice(i, 1); } }
  function guns(s, dt){ let rate = 1, rg = 1; if(s.me){ rate = 1 + .09*perk('load'); if(s.hp < s.max*.4) rate += .35*perk('last'); rg = 1 + .07*perk('range'); }
    if(!(s.look > g.t)){ s.look = g.t + .2; s.seen = []; let R = 0; for(const q of s.guns) R = Math.max(R, X.wRange(q.k, q.l)*rg); for(const o of g.ships){ if(o.side === s.side || o.dead) continue; const d = Math.hypot(o.x - s.x, o.z - s.z) - (o.r || 0); if(d < R + 20) s.seen.push([d, o]); } s.seen.sort((a, b) => a[0] - b[0]); if(s.me){ const i = s.seen.findIndex(e => e[1].flee || e[1].base); if(i === 0 && s.seen.length > 1 && s.seen[1][0] < s.seen[0][0] + 70) s.seen.push(s.seen.shift()); } }
    for(const q of s.guns){ q.cd -= dt*rate; const R = X.wRange(q.k, q.l)*rg; let T = null, td = 0, ta = 0; for(const [, o] of s.seen){ if(o.dead) continue; const dx = o.x - s.x, dz = o.z - s.z, d = Math.hypot(dx, dz) - (o.r || 0)*.6; if(d > R) continue; const a = wrap(Math.atan2(dz, dx) - s.a); if(Math.abs(wrap(a - q.f)) > q.arc) continue; if(q.k === 'torp' && o.base && !s.me) continue; T = o; td = Math.max(6, d); ta = a; break; }
      q.on = !!T; const want = T ? ta : q.f, da = wrap(want - q.a); q.a = wrap(q.a + clamp(da, -3.4*dt, 3.4*dt)); if(T && q.cd <= 0 && Math.abs(da) < .35){ const K = KINDS[q.k]; q.cd = K.cd*(.94 + rnd()*.12); fire(s, q, T, td); } else if(!T && q.cd < 0) q.cd = 0; } }

  /* ================= 움직임 ================= */
  function shore(s, want){ const probe = (a, d) => M.depth(s.x + Math.cos(a)*d, s.z + Math.sin(a)*d) + (s.x + Math.cos(a)*d < 40 || s.z + Math.sin(a)*d < 40 || s.x + Math.cos(a)*d > M.W - 40 || s.z + Math.sin(a)*d > M.H - 40 ? 50 : 0), d0 = s.len*.6 + 12, L = -4.5, bad = a => (probe(a, d0) > L ? 1 : 0) + (probe(a, d0 + 28) > L ? .6 : 0) + (probe(a, d0 + 62) > L ? .3 : 0);
    if(!bad(want)) return want; let b = 9, r = want; for(let i=1;i<9;i++) for(const k of [1, -1]){ const a = want + k*i*.35, c = bad(a) + i*.07 + (k !== (s.orb || 1) ? .02 : 0); if(c < b){ b = c; r = a; } } return r; }
  /* 목적지까지 막힌 데가 없으면 곧장, 있으면 뱃길을 따라간다 */
  let nav = null; function course(to){ const me = g.me; if(!nav || g.t > nav.t || Math.hypot(nav.x - to.x, nav.z - to.z) > 45){ nav = {x:to.x, z:to.z, t:g.t + 2.5, L:M.clear(me.x, me.z, to.x, to.z) ? null : M.path(me.x, me.z, to.x, to.z), i:0}; } if(!nav.L) return to; const L = nav.L; while(nav.i < L.length - 1 && Math.hypot(L[nav.i].x - me.x, L[nav.i].z - me.z) < 34) nav.i++; for(let k=Math.min(L.length - 1, nav.i + 8);k>nav.i;k--) if(M.clear(me.x, me.z, L[k].x, L[k].z)){ nav.i = k; break; } return L[nav.i]; }
  function move(s, want, thr, dt){ const top = s.sp*(s.boost > 0 ? 1.75 : 1 + (s.cr || 0)*.6)*thr, k = s.boost > 0 ? 2.2 : .62; s.v += clamp(top - s.v, -s.sp*.8*dt, s.sp*k*dt); if(want != null){ const da = wrap(want - s.a), g2 = clamp(.4 + s.v/s.sp*.75, .4, 1.05), t = s.turn*g2; const w = clamp(da*2.6, -t, t); s.w += (w - s.w)*Math.min(1, dt*5); } else s.w += (0 - s.w)*Math.min(1, dt*3); s.a = wrap(s.a + s.w*dt); const px = s.x, pz = s.z; s.x += Math.cos(s.a)*s.v*dt; s.z += Math.sin(s.a)*s.v*dt;
    s.x = clamp(s.x, 20, M.W - 20); s.z = clamp(s.z, 20, M.H - 20); s.aground = false;
    for(const f of [.42, 0, -.42]){ const x = s.x + Math.cos(s.a)*s.len*f, z = s.z + Math.sin(s.a)*s.len*f, d = M.depth(x, z); if(d > -2.2){ const e = 9, gx = M.depth(x + e, z) - M.depth(x - e, z), gz = M.depth(x, z + e) - M.depth(x, z - e), l = Math.hypot(gx, gz) || 1, p = Math.min(26*dt, (d + 2.6)*.6 + .1); s.x -= gx/l*p; s.z -= gz/l*p; s.v *= Math.pow(.12, dt); s.aground = true; } } }
  function ai(s, dt){ const me = g.me; let T = null, td = 1e9; if(s.raid){ for(const o of g.ships) if(o.side === 0 && !o.dead && (o.me ? Math.hypot(o.x - s.x, o.z - s.z) < 190 : o.port === s.raid.i)){ const d = Math.hypot(o.x - s.x, o.z - s.z); if(d < td){ td = d; T = o; } } if(!T) { T = null; } }
    else if(!me.dead && !g.over){ const d = Math.hypot(me.x - s.x, me.z - s.z), see = (s.on || s.hunt ? 430 : 250 + s.zone*22) + (s.boss ? 400 : 0); if(d < see && (Math.hypot(s.x - s.hx, s.z - s.hz) < (s.leash || 520) || d < 130) && !(d > 160 && Math.hypot(me.x - M.ports[0].x, me.z - M.ports[0].z) < 210)){ T = me; td = d; } }
    s.on = !!T; let want, thr = 1;
    if(T && s.flee){ want = Math.atan2(s.z - T.z, s.x - T.x) + Math.sin(g.t*.4 + s.id)*.35; }
    else if(T){ const at = Math.atan2(T.z - s.z, T.x - s.x), P = s.pref + (T.r || 0), r = td/P; if(s.type === 'torp'){ s.run = s.run > 0 ? s.run - dt : 0; if(!s.run && td < P) s.run = 5.5; want = s.run ? at + Math.PI*.86*s.orb : at + .12*s.orb; } else if(r > 1.3) want = at + .22*s.orb; else if(r < .72) want = at + Math.PI*.72*s.orb; else want = at + Math.PI*(.5 - (r - 1)*.55)*s.orb; if(s.aground || rnd() < dt*.03) s.orb = -s.orb; }
    else { if(s.raid){ s.wx = s.raid.x; s.wz = s.raid.z; } else if((s.wt -= dt) < 0 || Math.hypot(s.wx - s.x, s.wz - s.z) < 30){ s.wt = 14 + rnd()*10; const a = rnd()*TAU, r = 40 + rnd()*110; s.wx = s.hx + Math.cos(a)*r; s.wz = s.hz + Math.sin(a)*r; } want = Math.atan2(s.wz - s.z, s.wx - s.x); thr = s.raid ? .95 : .45; }
    for(const o of g.ships) if(o !== s && !o.dead && o.side === s.side && !o.still){ const dx = s.x - o.x, dz = s.z - o.z, d = Math.hypot(dx, dz), m = (s.len + o.len)*.55 + 6; if(d < m && d > .1) want += clamp(wrap(Math.atan2(dz, dx) - want), -1, 1)*(1 - d/m)*.8; }
    move(s, shore(s, want), thr, dt); }
  function bump(dt){ const L = g.ships; for(let i=0;i<L.length;i++) for(let j=i+1;j<L.length;j++){ const a = L[i], b = L[j]; if(a.dead || b.dead || a.still && b.still || a.base || b.base) continue; const dx = b.x - a.x, dz = b.z - a.z, m = (a.len + b.len)*.5; if(Math.abs(dx) > m || Math.abs(dz) > m) continue;
      let best = 0, nx = 0, nz = 0; const pa = a.still ? [0] : [-.34, 0, .34], pb = b.still ? [0] : [-.34, 0, .34], ra = a.r || a.beam*.5, rb = b.r || b.beam*.5; for(const u of pa) for(const v of pb){ const x = b.x + Math.cos(b.a)*b.len*v - a.x - Math.cos(a.a)*a.len*u, z = b.z + Math.sin(b.a)*b.len*v - a.z - Math.sin(a.a)*a.len*u, d = Math.hypot(x, z) || .01, o = ra*1.15 + rb*1.15 - d; if(o > best){ best = o; nx = x/d; nz = z/d; } }
      if(!best) continue; const ma = a.still ? 1e9 : a.len*a.beam, mb = b.still ? 1e9 : b.len*b.beam, rel = Math.hypot(Math.cos(a.a)*a.v - Math.cos(b.a)*b.v, Math.sin(a.a)*a.v - Math.sin(b.a)*b.v); a.x -= nx*best*mb/(ma + mb); a.z -= nz*best*mb/(ma + mb); b.x += nx*best*ma/(ma + mb); b.z += nz*best*ma/(ma + mb);
      if(a.side !== b.side && rel > 6 && a.ram < g.t && b.ram < g.t){ a.ram = b.ram = g.t + 1.1; const x = (a.x + b.x)/2, z = (a.z + b.z)/2, f = rel/30, hitBy = (s, o) => { let d = s.max*.13*f; if(s.me){ d *= 1 + .8*perk('ram'); if(s.boost > 0) d *= 1.6; } if(o.me){ d = Math.min(d, o.max*.12)*Math.pow(.6, perk('ram')); } return Math.min(d, o.max*.9); }; const da = hitBy(b, a), db = hitBy(a, b); ev('ram', {x, z, me:a.me || b.me}); hurt(a, da, b, x, z); hurt(b, db, a, x, z); if(!a.still) a.v *= .55; if(!b.still) b.v *= .55; } } }

  /* ================= 순찰대, 현상범, 습격 ================= */
  const mix = z => z ? [['gun', 3], ['frig', 3], ['bomb', 2], ['torp', 2.2], ['trade', 1.7]] : [['gun', 4], ['frig', 2], ['bomb', 1], ['trade', 1.6]];
  const roll = L => { let s = 0; for(const e of L) s += e[1]; s *= rnd(); for(const e of L) if((s -= e[1]) < 0) return e[0]; return L[0][0]; };
  /* 사냥꾼: 둘레가 비면 적이 먼저 찾아온다. 넓은 바다에서 잡을 배를 찾아 헤매지 않게 한다 */
  function hunt(dt){ const me = g.me; if(g.boss || g.raid || g.dock() >= 0 || Math.hypot(me.x - M.ports[0].x, me.z - M.ports[0].z) < 105 || M.ports.some((p, i) => i && Math.hypot(me.x - p.x, me.z - p.z) < (S.ports[i].own ? 150 : 330))){ g.huntT = 1.5; return; }
    let near = 0, all = 0; for(const s of g.ships) if(s.side === 1 && !s.dead && !s.still){ const d = Math.hypot(s.x - me.x, s.z - me.z); if(d < 700) all++; if(d < (s.flee ? 170 : 250)) near++; } if(near || all > 8){ g.huntT = .8 + rnd()*1.6; return; } if((g.huntT -= dt) > 0) return;
    for(let k=0;k<14;k++){ const a = me.a + (rnd() - .5)*(1.6 + k*.36), r = 235 + rnd()*45, x = me.x + Math.cos(a)*r, z = me.z + Math.sin(a)*r; if(x < 60 || z < 60 || x > M.W - 60 || z > M.H - 60 || M.depth(x, z) > -10 || M.depth(x + 24, z) > -8 || M.depth(x, z + 24) > -8) continue; const zn = Math.min(X.zoneAt(x, z), S.era - 1);      // 지금 시대보다 센 적은 찾아오지 않는다
      let q = null, qd = 1e9; for(const p of g.packs) if(p.zone === zn){ const e = Math.hypot(p.x - x, p.z - z); if(e < qd){ qd = e; q = p; } }
      const t = q ? q.t : .3, L = [zn === 0 && S.step < 3 ? rnd() < .72 ? 'gun' : 'trade' : roll(mix(zn))]; if(L[0] !== 'trade' && S.step > 2 && rnd() < .3 + t*.5) L.push(rnd() < .5 ? 'gun' : roll(mix(zn).slice(0, 3))); L.forEach((ty, i) => { const s = foe(ty, zn, t*.95 + rnd()*.12, x + i*24, z + i*18); s.hunt = true; s.a = Math.atan2(me.z - z, me.x - x) + (ty === 'trade' ? 1.4*s.orb : 0); s.v = s.sp*.7; s.hx = x; s.hz = z; s.leash = 620; }); g.huntT = 6; return; } g.huntT = 1; }
  function spawn(p){ p.up = true; p.fresh = false; const n = p.zone === 0 && p.t < .25 ? 1 : 1 + (rnd() < .55 + p.t*.6 ? 1 : 0) + (rnd() < .1 + p.t*.7 ? 1 : 0), L = []; if(p.t > .55 && rnd() < .42) L.push('cap'); while(L.length < n) L.push(p.zone === 0 && p.t < .2 ? rnd() < .7 ? 'gun' : 'trade' : roll(mix(p.zone))); if(L[0] === 'trade' && L.length > 1) L[1] = 'frig';
    L.forEach((t, i) => { const a = rnd()*TAU, s = foe(t, p.zone, p.t*1.05 + rnd()*.15, p.x + Math.cos(a)*i*26, p.z + Math.sin(a)*i*26); s.pk = p.i; s.hx = p.x; s.hz = p.z; }); }
  function packs(){ const me = g.me; for(const p of g.packs){ const d = Math.hypot(p.x - me.x, p.z - me.z); if(!p.up){ if(g.t > p.cd && d < 900 && d > 330) spawn(p); } else { const live = g.ships.some(s => s.pk === p.i && !s.dead); if(!live){ p.up = false; p.cd = g.t + 34; } else if(d > 1250 && g.ships.every(s => s.pk !== p.i || Math.hypot(s.x - me.x, s.z - me.z) > 800)){ g.ships = g.ships.filter(s => s.pk !== p.i); p.up = false; p.cd = 0; } } } }
  const top = () => S.won ? (S.bounty*2 + 1) % 5 : S.era - 1;
  function bounty(){ if(g.bounty || g.bountyCd > g.t || S.step < 3) return; const z = top(), L = g.packs.filter(p => p.zone === z && Math.hypot(p.x - g.me.x, p.z - g.me.z) > 420), p = L[rnd()*L.length | 0]; if(!p) return; const gr = S.won, lv = gr ? 1.5 : .55 + rnd()*.35, n = X.NAMES[(S.bounty*4 + z) % X.NAMES.length], s = foe('cap', gr ? 4 : z, lv, p.x + 30, p.z + 30, {hp:gr ? 2.6 : 1.5, dmg:gr ? 1.35 : 1.05, xp:2, gold:.6, set:{bounty:true, great:gr, n, wx:p.x, wz:p.z}}); s.hx = p.x; s.hz = p.z; s.reward = ZONES[gr ? 4 : z].g*(gr ? 16 : 8.5)*Math.pow(1.2, S.danger)*D.gold; for(let i=0;i<(gr ? 4 : z ? 2 : 1);i++){ const e = foe(roll([['gun', 2], ['frig', 2]]), gr ? 4 : z, lv*.6, p.x - 30 - i*24, p.z + 24*i); e.hx = p.x; e.hz = p.z; e.esc = s.id; } g.bounty = s; ev('wanted', {n, v:s.reward, great:gr, s}); }
  function raids(dt){ const me = g.me; if(g.raid){ const r = g.raid, L = g.ships.filter(s => s.raid === r && !s.dead), base = g.forts.find(f => f.port === r.i && f.base); if(!L.length){ const v = Math.round(ZONES[M.ports[r.i].zone].g*3.5*D.gold); S.cash += v; S.st.earn += v; ev('raidwin', {i:r.i, v}); g.raid = null; g.raidCd = g.t + 260 + rnd()*120; } else if(base && base.dead){ S.ports[r.i].fac = Math.max(0, S.ports[r.i].fac - 1); ev('raidlost', {i:r.i}); for(const s of L){ s.raid = null; s.flee = true; s.gone2 = g.t + 40; } g.raid = null; g.raidCd = g.t + 300 + rnd()*120; setPort(r.i); } return; }
    if(g.t < g.raidCd) return; const C = S.ports.map((p, i) => i).filter(i => i && S.ports[i].own); if(!C.length || g.boss){ g.raidCd = g.t + 40; return; } const i = C[rnd()*C.length | 0], p = M.ports[i], r = {i, x:p.x + p.dx*70, z:p.z + p.dz*70}, z = p.zone, n = 3 + (rnd()*2 | 0); for(let k=0;k<n;k++){ const s = foe(k === 0 ? 'cap' : roll([['gun', 2], ['frig', 3], ['bomb', 1]]), z, .5, p.x + p.dx*(520 + k*22) + p.dz*(k - 1)*40, p.z + p.dz*(520 + k*22) - p.dx*(k - 1)*40); s.raid = r; s.a = Math.atan2(-p.dz, -p.dx); } g.raid = r; ev('raid', {i}); }

  /* ================= 항구와 조선소 ================= */
  g.dock = () => { if(g.over) return -1; for(const p of M.ports) if(S.ports[p.i].own && Math.hypot(g.me.x - p.x - p.dx*18, g.me.z - p.z - p.dz*18) < 92) return p.i; return -1; };
  const pay = c => { if(S.cash < c) return false; S.cash -= c; return true; }, done = k => { build(true); ev('buy', {what:k}); return true; };
  g.fit = (i, k) => { const H = HULLS[S.hull], n = S.slots.filter(Boolean).length; if(!H.slots[i] || !KINDS[k] || (KINDS[k].era || 1) > S.era) return false; const w = S.slots[i]; if(w && w.k === k) return false; if(!pay(g.fitPrice(i))) return false; S.slots[i] = {k, l:w ? w.l : g.newLv(k)}; return done('fit'); };
  g.newLv = k => Math.max(1, k === 'torp' ? 4 : 1, (S.era - 1)*X.STEP - 1);                  // 새로 다는 무기는 지금 시대에 조금 뒤진 단계에서 시작
  g.fitPrice = i => { const w = S.slots[i]; if(w) return Math.round(X.wCost(w.l)*.6); const n = S.slots.filter(Boolean).length; return Math.round(X.fitCost(Math.min(n, 3)) + X.wCost(g.newLv('mid'))*1.15 - 38); };
  g.gunPrice = i => X.wCost(S.slots[i].l); g.gunUp = i => { const w = S.slots[i]; if(!w || w.l >= cap() || !pay(X.wCost(w.l))) return false; w.l++; return done('gun'); };
  g.armUp = () => S.arm < cap() && pay(X.armCost(S.arm)) && (S.arm++, done('arm')); g.engUp = () => S.eng < cap() && pay(X.engCost(S.eng)) && (S.eng++, done('eng'));
  const refit = N => { const old = HULLS[S.hull], W = S.slots.map((w, i) => w && {w, k:old.slots[i].k}).filter(Boolean), out = N.slots.map(() => null); for(const k of ['F', 'A', 'S']) for(const e of W){ if(e.done || e.k !== k) continue; const j = N.slots.findIndex((s, i) => s.k === k && !out[i]); if(j >= 0){ out[j] = e.w; e.done = true; } } for(const e of W) if(!e.done){ const j = out.indexOf(null); out[j] = e.w; } return out; };
  /* 다음 선체에 지금 무기를 옮겨 단 모습(사기 전에 보여 주기) */
  g.nextShip = () => { const N = HULLS[S.hull + 1]; return N ? {...g.me, id:-1, hull:S.hull + 1, len:N.len, beam:N.beam, v:0, w:0, guns:mounts(N, refit(N))} : null; };
  g.hullUp = () => { const N = HULLS[S.hull + 1]; if(!N || N.era > S.era || !pay(N.cost)) return false; S.slots = refit(N); S.hull++; build(true); g.me.hp = g.me.max; ev('hull', {n:S.hull}); return true; };
  g.facUp = i => S.ports[i].own && S.ports[i].fac < FAC.max && pay(X.facCost(i, S.ports[i].fac)) && (S.ports[i].fac++, ev('buy', {what:'fac'}), true);
  g.batUp = i => S.ports[i].own && S.ports[i].bat < BAT.max && pay(X.batCost(i, S.ports[i].bat)) && (S.ports[i].bat++, setPort(i), ev('buy', {what:'bat'}), true);
  g.income = () => S.ports.reduce((a, p, i) => a + (p.own ? p.fac*FAC.inc[i]*(1 + (i ? 0 : (S.era - 1)*.6)) : 0), 0);
  /* 싸우는 중이 아닌가: 한동안 맞지 않았고 가까이에 덤비는 적이 없다. 빈 바다에서는 순항해서 더 빨리 간다 */
  g.calm = (t = 6, r = 300) => !g.over && g.t - g.me.hit > t && !g.ships.some(s => s.side === 1 && !s.dead && !s.flee && Math.hypot(s.x - g.me.x, s.z - g.me.z) < r + (s.r || 0));
  g.canGo = () => g.dock() >= 0 || g.calm();
  /* 가장 싼 강화(무기, 장갑, 기관)와, 돈이 되는 만큼 싼 것부터 모두 올리기 */
  g.cheapest = () => { const L = S.slots.map((w, i) => w && w.l < cap() && {c:X.wCost(w.l), f:() => g.gunUp(i)}).filter(Boolean); if(S.arm < cap()) L.push({c:X.armCost(S.arm), f:g.armUp}); if(S.eng < cap()) L.push({c:X.engCost(S.eng), f:g.engUp}); return L.sort((a, b) => a.c - b.c)[0]; };
  g.upAll = () => { let n = 0; for(;n<400;n++){ const q = g.cheapest(); if(!q || q.c > S.cash || !q.f()) break; } return n; };
  /* 지금 살 수 있는 강화 수와 다음으로 싼 값 */
  g.deals = () => { const L = []; S.slots.forEach((w, i) => { if(!w) L.push(g.fitPrice(i)); else if(w.l < cap()) L.push(X.wCost(w.l)); }); if(S.arm < cap()) L.push(X.armCost(S.arm)); if(S.eng < cap()) L.push(X.engCost(S.eng)); const N = HULLS[S.hull + 1]; if(N && N.era <= S.era) L.push(N.cost); const no = L.filter(c => c > S.cash); return {n:L.length - no.length, next:no.length ? Math.min(...no) : 0}; };
  g.travel = i => { if(!S.ports[i].own || !g.canGo()) return false; place(i); return true; };
  function place(i){ const p = M.ports[i], m = g.me; m.x = p.x + p.dx*52; m.z = p.z + p.dz*52; m.a = Math.atan2(p.dz, p.dx); m.v = 0; m.w = 0; S.port = i; g.shots = g.shots.filter(b => b.side === 0); g.ships = g.ships.filter(s => s.pk == null && !s.hunt); g.huntT = 4; for(const q of g.packs) if(q.up){ q.up = false; q.cd = 0; } ev('place', {i}); }
  g.revive = () => { if(!g.over) return; g.over = false; let b = 0, d = 1e9; M.ports.forEach((p, i) => { const e = Math.hypot(p.x - g.me.x, p.z - g.me.z); if(S.ports[i].own && e < d && !(g.raid && g.raid.i === i)){ d = e; b = i; } }); g.ships = g.ships.filter(s => !s.gone && !s.dead); const o = g.me; build(); g.me.hp = g.me.max; if(!g.ships.includes(g.me)) g.ships.unshift(g.me); place(b); };

  /* ================= 목표 ================= */
  g.goal = () => { const p = M.ports.find(q => !S.ports[q.i].own), F = p && {x:p.x, z:p.z}, n = S.slots.filter(Boolean).length;
    if(S.step === 0) return {t:'적선 2척 격침하기', d:`${Math.min(2, S.st.kill)}/2`, at:near()}; if(S.step === 1) return S.cash >= g.fitPrice(Math.max(0, S.slots.indexOf(null))) ? {t:'강화를 눌러 빈자리에 무기 달기', d:'바다 위에서 바로 답니다', at:null, up:1} : {t:'빈자리에 달 무기 값 모으기', d:`${X.num(g.fitPrice(Math.max(0, S.slots.indexOf(null))))} 필요`, at:near()}; if(S.step === 2) return S.cash >= HULLS[1].cost ? {t:'강화를 눌러 프리깃으로 바꾸기', d:'선체가 커지고 무기 자리가 늘어납니다', at:null, up:1} : {t:'프리깃으로 선체 키우기', d:`${X.num(HULLS[1].cost)} 필요`, at:near()};
    if(g.raid) return {t:`${M.ports[g.raid.i].n}에 적 함대 습격`, d:'막으면 보상', at:g.ships.find(s => s.raid === g.raid && !s.dead) || M.ports[g.raid.i], hot:1};
    if(p && (g.boss || g.power() >= g.need(p.i))) return {t:g.boss ? `기함 ${g.boss.n} 격침하기` : `${p.n} 점령하기`, d:g.boss ? '요새도 함께 부숴야 합니다' : `전투력 ${X.num(g.power())} / 권장 ${X.num(g.need(p.i))}`, at:g.boss || F, hot:1};
    if(g.bounty) return {t:`현상범 ${g.bounty.n}`, d:`보상 ${X.num(g.bounty.reward)}`, at:g.bounty}; return p ? {t:`${p.n} 점령 준비`, d:`전투력 ${X.num(g.power())} / 권장 ${X.num(g.need(p.i))}`, at:F, no:1} : {t:'다음 현상범을 기다리는 중', d:'', at:null}; };
  const near = () => { let b = null, d = 1e9; for(const s of g.ships) if(s.side === 1 && !s.dead && !s.still){ const e = Math.hypot(s.x - g.me.x, s.z - g.me.z); if(e < d){ d = e; b = s; } } if(b) return b; for(const p of g.packs) if(!S.won && p.zone < S.era){ const e = Math.hypot(p.x - g.me.x, p.z - g.me.z) + (p.zone !== S.era - 1 ? 400 : 0); if(g.t > p.cd && e < d){ d = e; b = p; } } return b; };
  g.near = near; g.need = i => X.NEED[i]; 

  /* ================= 한 걸음 ================= */
  g.t = 0; g.bountyCd = 0; g.huntT = 1;
  g.step = (dt, input) => { g.t += dt; S.t += dt; g.comboT -= dt; const me = g.me;
    if(!g.over){ S.cash += g.income()*dt; S.st.earn += g.income()*dt; let want = input && input.dir != null ? input.dir : null, thr = input && input.thr != null ? input.thr : want == null ? 0 : 1; if(input && input.to){ if(!input.to.ok){ const q = M.snap(input.to.x, input.to.z); input.to.x = q.x; input.to.z = q.z; input.to.ok = 1; } const d = Math.hypot(input.to.x - me.x, input.to.z - me.z); if(d < 12 + me.len*.3){ input.to = null; thr = 0; } else { const P = course(input.to); want = shore(me, Math.atan2(P.z - me.z, P.x - me.x)); thr = clamp(d/(me.sp*1.6), .3, 1); const off = Math.abs(wrap(want - me.a)); if(off > 1.2 && d < me.sp*4) thr = Math.min(thr, .5); } }
      me.cr = clamp((me.cr || 0) + (me.calm && thr > .9 && (want == null || Math.abs(wrap(want - me.a)) < .5) ? dt*.5 : -dt*1.6), 0, 1); me.boost -= dt; me.boostCd -= dt; if(input && input.boost && me.boostCd <= 0){ me.boost = 2.8; me.boostCd = 12*Math.pow(.75, perk('dash')); ev('boost', {}); if(want == null) want = me.a; } if(me.boost > 0) thr = 1; move(me, want, thr, dt); guns(me, dt);
      const calm = g.t - me.hit, d = g.dock(); if(me.hp < me.max){ let r = calm > 5 ? .04 : 0; r += .005*perk('fix'); if(d >= 0) r = Math.max(r, calm > 3 ? .16 : .04); me.hp = Math.min(me.max, me.hp + me.max*r*dt); }
      if(d >= 0) S.port = d;
      for(let i=g.loot.length-1;i>=0;i--) if((g.loot[i].t += dt) > 16) g.loot.splice(i, 1);
      const z = X.zoneAt(me.x, me.z); if(z !== g.zone){ g.zone = z; ev('zone', {z}); }
      if(S.step === 0 && S.st.kill >= 2) S.step = 1; if(S.step === 1 && S.slots.filter(Boolean).length >= 2) S.step = 2; if(S.step === 2 && S.hull >= 1){ S.step = 3; g.bountyCd = g.t + 4; } }
    for(const s of g.ships){ if(s === me || s.dead) continue; if(s.burnT > 0){ s.burnT -= dt; hurtBurn(s, s.burn*dt); if(s.dead) continue; } if(s.still){ guns(s, dt); if(s.side === 0 && g.t - s.hit > 12) s.hp = Math.min(s.max, s.hp + s.max*.03*dt); else if(s.side === 1 && g.t - s.hit > 25 && !g.boss) s.hp = Math.min(s.max, s.hp + s.max*.004*dt); } else { ai(s, dt); guns(s, dt); if((s.boss || s.bounty) && s.on && !g.over && (s.sal = (s.sal ?? 5) - dt) < 0 && Math.hypot(s.x - me.x, s.z - me.z) < 330){ s.sal = (s.hp < s.max*.5 ? 8 : 11) + rnd()*3; salvo(s); } if(!s.on && g.t - s.hit > 15) s.hp = Math.min(s.max, s.hp + s.max*(s.boss || s.bounty ? .004 : .03)*dt); } }
    shots(dt); bump(dt); if(g.ships.some(s => s.dead && !s.me || s.gone || s.gone2 < g.t)){ const back = g.ships.filter(s => s.dead && s.side === 0 && s.still && !s.base); g.ships = g.ships.filter(s => (!s.dead || s.me) && !s.gone && !(s.gone2 < g.t)); for(const b of back){ g.wait = g.wait || []; g.wait.push({i:b.port, bi:b.bi, t:g.t + 60}); } g.forts = g.forts.filter(f => !f.dead && !f.gone || f.base && f.dead && !S.ports[f.port].own); }
    if(g.wait && g.wait.length && g.wait[0].t < g.t && !(g.raid && g.raid.i === g.wait[0].i)){ const w = g.wait.shift(); if(!g.forts.some(f => f.port === w.i && f.bi === w.bi && !f.base)) fort(M.ports[w.i], w.bi); }
    if((g.slow = (g.slow || 0) + dt) > .4){ g.slow = 0; me.calm = g.calm(5, 265); if(!g.over){ packs(); hunt(.4); bounty(); raids(); if(g.ships.length > 30) g.ships = g.ships.filter(s => !s.hunt || Math.hypot(s.x - g.me.x, s.z - g.me.z) < 900); if(g.boss && g.boss.dead) fortCheck(g.boss.port); } } };
  function hurtBurn(s, d){ s.hp -= d; S.st.dealt += d; if(s.hp <= 0) kill(s, g.me); }

  build(); if(save){ const p = M.ports[S.port]; if(!S.ports[S.port].own) S.port = 0; } for(const P of S.ports) delete P.boss; M.ports.forEach((_, i) => setPort(i)); if(!S.x || M.depth(S.x, S.z) > -6) place(S.port); g.zone = X.zoneAt(g.me.x, g.me.z); if(S.pick && !S.offer) deal();
  if(!save){ const p = M.ports[0]; for(const [f, r] of [[205, -30], [262, 40]]){ const s = foe('gun', 0, 0, p.x + p.dx*f - p.dz*r, p.z + p.dz*f + p.dx*r, {hp:.8}); s.hx = s.x; s.hz = s.z; s.hunt = true; } }      // 첫 항해: 항구를 나서면 바로 보이는 적 두 척
  g.dump = () => ({...S, x:g.me.x, z:g.me.z, cash:Math.round(S.cash)});
  return g; };
X.NEED = [0, 155, 600, 1900, 6000, 18500];
})();
