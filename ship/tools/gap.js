/* 빈 바다 재기: 가장 가까운 적까지의 거리와 싸움 사이의 빈 시간 */
require('../js/defs.js');require('../js/map.js');require('../js/sim.js');const X=globalThis.HC;
for(const seed of [1,2,3]){const g=X.Sea(null,1,seed);let input={},D=[],idle=0,runs=[],kills=[];const dt=1/15;for(let t=0;t<300;t+=dt){if(g.over){for(let k=0;k<30;k++)g.step(dt,{});g.revive()}
 let T=null,d=1e9;for(const s of g.ships)if(s.side===1&&!s.dead&&!s.still){const e=Math.hypot(s.x-g.me.x,s.z-g.me.z);if(e<d){d=e;T=s}}
 D.push(d);if(d>185)idle+=dt;else if(idle){runs.push(idle|0);idle=0}
 const a=T?Math.atan2(T.z-g.me.z,T.x-g.me.x):0,n=g.near();input=T&&d<400?{dir:d>70?a:a+1.5,thr:1}:{to:n&&{x:n.x,z:n.z}};const k=g.S.st.kill;g.step(dt,input);if(g.S.st.kill>k)kills.push(t|0);if(g.S.pick)g.pick(g.S.offer[0]);g.ev.length=0}
 D.sort((a,b)=>a-b);console.log('seed',seed,'nearest median',D[D.length>>1]|0,'p80',D[D.length*.8|0]|0,'| empty stretches(s)',runs.filter(r=>r>5).join(' '),'| kills at',kills.join(' '),'| earn',g.S.st.earn|0)}
