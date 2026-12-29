/* 사운드: 파일 없이 WebAudio 로 합성한다.  효과음(방향, 거리, 울림) + 곡 다섯 개 + 환경음 */
SB.Audio = (() => {
  let ac = null, N = null, muted = false, last = {}, cur = null, pv = 1, posn = null, recent = [], timer = 0;
  const vols = {mus:.7, sfx:.8}; try { Object.assign(vols, JSON.parse(localStorage.getItem('songbi_vol')) || {}); } catch(e){}
  const rnd = (a, b) => a + Math.random()*(b - a), hz = m => 440*Math.pow(2, (m - 69)/12);
  /* ---------- 연결: 효과음과 음악을 따로 조절하고, 함께 쓰는 울림을 둔다 ---------- */
  const graph = c => {
    const G = v => { const g = c.createGain(); g.gain.value = v; return g; }, n = {};
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18; comp.connect(c.destination);
    n.master = G(muted ? 0 : .72); n.master.connect(comp);
    n.sfxV = G(vols.sfx); n.sfxV.connect(n.master); n.sfx = G(1); n.sfx.connect(n.sfxV);
    n.musV = G(vols.mus*.62); n.musV.connect(n.master); n.duck = G(1); n.duck.connect(n.musV);
    n.lp = c.createBiquadFilter(); n.lp.type = 'lowpass'; n.lp.frequency.value = 17000; n.lp.connect(n.duck); n.mus = G(1); n.mus.connect(n.lp);
    const L = c.sampleRate*2.2 | 0, ir = c.createBuffer(2, L, c.sampleRate); for(let k=0;k<2;k++){ const d = ir.getChannelData(k); let y = 0; for(let i=0;i<L;i++){ const u = i/L; y += ((Math.random()*2 - 1) - y)*(.75 - u*.55); d[i] = y*Math.pow(1 - u, 2.6)*.55; } }
    const mk = to => { const r = c.createConvolver(); r.buffer = ir; r.connect(to); const s = G(1); s.connect(r); return s; }; n.revS = mk(n.sfxV); n.revM = mk(n.lp);
    n.noise = c.createBuffer(1, c.sampleRate*2, c.sampleRate); const d = n.noise.getChannelData(0); for(let i=0;i<d.length;i++) d[i] = Math.random()*2 - 1;
    const bed = (type, f, q) => { const s = c.createBufferSource(); s.buffer = n.noise; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = G(0); s.connect(b); b.connect(g); g.connect(n.sfxV); s.start(0, Math.random()); return {g:g.gain, f:b.frequency}; };
    n.wind = bed('bandpass', 380, .7); n.rain = bed('highpass', 2600, .3); return n; };
  const init = () => { if(ac){ ac.resume?.(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){ return; } N = graph(ac); nextT = ac.currentTime + .1; timer = setInterval(sched, 60);
    document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume()); };
  /* ---------- 효과음 ---------- */
  const env = (v, t0, a, d, out) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(Math.max(.0002, v), t0 + a); g.gain.exponentialRampToValueAtTime(.0001, t0 + a + d); g.connect(out || cur || N.sfx); return g; };
  const nz = (v, d, f, type = 'lowpass', f2 = f, t = 0, q = .8) => { const t0 = ac.currentTime + t, s = ac.createBufferSource(); s.buffer = N.noise; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f*pv, t0); b.frequency.exponentialRampToValueAtTime(Math.max(30, f2*pv), t0 + d); s.connect(b); b.connect(env(v, t0, .002, d)); s.start(t0, Math.random()*1.5); s.stop(t0 + d + .05); };
  const tone = (type, f, f2, v, d, t = 0, a = .003, cut = 0) => { const t0 = ac.currentTime + t, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f*pv, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2*pv), t0 + d); let e = o; if(cut){ e = ac.createBiquadFilter(); e.type = 'lowpass'; e.frequency.value = cut; o.connect(e); } e.connect(env(v, t0, a, d)); o.start(t0); o.stop(t0 + a + d + .05); };
  const horn = (f, v, d, t = 0) => { tone('sawtooth', f, f, v, d, t, .05, 900); tone('sawtooth', f*1.006, f*1.006, v*.8, d, t, .06, 1300); tone('sine', f/2, f/2, v, d, t, .05); };
  const bell = (m, v, t = 0, d = .7) => { const f = hz(m); tone('sine', f, f, v, d, t); tone('sine', f*2.76, f*2.76, v*.25, d*.4, t); tone('triangle', f*2, f*2, v*.2, d*.6, t); };
  const FX = {
    turret: v => { nz(.34*v, .05, 5200, 'bandpass', 1700, 0, .6); nz(.2*v, .12, 900, 'lowpass', 200); tone('triangle', 210, 70, .26*v, .06); },
    rifle: v => { nz(.4*v, .07, 4200, 'bandpass', 1200, 0, .5); nz(.16*v, .22, 1300, 'lowpass', 250, .02); tone('triangle', 260, 60, .24*v, .07); },
    snipe: v => { nz(.75*v, .06, 7000, 'highpass', 2500); nz(.6*v, .5, 2600, 'lowpass', 130); tone('triangle', 320, 38, .5*v, .24); },
    zap: v => { for(let k=0;k<4;k++) nz(.3*v, .035, rnd(2500, 6500), 'bandpass', rnd(1500, 4000), k*.032, 3); tone('sawtooth', 900, 90, .16*v, .2, 0, .002, 3200); tone('square', 118, 112, .1*v, .22, 0, .002, 700); },
    flame: v => { nz(.3*v, .3, 520, 'bandpass', 1300, 0, .5); nz(.12*v, .24, 2600, 'highpass', 1800); },
    water: v => nz(.17*v, .24, 3000, 'bandpass', 1500, 0, .5),
    mortar: v => { tone('sine', 190, 42, .85*v, .24); nz(.4*v, .1, 1300, 'lowpass', 300); nz(.12*v, .5, 700, 'bandpass', 2200, .05, 2); },
    boom: v => { nz(.9*v, .06, 5000, 'lowpass', 900); nz(.95*v, .9, 1300, 'lowpass', 55); tone('sine', 120, 24, 1.05*v, .6); nz(.22*v, .7, 2600, 'bandpass', 700, .1, .5); duck(.45*v, .5); },
    thud: v => { tone('sine', 130, 52, .38*v, .11); nz(.26*v, .07, 750, 'lowpass', 220); },
    kill: v => { nz(.26*v, .13, 750, 'lowpass', 160); tone('sine', 150, 55, .2*v, .1); nz(.1*v, .1, 1900, 'bandpass', 700, .02, 2); },
    hurt: v => { tone('sawtooth', 250, 120, .26*v, .22, 0, .01, 1100); nz(.18*v, .1, 900); },
    groan: v => { const f = rnd(62, 115), d = rnd(.7, 1.3); tone('sawtooth', f, f*rnd(.65, 1.2), .22*v, d, 0, .18, rnd(380, 720)); tone('sawtooth', f*1.03, f*rnd(.6, 1.1), .14*v, d, .03, .2, 500); nz(.07*v, d, 620, 'bandpass', 340, 0, 2); },
    roar: v => { tone('sawtooth', 92, 40, .6*v, 1.9, 0, .12, 700); tone('sawtooth', 97, 37, .5*v, 1.9, 0, .15, 480); tone('sine', 55, 28, .6*v, 1.8, 0, .1); nz(.45*v, 1.7, 900, 'bandpass', 200, 0, .8); duck(.6, 1.4); },
    crash: v => { nz(.6*v, .3, 2600, 'bandpass', 420, 0, .6); tone('triangle', 140, 45, .4*v, .2); for(let k=0;k<4;k++) nz(.24*v, .06, rnd(700, 2400), 'bandpass', 500, .06 + k*rnd(.05, .09), 2); },
    chop: v => { nz(.3*v, .04, 1800, 'bandpass', 900, 0, 2); tone('triangle', 330, 150, .24*v, .06); },
    clank: v => { tone('triangle', 1480, 1440, .07*v, .22); tone('sine', 2310, 2290, .05*v, .16); nz(.16*v, .03, 4000, 'bandpass', 3000, 0, 2); },
    build: () => { for(const [t, k] of [[0, 1], [.11, .8], [.23, 1.05]]){ nz(.26*k, .05, 1500, 'bandpass', 700, t, 1.4); tone('triangle', 300*k, 140, .26, .07, t); } tone('sine', 392, 392, .08, .25, .3); },
    ui: () => { tone('sine', 880, 990, .09, .05); nz(.05, .02, 5000, 'highpass'); },
    no: () => { tone('triangle', 196, 185, .22, .12, 0, .003, 900); tone('triangle', 165, 150, .22, .18, .11, .003, 900); },
    pickup: () => [77, 81, 84, 89].forEach((m, i) => bell(m, .13, i*.06, .5)),
    rank: () => [72, 77, 81].forEach((m, i) => horn(hz(m), .09, i === 2 ? .5 : .14, i*.12)),
    flag: () => { [[65, 0, .18], [69, .16, .18], [72, .32, .18], [77, .48, .9]].forEach(([m, t, d]) => { horn(hz(m), .13, d, t); }); [69, 72].forEach(m => horn(hz(m), .08, .9, .48)); tone('sine', 110, 45, .7, .3, .48); nz(.25, .9, 6000, 'highpass', 4000, .48); duck(.55, 1.4); },
    clear: () => { [[60, 0], [65, .14], [69, .28], [72, .42], [77, .56]].forEach(([m, t]) => { bell(m + 12, .13, t, .9); horn(hz(m), .06, .3, t); }); [65, 69, 72].forEach(m => horn(hz(m), .07, 1.3, .7)); duck(.6, 1.8); },
    lose: () => { [[62, 0], [60, .5], [58, 1], [57, 1.5]].forEach(([m, t]) => { horn(hz(m), .14, .6, t); horn(hz(m - 12), .14, .7, t); }); tone('sine', 73, 36, .7, 2.6, 2); },
    siren: () => { for(let k=0;k<2;k++){ tone('sawtooth', 330, 640, .12, .95, k*2, .25, 1500); tone('sawtooth', 640, 330, .12, .95, k*2 + 1, .05, 1500); } horn(73.4, .3, 1.8, .1); duck(.5, 2.5); },
    alarm: () => { for(let k=0;k<3;k++){ tone('square', 784, 784, .07, .09, k*.2, .003, 2400); tone('square', 587, 587, .07, .08, k*.2 + .1, .003, 2400); } duck(.35, .7); },
    raid: () => { horn(hz(50), .2, .35); horn(hz(50), .2, .35, .42); horn(hz(56), .2, 1, .84); },
    thunder: () => { nz(.5, .12, 5000, 'highpass', 1500); nz(.9, 2.4, 420, 'lowpass', 45, .06); tone('sine', 58, 26, .6, 1.8, .05); },
    heli: () => { for(let k=0;k<20;k++) nz(.32*(1 - Math.abs(k - 10)/11), .08, 420, 'lowpass', 110, k*.1); },
    drones: () => { [62, 65, 69, 74, 77].forEach((m, k) => { tone('sawtooth', hz(m)*.5, hz(m), .05, 1.9, k*.06, .5, 1800); bell(m + 12, .06, .5 + k*.12, 1); }); },
    rally: () => { [[69, 0], [69, .15], [74, .3]].forEach(([m, t], i) => { horn(hz(m), .14, i === 2 ? .9 : .12, t); horn(hz(m - 12), .1, i === 2 ? .9 : .12, t); }); for(let k=0;k<4;k++) tone('sine', 120, 45, .6, .16, k*.15); },
    fix: () => { [74, 77, 81, 86].forEach((m, i) => bell(m, .1, i*.05, .6)); nz(.1, .5, 2500, 'bandpass', 6000); },
  };
  const LOUD = {turret:1.9, rifle:1.8, zap:1.8, flame:1.7, water:1.8, kill:2, thud:1.8, chop:1.8, clank:1.8, ui:3, hurt:1.6, alarm:1.7, heli:2.5, crash:1.4};
  const CLEAN = {pickup:1, rank:1, flag:1, clear:1, lose:1, rally:1, fix:1, drones:1, raid:1, ui:1, no:1, alarm:1, siren:1};
  const duck = (k, d) => { const g = N.duck.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(1 - Math.min(.7, k), t, .02); g.setTargetAtTime(1, t + d*.4, d*.4 + .05); };
  const fire1 = (n, v, p) => { const o = ac.createGain(); let e = o; pv = CLEAN[n] ? 1 : rnd(.92, 1.09); if(p){ const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1100 + 15000*Math.pow(Math.min(1, v), 1.4); o.connect(f); e = f; if(ac.createStereoPanner){ const q = ac.createStereoPanner(); q.pan.value = p.pan; e.connect(q); e = q; } }
    e.connect(N.sfx); const s = ac.createGain(); s.gain.value = p ? .1 + .22*(1 - Math.min(1, v)) : .14; e.connect(s); s.connect(N.revS); o.gain.value = LOUD[n] || 1; cur = o; try { FX[n](v); } finally { cur = null; pv = 1; } };
  const play = (n, v = 1, gap = .03) => { const p = posn; posn = null; if(!ac || muted || ac.state !== 'running' || !FX[n]) return; const t = ac.currentTime; if(t - (last[n] ?? -9) < gap || v <= .02) return; recent = recent.filter(q => t - q < .1); if(p && recent.length > 9) return; recent.push(t); last[n] = t; fire1(n, v, p); };
  /* ---------- 악기 ---------- */
  const out = (e, bus, send, pan) => { if(pan && ac.createStereoPanner){ const p = ac.createStereoPanner(); p.pan.value = pan; e.connect(p); e = p; } e.connect(bus); if(send){ const s = ac.createGain(); s.gain.value = send; e.connect(s); s.connect(N.revM); } };
  const voice = (t, m, d, v, {w = ['sawtooth'], det = 0, a = .01, r = .15, s = .7, cut = 2000, cut2 = cut, ct = .2, q = .6, send = .2, pan = 0, vib = 0} = {}) => {
    const f = hz(m), g = ac.createGain(), b = ac.createBiquadFilter(), end = t + d + r; b.type = 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(cut, t); b.frequency.exponentialRampToValueAtTime(cut2, t + ct); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(v*s, t + a, Math.max(.03, d*.3)); g.gain.setTargetAtTime(.0001, t + Math.max(a, d), r*.33);
    let l = null; if(vib){ l = ac.createOscillator(); l.frequency.value = 5.2; const k = ac.createGain(); k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(vib, t + Math.min(.5, d)); l.connect(k); l.k = k; l.start(t); l.stop(end + .1); }
    w.forEach((ty, i) => { const o = ac.createOscillator(); o.type = ty; o.frequency.value = f; o.detune.value = (i - (w.length - 1)/2)*det; if(l) l.k.connect(o.detune); o.connect(b); o.start(t); o.stop(end + .1); }); b.connect(g); out(g, N.mus, send, pan); };
  const I = {
    pad: (t, ns, d, v, cut = 900) => ns.forEach((m, i) => voice(t, m, d, v, {w:['sawtooth', 'sawtooth'], det:14, a:d*.25, r:.9, s:.9, cut, send:.35, pan:(i - 1.5)*.3})),
    str: (t, m, d, v) => voice(t, m, d, v, {w:['sawtooth', 'sawtooth', 'sawtooth'], det:17, a:.09, r:.35, s:.9, cut:1500, cut2:2600, ct:.3, send:.4, vib:9}),
    flute: (t, m, d, v) => voice(t, m, d, v, {w:['triangle', 'sine'], det:4, a:.05, r:.25, s:.8, cut:3200, send:.4, vib:12, pan:.12}),
    pluck: (t, m, d, v, pan = 0) => voice(t, m, .08, v, {w:['triangle', 'sawtooth'], det:6, a:.003, r:.55, s:.35, cut:3400, cut2:600, ct:.18, send:.28, pan}),
    mal: (t, m, d, v, pan = 0) => { voice(t, m, .05, v, {w:['sine'], a:.002, r:.6, s:.4, cut:5000, send:.35, pan}); voice(t, m + 24, .02, v*.25, {w:['sine'], a:.001, r:.12, s:.2, cut:8000, send:.2, pan}); },
    bass: (t, m, d, v) => voice(t, m, d, v, {w:['triangle', 'sine'], a:.008, r:.12, s:.75, cut:700, send:0}),
    grit: (t, m, d, v, cut = 900) => voice(t, m, d, v, {w:['sawtooth', 'square'], det:10, a:.004, r:.06, s:.6, cut, cut2:260, ct:.14, q:4, send:.03}),
    brass: (t, m, d, v) => { voice(t, m, d, v, {w:['sawtooth', 'sawtooth'], det:9, a:.035, r:.18, s:.8, cut:700, cut2:2400, ct:.12, send:.35, vib:6, pan:-.1}); voice(t, m - 12, d, v*.6, {w:['sawtooth'], a:.04, r:.18, s:.8, cut:1000, send:.2, pan:.15}); },
  };
  const D = { // 북
    hit: (t, v, d, f, type, f2 = f, send = 0, pan = 0, q = .7) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = N.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(g); out(g, N.mus, send, pan); s.start(t, Math.random()*1.5); s.stop(t + d + .02); },
    drum: (t, v, f, f2, d, send = 0, pan = 0) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d*.5); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); out(g, N.mus, send, pan); o.start(t); o.stop(t + d + .02); },
    kick: (t, v) => { D.drum(t, v, 150, 42, .26); D.hit(t, v*.2, .02, 3000, 'lowpass'); },
    snare: (t, v) => { D.hit(t, v, .17, 2200, 'bandpass', 1500, .18); D.drum(t, v*.6, 220, 150, .1); },
    hat: (t, v, d = .035) => D.hit(t, v, d, 8500, 'highpass', 8500, 0, .25), shake: (t, v) => D.hit(t, v, .05, 5200, 'bandpass', 6500, .06, -.3, 1),
    taiko: (t, v, pan = 0) => { D.drum(t, v, 105, 48, .5, .35, pan); D.hit(t, v*.35, .05, 700, 'lowpass', 300, .2, pan); }, crash: (t, v) => D.hit(t, v, 1.5, 5500, 'highpass', 3500, .3, -.2),
  };
  /* ---------- 곡: 하나의 주제를 낮은 장조, 밤은 단조로 바꿔 쓴다.  멜로디는 "16분음표 자리:음:길이" ---------- */
  const P = s => s.split('|').map(b => b.trim().split(' ').filter(Boolean).map(n => n.split(':').map(Number)));
  const THEME = P('0:72:6 6:77:2 8:81:8|0:79:6 6:76:2 8:72:8|0:74:6 6:77:2 8:82:6 14:81:2|0:79:12|0:81:6 6:79:2 8:77:8|0:77:4 4:76:4 8:74:8|0:70:4 4:74:4 8:77:4 12:79:4|0:76:12');
  const DARK = P('0:69:6 6:74:2 8:77:8|0:77:4 4:74:4 8:70:8|0:70:6 6:74:2 8:79:8|0:76:8 8:73:8|0:74:6 6:77:2 8:81:8|0:81:4 4:79:4 8:77:8|0:79:6 6:77:2 8:74:8|0:73:12');
  const KING = P('0:62:3 3:62:1 4:65:4 8:69:8|0:68:4 4:65:4 8:62:8|0:63:4 4:67:4 8:70:8|0:69:12|0:74:6 6:72:2 8:69:8|0:70:6 6:74:2 8:77:8|0:76:8 8:73:8|0:69:12');
  const MAJ = [[41, 57, 60, 64], [45, 55, 60, 64], [46, 58, 62, 65], [36, 55, 58, 64], [41, 57, 60, 64], [38, 57, 60, 65], [43, 58, 62, 65], [36, 55, 60, 64]];
  const MIN = [[38, 57, 62, 65], [34, 58, 62, 65], [43, 58, 62, 67], [33, 57, 61, 64], [38, 57, 62, 65], [41, 57, 60, 65], [43, 58, 62, 67], [33, 57, 61, 64]];
  const KNG = [[38, 57, 62, 65], [38, 56, 62, 65], [39, 58, 63, 67], [38, 57, 62, 65], [38, 57, 62, 65], [34, 58, 62, 65], [33, 57, 61, 64], [33, 57, 61, 64]];
  const sing = (M, bar, b, f) => { for(const [s, m, l] of M[bar % 8]) if(s === b) f(m, l); };
  const SONG = {
    menu:{bpm:66, step(t, b, bar, u){ const c = MIN[bar % 8]; if(!b){ I.pad(t, c.slice(1), 15*u, .05, 700); I.bass(t, c[0], 12*u, .22); } if(b % 4 === 0) I.mal(t, c[1 + (b/4 + bar) % 3] + 12, u, .1, b % 8 ? .35 : -.35); if((bar >> 3) % 2) sing(DARK, bar, b, (m, l) => I.flute(t, m, l*u*.95, .1)); if(b === 0 && bar % 2 === 0) D.taiko(t, .22); }},
    day:{bpm:88, step(t, b, bar, u){ const c = MAJ[bar % 8], part = (bar >> 3) % 4, sw = b % 2 ? u*.12 : 0; t += sw;
      if(!b) I.pad(t, c.slice(1), 14*u, part === 3 ? .045 : .03, part === 3 ? 1300 : 900);
      if(b === 0 || b === 10) I.bass(t, c[0] + (b ? 12 : 0), (b ? 3 : 7)*u, b ? .15 : .26); if(b === 6 && part) I.bass(t, c[0] + 7, 2*u, .16);
      const AR = [1, 2, 3, 2, 1, 3, 2, 3]; if(b % 2 === 0 && (part !== 3 || b % 4 === 0)) I.pluck(t, c[AR[b >> 1]] + (b % 8 === 6 ? 12 : 0), u, .075 + (b % 8 ? 0 : .025), b % 4 ? .35 : -.35);
      if(part){ D.shake(t, b % 4 === 2 ? .1 : b % 2 ? .035 : .055); if(b === 0 || b === 8 || b === 11) D.kick(t, b === 11 ? .18 : .34); if(b % 8 === 4) D.hit(t, .1, .09, 1700, 'bandpass', 1300, .2, .1, 1.2); }
      if(part === 1) sing(THEME, bar, b, (m, l) => I.mal(t, m, l*u, .16)); if(part === 2) sing(THEME, bar, b, (m, l) => { I.flute(t, m, l*u*.95, .12); if(l > 5) I.mal(t + u*2, m + 7 - (m + 7) % 12 % 2, u, .03, .4); }); if(part === 3 && bar % 2) sing(THEME, bar, b, (m, l) => I.str(t, m - 12, l*u, .035)); }},
    night:{bpm:112, step(t, b, bar, u, h){ const c = MIN[bar % 8], r = c[0] < 36 ? c[0] + 12 : c[0], part = (bar >> 3) % 3;
      if(!b){ I.pad(t, c.slice(1), 14*u, .038, 650 + h*900); if(bar % 8 === 0 && bar) D.crash(t, .1 + h*.1); }
      const OS = [0, , 0, 12, , 0, 0, , 0, , 0, 12, , 0, 10, 12]; if(OS[b] !== undefined) I.grit(t, r + OS[b], u*.8, .1 + h*.06, 500 + h*1500);
      if(b === 0 || b === 6 || b === 10) D.taiko(t, b ? .3 : .5, b === 6 ? -.35 : b === 10 ? .35 : 0); if(b >= 12 && bar % 4 === 3) D.taiko(t, .2 + (b - 12)*.07, (b - 13.5)*.25);
      if(h > .22){ if(b % 4 === 0) D.kick(t, .5); if(b % 2 === 0) D.hat(t, b % 4 ? .1 : .05); } if(h > .45){ if(b % 8 === 4) D.snare(t, .3); if(b % 2) D.hat(t, .045); } if(h > .6 && b % 4 === 2) [1, 2, 3].forEach(k => I.pluck(t, c[k] + 12, u, .05, (k - 2)*.4));
      if(part || h > .5) sing(DARK, bar, b, (m, l) => { I.str(t, m, l*u*.95, .045 + h*.02); if(h > .7) I.brass(t, m - 12, l*u*.8, .045); }); else if(b % 8 === 0) I.mal(t, c[1 + (bar + b/8) % 3] + 12, u, .08, b ? .4 : -.4); }},
    boss:{bpm:142, step(t, b, bar, u, h){ const c = KNG[bar % 8], r = c[0] < 36 ? c[0] + 12 : c[0], hv = (bar >> 3) % 2; if(!b){ I.pad(t, c.slice(1), 14*u, .035, 1300); if(bar % 4 === 0) D.crash(t, .2); }
      const OS = [0, 0, , 0, 0, , 0, 1, 0, 0, , 0, 3, , 1, 0]; if(OS[b] !== undefined) I.grit(t, r + OS[b], u*.75, .16, 1800); if([0, 3, 6, 8, 10, 14].includes(b)) D.kick(t, b ? .42 : .6); if(b % 8 === 4) D.snare(t, .36); D.hat(t, b % 4 === 2 ? .11 : .05); if(b >= 12 && bar % 4 === 3) D.taiko(t, .35, (b - 13.5)*.3);
      sing(KING, bar, b, (m, l) => { I.brass(t, m, l*u*.85, .085); if(hv) I.str(t, m + 12, l*u, .05); }); if(hv && b % 2 === 0) I.pluck(t, c[1 + (b >> 1) % 3] + 12, u, .06, b % 4 ? .4 : -.4); }},
    win:{bpm:104, step(t, b, bar, u){ const c = MAJ[bar % 8]; if(!b){ I.pad(t, c.slice(1), 14*u, .05, 1800); if(bar % 4 === 0) D.crash(t, .14); } if(b % 4 === 0) I.bass(t, c[0] + (b % 8 ? 12 : 0), 3*u, .26); if(b % 2 === 0) I.pluck(t, c[1 + (b >> 1) % 3] + 12, u, .07, b % 4 ? .4 : -.4); if(b === 0 || b === 8 || b === 10) D.kick(t, .45); if(b % 8 === 4) D.snare(t, .22); if(b % 2 === 0) D.hat(t, .06); sing(THEME, bar, b, (m, l) => { I.brass(t, m, l*u*.9, .07); I.str(t, m, l*u, .035); }); }},
  };
  let nextT = 0, step = 0, song = null, heat = 0, heatT = 0, birdT = 0, amb = {nt:0, rain:0, on:false};
  const tick = () => { const s = SONG[song], u = 15/s.bpm; s.step(nextT, step % 16, step >> 4, u, heat); nextT += u; step++; };
  const sched = () => { if(muted || ac.state !== 'running') { nextT = ac.currentTime + .1; return; } ambience(); if(!song){ nextT = ac.currentTime + .1; return; } if(nextT < ac.currentTime - .3) nextT = ac.currentTime + .05; heat += (heatT - heat)*.02; while(nextT < ac.currentTime + .22) tick(); };
  const ambience = () => { const t = ac.currentTime, on = amb.on ? 1 : 0; N.wind.g.setTargetAtTime(on*(.035 + amb.nt*.045)*(1 + .5*Math.sin(t*.37) + .3*Math.sin(t*.9)), t, .6); N.wind.f.setTargetAtTime(340 + 160*Math.sin(t*.23), t, .8); N.rain.g.setTargetAtTime(on*amb.rain*.13, t, .5); if(!on || t < birdT || amb.rain > .3) return;
    const o = cur; cur = ac.createGain(); let e = cur; if(ac.createStereoPanner){ e = ac.createStereoPanner(); e.pan.value = rnd(-.8, .8); cur.connect(e); } e.connect(N.sfx); const w = ac.createGain(); w.gain.value = .5; e.connect(w); w.connect(N.revS);
    if(amb.nt < .35){ birdT = t + rnd(1.6, 6); const f = rnd(2300, 3900), n = 2 + Math.random()*4 | 0; for(let k=0;k<n;k++) tone('sine', f*rnd(.92, 1.08), f*rnd(1.05, 1.35), .022, rnd(.05, .11), k*rnd(.1, .15), .012); } else { birdT = t + rnd(.9, 2.6); const f = rnd(3900, 4500); for(let k=0;k<5;k++) tone('sine', f, f, .009, .03, k*.055, .008); } cur = o; };
  const NAME = {0:'day', 1:'night', 2:'boss'};
  const music = l => { const n = l === -1 ? null : NAME[l] || l; if(n === song) return; song = n; step = 0; heat = heatT = 0; if(!ac) return; const g = N.mus.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, .12); g.setTargetAtTime(1, t + .5, .1); nextT = t + .55; };
  const setVol = (k, v) => { vols[k] = v; try { localStorage.setItem('songbi_vol', JSON.stringify(vols)); } catch(e){} if(ac){ N.sfxV.gain.setTargetAtTime(vols.sfx, ac.currentTime, .03); N.musV.gain.setTargetAtTime(vols.mus*.62, ac.currentTime, .03); } };
  /* 점검용: 곡이나 효과음을 소리 없이 계산해 파형을 돌려준다 */
  const bounce = async (n, sec, h = 0, v = 1) => { const K = [ac, N, nextT, step, song, heat, muted, cur]; muted = false; ac = new OfflineAudioContext(2, 44100*sec, 44100); let p; try { N = graph(ac); if(SONG[n]){ song = n; step = 0; nextT = .05; heat = h; while(nextT < sec) tick(); } else fire1(n, v, null); p = ac.startRendering(); } finally { [ac, N, nextT, step, song, heat, muted, cur] = K; } return p; };
  return {init, play, music, setVol, vols, bounce, SONG, FX, get song(){ return song; }, get state(){ return ac?.state; }, at: p => { posn = p; }, heat: h => { heatT = h; }, amb: (nt, rain, on) => { amb.nt = nt; amb.rain = rain; amb.on = on; }, muffle: m => { if(ac) N.lp.frequency.setTargetAtTime(m ? 520 : 17000, ac.currentTime, .15); }, toggle(){ muted = !muted; if(N) N.master.gain.value = muted ? 0 : .72; return muted; }};
})();
