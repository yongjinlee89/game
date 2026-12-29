/* 월드: 디오라마 지도 → 충돌 격자, 지면 높이, 좀비 길찾기(플로 필드) */
window.SB = {};
SB.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
SB.rnd = (a, b) => a + Math.random()*(b - a);
SB.pick = a => a[Math.floor(Math.random()*a.length)];
SB.World = function(S, core){
  const CELL = 2, N = 320, X0 = core.x - N*CELL/2, Z0 = core.z - N*CELL/2;
  const blocked = new Uint8Array(N*N), kind = new Uint8Array(N*N), hgt = new Float32Array(N*N).fill(.2), extra = new Float32Array(N*N);
  const dist = new Float32Array(N*N), nxt = new Int32Array(N*N);
  const cx = x => Math.floor((x - X0)/CELL), cz = z => Math.floor((z - Z0)/CELL);
  const idx = (x, z) => { const i = cx(x), j = cz(z); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j*N + i; };
  const px = i => X0 + (i % N + .5)*CELL, pz = i => Z0 + (Math.floor(i/N) + .5)*CELL;
  const inArena = path => path.pts.some(p => Math.abs(p[0] - core.x) < N*CELL/2 + 40 && Math.abs(p[1] - core.z) < N*CELL/2 + 40);
  // 1 = 차도, 2 = 보도/산책로, 0 = 그 외
  const bridge = new Uint8Array(N*N);
  const stamp = (path, half, base, k, br) => {
    if(!inArena(path)) return;
    for(let s = 0; s <= path.len; s += 1) for(let o = -half; o <= half; o += 1){
      const p = S.at(path, s, o); if(p.y > 7) continue;
      const i = idx(p.x, p.z); if(i < 0) continue;
      if(kind[i] !== 1 || k === 1){ kind[i] = k; hgt[i] = base + p.y; }
      if(br) bridge[i] = 1;
    }
  };
  S.D.walks.forEach((w, i) => stamp(S.walkPaths[i], 1.5, .62, 2, w.br));
  S.D.roads.forEach((r, i) => { const off = S.sidewalkOff.get(i); if(off) for(const s of [-1, 1]){ const pth = S.roadPaths[i]; if(inArena(pth)) for(let q = 0; q <= pth.len; q += 1) for(const o of [-1, 0, 1]){ const p = S.at(pth, q, s*off + o), c = idx(p.x, p.z); if(c >= 0 && !kind[c]){ kind[c] = 2; hgt[c] = .68 + p.y; if(r.br) bridge[c] = 1; } } } });
  S.D.roads.forEach((r, i) => stamp(S.roadPaths[i], S.roadW(r)/2, .47, 1, r.br));
  for(let i=0;i<N*N;i++){
    const x = px(i), z = pz(i);
    if([[0,0],[.8,.8],[-.8,.8],[.8,-.8],[-.8,-.8]].some(([a, b]) => S.inBuilding(x + a, z + b))) blocked[i] = 1;
    else if(!bridge[i] && S.inWater(x, z)) blocked[i] = 2;
    else if(!kind[i]) hgt[i] = .2 + S.groundH(x, z);
  }
  for(const [x, z] of S.D.stops) for(const a of [-1.5, 0, 1.5]){ const i = idx(x + a, z); if(i >= 0) blocked[i] = 1; }
  for(const [x, z] of S.D.entrances) for(const a of [-1, 1]) for(const b of [-2, 0, 2]){ const i = idx(x + a, z + b); if(i >= 0) blocked[i] = 1; }

  // --- queries
  const lim = N*CELL/2 - 12;
  const solid = (x, z) => {
    if(Math.abs(x - core.x) > lim || Math.abs(z - core.z) > lim) return true;
    const i = idx(x, z);
    if(blocked[i] === 2) return true;
    if(!blocked[i]) return !!S.inBuilding(x, z);
    return !!S.inBuilding(x, z) || (S.D.stops.some(q => Math.abs(q[0]-x) < 2.2 && Math.abs(q[1]-z) < .9) || S.D.entrances.some(q => Math.abs(q[0]-x) < 2.2 && Math.abs(q[1]-z) < 3.2));
  };
  const cellBlocked = (x, z) => { const i = idx(x, z); return i < 0 || blocked[i] > 0; };
  const height = (x, z) => {
    const fx = (x - X0)/CELL - .5, fz = (z - Z0)/CELL - .5, i = SB.clamp(Math.floor(fx), 0, N-2), j = SB.clamp(Math.floor(fz), 0, N-2), u = SB.clamp(fx - i, 0, 1), v = SB.clamp(fz - j, 0, 1), k = j*N + i;
    return (hgt[k]*(1-u) + hgt[k+1]*u)*(1-v) + (hgt[k+N]*(1-u) + hgt[k+N+1]*u)*v;
  };
  // 시선/탄도: 건물에 막히는 지점까지의 거리
  const bh = o => o.h || 60;
  const rayWorld = (o, d, max) => {
    for(let t = .5; t < max; t += t < 30 ? .6 : 1.2){
      const x = o.x + d.x*t, y = o.y + d.y*t, z = o.z + d.z*t;
      if(y < height(x, z)) return {t, ground: true};
      const c = idx(x, z);
      if((c < 0 || blocked[c] === 1)){ const b = S.inBuilding(x, z); if(b && y < bh(b)) return {t, ground: false}; }
    }
    return {t: max, none: true};
  };
  const los = (ax, az, bx, bz) => { const L = Math.hypot(bx-ax, bz-az), n = Math.ceil(L/1.6); for(let k=1;k<n;k++){ const i = idx(ax + (bx-ax)*k/n, az + (bz-az)*k/n); if(i < 0 || blocked[i]) return false; } return true; };

  // --- flow field towards the core (binary heap Dijkstra)
  const heapI = new Int32Array(N*N*4), heapD = new Float32Array(N*N*4); let hn = 0;
  const push = (i, d) => { let k = hn++; while(k > 0){ const p = (k-1) >> 1; if(heapD[p] <= d) break; heapD[k] = heapD[p]; heapI[k] = heapI[p]; k = p; } heapD[k] = d; heapI[k] = i; };
  const pop = () => { const r = heapI[0], d = heapD[--hn], i = heapI[hn]; let k = 0; for(;;){ let c = k*2 + 1; if(c >= hn) break; if(c+1 < hn && heapD[c+1] < heapD[c]) c++; if(heapD[c] >= d) break; heapD[k] = heapD[c]; heapI[k] = heapI[c]; k = c; } heapD[k] = d; heapI[k] = i; return r; };
  const COST = [1.7, 1, 1.15];
  const NB = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
  const flow = () => {
    dist.fill(Infinity); nxt.fill(-1); hn = 0;
    const done = new Uint8Array(N*N), c0 = idx(core.x, core.z);
    dist[c0] = 0; nxt[c0] = c0; push(c0, 0);
    while(hn){
      const i = pop(); if(done[i]) continue; done[i] = 1;
      const x = i % N, z = (i - x)/N;
      for(const [a, b, w] of NB){
        const nx = x + a, nz = z + b; if(nx < 6 || nz < 6 || nx >= N-6 || nz >= N-6) continue;
        const j = nz*N + nx; if(done[j] || blocked[j]) continue;
        if(a && b && (blocked[z*N + nx] || blocked[nz*N + x])) continue;
        const d = dist[i] + w*CELL*COST[kind[j]] + extra[j];
        if(d < dist[j]){ dist[j] = d; nxt[j] = i; push(j, d); }
      }
    }
  };
  // 구조물이 차지한 칸은 "막힘"이 아니라 "비싼 길": 우회로가 있으면 돌아가고, 없으면 부수고 지나간다
  const addExtra = (cells, v) => { for(const i of cells) extra[i] += v; };
  const cellsOf = (x, z, dx, dz, half) => { const s = new Set(); for(let o = -half; o <= half; o += .8) for(const t of [-.6, .6]){ const i = idx(x + dx*o - dz*t, z + dz*o + dx*t); if(i >= 0) s.add(i); } return [...s]; };
  flow();
  // A* (주민과 병사용: 우리 구조물은 지나다닐 수 있다)
  const gs = new Float32Array(N*N), from = new Int32Array(N*N), mark = new Int32Array(N*N); let stampN = 0;
  const freeNear = i0 => { if(i0 < 0) return -1; if(!blocked[i0]) return i0; const x = i0 % N, z = (i0 - x)/N; for(let r=1;r<14;r++) for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++) if(Math.max(Math.abs(a), Math.abs(b)) === r){ const j = (z+b)*N + x+a; if(x+a > 0 && x+a < N && j > 0 && j < N*N && !blocked[j]) return j; } return -1; };
  const path = (ax, az, bx, bz) => {
    const a = freeNear(idx(ax, az)), b = freeNear(idx(bx, bz)); if(a < 0 || b < 0) return null;
    const gx = b % N, gz = (b - gx)/N, H = i => { const x = Math.abs(i % N - gx), z = Math.abs(Math.floor(i/N) - gz); return (x + z - .586*Math.min(x, z))*CELL; };
    stampN += 2; hn = 0; gs[a] = 0; from[a] = -1; mark[a] = stampN; push(a, H(a)); let n = 0;
    while(hn && n++ < 30000){ const i = pop(); if(i === b){ const out = []; for(let k = b; k >= 0; k = from[k]) out.push([px(k), pz(k)]); return out.reverse(); } if(mark[i] === stampN + 1) continue; mark[i] = stampN + 1;
      const x = i % N, z = (i - x)/N;
      for(const [p, q, w] of NB){ const nx = x + p, nz = z + q; if(nx < 1 || nz < 1 || nx >= N-1 || nz >= N-1) continue; const j = nz*N + nx; if(blocked[j] || mark[j] === stampN + 1) continue; if(p && q && (blocked[z*N + nx] || blocked[nz*N + x])) continue;
        const d = gs[i] + w*CELL*(kind[j] ? 1 : 1.15); if(mark[j] !== stampN || d < gs[j]){ mark[j] = stampN; gs[j] = d; from[j] = i; push(j, d + H(j)); } } }
    return null; };
  // 출현 지점: 대피소까지 걸어오는 거리가 일정한 도로 위의 점들을 방향별로 하나씩
  const mkGates = (want, minE, tol) => { const out = [];
    for(const roads of [true, false]) if(roads || out.length < 4) for(let sec = 0; sec < 12; sec++){
      let best = -1, bs = 1e9;
      for(let i=0;i<N*N;i++){
        if((roads ? kind[i] !== 1 : !kind[i]) || dist[i] === Infinity) continue;
        const a = Math.atan2(pz(i) - core.z, px(i) - core.x), k = Math.floor((a + Math.PI)/(Math.PI*2)*12) % 12; if(k !== sec) continue;
        const e = Math.hypot(px(i) - core.x, pz(i) - core.z), s = Math.abs(dist[i] - want) + (e < minE ? 200 : 0);
        if(s < bs){ bs = s; best = i; }
      }
      if(best >= 0 && bs < tol && !out.some(g => Math.hypot(g.x - px(best), g.z - pz(best)) < 55)) out.push({x: px(best), z: pz(best), d: dist[best]});
    } return out; };
  const gates = mkGates(165, 85, 60), farGates = mkGates(255, 178, 90);   // 땅을 넓히면 좀비는 더 먼 곳에서 나온다
  // 임의의 도달 가능한 지점 (보급품)
  const randomSpot = (r0, r1) => { for(let t=0;t<400;t++){ const a = Math.random()*6.283, r = SB.rnd(r0, r1), i = idx(core.x + Math.cos(a)*r, core.z + Math.sin(a)*r); if(i >= 0 && dist[i] < 260 && kind[i]) return {x: px(i), z: pz(i)}; } return {x: core.x + r0, z: core.z}; };
  // 미니맵 바탕
  const map = document.createElement('canvas'); map.width = map.height = N;
  { const g = map.getContext('2d'), im = g.createImageData(N, N);
    const C = {b:[86,98,122], w:[28,62,100], r:[196,204,216], s:[92,108,112], g:[42,64,52]};
    for(let i=0;i<N*N;i++){ const c = blocked[i] === 1 ? C.b : blocked[i] === 2 ? C.w : kind[i] === 1 ? C.r : kind[i] === 2 ? C.s : C.g; im.data.set([c[0], c[1], c[2], 255], i*4); }
    g.putImageData(im, 0, 0); }
  return {path, extra, freeNear, bridge, N, CELL, X0, Z0, idx, px, pz, blocked, kind, dist, nxt, solid, cellBlocked, height, rayWorld, los, flow, addExtra, cellsOf, gates, farGates, randomSpot, map};
};
