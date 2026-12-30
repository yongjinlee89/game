/* 한 대: 숫자와 글. 바다, 배, 항구, 불꽃은 옆 게임 한 척(../ship/js)의 것을 함께 쓴다 */
(() => {
const X = HC, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const A = X.AIR = {VER:1, STEP:3, PER:4};
A.PLANES = [
  {n:'복엽 전투기', d:'천과 나무로 만든 첫 비행기. 느리지만 잘 돕니다', hp:1, v:64, turn:1.34, guns:1, mis:1, bomb:1, cost:0},
  {n:'단엽 전투기', d:'쇠 날개를 단 빠른 프로펠러기', hp:1.12, v:72, turn:1.3, guns:2, mis:2, bomb:1},
  {n:'쌍발 전투기', d:'엔진 둘, 폭탄을 두 배로 싣습니다', hp:1.35, v:78, turn:1.22, guns:2, mis:2, bomb:2},
  {n:'제트 전투기', d:'젖힌 날개와 제트 엔진. 훨씬 빨라집니다', hp:1.45, v:90, turn:1.24, guns:2, mis:2, bomb:2},
  {n:'초음속 전투기', d:'삼각 날개로 소리보다 빨리 납니다', hp:1.6, v:100, turn:1.22, guns:2, mis:3, bomb:2},
  {n:'스텔스 전투기', d:'적 미사일이 잘 따라오지 못합니다', hp:1.72, v:106, turn:1.32, guns:2, mis:4, bomb:2, stealth:.62},
  {n:'전익 폭격기', d:'날개 전체가 몸통. 가장 튼튼하고 폭탄이 많습니다', hp:2.2, v:106, turn:1.24, guns:2, mis:4, bomb:4, stealth:.7},
  {n:'궤도 전투기', d:'하늘 끝까지 오르는 마지막 기체', hp:2.3, v:118, turn:1.42, guns:4, mis:5, bomb:3, stealth:.6}];
A.PLANES.forEach((p, i) => { p.i = i; if(i) p.cost = Math.round(300*Math.pow(2.5, i)/10)*10; });
A.KEYS = ['gun', 'mis', 'bomb', 'arm', 'eng'];
A.GEAR = {
  gun:{n:'기총', d:'앞의 적기와 아래 배를 알아서 쏩니다', names:['기관총', '중기관총', '기관포', '연장 기관포', '개틀링포', '고속 개틀링포', '레이저포', '입자포']},
  mis:{n:'미사일', d:'앞쪽 넓은 범위의 적을 따라갑니다', names:['로켓', '로켓 묶음', '대형 로켓', '유도 미사일', '적외선 미사일', '레이더 미사일', '군집 미사일', '극초음속 미사일']},
  bomb:{n:'폭탄', d:'배나 포대 위를 지나면 떨어뜨립니다', names:['손폭탄', '소형 폭탄', '중형 폭탄', '대형 폭탄', '집속 폭탄', '정밀 폭탄', '활공 폭탄', '플라스마 폭탄']},
  arm:{n:'장갑', d:'체력이 늘어납니다'}, eng:{n:'엔진', d:'속력과 전속, 선회가 좋아집니다'}};
A.DIFF = [{n:'쉬움', d:'적의 공격이 약하고 돈을 더 법니다', hp:.85, dmg:.55, gold:1.25}, {n:'보통', d:'정해 둔 난이도입니다', hp:1, dmg:1, gold:1}, {n:'어려움', d:'적이 튼튼하고 잘 맞힙니다', hp:1.2, dmg:1.5, gold:1}];
/* 단계: 바다마다 넷, 마지막이 두목 */
A.KIND = {air:{n:'요격', d:'적기와 아래 함선을 모두 부수세요', par:130}, sea:{n:'함대 격침', d:'배를 모두 가라앉히세요', par:120}, def:{n:'함대 지키기', d:'폭격기와 적 배로부터 우리 배를 지키세요', par:130}, base:{n:'초소 폭격', d:'포대와 망루를 모두 부수세요', par:115}, boss:{n:'두목', d:'', par:170}};
const PLAN = [['air', 'sea', 'base', 'zep'], ['def', 'air', 'base', 'ship'], ['sea', 'def', 'base', 'fort'], ['air', 'sea', 'base', 'port'], ['def', 'air', 'base', 'ship'], ['sea', 'air', 'base', 'wing'], ['def', 'sea', 'base', 'port'], ['air', 'def', 'base', 'dread']];
A.BOSS = {zep:{n:'검은 비행선', d:'엔진과 포탑을 하나씩 떼어 내세요'}, fort:{n:'하늘 요새', d:'엔진 여섯과 포탑을 모두 부수세요'}, wing:{n:'공중 항모', d:'전투기를 내보내는 격납고부터 노리세요'}, dread:{n:'공중 전함 흑태양', d:'포탑, 발사대, 심장부를 차례로 무너뜨리세요'}, ship:{d:'기함을 가라앉히세요'}, port:{d:'요새의 포대와 본부를 무너뜨리세요'}};
const T1 = {air:['첫 비행', '안개 속 추격전', '', '벼락 사이로', '재 섞인 하늘', '흰 하늘의 매', '', '달빛 공중전'], sea:['보급선 사냥', '', '강철 수송대', '파도 위의 표적', '', '얼음 사이 수송대', '산호길 함대', ''], def:['', '안개 항을 지켜라', '우리 전함을 지켜라', '', '마지막 방어선', '', '산호 바다 방어전', '등불을 지켜라']};
A.N = PLAN.length*A.PER;
A.stage = n => { const z = Math.floor(n/A.PER), s = n % A.PER, b = PLAN[z][s], boss = s === 3, k = boss ? 'boss' : b, Z = X.ZONES[z], M = X.Map(); const t = {n, z, s, k, b:boss ? b : null, f:z + s/A.PER, par:A.KIND[k].par + z*2}; t.name = boss ? A.BOSS[b].n || (b === 'ship' ? `${Z.boss || Z.n} 기함` : M.ports[z + 1].n) : k === 'base' ? Z.posts[0] : T1[k][z]; t.kind = A.KIND[k].n; t.d = boss ? A.BOSS[b].d : A.KIND[k].d; t.sky = Z.n; return t; };
/* 세기: 단계가 넷 오를 때마다(바다 하나) 2.25배. 무기도 세 단에 2.25배 */
const U = Math.pow(2.25, 1/3), GU = Math.pow(2.6, 1/3); A.K = f => Math.pow(2.25, f); A.G = f => Math.pow(2.6, f);
/* 단계의 세기. 끝까지 깬 뒤 위험도를 올리면 모든 바다가 마지막 바다보다 세진다 */ A.f = (n, dg = 0) => dg ? 6.75 + dg + n/A.N : n/A.PER;
A.cap = S => (S.danger ? A.PLANES.length : Math.min(A.PLANES.length, Math.floor(S.top/A.PER) + 1))*A.STEP + S.danger*A.STEP;
A.open = (S, i) => S.danger > 0 || i <= Math.floor(S.top/A.PER);
A.cost = (k, l) => Math.round(98*Math.pow(GU, l)*(l < 2 ? .75 : 1)/5)*5;
A.reward = (n, dg = 0) => Math.round(150*A.G(A.f(n, dg))/5)*5;
A.era = l => clamp(Math.ceil(l/A.STEP), 1, 8);
A.FULL = 1.75; /* 전속은 보통 속력의 몇 배인가 */
A.stat = (S, o = {}) => { const P = A.PLANES[o.plane ?? S.plane], L = {...S.lv, ...o.lv}, u = l => Math.pow(U, Math.max(0, l - 1)); return {gun:{dmg:4.6*u(L.gun)*(1 + (P.guns - 1)*.12), rate:9, n:P.guns, range:430 + 8*Math.min(24, L.gun), cone:.21}, mis:L.mis ? {dmg:62*u(L.mis)/Math.sqrt(P.mis), n:P.mis, cd:7.2, range:900, cone:.62} : null, bomb:L.bomb ? {dmg:150*u(L.bomb)/Math.sqrt(P.bomb), n:P.bomb + 1, cd:4.6, r:26 + Math.min(24, L.bomb)*.5} : null, hp:Math.round(120*u(L.arm)*P.hp), v:P.v*(1 + .012*Math.min(24, L.eng - 1)), turn:P.turn*(1 + .008*Math.min(24, L.eng - 1)), stealth:P.stealth || 1}; };
A.power = S => { const q = A.stat(S); return Math.round(Math.pow((q.gun.dmg*q.gun.rate + (q.mis ? q.mis.dmg*q.mis.n/q.mis.cd : 0) + (q.bomb ? q.bomb.dmg*q.bomb.n/q.bomb.cd*.5 : 0))*q.hp, .5)); };
A.need = (n, dg = 0) => { const f = A.f(n, dg), l = Math.min((Math.min(8, Math.floor(f) + 1) + dg)*3, 1 + f*3.1), S = {plane:Math.min(7, Math.floor(f + .2)), lv:{gun:l, mis:Math.max(0, l - 1), bomb:Math.max(0, l - 1), arm:l, eng:l}}; return Math.round(A.power(S)*.86); };
A.fresh = diff => ({v:A.VER, diff, gold:0, plane:0, own:[1, 0, 0, 0, 0, 0, 0, 0], lv:{gun:1, mis:0, bomb:0, arm:1, eng:1}, top:0, stars:Array(A.N).fill(0), danger:0, won:false, st:{kill:0, sink:0, dead:0, t:0, combo:0, runs:0}});
})();
