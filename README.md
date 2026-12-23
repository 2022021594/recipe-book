# 요리 도전과제

한국·일본 요리를 트리로 열어 가며 기록하는 iOS 앱 (Expo SDK 58, TypeScript, Expo Router).

## 아이폰에서 실행 (Expo Go, Apple 유료 가입 불필요)

1. PC에 Node.js 22 LTS 이상, 아이폰에 App Store의 **Expo Go**(SDK 58)를 설치한다.
2. 저장소를 받은 폴더에서:

   ```
   npm ci
   npx expo start
   ```

3. PC와 아이폰을 같은 Wi-Fi에 두고, 아이폰 카메라로 터미널의 QR 코드를 읽는다.
   연결이 안 되면 `npx expo start --tunnel`을 쓴다.

## 검사

```
npm run typecheck
npm test
```

## 구조

| 위치 | 내용 |
| --- | --- |
| `src/content/data/` | 요리·소분류 JSON (읽기 전용 콘텐츠) |
| `src/content/schema.ts`, `validate.ts` | zod 스키마, requires 검사 |
| `src/domain/progress.ts` | 상태 4가지와 해금 규칙 |
| `src/storage/database.ts` | 기기 안 SQLite |
| `src/app/` | 화면 (나라 선택, 홈 트리, 요리 상세, 설정) |
| `src/i18n/` | 한국어·일본어 화면 문구 |

## 레시피 상태

1.0 초안 요리 36개(나라마다 18개)가 들어 있다. 목록은 **초안**이라 하민 님이 확정하기 전까지 바뀔 수 있다.
모든 레시피는 `reviewed: false`이다. 작성 에이전트가 자료 2곳 이상을 보고 직접 쓴 문장이고, 다른 에이전트가 교차 검토했지만
사람이 확인한 뒤에만 `reviewed: true`로 바꾼다.
요리 `id`는 출시 뒤에는 바꾸거나 다시 쓰지 않는다.
단위는 한국어로 적고 일본어 화면에서는 `src/i18n/units.ts`로 바꿔 보여 준다.

## 클라우드 빌드

`eas.json`만 준비해 두었다. Expo/Apple 계정을 만든 뒤, `app.json`에 `ios.bundleIdentifier`를 정하고 `eas build`를 실행한다.
