import type { LessonGroup } from '../types';

/**
 * 3단계: pandas. 심화 코스 1·2차시와 3차시의 자료 합치기에 쓰는 기능을 모두 다룹니다.
 * 게임의 기상 기록·매점 장부와 겹치지 않도록 달리기, 자전거, 도서관 자료를 씁니다.
 */

const csv = (...lines: string[]) => lines.join('\n');

const BIKE = csv(
  'day,station,rides,broken',
  '토,공원,92,1',
  '월,학교,35,0',
  '토,학교,18,0',
  '화,공원,41,2',
  '일,강변,120,4',
  '화,강변,57,0',
  '일,공원,64,3',
  '월,강변,48,1',
);
const BIKE_2 = csv('day,station,rides,broken', '일,시장,61,0', '금,시장,90,5', '토,공원,60,2', '수,학교,89,1', '토,강변,59,0');
const BIKE_3 = csv('day,station,rides,broken', '월,공원,10,0', '토,역앞,77,1', '일,역앞,130,2', '화,역앞,95,3', '수,공원,50,0', '목,공원,49,6');

export const PANDAS: LessonGroup[] = [
  {
    id: 'pd-start',
    mission: '심화 1차시 준비',
    title: '표 만들고 읽기',
    ready: '표를 만들고, 파일 내용을 읽고, 열을 꺼내 계산했어요. 심화 코스의 **관측 일지 복원**에 필요한 내용이에요.',
    lessons: [
      {
        id: 'pd-frame',
        title: 'DataFrame: Python으로 다루는 표',
        blocks: [
          { type: 'text', text: '**pandas**는 엑셀 같은 표를 코드로 다루는 도구예요. `import pandas as pd`로 불러와 `pd`라는 짧은 이름으로 써요. 표는 **DataFrame**이라고 부르고, 변수 이름은 흔히 `df`로 지어요.' },
          { type: 'try', code: 'import pandas as pd\n\ndf = pd.DataFrame({\n    "name": ["하늘", "바다", "구름"],\n    "grade": [1, 2, 1],\n    "km": [3.2, 5.0, 2.4],\n})\nprint(df)' },
          { type: 'text', text: '딕셔너리의 **키가 열 이름**, 리스트가 그 열의 값이 돼요. 맨 왼쪽 0, 1, 2는 pandas가 붙인 행 번호(**인덱스**)예요.' },
          { type: 'table', columns: ['쓰는 법', '알 수 있는 것'], rows: [['`df.shape`', '`(행 수, 열 수)`'], ['`len(df)`', '행 수'], ['`df.columns`', '열 이름들'], ['`df.head(2)`', '앞의 2줄'], ['`df.dtypes`', '열마다 값의 종류']] },
          { type: 'try', code: 'import pandas as pd\n\ndf = pd.DataFrame({"name": ["하늘", "바다", "구름"], "km": [3.2, 5.0, 2.4]})\nprint(df.shape)\nprint(df.shape[0], "행")\nprint(list(df.columns))\nprint(df.head(2))' },
        ],
        exercise: {
          lead: '딕셔너리 `club`으로 DataFrame을 만들고 두 줄을 출력하세요.',
          task: ['행 수와 열 수를 공백으로 구분해 출력', '열 이름을 `, `로 이어서 출력'],
          variables: { club: { name: ['하늘', '바다', '구름', '별'], grade: [1, 2, 1, 3], km: [3.2, 5.5, 2.4, 4.1] } },
          expected: '4 3\nname, grade, km',
          starter: 'import pandas as pd\n\n',
          solution: 'import pandas as pd\n\ndf = pd.DataFrame(club)\nprint(df.shape[0], df.shape[1])\nprint(", ".join(df.columns))',
          hiddenVariants: [{ club: { team: ['A', 'B'], score: [3, 7] } }, { club: { city: ['서울'], year: [2026], temp: [12.5], rain: [0] } }],
          requires: [{ kind: 'call', names: ['DataFrame'], message: '`pd.DataFrame(club)`으로 표를 만드세요.' }],
          hints: ['`df = pd.DataFrame(club)`으로 표를 만들어요.', '`df.shape[0]`은 행 수, `df.shape[1]`은 열 수예요.', '`", ".join(df.columns)`로 열 이름을 이어 붙여요.'],
        },
      },
      {
        id: 'pd-column',
        title: '열 꺼내서 계산하기',
        blocks: [
          { type: 'text', text: '`df["열이름"]`으로 열 하나를 꺼내요. 꺼낸 열은 **Series**라고 하고, 반복문 없이 바로 통계를 구할 수 있어요.' },
          { type: 'try', code: 'import pandas as pd\n\ndf = pd.DataFrame({"name": ["하늘", "바다", "구름"], "km": [3.2, 5.0, 2.4]})\nprint(df["km"])\nprint(df["km"].sum(), df["km"].max(), df["km"].min())\nprint(round(df["km"].mean(), 2))' },
          { type: 'text', text: '열끼리 계산하면 **줄마다 한꺼번에** 계산돼요. 결과를 새 이름에 저장하면 새 열이 생겨요.' },
          { type: 'try', code: 'import pandas as pd\n\ndf = pd.DataFrame({"item": ["빵", "우유"], "price": [1800, 1200], "count": [10, 15]})\ndf["total"] = df["price"] * df["count"]\nprint(df)\nprint(f"합계 {df[\'total\'].sum():,}원")' },
          { type: 'note', text: '이름이 틀리면 `KeyError`가 나요. 열 이름은 대소문자와 공백까지 똑같아야 해요.' },
        ],
        exercise: {
          lead: '`runs`로 DataFrame을 만들고, 1km를 달리는 데 걸린 시간(`minutes ÷ km`)을 새 열로 만드세요.',
          task: ['달린 거리(`km`)의 합계를 `총 15.0km` 형식으로, 소수 첫째 자리까지 출력', '1km당 시간의 **평균**을 `평균 6.50분` 형식으로, 소수 둘째 자리까지 출력'],
          variables: { runs: { name: ['하늘', '바다', '구름', '별'], km: [3, 5, 2, 5], minutes: [21, 30, 14, 30] } },
          expected: '총 15.0km\n평균 6.50분',
          starter: 'import pandas as pd\n\ndf = pd.DataFrame(runs)\n',
          solution: 'import pandas as pd\n\ndf = pd.DataFrame(runs)\ndf["pace"] = df["minutes"] / df["km"]\nprint(f"총 {df[\'km\'].sum():.1f}km")\nprint(f"평균 {df[\'pace\'].mean():.2f}분")',
          hiddenVariants: [{ runs: { name: ['산', '강'], km: [4, 10], minutes: [26, 52] } }, { runs: { name: ['가', '나', '다'], km: [1, 2, 4], minutes: [6, 13, 30] } }],
          requires: [{ kind: 'call', names: ['DataFrame'], message: '`pd.DataFrame(runs)`로 표를 만들어 계산하세요.' }],
          hints: ['`df["pace"] = df["minutes"] / df["km"]`', '큰따옴표 f-string 안에서는 `{df[\'km\'].sum():.1f}`처럼 작은따옴표를 써요.'],
        },
      },
      {
        id: 'pd-csv',
        title: 'CSV 읽고 살펴보기',
        blocks: [
          { type: 'text', text: '**CSV**는 값을 쉼표로 구분한 글자 파일이에요. 첫 줄은 보통 열 이름이에요. 엑셀이나 공공데이터 사이트에서 가장 흔히 받는 형식이죠.' },
          { type: 'text', text: '내 컴퓨터에서는 `pd.read_csv("파일.csv")`로 읽어요. 여기와 게임에서는 파일 대신 CSV 내용이 **문자열 변수**로 주어지니, `io.StringIO()`로 감싸 파일처럼 만들어요.' },
          { type: 'try', variables: { bike_csv: BIKE }, code: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\nprint(df.head(3))\nprint(list(df["station"].unique()))\nprint(df["station"].value_counts())' },
          { type: 'table', columns: ['쓰는 법', '뜻'], rows: [['`열.unique()`', '겹치지 않는 값들'], ['`열.nunique()`', '겹치지 않는 값의 개수'], ['`열.value_counts()`', '값마다 몇 번 나왔는지']] },
          { type: 'note', text: '새 자료를 받으면 늘 `head()`, `shape`, `unique()`로 **먼저 생김새를 확인**하세요. 어떤 열이 있고 무엇이 이상한지 알아야 제대로 분석할 수 있어요.' },
        ],
        exercise: {
          lead: '`bike_csv`는 자전거 대여 기록이에요. 세 줄을 출력하세요.',
          task: ['기록의 행 수', '대여소(`station`) 이름을 중복 없이 가나다순으로 정렬해 ` / `로 이어서 출력', '대여 횟수(`rides`)의 합계'],
          variables: { bike_csv: BIKE },
          expected: '8\n강변 / 공원 / 학교\n475',
          starter: 'import io\nimport pandas as pd\n\n',
          solution: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\nprint(len(df))\nprint(" / ".join(sorted(df["station"].unique())))\nprint(df["rides"].sum())',
          hiddenVariants: [{ bike_csv: BIKE_2 }, { bike_csv: BIKE_3 }],
          requires: [{ kind: 'call', names: ['read_csv'], message: '`pd.read_csv(io.StringIO(bike_csv))`로 읽으세요.' }],
          hints: ['읽는 줄은 예제와 똑같이 `pd.read_csv(io.StringIO(bike_csv))`예요.', '`sorted(df["station"].unique())`는 정렬한 리스트예요. `" / ".join(...)`으로 이어요.'],
        },
      },
    ],
  },
  {
    id: 'pd-select',
    mission: '심화 1차시 준비',
    title: '원하는 행만 골라내기',
    ready: '조건으로 거르고 순서를 세워 원하는 기록을 찾아냈어요. **열대야 추적**과 **호우 경보 판정**의 핵심이에요.',
    lessons: [
      {
        id: 'pd-filter',
        title: '조건에 맞는 행만 남기기',
        blocks: [
          { type: 'text', text: '열에 비교를 하면 줄마다 `True`/`False`가 나와요. 그걸 다시 `df[ ]`에 넣으면 **True인 줄만** 남아요.' },
          { type: 'try', variables: { bike_csv: BIKE }, code: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\nprint(df["rides"] >= 60)\nbusy = df[df["rides"] >= 60]\nprint(busy)\nprint(len(busy), "건")' },
          { type: 'text', text: '글자도 비교할 수 있어요: `df[df["station"] == "공원"]`. 거른 표도 DataFrame이니 이어서 열을 꺼내 계산할 수 있어요.' },
        ],
        exercise: {
          lead: '대여소가 **공원**인 기록만 골라 한 줄씩 출력하세요.',
          task: ['공원 기록의 행 수', '공원 기록의 `rides` 최댓값'],
          variables: { bike_csv: BIKE },
          expected: '3\n92',
          starter: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\n',
          solution: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\npark = df[df["station"] == "공원"]\nprint(len(park))\nprint(park["rides"].max())',
          hiddenVariants: [{ bike_csv: BIKE_2 }, { bike_csv: BIKE_3 }],
          requires: [{ kind: 'node', nodes: ['Compare'], message: '`df["station"] == "공원"`처럼 비교로 행을 고르세요.' }],
          hints: ['`park = df[df["station"] == "공원"]`', '거른 표에서 `park["rides"].max()`를 구해요.'],
        },
      },
      {
        id: 'pd-conditions',
        title: '조건 여러 개 묶기',
        blocks: [
          { type: 'text', text: 'pandas에서는 `and`, `or` 대신 **`&`**(그리고), **`|`**(또는)를 써요. 조건마다 **괄호로 꼭 감싸야** 해요.' },
          { type: 'try', variables: { bike_csv: BIKE }, code: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\nprint(df[(df["station"] == "강변") & (df["rides"] >= 50)])\nprint(df[(df["rides"] < 20) | (df["broken"] >= 3)])\nprint(df[df["day"].isin(["토", "일"])])' },
          { type: 'text', text: '`isin([ ])`은 목록 중 하나와 같은 줄을 골라요. 조건이 복잡하면 이름을 붙여 나누면 읽기 쉬워요.' },
          { type: 'try', variables: { bike_csv: BIKE }, code: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\nweekend = df["day"].isin(["토", "일"])\nbroken = df["broken"] > 0\nprint(len(df[weekend & broken]))\nprint(len(df[weekend & ~broken]))' },
          { type: 'note', text: '`~`는 “반대”예요. `~broken`은 고장이 없는 줄을 뜻해요.' },
        ],
        exercise: {
          lead: '직원을 더 보내야 하는 기록을 찾으세요. 다음 중 **하나라도** 맞으면 해당돼요.',
          task: ['주말(토, 일)이면서 `rides`가 60 이상', '요일과 상관없이 `broken`이 2 이상', '해당하는 기록 수를 `N건` 형식으로 출력하세요.'],
          variables: { bike_csv: BIKE },
          expected: '4건',
          starter: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\n',
          solution: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\nweekend = df["day"].isin(["토", "일"])\nneed = (weekend & (df["rides"] >= 60)) | (df["broken"] >= 2)\nprint(f"{len(df[need])}건")',
          hiddenVariants: [{ bike_csv: BIKE_2 }, { bike_csv: BIKE_3 }],
          requires: [{ kind: 'node', nodes: ['BitOr'], message: '두 규칙을 `|`(또는)로 묶으세요.' }],
          hints: ['주말 조건은 `df["day"].isin(["토", "일"])`이에요.', '`(주말 & (rides 조건)) | (broken 조건)` 모양으로 묶어요.'],
        },
      },
      {
        id: 'pd-sort',
        title: '정렬하고, 한 줄씩 꺼내기',
        blocks: [
          { type: 'text', text: '`sort_values("열")`은 작은 값부터 정렬해요. 큰 값부터는 `ascending=False`를 써요. 열 이름을 리스트로 주면 앞의 열이 같을 때 다음 열로 정렬해요.' },
          { type: 'try', variables: { bike_csv: BIKE }, code: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\nprint(df.sort_values("rides", ascending=False).head(3))\nprint(df.sort_values(["station", "rides"]))' },
          { type: 'text', text: '표를 한 줄씩 돌면서 원하는 문장으로 출력할 때는 `iterrows()`를 써요. `_`에는 행 번호가 들어오는데, 쓰지 않는다는 뜻으로 밑줄을 적어요.' },
          { type: 'try', variables: { bike_csv: BIKE }, code: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\nfor _, row in df.head(2).iterrows():\n    print(f"{row[\'day\']}요일 {row[\'station\']}: {row[\'rides\']}회")\n\nbest = df.loc[df["rides"].idxmax()]\nprint("최고 기록:", best["day"], best["station"])' },
          { type: 'note', text: '`idxmax()`는 가장 큰 값이 있는 **행 번호**를 알려 주고, `df.loc[행번호]`는 그 줄 전체를 꺼내요. 가장 작은 값은 `idxmin()`이에요.' },
        ],
        exercise: {
          task: ['`rides`가 큰 순서로 3줄을 `일 강변 120회` 형식(요일 대여소 횟수)으로 출력하세요.', '마지막 줄에 `rides`가 가장 **작은** 기록을 `최저: 토 학교` 형식으로 출력하세요.'],
          variables: { bike_csv: BIKE },
          expected: '일 강변 120회\n토 공원 92회\n일 공원 64회\n최저: 토 학교',
          starter: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\n',
          solution: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\ntop = df.sort_values("rides", ascending=False).head(3)\nfor _, row in top.iterrows():\n    print(f"{row[\'day\']} {row[\'station\']} {row[\'rides\']}회")\nlow = df.loc[df["rides"].idxmin()]\nprint(f"최저: {low[\'day\']} {low[\'station\']}")',
          hiddenVariants: [{ bike_csv: BIKE_2 }, { bike_csv: BIKE_3 }],
          hints: ['`top = df.sort_values("rides", ascending=False).head(3)`', '`for _, row in top.iterrows():`로 한 줄씩 꺼내요.', '`df.loc[df["rides"].idxmin()]`이 가장 작은 기록의 줄이에요.'],
        },
      },
    ],
  },
  {
    id: 'pd-tidy',
    mission: '심화 1·2차시 준비',
    title: '지저분한 자료 정리하기',
    ready: '빈칸, 공백, 중복을 처리했어요. 실제 자료는 거의 항상 지저분해서, 분석 시간의 절반은 이 일을 해요.',
    lessons: [
      {
        id: 'pd-missing',
        title: '빈칸(결측치) 다루기',
        blocks: [
          { type: 'text', text: 'CSV의 빈칸은 `NaN`으로 읽혀요. `isna()`로 찾고, `fillna(값)`으로 채우고, `dropna()`로 그 줄을 지워요.' },
          { type: 'try', variables: { walk_csv: csv('name,steps', '하늘,8000', '바다,', '구름,5000', '별,') }, code: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(walk_csv))\nprint(df)\nprint(df["steps"].isna().sum(), "칸이 비었어요")\nprint(df["steps"].mean())\nprint(df["steps"].fillna(0).mean())\nprint(len(df.dropna()))' },
          { type: 'text', text: '평균이 다르죠? `mean()`은 **빈칸을 빼고** 계산하지만, 0으로 채우면 0점처럼 계산돼요. “안 걸었다”인지 “기록을 안 했다”인지 **뜻을 생각하고** 골라야 해요.' },
          { type: 'note', text: '`fillna()`는 원래 표를 바꾸지 않아요. `df["steps"] = df["steps"].fillna(0)`처럼 **다시 저장**해야 반영돼요. 빈칸이 있는 열은 소수로 바뀌니 정수로 출력하려면 `int()`를 써요.' },
        ],
        exercise: {
          lead: '`library_csv`의 `visitors`에서 빈칸은 **휴관일**이라 방문자가 0명이에요.',
          task: ['빈칸 수를 `휴관 2일` 형식으로 출력', '빈칸을 0으로 채운 뒤, 하루 평균 방문자를 `평균 34.0명` 형식으로 출력 (소수 첫째 자리)'],
          variables: { library_csv: csv('date,visitors', '2026-05-01,40', '2026-05-02,', '2026-05-03,75', '2026-05-04,55', '2026-05-05,') },
          expected: '휴관 2일\n평균 34.0명',
          starter: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(library_csv))\n',
          solution: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(library_csv))\nprint(f"휴관 {df[\'visitors\'].isna().sum()}일")\ndf["visitors"] = df["visitors"].fillna(0)\nprint(f"평균 {df[\'visitors\'].mean():.1f}명")',
          hiddenVariants: [{ library_csv: csv('date,visitors', '2026-06-01,10', '2026-06-02,20', '2026-06-03,', '2026-06-04,34') }, { library_csv: csv('date,visitors', '2026-07-01,', '2026-07-02,', '2026-07-03,', '2026-07-04,90', '2026-07-05,31') }],
          requires: [{ kind: 'call', names: ['fillna'], message: '빈칸을 `fillna(0)`으로 채운 뒤 평균을 구하세요.' }],
          hints: ['빈칸을 채우기 **전에** 개수를 먼저 세어야 해요.', '`df["visitors"] = df["visitors"].fillna(0)`'],
        },
      },
      {
        id: 'pd-clean',
        title: '공백과 중복 지우기',
        blocks: [
          { type: 'text', text: '`" 소설"`과 `"소설"`은 컴퓨터에게 **다른 글자**예요. `.str.strip()`으로 열 전체의 앞뒤 공백을 지우고, `drop_duplicates()`로 똑같은 줄을 하나만 남겨요.' },
          { type: 'try', variables: { loan_csv: csv('student,genre', '하늘,소설', '하늘, 소설', '바다,과학 ', '구름,과학') }, code: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(loan_csv))\nprint(list(df["genre"]))\nprint(len(df.drop_duplicates()))\n\ndf["genre"] = df["genre"].str.strip()\ndf = df.drop_duplicates()\nprint(list(df["genre"]))\nprint(len(df))' },
          { type: 'text', text: '공백을 지우기 전에는 중복이 **숨어 있었어요**. 그래서 글자를 먼저 정리하고 중복을 지워요.' },
          { type: 'table', columns: ['쓰는 법', '뜻'], rows: [['`열.str.strip()`', '앞뒤 공백 지우기'], ['`열.str.replace("원", "")`', '글자 바꾸기'], ['`열.str.contains("과학")`', '글자가 들어 있는지'], ['`열.astype(int)`', '정수로 바꾸기']] },
          { type: 'try', code: 'import pandas as pd\n\ndf = pd.DataFrame({"price": ["1200원", "800원"]})\ndf["price"] = df["price"].str.replace("원", "").astype(int)\nprint(df["price"].sum())' },
        ],
        exercise: {
          lead: '여러 사람이 적은 참가 신청서 `entry_csv`를 정리하세요.',
          task: ['`name`과 `event`의 앞뒤 공백을 지우고, 똑같은 줄은 하나만 남기세요.', '지운 줄 수를 `중복 2건` 형식으로 출력하세요.', '종목(`event`)이 `계주`인 신청자 수를 `계주 3명` 형식으로 출력하세요.'],
          variables: { entry_csv: csv('name,event', '하늘,계주', '바다 ,계주', '바다,계주', '구름,줄다리기', '별, 계주', '구름,줄다리기 ', '달,줄다리기') },
          expected: '중복 2건\n계주 3명',
          starter: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(entry_csv))\n',
          solution: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(entry_csv))\ndf["name"] = df["name"].str.strip()\ndf["event"] = df["event"].str.strip()\nbefore = len(df)\ndf = df.drop_duplicates()\nprint(f"중복 {before - len(df)}건")\nprint(f"계주 {len(df[df[\'event\'] == \'계주\'])}명")',
          hiddenVariants: [{ entry_csv: csv('name,event', '산,계주 ', '산, 계주', ' 산,계주', '강,줄다리기') }, { entry_csv: csv('name,event', '가,계주', '나,계주', '다, 줄다리기', '라,계주 ', '마 ,계주', '마,계주') }],
          requires: [
            { kind: 'call', names: ['strip'], message: '`.str.strip()`으로 공백을 지우세요.' },
            { kind: 'call', names: ['drop_duplicates'], message: '`drop_duplicates()`로 중복을 지우세요.' },
          ],
          hints: ['두 열을 각각 `df["name"] = df["name"].str.strip()`처럼 정리해요.', '중복을 지우기 전에 `before = len(df)`로 줄 수를 기억해 두세요.'],
        },
      },
    ],
  },
  {
    id: 'pd-combine',
    mission: '심화 2·3차시 준비',
    title: '묶고, 합치고, 날짜 다루기',
    ready: '흩어진 자료를 하나로 모아 요약하는 법까지 익혔어요. 심화 2차시의 **매점 매출 정산**, **요일의 비밀**에 바로 쓸 수 있어요.',
    lessons: [
      {
        id: 'pd-group',
        title: 'groupby: 종류별로 묶어 계산하기',
        blocks: [
          { type: 'text', text: '`df.groupby("기준 열")["계산할 열"].sum()`은 기준이 같은 줄끼리 묶어 합계를 내요. “대여소**별** 대여 횟수”처럼 **“~별”**이 나오면 `groupby`예요.' },
          { type: 'try', variables: { bike_csv: BIKE }, code: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\nby = df.groupby("station")["rides"].sum()\nprint(by)\nprint(by["공원"])\nprint(by.sort_values(ascending=False))\nprint(by.idxmax(), by.max())' },
          { type: 'text', text: '결과는 이름표가 붙은 Series라서 딕셔너리처럼 쓸 수 있어요. `.items()`로 돌면서 출력해 보세요. `sum()` 자리에 `mean()`, `max()`, `count()`도 쓸 수 있어요.' },
          { type: 'try', variables: { bike_csv: BIKE }, code: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\nfor name, value in df.groupby("station")["rides"].mean().items():\n    print(f"{name}: 평균 {value:.1f}회")\nprint(df.groupby("station")["rides"].agg(["count", "sum", "mean"]))' },
        ],
        exercise: {
          task: ['요일(`day`)별 `rides` 합계를 **큰 순서대로** `일: 184회` 형식으로 출력하세요.', '마지막 줄에 합계가 가장 큰 요일을 `가장 바쁜 요일: 일` 형식으로 출력하세요.'],
          variables: { bike_csv: BIKE },
          expected: '일: 184회\n토: 110회\n화: 98회\n월: 83회\n가장 바쁜 요일: 일',
          starter: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\n',
          solution: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\nby = df.groupby("day")["rides"].sum().sort_values(ascending=False)\nfor day, value in by.items():\n    print(f"{day}: {value}회")\nprint(f"가장 바쁜 요일: {by.idxmax()}")',
          hiddenVariants: [{ bike_csv: BIKE_2 }, { bike_csv: BIKE_3 }],
          requires: [{ kind: 'call', names: ['groupby'], message: '`groupby("day")`로 요일별로 묶으세요.' }],
          hints: ['`by = df.groupby("day")["rides"].sum().sort_values(ascending=False)`', '`for day, value in by.items():`로 출력해요.'],
        },
      },
      {
        id: 'pd-group-more',
        title: '0건인 종류 챙기기, 평균으로 빈칸 채우기',
        blocks: [
          { type: 'text', text: '조건으로 거른 뒤 개수를 세면, **하나도 없는 종류는 결과에서 사라져요**. 전체 이름을 돌면서 `.get(이름, 0)`으로 꺼내면 0건도 챙길 수 있어요.' },
          { type: 'try', variables: { bike_csv: BIKE }, code: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(bike_csv))\nbad = df[df["broken"] >= 2].groupby("station").size()\nprint(bad)\nfor name in sorted(df["station"].unique()):\n    print(name, bad.get(name, 0))' },
          { type: 'text', text: '`transform("mean")`은 묶음의 평균을 **원래 줄마다** 붙여 줘요. 표의 길이가 그대로라서 빈칸을 같은 종류의 평균으로 채울 때 좋아요.' },
          { type: 'try', code: 'import pandas as pd\n\ndf = pd.DataFrame({\n    "team": ["청", "청", "청", "백", "백"],\n    "score": [10, None, 20, 7, None],\n})\naverage = df.groupby("team")["score"].transform("mean")\nprint(average)\ndf["score"] = df["score"].fillna(average)\nprint(df)' },
        ],
        exercise: {
          lead: '`plant_csv`는 화분별 키 기록이에요. 빈칸은 **같은 종류(`kind`)의 평균 키**로 채우세요.',
          task: ['채운 뒤 모든 키의 합계를 `합계 100.0cm` 형식으로 출력 (소수 첫째 자리)', '키가 20 이상인 화분 수를 종류별로, 이름 가나다순으로 `콩: 0개` 형식으로 출력. **0개인 종류도** 출력해요.'],
          variables: { plant_csv: csv('kind,height', '해바라기,30', '콩,12', '해바라기,', '콩,8', '허브,15', '허브,21', '콩,', '해바라기,24') },
          expected: '합계 147.0cm\n콩: 0개\n해바라기: 3개\n허브: 1개',
          starter: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(plant_csv))\n',
          solution: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(plant_csv))\naverage = df.groupby("kind")["height"].transform("mean")\ndf["height"] = df["height"].fillna(average)\nprint(f"합계 {df[\'height\'].sum():.1f}cm")\ntall = df[df["height"] >= 20].groupby("kind").size()\nfor name in sorted(df["kind"].unique()):\n    print(f"{name}: {tall.get(name, 0)}개")',
          hiddenVariants: [{ plant_csv: csv('kind,height', '선인장,5', '선인장,', '장미,40', '장미,25', '장미,') }, { plant_csv: csv('kind,height', '콩,22', '콩,', '콩,30', '무,3', '무,', '파,20') }],
          requires: [{ kind: 'call', names: ['fillna'], message: '빈칸을 `fillna()`로 채우세요.' }],
          hints: ['`average = df.groupby("kind")["height"].transform("mean")`을 `fillna()`에 넣어요.', '거른 다음 `groupby("kind").size()`로 세면 콩이 사라져요.', '`sorted(df["kind"].unique())`를 돌면서 `.get(name, 0)`으로 꺼내요.'],
        },
      },
      {
        id: 'pd-merge',
        title: 'merge: 두 표를 이어 붙이기',
        blocks: [
          { type: 'text', text: '판매 기록에는 물건 이름만 있고 가격은 다른 표에 있을 때가 많아요. `merge(다른표, on="공통 열")`은 **공통 열의 값이 같은 줄끼리** 옆으로 이어 붙여요.' },
          { type: 'try', code: 'import pandas as pd\n\norders = pd.DataFrame({"item": ["펜", "자", "펜"], "qty": [3, 1, 2]})\nprices = pd.DataFrame({"item": ["펜", "자"], "price": [700, 1000]})\ndf = orders.merge(prices, on="item")\ndf["total"] = df["qty"] * df["price"]\nprint(df)\nprint(f"{df[\'total\'].sum():,}원")' },
          { type: 'note', text: '상대 표에 없는 값이 있는 줄은 사라져요. 왼쪽 표의 줄을 모두 남기려면 `how="left"`를 더하세요. 합친 뒤에는 **행 수가 예상과 같은지** 확인하는 습관이 좋아요.' },
        ],
        exercise: {
          lead: '부서별 주문서 `orders_csv`와 가격 딕셔너리 `catalog`를 물건 이름(`item`)으로 합치세요.',
          task: ['전체 금액을 `총 37,000원` 형식으로 출력 (가격 × 수량)', '부서(`team`)별 금액을 큰 순서대로 `미술부: 23,000원` 형식으로 출력'],
          variables: {
            orders_csv: csv('team,item,qty', '미술부,물감,3', '방송부,건전지,10', '미술부,붓,4', '방송부,테이프,2', '미술부,테이프,2'),
            catalog: { item: ['물감', '붓', '건전지', '테이프'], price: [5000, 1500, 1200, 1000] },
          },
          expected: '총 37,000원\n미술부: 23,000원\n방송부: 14,000원',
          starter: 'import io\nimport pandas as pd\n\norders = pd.read_csv(io.StringIO(orders_csv))\n',
          solution: 'import io\nimport pandas as pd\n\norders = pd.read_csv(io.StringIO(orders_csv))\ndf = orders.merge(pd.DataFrame(catalog), on="item")\ndf["total"] = df["price"] * df["qty"]\nprint(f"총 {df[\'total\'].sum():,}원")\nby = df.groupby("team")["total"].sum().sort_values(ascending=False)\nfor team, value in by.items():\n    print(f"{team}: {value:,}원")',
          hiddenVariants: [
            { orders_csv: csv('team,item,qty', '축구부,테이프,30', '미술부,붓,1', '과학부,건전지,8') },
            { orders_csv: csv('team,item,qty', '방송부,물감,1', '방송부,붓,1', '연극부,물감,6'), catalog: { item: ['붓', '물감'], price: [2000, 4500] } },
          ],
          requires: [{ kind: 'call', names: ['merge', 'map', 'join'], message: '두 표를 `merge()`로 합치세요.' }],
          hints: ['`catalog`는 딕셔너리니까 먼저 `pd.DataFrame(catalog)`로 표를 만들어요.', '`df = orders.merge(표, on="item")`', '부서별 합계는 `groupby("team")["total"].sum()`이에요.'],
        },
      },
      {
        id: 'pd-concat',
        title: 'concat: 형식이 다른 자료 쌓기',
        blocks: [
          { type: 'text', text: '`merge`가 옆으로 붙인다면, `pd.concat([표1, 표2])`는 **아래로** 쌓아요. 열 이름이 같아야 같은 열로 합쳐져요. `ignore_index=True`는 행 번호를 새로 매겨요.' },
          { type: 'try', code: 'import pandas as pd\n\na = pd.DataFrame({"name": ["하늘"], "score": [80]})\nb = pd.DataFrame({"name": ["바다", "구름"], "score": [95, 70]})\ndf = pd.concat([a, b], ignore_index=True)\nprint(df)' },
          { type: 'text', text: '한 덩어리 글자로 적힌 자료는 `split()`으로 나눠 표로 만들어요. 나눈 조각은 글자이니 `astype()`으로 숫자로 바꿔야 계산할 수 있어요.' },
          { type: 'try', code: 'import pandas as pd\n\nlines = ["별:88", "달:91"]\nrows = [line.split(":") for line in lines]\nprint(rows)\ndf = pd.DataFrame(rows, columns=["name", "score"])\ndf["score"] = df["score"].astype(int)\nprint(df["score"].sum())' },
          { type: 'note', text: '`[식 for 이름 in 리스트]`는 반복해서 새 리스트를 만드는 짧은 문법(**리스트 컴프리헨션**)이에요. `for`와 `append()`로 나눠 써도 돼요.' },
        ],
        exercise: {
          lead: '두 반의 제자리멀리뛰기 기록을 하나로 합치세요. `class_a`는 m 단위 딕셔너리이고, `class_b`는 `"이름/기록"` 문자열인데 **cm 단위**예요.',
          task: ['`class_b`의 기록을 100으로 나눠 m로 맞춘 뒤 합치세요.', '합친 인원을 `5명` 형식으로 출력', '전체 평균을 `평균 1.90m` 형식으로 출력 (소수 둘째 자리)', '2.0m 이상인 사람 수를 `2m 이상 2명` 형식으로 출력'],
          variables: { class_a: { name: ['하늘', '바다'], jump: [1.8, 2.1] }, class_b: ['구름/165', '별/220', '달/175'] },
          expected: '5명\n평균 1.90m\n2m 이상 2명',
          starter: 'import pandas as pd\n\na = pd.DataFrame(class_a)\n',
          solution: 'import pandas as pd\n\na = pd.DataFrame(class_a)\nb = pd.DataFrame([s.split("/") for s in class_b], columns=["name", "jump"])\nb["jump"] = b["jump"].astype(float) / 100\ndf = pd.concat([a, b], ignore_index=True)\nprint(f"{len(df)}명")\nprint(f"평균 {df[\'jump\'].mean():.2f}m")\nprint(f"2m 이상 {len(df[df[\'jump\'] >= 2.0])}명")',
          hiddenVariants: [{ class_a: { name: ['가', '나', '다'], jump: [1.5, 1.7, 2.3] }, class_b: ['라/199'] }, { class_a: { name: ['산'], jump: [2.0] }, class_b: ['강/200', '들/150'] }],
          requires: [{ kind: 'call', names: ['concat'], message: '두 표를 `pd.concat()`으로 합치세요.' }],
          hints: ['`rows = [s.split("/") for s in class_b]`로 나누고, `columns=["name", "jump"]`를 주어 표로 만들어요.', '`b["jump"] = b["jump"].astype(float) / 100`', '`pd.concat([a, b], ignore_index=True)`'],
        },
      },
      {
        id: 'pd-date',
        title: '날짜로 바꾸기: 요일, 달, 기간',
        blocks: [
          { type: 'text', text: 'CSV에서 읽은 날짜는 그냥 **글자**예요. `pd.to_datetime()`으로 날짜로 바꾸면 `.dt`로 월, 요일 등을 꺼낼 수 있어요.' },
          { type: 'try', code: 'import pandas as pd\n\ndf = pd.DataFrame({"date": ["2026-03-02", "2026-03-07", "2026-03-12"], "count": [5, 8, 3]})\ndf["date"] = pd.to_datetime(df["date"])\ndf["month"] = df["date"].dt.month\ndf["weekday"] = df["date"].dt.dayofweek\nprint(df)\nprint((df["date"].max() - df["date"].min()).days, "일 동안의 기록")' },
          { type: 'text', text: '`dayofweek`는 월요일이 0, 일요일이 6이에요. 요일 이름으로 바꾸려면 리스트에서 꺼내면 돼요. 첫날부터 지난 날수를 7로 나눈 몫은 “몇 주차”가 되고요.' },
          { type: 'try', code: 'import pandas as pd\n\ndates = pd.Series(pd.to_datetime(["2026-03-02", "2026-03-07", "2026-03-12"]))\nnames = ["월", "화", "수", "목", "금", "토", "일"]\nfor d in dates.dt.dayofweek:\n    print(names[d])\nprint(list((dates - dates.min()).dt.days // 7))' },
          { type: 'note', text: '**증감률**은 `(나중 - 처음) / 처음 * 100`이에요. `{값:+.1f}%`로 출력하면 늘었는지 줄었는지 부호까지 보여요.' },
        ],
        exercise: {
          lead: '`visit_csv`는 두 달 동안의 도서관 방문 기록이에요.',
          task: ['월별 방문자 합계를 달 순서대로 `4월: 150명` 형식으로 출력', '마지막 줄에 첫 달과 비교한 둘째 달의 증감률을 `증감 +20.0%` 형식으로 출력'],
          variables: { visit_csv: csv('date,visitors', '2026-05-12,90', '2026-04-03,70', '2026-04-20,80', '2026-05-28,60', '2026-05-02,30') },
          expected: '4월: 150명\n5월: 180명\n증감 +20.0%',
          starter: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(visit_csv))\n',
          solution: 'import io\nimport pandas as pd\n\ndf = pd.read_csv(io.StringIO(visit_csv))\ndf["date"] = pd.to_datetime(df["date"])\nby = df.groupby(df["date"].dt.month)["visitors"].sum()\nfor month, value in by.items():\n    print(f"{month}월: {value}명")\nchange = (by.iloc[1] - by.iloc[0]) / by.iloc[0] * 100\nprint(f"증감 {change:+.1f}%")',
          hiddenVariants: [{ visit_csv: csv('date,visitors', '2026-09-01,200', '2026-10-05,90', '2026-10-06,60') }, { visit_csv: csv('date,visitors', '2026-07-01,40', '2026-06-30,50', '2026-06-01,30', '2026-07-09,70') }],
          requires: [{ kind: 'call', names: ['to_datetime'], message: '`pd.to_datetime()`으로 날짜로 바꾼 뒤 달을 꺼내세요.' }],
          hints: ['`df["month"] = df["date"].dt.month`로 새 열을 만들고 `groupby("month")`로 묶어요.', '묶은 결과는 달 순서로 정렬돼요. 첫 값은 `by.iloc[0]`, 둘째 값은 `by.iloc[1]`이에요.', '`(by.iloc[1] - by.iloc[0]) / by.iloc[0] * 100`'],
        },
      },
    ],
  },
  {
    id: 'pd-project',
    mission: '실전 문제',
    title: '처음부터 끝까지 혼자 분석하기',
    ready: 'pandas로 읽고, 정리하고, 합치고, 요약했어요. 심화 코스 1·2차시에 도전하거나, 다음 단계에서 결과를 **그래프**로 그려 보세요.',
    lessons: [
      {
        id: 'pd-library',
        title: '실전: 도서관 대출 보고서',
        blocks: [
          { type: 'text', text: '분석은 거의 언제나 같은 순서로 진행돼요. 막히면 지금 어느 단계인지부터 확인하세요.' },
          { type: 'table', columns: ['단계', '하는 일', '자주 쓰는 기능'], rows: [
            ['1. 읽기', '표로 만들고 생김새 보기', '`read_csv` `head` `shape`'],
            ['2. 정리', '공백, 중복, 빈칸 처리', '`str.strip` `drop_duplicates` `fillna`'],
            ['3. 연결', '필요한 정보를 다른 표에서 가져오기', '`merge` `concat`'],
            ['4. 요약', '거르고 묶어서 계산', '`df[조건]` `groupby`'],
            ['5. 전달', '읽기 좋은 문장이나 그래프로', '`f-string` `matplotlib`'],
          ] },
          { type: 'note', text: '한 번에 다 쓰지 말고, 한 단계를 쓸 때마다 `print(df)`로 확인하세요. 다 되면 확인용 `print`는 지우고 제출해요.' },
        ],
        exercise: {
          lead: '사서 선생님이 `loan_csv`(대출 기록)와 `shelf`(책 분류표)를 주셨어요. 정리해서 보고서를 만드세요.',
          task: [
            '`book`의 앞뒤 공백을 지우고, 똑같은 줄은 하나만 남기세요.',
            '빈 `days`(빌린 날수)는 기본 대출 기간인 7로 채우세요.',
            '`shelf`와 합친 뒤, 1줄에 `대출 7건`처럼 정리된 기록 수를 출력',
            '다음 줄들에 분류(`genre`)별 대출 건수를 많은 순서대로 `소설: 4건` 형식으로 출력',
            '마지막 줄에 평균 대출 기간이 가장 긴 분류를 `가장 오래 읽는 분류: 과학 (10.5일)` 형식으로 출력',
          ],
          variables: {
            loan_csv: csv('student,book,days', '하늘,별의 여행,5', '바다, 별의 여행,', '구름,파도 소년,9', '바다,별의 여행,', '별,우주 이야기,14', '하늘,우주 이야기,7', '달,파도 소년 ,3', '달,조선의 하루,6'),
            shelf: { book: ['별의 여행', '파도 소년', '우주 이야기', '조선의 하루'], genre: ['소설', '소설', '과학', '역사'] },
          },
          expected: '대출 7건\n소설: 4건\n과학: 2건\n역사: 1건\n가장 오래 읽는 분류: 과학 (10.5일)',
          starter: '# 앞에서 배운 코드를 참고해 처음부터 써 보세요.\n',
          solution: `import io
import pandas as pd

df = pd.read_csv(io.StringIO(loan_csv))
df["book"] = df["book"].str.strip()
df = df.drop_duplicates()
df["days"] = df["days"].fillna(7)
df = df.merge(pd.DataFrame(shelf), on="book")
print(f"대출 {len(df)}건")

counts = df.groupby("genre").size().sort_values(ascending=False)
for genre, value in counts.items():
    print(f"{genre}: {value}건")

average = df.groupby("genre")["days"].mean()
print(f"가장 오래 읽는 분류: {average.idxmax()} ({average.max():.1f}일)")`,
          hiddenVariants: [
            { loan_csv: csv('student,book,days', '산,조선의 하루,12', '산,조선의 하루 ,12', '강,조선의 하루,', '들,파도 소년,4', '강,우주 이야기,2', '산,우주 이야기,5', '들, 조선의 하루,8') },
            { loan_csv: csv('student,book,days', '가,파도 소년,20', '나,파도 소년,', '다,별의 여행,10', '라,우주 이야기,9', '라,우주 이야기,9') },
          ],
          requires: [
            { kind: 'call', names: ['drop_duplicates'], message: '똑같은 줄을 `drop_duplicates()`로 지우세요.' },
            { kind: 'call', names: ['groupby', 'value_counts'], message: '분류별로 묶어서 세세요.' },
          ],
          hints: ['순서가 중요해요: 공백 → 중복 → 빈칸 → 합치기.', '건수는 `df.groupby("genre").size()`, 평균은 `df.groupby("genre")["days"].mean()`이에요.', '가장 큰 분류의 이름은 `average.idxmax()`, 값은 `average.max()`예요.'],
        },
      },
    ],
  },
];
