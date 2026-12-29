# 오락실

만든 게임을 한 화면에서 고르는 첫 화면과, 좀비 전략 게임 **송비**가 들어 있습니다.

## 실행

설치할 것 없이 Node.js 18 이상만 있으면 됩니다.

```bash
node server.js     # http://localhost:7890
```

- **송비**는 이 저장소 안(`songbi/`)에 있어 바로 열립니다.
- **삼국지, 패권, 디팬스, 경제게임, 달무티**는 각자 저장소가 따로 있습니다. 이 폴더 옆에 `sam`, `패권`, `디팬스`, `컴퍼니`, `달무티` 폴더가 있고 `npm install`이 되어 있으면, 카드를 누를 때 그 게임 서버를 자동으로 켭니다.
- 폴더가 없으면 인터넷에 배포된 주소로 이동합니다.

첫 화면은 정적 파일이라 `index.html`, `hub/`, `songbi/`만 올려도 동작합니다. Render에는 `npm start`로 올리면 됩니다.

## 게임 추가

`index.html`의 `GAMES`에 한 줄을 넣고 장면 그림을 `hub/<id>.jpg`(960×540)로 둡니다. 서버를 자동으로 켜려면 `server.js`의 `GAMES`에도 추가합니다.

## 송비

- 밸런스 숫자는 `songbi/js/defs.js`에 모여 있습니다.
- 지도는 `songbi/tools/build-map.js`가 만듭니다. `map.js`는 직접 고치지 않습니다.
- 지도 데이터 © OpenStreetMap contributors
