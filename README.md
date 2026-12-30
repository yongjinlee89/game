# 오락실

만든 게임을 한 화면에서 고르는 첫 화면과, 좀비 전략 게임 **송비**, 경영 게임 **송도 재벌**, 해전 게임 **한 척**이 들어 있습니다.

## 실행

설치할 것 없이 Node.js 18 이상만 있으면 됩니다.

```bash
node server.js     # http://localhost:7890
```

- **송비**(`songbi/`), **송도 재벌**(`songdo/`), **한 척**(`ship/`)은 이 저장소 안에 있어 바로 열립니다.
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
