/* 초소와 항구를 부수는 데 걸리는 시간: node tools/siege.js  (권장 전투력에 맞춘 배로 앞바다에 머문다) */
require('../js/defs.js');require('../js/map.js');require('../js/sim.js');const X=globalThis.HC,M=X.Map(),out=[];
for(let z=0;z<8;z++){const hull=Math.min(z*2,15),L=X.HULLS[hull].slots,need=X.NEED[z+1];
 for(const what of [0,1,2]){const post=what<2?z*2+what:null,p=post!=null?M.posts[post]:M.ports[z+1],own=M.ports.map((_,i)=>({own:i<=z,fac:0,bat:0}));let lv=1,g,P;
  const mk=l=>X.Sea({v:1,diff:1,cash:0,hull,slots:L.map((q,i)=>({k:['mid','near','long'][i%3],l})),arm:l,eng:3,perks:{},lv:5,xp:0,pick:0,offer:null,era:z+1,danger:0,step:9,bounty:0,t:600,x:p.x+p.dx*150,z:p.z+p.dz*150,port:z,ports:own,posts:M.posts.map((_,j)=>j<z*2+(what===2?2:what)?1:0),st:{kill:0,dead:0,earn:0,dealt:0,best:0},won:false},1,3);
  for(lv=1;lv<24;lv++){g=mk(lv);if(g.power()>=(post!=null?X.needPost(post):need))break}
  g.bountyCd=g.raidCd=1e9;const m=g.me;m.x=p.x+p.dx*110;m.z=p.z+p.dz*110;let dirS=1,t=0,lost=0,done=false;for(;t<180;t+=1/30){g.packs.length=0;g.ships=g.ships.filter(s=>s.me||s.still||s.boss);g.huntT=99;const lx=-(m.x-p.x)*p.dz+(m.z-p.z)*p.dx;if(lx>95)dirS=-1;if(lx<-95)dirS=1;const r=100+(dirS>0?14:-6);g.step(1/30,{to:{x:p.x+p.dx*r-p.dz*dirS*190,z:p.z+p.dz*r+p.dx*dirS*190}});for(const e of g.ev){if(e.k==='hit'&&e.s.me)lost+=e.d}g.ev.length=0;m.hp=m.max;if(what<2?g.S.posts[post]:g.S.ports[z+1].own){done=true;break}}
  out.push([X.ZONES[z].n,what<2?'초소'+(what+1):'항구','단',lv,'전투력',g.power()|0,'시간',done?t.toFixed(0)+'초':'못 부숨','맞은 양/체력',(lost/m.max).toFixed(2)].join(' '))}}
console.log(out.join('\n'));
