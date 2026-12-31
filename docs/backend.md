# Talk Map 3~5단계 · Spring Boot와 MySQL

React가 처음 열릴 때 카드 목록 전체를 한 번 요청한다. 카드 선택과 편집은 브라우저에서 처리하며 작성 중인 문장과 위치는 Talk Map 서버에 보내지 않는다. 로그인한 경우에만 즐겨찾기, 설정과 명시적으로 저장한 문장을 계정에 연결한다. [5단계 사용법과 계정 API](accounts.md)를 참고한다.

## VS Code에서 실행

[Node.js 24](https://nodejs.org/), [JDK 21](https://adoptium.net/temurin/releases/?version=21), [Docker Desktop](https://www.docker.com/products/docker-desktop/) 또는 Docker Engine과 Compose v2가 필요하다. Docker를 먼저 실행한다. Gradle은 저장소의 Wrapper가 설치한다. 두 터미널 모두 저장소 최상위 폴더에서 시작한다.

**터미널 1 · 데이터베이스와 API**

```sh
node scripts/init-db.mjs
docker compose up -d --wait
cd backend
```

Windows PowerShell에서는 다음 명령을 사용한다.

```powershell
.\gradlew.bat bootRun
```

macOS나 Linux에서는 다음 명령을 사용한다.

```sh
./gradlew bootRun
```

처음 실행할 때는 Gradle과 의존성을 다운로드한다. 압축 해제 후 실행 권한이 없으면 `sh gradlew bootRun`으로 실행할 수 있다. `Started TalkMapApplication`이 표시되면 브라우저에서 http://127.0.0.1:8080/api/v1/catalog 를 열어 JSON을 확인한다.

**터미널 2 · 그림판**

```sh
cd frontend
npm ci
npm run dev:api
```

Vite가 출력한 Local 주소를 연다. **화면 설정 → 그림 목록 · 서버에서 불러옴**을 확인한다. ‘식당·카페’에서 물과 주세요를 누르고 크게 보여주기를 확인한다. 별도 프론트엔드만 사용하려면 `npm run dev`로 실행한다.

**다시 실행하거나 종료할 때**

같은 프로젝트에서는 비밀번호 생성과 의존성 설치를 매번 반복할 필요가 없다. 의존성이 바뀌면 npm ci를 다시 실행한다. 서버 두 개는 각 터미널의 Ctrl+C로 종료하고 저장소 최상위에서 `docker compose stop`을 실행한다. 재실행은 `docker compose up -d --wait`부터 시작한다.

## 설정과 문제 해결

- 초기화 스크립트는 임의의 앱용·관리자용 비밀번호를 루트의 .env에 생성한다. 기존 파일은 덮어쓰지 않는다. 기존 파일이 있다면 MYSQL_PASSWORD와 MYSQL_ROOT_PASSWORD를 서로 다른 임의의 64자리 16진수로 설정한다. 파일을 공유하거나 커밋하지 않는다.
- MySQL 데이터는 Docker 볼륨에 남는다. 최초 생성 후에는 .env만 변경해도 기존 DB 비밀번호가 바뀌지 않는다. 인증 오류가 나면 원래 .env와 연결 대상부터 확인한다. 기존 데이터가 필요하다면 볼륨을 삭제하지 않는다.
- 3306이 사용 중이면 루트 .env에 MYSQL_PORT=3307을 추가한 후 Compose와 API를 다시 시작한다. API는 기본 8080을 사용한다. 변경 시 Vite 프록시 대상도 함께 변경한다.
- 로컬 개발용으로 DB와 API는 127.0.0.1에서만 수신한다. 배포 빌드에서는 같은 출처의 /api/v1/ 하위 전체를 백엔드로 전달하도록 웹 서버를 구성한다. DB 인증 정보는 프론트엔드 환경 변수에 넣지 않는다.
- 서버가 꺼져 있거나 2초 안에 유효한 응답이 없으면 내장 그림으로 전환한다. 현재 화면의 선택을 보호하기 위해 도중에 카드를 교체하지 않는다. 복구 후 새로고침하면 서버에 다시 연결되며 담은 그림은 비워진다. 이 기능은 사이트 자체를 네트워크 없이 처음 여는 기능과는 별개다.

## API와 데이터 관리

`GET /api/v1/catalog`는 공통 표현 배열 common과 분류 배열 categories를 반환한다. 각 분류는 id, name, cards를 포함하며 카드는 id, label, image로 구성된다. image는 프론트엔드 public/cards 안의 파일명이다. 정상 응답은 HTTP 200이며, 실행 중 DB 접근 실패 시 HTTP 503과 일반 오류 문구를 반환한다. POST는 허용하지 않는다.

| 테이블 | 역할 |
| --- | --- |
| card_category | 공통 표현, 기본 표현, 장소 네 종류의 이름과 순서 |
| aac_card | 카드별 고유 ID, 문구, 그림 파일명, 사용 여부 |
| category_card | 카드와 분류의 다대다 관계 및 분류 안의 순서 |

Spring JDBC로 정렬된 목록을 한 번에 읽는다. Flyway가 첫 실행에 V1 스키마와 V2 초기 데이터(64개), V3 계정·문장·그림 목록, V4 수정 문장 열을 적용한다. 기존 DB에도 미적용 버전만 순서대로 적용한다. 추가 변경은 backend/src/main/resources/db/migration 에 V5부터 새 파일로 작성한다.

즐겨찾기는 카드 ID에 연결된다. 같은 의미라면 ID를 유지한다. 공통 표현 4개의 ID와 순서, 분류 5개의 ID는 앱과 합의한 값이다. 각 분류는 최소 한 개의 활성 표현이 필요하다. 그림은 내장 목록에 있는 파일만 허용한다. 새 그림을 배포하거나 내장 상태에서도 변경 사항을 반영하려면 frontend/src/cards.ts와 그림 파일, 라이선스도 함께 갱신한다. 서버에서 비활성화해도 내장 목록은 별도 업데이트 전까지 기존 내용이 남는다.

## 검증 명령

- MySQL 실행 후 backend에서 `./gradlew build`를 실행한다. Windows에서는 `.\gradlew.bat build`를 사용한다. 테스트 중 데이터 변경은 트랜잭션으로 롤백한다. 이미 끝난 테스트를 강제로 재실행하려면 --rerun-tasks 옵션을 사용한다.
- frontend에서 `npm test`와 `npm run build`를 실행한다. Chromium 설치 후 `npm run test:ui`로 독립 그림판을 확인한다.
- 기본 데이터가 적용된 API를 실행하고 frontend에서 `npm run test:api`를 실행한다. 초기 데이터와 내장 목록의 일치 여부는 실제 서버로 검증하고, 신규 카드와 장애 상황, 계정별 화면 동작은 테스트 응답을 사용한다. 두 브라우저 테스트는 같은 포트를 사용하므로 순서대로 실행한다.
