# 고치다

집에 고장 난 곳이 있을 때 네 가지 질문에 답하면 수리 기사에게 보낼 글을 만들어 주는 앱입니다. 받은 견적을 적어 두면 같은 기준으로 비교합니다. iOS, Android, 웹에서 같은 코드로 동작합니다.

## 하는 일

| 화면 | 내용 |
|---|---|
| `/` | 무엇이 고장 났는지 고릅니다. 만든 요청서 목록도 여기 있습니다. |
| `/new` | 상태, 장소, 시기, 사진을 한 화면에 하나씩 묻습니다. 답은 주소에 쌓여 뒤로 가기가 앞 질문으로 갑니다. |
| `/request` | 결론, 먼저 할 일, 보낼 글, 받은 견적 순서로 보여 줍니다. |
| `/safety` | 탄 냄새, 가스, 물이 샐 때 먼저 할 일입니다. |

- 결론은 「바로 부르기」, 「수리 맡기기」, 「먼저 확인하기」 셋 중 하나입니다.
- 탄 냄새와 가스 냄새는 첫 화면에서 바로 누를 수 있고, 질문을 멈추고 대피와 119 신고부터 안내합니다. 가스는 신고 안내에서 끝나며 요청서를 만들지 않습니다.
- 보낼 글에는 답한 것만 들어갑니다. 보내기 전에 고칠 수 있습니다.
- 견적은 금액만 비교하지 않고 부품값, 출장비, 보증 기간이 빠졌는지 함께 알려 줍니다. 아직 모르는 것은 물어볼 말을 만들어 복사합니다.
- 요청서와 사진은 기기에만 저장합니다. 요청서마다 따로 저장해서 자리가 모자라면 사진부터 빼고 글과 견적은 남깁니다. iOS와 Android에서 사진 분석을 켰을 때만 사진을 Google로 보냅니다.

기사를 연결해 주는 기능은 없습니다. 글은 문자나 채팅으로 직접 보냅니다.

## 근거

- 원인과 조치는 흔한 경우를 정리한 것이고 `src/logic/catalog.ts`에 있습니다. 현장을 보고 내린 진단이 아닙니다.
- 금액 범위는 팀이 정한 대략값이고 `src/data/repairPriceGuides.ts`에 있습니다. 조사 출처가 없어 화면에서 시세라고 부르지 않고, 증상에 맞는 작업이 있을 때만 보여 줍니다.

## 사진 분석

`EXPO_PUBLIC_GEMINI_API_KEY`가 있으면 iOS와 Android에서 Gemini가 사진을 읽고, 의심되는 곳을 보낼 글에 더합니다. 이때 사진은 Google로 전송됩니다. 45초 안에 답이 없거나 한도를 넘으면 이유를 알리고, 답한 내용만으로 요청서를 만듭니다. 예시 결과로 대신하지 않습니다.

`EXPO_PUBLIC_` 값은 앱 파일에 그대로 들어갑니다. 웹은 키를 읽지 않는 `src/services/photoReading.web.ts`를 쓰므로 웹 묶음에는 키가 들어가지 않습니다. iOS와 Android 앱에는 들어가므로 키를 넣은 앱은 다른 사람에게 나눠 주지 마세요. 나눠 주려면 키를 숨기는 서버가 필요합니다.

## 실행

```bash
npm install
npx expo start        # 개발 서버. w를 누르면 웹
npm test              # 판정, 보낼 글, 견적 비교, 저장 기록 읽기
npx tsc --noEmit
npm run lint
npx expo export -p web   # dist/에 웹 파일 생성
```

`npm test`는 TypeScript 파일을 바로 실행하므로 Node 22.18 이상이 필요합니다.

## 구조

| 경로 | 내용 |
|---|---|
| `src/app/` | 화면(expo-router) |
| `src/logic/` | 고장 목록, 보낼 글, 견적 비교. 화면 코드 없이 시험함 |
| `src/services/` | 사진 고르기, 사진 분석, 공유와 복사 |
| `src/context/RequestsContext.tsx` | 요청서 저장(AsyncStorage) |
| `src/components/`, `src/theme/` | 화면 부품, 색과 글자 크기 |
| `scripts/logic.test.ts` | 시험 |

## 개발 순서

이 프로젝트는 안정적인 `main`과 짧게 유지하는 Topic 브랜치를 중심으로 한 **GitHub Flow**를
사용합니다. Expo 모바일 배포 버전은 `main`의 Git 태그로 관리하고, 긴급 배포 수정에만
`hotfix/*` 브랜치를 사용합니다.

- 작업 전 GitHub Issue 생성
- `main`에서 `feature/<issue>-<slug>`, `fix/<issue>-<slug>` 등 목적별 브랜치 생성
- Conventional Commit 형식으로 커밋하고 작업 중에도 지속적으로 push
- Draft PR에서 리뷰와 `npm run lint`, `npx tsc --noEmit` 검증
- 검증된 변경만 `main`에 Squash merge하고 배포 시 `vX.Y.Z` 태그 생성

세부 규칙과 명령어는 [Gochida 브랜치 전략](docs/BRANCH_STRATEGY.md)을 참고하세요. 전략은
[Git 브랜치 전략 (feat. Git Flow, Github Flow)](https://hudi.blog/git-branch-strategy/)의
GitHub Flow 원칙을 현재 프로젝트 운영 방식에 맞게 적용했습니다.

## 라이선스

이 프로젝트는 개인 및 학습 목적으로 제작되었습니다.
