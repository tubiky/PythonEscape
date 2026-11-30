import type { PeriodDef, Requirement } from '../../types';
import { SALES_HIDDEN, SIGNAL_DIGIT, SIGNAL_HIDDEN, TORN_HIDDEN, WEATHER_HIDDEN } from './data';

/*
 * 심화 방: 스타터 코드가 없습니다. import부터 학생이 직접 작성합니다.
 * 출력은 정답 코드와 한 줄씩 비교하고, 숨은 시험 데이터(값과 행 수가 다른 CSV)로 한 번 더 검사합니다.
 * 그래프 미션은 제출할 때 __chart_summary()가 그래프 구조·데이터를 글자로 요약해 비교합니다.
 */

const STARTER = '# 코드를 처음부터 직접 작성하세요.\n';
const CHART_HARNESS = '__chart_summary()';

const PANDAS: Requirement = { kind: 'call', names: ['read_csv', 'DataFrame'], message: 'pandas로 표(DataFrame)를 만들어 풀어야 해요. `pd.read_csv()` 또는 `pd.DataFrame()`을 사용하세요.' };

export const PERIODS: PeriodDef[] = [
  {
    id: 'd1',
    label: '1차시',
    title: 'DataFrame 탐색 · 조건 필터링',
    lockName: '구름 자물쇠',
    lockColor: '#8fb6d9',
    missions: [
      {
        id: 'logbook',
        title: '관측 일지 복원',
        topic: 'read_csv · shape · isna · unique',
        story: '정전으로 관측소 서버가 멈췄다. 출력해 둔 관측 일지(CSV)를 다시 표로 읽어 들여야 비상 전원이 켜진다.',
        task: [
          '**관측 일지**를 수집하면 CSV 글자 전체가 문자열 변수 `weather_csv`에 들어 있습니다.',
          '`io.StringIO`와 `pd.read_csv`로 DataFrame을 만드세요.',
          '1줄: 행 수와 열 수를 공백으로 구분해 출력',
          '2줄: 강수량(`rain`) 열의 결측치 개수',
          '3줄: 관측소 이름을 **중복 없이 한 번씩만**(고유한 관측소명만) 가나다순으로 정렬해 `, `로 이어서 출력',
          '4줄: 가장 이른 날짜와 가장 늦은 날짜를 `시작 ~ 끝` 형식으로 출력 (날짜는 CSV에 적힌 문자열 그대로)',
        ],
        outputExample: '40 6\n2\n가, 나, 다\n2026-01-01 ~ 2026-01-14',
        papers: ['weather_log'],
        clue: '북쪽 벽, 문 왼쪽에 걸린 클립보드를 찾아보세요.',
        starter: STARTER,
        solution: `import io
import pandas as pd

df = pd.read_csv(io.StringIO(weather_csv))
print(df.shape[0], df.shape[1])
print(df["rain"].isna().sum())
print(", ".join(sorted(df["station"].unique())))
print(df["date"].min(), "~", df["date"].max())`,
        hiddenVariants: WEATHER_HIDDEN,
        requires: [{ kind: 'call', names: ['read_csv'], message: '`pd.read_csv()`로 CSV 문자열을 읽어야 해요. 문자열은 `io.StringIO(weather_csv)`로 감싸서 넘기세요.' }],
        hints: [
          '`pd.read_csv()`는 파일 경로뿐 아니라 파일처럼 읽히는 객체도 받아요. `io.StringIO(문자열)`이 그런 객체예요.',
          '`df.shape`는 `(행 수, 열 수)` 튜플이에요. 결측치는 `df["rain"].isna().sum()`으로 셀 수 있어요.',
          '날짜 열은 `"2026-07-20"` 같은 문자열이라 `min()`/`max()`가 그대로 사전순 비교로 동작해요. `pd.to_datetime`으로 바꾸면 시각까지 출력되니 주의!',
        ],
        digit: 3,
        effect: 'power',
      },
      {
        id: 'tropical',
        title: '열대야 추적',
        topic: '불리언 인덱싱 · groupby · idxmax',
        story: '관측소장의 메모: "열대야가 가장 심한 곳과 일교차가 가장 컸던 날을 찾으면 다음 단서가 보일 것."',
        task: [
          '**열대야 메모**에 적힌 기준으로 관측소별 열대야 일수를 구하세요.',
          '관측소 이름 가나다순으로 `이름: N일` 형식으로 출력하세요. **열대야가 0일인 관측소도 반드시 출력**합니다.',
          '마지막 줄: 일교차(`tmax - tmin`)가 가장 큰 행을 찾아 `최대 일교차: 날짜 관측소 값` 형식으로 출력 (값은 소수 첫째 자리까지)',
        ],
        outputExample: '가: 4일\n나: 0일\n다: 2일\n최대 일교차: 2026-01-05 나 12.4',
        papers: ['weather_log', 'tropical_note'],
        clue: '책상 위 모니터 옆 메모와 북쪽 벽 클립보드가 필요해요.',
        starter: STARTER,
        solution: `import io
import pandas as pd

df = pd.read_csv(io.StringIO(weather_csv))
hot = df[df["tmin"] >= 25]
counts = hot.groupby("station").size()
for name in sorted(df["station"].unique()):
    print(f"{name}: {counts.get(name, 0)}일")

df["range"] = df["tmax"] - df["tmin"]
row = df.loc[df["range"].idxmax()]
print(f"최대 일교차: {row['date']} {row['station']} {row['range']:.1f}")`,
        hiddenVariants: WEATHER_HIDDEN,
        requires: [PANDAS, { kind: 'node', nodes: ['Compare'], message: '비교 연산(`>=`)으로 조건을 만들어 행을 걸러내세요.' }],
        hints: [
          '`df[df["tmin"] >= 25]`처럼 조건식(불리언 Series)을 대괄호에 넣으면 조건에 맞는 행만 남아요.',
          '`value_counts()`나 `groupby().size()` 결과에는 0개인 관측소가 **빠져** 있어요. 전체 관측소 목록을 돌면서 `.get(이름, 0)`으로 꺼내 보세요.',
          '`idxmax()`는 최댓값이 있는 행의 **인덱스**를 돌려줘요. `df.loc[인덱스]`로 그 행 전체를 꺼낼 수 있어요.',
        ],
        digit: 1,
      },
      {
        id: 'alert',
        title: '호우 경보 판정',
        topic: '결측치 처리 · & | 복합 조건 · 다중 정렬',
        story: '경보 장치가 "지난 관측 기간의 호우 경보 기록"을 요구한다. 판정 기준표대로 정확히 골라내야 한다.',
        task: [
          '**호우 경보 기준표**의 규칙을 그대로 코드로 옮기세요.',
          '경보에 해당하는 행을 **날짜 오름차순, 같은 날짜는 관측소 이름 가나다순**으로 정렬해 한 줄씩 `날짜 관측소 강수량mm` 형식으로 출력 (강수량은 소수 첫째 자리)',
          '마지막 줄: `경보 N건`',
        ],
        outputExample: '2026-01-03 가 64.5mm\n2026-01-03 다 31.0mm\n경보 2건',
        papers: ['weather_log', 'alert_manual'],
        clue: '동쪽 벽 코르크보드에 기준표가 있어요.',
        starter: STARTER,
        solution: `import io
import pandas as pd

df = pd.read_csv(io.StringIO(weather_csv))
df["rain"] = df["rain"].fillna(0)
cond = ((df["rain"] >= 30) & (df["humidity"] >= 85)) | (df["rain"] >= 60)
alert = df[cond].sort_values(["date", "station"])
for _, r in alert.iterrows():
    print(f"{r['date']} {r['station']} {r['rain']:.1f}mm")
print(f"경보 {len(alert)}건")`,
        hiddenVariants: WEATHER_HIDDEN,
        requires: [PANDAS, { kind: 'node', nodes: ['BitAnd', 'BitOr'], message: 'pandas 조건은 `and`/`or` 대신 `&`/`|`로 묶어야 해요.' }],
        hints: [
          'pandas에서 조건 두 개를 묶을 때는 `&`(그리고), `|`(또는)를 쓰고, 각 조건을 **괄호로 감싸야** 해요. `and`를 쓰면 오류가 나요.',
          '결측치는 비교하면 항상 거짓이 돼요. 기준표대로 `fillna(0)`으로 먼저 채우세요.',
          '`sort_values(["date", "station"])`처럼 열 이름 리스트를 주면 앞 열 기준으로 정렬하고, 같으면 다음 열로 정렬해요.',
        ],
        digit: 4,
      },
    ],
  },
  {
    id: 'd2',
    label: '2차시',
    title: '병합 · 그룹 집계 · 데이터 정제',
    lockName: '비 자물쇠',
    lockColor: '#4d7fbf',
    missions: [
      {
        id: 'ledger',
        title: '매점 매출 정산',
        topic: 'DataFrame 생성 · merge · groupby · 서식',
        story: '관측소 1층 매점의 금고가 잠겨 있다. 2주 동안의 매출을 정확히 정산해야 금고가 열린다.',
        task: [
          '**판매 장부**(`sales_csv`: 날짜, 상품, 수량)와 **가격표**(`menu`: 상품·분류·가격이 담긴 딕셔너리)를 수집하세요.',
          '두 표를 상품 이름으로 합쳐 매출(가격 × 수량) 열을 만드세요.',
          '1줄: `총매출: 1,234,500원` (천 단위 쉼표)',
          '다음 줄들: 분류별 매출을 **큰 순서대로** `분류: 금액원` 형식으로 출력',
          '마지막 줄: 매출 1위 상품을 `1위 상품: 이름 (금액원)` 형식으로 출력',
        ],
        outputExample: '총매출: 1,000,000원\n음료: 400,000원\n식사: 350,000원\n간식: 250,000원\n1위 상품: 컵라면 (210,000원)',
        papers: ['sales_ledger', 'menu_board'],
        clue: '남쪽 선반 앞 클립보드와 동쪽 벽 가격표를 찾아보세요.',
        starter: STARTER,
        solution: `import io
import pandas as pd

sales = pd.read_csv(io.StringIO(sales_csv))
df = sales.merge(pd.DataFrame(menu), on="item")
df["revenue"] = df["price"] * df["qty"]
print(f"총매출: {df['revenue'].sum():,}원")

cat = df.groupby("category")["revenue"].sum().sort_values(ascending=False)
for name, value in cat.items():
    print(f"{name}: {value:,}원")

item = df.groupby("item")["revenue"].sum()
print(f"1위 상품: {item.idxmax()} ({item.max():,}원)")`,
        hiddenVariants: SALES_HIDDEN,
        requires: [
          { kind: 'call', names: ['merge', 'map', 'join'], message: '가격표와 장부를 `merge()`(또는 `map()`)로 연결하세요.' },
          { kind: 'call', names: ['groupby'], message: '분류별 합계는 `groupby()`로 구하세요.' },
        ],
        hints: [
          '`pd.DataFrame(menu)`는 딕셔너리의 키를 열 이름으로 쓰는 표를 만들어요.',
          '`sales.merge(menu_df, on="item")`은 같은 상품 이름끼리 행을 이어 붙여요.',
          '천 단위 쉼표는 f-string 서식 `{값:,}`으로 넣을 수 있어요.',
        ],
        digit: 1,
      },
      {
        id: 'weekday',
        title: '요일의 비밀',
        topic: 'to_datetime · dt 접근자 · 기간 비교',
        story: '금고 안쪽 서랍에 또 하나의 잠금 장치가 있다. 점장 메모에 따르면 "요일별 장사 흐름"이 암호의 열쇠다.',
        task: [
          '**점장 메모**의 정의에 따라 **일별 매출**(그날 모든 상품 매출의 합)을 구하세요.',
          '월요일부터 금요일 순서로 요일별 **평균 일매출**을 `월: 52,300원` 형식으로 출력 (평균은 소수점 아래 버림)',
          '다음 줄: 평균 일매출이 가장 높은 요일을 `최고 요일: 금` 형식으로 출력',
          '마지막 줄: 1주차 대비 2주차 총매출 증감률을 `2주차 증감: +7.3%` 형식으로 출력 (부호 포함, 소수 첫째 자리)',
        ],
        outputExample: '월: 50,000원\n화: 52,000원\n수: 55,500원\n목: 51,000원\n금: 60,250원\n최고 요일: 금\n2주차 증감: -3.2%',
        papers: ['sales_ledger', 'menu_board', 'weekday_note'],
        clue: '동쪽 벽 온도계 아래에 점장 메모 카드가 있어요.',
        starter: STARTER,
        solution: `import io
import pandas as pd

sales = pd.read_csv(io.StringIO(sales_csv))
df = sales.merge(pd.DataFrame(menu), on="item")
df["revenue"] = df["price"] * df["qty"]

daily = df.groupby("date")["revenue"].sum().reset_index()
daily["date"] = pd.to_datetime(daily["date"])
daily["wd"] = daily["date"].dt.dayofweek
names = ["월", "화", "수", "목", "금"]
avg = daily.groupby("wd")["revenue"].mean()
for wd, value in avg.items():
    print(f"{names[wd]}: {int(value):,}원")
print(f"최고 요일: {names[avg.idxmax()]}")

week = (daily["date"] - daily["date"].min()).dt.days // 7
w = daily.groupby(week)["revenue"].sum()
change = (w.iloc[1] - w.iloc[0]) / w.iloc[0] * 100
print(f"2주차 증감: {change:+.1f}%")`,
        hiddenVariants: SALES_HIDDEN,
        requires: [{ kind: 'call', names: ['to_datetime'], message: '날짜 문자열을 `pd.to_datetime()`으로 날짜 자료형으로 바꿔 요일을 구하세요.' }],
        hints: [
          '`pd.to_datetime(열)`로 바꾸면 `.dt.dayofweek`(월=0 … 일=6)로 요일 번호를 얻을 수 있어요.',
          '"요일별 평균 일매출"은 상품별 행의 평균이 아니라, **날짜별로 먼저 합친 뒤** 요일별로 평균을 내야 해요.',
          '주차는 `(날짜 - 첫 날짜).dt.days // 7`로 0, 1을 만들 수 있어요. 부호 있는 서식은 `{값:+.1f}`예요.',
        ],
        digit: 5,
      },
      {
        id: 'torn',
        title: '찢어진 장부 복원',
        topic: 'str.strip · drop_duplicates · transform · fillna',
        story: '휴지통 옆에서 구겨진 장부 조각을 찾았다. 엉망으로 적혀 있지만 복원 규칙대로 정리하면 마지막 숫자를 얻을 수 있다.',
        task: [
          '**찢어진 장부 조각**(`torn_csv`)과 **장부 복원 규칙**, **가격표**를 수집하세요.',
          '복원 규칙의 **순서를 지켜** 데이터를 정리하세요.',
          '1줄: `중복 제거: N행` (지운 행 수)',
          '2줄: `빈 수량: N칸` (중복 제거 후 남은 빈칸 수)',
          '3줄: `복원한 총 판매 수량: N개`',
          '4줄: `복원한 총매출: 1,234,000원`',
        ],
        outputExample: '중복 제거: 2행\n빈 수량: 4칸\n복원한 총 판매 수량: 700개\n복원한 총매출: 1,050,000원',
        papers: ['torn_ledger', 'torn_rules', 'menu_board'],
        clue: '남쪽 휴지통 옆 바닥과 남쪽 벽(선반 오른쪽)을 살펴보세요.',
        starter: STARTER,
        solution: `import io
import pandas as pd

df = pd.read_csv(io.StringIO(torn_csv))
df["item"] = df["item"].str.strip()
before = len(df)
df = df.drop_duplicates()
print(f"중복 제거: {before - len(df)}행")
print(f"빈 수량: {df['qty'].isna().sum()}칸")

fill = df.groupby("item")["qty"].transform("mean") // 1
df["qty"] = df["qty"].fillna(fill)
df = df.merge(pd.DataFrame(menu), on="item")
df["revenue"] = df["qty"] * df["price"]
print(f"복원한 총 판매 수량: {int(df['qty'].sum())}개")
print(f"복원한 총매출: {int(df['revenue'].sum()):,}원")`,
        hiddenVariants: TORN_HIDDEN,
        requires: [
          { kind: 'call', names: ['strip'], message: '상품 이름의 앞뒤 공백을 `.str.strip()`으로 지우세요.' },
          { kind: 'call', names: ['drop_duplicates'], message: '중복 행은 `drop_duplicates()`로 지우세요.' },
          { kind: 'call', names: ['fillna'], message: '빈 수량은 `fillna()`로 채우세요.' },
        ],
        hints: [
          '`" 젤리"`와 `"젤리"`는 다른 글자예요. 공백을 먼저 지워야 숨어 있던 중복이 드러나요.',
          '`df.groupby("item")["qty"].transform("mean")`은 각 행 옆에 그 상품의 평균을 붙인 Series를 돌려줘요. 빈칸(NaN)은 평균 계산에서 빠져요.',
          '버림은 `// 1` 또는 `np.floor()`로 할 수 있어요. 수량에 NaN이 있으면 열이 실수형이 되니 출력할 때 `int()`로 바꾸세요.',
        ],
        digit: 9,
      },
    ],
  },
  {
    id: 'd3',
    label: '3차시',
    title: 'matplotlib 시각화',
    lockName: '번개 자물쇠',
    lockColor: '#e3b23c',
    missions: [
      {
        id: 'trend',
        title: '기온 추세 보고서',
        topic: 'plot · axhline · legend · 정렬',
        story: '기상청 보고 단말기가 깨어났다. 관측소별 최고기온 추세 그래프를 양식대로 제출해야 한다.',
        task: [
          '관측소마다 **날짜 순서대로** 최고기온(`tmax`) 선 그래프를 하나씩, 모두 한 그래프 칸에 그리세요. 각 선의 이름(label)은 관측소 이름입니다.',
          '`plt.axhline()`으로 33℃ 폭염 기준선을 그리고 이름을 `폭염 기준`으로 붙이세요.',
          '**그래프 보고서 양식**(제목, x축 이름, y축 이름, 범례)을 지키세요.',
          '`print()`로 출력할 내용은 없어요. ▶ 실행으로 그래프를 확인한 뒤 제출하세요.',
        ],
        papers: ['weather_log', 'chart_rules'],
        clue: '동쪽 벽 코르크보드에서 보고서 양식을 찾아보세요.',
        starter: STARTER,
        solution: `import io
import pandas as pd
import matplotlib.pyplot as plt

df = pd.read_csv(io.StringIO(weather_csv)).sort_values("date")
for name, g in df.groupby("station"):
    plt.plot(g["date"], g["tmax"], marker="o", label=name)
plt.axhline(33, color="red", linestyle="--", label="폭염 기준")
plt.title("관측소별 최고기온")
plt.xlabel("날짜")
plt.ylabel("최고기온(℃)")
plt.xticks(rotation=45)
plt.legend()`,
        harness: CHART_HARNESS,
        hiddenVariants: WEATHER_HIDDEN,
        requires: [
          { kind: 'call', names: ['plot'], message: '선 그래프는 `plt.plot()`으로 그리세요.' },
          { kind: 'call', names: ['axhline'], message: '폭염 기준선은 `plt.axhline()`으로 그리세요.' },
          { kind: 'call', names: ['legend'], message: '범례를 `plt.legend()`로 표시하세요.' },
        ],
        hints: [
          'CSV의 행은 날짜 순서가 아니에요! `sort_values("date")`로 먼저 정렬하지 않으면 선이 엉켜요.',
          '`for name, g in df.groupby("station"):`으로 관측소별 작은 표 `g`를 하나씩 꺼낼 수 있어요.',
          '`plt.plot(x, y, label="이름")`처럼 label을 주고 마지막에 `plt.legend()`를 호출하세요. 제출하면 그래프 검사 결과가 출력돼요.',
        ],
        digit: 2,
      },
      {
        id: 'dashboard',
        title: '매점 대시보드',
        topic: 'subplots · bar · barh · 정렬 방향',
        story: '매점 사장님의 태블릿이 켜졌다. 한 화면에 두 그래프를 나란히 놓은 대시보드를 만들어야 잠금이 풀린다.',
        task: [
          '`plt.subplots(1, 2)`로 그래프 칸 두 개를 나란히 만드세요.',
          '왼쪽 칸: 분류별 총매출 **세로 막대**. 매출이 큰 분류가 **왼쪽부터** 오도록 정렬',
          '오른쪽 칸: 상품별 총 판매 수량 **가로 막대**. 많이 팔린 상품이 **맨 위**에 오도록 정렬',
          '두 칸 모두 **그래프 보고서 양식**(제목, x축 이름, y축 이름)을 지키세요. 막대 그래프에는 범례가 필요 없어요.',
        ],
        papers: ['sales_ledger', 'menu_board', 'chart_rules'],
        clue: '판매 장부, 가격표, 보고서 양식이 모두 필요해요.',
        starter: STARTER,
        solution: `import io
import pandas as pd
import matplotlib.pyplot as plt

df = pd.read_csv(io.StringIO(sales_csv)).merge(pd.DataFrame(menu), on="item")
df["revenue"] = df["price"] * df["qty"]
cat = df.groupby("category")["revenue"].sum().sort_values(ascending=False)
qty = df.groupby("item")["qty"].sum().sort_values()

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11, 4))
ax1.bar(cat.index, cat.values)
ax1.set_title("분류별 매출")
ax1.set_xlabel("분류")
ax1.set_ylabel("매출(원)")
ax2.barh(qty.index, qty.values)
ax2.set_title("상품별 판매 수량")
ax2.set_xlabel("수량(개)")
ax2.set_ylabel("상품")
fig.tight_layout()`,
        harness: CHART_HARNESS,
        hiddenVariants: SALES_HIDDEN,
        requires: [
          { kind: 'call', names: ['subplots'], message: '`plt.subplots(1, 2)`로 그래프 칸 두 개를 만드세요.' },
          { kind: 'call', names: ['bar'], message: '왼쪽 칸은 `ax.bar()`로 그리세요.' },
          { kind: 'call', names: ['barh'], message: '오른쪽 칸은 `ax.barh()`로 그리세요.' },
        ],
        hints: [
          '`fig, (ax1, ax2) = plt.subplots(1, 2)` 다음에는 `plt.title()` 대신 `ax1.set_title()`, `ax1.set_xlabel()`처럼 칸마다 따로 설정해요.',
          '가로 막대(`barh`)는 **첫 번째 값을 맨 아래**에 그려요. 많이 팔린 상품을 위에 두려면 오름차순으로 정렬해서 넘기세요.',
          '`Series.index`는 막대 이름, `Series.values`는 막대 길이로 쓸 수 있어요.',
        ],
        digit: 6,
      },
      {
        id: 'signal',
        title: '숨은 신호 해독',
        topic: 'concat · 자료 형식 변환 · scatter',
        story: '마지막 잠금 장치. 세 대의 센서가 서로 다른 형식으로 남긴 좌표를 합쳐 찍으면 탈출 암호의 마지막 숫자가 떠오른다고 한다.',
        task: [
          '**A·B·C 센서 기록**과 **신호 해독 규칙**을 수집하세요. 세 기록은 형식이 모두 다릅니다.',
          '해독 규칙대로 세 기록을 하나의 DataFrame(열: `x`, `y`, `power`)으로 합치고, 진짜 신호만 남기세요.',
          '1줄: `신호 점: N개`',
          '진짜 신호를 산점도(`scatter`)로 그리세요. 보고서 양식(제목, x축 이름, y축 이름)을 지키세요.',
          '▶ 실행해서 그래프에 떠오른 숫자를 확인해 보세요!',
        ],
        outputExample: '신호 점: 20개',
        papers: ['sensor_a', 'sensor_b', 'sensor_c', 'signal_rules', 'chart_rules'],
        clue: '책상 위, 북쪽 서류함 위, 북쪽 화이트보드를 살펴보세요.',
        starter: STARTER,
        solution: `import io
import pandas as pd
import matplotlib.pyplot as plt

a = pd.DataFrame(sensor_a)
b = pd.read_csv(io.StringIO(sensor_b))
c = pd.DataFrame([s.split(";") for s in sensor_c], columns=["x", "y", "power"]).astype(float)
c["x"] = c["x"] / 10
c["y"] = c["y"] / 10

points = pd.concat([a, b, c], ignore_index=True)
signal = points[points["power"] >= 0.6]
print(f"신호 점: {len(signal)}개")

plt.scatter(signal["x"], signal["y"])
plt.title("숨은 신호")
plt.xlabel("x")
plt.ylabel("y")
plt.gca().set_aspect("equal")`,
        harness: CHART_HARNESS,
        hiddenVariants: SIGNAL_HIDDEN,
        requires: [
          { kind: 'call', names: ['concat'], message: '세 기록을 `pd.concat()`으로 하나로 합치세요.' },
          { kind: 'call', names: ['scatter'], message: '산점도는 `plt.scatter()`로 그리세요.' },
        ],
        hints: [
          'C 기록은 `"123;245;0.81"` 같은 문자열이에요. `split(";")`로 나눈 리스트들로 DataFrame을 만들고 `astype(float)`로 숫자로 바꾸세요.',
          'C 센서는 좌표를 10배로 기록했어요. x, y만 10으로 나누고 power는 그대로 두세요.',
          '`pd.concat([a, b, c], ignore_index=True)`로 합친 뒤 power 기준으로 걸러내세요. 그래프에 숫자 모양이 또렷하게 보이면 성공에 가까워요.',
        ],
        digit: SIGNAL_DIGIT,
      },
    ],
  },
];
