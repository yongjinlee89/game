/* 하늘길: 비행기, 강화, 일감, 돈 */
(() => {
const X = globalThis.HC, K = X.KOR, A = X.SKY = {}, P = K.PORT, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* vs 실속 속력, vm 최고 속력(m/s), acc 활주 가속, kd 속력이 바뀌는 빠르기, roll 구르는 빠르기, turn 도는 힘, gear 바퀴 높이, len 길이 */
A.PLANES = [
  {n:'연습기', d:'날개가 위에 달린 프로펠러기. 느리지만 다루기 쉽습니다', vs:22, vm:62, acc:3.4, kd:.2, roll:1.25, turn:1.1, gear:2.1, len:9, seat:3, cost:0},
  {n:'쌍발 프로펠러', d:'엔진 둘. 산을 거뜬히 넘습니다', vs:26, vm:84, acc:3.8, kd:.19, roll:1.2, turn:1.08, gear:2.3, len:13, seat:9},
  {n:'지방 노선기', d:'짧은 활주로에 강한 터보프롭', vs:31, vm:108, acc:3.9, kd:.17, roll:1.05, turn:1.02, gear:3, len:24, seat:70},
  {n:'비즈니스 제트', d:'작고 날쌘 제트기', vs:35, vm:150, acc:4.6, kd:.15, roll:1.3, turn:1.08, gear:2.4, len:19, seat:14},
  {n:'중형 여객기', d:'국내선의 주역', vs:40, vm:168, acc:4.4, kd:.13, roll:.95, turn:.98, gear:4, len:38, seat:180},
  {n:'대형 여객기', d:'넓은 몸통에 큰 엔진 둘', vs:43, vm:184, acc:4.4, kd:.12, roll:.86, turn:.95, gear:5.2, len:58, seat:300},
  {n:'네발 점보', d:'이층 몸통에 엔진 넷', vs:46, vm:190, acc:4.4, kd:.11, roll:.78, turn:.92, gear:5.8, len:68, seat:410},
  {n:'초음속 여객기', d:'뾰족한 코와 삼각 날개. 가장 빠릅니다', vs:50, vm:290, acc:5.6, kd:.12, roll:1.1, turn:1, gear:6, len:60, seat:110},
  {n:'소방 비행정', d:'물 위를 스치며 물을 떠서 불을 끕니다', vs:26, vm:92, acc:4, kd:.2, roll:1.1, turn:1.15, gear:2.8, len:20, seat:2, loan:1}];
A.UP = {eng:{n:'엔진', d:'더 빨리 날고 짧게 떠오릅니다'}, seat:{n:'좌석', d:'한 번에 버는 돈이 늘어납니다'}, gear:{n:'바퀴', d:'거친 착륙을 견디고 짧게 멈춥니다'}}; A.KEYS = Object.keys(A.UP); A.MAX = 12;
A.WX = {clear:{n:'맑음'}, cloud:{n:'구름 많음'}, dawn:{n:'새벽'}, dusk:{n:'해 질 녘'}, night:{n:'밤'}, rain:{n:'비'}, fog:{n:'안개'}, snow:{n:'눈'}, storm:{n:'폭풍우'}};
A.SEASON = {sp:'봄', su:'여름', au:'가을', wi:'겨울'};
A.CH = ['새내기 조종사', '산과 바다', '섬으로 가는 길', '제트 시대', '국내선 기장', '큰 비행기', '하늘의 거인', '소리보다 빠르게'];
/* 종류, 떠나는 곳, 닿는 곳, 이름, 한마디, 날씨, 계절, 들를 곳 | 불 난 곳, 바람(m/s) */
const S = [
  ['haul', 0, 1, '첫 비행', '한강을 건너 바다 옆 인천공항에 내립니다', 'clear', 'sp', [], 0],
  ['tour', 0, 0, '서울 한 바퀴', '남산과 잠실을 둘러보고 돌아옵니다', 'clear', 'sp', ['y63', 'namsan', 'lotte'], 0],
  ['haul', 0, 5, '청주행 우편물', '급한 우편물을 나릅니다', 'cloud', 'su', [], 2],
  ['tour', 0, 13, '북한산 너머 원주로', '바위산을 보고 산 사이 공항에 내립니다', 'clear', 'au', ['bukhan'], 2],
  ['tour', 13, 14, '설악산 단풍', '대청봉과 울산바위를 손님에게 보여 줍니다', 'clear', 'au', ['seorak', 'ulsanb'], 3],
  ['tour', 14, 10, '동해의 해돋이', '바닷가를 따라 남쪽으로 납니다', 'dawn', 'wi', ['jeongdong', 'homi'], 3],
  ['fire', 13, 13, '소양호 산불', '호수에서 물을 떠서 산불을 끕니다', 'clear', 'sp', [[37.96, 127.86], [37.97, 127.9]], 3],
  ['tour', 12, 7, '서해를 막은 둑', '새만금을 지나 전남으로 갑니다', 'dusk', 'su', ['saemangeum'], 3],
  ['haul', 6, 11, '구름 속 지리산 옆길', '산줄기를 넘어 사천으로 갑니다', 'cloud', 'su', [], 4],
  ['haul', 11, 8, '여수 밤바다', '밤에 바닷가 공항에 내립니다', 'night', 'su', [], 3],
  ['haul', 8, 2, '제주 첫 노선', '바다를 건너 제주에 내립니다', 'clear', 'sp', [], 4],
  ['tour', 2, 2, '한라산 한 바퀴', '백록담, 일출봉, 마라도를 돕니다', 'clear', 'sp', ['ilchul', 'mara', 'halla'], 4],
  ['haul', 10, 15, '울릉도 취항', '활주로가 짧습니다. 천천히 내려야 합니다', 'cloud', 'su', [], 4],
  ['haul', 15, 10, '급한 환자', '환자를 뭍의 병원으로 옮깁니다', 'rain', 'su', [], 5, 1],
  ['tour', 10, 15, '동쪽 끝 우리 땅', '독도를 돌아보고 울릉도에 내립니다', 'clear', 'au', ['dokdo', 'seongin'], 4],
  ['tour', 0, 3, '부산의 밤', '해운대와 광안대교 불빛 위를 지납니다', 'night', 'su', ['haeundae', 'gwangan'], 3],
  ['haul', 2, 4, '대구의 장맛비', '빗속에서 분지로 내려갑니다', 'rain', 'su', [], 5],
  ['fire', 11, 11, '지리산 산불', '남강의 물을 떠서 불길을 잡습니다', 'dusk', 'sp', [[35.255, 127.86], [35.28, 127.9], [35.235, 127.93]], 5],
  ['tour', 5, 6, '덕유산 눈꽃', '눈 덮인 산줄기를 넘습니다', 'snow', 'wi', ['deogyu'], 4],
  ['tour', 0, 14, '백두대간을 넘어', '대관령의 거센 바람을 뚫습니다', 'cloud', 'wi', ['daegwal'], 7],
  ['haul', 0, 2, '제주행 아침 첫 비행기', '세상에서 가장 붐비는 하늘길입니다', 'dawn', 'su', [], 4],
  ['haul', 2, 7, '태풍이 오기 전에', '손님을 뭍으로 옮깁니다', 'storm', 'su', [], 8, 1],
  ['haul', 1, 9, '울산 공장 부품', '멈춘 공장에 부품을 나릅니다', 'cloud', 'au', [], 5, 1],
  ['tour', 2, 3, '섬이 흩뿌려진 바다', '다도해를 지나 부산으로 갑니다', 'clear', 'su', ['dadohae'], 4],
  ['haul', 3, 1, '안개 낀 인천', '활주로가 늦게 보입니다. 착륙 길을 믿으세요', 'fog', 'sp', [], 2],
  ['tour', 1, 2, '수학여행', '한라산을 보여 주고 내립니다', 'clear', 'sp', ['halla'], 5],
  ['tour', 5, 5, '두 호수 이야기', '충주호와 소양호를 굽어봅니다', 'clear', 'au', ['chungju', 'soyang'], 4],
  ['haul', 2, 14, '강풍의 양양', '옆바람이 셉니다. 기수를 바람 쪽으로 두세요', 'cloud', 'wi', [], 9],
  ['fire', 10, 10, '동해안 큰불', '바닷물을 떠서 산불을 끕니다', 'dusk', 'sp', [[36.93, 129.33], [36.96, 129.29], [36.9, 129.3], [36.98, 129.34]], 7],
  ['tour', 6, 0, '첫눈 내린 서울', '남산을 지나 김포로 갑니다', 'snow', 'wi', ['namsan'], 5],
  ['tour', 1, 3, '산맥 따라 부산까지', '설악산과 호미곶을 들러 갑니다', 'clear', 'su', ['seorak', 'homi'], 5],
  ['haul', 1, 3, '명절 귀성길', '고향 가는 손님으로 가득합니다', 'dusk', 'au', [], 5],
  ['haul', 1, 2, '한밤의 화물', '비 내리는 밤바다를 건넙니다', 'night', 'su', [], 7],
  ['tour', 7, 4, '남도의 큰 산', '무등산과 지리산을 지납니다', 'cloud', 'sp', ['mudeung', 'jiri'], 6],
  ['haul', 3, 1, '폭풍우 뚫고', '마지막 비행기입니다', 'storm', 'su', [], 10, 1],
  ['haul', 1, 2, '인천 제주 신기록', '가장 빠른 비행기로 납니다', 'clear', 'au', [], 5, 1],
  ['tour', 1, 1, '동쪽 끝까지', '독도를 돌아 한 번에 돌아옵니다', 'clear', 'su', ['dokdo'], 6],
  ['tour', 0, 2, '남쪽 끝까지', '지리산을 넘고 마라도를 돌아 내립니다', 'dusk', 'au', ['jiri', 'mara'], 7],
  ['haul', 2, 14, '눈보라 속으로', '보이는 것이 거의 없습니다', 'snow', 'wi', [], 10],
  ['tour', 0, 0, '대한민국 한 바퀴', '독도, 부산, 한라산을 돌아 서울로 돌아옵니다', 'clear', 'sp', ['seorak', 'dokdo', 'gwangan', 'halla'], 6]];
A.N = S.length;
A.job = n => { const [k, a, b, nm, d, wx, se, via, wind, urgent] = S[n], from = P[a], to = P[b], c = n/5 | 0, stops = k === 'fire' ? via.map(([la, lo], i) => ({k:'fire' + i, n:'불길 ' + (i + 1), fire:1, ...K.at(la, lo)})) : via.map(v => K.SIGHT[v]); let dist = 0, p = from; for(const s of [...stops, to]){ dist += Math.hypot(s.x - p.x, s.z - p.z); p = s; } return {id:n, k, from, to, n:nm, d, wx, se, stops, wind, urgent:!!urgent, c, dist, pay:Math.round(150*Math.pow(1.158, n)*(1 + Math.min(1, dist/50000)*.35)/5)*5}; };
A.free = (i, wx = 'clear', se = 'su', plane) => ({id:-1, k:'free', plane, from:P[i], to:null, n:'자유 비행', d:'가고 싶은 곳으로 납니다', wx, se, stops:[], wind:2, c:0, dist:0, pay:0});
A.cost = i => i ? Math.round(150*Math.pow(1.158, i*5 - 1)*3.5/50)*50 : 0;
A.upCost = l => Math.round(60*Math.pow(1.9, l)/5)*5;
A.fresh = (diff = 1) => ({v:1, diff, gold:0, plane:0, own:[1, 0, 0, 0, 0, 0, 0, 0], lv:{eng:0, seat:0, gear:0}, top:0, stars:Array(A.N).fill(0), st:{t:0, km:0, land:0, best:9, runs:0}, seen:{}});
A.DIFF = [{n:'쉬움', d:'바람이 약하고 속력을 알아서 맞춥니다', wind:.45, lim:1.5}, {n:'보통', d:'바람이 불면 비행기가 밀립니다. 착륙은 웬만하면 봐줍니다', wind:1, lim:1}, {n:'어려움', d:'바람이 세고 거친 착륙을 봐주지 않습니다', wind:1.45, lim:.78}];
A.stat = (S, plane = S.plane) => { const p = A.PLANES[plane], L = S.lv; return {...p, vm:p.vm*(1 + .025*L.eng), acc:p.acc*(1 + .03*L.eng), pay:1 + .07*L.seat, lim:(5 + .22*L.gear)*A.DIFF[S.diff].lim, br:6 + .25*L.gear}; };
/* 작은 비행기로 큰 일감을 맡으면 손님을 다 못 태운다 */
A.fill = (S, j) => j.k === 'fire' ? 1 : clamp(Math.pow(.6, Math.max(0, j.c - S.plane)), .3, 1);
A.settle = (S, j, r) => { if(j.id < 0) return {pay:0, bonus:0, star:0, fresh:false}; const again = j.id < S.top || S.stars[j.id], pay = Math.round(j.pay*A.fill(S, j)*A.stat(S).pay*(again ? .5 : 1)*(r.retry ? .75 : 1)), star = 1 | (r.sink <= 1.5 ? 2 : 0) | (r.t <= r.par ? 4 : 0), n = (star >> 1 & 1) + (star >> 2 & 1), bonus = Math.round(pay*.2*n), fresh = j.id === S.top; S.gold += pay + bonus; S.stars[j.id] |= star; if(fresh) S.top++; S.st.t += r.t; S.st.km += r.km; S.st.land++; S.st.best = Math.min(S.st.best, r.sink); return {pay, bonus, star, fresh}; };
A.G = g => g.toLocaleString('ko-KR');
})();
