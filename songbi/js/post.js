/* 후처리: 빛 번짐(블룸), 구석 음영(AO), 색 보정, 비네트.  WebGL2 가 없거나 그래픽 '낮음'이면 쓰지 않는다 */
SB.Post = function(S, high){
  const T = THREE, R = S.renderer; if(!R.capabilities.isWebGL2) return null;
  const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, Object.assign({type:T.HalfFloatType, depthBuffer:false, minFilter:T.LinearFilter, magFilter:T.LinearFilter}, o));
  const main = rt({depthBuffer:true, samples:4, encoding:T.sRGBEncoding}); main.isXRRenderTarget = true;      // r147: 이 표시가 있어야 화면에 직접 그릴 때와 같은 sRGB 색으로 저장된다
  main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); main.depthTexture.minFilter = main.depthTexture.magFilter = T.NearestFilter;
  const b1 = rt(), b2 = rt(), c1 = rt(), c2 = rt(), a1 = rt(), a2 = rt();
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), sc = new T.Scene(); quad.frustumCulled = false; sc.add(quad);
  const V = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const M = (uniforms, f) => new T.ShaderMaterial({uniforms, vertexShader:V, fragmentShader:'varying vec2 u;\n' + f, depthTest:false, depthWrite:false, toneMapped:false});
  const v = x => ({value:x});
  const bright = M({t:v(null), thr:v(1), px:v(new T.Vector2())}, `uniform sampler2D t; uniform float thr; uniform vec2 px;
    void main(){ vec3 s = vec3(0.); for(int i=0;i<4;i++){ vec2 o = vec2(i < 2 ? -1. : 1., (i == 0 || i == 2) ? -1. : 1.)*px; s += min(texture2D(t, u + o).rgb, vec3(3.)); } s *= .25;
      float m = max(s.r, max(s.g, s.b)); gl_FragColor = vec4(s*smoothstep(thr, thr + .35, m), 1.); }`);
  const blur = M({t:v(null), d:v(new T.Vector2())}, `uniform sampler2D t; uniform vec2 d;
    void main(){ vec3 s = texture2D(t, u).rgb*.227; s += (texture2D(t, u + d*1.385).rgb + texture2D(t, u - d*1.385).rgb)*.316; s += (texture2D(t, u + d*3.231).rgb + texture2D(t, u - d*3.231).rgb)*.0703; gl_FragColor = vec4(s, 1.); }`);
  // 깊이값 d → 거리 w = far*near/(far - d*(far - near))
  const N = high ? 14 : 8, ao = M({d:v(null), far:v(1), nr:v(1), k:v(new T.Vector2()), px:v(new T.Vector2())}, `uniform sampler2D d; uniform float far, nr; uniform vec2 k, px;
    vec3 P(vec2 q){ q = (floor(q/px + .25) + .5)*px; float w = far*nr/(far - texture2D(d, q).r*(far - nr)); return vec3((q*2. - 1.)*k*w, -w); }
    void main(){ vec3 p = P(u); if(-p.z > 900.){ gl_FragColor = vec4(1.); return; }
      vec3 a = P(u + vec2(px.x, 0.)) - p, a_ = p - P(u - vec2(px.x, 0.)), b = P(u + vec2(0., px.y)) - p, b_ = p - P(u - vec2(0., px.y));
      vec3 n = normalize(cross(abs(a.z) < abs(a_.z) ? a : a_, abs(b.z) < abs(b_.z) ? b : b_));
      float R = 2.4, rot = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))*6.2832, o = 0.;
      for(int i=0;i<${N};i++){ float f = (float(i) + .5)/${N}.; float an = rot + f*17.; vec2 q = u + vec2(cos(an), sin(an))*f*R/(-p.z)/k*.5; vec3 e = P(q) - p; float l = length(e); o += max(0., dot(n, e)/(l + .01) - .12)*smoothstep(R*1.6, R*.4, l); }
      gl_FragColor = vec4(vec3(clamp(1. - o/${N}.*2.1, 0., 1.)), 1.); }`);
  const ab = M({t:v(null), px:v(new T.Vector2())}, `uniform sampler2D t; uniform vec2 px; void main(){ float s = 0.; for(int x=0;x<4;x++) for(int y=0;y<4;y++) s += texture2D(t, u + (vec2(float(x), float(y)) - 1.5)*px).r; gl_FragColor = vec4(vec3(s/16.), 1.); }`);
  const fin = M({t:v(null), b:v(null), c:v(null), a:v(null), nt:v(0), bl:v(0), rain:v(0), hurt:v(0), tm:v(0), asp:v(1), d:v(null), far:v(1), nr:v(1), k:v(new T.Vector2()), cm:v(new T.Matrix4()), te:v(null), org:v(new T.Vector3()), ton:v(0), pul:v(0), ct:v(0), sky:v(0)}, `uniform sampler2D t, b, c, a, d, te; uniform float nt, bl, rain, hurt, tm, asp, far, nr, ton, pul, ct, sky;
    float H(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*4375.85); } float N2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(H(i), H(i + vec2(1., 0.)), f.x), mix(H(i + vec2(0., 1.)), H(i + 1.), f.x), f.y); } float F(vec2 p){ return N2(p)*.55 + N2(p*2.1 + 7.)*.3 + N2(p*4.3 + 3.)*.15; } uniform vec2 k; uniform vec3 org; uniform mat4 cm;
    float M(vec2 q){ return texture2D(te, q).r; }
    void main(){ vec3 s = texture2D(t, u).rgb; float l0 = dot(s, vec3(.3, .59, .11)); s *= mix(1., texture2D(a, u).r, 1. - smoothstep(.75, 1.1, l0));
      s += texture2D(b, u).rgb*mix(.3, .5, nt) + texture2D(c, u).rgb*mix(.22, .5, nt);
      s = mix(s, 1. - exp(-s*1.55), smoothstep(.65, 1.4, max(s.r, max(s.g, s.b))));                    // 밝은 곳은 부드럽게 눌러 준다
      float l = dot(s, vec3(.3, .59, .11)); s = mix(vec3(l), s, mix(1.2, 1.12, nt)*(1. - rain*.25)); s = mix(s, s*s*(3. - 2.*s), .3);
      s = mix(s, s*vec3(1.1, 1.06, .99) + vec3(.012, .016, .03)*(1. - l), 1. - nt); s = mix(s, s*vec3(.9, .98, 1.1) + vec3(.0, .006, .022)*(1. - l), nt); s = mix(s, vec3(l*1.12, l*.72, l*.68) + s*.35, bl*.3*nt);
      float w = far*nr/(far - texture2D(d, u).r*(far - nr));
      if(sky > 0. && w < 900.){ vec3 g = (cm*vec4((u*2. - 1.)*k*w, -w, 1.)).xyz; float cl = smoothstep(.46, .66, F(g.xz*.011 + vec2(ct*.016, ct*.009))); s *= 1. - cl*mix(.27, 0., max(nt, rain));
        float mi = smoothstep(.42, .8, F(g.xz*.028 - vec2(ct*.03, ct*.012)))*(1. - smoothstep(.5, 5.5, g.y))*max(nt, rain*.6); s = mix(s, mix(vec3(.42, .52, .68), vec3(.5, .24, .26), bl), mi*.26); }
      if(ton > 0. && w < 900.){ vec3 p = (cm*vec4((u*2. - 1.)*k*w, -w, 1.)).xyz; vec2 q = (p.xz - org.xy)/org.z; float e = 1./320., m = M(q), hi = texture2D(te, q).g; vec2 gr = vec2(M(q + vec2(e, 0.)) - M(q - vec2(e, 0.)), M(q + vec2(0., e)) - M(q - vec2(0., e)))/4.;
        float o = (1. - smoothstep(.3, .7, m))*ton, g2 = dot(s, vec3(.3, .59, .11)); s = mix(s, mix(vec3(g2), s, .45)*mix(vec3(.74, .69, .77), vec3(.76, .7, .84), nt), o*(1. - hi*.75)); s += vec3(.16, .1, .02)*hi*(.6 + .4*pul)*ton;
        float dl = abs(m - .5)/max(length(gr), .02), gd = 1. - smoothstep(1.6, 3.2, p.y), lw = clamp(w*.004, .16, .55); s = mix(s, vec3(.34, 1., .7), (smoothstep(lw + .14, lw, dl)*.85 + smoothstep(3.2, 0., dl)*.16)*gd*ton*step(.02, length(gr))); }
      vec2 q = (u - .5)*vec2(min(asp, 1.6)/1.6, 1.); float vg = smoothstep(.3, .85, length(q)*1.25); s *= 1. - vg*mix(.3, .5, nt); s += vec3(.5, .03, .02)*vg*hurt;
      s += (fract(sin(dot(gl_FragCoord.xy + tm, vec2(12.9898, 78.233)))*43758.5453) - .5)*.014; gl_FragColor = vec4(s, 1.); }`);
  const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(sc, cam); };
  let w = 0, h = 0;
  return {
    size(){ const s = R.getDrawingBufferSize(new T.Vector2()); if(s.x === w && s.y === h) return; w = s.x; h = s.y; const q = (t, k) => t.setSize(Math.max(2, w/k | 0), Math.max(2, h/k | 0)); main.setSize(w, h); q(a1, 2); q(a2, 2); q(b1, 4); q(b2, 4); q(c1, 12); q(c2, 12); },
    render(o){
      const C = S.camera, sh = R.shadowMap.autoUpdate; R.setRenderTarget(main); R.render(S.scene, C); R.shadowMap.autoUpdate = false;
      const ty = Math.tan(C.fov*Math.PI/360); ao.uniforms.d.value = main.depthTexture; ao.uniforms.far.value = C.far; ao.uniforms.nr.value = C.near; ao.uniforms.k.value.set(ty*C.aspect, ty); ao.uniforms.px.value.set(1/w, 1/h); pass(ao, a1); ab.uniforms.t.value = a1.texture; ab.uniforms.px.value.set(1/a1.width, 1/a1.height); pass(ab, a2);
      bright.uniforms.t.value = main.texture; bright.uniforms.thr.value = 1.02 - .14*o.nt; bright.uniforms.px.value.set(1/w, 1/h); pass(bright, b1);
      const bl = (s, d, x, y) => { blur.uniforms.t.value = s.texture; blur.uniforms.d.value.set(x/s.width, y/s.height); pass(blur, d); }; bl(b1, b2, 1, 0); bl(b2, b1, 0, 1); bl(b1, c1, 1, 0); bl(c1, c2, 0, 1); bl(c2, c1, 1.6, 0); bl(c1, c2, 0, 1.6);
      const f = fin.uniforms; f.t.value = main.texture; f.b.value = b1.texture; f.c.value = c2.texture; f.a.value = a2.texture; f.nt.value = o.nt; f.bl.value = o.blood; f.rain.value = o.rain; f.hurt.value = o.hurt; f.tm.value = performance.now() % 1000; f.asp.value = w/h; f.d.value = main.depthTexture; f.far.value = C.far; f.nr.value = C.near; f.k.value.set(ty*C.aspect, ty); f.cm.value.copy(C.matrixWorld); f.ton.value = o.terr ? 1 : 0; f.pul.value = Math.sin(performance.now()/260); f.ct.value = performance.now()/1000 % 9000; f.sky.value = o.sky ? 1 : 0; if(o.terr){ f.te.value = o.terr.tex; f.org.value.set(o.terr.X0, o.terr.Z0, o.terr.size); } pass(fin, null);
      R.shadowMap.autoUpdate = sh; },
  };
};
