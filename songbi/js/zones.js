/* 영토: 대피소 둘레의 송도를 구역으로 나눈다.  W.zone[칸] = 구역 번호 (0 대피소, 255 구역 밖) */
SB.ZTYPE = {
  wood:{i:'🌲', n:'숲', d:'낮마다 목재가 저절로 쌓임 (초당 0.5)', c:0x8fd05a},
  scrap:{i:'⚙️', n:'고물 야적장', d:'낮마다 고철이 저절로 쌓임 (초당 0.4)', c:0xffb45a},
  food:{i:'🌾', n:'텃밭', d:'식량이 저절로 쌓임 (초당 0.35)', c:0xffe07a},
  pop:{i:'🏘️', n:'주거지', d:'지낼 자리 +6, 처음 점령하면 생존자 +3', c:0x7fd0ff},
  power:{i:'⚡', n:'변전소', d:'전력 +5', c:0x8fd8ff},
  arms:{i:'🎯', n:'무기고', d:'모든 타워 피해 +10%', c:0xff7a5a},
  watch:{i:'📡', n:'관제소', d:'모든 타워 사거리 +7%', c:0xc9a6ff},
  depot:{i:'📦', n:'물류 창고', d:'처음 점령하면 목재·고철 +120, 새벽마다 +35', c:0xffd34d},
};
SB.ZONE = {r0:46, r1:172, gap:60, max:12, cost:[35, 25, 20], grow:.28, team:3, raid:.24, raidFrom:3};  // 시작 땅 반지름, 끝, 구역 간격, 최대 수, 점령 비용(목재·고철·식량)과 증가율, 개척대 인원, 습격대 비율, 습격이 시작되는 밤
SB.Zones = function(W, S, core){
  const N = W.N, Z = SB.ZONE, zone = new Uint8Array(N*N).fill(255), hyp = (x, z) => Math.hypot(x - core.x, z - core.z);
  // 깃발 자리: 걸어서 갈 수 있고 2×2칸 전초기지가 들어갈 곳
  const ok = i => { const x = i % N, z = (i - x)/N; for(let a=-2;a<=1;a++) for(let b=-2;b<=1;b++){ const j = (z + b)*N + x + a; if(W.blocked[j] || W.bridge[j] || W.dist[j] === Infinity) return false; } return true; };
  const cand = []; for(let z=2;z<N-2;z+=2) for(let x=2;x<N-2;x+=2){ const i = z*N + x, d = hyp(W.px(i), W.pz(i)); if(d < Z.r0 + 22 || d > Z.r1 - 22 || W.dist[i] > d*2.1 + 30 || !ok(i)) continue; cand.push([i, W.px(i), W.pz(i), d + (W.kind[i] === 1 ? 9 : 0)]); }
  cand.sort((a, b) => a[3] - b[3]); const L = []; for(const c of cand) if(L.length < Z.max && L.every(q => Math.hypot(q.x - c[1], q.z - c[2]) > Z.gap)) L.push({x:c[1] - 1, z:c[2] - 1});
  for(let i=0;i<N*N;i++){ const x = W.px(i), z = W.pz(i), d = hyp(x, z); if(d < Z.r0){ zone[i] = 0; continue; } if(d > Z.r1 + 20) continue; let b = 255, bd = 58; L.forEach((q, k) => { const e = Math.hypot(q.x - x, q.z - z); if(e < bd){ bd = e; b = k + 1; } }); zone[i] = b; }
  const all = [{id:0, x:core.x, z:core.z, name:'대피소', adj:new Set()}, ...L.map((q, k) => ({id:k + 1, x:q.x, z:q.z, adj:new Set(), name:''}))], cnt = {};
  for(let i=0;i<N*N-N;i++) for(const j of [i + 1, i + N]) if(zone[i] !== zone[j] && zone[i] < 255 && zone[j] < 255){ const k = Math.min(zone[i], zone[j])*256 + Math.max(zone[i], zone[j]); cnt[k] = (cnt[k] || 0) + 1; }
  for(const k in cnt) if(cnt[k] > 5){ const a = k >> 8, b = k & 255; all[a].adj.add(b); all[b].adj.add(a); }
  all.forEach(q => q.ring = q.id ? 9 : 0); for(let r=1;r<9;r++) for(const q of all) if(q.ring === 9 && [...q.adj].some(a => all[a].ring === r - 1)) q.ring = r;
  // 이름: 구역 안에서 가장 큰, 이름 있는 실제 건물
  const used = new Set(), best = {}, named = []; for(const b of S.D.buildings){ if(!b.n || /^.동$|업무시설|상가$|근린|^상점|사옥 앞/.test(b.n)) continue; const [x0, z0, x1, z1] = S.bbox(b.p); named.push([(x0 + x1)/2, (z0 + z1)/2, b.n]); const i = W.idx((x0 + x1)/2, (z0 + z1)/2), k = i < 0 ? 255 : zone[i]; if(k === 255 || !k) continue; (best[k] ||= []).push([(x1 - x0)*(z1 - z0)*(10 + b.h), b.n]); }
  const DIR = ['동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽', '북쪽', '북동쪽'];
  for(const q of all) if(q.id){ const b = (best[q.id] || []).sort((a, c) => c[0] - a[0]).find(a => !used.has(a[1])); const clean = t => t.replace(/주상복합상가|주상복합|오피스텔|아파트$|^송도(?=.{4})/g, '').trim(), nb = b ? null : named.filter(a => !used.has(a[2])).map(a => [Math.hypot(a[0] - q.x, a[1] - q.z), a[2]]).filter(a => a[0] < 190).sort((a, c) => a[0] - c[0])[0]; if(nb) used.add(nb[1]); let n = b ? clean(b[1]) : nb ? clean(nb[1]).split(' ').reduce((t, w) => (t + ' ' + w).trim().length <= 11 || !t ? (t + ' ' + w).trim() : t, '').slice(0, 11) + ' 앞' : `${DIR[Math.round(Math.atan2(q.z - core.z, q.x - core.x)/Math.PI*4 + 8) % 8]} 거리`; if(n.length > 13) n = n.slice(0, 12) + '…'; for(let k=2;used.has(n);k++) n = n.replace(/ \d$/, '') + ' ' + k; used.add(n); if(b) used.add(b[1]); q.name = n; }
  all.forEach(q => { q.trees = 0; }); for(const t of W.trees){ const i = W.idx(t[0], t[1]); if(i >= 0 && zone[i] < 255 && all[zone[i]]) all[zone[i]].trees++; }
  // 대왕 둥지: 가장 바깥의 서로 떨어진 구역
  const far = all.filter(q => q.id && q.ring < 9).sort((a, b) => hyp(b.x, b.z) - hyp(a.x, a.z)), lair = []; for(const gap of [130, 90, 0]) for(const q of far) if(lair.length < SB.LAIR.n && !lair.includes(q) && lair.every(o => Math.hypot(o.x - q.x, o.z - q.z) > gap)) lair.push(q); all.forEach(q => { q.lair = lair.includes(q); });
  W.zone = zone; W.zones = all; return all;
};
/* 땅 무늬: 점령한 땅의 부드러운 경계를 담은 텍스처 (후처리에서 바깥 땅을 어둡게, 경계를 빛나게 그린다) */
SB.Terr = function(W){
  const T = THREE, N = W.N, px = new Uint8Array(N*N*4), tex = new T.DataTexture(px, N, N, T.RGBAFormat); tex.magFilter = tex.minFilter = T.LinearFilter;
  const a = new Float32Array(N*N), b = new Float32Array(N*N);
  const blur = () => { for(let p=0;p<2;p++){ for(let i=2;i<N*N-2;i++) b[i] = (a[i-2] + a[i-1] + a[i] + a[i+1] + a[i+2])*.2; for(let i=2*N;i<N*N-2*N;i++) a[i] = (b[i-2*N] + b[i-N] + b[i] + b[i+N] + b[i+2*N])*.2; } };
  return {tex, X0:W.X0, Z0:W.Z0, size:N*W.CELL, draw(own, hi, grow){ // own: 점령한 구역 번호 집합, hi: 강조할 구역, grow: {id,x,z,r} 퍼져 나가는 중인 구역
    const Z = W.zone; for(let ch=0;ch<2;ch++){ for(let i=0;i<N*N;i++){ const k = Z[i]; a[i] = ch ? +(k === hi) : own.has(k) && !(grow && grow.id === k && Math.hypot(W.px(i) - grow.x, W.pz(i) - grow.z) > grow.r) ? 1 : 0; } blur(); for(let i=0;i<N*N;i++) px[i*4 + ch] = a[i]*255; } tex.needsUpdate = true; }};
};
