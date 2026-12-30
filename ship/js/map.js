/* 한 척: 바다 지도. 섬의 높이 함수 하나를 규칙(좌초)과 그림(섬, 얕은 물)이 같이 쓴다 */
(() => {
const X = globalThis.HC, {W, H, ZONES, FORTS, HOME} = X, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = clamp((v - a)/(b - a), 0, 1); return v*v*(3 - 2*v); };
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0)/4294967296; };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f*f*(3 - 2*f); g = g*g*(3 - 2*g); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a)*f + (c - a)*g + (a - b - c + d)*f*g; };
const fbm = (x, y) => noise(x, y)*.5 + noise(x*2.03 + 9, y*2.03 + 5)*.27 + noise(x*4.1 + 3, y*4.1 + 8)*.15 + noise(x*8.3 + 1, y*8.3 + 2)*.08;
X.rng = rng; X.noise = noise; X.fbm = fbm;
X.zoneAt = (x, z) => { let b = 1e12, r = 0; ZONES.forEach((Z, i) => { for(const p of Z.pts){ const d = (p[0] - x)**2 + (p[1] - z)**2; if(d < b){ b = d; r = i; } } }); return r; };

let M = null;
X.Map = () => {
  if(M) return M;
  const R = rng(77), isles = [], ports = [], far = (x, z, d, L) => L.every(o => Math.hypot(o.x - x, o.z - z) > d + (o.r || 0));
  const addPort = (p, i) => { const dx = Math.cos(p.dir), dz = Math.sin(p.dir), qx = p.x + dx*p.r*.9, qz = p.z + dz*p.r*.9;
    isles.push({x:p.x, z:p.z, r:p.r, h:46 + i*9, s:i*17 + 3, zone:Math.max(0, i - 1), port:i});
    ports.push({i, n:i ? ZONES[i - 1].fort : HOME.n, dx, dz, x:qx, z:qz, cx:qx - dx*42, cz:qz - dz*42, zone:Math.max(0, i - 1)}); };   // x,z 부두 끝  cx,cz 마을 가운데
  addPort(HOME, 0); FORTS.forEach((p, i) => addPort(p, i + 1));
  for(let k=0;k<4000 && isles.length < 52;k++){ const x = 120 + R()*(W - 240), z = 120 + R()*(H - 240), r = 34 + Math.pow(R(), 1.8)*125; if(!far(x, z, r + 95, isles)) continue; if(ports.some(p => { const ux = x - p.x, uz = z - p.z, a = ux*p.dx + uz*p.dz; return a > -60 && a < 520 && Math.abs(ux*p.dz - uz*p.dx) < 170 + r; })) continue; isles.push({x, z, r, h:14 + r*.42*(.6 + R()*.8), s:k + 40, zone:X.zoneAt(x, z)}); }
  const one = (o, x, z) => { const ux = x - o.x, uz = z - o.z, d = Math.sqrt(ux*ux + uz*uz)/o.r; if(d > 1.75) return -40;
    const w = (fbm(ux/o.r*1.5 + o.s*3.7, uz/o.r*1.5 + o.s*1.3) - .5)*1.25, b = 1 - d + w*(1 - .35*sm(1.2, 1.7, d)); if(b < 0) return Math.max(-40, b*62 - .2);
    const wx = ux + (fbm(ux/34 + 5, uz/34 + o.s) - .5)*34, wz = uz + (fbm(ux/34 + o.s, uz/34 + 9) - .5)*34, r1 = 1 - Math.abs(fbm(wx/58 + o.s, wz/58 - o.s)*2 - 1), r2 = 1 - Math.abs(noise(wx/19 + 4, wz/19 + o.s)*2 - 1), r3 = 1 - Math.abs(noise(wx/8.5 + 9, wz/8.5 - o.s)*2 - 1), m = sm(.1, 1, b); return b*8 + m*o.h*(Math.pow(r1, 2.1)*1.05 + .16) + m*o.h*(r2*r2*.2 + r3*r3*.075)*(.35 + r1); };
  const height = (x, z) => { let h = -40; for(const o of isles){ if(Math.abs(o.x - x) > o.r*1.75 || Math.abs(o.z - z) > o.r*1.75) continue; const v = one(o, x, z); if(v > h) h = v; }
    for(const p of ports){ const ax = x - p.x, az = z - p.z, a = ax*p.dx + az*p.dz, s = Math.abs(ax*p.dz - az*p.dx); if(a > 340 || a < -150 || s > 200) continue;
      const sea = sm(-3, 9, a)*(1 - sm(60 + Math.max(0, a)*.35, 100 + Math.max(0, a)*.35, s))*(1 - sm(230, 330, a)); if(sea > 0) h += (Math.min(h, -24) - h)*sea;          // 부두 앞은 깊은 물길
      const town = (1 - sm(52, 84, Math.hypot(a + 42, s*.82)))*(1 - sm(-2, 3, a)); if(town > 0) h += (3 - h)*town; }
    return h; };
  /* 깊이 격자: 좌초 판정과 얕은 물 색에 쓴다 */
  const C = 10, gw = W/C + 1, gh = H/C + 1, grid = new Float32Array(gw*gh); for(let j=0;j<gh;j++) for(let i=0;i<gw;i++) grid[j*gw + i] = height(i*C, j*C);
  const depth = (x, z) => { const fx = clamp(x/C, 0, gw - 1.001), fz = clamp(z/C, 0, gh - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j*gw + i; return (grid[k]*(1 - u) + grid[k + 1]*u)*(1 - v) + (grid[k + gw]*(1 - u) + grid[k + gw + 1]*u)*v; };
  /* 순찰대 자리: 요새에 가까울수록 강하다 */
  const packs = [];
  for(let k=0;k<9000 && packs.length < 62;k++){ const x = 130 + R()*(W - 260), z = 130 + R()*(H - 260), zn = X.zoneAt(x, z); if(packs.filter(p => p.zone === zn).length >= 13) continue;
    let ok = true; for(let a=0;a<8 && ok;a++) ok = depth(x + Math.cos(a*.785)*45, z + Math.sin(a*.785)*45) < -10 && X.zoneAt(x + Math.cos(a*.785)*330, z + Math.sin(a*.785)*330) > zn - 2;      // 두 단계 약한 바다 바로 옆에는 두지 않는다
    if(!ok || depth(x, z) > -10 || !far(x, z, 265, packs) || Math.hypot(x - ports[0].x, z - ports[0].z) < 330 || ports.some((p, i) => i && Math.hypot(x - p.x, z - p.z) < 380)) continue;
    packs.push({x, z, zone:zn}); }
  for(let z=0;z<5;z++){ const L = packs.filter(p => p.zone === z), a = ports[z], b = ports[z + 1]; for(const p of L) p.d = Math.hypot(p.x - a.x, p.z - a.z)/(Math.hypot(p.x - a.x, p.z - a.z) + Math.hypot(p.x - b.x, p.z - b.z)); L.sort((p, q) => p.d - q.d).forEach((p, i) => { p.t = L.length > 1 ? i/(L.length - 1) : 0; p.i = packs.indexOf(p); }); }
  /* 요새 앞바다의 해상 포대 자리 */
  for(const p of ports){ const n = p.i ? 3 + (p.i > 2) + (p.i > 4) : 2; p.bats = Array.from({length:n}, (_, i) => { const s = (i - (n - 1)/2)*(p.i ? 78 : 104), a = 62 - Math.abs(s)*.12; return {x:p.x + p.dx*a - p.dz*s, z:p.z + p.dz*a + p.dx*s}; }); }
  return M = {W, H, isles, ports, packs, height, depth, one, grid, gw, gh, C};
};
})();
