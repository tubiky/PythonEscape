import type { LessonGroup } from '../types';

/**
 * 4단계: matplotlib. 심화 코스 3차시 준비와, 자기 자료로 분석해 보는 종합 실전.
 * chart: true인 연습은 그래프의 구조와 데이터(제목·축 이름 유무, 값, 범례)를 채점합니다.
 */

const csv = (...lines: string[]) => lines.join('\n');

const PLANTS = csv('day,kind,height', '3,콩,9', '1,콩,2', '2,해바라기,6', '1,해바라기,3', '2,콩,5', '4,해바라기,15', '3,해바라기,10', '4,콩,12');
const PLANTS_2 = csv('day,kind,height', '2,무,8', '1,파,4', '1,무,3', '2,파,5', '3,파,7', '3,무,11');

export const CHARTS: LessonGroup[] = [
  {
    id: 'mp-start',
    mission: '심화 3차시 준비',
    title: '선 그래프로 변화 보기',
    ready: '제목, 축 이름, 범례, 기준선까지 갖춘 그래프를 그렸어요. 심화 코스의 **기온 추세 보고서**에 쓰이는 기능이에요.',
    lessons: [
      {
        id: 'mp-line',
        title: '첫 그래프 그리기',
        blocks: [
          { type: 'text', text: '**matplotlib**은 그래프를 그리는 도구예요. `import matplotlib.pyplot as plt`로 불러와요. `plt.plot(x값들, y값들)`은 점을 순서대로 이어 선을 그려요.' },
          { type: 'try', code: 'import matplotlib.pyplot as plt\n\nday = ["월", "화", "수", "목", "금"]\nsteps = [5200, 8100, 3000, 9600, 7000]\nplt.plot(day, steps, marker="o")\nplt.title("요일별 걸음 수")\nplt.xlabel("요일")\nplt.ylabel("걸음 수")' },
          { type: 'text', text: '`title`은 제목, `xlabel`과 `ylabel`은 축 이름이에요. 그래프만 보는 사람도 **무엇을 나타내는지** 알 수 있어야 하니 세 가지는 꼭 붙여요.' },
          { type: 'table', columns: ['꾸미기', '예'], rows: [['점 모양', '`marker="o"`, `marker="s"`'], ['색', '`color="green"`'], ['선 모양', '`linestyle="--"`'], ['선 굵기', '`linewidth=3`']] },
          { type: 'note', text: '내 컴퓨터에서는 마지막에 `plt.show()`를 써야 창이 떠요. 여기와 게임에서는 없어도 자동으로 보여요.' },
        ],
        exercise: {
          chart: true,
          lead: '“목표 그래프 보기”를 눌러 무엇을 그릴지 먼저 확인하세요. 색과 글자 내용은 달라도 괜찮아요.',
          task: ['`month`를 x, `books`를 y로 하는 선 그래프를 그리세요.', '제목, x축 이름, y축 이름을 모두 붙이세요.'],
          variables: { month: ['3월', '4월', '5월', '6월'], books: [4, 7, 3, 9] },
          expected: '',
          starter: 'import matplotlib.pyplot as plt\n\n',
          solution: 'import matplotlib.pyplot as plt\n\nplt.plot(month, books, marker="o")\nplt.title("월별 읽은 책")\nplt.xlabel("월")\nplt.ylabel("권수")',
          hiddenVariants: [{ month: ['9월', '10월', '11월'], books: [1, 6, 2] }],
          requires: [{ kind: 'call', names: ['plot'], message: '`plt.plot(month, books)`로 선을 그리세요.' }],
          hints: ['`plt.plot(month, books)`', '`plt.title("...")`, `plt.xlabel("...")`, `plt.ylabel("...")`을 한 줄씩 써요.'],
        },
      },
      {
        id: 'mp-lines',
        title: '여러 선 비교하기: 범례와 기준선',
        blocks: [
          { type: 'text', text: '`plt.plot()`을 여러 번 쓰면 한 칸에 겹쳐 그려져요. 선마다 `label`로 이름을 붙이고 마지막에 `plt.legend()`를 쓰면 **범례**가 나와요.' },
          { type: 'try', code: 'import matplotlib.pyplot as plt\n\nweek = [1, 2, 3, 4]\nplt.plot(week, [12, 15, 14, 18], marker="o", label="하늘")\nplt.plot(week, [10, 11, 16, 17], marker="s", label="바다")\nplt.axhline(15, color="red", linestyle="--", label="목표")\nplt.title("주별 팔굽혀펴기 기록")\nplt.xlabel("주차")\nplt.ylabel("횟수")\nplt.legend()' },
          { type: 'text', text: '`plt.axhline(값)`은 가로로 긴 **기준선**이에요. 목표나 평균과 비교할 때 써요. 세로선은 `plt.axvline(값)`이고요.' },
          { type: 'note', text: '`legend()`는 이름표를 모아 보여 주는 명령이라, 선을 **모두 그린 다음**에 써야 해요.' },
        ],
        exercise: {
          chart: true,
          task: ['x는 `week`로 하고, `sky`는 이름 `하늘`, `sea`는 이름 `바다`로 선 두 개를 그리세요.', '20에 기준선을 긋고 이름을 `목표`로 붙이세요.', '제목, 축 이름, 범례를 붙이세요.'],
          variables: { week: [1, 2, 3, 4], sky: [14, 18, 21, 23], sea: [19, 17, 20, 25] },
          expected: '',
          starter: 'import matplotlib.pyplot as plt\n\nplt.plot(week, sky, label="하늘")\n',
          solution: 'import matplotlib.pyplot as plt\n\nplt.plot(week, sky, marker="o", label="하늘")\nplt.plot(week, sea, marker="s", label="바다")\nplt.axhline(20, color="red", linestyle="--", label="목표")\nplt.title("주별 독서 시간")\nplt.xlabel("주차")\nplt.ylabel("시간")\nplt.legend()',
          hiddenVariants: [{ week: [1, 2, 3], sky: [5, 30, 22], sea: [8, 9, 10] }],
          requires: [
            { kind: 'call', names: ['axhline'], message: '기준선은 `plt.axhline(20, label="목표")`로 그리세요.' },
            { kind: 'call', names: ['legend'], message: '마지막에 `plt.legend()`로 범례를 표시하세요.' },
          ],
          hints: ['`plt.plot(week, sea, label="바다")`를 한 줄 더 써요.', '`plt.axhline(20, label="목표")`', '범례에 `목표`가 안 보이면 `legend()`가 기준선보다 먼저 나왔는지 확인하세요.'],
        },
      },
    ],
  },
  {
    id: 'mp-shapes',
    mission: '심화 3차시 준비',
    title: '질문에 맞는 그래프 고르기',
    ready: '막대그래프, 산점도, 히스토그램을 그리고 언제 쓰는지 알게 됐어요.',
    lessons: [
      {
        id: 'mp-bar',
        title: '막대그래프로 크기 비교하기',
        blocks: [
          { type: 'text', text: '무엇을 알고 싶은지에 따라 알맞은 그래프가 달라요.' },
          { type: 'table', columns: ['알고 싶은 것', '그래프', '명령'], rows: [
            ['시간에 따른 변화', '선 그래프', '`plt.plot`'],
            ['종류별 크기 비교', '막대그래프', '`plt.bar`, `plt.barh`'],
            ['두 값 사이의 관계', '산점도', '`plt.scatter`'],
            ['값이 퍼진 모양', '히스토그램', '`plt.hist`'],
          ] },
          { type: 'text', text: 'pandas로 묶은 결과는 바로 막대로 그릴 수 있어요. 이름표는 `.index`, 값은 `.values`예요. **정렬한 다음** 그리면 순위가 한눈에 보여요.' },
          { type: 'try', code: 'import pandas as pd\nimport matplotlib.pyplot as plt\n\ndf = pd.DataFrame({"sport": ["축구", "농구", "축구", "탁구", "축구", "탁구"], "count": [3, 2, 4, 1, 2, 5]})\nby = df.groupby("sport")["count"].sum().sort_values(ascending=False)\nplt.bar(by.index, by.values)\nplt.title("종목별 참가 횟수")\nplt.xlabel("종목")\nplt.ylabel("횟수")' },
          { type: 'note', text: '이름이 길면 가로 막대 `plt.barh(이름, 값)`가 읽기 좋아요. 단, `barh`는 **첫 번째 값을 맨 아래**에 그려요. 큰 값을 위에 두려면 작은 값부터 정렬해서 넘기세요.' },
        ],
        exercise: {
          chart: true,
          lead: '`vote_csv`는 반별 축제 메뉴 투표 결과예요.',
          task: ['메뉴(`menu`)별 표(`votes`)의 합계를 **가로 막대**로 그리세요.', '표가 가장 많은 메뉴가 **맨 위**에 오게 하세요.', '제목과 두 축 이름을 붙이세요.'],
          variables: { vote_csv: csv('room,menu,votes', '1반,떡볶이,12', '1반,와플,9', '1반,핫도그,4', '2반,떡볶이,8', '2반,와플,14', '2반,핫도그,6') },
          expected: '',
          starter: 'import io\nimport pandas as pd\nimport matplotlib.pyplot as plt\n\ndf = pd.read_csv(io.StringIO(vote_csv))\n',
          solution: 'import io\nimport pandas as pd\nimport matplotlib.pyplot as plt\n\ndf = pd.read_csv(io.StringIO(vote_csv))\nby = df.groupby("menu")["votes"].sum().sort_values()\nplt.barh(by.index, by.values)\nplt.title("축제 메뉴 투표")\nplt.xlabel("표")\nplt.ylabel("메뉴")',
          hiddenVariants: [{ vote_csv: csv('room,menu,votes', '1반,김밥,20', '2반,김밥,3', '1반,식혜,11', '2반,식혜,5', '1반,전,30', '2반,전,1') }],
          requires: [
            { kind: 'call', names: ['groupby'], message: '메뉴별 합계를 `groupby()`로 먼저 구하세요.' },
            { kind: 'call', names: ['barh'], message: '가로 막대는 `plt.barh()`로 그리세요.' },
          ],
          hints: ['`by = df.groupby("menu")["votes"].sum().sort_values()`는 작은 값부터 정렬해요.', '`plt.barh(by.index, by.values)`', '가로 막대에서는 x축이 값(표), y축이 이름(메뉴)이에요.'],
        },
      },
      {
        id: 'mp-scatter',
        title: '산점도로 관계 찾기',
        blocks: [
          { type: 'text', text: '`plt.scatter(x, y)`는 선으로 잇지 않고 **점만** 찍어요. 점들이 오른쪽 위로 모이면 “하나가 클수록 다른 것도 크다”는 뜻이에요.' },
          { type: 'try', code: 'import pandas as pd\nimport matplotlib.pyplot as plt\n\ndf = pd.DataFrame({"sleep": [5, 6, 6.5, 7, 8, 8.5], "focus": [40, 55, 52, 68, 80, 78]})\nplt.scatter(df["sleep"], df["focus"])\nplt.title("잠과 집중력")\nplt.xlabel("잔 시간(시간)")\nplt.ylabel("집중력 점수")\nprint(f"상관계수: {df[\'sleep\'].corr(df[\'focus\']):.2f}")' },
          { type: 'text', text: '**상관계수**는 1에 가까우면 같이 커지고, -1에 가까우면 하나가 커질 때 다른 하나는 작아져요. 0에 가까우면 뚜렷한 관계가 없어요.' },
          { type: 'note', text: '같이 움직인다고 해서 하나가 다른 하나의 **원인**이라고 말할 수는 없어요. 다른 이유가 있을 수도 있거든요.' },
        ],
        exercise: {
          chart: true,
          lead: '`stand`는 날마다 기온(`temp`)과 레모네이드 판매량(`cups`)을 적은 자료예요. 기계가 고장 난 날은 `cups`가 0으로 적혀 있어요.',
          task: ['`cups`가 0인 날은 빼고, 남은 날 수를 `4일` 형식으로 출력하세요.', '남은 날의 기온을 x, 판매량을 y로 산점도를 그리고 제목과 축 이름을 붙이세요.'],
          variables: { stand: { temp: [21, 25, 28, 30, 33], cups: [14, 22, 0, 35, 41] } },
          expected: '4일',
          starter: 'import pandas as pd\nimport matplotlib.pyplot as plt\n\ndf = pd.DataFrame(stand)\n',
          solution: 'import pandas as pd\nimport matplotlib.pyplot as plt\n\ndf = pd.DataFrame(stand)\ndf = df[df["cups"] > 0]\nprint(f"{len(df)}일")\nplt.scatter(df["temp"], df["cups"])\nplt.title("기온과 레모네이드 판매량")\nplt.xlabel("기온(℃)")\nplt.ylabel("판매량(잔)")',
          hiddenVariants: [{ stand: { temp: [18, 20, 31, 29], cups: [0, 9, 38, 0] } }],
          requires: [{ kind: 'call', names: ['scatter'], message: '산점도는 `plt.scatter()`로 그리세요.' }],
          hints: ['먼저 `df = df[df["cups"] > 0]`으로 걸러요.', '`plt.scatter(df["temp"], df["cups"])`'],
        },
      },
      {
        id: 'mp-hist',
        title: '히스토그램으로 퍼진 모양 보기',
        blocks: [
          { type: 'text', text: '평균이 같아도 모두 비슷한 점수일 수도, 높고 낮은 점수로 갈렸을 수도 있어요. **히스토그램**은 값을 구간으로 나누어 구간마다 몇 개인지 막대로 보여 줘요.' },
          { type: 'try', code: 'import matplotlib.pyplot as plt\n\nscores = [52, 55, 61, 64, 66, 68, 71, 73, 74, 75, 78, 82, 85, 91]\nplt.hist(scores, bins=[50, 60, 70, 80, 90, 100], edgecolor="white")\nplt.axvline(sum(scores) / len(scores), color="red", linestyle="--")\nplt.title("점수 분포")\nplt.xlabel("점수")\nplt.ylabel("학생 수")' },
          { type: 'text', text: '`bins`는 구간의 **경계**예요. 각 구간은 왼쪽 값은 포함하고 오른쪽 값은 포함하지 않아요(마지막 구간만 양쪽 모두 포함). 구간을 `bins=3`처럼 개수로 줄 수도 있어요. 바꿔 보면 인상이 꽤 달라져요.' },
        ],
        exercise: {
          chart: true,
          task: ['통학 시간 `minutes`를 경계 `0, 10, 20, 30, 40`으로 나눈 히스토그램을 그리세요.', '제목과 축 이름을 붙이세요.'],
          variables: { minutes: [5, 8, 12, 15, 15, 18, 22, 25, 34] },
          expected: '',
          starter: 'import matplotlib.pyplot as plt\n\nplt.hist(minutes)\n',
          solution: 'import matplotlib.pyplot as plt\n\nplt.hist(minutes, bins=[0, 10, 20, 30, 40], edgecolor="white")\nplt.title("통학 시간 분포")\nplt.xlabel("통학 시간(분)")\nplt.ylabel("학생 수")',
          hiddenVariants: [{ minutes: [3, 3, 9, 10, 20, 31, 39] }],
          requires: [{ kind: 'call', names: ['hist'], message: '`plt.hist()`로 그리세요.' }],
          hints: ['`bins=[0, 10, 20, 30, 40]`을 `hist()` 안에 더해요.'],
        },
      },
    ],
  },
  {
    id: 'mp-combine',
    mission: '심화 3차시 준비',
    title: 'pandas와 함께 쓰기',
    ready: '표를 묶어서 여러 선으로, 여러 칸으로 그렸어요. 심화 코스의 **매점 대시보드**에 필요한 내용이에요.',
    lessons: [
      {
        id: 'mp-group',
        title: '종류마다 선 하나씩 그리기',
        blocks: [
          { type: 'text', text: '`for 이름, 작은표 in df.groupby("열"):`은 종류별로 나눈 **작은 표**를 하나씩 꺼내 줘요. 그때마다 선을 하나씩 그리면 종류가 몇 개든 코드가 똑같아요.' },
          { type: 'try', code: 'import pandas as pd\nimport matplotlib.pyplot as plt\n\ndf = pd.DataFrame({\n    "year": [2024, 2025, 2026, 2024, 2025, 2026],\n    "club": ["밴드", "밴드", "밴드", "코딩", "코딩", "코딩"],\n    "members": [20, 24, 23, 12, 18, 27],\n})\nfor name, g in df.groupby("club"):\n    plt.plot(g["year"], g["members"], marker="o", label=name)\nplt.xticks([2024, 2025, 2026])\nplt.title("동아리 회원 수")\nplt.xlabel("연도")\nplt.ylabel("회원 수")\nplt.legend()' },
          { type: 'note', text: '선은 **표에 적힌 순서대로** 이어져요. 날짜가 뒤섞인 자료는 `sort_values()`로 먼저 정렬하지 않으면 선이 엉켜요. 날짜 글자가 겹치면 `plt.xticks(rotation=45)`로 기울이세요.' },
        ],
        exercise: {
          chart: true,
          lead: '`plant_csv`는 식물 키 기록인데 날짜 순서가 **뒤섞여** 있어요.',
          task: ['종류(`kind`)마다 `day`를 x, `height`를 y로 선을 그리고, 선 이름은 종류 이름으로 붙이세요. 선은 날짜 순서대로 이어져야 해요.', '제목, 축 이름, 범례를 붙이세요.'],
          variables: { plant_csv: PLANTS },
          expected: '',
          starter: 'import io\nimport pandas as pd\nimport matplotlib.pyplot as plt\n\ndf = pd.read_csv(io.StringIO(plant_csv))\n',
          solution: 'import io\nimport pandas as pd\nimport matplotlib.pyplot as plt\n\ndf = pd.read_csv(io.StringIO(plant_csv)).sort_values("day")\nfor name, g in df.groupby("kind"):\n    plt.plot(g["day"], g["height"], marker="o", label=name)\nplt.title("식물의 키")\nplt.xlabel("날")\nplt.ylabel("키(cm)")\nplt.legend()',
          hiddenVariants: [{ plant_csv: PLANTS_2 }],
          requires: [{ kind: 'call', names: ['plot'], message: '선은 `plt.plot()`으로 그리세요.' }, { kind: 'call', names: ['legend'], message: '`plt.legend()`로 범례를 표시하세요.' }],
          hints: ['읽은 뒤 `df = df.sort_values("day")`로 정렬해요.', '`for name, g in df.groupby("kind"):` 안에서 `plt.plot(g["day"], g["height"], label=name)`'],
        },
      },
      {
        id: 'mp-subplots',
        title: '그래프 여러 개 나란히 놓기',
        blocks: [
          { type: 'text', text: '`plt.subplots(행, 열)`은 그래프 칸을 여러 개 만들어요. `fig`는 전체 종이, `ax`는 그 안의 칸이에요. 칸마다 따로 그리고 따로 이름을 붙여요.' },
          { type: 'try', code: 'import matplotlib.pyplot as plt\n\nfig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 4))\n\nax1.bar(["1반", "2반", "3반"], [24, 31, 27])\nax1.set_title("반별 대출")\nax1.set_xlabel("반")\nax1.set_ylabel("권수")\n\nax2.plot([1, 2, 3, 4], [15, 22, 20, 25], marker="o")\nax2.set_title("주별 대출")\nax2.set_xlabel("주차")\nax2.set_ylabel("권수")\n\nfig.tight_layout()' },
          { type: 'table', columns: ['칸이 하나일 때', '칸이 여러 개일 때'], rows: [['`plt.plot()`', '`ax1.plot()`'], ['`plt.title()`', '`ax1.set_title()`'], ['`plt.xlabel()`', '`ax1.set_xlabel()`'], ['`plt.ylabel()`', '`ax1.set_ylabel()`'], ['`plt.xticks([4, 5, 6])` (눈금 정하기)', '`ax1.set_xticks([4, 5, 6])`']] },
          { type: 'note', text: '`fig.tight_layout()`은 글자가 겹치지 않게 간격을 맞춰 줘요. 맨 마지막에 쓰세요.' },
        ],
        exercise: {
          chart: true,
          lead: '`report`에는 요일(`day`), 방문자(`visitors`), 대출 권수(`loans`)가 있어요. 칸 두 개를 나란히 그리세요.',
          task: ['왼쪽 칸: 요일별 방문자 **세로 막대**', '오른쪽 칸: 방문자를 x, 대출 권수를 y로 한 **산점도**', '두 칸 모두 제목과 축 이름을 붙이세요.'],
          variables: { report: { day: ['월', '화', '수', '목', '금'], visitors: [30, 42, 25, 50, 61], loans: [12, 20, 9, 22, 31] } },
          expected: '',
          starter: 'import pandas as pd\nimport matplotlib.pyplot as plt\n\ndf = pd.DataFrame(report)\nfig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 4))\n',
          solution: 'import pandas as pd\nimport matplotlib.pyplot as plt\n\ndf = pd.DataFrame(report)\nfig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 4))\nax1.bar(df["day"], df["visitors"])\nax1.set_title("요일별 방문자")\nax1.set_xlabel("요일")\nax1.set_ylabel("방문자(명)")\nax2.scatter(df["visitors"], df["loans"])\nax2.set_title("방문자와 대출")\nax2.set_xlabel("방문자(명)")\nax2.set_ylabel("대출(권)")\nfig.tight_layout()',
          hiddenVariants: [{ report: { day: ['월', '수', '금'], visitors: [10, 80, 45], loans: [8, 33, 21] } }],
          requires: [
            { kind: 'call', names: ['bar'], message: '왼쪽 칸은 `ax1.bar()`로 그리세요.' },
            { kind: 'call', names: ['scatter'], message: '오른쪽 칸은 `ax2.scatter()`로 그리세요.' },
          ],
          hints: ['`ax1.bar(df["day"], df["visitors"])`', '`ax2.scatter(df["visitors"], df["loans"])`', '칸의 이름은 `title()`이 아니라 `set_title()`, `set_xlabel()`, `set_ylabel()`이에요.'],
        },
      },
    ],
  },
  {
    id: 'mp-project',
    mission: '종합 실전',
    title: '내 자료로 분석하기',
    ready: '읽기부터 그래프까지 혼자 해냈어요. 이제 심화 코스 **하늘마루 기상 관측소**에 도전하고, 궁금한 자료를 찾아 나만의 보고서도 만들어 보세요!',
    lessons: [
      {
        id: 'mp-report',
        title: '종합 실전: 학교 매트 대여 보고서',
        blocks: [
          { type: 'text', text: '자료만 있고 **무엇을 어떻게 할지는 스스로 정하는** 것이 진짜 분석이에요. 코드를 쓰기 전에 질문부터 정하세요.' },
          { type: 'table', columns: ['순서', '스스로에게 묻기'], rows: [
            ['1. 질문', '무엇을 알고 싶나? “어느 달에 가장 많이 빌릴까?”'],
            ['2. 확인', '행은 몇 개? 빈칸이나 이상한 값은?'],
            ['3. 요약', '무엇별로 묶어 무엇을 계산할까?'],
            ['4. 그래프', '변화, 비교, 관계, 분포 중 무엇을 보여 줄까?'],
            ['5. 결론', '그래프를 본 사람에게 한 문장으로 말한다면?'],
          ] },
          { type: 'text', text: '아래 예제는 질문 하나를 끝까지 풀어 본 것이에요. “요일에 따라 간식 판매가 다를까?”' },
          { type: 'try', variables: { snack_csv: csv('date,sold', '2026-03-02,30', '2026-03-03,', '2026-03-04,42', '2026-03-06,65', '2026-03-09,34', '2026-03-11,38', '2026-03-13,71') }, code: 'import io\nimport pandas as pd\nimport matplotlib.pyplot as plt\n\n# 읽기 → 정리 (빈칸은 기록이 없는 날이라 뺀다)\ndf = pd.read_csv(io.StringIO(snack_csv)).dropna()\ndf["date"] = pd.to_datetime(df["date"])\ndf["weekday"] = df["date"].dt.dayofweek\n\n# 요약\nnames = ["월", "화", "수", "목", "금"]\nby = df.groupby("weekday")["sold"].mean()\nlabels = [names[i] for i in by.index]\n\n# 그래프 → 결론\nplt.bar(labels, by.values)\nplt.title("요일별 평균 간식 판매량")\nplt.xlabel("요일")\nplt.ylabel("판매량(개)")\nprint(f"{names[by.idxmax()]}요일에 평균 {by.max():.0f}개로 가장 많이 팔려요.")' },
        ],
        exercise: {
          chart: true,
          lead: '체육관의 매트 대여 기록 `mat_csv`와 동아리 정보 `clubs`로 보고서를 만드세요.',
          task: [
            '`club`의 앞뒤 공백을 지우고, 똑같은 줄은 하나만 남기세요. 빈 `count`는 0으로 채우세요.',
            '`clubs`와 합쳐 종류(`type`)를 가져오세요.',
            '첫 줄에 `총 대여: 64개` 형식으로 합계를 출력하세요.',
            '왼쪽 칸: **월별** 대여 합계 선 그래프 (x는 달 숫자)',
            '오른쪽 칸: **종류별** 대여 합계 세로 막대, 큰 값이 왼쪽',
            '두 칸 모두 제목과 축 이름을 붙이고, 마지막 줄에 `가장 많이 빌린 달: 5월` 형식으로 결론을 출력하세요.',
          ],
          variables: {
            mat_csv: csv('date,club,count', '2026-05-11,체조부,12', '2026-04-02,요가부,6', '2026-04-15,체조부 ,8', '2026-05-11, 체조부,12', '2026-05-20,연극부,14', '2026-06-03,요가부,', '2026-06-17,연극부,9', '2026-06-18,유도부,7', '2026-04-28,유도부,8'),
            clubs: { club: ['체조부', '요가부', '유도부', '연극부'], type: ['체육', '체육', '체육', '공연'] },
          },
          expected: '총 대여: 64개\n가장 많이 빌린 달: 5월',
          starter: '# 질문 → 확인 → 요약 → 그래프 → 결론\n',
          solution: `import io
import pandas as pd
import matplotlib.pyplot as plt

df = pd.read_csv(io.StringIO(mat_csv))
df["club"] = df["club"].str.strip()
df = df.drop_duplicates()
df["count"] = df["count"].fillna(0)
df = df.merge(pd.DataFrame(clubs), on="club")
df["month"] = pd.to_datetime(df["date"]).dt.month
print(f"총 대여: {int(df['count'].sum())}개")

by_month = df.groupby("month")["count"].sum()
by_type = df.groupby("type")["count"].sum().sort_values(ascending=False)

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 4))
ax1.plot(by_month.index, by_month.values, marker="o")
ax1.set_xticks(by_month.index)
ax1.set_title("월별 매트 대여")
ax1.set_xlabel("월")
ax1.set_ylabel("대여(개)")
ax2.bar(by_type.index, by_type.values)
ax2.set_title("종류별 매트 대여")
ax2.set_xlabel("동아리 종류")
ax2.set_ylabel("대여(개)")
fig.tight_layout()
print(f"가장 많이 빌린 달: {by_month.idxmax()}월")`,
          hiddenVariants: [
            { mat_csv: csv('date,club,count', '2026-09-01,연극부,20', '2026-10-01,연극부 ,15', '2026-10-01,연극부,15', '2026-10-09,요가부,4', '2026-11-03,유도부,', '2026-11-20,체조부,11') },
            { mat_csv: csv('date,club,count', '2026-03-05,유도부,3', '2026-03-06, 요가부,5', '2026-04-06,요가부,13', '2026-04-07,연극부,2', '2026-04-07,연극부,2') },
          ],
          requires: [
            { kind: 'call', names: ['subplots', 'subplot'], message: '`plt.subplots(1, 2)`로 칸 두 개를 만드세요.' },
            { kind: 'call', names: ['drop_duplicates'], message: '똑같은 줄을 `drop_duplicates()`로 지우세요.' },
          ],
          hints: [
            '정리 순서는 공백 → 중복 → 빈칸 → 합치기예요. 정리한 표를 `print(df)`로 확인하고 다음으로 가세요.',
            '달은 `df["month"] = pd.to_datetime(df["date"]).dt.month`로 만들어 `groupby("month")`로 묶어요.',
            '빈칸이 있던 열은 소수가 되니 합계를 출력할 때 `int()`로 감싸요.',
            '`ax1.plot(by_month.index, by_month.values)`, `ax2.bar(by_type.index, by_type.values)`. 달 눈금이 4.25처럼 나오면 `ax1.set_xticks(by_month.index)`를 더해요.',
          ],
        },
      },
      {
        id: 'mp-own',
        title: '이제 내 파일로 해 보기',
        blocks: [
          { type: 'text', text: '여기서 배운 코드는 진짜 Python이라 다른 곳에서도 그대로 돌아가요. 설치 없이 해 보려면 구글 계정으로 **Colab**(colab.research.google.com)에서 새 노트를 만들고, 왼쪽 폴더 모양을 눌러 CSV 파일을 올리세요.' },
          { type: 'table', columns: ['여기에서', '내 파일로 할 때'], rows: [
            ['`pd.read_csv(io.StringIO(bike_csv))`', '`pd.read_csv("bike.csv")`'],
            ['엑셀 파일', '`pd.read_excel("bike.xlsx")`'],
            ['그래프가 저절로 보임', '마지막에 `plt.show()`'],
            ['', '그림으로 저장: `plt.savefig("chart.png", dpi=150)` (`show()`보다 먼저)'],
          ] },
          { type: 'note', text: '한글이 깨지면 `pd.read_csv("파일.csv", encoding="cp949")`로 읽어 보세요. 공공데이터에 많은 형식이에요. 그래프의 한글이 네모로 나오면 글꼴 문제이니, 우선 제목과 축 이름을 영어로 쓰면 돼요.' },
          { type: 'text', text: '자료는 공공데이터포털(data.go.kr)이나 기상자료개방포털(data.kma.go.kr)에서 찾거나, 내 걸음 수나 공부 시간을 표로 적어도 좋아요. 친구들의 정보가 들어간 자료라면 이름을 지우고 쓰세요.' },
          { type: 'text', text: '마지막 연습은 **자료를 직접 만드는** 문제예요. 정답이 하나가 아니니 내 이야기로 채워 보세요.' },
        ],
        exercise: {
          chart: true,
          free: true,
          task: ['나에 대한 자료를 5줄 이상 담은 DataFrame을 만드세요. (예: 날짜별 공부 시간, 과목별 좋아하는 정도)', '알맞은 그래프를 골라 그리고 제목과 축 이름을 붙이세요.', '알게 된 점을 `print()`로 한 문장 출력하세요.'],
          expected: '',
          starter: 'import pandas as pd\nimport matplotlib.pyplot as plt\n\ndf = pd.DataFrame({\n    "요일": ["월", "화"],\n    "공부시간": [1.5, 2],\n})\n',
          solution: 'import pandas as pd\nimport matplotlib.pyplot as plt\n\ndf = pd.DataFrame({\n    "요일": ["월", "화", "수", "목", "금"],\n    "공부시간": [1.5, 2, 1, 2.5, 0.5],\n})\nplt.bar(df["요일"], df["공부시간"])\nplt.title("요일별 공부 시간")\nplt.xlabel("요일")\nplt.ylabel("시간")\nprint(f"평균 {df[\'공부시간\'].mean():.1f}시간 공부했고, 금요일에 가장 적게 했다.")',
          requires: [{ kind: 'call', names: ['DataFrame'], message: '`pd.DataFrame({ ... })`으로 내 자료를 표로 만드세요.' }],
          hints: ['시작 코드의 리스트를 5개 이상으로 늘려요. 두 열의 길이는 같아야 해요.', '비교하고 싶으면 `plt.bar`, 날짜에 따른 변화는 `plt.plot`이 알맞아요.', '“알게 된 점”에는 `df["공부시간"].mean()` 같은 계산 결과를 넣어 보세요.'],
        },
      },
    ],
  },
];
