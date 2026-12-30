# 오락실

만든 게임을 한 화면에서 고르는 첫 화면과, 좀비 전략 게임 **송비**, 경영 게임 **송도 재벌**, 해전 게임 **한 척**, 공중전 게임 **한 대**, 비행 시뮬레이터 **하늘길**, 운송 회사 경영 **뱃길**이 들어 있습니다.

## 실행

설치할 것 없이 Node.js 18 이상만 있으면 됩니다.

```bash
node server.js     # http://localhost:7890
```

- **송비**(`songbi/`), **송도 재벌**(`songdo/`), **한 척**(`ship/`), **한 대**(`wing/`), **하늘길**(`sky/`), **뱃길**(`route/`)은 이 저장소 안에 있어 바로 열립니다.
- **삼국지, 패권, 디팬스, 경제게임, 달무티**는 각자 저장소가 따로 있습니다. 이 폴더 옆에 `sam`, `패권`, `디팬스`, `컴퍼니`, `달무티` 폴더가 있고 `npm install`이 되어 있으면, 카드를 누를 때 그 게임 서버를 자동으로 켭니다.
- 폴더가 없으면 인터넷에 배포된 주소로 이동합니다.

인터넷 주소는 GitHub Pages로 배포합니다. `main`에 푸시하면 1~2분 뒤 자동으로 반영됩니다. 여기서는 `server.js`가 돌지 않으므로, 다른 게임 카드는 각 게임의 배포 주소로 이동합니다.

## 게임 추가

`index.html`의 `GAMES`에 한 줄을 넣고 장면 그림을 `hub/<id>.jpg`(960×540)로 둡니다. 서버를 자동으로 켜려면 `server.js`의 `GAMES`에도 추가합니다.

## 송비

- 밸런스 숫자는 `songbi/js/defs.js`에 모여 있습니다.
- 지도는 `songbi/tools/build-map.js`가 만듭니다. `map.js`는 직접 고치지 않습니다.
- 지도 데이터 © OpenStreetMap contributors

## 송도 재벌

- 숫자와 글은 `songdo/js/defs.js`, 돈 계산은 `songdo/js/sim.js`(화면 없이 node로도 돌아감)에 있습니다.
- 지도 엔진은 `songbi/map.js`를 같이 씁니다. 지도 데이터 `songdo/songdo-data.js`는 송도 전체이고 `songbi/tools/build-map.js`가 함께 만듭니다.
- 점검: `node songdo/tools/check.js`(공짜 돈이 생기는지), `node songdo/tools/bot.js 8`(성향별 자동 플레이), `node songdo/tools/tune.js`(업종별 자리 수익), `node songdo/tools/day.js 카페`(달, 날씨, 시간대별 손님과 이익)
- 주소에 `?slot=이름`을 붙이면 저장 칸을 따로 씁니다.

## 한 척

- 배 한 척으로 여덟 바다, 스물네 단계를 도는 해전입니다. 바다마다 초소 두 곳을 차례로 치고 마지막에 항구를 빼앗습니다. 조종은 이동만 하고, 무기는 알아서 장전하고 쏩니다.
- 강화와 선체 교체, 항구의 공장·포대는 바다 위 어디서나 합니다. 목표 카드를 누르면 그곳까지 알아서 항해하고, 빈 바다에서는 더 빨리 갑니다.
- 격침한 돈은 바로 들어오고, 주변이 비면 적이 먼저 찾아옵니다. 두목은 물 위에 붉은 띠를 띄운 뒤 그 자리에 포탄을 쏟아붓고, 띠의 모양은 바다마다 다릅니다(`sim.js`의 `salvo`).
- 숫자와 글은 `ship/js/defs.js`, 규칙은 `ship/js/sim.js`(화면 없이 node로도 돌아감), 지도는 `ship/js/map.js`에 있습니다.
- 모양과 그림은 모두 코드로 만듭니다. 배와 무기 `ships.js`, 항구 `port.js`, 바다·하늘·섬 `sea.js`, 연기와 불꽃 `fx.js`, 갈매기와 돌고래 `life.js`입니다. 무기는 한 단계 오를 때마다 포신이 하나씩 늘어납니다.
- 점검: `node ship/tools/bot.js 3 mix 60`(판수, 전략, 분), 여러 전략을 한꺼번에 돌리려면 `sh ship/tools/runs.sh 50 1 "mix 1" "near 1"`. `early.js`는 첫 9분의 성장, `dock.js`는 큰 배가 우리 항구 포대 사이에 갇히지 않는지, `gap.js`는 적이 없는 빈 시간, `nav.js`는 뱃길이 막히는지, `siege.js`는 권장 전투력으로 초소와 항구를 부수는 시간, `loop.js`는 연달아 침몰하는지를 봅니다. `ship/tools/try.js`와 `shots.js`는 브라우저에서 화면까지 함께 돌려 보는 도구입니다.
- 스크립트를 고치면 `ship/index.html`의 `?v=` 숫자를 올립니다.
- 주소에 `?slot=이름`을 붙이면 저장 칸을 따로 씁니다.

## 한 대

- 비행기 한 대로 여덟 바다, 서른두 단계를 나는 공중전입니다. 바다마다 네 단계이고 마지막은 두목입니다. 무기는 알아서 겨누고 쏩니다. 하늘 싸움 단계에도 바다에 적 함선이 다니고, 기총과 미사일은 기수를 내리지 않아도 아래 배를 겨눕니다(`fly.js`의 `fleet`과 `DEP`).
- 조종은 톰 클랜시 헉스(H.A.W.X)처럼 합니다. 마우스나 화살표가 조종간(기울이기, 오르내리기)이고, W는 전속(누르고 있는 동안 계속), S는 감속, A와 D는 구르기, Q와 E는 기수를 천천히 돌리기, Shift는 반전입니다. 마우스와 자판을 같이 쓸 수 있습니다(`play.js`의 `steer`). S로 감속한 채 돌면 가던 쪽으로 미끄러지며 급하게 꺾이고(`tk`, `gk`), 화살표를 위로 계속 누르면 공중제비를 돕니다(`fly.js`의 `spin`). 마우스와 손가락은 가리킨 만큼만 기울고, 감속 중에만 공중제비가 됩니다. 구르는 빠르기는 기체마다 다릅니다(`ROLL`, 초당 70~130도). 기수 돌리기는 초당 약 18도입니다.
- 격추당해도 번 돈은 남습니다. 같은 단계에서 두 번 넘게 막히면 적의 공격이 15%씩 약해집니다. 끝까지 깨면 위험도를 올려 다시 돌 수 있습니다.
- 바다, 섬, 배, 항구, 불꽃, 소리는 한 척의 `ship/js`를 함께 씁니다. 한 척의 `defs`, `map`, `kit`, `ships`, `port`, `sea`, `fx`, `audio`, `life`, `view`를 고치면 한 대도 확인하고, `wing/index.html`에 적힌 `?v=`도 같이 올립니다.
- 숫자와 글은 `wing/js/air.js`, 규칙은 `wing/js/fly.js`(화면 없이 node로도 돌아감), 비행기와 두목의 모양은 `craft.js`, 하늘에서 보는 화면은 `wview.js`, 조작과 정비소는 `play.js`에 있습니다.
- 점검: `node wing/tools/bot.js 1 .7 1`(난이도, 솜씨, 씨앗)은 봇이 처음부터 끝까지 날아 봅니다. 앞에 `KEYS=1`을 붙이면 키보드로 누르듯 조종하고, `FULL=1`을 붙이면 전속을 계속 누릅니다. 여러 번 한꺼번에 돌리려면 `sh wing/tools/runs.sh "1 .7 1" "2 .8 4"`, 한 단계만 열두 번 돌리려면 `node wing/tools/one.js 8`입니다. `try.js`는 브라우저에서 화면까지 함께 돌려 보는 도구, `look.js`는 비행기 모양을 한 장에 모아 보는 도구입니다.
- 주소에 `?slot=이름`을 붙이면 저장 칸을 따로 씁니다.

## 하늘길

- 실제 지형으로 만든 대한민국 위를 나는 비행 시뮬레이터입니다. 일감 마흔 개(손님, 짐, 유람, 산불)를 받아 직접 뜨고 내리고, 번 돈으로 비행기 여덟 대를 바꿔 탑니다. 싸움은 없습니다.
- 조종은 한 대와 같습니다. 마우스나 화살표가 조종간, W와 S가 추력, T가 자동 조종(먼 길을 여섯 배 빠르게)입니다. 착륙과 물 뜨기는 자동 조종이 손을 떼고 직접 합니다.
- 숫자와 글은 `sky/js/air.js`, 규칙은 `flight.js`(화면 없이 node로도 돌아감), 공항·도시·명소의 자리는 `korea.js`, 땅의 높이는 `land.js`에 있습니다. 모양은 비행기 `liner.js`, 도시와 공항 `city.js`, 이름난 시설 `marks.js`, 고속도로 `roads.js`, 땅·바다·하늘 `world.js`, 화면 `skyview.js`입니다. `ship/js`의 `kit`과 `audio`를 함께 씁니다.
- 땅은 실제의 10분의 1 크기이고 높이는 조금 과장했습니다. `sky/data/height.png`가 높이, `cover.png`가 도시·마을·논밭·숲·물의 자리입니다(한 점이 실제 247m). 둘 다 `sky/tools/map/`의 `get.js`, `merge.js`, `cover.js`, `build.js`를 차례로 돌려 만든 것이라 직접 고치지 않습니다. `cover.js`에는 ESA WorldCover 2021 v200의 `Map.tif` 여섯 장(N33E123, N33E126, N33E129, N36E123, N36E126, N36E129, 모두 179MB, `https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/`)이 필요합니다.
- 이름표: 시·군·읍은 `korea.js`의 `K.CITY`(모든 시와 군, 인구 0은 읍과 새 도시), 큰 회사는 `marks.js`의 `LIST`(공장 모양이 있는 곳. 끝의 두 값이 모양과 색)와 `X.FIRMS`(이름만)에 있습니다. 공장 둘레는 `city.js`의 `indu`가 공장 지대로 바꿉니다. 회사 이름과 상표는 각 회사의 것이고 이 게임과 관계가 없습니다.
- 도시와 논밭의 자리는 실제이지만 건물 하나하나와 시골길은 만들어 낸 것입니다. 자료를 새로 만들면 `play.js`의 `VER`도 올립니다.
- 땅이 실제의 1/10이라 건물, 길, 차도 줄여 그립니다. 비율은 `korea.js`의 `K.SC`(건물과 길), `K.MS`(이름난 건물과 다리), `K.TS`(나무)입니다.
- 도시는 24m 구획(설계 치수로 72m)마다 용도(아파트, 사무실, 집, 학교, 공원, 공장)를 정합니다. 땅바닥 그림(`world.js`의 `cityG`)과 건물(`city.js`의 `gen`)이 같은 난수를 쓰므로 한쪽을 고치면 다른 쪽도 맞춥니다.
- 시골 마을의 집, 마당, 골목, 시골길은 휘어진 바둑판 하나로 정합니다. 집을 세우는 `city.js`의 `vil`·`rural`과 바닥을 칠하는 `world.js`의 `vil`·`rural`이 같은 셈이라 한쪽을 고치면 다른 쪽도 고쳐야 합니다.
- 땅·건물·나무의 사진 자료는 `sky/data/`의 `photo.webp`(위성 사진에서 산그늘을 뺀 바탕색), `ground.webp`(모래·풀·흙·바위·벽·지붕 등 27칸의 색), `detail.webp`(같은 칸의 기울기와 유리 자리), `leaf.webp`(잎 송이와 솔가지)입니다. `sky/tools/map/photo.py`와 `tex.py`로 만들고(numpy, Pillow 필요, 원본은 저장소에 없음), 읽어 쓰는 쪽은 `sky/js/photo.js`입니다. 바다 물결은 받는 파일 없이 `photo.js`가 계산합니다. 화질 낮음은 `photo.webp`와 `ground.webp`만 받습니다.
- 점검: `node sky/tools/bot.js 1 1`(난이도, 씨앗)은 자동 조종으로 모든 일감을, `node sky/tools/keys.js 1`은 자판만 누르는 사람처럼 모든 공항에 내려 봅니다. `sky/tools/try.js`는 브라우저에서 원하는 곳과 날씨를 찍어 보는 도구입니다.
- 스크립트를 고치면 `sky/index.html`의 `?v=` 숫자를 올립니다. 주소에 `?slot=이름`을 붙이면 저장 칸을 따로 씁니다.
- 회사 자리: © OpenStreetMap contributors(https://www.openstreetmap.org/copyright)에서 찾아 맞췄습니다.
- 토지 자료와 땅의 위성 사진(Sentinel-2 합성): © ESA WorldCover project / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. CC BY 4.0(https://creativecommons.org/licenses/by/4.0/), 게임에 맞게 줄이고 고쳤습니다.
- 땅과 벽의 사진 질감: Poly Haven(https://polyhaven.com), ambientCG(https://ambientcg.com). 둘 다 CC0입니다.
- 지형 자료: SRTM data courtesy of the U.S. Geological Survey. GMTED2010 data courtesy of the U.S. Geological Survey. ETOPO1: DOC/NOAA/NESDIS/NCEI > National Centers for Environmental Information, NESDIS, NOAA, U.S. Department of Commerce. Terrain Tiles was accessed on 2026-12-30 from https://registry.opendata.aws/terrain-tiles.

## 뱃길

- 섬 스물여덟 곳을 뱃길과 하늘길로 이어 도시로 키우는 경영 시뮬레이션입니다. 배와 비행기는 알아서 오가고, 하는 일은 길을 잇고 배를 늘리고 부두와 비행장을 넓히는 것입니다. 쓰는 것은 돈 하나입니다. 끝까지 두 시간 안팎입니다.
- 섬마다 나는 물건이 하나씩(곡식, 목재, 광석, 생선) 있고, 여러 물건이 들어오는 섬이 빨리 큽니다. 손님은 갈아타며 가고, 길이 막히면 돌아가거나 나서지 않습니다.
- 숫자와 글은 `route/js/defs.js`, 규칙은 `sim.js`(화면 없이 node로도 돌아감), 지도와 뱃길 찾기는 `rmap.js`, 마을·부두·비행장 모양은 `town.js`, 화면은 `rview.js`, 조작은 `play.js`에 있습니다. 바다·배·소리는 `ship/js`, 비행기는 `sky/js/liner.js`를 같이 쓰므로, 그 파일을 고치면 이 게임도 확인합니다.
- 섬이 보는 쪽과 비행장이 놓이는 쪽(`defs.js`의 `ISLES` 끝 두 값)은 서로 겹치지 않게 골라 둔 것입니다. 섬을 옮기면 앞바다가 다른 섬을 깎지 않는지 확인합니다.
- 점검: `node route/tools/bot.js 1 140 good -v`(씨앗, 몇 분, 성향 good·lazy·rush·mgr)는 자동으로 회사를 굴려 시대와 목표가 열리는 시각을 보여 줍니다.
- 스크립트를 고치면 `route/index.html`의 `?v=` 숫자를 올립니다. 주소에 `?slot=이름`을 붙이면 저장 칸을 따로 씁니다.
