/* 한 척: 바다 지도. 섬의 높이 함수 하나를 규칙(좌초)과 그림(섬, 얕은 물)이 같이 쓴다 */
(() => {
const X = globalThis.HC, {W, H, W0, H0, ZONES, FORTS, HOME} = X, OLD = 5, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = clamp((v - a)/(b - a), 0, 1); return v*v*(3 - 2*v); };
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0)/4294967296; };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f*f*(3 - 2*f); g = g*g*(3 - 2*g); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a)*f + (c - a)*g + (a - b - c + d)*f*g; };
const fbm = (x, y) => noise(x, y)*.5 + noise(x*2.03 + 9, y*2.03 + 5)*.27 + noise(x*4.1 + 3, y*4.1 + 8)*.15 + noise(x*8.3 + 1, y*8.3 + 2)*.08;
X.rng = rng; X.noise = noise; X.fbm = fbm;
const HZ = [1, 1, 1, 1, 1, 1.35, .5, 1.1];                       // 새 바다의 섬 높이: 빙하는 높고 산호섬은 낮다
const zone0 = (x, z, n) => { let b = 1e12, r = 0; ZONES.forEach((Z, i) => { if(i < n) for(const p of Z.pts){ const d = (p[0] - x)**2 + (p[1] - z)**2; if(d < b){ b = d; r = i; } } }); return r; };
X.zoneAt = (x, z) => zone0(x, z, 99);

const dx0 = (p, u, w) => p.dx*u - p.dz*w, dz0 = (p, u, w) => p.dz*u + p.dx*w;
let M = null;
X.Map = () => {
  if(M) return M;
  const R = rng(77), isles = [], ports = [], far = (x, z, d, L) => L.every(o => Math.hypot(o.x - x, o.z - z) > d + (o.r || 0));
  const addPort = (p, i) => { const dx = Math.cos(p.dir), dz = Math.sin(p.dir), qx = p.x + dx*p.r*.9, qz = p.z + dz*p.r*.9;
    isles.push({x:p.x, z:p.z, r:p.r, h:46 + i*9, s:i*17 + 3, zone:Math.max(0, i - 1), port:i});
    ports.push({i, n:i ? ZONES[i - 1].fort : HOME.n, dx, dz, x:qx, z:qz, cx:qx - dx*42, cz:qz - dz*42, zone:Math.max(0, i - 1)}); };   // x,z 부두 끝  cx,cz 마을 가운데
  addPort(HOME, 0); FORTS.forEach((p, i) => addPort(p, i + 1));
  const put = (R, n, w, h, ok, zn, s0) => { for(let k=0;k<6000 && isles.length < n;k++){ const x = 120 + R()*(w - 240), z = 120 + R()*(h - 240), r = 34 + Math.pow(R(), 1.8)*125; if(!far(x, z, r + 95, isles) || !ok(x, z, r)) continue; if(ports.some(p => { const ux = x - p.x, uz = z - p.z, a = ux*p.dx + uz*p.dz; return a > -60 && a < 520 && Math.abs(ux*p.dz - uz*p.dx) < 170 + r; })) continue; const q = zn(x, z); isles.push({x, z, r, h:(9 + r*.34*(.6 + R()*.8))*(s0 > 999 ? HZ[q] : 1), s:k + s0, zone:q}); } };
  put(R, 55 - 3 + FORTS.length - OLD, W0, H0, () => true, (x, z) => zone0(x, z, OLD), 40);                                 // 처음 다섯 바다
  const newSea = (x, z, r) => x > W0 + r*1.8 || z > H0 + r*1.8, R2 = rng(2077); put(R2, 118, W, H, newSea, X.zoneAt, 9000);      // 넓힌 바다
  /* 빙하 대양에는 떠다니는 얼음산을 더 놓는다 */ for(let k=0, n=0;k<3000 && n < 16;k++){ const x = W0 + 180 + R2()*(W - W0 - 330), z = 150 + R2()*1700, r = 13 + R2()*17; if(X.zoneAt(x, z) !== 5 || !far(x, z, r + 72, isles) || ports.some(p => { const ux = x - p.x, uz = z - p.z, a = ux*p.dx + uz*p.dz; return a > -60 && a < 520 && Math.abs(ux*p.dz - uz*p.dx) < 130 + r; })) continue; isles.push({x, z, r, h:16 + R2()*20, s:k + 14000, zone:5, berg:1}); n++; }
  const CB = 260, bw = Math.ceil(W/CB) + 1, bh = Math.ceil(H/CB) + 1, buck = Array.from({length:bw*bh}, () => []); for(const o of isles){ const e = o.r*1.75; for(let j=Math.max(0, (o.z - e)/CB | 0);j<=Math.min(bh - 1, (o.z + e)/CB | 0);j++) for(let i=Math.max(0, (o.x - e)/CB | 0);i<=Math.min(bw - 1, (o.x + e)/CB | 0);i++) buck[j*bw + i].push(o); }
  const one = (o, x, z) => { const ux = x - o.x, uz = z - o.z, d = Math.sqrt(ux*ux + uz*uz)/o.r; if(d > 1.75) return -40;
    const w = (fbm(ux/o.r*1.5 + o.s*3.7, uz/o.r*1.5 + o.s*1.3) - .5)*1.25, b = 1 - d + w*(1 - .35*sm(1.2, 1.7, d)); if(b < 0) return Math.max(-40, b*62 - .2);
    /* 높이: 넓은 둔덕 위에 산줄기 몇 개, 한쪽은 바다로 떨어지는 절벽. 줄기 간격은 섬 크기를 따라간다 */
    const sc = 26 + o.r*.52, wx = ux + (fbm(ux/40 + 5, uz/40 + o.s) - .5)*sc*.7, wz = uz + (fbm(ux/40 + o.s, uz/40 + 9) - .5)*sc*.7, r1 = 1 - Math.abs(fbm(wx/sc + o.s, wz/sc - o.s)*2 - 1), r2 = 1 - Math.abs(noise(wx/24 + 4, wz/24 + o.s)*2 - 1), r3 = 1 - Math.abs(noise(wx/10 + 9, wz/10 - o.s)*2 - 1), m = sm(.06, .85, b), cl = sm(.5, .68, noise(ux/o.r*1.35 + o.s*2.3, uz/o.r*1.35 + 3))*sm(.05, .13, b); return b*7 + m*o.h*(.3 + Math.pow(r1, 2.6)*.95) + cl*o.h*.3 + m*o.h*(r2*r2*.16 + r3*r3*.05)*(.3 + r1); };
  const height = (x, z, noBerg) => { let h = -40; for(const o of buck[clamp(z/CB | 0, 0, bh - 1)*bw + clamp(x/CB | 0, 0, bw - 1)]){ if(noBerg && o.berg || Math.abs(o.x - x) > o.r*1.75 || Math.abs(o.z - z) > o.r*1.75) continue; const v = one(o, x, z); if(v > h) h = v; }
    for(const p of ports){ const ax = x - p.x, az = z - p.z, a = ax*p.dx + az*p.dz, s = Math.abs(ax*p.dz - az*p.dx); if(a > 340 || a < -150 || s > 200) continue;
      const sea = sm(-3, 9, a)*(1 - sm(60 + Math.max(0, a)*.35, 100 + Math.max(0, a)*.35, s))*(1 - sm(230, 330, a)); if(sea > 0) h += (Math.min(h, -24) - h)*sea;          // 부두 앞은 깊은 물길
      const town = (1 - sm(52, 84, Math.hypot(a + 42, s*.82)))*(1 - sm(-2, 3, a)); if(town > 0) h += (3 - h)*town; }
    return h; };
  /* 깊이 격자: 좌초 판정과 얕은 물 색에 쓴다 */
  const C = 10, gw = W/C + 1, gh = H/C + 1, grid = new Float32Array(gw*gh); for(let j=0;j<gh;j++) for(let i=0;i<gw;i++) grid[j*gw + i] = height(i*C, j*C);
  const depth = (x, z) => { const fx = clamp(x/C, 0, gw - 1.001), fz = clamp(z/C, 0, gh - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j*gw + i; return (grid[k]*(1 - u) + grid[k + 1]*u)*(1 - v) + (grid[k + gw]*(1 - u) + grid[k + gw + 1]*u)*v; };
  /* 순찰대 자리: 요새에 가까울수록 강하다 */
  const packs = [], patrol = (R, n, w, h, zoneAt, ok0) => { for(let k=0;k<9000 && packs.length < n;k++){ const x = 130 + R()*(w - 260), z = 130 + R()*(h - 260), zn = zoneAt(x, z); if(!ok0(x, z)) continue; if(packs.filter(p => p.zone === zn).length >= (zn < OLD && ok0(0, 0) ? 13 : zn === 0 ? 19 : 14)) continue;
    let ok = true; for(let a=0;a<8 && ok;a++) ok = depth(x + Math.cos(a*.785)*45, z + Math.sin(a*.785)*45) < -10 && zoneAt(x + Math.cos(a*.785)*330, z + Math.sin(a*.785)*330) > zn - 2;      // 두 단계 약한 바다 바로 옆에는 두지 않는다
    if(!ok || depth(x, z) > -10 || !far(x, z, 265, packs) || Math.hypot(x - ports[0].x, z - ports[0].z) < 330 || ports.some((p, i) => i && Math.hypot(x - p.x, z - p.z) < 380)) continue;
    packs.push({x, z, zone:zn}); } };
  patrol(R, 62, W0, H0, (x, z) => zone0(x, z, OLD), () => true); patrol(R2, 999, W, H, X.zoneAt, (x, z) => x > W0 || z > H0);
  for(let z=0;z<ZONES.length;z++){ const L = packs.filter(p => p.zone === z), a = ports[z], b = ports[z + 1]; for(const p of L) p.d = Math.hypot(p.x - a.x, p.z - a.z)/(Math.hypot(p.x - a.x, p.z - a.z) + Math.hypot(p.x - b.x, p.z - b.z)); L.sort((p, q) => p.d - q.d).forEach((p, i) => { p.t = L.length > 1 ? i/(L.length - 1) : 0; p.i = packs.indexOf(p); }); }
  /* 요새 앞바다의 해상 포대 자리 */
  for(const p of ports){ const n = p.i ? 3 + (p.i > 2) + (p.i > 4) : 2; /* 요새마다 3~5문 */ p.bats = Array.from({length:n}, (_, i) => { const s = (i - (n - 1)/2)*(p.i ? 78 : 104), a = 62 - Math.abs(s)*.12; return {x:p.x + p.dx*a - p.dz*s, z:p.z + p.dz*a + p.dx*s}; }); }
  /* 뱃길 찾기: 40m 칸으로 섬을 돌아간다. 뭍에 가까운 칸은 멀리 돌수록 이득이 되게 값을 매긴다 */
  const N = 40, nw = Math.ceil(W/N), nh = Math.ceil(H/N), nav = new Uint8Array(nw*nh), cost = new Float32Array(nw*nh); for(let j=0;j<nh;j++) for(let i=0;i<nw;i++){ let ok = i > 0 && j > 0 && i < nw - 1 && j < nh - 1; for(let a=-1;a<2 && ok;a++) for(let b=-1;b<2 && ok;b++) ok = depth((i + .5)*N + a*19, (j + .5)*N + b*19) < -5; nav[j*nw + i] = ok ? 1 : 0; }
  for(let j=0;j<nh;j++) for(let i=0;i<nw;i++){ let c = 1; for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) if(!nav[clamp(j + a, 0, nh - 1)*nw + clamp(i + b, 0, nw - 1)]) c = 2.4; cost[j*nw + i] = c; }
  const clear = (x0, z0, x1, z1) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d/10); for(let i=1;i<=n;i++) if(depth(x0 + (x1 - x0)*i/n, z0 + (z1 - z0)*i/n) > -5) return false; return true; };
  const open = (x, z) => { const ci = clamp(x/N | 0, 0, nw - 1), cj = clamp(z/N | 0, 0, nh - 1); if(nav[cj*nw + ci]) return cj*nw + ci; let b = -1, bd = 1e9; for(let r=1;r<9 && b < 0;r++) for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++){ const u = ci + i, v = cj + j; if(u < 0 || v < 0 || u >= nw || v >= nh || !nav[v*nw + u]) continue; const d = Math.hypot((u + .5)*N - x, (v + .5)*N - z); if(d < bd){ bd = d; b = v*nw + u; } } return b; };
  const snap = (x, z) => { if(depth(x, z) < -5) return {x, z}; const k = open(x, z); return k < 0 ? {x, z} : {x:(k % nw + .5)*N, z:((k/nw | 0) + .5)*N}; };
  const G = new Float32Array(nw*nh), from = new Int32Array(nw*nh);
  function path(x0, z0, x1, z1){ const a = open(x0, z0), b = open(x1, z1); if(a < 0 || b < 0) return null; G.fill(1e9); from.fill(-1); const heap = [], bx = b % nw, by = b/nw | 0, h = k => { const dx = Math.abs(k % nw - bx), dy = Math.abs((k/nw | 0) - by); return Math.max(dx, dy) + .414*Math.min(dx, dy); };
    const push = (f, k) => { let i = heap.length; heap.push([f, k]); while(i){ const p = i - 1 >> 1; if(heap[p][0] <= f) break; heap[i] = heap[p]; i = p; } heap[i] = [f, k]; }, pop = () => { const r = heap[0], e = heap.pop(); if(heap.length){ let i = 0; for(;;){ let c = i*2 + 1; if(c >= heap.length) break; if(c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if(heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return r; };
    G[a] = 0; push(h(a), a); while(heap.length){ const [f, k] = pop(); if(k === b) break; if(f > G[k] + h(k) + 1e-3) continue; const i = k % nw, j = k/nw | 0; for(let v=-1;v<2;v++) for(let u=-1;u<2;u++){ if(!u && !v) continue; const n = k + v*nw + u; if(i + u < 0 || i + u >= nw || j + v < 0 || j + v >= nh || !nav[n]) continue; if(u && v && (!nav[k + u] || !nav[k + v*nw])) continue; const c = G[k] + (u && v ? 1.414 : 1)*cost[n]; if(c < G[n] - 1e-4){ G[n] = c; from[n] = k; push(c + h(n), n); } } }
    if(G[b] > 1e8) return null; const out = []; for(let k=b;k>=0;k=from[k]) out.push({x:(k % nw + .5)*N, z:((k/nw | 0) + .5)*N}); out.reverse(); out.push({x:x1, z:z1}); return out; }
  /* 초소: 바다마다 두 곳. 요새로 가는 길목의 섬에 붙은 얕은 바다에 선다 */
  const posts = []; ZONES.forEach((Z, z) => { const a = ports[z], b = ports[z + 1]; [.36, .7].forEach((want, s) => { let best = null, bs = 1e9;
    for(const o of isles){ if(o.port != null || o.r < 40) continue; for(let k=0;k<20;k++){ const dir = k*Math.PI/10, dx = Math.cos(dir), dz = Math.sin(dir); let r = o.r*.4; while(r < o.r*1.7 && depth(o.x + dx*r, o.z + dz*r) > -7) r += 4; r += 7; const x = o.x + dx*r, z0 = o.z + dz*r; if(x < 180 || z0 < 180 || x > W - 180 || z0 > H - 180 || X.zoneAt(x, z0) !== z) continue;
      if(ports.some(p => Math.hypot(p.x - x, p.z - z0) < (p.i ? 430 : 400)) || posts.some(p => Math.hypot(p.x - x, p.z - z0) < 420)) continue; const P = (u, w) => depth(x + dx*u - dz*w, z0 + dz*u + dx*w); let ok = true; for(let w=-74;w<=74 && ok;w+=37) for(let u=(Math.abs(w) > 40 ? 0 : 20);u<=230 && ok;u+=30) ok = P(u, w) < -7; if(!ok) continue;
      const da = Math.hypot(x - a.x, z0 - a.z), db = Math.hypot(x - b.x, z0 - b.z), off = (da + db)/Math.hypot(a.x - b.x, a.z - b.z) - 1, sc = Math.abs(da/(da + db) - want)*3 + off*.7 + Math.max(0, 60 - o.r)*.01 - (dx*(a.x - x) + dz*(a.z - z0))/da*.12; if(sc < bs && path(ports[0].x + ports[0].dx*60, ports[0].z + ports[0].dz*60, x + dx*90, z0 + dz*90)){ bs = sc; best = {j:z*2 + s, zone:z, s, n:Z.posts[s], x, z:z0, dx, dz, dir}; } } }
    if(best){ const n = s ? [-62, 62, 0] : [-56, 56]; best.bats = n.map(w => { const u = w ? 16 : 56; return {x:best.x + dx0(best, u, w), z:best.z + dz0(best, u, w)}; }); posts.push(best); } }); });
  return M = {W, H, isles, ports, packs, posts, height, depth, one, grid, gw, gh, C, path, clear, snap};
};
})();
