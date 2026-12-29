/* 점검용: GO([[구역, 난이도, 지휘관], …]) 로 여러 판을 이어서 돌리고 결과를 SW 에, 200초 넘게 끄는 밤을 MON 에 남긴다 */
window.GO = async list => { const D = SB.dbg; window.SW = []; window.MON = []; BOT.every ??= 145; BOT.skills ??= true; BOT.dare ??= .5;
  for(const [st, df, ld] of list){ D.opt.lead = ld; await TESTINIT(st, df); let len = 0, down = 0, was = true, mon = 0; const lg = [], dn = new Set();
    for(let k=0;k<900;k++){ for(const l of BOT.run(5)) if(/^night/.test(l)) lg.push(`${D.G.core.hp | 0}(-${D.G.lostW}, ${len | 0}초)`); if(D.G.mode === 'night') len = D.G.t; const G = D.G, h = !!D.hero(); if(was && !h) down++; was = h; if(G.dn) dn.add(G.wave);
      if(G.mode === 'night' && !G.queue.length && G.tail > 60 && mon !== G.wave){ mon = G.wave; MON.push([ld, G.wave, G.t | 0, G.zs.filter(z => !z.dead && !z.guard).slice(0, 5).map(z => [z.k, z.x | 0, z.z | 0, `${z.hp | 0}/${z.max | 0}`, z.tg ? z.tg.k || z.tg.b?.n : 0, !!z.raid, SB.W.dist[SB.W.idx(z.x, z.z)] | 0].join())]); }
      await new Promise(r => setTimeout(r, 0)); if(['over', 'win'].includes(G.mode)) break; }
    SW.push([st, df, ld, D.G.mode, D.G.wave, '지휘관부상' + down, '도전' + dn.size, lg.join('/'), '땅' + (D.G.zones.filter(z => z.own).length - 1), document.getElementById('err').textContent].join(' ')); } SW.push('DONE'); };
