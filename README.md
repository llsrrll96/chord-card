# Chord Card 🎸

기타 음 이름 암기용 랜덤 카드 앱. React + Vite, DB 없음.

## 기능

- **연습 방식**
  - 음 카드: 음 이름이 크게 나오면 기타에서 잡아 보기
  - 지판 누르기: 음 이름이 나오면 지판에서 그 위치를 탭 (6번줄 / 5번줄 / 둘 다)
- **음 종류**: 기본음(7) / 샵·플랫(14, ♯ ♭ 악보 기호) / 전체(21)
- **코드 외우기** (상단 탭): 핵심 운지법만 추려서 외우기 — 기본 8 · 7th 5 · m7 4 · maj7 5 · sus4 3 · 바레 8 (총 33개, F7·Fm7·F♯m7·B♭ 포함)
  - "핵심" 필터: 자주 쓰는(★★★) 코드 11개. 바레 코드(F, Bm 등)는 따로 익히도록 "바레"에만 있음
  - 코드마다 "자주 쓰는 정도"(★) 표시 — 대중음악 코드 통계(Hooktheory 등)와 교습 목록을 참고한 대략적 우선순위
  - 목록(유형 필터, 외운 정도 표시) → 상세(운지표·구성음·팁, 이전/다음, "외웠어요") / 플래시카드
  - 퀴즈 방식 2가지: 운지표 → 이름 고르기 / 이름 → 운지표 고르기 (목록 하단에서 선택)
  - 퀴즈: 운지표를 보고 코드 이름 고르기 (문제당 10초, 못 외운 코드·자주 틀린 코드가 더 자주 나옴) → 결과 → "틀린 코드만 다시"
  - "아는 코드 체크"와 외운 정도·퀴즈 통계는 브라우저(localStorage)에 저장
  - 손가락 번호 색: 1 빨강 · 2 주황 · 3 노랑 · 4 초록
- **주간 랭킹** (상단 "랭킹" 탭): 지판 누르기 · 전체 음 · 10장 · 장당 10초 · 힌트 없음으로 한 판 → **정답 많은 순, 정답 수가 같으면 시간이 빠른 순** (6번줄 / 5번줄 / 둘 다 따로)
  - 기록 = 카드마다 누르는 데 걸린 시간의 합 + 오답·시간 초과·건너뜀 1장당 **+5초**. 정답 **8장 이상**이고 끝까지 마쳐야 등록 가능 (숫자는 아래 "랭킹 규칙 바꾸기"의 환경변수로 조절)
  - 결과 화면에서 닉네임(최대 10자)을 입력해 등록, 닉네임당 가장 좋은 기록(정답 수 → 시간) 하나만 유지
  - **매주 월요일 00:00(한국 시간)** 에 새 파일로 넘어가 초기화 (지난 주 파일은 3주 뒤 자동 삭제)
  - 순위는 서버에 저장 → 아래 "랭킹 켜기" 참고. 저장소가 없으면 순위표에 안내만 나오고 나머지는 그대로 동작
- **배경 테마**: `public/themes/jjanggu/`, `public/themes/naruto/` 폴더에 이미지를 넣으면(여러 장 가능, 파일 이름 자유) "짱구"/"나루토" 테마가 켜짐(이미지가 없으면 선택 불가, 여러 장이면 테마 창에서 고름). 오른쪽 옆 "테마" 버튼 → 겨울(눈 내리는 밤 + 눈 쌓인 얼음빛 버튼, **처음 기본값**) / 오로라(예전 기본) / 닌자 마을 / 크레용 낙서 (CSS·SVG로 그린 오리지널 배경) / 내 이미지(고른 사진을 이 기기에만 저장). 선택은 브라우저에 저장
- 카드 개수, 카드당 제한 시간 설정 (기본 2초, 지판 모드는 8초 / 0초 = 타이머 없음)
- 지판은 실제 기타처럼 헤드스톡·넛·프렛·인레이가 있고, 화면 폭 640px 이상이면 **가로**(연주자 시점: 넛이 왼쪽, 1번줄이 위), 그보다 좁으면 **세로**(헤드스톡이 위)로 자동 전환
- 지판 모드: 정답이면 청록색 표시, 오답·시간 초과면 정답 위치를 보여 주고 다음 카드로
- **힌트 보기**(지판 모드): 눈 아이콘 / `H` 키로 켜고 끔. 켜면 선택한 줄의 0~12프렛 위치마다 음 이름이 표시됨 (♭ 문제는 ♭ 표기). 기본은 항상 꺼짐(기억하지 않음). 힌트를 쓴 카드 수는 결과 화면에 "힌트 사용 n"으로 표시
- 조작: `→` / `Enter` 다음(건너뛰기), `Space` 일시정지, `Esc` 종료

## Docker로 실행

```bash
# 개발 (핫 리로드)  → http://localhost:5173
docker compose --profile dev up --build

# 배포 형태 확인 (nginx) → http://localhost:8080
docker compose --profile prod up --build

# 테스트만
docker compose --profile test run --rm test
```

종료: `Ctrl+C` 후 `docker compose --profile dev down`

휴대폰에서 확인하려면 같은 와이파이에서 `http://<PC의 IP>:5173` 으로 접속합니다.

## Docker 없이

```bash
npm install
npm run dev     # 개발
npm test        # 테스트
npm run build   # dist/ 생성
```

## 배포 (Cloudflare)

`main` 브랜치에 push 하면 자동 빌드·배포됩니다. (`wrangler.jsonc` 에 `dist/` 가 정적 에셋으로 지정돼 있습니다.)

### 랭킹 규칙 바꾸기 (환경변수)

| 변수 | 뜻 | 기본 |
|---|---|---|
| `RANK_COUNT` | 카드 수 | 10 |
| `RANK_SECONDS` | 카드당 제한 시간(초) | 10 |
| `RANK_MIN_CORRECT` | 기록으로 인정할 최소 정답 수 (비우면 카드 수의 80%) | 8 |
| `RANK_PENALTY_SEC` | 오답·시간 초과·건너뜀 1장당 더해지는 초 | 5 |

- **배포(Cloudflare)**: `wrangler.jsonc`의 `vars`를 고치고 push
- **로컬 Docker**: `RANK_COUNT=5 docker compose --profile dev up`, 또는 프로젝트 루트 `.env` 파일에 `RANK_COUNT=5` (`npm run dev`도 `.env`를 읽음)
- 규칙은 서버가 기준이고 화면은 서버가 알려 주는 값을 따르므로 화면 쪽은 따로 고칠 게 없음. 값이 숫자가 아니거나 범위(카드 1~100, 시간 1~60초, 패널티 0~60초)를 벗어나면 기본값 사용
- 카드 수·제한 시간을 바꾸면 순위표 파일이 새로(`rank:<주>:<줄>:<장수>x<초>`) 시작되어, 다른 규칙의 기록이 섞이지 않음. 최소 정답·패널티만 바꾸면 기존 순위표를 그대로 씀

### 랭킹 켜기 (Cloudflare KV, 처음 한 번)

랭킹 기록은 Cloudflare Worker(`worker/`)가 KV에 **주 × 줄 × 규칙마다 JSON 한 덩어리**(`rank:2026-12-28:6:10x10`)로 저장합니다.
KV를 연결하기 전에도 배포는 정상이고, 랭킹 탭에는 "저장소가 아직 연결되지 않았어요"가 표시됩니다.

```bash
npx wrangler login                          # 처음 한 번
npx wrangler kv namespace create RANKING    # 출력되는 id 복사
```

`wrangler.jsonc` 맨 아래 `// "kv_namespaces": [...]` 줄의 `//` 를 지우고 `여기에_KV_ID` 를 위 id로 바꾼 뒤 push 하면 켜집니다.

- 개발(`npm run dev`)과 `npm run preview`에서는 같은 API 코드가 돌고, 기록은 `.data/ranking.json` 파일에 저장됩니다 (git 제외). Docker `prod`(nginx)에는 서버가 없어 랭킹이 꺼진 상태로 보입니다.
- KV는 동시에 두 명이 거의 같은 순간에 등록하면 한쪽이 덮어써질 수 있고, 클라이언트가 보내는 기록이라 작정하고 조작하면 막을 수 없습니다(범위·하한 검사만 함). 친구들끼리 쓰는 용도에 맞춘 구성입니다.

## 구조

```
src/
  lib/deck.js          음 목록, 셔플, 덱 생성
  lib/fretboard.js     음 → 프렛 위치 계산 (표준 튜닝), 정답 판정
  lib/chords.js        코드 33개 운지 데이터, 구성음 표기, 바레 감지, 손가락 색
  lib/chordProgress.js 외운 정도 저장, 퀴즈 출제(가중치)
  lib/themes.js        배경 테마 저장, 내 이미지 축소
  lib/ranking.js       랭킹 규칙·주(週) 계산·점수·검증 (브라우저·서버 공용)
  lib/rankingApi.js    랭킹 API 호출, 닉네임 저장
  worker/              Cloudflare Worker: ranking-api.js(저장소 무관 API), index.js(진입점)
  vite.config.js       public/themes 이미지 목록(themes/index.json) 생성 플러그인
  theme.css            테마 배경 그림, 옆 버튼·선택창 스타일
  components/          Setup / Play / Fretboard(세로·가로) / End ...
                       ChordStudy / ChordList / ChordDetail / ChordQuiz / ChordResult / ChordDiagram
                       RankingSection / RankBoard / RankResult
  hooks/useMediaQuery  화면 폭에 따라 가로/세로 전환
  index.css            디자인 토큰(CSS 변수) + 스타일
```
