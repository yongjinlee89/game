/* 디오라마 프로젝트(검증한 커밋 REV)에서 게임용 맵을 뽑아낸다.
   결과 2: ../songdo/songdo-data.js (송도 전체 지도 데이터)
   사용: node tools/build-map.js [디오라마 폴더]
   결과: map.js (맵 엔진), songdo-data.js (센트럴파크 일대 지도 데이터) */
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const SRC = process.argv[2] || path.join(__dirname, '..', '..', '..', '디오라마'), OUT = path.join(__dirname, '..');
const REV = process.argv[3] || 'c0a7c06';   // 디오라마가 바뀌어도 게임이 깨지지 않게 고정
const show = f => execFileSync('git', ['-C', SRC, 'show', REV + ':' + f], {maxBuffer: 1 << 28}).toString('utf8');

/* ---------- data: keep only what lies within R metres of the play area ---------- */
const C = [200, -110], R = 1050;
const D = JSON.parse(show('data/songdo.json'));
const FULL = path.join(OUT, '..', 'songdo'); if(fs.existsSync(FULL)) fs.writeFileSync(path.join(FULL, 'songdo-data.js'), 'window.SONGDO_DATA = ' + JSON.stringify(D) + ';\n');   // 송도 재벌은 송도 전체를 쓴다
const near = (x, z, r = R) => Math.hypot(x - C[0], z - C[1]) < r;
const any = (p, r) => p.some(q => near(q[0], q[1], r));
D.buildings = D.buildings.filter(b => any(b.p, R));
D.areas = D.areas.filter(a => {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for(const [x, z] of a.p){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  return x0 < C[0] + R + 500 && x1 > C[0] - R - 500 && z0 < C[1] + R + 500 && z1 > C[1] - R - 500; });
D.roads = D.roads.filter(r => any(r.p, R + 100));
D.walks = D.walks.filter(w => any(w.p, R - 100));
const used = new Set(D.roads.flatMap(r => [r.a, r.b]));
D.signals = D.signals.filter(n => used.has(n));
for(const n of Object.keys(D.jx)) if(!used.has(+n)) delete D.jx[n];
for(const k of ['crossings', 'stops', 'entrances', 'trees', 'stations', 'ppaths', 'signs']) D[k] = D[k].filter(q => near(q[0], q[1]));
D.pois = D.pois.filter(q => near(q[0], q[1]));
fs.writeFileSync(path.join(OUT, 'songdo-data.js'), 'window.SONGDO_DATA = ' + JSON.stringify(D) + ';\n');

/* ---------- engine: same code, but the app shell (views, sliders, loop) is replaced by a hook ---------- */
let js = show('app.js');
const swap = (from, to) => { const i = js.indexOf(from); if(i < 0 || js.indexOf(from, i + 1) >= 0) throw new Error('patch point missing or not unique: ' + from.slice(0, 60)); js = js.replace(from, () => to); };
const cut = (a, b, to) => { const i = js.indexOf(a), j = b ? js.indexOf(b, i) : js.length; if(i < 0 || j < 0) throw new Error('cut point missing: ' + a); js = js.slice(0, i) + to + js.slice(j); };
cut('async function loadData(){', 'function start(D){', '');
cut("if($('srcDate'))", '/* ================= renderer', '');
swap('Math.min(devicePixelRatio, innerWidth < 640 ? 1.5 : 1.75)', 'window.SONGBI_OPT.pr');
swap('sun.shadow.mapSize.set(4096, 4096)', 'sun.shadow.mapSize.set(window.SONGBI_OPT.sm, window.SONGBI_OPT.sm)');
swap('const p = carPose(c, c.s - c.len/2);\n    c.x = p.x', 'const p = c.free ? c : carPose(c, c.s - c.len/2);\n    if(c.hide) continue;\n    c.x = p.x');
swap('q.setFromAxisAngle(up, -Math.atan2(p.dz, p.dx));\n    m4.compose(v3.set(p.x, p.y + .47, p.z), q, one);     //', 'q.setFromAxisAngle(up, -Math.atan2(p.dz, p.dx));\n    if(c.tilt) q.multiply(c.tilt);\n    m4.compose(v3.set(p.x, p.y + .47, p.z), q, one);     //');
swap('const rr = FOLIAGE.rr, NEAR = 230, MID = 750;', 'const rr = FOLIAGE.rr, NEAR = window.SONGBI_OPT.tn, MID = window.SONGBI_OPT.tm, FAR = window.SONGBI_OPT.tf, CLEAR = window.SONGBI_OPT.clear || [];');
swap('if(t !== tier[i]){', 'if(d > FAR*FAR || (dy = 0, CLEAR.some(q => (pos[i*3] - q[0])**2 + (pos[i*3+2] - q[1])**2 < q[2]*q[2]))) t = 8;\n        if(t !== tier[i]){');
swap('const dx = pos[i*3] - c.x, dy = pos[i*3+1] - c.y, dz', 'let dy = pos[i*3+1] - c.y; const dx = pos[i*3] - c.x, dz');
swap('if(last.distanceTo(c) < 8) return;', 'if(last.distanceTo(c) < 8 && !window.SONGBI_OPT.treeDirty) return; window.SONGBI_OPT.treeDirty = false;');
swap('S.pos[i*3] = x; S.pos[i*3+1] = y;', 'list[i].ref = [S.pos, i*3+1, y]; S.pos[i*3] = x; S.pos[i*3+1] = y;');
swap('const t = tier[i], j = k[t]++;', 'const t = tier[i]; if(t > 2) continue; const j = k[t]++;');
swap("new THREE.PerspectiveCamera(38, 1, 2, 40000)", "new THREE.PerspectiveCamera(62, 1, 2, 6000)");
swap(", logarithmicDepthBuffer:true}", "}");   // 로그 깊이는 가려진 픽셀까지 모두 그리게 해서 크게 느려진다. 내려다보는 시점이라 필요 없다
cut('const controls = new THREE.OrbitControls', 'const hemi =', 'const controls = {target: new THREE.Vector3()};\n');
cut('/* ================= views =================', null, `
let state = {hour: 18};
window.SONGDO = {D, scene, camera, renderer, hemi, sun, sunDir, state, stage, labels, cars, peds, trees, NIGHT, MOUNDS, VEH, FOLK, EVENTS, headMat,
  roadPaths, walkPaths, roadW, sidewalkOff, isMinor, at, pip, bbox, inBuilding, inWater, groundH, mergeAll, paintGeo, tubeGeo, canvasTex, flat, envTex,
  resetLanes(){ laneBuckets.clear(); busCount = 0; }, spawnCar, stepCars, stepParking, drawCars, spawnPed, stepPeds, drawPeds, updateLamps, updateTrees: c => updateTrees(c), updateNight, stepBoats,
  setHour(h){ state.hour = h; lastSkyH = -1; applyTime(h); }, waves(t){ waveA.offset.set(t*.011, t*.007); waveB.offset.set(-t*.006, t*.009); }};
}
window.startSongdo = () => { start(window.SONGDO_DATA); return window.SONGDO; };
}
`);
fs.writeFileSync(path.join(OUT, 'map.js'), '/* tools/build-map.js 가 디오라마/app.js 에서 자동 생성한 파일입니다. 직접 고치지 마세요. */\n' + js);
console.log('buildings', D.buildings.length, 'roads', D.roads.length, 'data', (fs.statSync(path.join(OUT, 'songdo-data.js')).size/1024|0) + 'KB');
