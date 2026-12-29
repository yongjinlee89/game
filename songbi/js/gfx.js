/* 그래픽: 좀비 무리(인스턴싱 + 셰이더 애니메이션), 파티클, 플레이어, 방어 구조물 */
SB.Gfx = function(S){
  const T = THREE, scene = S.scene, rnd = SB.rnd;
  const cyl = (r0, r1, h, x, y, z, seg = 8) => new T.CylinderGeometry(r0, r1, h, seg).translate(x, y, z);
  const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z);
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, seg = 10) => new T.SphereGeometry(r, seg, Math.max(6, seg - 2)).scale(sx, sy, sz).translate(x, y, z);

  /* ---------- 좀비 한 마리 (정면 +z, 키 1.75m) ---------- */
  let parts = [];   // [geometry, colour, part, tint, glow]   part: 0 몸통 1 왼팔 2 오른팔 3 왼다리 4 오른다리 5 머리
  const add = (g, c, p, t = 0, gl = 0) => parts.push([g, new T.Color(c), p, t, gl]);
  const SKIN = 0x8fa382, SKIN2 = 0x73896a, PANT = 0x2b303b, BLOOD = 0x5e0d0d;
  add(new T.CylinderGeometry(.205, .165, .54, 12).scale(1, 1, .62).translate(0, 1.16, 0), 0xffffff, 0, 1);
  add(ball(.2, 0, 1.42, 0, 1.08, .42, .62, 12), 0xffffff, 0, 1);
  add(new T.CylinderGeometry(.165, .17, .16, 12).scale(1, 1, .66).translate(0, .87, 0), PANT, 0);
  add(box(.055, .34, .02, .01, 1.22, .125), 0x8c1f2a, 0); add(box(.1, .13, .015, .07, 1.08, .13), 0xf2f2ee, 0);   // 넥타이와 사원증
  add(ball(.1, -.09, 1.12, .07, 1, 1.1, .75), BLOOD, 0); add(ball(.07, .12, 1.33, .07, 1, .8, .7), BLOOD, 0); add(ball(.09, .05, 1.2, -.08, 1.2, 1, .6), BLOOD, 0);
  add(cyl(.05, .06, .12, 0, 1.5, .01), SKIN2, 5);
  add(ball(.125, 0, 1.64, .02, .9, 1.12, 1, 14), SKIN, 5); add(ball(.13, 0, 1.68, -.02, .95, .95, .95, 12), 0x23201e, 5);
  add(box(.1, .055, .04, 0, 1.565, .12), 0x2a0707, 5); add(box(.085, .014, .045, 0, 1.588, .122), 0xd8d2b4, 5); add(ball(.05, .03, 1.53, .1, 1, .7, .6), BLOOD, 5);
  for(const s of [-1, 1]) add(ball(.021, s*.045, 1.655, .135, 1, 1, .7, 6), 0xffd23a, 5, 0, 1);
  for(const s of [-1, 1]){
    const a = s < 0 ? 1 : 2, l = s < 0 ? 3 : 4;
    add(ball(.072, s*.245, 1.38, 0), 0xffffff, a, 1); add(cyl(.066, .055, .3, s*.25, 1.23, 0), 0xffffff, a, 1);
    add(cyl(.05, .037, .27, s*.25, .95, 0), SKIN, a); add(box(.06, .1, .035, s*.25, .77, 0), SKIN2, a);
    for(const f of [-.02, 0, .02]) add(box(.014, .08, .014, s*.25 + f, .69, 0), SKIN2, a);
    add(cyl(.092, .07, .42, s*.1, .68, 0), PANT, l); add(cyl(.07, .05, .4, s*.1, .28, 0), PANT, l); add(box(.095, .08, .25, s*.1, .045, .045), 0x17181b, l);
  }
  const crowdGeo = () => { const zGeo = new T.BufferGeometry(); const P = [], Nn = [], C = [], A = [], I = [];
    for(const [g, c, p, t, gl] of parts){ const b = P.length/3, n = g.attributes.position.count; P.push(...g.attributes.position.array); Nn.push(...g.attributes.normal.array);
      for(let i=0;i<n;i++){ C.push(c.r, c.g, c.b); A.push(p, t, gl); } for(const k of g.index.array) I.push(b + k); }
    zGeo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); zGeo.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); zGeo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); zGeo.setAttribute('aP', new T.Float32BufferAttribute(A, 3)); zGeo.setIndex(I); return zGeo; };
  const zGeo = crowdGeo(), ZMAX = 520, iA = new T.InstancedBufferAttribute(new Float32Array(ZMAX*4), 4); iA.setUsage(T.DynamicDrawUsage); zGeo.setAttribute('iA', iA);
  const POSE = `
    attribute vec3 aP; attribute vec4 iA;            // iA: 걸음 위상, 공격, 기울기, 번쩍임
    void rx(inout vec3 p, inout vec3 n, vec2 o, float a){ float c = cos(a), s = sin(a); vec2 q = p.yz - o; p.yz = o + vec2(q.x*c - q.y*s, q.x*s + q.y*c); n.yz = vec2(n.y*c - n.z*s, n.y*s + n.z*c); }
    void zPose(inout vec3 p, inout vec3 n){
      float ph = iA.x, at = iA.y, ln = iA.z, sd = (aP.x == 1. || aP.x == 3.) ? 1. : -1.;
      if(aP.x > 2.5 && aP.x < 4.5){
        float sw = sin(ph)*sd;
        if(p.y < .5) rx(p, n, vec2(.48, 0.), max(0., cos(ph)*sd)*.9 + .12);
        rx(p, n, vec2(.88, 0.), -sw*(.42 + max(ln, 0.)*.5));
      } else {
        if(aP.x > .5 && aP.x < 2.5){
          if(p.y < 1.1) rx(p, n, vec2(1.09, 0.), -.35 - .25*sin(ph*.5 + sd));
          rx(p, n, vec2(1.38, 0.), ln < 0. ? (at > 0. ? -1.15 : sin(ph)*sd*.55 + .2) : -1.05 + .22*sin(ph*.7 + sd*1.4) - at*1.25*(sd > 0. ? 1. : .8));
        }
        if(aP.x > 4.5) rx(p, n, vec2(1.48, 0.), .12 + .16*sin(ph*.5 + 1.));
        rx(p, n, vec2(.88, 0.), .14 + (ln < 0. ? -.08 : ln*.45 + at*.25) + .06*sin(ph));
        p.x += sin(ph)*.035; 
      }
      p.y += abs(cos(ph))*.03;
    }`;
  const zMat = new T.MeshStandardMaterial({vertexColors: true, roughness: .85});
  zMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + POSE + '\nvarying float vGl; varying float vFl;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal; vec3 zp = position; zPose(zp, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = zp;')
      .replace('#include <color_vertex>', 'vColor = color*mix(vec3(1.), instanceColor, aP.y); vGl = aP.z; vFl = iA.w;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGl; varying float vFl;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor*vGl*2.2 + (vFl > 0. ? vec3(1., .75, .6)*vFl : vec3(.25, 1., .2)*-vFl);');
  };
  const zMesh = new T.InstancedMesh(zGeo, zMat, ZMAX); zMesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(ZMAX*3).fill(1), 3);
  zMesh.customDepthMaterial = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking});
  zMesh.customDepthMaterial.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + POSE).replace('#include <begin_vertex>', 'vec3 transformed = position; vec3 nn = vec3(0.); zPose(transformed, nn);'); };
  zMesh.castShadow = true; zMesh.receiveShadow = true; zMesh.frustumCulled = false; zMesh.count = 0; scene.add(zMesh);

  /* ---------- 사람: 주민(안전모)과 방위대(소총) ---------- */
  parts = [];
  add(new T.CylinderGeometry(.2, .165, .54, 10).scale(1, 1, .64).translate(0, 1.16, 0), 0xffffff, 0, 1); add(ball(.2, 0, 1.42, 0, 1.08, .42, .62, 10), 0xffffff, 0, 1); add(new T.CylinderGeometry(.165, .17, .16, 10).scale(1, 1, .66).translate(0, .87, 0), 0x2a3344, 0);
  add(cyl(.05, .06, .12, 0, 1.5, .01), 0xe0b394, 5); add(ball(.122, 0, 1.64, .02, .92, 1.1, 1, 12), 0xe0b394, 5); add(new T.SphereGeometry(.15, 12, 7, 0, 6.3, 0, 1.6).translate(0, 1.67, 0), 0xffffff, 5, 1); add(cyl(.175, .175, .02, 0, 1.68, .02, 12), 0xffffff, 5, 1);
  for(const s of [-1, 1]){ const a = s < 0 ? 1 : 2, l = s < 0 ? 3 : 4; add(cyl(.066, .055, .32, s*.25, 1.24, 0), 0xffffff, a, 1); add(cyl(.05, .037, .27, s*.25, .95, 0), 0x2f3b52, a); add(ball(.045, s*.25, .78, 0), 0xe0b394, a); add(cyl(.092, .07, .42, s*.1, .68, 0), 0x2f3b52, l); add(cyl(.07, .05, .4, s*.1, .28, 0), 0x2f3b52, l); add(box(.095, .08, .25, s*.1, .045, .045), 0x3a2a20, l); }
  const hMax = 160, hGeo = crowdGeo(), hA = new T.InstancedBufferAttribute(new Float32Array(hMax*4), 4); hGeo.setAttribute('iA', hA);
  const hMesh = new T.InstancedMesh(hGeo, zMat, hMax); hMesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(hMax*3).fill(1), 3); hMesh.customDepthMaterial = zMesh.customDepthMaterial; hMesh.castShadow = true; hMesh.frustumCulled = false; hMesh.count = 0; scene.add(hMesh);

  /* ---------- 파티클: 빛(가산), 연기(투명), 파편(고체) ---------- */
  const dummy = new T.Object3D(), col = new T.Color();
  const billboards = (cap, blending) => {
    const g = new T.PlaneGeometry(1, 1), al = new T.InstancedBufferAttribute(new Float32Array(cap), 1); g.setAttribute('iAl', al);
    const m = new T.MeshBasicMaterial({map: S.NIGHT.glow, transparent: true, depthWrite: false, blending, fog: false});
    m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float iAl; varying float vAl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAl = iAl;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAl;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vAl;'); };
    const im = new T.InstancedMesh(g, m, cap); im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap*3), 3); im.frustumCulled = false; im.count = 0; im.renderOrder = 5; scene.add(im);
    return {im, al, list: [], cap};
  };
  const glow = billboards(2200, T.AdditiveBlending), smoke = billboards(420, T.NormalBlending);
  const debris = {im: new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({roughness: .8}), 600), list: [], cap: 600};
  debris.im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(1800), 3); debris.im.frustumCulled = false; debris.im.count = 0; scene.add(debris.im);
  const emit = (pool, o) => { if(pool.list.length >= pool.cap) pool.list.shift(); o.t = 0; pool.list.push(o); };
  const FXp = {
    glow: (x, y, z, c, size, life, vx = 0, vy = 0, vz = 0, g = 0, grow = 0) => emit(glow, {x, y, z, c, size, life, vx, vy, vz, g, grow}),
    smoke: (x, y, z, c, size, life, vy = 1, a = .4) => emit(smoke, {x, y, z, c, size, life, vx: rnd(-.5, .5), vy, vz: rnd(-.5, .5), g: 0, grow: size*.9, a}),
    chunk: (x, y, z, c, size, life, vx, vy, vz) => emit(debris, {x, y, z, c, size, life, vx, vy, vz, g: 14, r: rnd(0, 6), rv: rnd(-12, 12)}),
    blood(x, y, z, n, dx = 0, dz = 0, c = 0x7a0f0f){ for(let i=0;i<n;i++) this.chunk(x, y, z, c, rnd(.03, .09), rnd(.5, 1.1), dx*3 + rnd(-2, 2), rnd(.5, 4), dz*3 + rnd(-2, 2)); },
    boom(x, y, z, r, c = 0xff8a2a){
      this.glow(x, y + .8, z, 0xfff0c8, r*2.4, .16); this.glow(x, y + .8, z, c, r*2, .45, 0, 1, 0, 0, r*2);
      const n = Math.min(26, 8 + r*2.4 | 0);
      for(let i=0;i<n;i++){ const a = rnd(0, 6.283), s = rnd(.3, 1)*r*2.2; this.glow(x, y + .5, z, i % 3 ? c : 0xffd873, rnd(.5, 1.1)*r*.25, rnd(.35, .8), Math.cos(a)*s, rnd(1, r*1.8), Math.sin(a)*s, 12); }
      for(let i=0;i<n*.5;i++) this.smoke(x + rnd(-1, 1)*r*.35, y + rnd(.3, 1.5), z + rnd(-1, 1)*r*.35, 0x2a2a2c, r*rnd(.5, .9), rnd(1, 2), rnd(1, 3), .5);
      for(let i=0;i<n*.6;i++) this.chunk(x, y + .5, z, 0x2c2a28, rnd(.06, .2), rnd(.7, 1.4), rnd(-1, 1)*r*1.6, rnd(3, 9), rnd(-1, 1)*r*1.6);
    },
  };
  const stepPool = (p, dt, cam, H) => {
    let k = 0; const L = p.list;
    for(let i=0;i<L.length;i++){ const o = L[i]; o.t += dt; if(o.t >= o.life) continue; L[k++] = o;
      o.vy -= (o.g || 0)*dt; o.x += o.vx*dt; o.y += o.vy*dt; o.z += o.vz*dt;
      if(o.g && p === debris){ const h = H(o.x, o.z) + .03; if(o.y < h){ o.y = h; o.vy *= -.25; o.vx *= .5; o.vz *= .5; o.rv *= .4; } } }
    L.length = k;
    for(let i=0;i<k;i++){ const o = L[i], f = o.t/o.life; dummy.position.set(o.x, o.y, o.z);
      if(p === debris){ o.r += o.rv*dt; dummy.rotation.set(o.r, o.r*.7, 0); dummy.scale.setScalar(o.size*(f > .8 ? (1-f)*5 : 1)); }
      else { dummy.quaternion.copy(cam.quaternion); dummy.scale.setScalar(o.size + (o.grow || 0)*f); p.al.array[i] = (o.a || 1)*(1-f)*(p === smoke ? Math.min(1, f*8) : 1); }
      dummy.updateMatrix(); p.im.setMatrixAt(i, dummy.matrix); p.im.setColorAt(i, col.set(o.c)); }
    p.im.count = k; p.im.instanceMatrix.needsUpdate = p.im.instanceColor.needsUpdate = true; if(p.al) p.al.needsUpdate = true;
  };
  /* ---------- 예광탄/번개 ---------- */
  const TR = {im: new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0, .5), new T.MeshBasicMaterial({transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false}), 260), list: []};
  TR.im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(780), 3); TR.im.frustumCulled = false; TR.im.count = 0; TR.im.renderOrder = 6; scene.add(TR.im);
  const tracer = (a, b, c = 0xffd873, w = .035, life = .07) => { if(TR.list.length > 250) TR.list.shift(); TR.list.push({a: [a.x, a.y, a.z], b: [b.x, b.y, b.z], c, w, life, t: 0}); };
  const bolt = (a, b, c = 0x8fd8ff) => { let p = a; const n = 5; for(let i=1;i<=n;i++){ const f = i/n, j = i < n ? .5 : 0, q = {x: a.x + (b.x-a.x)*f + rnd(-j, j), y: a.y + (b.y-a.y)*f + rnd(-j, j), z: a.z + (b.z-a.z)*f + rnd(-j, j)}; tracer(p, q, c, .07, .14); p = q; } };
  const stepTr = dt => { let k = 0; for(const o of TR.list){ o.t += dt; if(o.t < o.life) TR.list[k++] = o; } TR.list.length = k;
    for(let i=0;i<k;i++){ const o = TR.list[i], f = 1 - o.t/o.life; dummy.position.set(...o.a); dummy.lookAt(...o.b); dummy.scale.set(o.w, o.w, Math.hypot(o.a[0]-o.b[0], o.a[1]-o.b[1], o.a[2]-o.b[2])); dummy.updateMatrix(); TR.im.setMatrixAt(i, dummy.matrix); TR.im.setColorAt(i, col.set(o.c).multiplyScalar(f)); }
    TR.im.count = k; TR.im.instanceMatrix.needsUpdate = TR.im.instanceColor.needsUpdate = true; };

  /* ---------- 모델 ---------- */
  const mat = (c, o) => new T.MeshStandardMaterial(Object.assign({color: c, roughness: .7}, o)), M = {};
  const mm = (c, o) => M[c + JSON.stringify(o || '')] ||= mat(c, o);
  const mesh = (g, c, o) => { const m = new T.Mesh(g, mm(c, o)); m.castShadow = true; m.receiveShadow = true; return m; };
  const grp = (...ch) => { const g = new T.Group(); ch.forEach(c => g.add(c)); return g; };
  const glowM = c => new T.MeshBasicMaterial({color: c});
  const bags = (g, r = 1.02, n = 9) => { for(let i=0;i<n;i++){ const a = i/n*6.283; for(let k=0;k<2;k++){ if(k && i % 3 === 0) continue; const b = mesh(ball(.24, 0, 0, 0, 1.3, .6, .8, 7), k ? 0xb59f74 : 0xa08a60); b.position.set(Math.cos(a + k*.3)*r, .13 + k*.24, Math.sin(a + k*.3)*r); b.rotation.y = -a + Math.PI/2; g.add(b); } } return g; };
  const box2 = (a, b, c, d, e, f, col) => mesh(box(a, b, c, d, e, f), col);
  const build = {
    flame(){ const g = bags(grp(mesh(cyl(.6, .8, .5, 0, .25, 0, 8), 0x4a3030), mesh(cyl(.16, .22, .8, 0, .8, 0), 0x59636f), mesh(cyl(.26, .26, 1.1, -.62, .75, -.45, 12), 0xc0392b, {metalness:.4, roughness:.35}), mesh(cyl(.1, .1, .14, -.62, 1.36, -.45), 0xd9dde1))), h = new T.Group(); h.position.y = 1.3;
      h.add(box2(.5, .4, .6, 0, 0, 0, 0xb03a2e), mesh(cyl(.11, .08, .95, 0, 0, 0, 10).rotateX(Math.PI/2).translate(0, 0, .72), 0x2b2f36), mesh(cyl(.2, .13, .26, 0, 0, 0, 10).rotateX(Math.PI/2).translate(0, 0, 1.2), 0x15171b)); const e = new T.Mesh(ball(.09, 0, -.08, 1.34), glowM(0xffa030)); h.add(e); g.add(h); return {g, h, tip: [0, 0, 1.3]}; },
    water(){ const g = bags(grp(mesh(cyl(.6, .8, .5, 0, .25, 0, 8), 0x2e4a5c), mesh(cyl(.14, .2, .9, 0, .85, 0), 0xc7ccd2), mesh(cyl(.42, .42, .9, .55, .75, -.55, 14), 0x2a7fb8, {metalness:.3, roughness:.35}))), h = new T.Group(); h.position.y = 1.4;
      h.add(mesh(ball(.27, 0, 0, 0), 0xd23b2f), mesh(cyl(.16, .1, 1.1, 0, 0, 0, 12).rotateX(Math.PI/2).translate(0, .04, .72), 0xd23b2f), mesh(cyl(.13, .13, .16, 0, 0, 0, 12).rotateX(Math.PI/2).translate(0, .04, 1.3), 0xe8c050, {metalness:.7, roughness:.3})); g.add(h); return {g, h, tip: [0, 0, 1.3]}; },
    post(){ const g = bags(grp(box2(3.4, .16, 3.4, 0, .08, 0, 0x7d7566), box2(1.5, 1.1, 1.5, 0, .7, 0, 0x4c5a3c), box2(1.9, .16, 1.9, 0, 1.36, 0, 0x8a5a34), mesh(cyl(.05, .07, 5.6, -.95, 2.8, -.95), 0xc7ccd2)), 1.65, 14), h = new T.Group(); h.position.y = 1.85; for(const [x, z] of [[-.8, .8], [.8, .8], [.8, -.8]]) g.add(mesh(cyl(.06, .06, .8, x, 1.8, z), 0x6b4a2e));
      h.add(box2(.42, .34, .6, 0, 0, 0, 0x59636f), mesh(cyl(.06, .06, 1, 0, 0, 0).rotateX(Math.PI/2).translate(0, .03, .7), 0x1c1f24)); const flag = mesh(new T.PlaneGeometry(1.7, 1, 8, 1).translate(.85, 0, 0), 0x2fd08a, {side:T.DoubleSide, emissive:0x0c5a38}); flag.position.set(-.95, 5.05, -.95); const e = new T.Mesh(ball(.12, -.95, 5.65, -.95), glowM(0x7dffc0)); g.add(h, flag, e); return {g, h, flag, tip:[0, 0, 1.2]}; },
    lamp(){ const g = grp(box2(1.2, .3, 1.2, 0, .15, 0, 0x59636f), mesh(cyl(.09, .15, 5, 0, 2.7, 0, 8), 0x8b9199, {metalness:.5, roughness:.4}), box2(1.7, .12, .12, 0, 5, 0, 0x59636f), box2(.12, .12, 1.7, 0, 5, 0, 0x59636f)); const m = glowM(0xfff0b8); for(const [x, z] of [[-.75, 0], [.75, 0], [0, -.75], [0, .75]]){ g.add(box2(.42, .34, .42, x, 5.2, z, 0x2b2f36), new T.Mesh(box(.32, .08, .32, x, 5, z), m)); } return {g}; },
    lure(){ const g = grp(box2(1.3, .5, 1.3, 0, .25, 0, 0x3a4351), box2(.9, .8, .7, 0, .85, 0, 0xd9482b), mesh(cyl(.09, .12, 3.4, 0, 2.2, 0, 8), 0x8b9199)), m = glowM(0xff9a4a); for(let i=0;i<4;i++){ const h = grp(mesh(cyl(.42, .12, .6, 0, 0, 0, 12).rotateX(Math.PI/2).translate(0, 0, .5), 0xf0e6cf)); h.add(new T.Mesh(cyl(.2, .2, .05, 0, 0, 0, 10).rotateX(Math.PI/2).translate(0, 0, .82), m)); h.position.y = 3.6; h.rotation.y = i*Math.PI/2; g.add(h); } return {g}; },
    clinic(){ const g = grp(box2(3.6, .14, 3.6, 0, .07, 0, 0x8b9199), box2(2.9, 1.9, 2.3, 0, 1, -.5, 0xf0f2ee), box2(3.2, .2, 2.7, 0, 2.02, -.45, 0x2f8f6a), box2(.9, 1.4, .08, -.7, .85, .68, 0x2b3a44)); const m = glowM(0x3dffa0); g.add(new T.Mesh(box(.75, .24, .08, .7, 1.35, .7), m), new T.Mesh(box(.24, .75, .08, .7, 1.35, .7), m)); for(let i=0;i<3;i++) g.add(box2(.6, .45, .5, -1.2 + i*.75, .36, 1.3, [0xe8a21c, 0x4a6a8a, 0xb0563a][i])); return {g}; },
    lab(){ const g = grp(box2(3.7, .2, 3.7, 0, .1, 0, 0x5d6672), mesh(cyl(1.35, 1.45, 1.3, -.2, .8, -.2, 18), 0xe9ecef), mesh(new T.SphereGeometry(1.35, 20, 10, 0, 6.3, 0, 1.57).translate(-.2, 1.45, -.2), 0x9fd0f0, {metalness:.3, roughness:.15}), mesh(cyl(.06, .06, 2.6, 1.4, 1.3, 1.3), 0xc7ccd2)); for(let i=0;i<8;i++){ const a = i*.785; g.add(new T.Mesh(box(.3, .3, .1, 0, 0, 0).rotateY(-a + 1.5708).translate(-.2 + Math.cos(a)*1.42, .95, -.2 + Math.sin(a)*1.42), glowM(0x7ff0ff))); } const e = new T.Mesh(ball(.16, 1.4, 2.7, 1.3), glowM(0x7ff0ff)); g.add(e); const dish = mesh(new T.SphereGeometry(.55, 14, 6, 0, 6.3, 0, .9).rotateX(2.3), 0xf4f4ef, {side:T.DoubleSide}); dish.position.set(1.4, 2.3, 1.3); g.add(dish); return {g, dish}; },
    gun(){ const g = bags(grp(mesh(cyl(.55, .75, .35, 0, .18, 0, 8), 0x3a4351), mesh(cyl(.16, .22, .8, 0, .7, 0), 0x59636f))), h = new T.Group(); h.position.y = 1.25;
      h.add(mesh(box(.6, .42, .75, 0, 0, 0), 0xe8a21c), mesh(cyl(.045, .045, .9, 0, 0, 0).rotateX(Math.PI/2).translate(-.12, 0, .75), 0x1c1f24), mesh(cyl(.045, .045, .9, 0, 0, 0).rotateX(Math.PI/2).translate(.12, 0, .75), 0x1c1f24), mesh(box(.3, .3, .4, .45, -.05, -.05), 0x4c5a3c));
      const e = new T.Mesh(ball(.06, 0, .27, .3), glowM(0x35ff7a)); h.add(e); g.add(h); return {g, h, tip: [0, 0, 1.25]}; },
    tesla(){ const g = grp(mesh(cyl(.6, .8, .4, 0, .2, 0, 8), 0x2e3a4c)); for(let i=0;i<5;i++) g.add(mesh(new T.TorusGeometry(.34 - i*.045, .055, 6, 16).rotateX(Math.PI/2).translate(0, .65 + i*.3, 0), 0xb87333, {metalness: .8, roughness: .3}));
      g.add(mesh(cyl(.1, .16, 1.9, 0, 1.2, 0), 0x59636f)); const e = new T.Mesh(ball(.3, 0, 2.35, 0), glowM(0x8fd8ff)); g.add(e); bags(g, 1.05); return {g, orb: e, tip: [0, 2.35, 0]}; },
    mortar(){ const g = grp(mesh(cyl(.85, .95, .3, 0, .15, 0, 10), 0x3d4a35)), h = new T.Group(); h.position.y = .45; h.add(mesh(cyl(.2, .26, 1.4, 0, .6, 0, 12).rotateX(.5), 0x55663f), mesh(cyl(.24, .24, .12, 0, 1.25, 0, 12).rotateX(.5), 0x1c1f24)); g.add(h); for(let i=0;i<3;i++) g.add(mesh(cyl(.09, .09, .4, -.75 + i*.25, .5, -.6), 0xc9a13b)); bags(g, 1.12); return {g, h, tip: [0, 1.6, .7]}; },
    tent(){ const g = new T.Group(); g.add(mesh(box(3.7, .16, 3.7, 0, .08, 0), 0x9a9384)); for(const z of [-.9, .9]) g.add(mesh(new T.CylinderGeometry(1, 1, 3.3, 3, 1).rotateZ(Math.PI/2).rotateX(Math.PI/2*0 - Math.PI/6*0).scale(1, 1.25, .92).rotateX(-Math.PI/2).translate(0, .72, z), z < 0 ? 0xe8641c : 0xf0e6cf)); return {g}; },
    lumber(){ const g = grp(mesh(box(2.4, 1.7, 2.6, -.5, .85, -.4), 0x8a5a34), mesh(new T.ConeGeometry(2.2, 1.1, 4, 1).rotateY(Math.PI/4).translate(-.5, 2.2, -.4), 0x3f7a4a)); for(let i=0;i<6;i++) g.add(mesh(cyl(.2, .2, 2.2, 0, 0, 0).rotateX(Math.PI/2).translate(1.05 + (i % 3)*.36 - (i > 2)*-.18, .25 + (i > 2)*.34, .5), 0xb58450)); return {g}; },
    scrap(){ const g = grp(mesh(box(3.6, .2, 3.6, 0, .1, 0), 0x6b7078), mesh(cyl(.16, .2, 3.4, -1.1, 1.7, -1.1), 0xffc02e), mesh(box(2.8, .2, .26, .1, 3.4, -1.1), 0xffc02e), mesh(cyl(.03, .03, 1.4, 1.3, 2.7, -1.1), 0x22252b), mesh(box(.8, .3, .8, 1.3, 1.95, -1.1), 0x2b2f36)); for(let i=0;i<4;i++) g.add(mesh(box(1.3, .45, .9, .7, .42 + i*.42, .8).rotateY((i % 2)*.1), [0x8f1f1f, 0x26476e, 0xd9dde1, 0x50585f][i])); return {g}; },
    farm(){ const g = grp(mesh(box(3.8, .25, 3.8, 0, .12, 0), 0x6b4a2e)), gl = new T.MeshStandardMaterial({color: 0xbfe8ff, transparent: true, opacity: .38, roughness: .1}); for(let i=-1;i<=1;i++) for(let j=-2;j<=2;j++) g.add(mesh(ball(.28, i*1.1, .5, j*.75, 1, 1.2, 1, 6), j % 2 ? 0x58b13c : 0x8fce3f)); const d = new T.Mesh(new T.CylinderGeometry(1.85, 1.85, 3.8, 14, 1, true, -Math.PI/2, Math.PI).rotateX(-Math.PI/2).translate(0, .2, 0), gl); g.add(d); return {g}; },
    solar(){ const g = new T.Group(); for(const x of [-.95, .95]){ const p = mesh(box(1.7, .1, 2.9, 0, 0, 0), 0x17386e, {metalness: .5, roughness: .25}); p.position.set(x, 1.25, 0); p.rotation.x = .5; g.add(p, mesh(cyl(.08, .08, 1.2, x, .6, 0), 0x9aa3ad)); for(const k of [-.7, 0, .7]){ const l = mesh(box(1.7, .02, .05, 0, .07, k*1.3), 0xb8d4ff); p.add(l); } } return {g}; },
    barrack(){ const g = grp(mesh(box(5.2, 2.2, 3.6, 0, 1.1, -.7), 0x4c5a3c), mesh(new T.CylinderGeometry(1.85, 1.85, 5.3, 14, 1, false, 0, Math.PI).rotateZ(Math.PI/2).translate(0, 2.2, -.7).scale(1, 1, 1), 0x5d6e49), mesh(box(1.2, 1.7, .1, 0, .85, 1.15), 0x22252b), mesh(cyl(.05, .05, 4.4, 2.3, 2.2, 1.9), 0xc7ccd2), mesh(box(1.2, .7, .04, 1.7, 4, 1.9), 0xe8641c)); for(let i=0;i<7;i++) g.add(mesh(ball(.36, -2.5 + i*.55, .2, 2.4, 1.2, .6, .8, 7), 0xa89468)); return {g}; },
    mine(){ const g = grp(mesh(cyl(.38, .45, .14, 0, .07, 0, 14), 0x47503a)), e = new T.Mesh(ball(.07, 0, .17, 0), glowM(0xff3a2a)); g.add(e); return {g, orb: e}; },
  };
  // 벽: 칸마다 기둥 하나, 이웃 칸과는 판자로 이어진다
  const plank = S.canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#e9e9e9'; c.fillRect(0, 0, w, h); for(let i=0;i<340;i++){ c.fillStyle = `rgba(${Math.random() < .5 ? '40,30,20' : '255,255,255'},${Math.random()*.16})`; c.fillRect(Math.random()*w, Math.random()*h, 10 + Math.random()*46, 1 + Math.random()*2); } c.fillStyle = 'rgba(25,18,12,.75)'; for(const x of [10, 116]) for(const y of [14, 64, 112]){ c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fill(); } });
  const wm = () => new T.MeshStandardMaterial({roughness: .75, map: plank}), wallPost = new T.InstancedMesh(S.mergeAll([box(.62, 1.9, .62, 0, .95, 0), new T.ConeGeometry(.42, .75, 4).rotateY(Math.PI/4).translate(0, 2.27, 0)]), wm(), 900);
  const wallLink = new T.InstancedMesh(S.mergeAll([box(2, .46, .3, 0, .3, 0), box(2, .46, .26, 0, .85, .03), box(2, .46, .3, 0, 1.4, 0), box(2, 1.4, .1, 0, .8, 0), new T.ConeGeometry(.13, .6, 4).rotateX(1.1).translate(-.45, 1.25, .38), new T.ConeGeometry(.13, .6, 4).rotateX(-1.1).translate(.45, 1.25, -.38)]), wm(), 1800);
  for(const w of [wallPost, wallLink]){ w.instanceColor = new T.InstancedBufferAttribute(new Float32Array(w.count*3), 3); w.count = 0; w.castShadow = w.receiveShadow = true; w.frustumCulled = false; scene.add(w); }
  const coreModel = () => {
    const g = new T.Group();
    for(const [x, z, r, c] of [[-2.1, -1.6, 0, 0x2f6fb0], [2.1, -1.6, 0, 0xe8641c], [0, -1.6, 0, 0xe9ecef]]){ const m = mesh(box(2, 2.4, 4.4, 0, 1.2, 0), c); m.position.set(x, 0, z); m.rotation.y = r; g.add(m); for(let i=-4;i<=4;i++){ const q = mesh(box(.06, 2.2, .06, x + i*.22, 1.2, .62), c); g.add(q); } }
    g.add(mesh(new T.ConeGeometry(3.6, 1.5, 4, 1).rotateY(Math.PI/4).scale(1, 1, .8).translate(0, 4.4, 1.6), 0xf4f4ef));
    for(const [x, z] of [[-2.4, -.3], [2.4, -.3], [-2.4, 3.6], [2.4, 3.6]]) g.add(mesh(cyl(.05, .05, 3.7, x, 1.85, z), 0x9aa3ad));
    for(let i=0;i<14;i++){ const a = -.35 + i/13*3.84, r = 4.7; const b = mesh(ball(.42, 0, 0, 0, 1.25, .55, .8, 8), 0xa89468); b.position.set(Math.cos(a)*r, .22 + (i % 2)*.36, Math.sin(a)*r); b.rotation.y = -a + Math.PI/2; if(Math.abs(a - Math.PI/2) > .4) g.add(b); }
    const mast = mesh(cyl(.07, .1, 9, 0, 4.5, -2), 0xc7ccd2); g.add(mast);
    const bea = new T.Mesh(ball(.34, 0, 9.2, -2), glowM(0x3dffa0)); g.add(bea);
    const sign = new T.Mesh(new T.PlaneGeometry(4.4, .95), new T.MeshBasicMaterial({map: S.canvasTex(512, 112, (c, w, h) => { c.fillStyle = '#0d5b38'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 66px "Noto Sans KR",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('송도 대피소 SHELTER', w/2, h/2 + 4, w - 30); }), side: T.DoubleSide}));
    sign.position.set(0, 3.15, 3.65); g.add(sign); scene.add(g); return {g, bea};
  };
  /* ---------- 새 적의 장비: 방패, 배달통, 확성기 ---------- */
  const gear = (geos, cap) => { const im = new T.InstancedMesh(S.mergeAll(geos.map(([g, c]) => { const n = g.attributes.position.count, a = new Float32Array(n*3), k = new T.Color(c); for(let i=0;i<n;i++) a.set([k.r, k.g, k.b], i*3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; })), new T.MeshStandardMaterial({vertexColors: true, roughness: .6}), cap); im.count = 0; im.castShadow = true; im.frustumCulled = false; scene.add(im); return im; };
  const gears = {
    shield: gear([[box(.82, 1.25, .06, 0, 1.02, .52), 0x2f3d52], [box(.6, .2, .07, 0, 1.36, .53), 0x9fd0f0], [box(.7, .14, .07, 0, .78, .53), 0xffd34d]], 160),
    moto: gear([[box(.5, .46, .4, 0, 1.28, -.32), 0x2ac1bc], [box(.52, .1, .42, 0, 1.4, -.32), 0xffffff], [ball(.17, 0, 1.69, 0), 0x2ac1bc], [box(.2, .08, .06, 0, 1.68, .15), 0x101418]], 160),
    lead: gear([[new T.ConeGeometry(.2, .42, 12, 1).rotateX(-Math.PI/2).translate(.2, 1.55, .5), 0xff5a3a], [cyl(.02, .02, 1.5, -.22, 1.9, -.12), 0xc7ccd2], [box(.5, .32, .03, -.47, 2.45, -.12), 0xff3a2a]], 60)};
  /* ---------- 바닥 흔적(피, 그을음)과 밤의 빛 웅덩이 ---------- */
  const splat = S.canvasTex(128, 128, (c, w) => { c.clearRect(0, 0, w, w); for(let i=0;i<46;i++){ const a = Math.random()*6.283, r = Math.pow(Math.random(), 1.5)*50, q = (1 - r/62)*rnd(5, 17); const g = c.createRadialGradient(64 + Math.cos(a)*r, 64 + Math.sin(a)*r, 0, 64 + Math.cos(a)*r, 64 + Math.sin(a)*r, q); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.65, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(64 + Math.cos(a)*r, 64 + Math.sin(a)*r, q, 0, 7); c.fill(); } });
  const flat = (cap, m) => { const im = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI/2), m, cap); im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap*3), 3); im.count = 0; im.frustumCulled = false; scene.add(im); return im; };
  const DN = 420, dec = flat(DN, new T.MeshLambertMaterial({map: splat, transparent: true, opacity: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4})); dec.renderOrder = 1; dec.receiveShadow = true; let di = 0;
  const decal = (x, y, z, r, c) => { dummy.position.set(x, y + .07, z); dummy.rotation.set(0, rnd(0, 6.28), 0); dummy.scale.set(r*2, 1, r*2*rnd(.75, 1.1)); dummy.updateMatrix(); const i = di++ % DN; dec.setMatrixAt(i, dummy.matrix); dec.setColorAt(i, col.set(c)); dec.count = Math.min(DN, di); dec.instanceMatrix.needsUpdate = dec.instanceColor.needsUpdate = true; };
  // 바닥색에 곱해서 더한다: 겹쳐도 하얗게 날아가지 않고 진짜 불빛처럼 보인다
  const pool = flat(260, new T.MeshBasicMaterial({map: S.NIGHT.glow, transparent: true, premultipliedAlpha: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.DstColorFactor, blendDst: T.OneFactor, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6})); pool.renderOrder = 2;
  const pools = {begin(){ pool.count = 0; }, add(x, y, z, r, c, k){ const i = pool.count; if(i >= 260 || k < .01) return; dummy.position.set(x, y + .16, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(r*2, 1, r*2); dummy.updateMatrix(); pool.setMatrixAt(i, dummy.matrix); pool.setColorAt(i, col.set(c).multiplyScalar(k)); pool.count++; }, end(){ pool.instanceMatrix.needsUpdate = pool.instanceColor.needsUpdate = true; }};
  /* ---------- 비 ---------- */
  const RN = 1500, rp = new Float32Array(RN*6), rs = Array.from({length: RN}, () => [rnd(-1, 1), Math.random(), rnd(-1, 1), rnd(.8, 1.2)]), rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(rp, 3).setUsage(T.DynamicDrawUsage));
  const rainM = new T.LineSegments(rg, new T.LineBasicMaterial({color: 0xa9c8ff, transparent: true, opacity: 0, depthWrite: false, fog: false})); rainM.frustumCulled = false; rainM.visible = false; scene.add(rainM);
  const rain = (k, x, z, d, dt, H) => { rainM.visible = k > .02; if(!rainM.visible) return; rainM.material.opacity = k*.42; const w = d*.95, h = d*.85; for(let i=0;i<RN;i++){ const q = rs[i]; q[1] -= dt*q[3]*58/h; if(q[1] < 0){ q[1] += 1; q[0] = rnd(-1, 1); q[2] = rnd(-1, 1); } const X = x + q[0]*w, Y = q[1]*h, Z = z + q[2]*w; rp.set([X, Y, Z, X + .25, Y + 1.5*q[3] + d*.008, Z + .12], i*6); } rg.attributes.position.needsUpdate = true; if(dt) for(let i=0;i<5*k;i++){ const X = x + rnd(-w, w)*.7, Z = z + rnd(-w, w)*.7; FXp.glow(X, H(X, Z) + .15, Z, 0x5a78a8, .3, .16, 0, 0, 0, 0, .5); } };
  /* ---------- 보급 상자 ---------- */
  const crate = () => { const g = grp(mesh(box(1.7, 1.3, 1.7, 0, .65, 0), 0x6a7a3c), mesh(box(1.76, .16, 1.76, 0, .65, 0), 0xffd34d), mesh(box(.2, 1.34, 1.76, 0, .66, 0), 0x3d4a25)), c = new T.Group(); c.add(mesh(new T.SphereGeometry(3, 16, 7, 0, 6.3, 0, 1.25).scale(1, .75, 1).translate(0, 3.6, 0), 0xff7a3a, {side: T.DoubleSide})); for(let i=0;i<6;i++){ const a = i*1.047, l = mesh(cyl(.02, .02, 4.4, 0, 0, 0, 4), 0xe9ecef); l.position.set(Math.cos(a)*1.4, 2.7, Math.sin(a)*1.4); l.lookAt(Math.cos(a)*2.8, 4.6, Math.sin(a)*2.8); l.rotateX(Math.PI/2); c.add(l); } g.add(c); scene.add(g); return {g, c}; };
  // 레벨과 특화를 알려 주는 발광 고리
  const trim = (m, lv, spec) => { if(m.trim) m.g.remove(m.trim); const t = m.trim = new T.Group(), c = spec ? (spec === 1 ? 0xff7a2a : 0x6ad0ff) : 0xffd34d; for(let i=1;i<lv;i++) t.add(new T.Mesh(new T.TorusGeometry(.62 - i*.06, .045, 6, 22).rotateX(Math.PI/2).translate(0, .42 + i*.17, 0), glowM(c))); m.g.add(t); };
  // 좀비 소굴: 점령하지 않은 구역의 한가운데
  const nest = () => { const g = new T.Group(), R = k => Math.abs(Math.sin(k*127.1)); for(let i=0;i<13;i++){ const a = i*2.4, q = .3 + R(i)*1.6, m = mesh(ball(.55 + R(i + 3)*.5, 0, 0, 0, 1.2, .8, 1, 8), i % 3 ? 0x3b2a2c : 0x54333a); m.position.set(Math.cos(a)*q, .25 + (1.9 - q)*.45, Math.sin(a)*q); g.add(m); } const gl = glowM(0xff4a30); for(let i=0;i<7;i++){ const a = i*.9 + .4, q = .9 + R(i + 9)*.8; g.add(new T.Mesh(ball(.13 + R(i)*.1, Math.cos(a)*q, .75 + R(i + 5)*.6, Math.sin(a)*q), gl)); }
    for(let i=0;i<5;i++){ const a = i*1.257, m = mesh(new T.ConeGeometry(.13, 1.7, 5).translate(0, .85, 0), 0x8a7a62); m.position.set(Math.cos(a)*1.9, 0, Math.sin(a)*1.9); m.rotation.set(Math.sin(a)*.5, 0, -Math.cos(a)*.5); g.add(m); } g.scale.setScalar(1.25); scene.add(g); return g; };
  // 후처리를 끈 화면에서 쓰는 영토 경계선
  const BC = 1800, bord = new T.InstancedMesh(new T.BoxGeometry(2.05, .14, .34), new T.MeshBasicMaterial({color:0x4dffb0}), BC); bord.count = 0; bord.frustumCulled = false; scene.add(bord);
  const border = (W, own) => { let n = 0; const N = W.N; for(let i=0;i<N*N-N && n<BC;i++) for(const [q, r] of [[1, Math.PI/2], [N, 0]]){ const j = i + q; if(n >= BC || own.has(W.zone[i]) === own.has(W.zone[j]) || W.blocked[i] && W.blocked[j]) continue; const x = (W.px(i) + W.px(j))/2, z = (W.pz(i) + W.pz(j))/2; dummy.position.set(x, W.height(x, z) + .1, z); dummy.rotation.set(0, r, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); bord.setMatrixAt(n++, dummy.matrix); } bord.count = n; bord.instanceMatrix.needsUpdate = true; };
  // 좀비가 걸어올 길을 보여 주는 화살표
  const AN = 420, arr = new T.InstancedMesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-.75, 0, -.5, 0, 0, .1, 0, 0, .8, -.75, 0, -.5, 0, 0, .8, -.75, 0, .2, .75, 0, -.5, 0, 0, .8, 0, 0, .1, .75, 0, -.5, .75, 0, .2, 0, 0, .8], 3)), new T.MeshBasicMaterial({transparent:true, opacity:.95, depthWrite:false, side:T.DoubleSide, fog:false}), AN); arr.instanceColor = new T.InstancedBufferAttribute(new Float32Array(AN*3), 3); arr.count = 0; arr.frustumCulled = false; arr.renderOrder = 3; scene.add(arr);
  const arrows = {begin(){ arr.count = 0; }, add(x, y, z, rot, s, c){ const i = arr.count; if(i >= AN) return; dummy.position.set(x, y + .35, z); dummy.rotation.set(0, rot, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); arr.setMatrixAt(i, dummy.matrix); arr.setColorAt(i, col.set(c)); arr.count++; }, end(){ arr.instanceMatrix.needsUpdate = arr.instanceColor.needsUpdate = true; }};
  const truck = () => { const g = new T.Group(), b = grp(mesh(box(1.7, .3, 4.2, 0, .55, 0), 0x2b2f36), mesh(box(1.7, 1.25, 1.2, 0, 1.25, 1.45), 0x2fae78), mesh(box(1.5, .5, .06, 0, 1.5, 2.07), 0x18242e), mesh(box(1.8, 1.5, 2.7, 0, 1.45, -.6), 0xf0e6cf), mesh(box(1.84, .22, 2.74, 0, 1.5, -.6), 0x2fae78)); for(const x of [-.8, .8]) for(const z of [-1.3, 1.35]) b.add(mesh(cyl(.38, .38, .3, 0, 0, 0, 12).rotateZ(Math.PI/2).translate(x, .4, z), 0x15171b)); b.scale.setScalar(1.15); g.add(b); g.visible = false; scene.add(g); return g; };
  const banner = () => { const g = grp(mesh(cyl(.05, .05, 4.3, 0, 2.15, 0, 6), 0xe9ecef)), f = mesh(new T.PlaneGeometry(1.5, .95, 8, 1).translate(.77, 0, 0), 0xffc83a, {side:T.DoubleSide, emissive:0x6a4a08}); f.position.y = 3.75; g.add(f); g.visible = false; scene.add(g); return {g, f}; };
  return {truck, banner, arrows, nest, border, bord, gears, decal, clearDecals(){ di = 0; dec.count = 0; }, pools, rain, crate, trim, zMesh, iA, ZMAX, hMesh, hA, hMax, wallPost, wallLink, FX: FXp, tracer, bolt, build, coreModel, dummy, col,
    step(dt, cam, H){ stepPool(glow, dt, cam, H); stepPool(smoke, dt, cam, H); stepPool(debris, dt, cam, H); stepTr(dt); }};
};
