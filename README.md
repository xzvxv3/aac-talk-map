# Talk Map

[개발 계획](docs/talk-map-plan.md) · 그림으로 의사를 전달하는 모바일 웹 시제품

## 4단계 · 지도에서 찾기

[카카오 지도 연결 및 사용 방법](docs/map.md) · 그림판 상단에서 장소를 검색하고 핀 또는 목록을 누르면 해당 유형의 AAC 카드가 열린다. 이미 담은 그림은 유지된다.

JavaScript 키가 없으면 가상 장소 7곳이 있는 예시 지도를 사용한다. 실제 지도는 frontend/.env.local에 VITE_KAKAO_MAP_KEY를 설정하고 웹 도메인을 등록한 뒤 Vite를 재시작하면 사용할 수 있다. 두 실행 모드 모두 지도 기능을 지원한다.

## 실행 방법

- **DB 연동** — [VS Code 실행 가이드 및 API 명세](docs/backend.md)를 따라 MySQL 8.4와 Spring Boot를 먼저 실행하고 프론트엔드를 `npm run dev:api`로 연다.
- **그림판만 실행** — Node.js 24 환경에서 다음 명령을 실행한다. 이 모드는 내장된 카드 64개를 사용한다.

```sh
cd frontend
npm ci
npm test
npm run build
npm run dev -- --host 0.0.0.0
```

## 2단계 · 그림판 사용법

- 네 가지 공통 표현(네, 아니요, 도와주세요, 그만해 주세요)은 어느 메뉴에서나 맨 앞에 있다. 기본 표현과 네 장소에 각각 12개씩, 공통 표현을 포함해 총 64개다.
- 그림을 누른 순서대로 상단에 담는다. 같은 그림을 여러 번 담을 수도 있다. 상단에 담은 그림을 누르면 순서 변경과 개별 삭제가 가능하다. ‘전체 지우기’도 ‘되돌리기’로 복구할 수 있다.
- ‘크게 보여주기’를 누르면 선택한 그림과 문구만 확대된다. ‘돌아가기’ 또는 Esc로 닫는다.
- 별을 누르면 즐겨찾기에 추가되고 다시 누르면 해제된다. 공통 표현은 이미 모든 메뉴에 포함되어 별이 없다. 화면 설정에서 그림과 카드 글자 크기를 각각 조절한다.
- 즐겨찾기 ID와 두 화면 설정은 현재 브라우저의 localStorage에 남는다. 공용 기기에서는 민감한 표현을 즐겨찾기에 넣지 않도록 주의한다. 저장이 차단되면 현재 화면에서만 유지된다. 담은 그림과 편집 이력은 새로고침하면 사라진다.

## 검증

frontend 폴더에서 단위 테스트와 빌드는 위의 명령으로 실행한다. 모바일 화면과 데스크톱 화면의 Chromium 자동 테스트는 다음과 같이 실행한다.

```sh
npx playwright install chromium
npm run test:ui
```

시스템 Chromium을 쓰면 설치를 생략하고 CHROMIUM_PATH 환경 변수에 실행 파일 경로를 지정한다. 테스트 서버는 127.0.0.1의 5183 포트를 사용한다. 실제 참여자를 위한 검증 과제는 [사용성 점검표](docs/usability.md)를 참고한다.

현재 단계는 별도 서버 계정, 위치 정보, API 키가 필요 없다. TTS, 관리자 기능, 설치형 앱은 후속 단계다. 카드 의미는 사용자와 전문가 검토가 필요한 예시이며 의학적 판단에 사용하지 않는다.

## 자료

- 내장 그림 목록은 frontend/src/cards.ts에서 관리한다. WebP 그림은 Microsoft Fluent Emoji (MIT, @lobehub/fluent-emoji-3d 1.1.0 제공)이며 [라이선스](frontend/public/cards/LICENSE.txt)를 동봉했다. 물컵 SVG는 프로젝트에서 제작했다.
- Noto Sans KR Variable은 [OFL](frontend/public/font-license.txt)에 따라 로컬에서 제공한다.
