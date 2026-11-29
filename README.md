# 파이썬 방탈출

Python을 **직접 코드로 풀어** 잠긴 방을 탈출하는 3D 웹 게임입니다. 수업용(3차시 × 3미션)으로 만들었고, 시작 화면에서 학습 코스(방)를 고릅니다.

| 코스 | 방 | 대상 |
| --- | --- | --- |
| 입문 | 코드 연구소 B-3 기록실 | Python을 처음 배우는 학생. 시작 코드(틀)를 줍니다. |
| 심화 | 하늘마루 기상 관측소 (`?room=data-lab`) | Python을 이미 아는 학생. pandas·matplotlib을 **스타터 코드 없이** 처음부터 작성합니다. |

차시는 미션 수첩의 탭에서 순서와 상관없이 고를 수 있습니다.

- 3D 방(Three.js) 곳곳의 종이를 찾아 **수집**하면, 그 종이의 데이터가 Python 변수로 준비됩니다.
- 미션 수첩에서 브라우저 안의 진짜 Python([Pyodide](https://pyodide.org))으로 코드를 실행·제출합니다.
- 미션을 풀 때마다 자물쇠에 숫자가 켜지고, 한 차시의 미션 3개를 모두 풀면 그 자물쇠가 열립니다.

| 차시 | 자물쇠 | 미션 |
| --- | --- | --- |
| 1차시 · 출력 · 변수 · 문자열 | 청동 | 터미널 깨우기(print, 문자열 +, \*) / 전력 복구(사칙연산, //, %) / 출입 카드 해독(인덱싱, 슬라이싱, int) |
| 2차시 · 조건문 · 반복문 | 은 | 온도 경보 장치(if/elif/else) / 혼잡일 세기(for, 누적) / 금고 다이얼(while) |
| 3차시 · 리스트 · 딕셔너리 · 함수 | 금 | 창고 상자 정리(sorted, max) / 보안 책임자 찾기(딕셔너리) / 최종 암호 생성기(def, return) |

### 심화 코스: 하늘마루 기상 관측소

| 차시 | 자물쇠 | 미션 |
| --- | --- | --- |
| 1차시 · DataFrame 탐색 · 조건 필터링 | 구름 | 관측 일지 복원(`read_csv`, `shape`, `isna`, `unique`) / 열대야 추적(불리언 인덱싱, 0건 그룹 처리, `idxmax`) / 호우 경보 판정(`fillna`, `&`·`|` 복합 조건, 다중 정렬) |
| 2차시 · 병합 · 그룹 집계 · 데이터 정제 | 비 | 매점 매출 정산(`merge`, `groupby`, 천 단위 서식) / 요일의 비밀(`to_datetime`, `.dt`, 주차별 증감률) / 찢어진 장부 복원(`str.strip`, `drop_duplicates`, `transform`, `fillna`) |
| 3차시 · matplotlib 시각화 | 번개 | 기온 추세 보고서(`plot`, `axhline`, `legend`) / 매점 대시보드(`subplots`, `bar`, `barh`) / 숨은 신호 해독(`concat`, 형식 변환, `scatter` → 그래프에 암호 숫자가 떠오름) |

데이터에는 일부러 함정을 넣었습니다: 뒤섞인 행 순서, 결측치, 경계값, 0건인 그룹, 공백이 섞인 상품 이름, 공백을 지워야 드러나는 중복 행, 서로 다른 형식의 센서 기록.

**그래프 채점:** 제출하면 `__chart_summary()`가 그래프를 글자로 요약해 정답 그래프의 요약과 비교합니다. 비교 항목은 그래프 칸 수, 칸별 제목·축 이름 유무, 선 이름과 y값(순서 포함), 막대 이름·길이(위치 순서), 산점도 좌표, 범례입니다. 색, 굵기, 글자 내용은 자유입니다.

그래프 한글은 나눔고딕(OFL, KS X 1001 한글 2,350자만 남긴 750KB, `public/fonts/`)을 Pyodide에 등록해 표시합니다.

## 채점 방식

1. 학생 코드와 정답 코드를 **같은 데이터**로 실행해 출력을 비교합니다. 다르면 몇 번째 줄이 다른지 알려 줍니다.
2. 미션별 **필수 문법**(예: `while` 사용)을 코드 구조(AST)로 확인합니다.
3. 값을 바꾼 **숨은 시험 데이터**로 한 번 더 실행합니다. 답을 손으로 계산해 `print(10480)`처럼 적으면 여기서 걸립니다.

오류가 나면 한국어 설명과 줄 번호를 보여 주고, 무한 반복은 6초 뒤 자동으로 멈춥니다. `input()`은 사용할 수 없습니다.

## 실행

```bash
npm install
npm run dev        # http://127.0.0.1:5188
npm test           # 전체 탈출 플레이 테스트 (Playwright)
npm run build      # dist/ 에 배포용 파일 생성
```

진행 기록(수집 자료, 해결한 미션, 작성 코드, 플레이 시간)은 학생 브라우저의 localStorage에 저장됩니다. 컴퓨터가 바뀌면 처음부터 시작하지만, 차시 탭을 눌러 원하는 차시부터 풀 수 있습니다.

## 배포 (GitHub Pages)

```bash
npm run deploy     # 빌드 후 dist/를 gh-pages 브랜치로 푸시
```

저장소 **Settings → Pages**에서 Source를 `gh-pages` 브랜치 `/ (root)`로 설정합니다. 상대 경로(`base: './'`)로 빌드하므로 `https://<계정>.github.io/<저장소>/`에서 그대로 동작합니다.

Python 실행기(Pyodide, 약 10MB, 심화 코스는 pandas·matplotlib 포함 약 30MB)는 jsDelivr CDN에서 받으므로 학교 네트워크에서 `cdn.jsdelivr.net` 접속이 허용되어야 합니다. 한 번 받으면 브라우저 캐시를 씁니다.

## 미션·차시·방 추가하기

콘텐츠는 모두 `src/content/` 아래 데이터 파일에 있습니다. 코드를 고치지 않고 늘릴 수 있습니다.

```
src/content/
  types.ts                  # RoomDef, PeriodDef, MissionDef, PaperDef 타입
  rooms/index.ts            # 방 목록 (?room=<id> 로 선택)
  rooms/codeLab/            # 입문 코스
    data.ts                 # 가짜 데이터 + 숨은 시험 데이터
    papers.ts               # 방 안 종이: 위치, 내용, Python 변수
    missions.ts             # 차시와 미션
  rooms/dataLab/            # 심화 코스 (같은 구조, 데이터는 시드로 생성)
```

**미션 추가:** `missions.ts`의 차시 `missions` 배열에 항목을 넣습니다. 필요한 필드:

- `papers` — 수집해야 하는 종이 id
- `starter` — 처음 보여 줄 코드
- `solution` — 정답 코드 (기대 출력을 계산하는 데 씀)
- `hiddenVariants` — 같은 변수 이름에 다른 값을 넣은 시험 데이터
- `requires` — 필수 문법: `node`(AST 노드 이름), `call`(함수 이름), `def`(함수 정의)
- `hints`, `digit`(자물쇠 숫자)

**차시 추가:** `PERIODS`에 차시를 하나 더 넣으면 문에 자물쇠가 하나 더 생깁니다.

**종이 추가:** `papers.ts`에 위치(`position`, `rotation`)와 내용(`blocks`), 변수(`variables`)를 적습니다.

**방 추가:** `rooms/<새방>/`을 만들고 `rooms/index.ts`의 `ROOMS`에 추가합니다.

검증: 개발 서버에서 콘솔에 `await __PY_ESCAPE__.verifyAll()`을 실행하면 모든 정답 코드가 통과하는지, 시작 코드가 오답인지 확인할 수 있습니다.

### 패키지를 쓰는 방

`RoomDef.packages`(예: `['pandas', 'matplotlib']`)에 적은 패키지는 방에 들어갈 때 미리 내려받고, matplotlib이 있으면 한글 글꼴도 등록합니다. 그 밖의 패키지는 학생 코드의 `import`를 보고 자동으로 받습니다. 그래프는 결과 창에 이미지로 나옵니다(`plt.show()` 생략 가능).

그래프 미션은 `harness: '__chart_summary()'`로 채점합니다. 방 분위기(벽 색, 소품, 터미널 제목)는 `RoomDef.theme`에서 바꿉니다.

## 구조

| 경로 | 역할 |
| --- | --- |
| `src/game/Game.ts` | 전체 흐름: 입력, 수집, 실행·채점, 자물쇠·문 연출 |
| `src/scene/` | 3D 방 (절차적 모델, 캔버스 텍스처), 둘러보기 조작 |
| `src/python/` | Pyodide 워커, 실행·시간 제한, 채점, 한국어 오류 설명 |
| `src/ui/` | 상단 표시줄, 미션 수첩(CodeMirror 편집기), 종이 창, 대화상자 |
| `src/state/Progress.ts` | localStorage 진행 저장 |
| `tests/` | Playwright: 두 코스 9미션 탈출 플레이, 코스 선택, pandas 오류·그래프 채점 함정, 오류·무한 반복·하드코딩, 좁은 화면 |
