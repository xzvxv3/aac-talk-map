# Talk Map

[개발 계획](docs/talk-map-plan.md) · 그림으로 의사를 전달하는 모바일 웹 시제품

Node.js 24 환경에서 다음 명령을 실행한다.

```sh
cd frontend
npm ci
npm test
npm run build
npm run dev -- --host 0.0.0.0
```

기본 표현 또는 장소를 선택한 뒤 그림을 누른다. 상단에 담은 그림을 누르면 이동과 삭제가 가능하다. ‘크게 보여주기’에서 그림 순서를 확인한다. 선택 내용과 설정은 메모리에만 유지되며 새로고침하면 사라진다.

첫 단계는 별도 서버 계정, 위치 정보, API 키가 필요 없다. 지도, TTS, 백엔드, 설치형 앱은 후속 단계다. 카드 의미는 사용자와 전문가 검토가 필요한 예시이며 의학적 판단에 사용하지 않는다.

## 자료

- 그림 목록은 frontend/src/cards.ts에서 관리한다. WebP 그림은 Microsoft Fluent Emoji (MIT, @lobehub/fluent-emoji-3d 1.1.0 제공)이며 [라이선스](frontend/public/cards/LICENSE.txt)를 동봉했다. 물컵 SVG는 프로젝트에서 제작했다.
- Noto Sans KR Variable은 [OFL](frontend/public/font-license.txt)에 따라 로컬에서 제공한다.
