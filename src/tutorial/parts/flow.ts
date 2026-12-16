import type { LessonGroup } from '../types';

/**
 * 2단계: 서식, 조건, 반복, 리스트, 딕셔너리, 함수.
 * 입문 코스 2·3차시 준비이면서, pandas를 배우기 전에 꼭 필요한 문법입니다.
 */
export const FLOW: LessonGroup[] = [
  {
    id: 'decide',
    mission: '입문 2차시 준비',
    title: '보기 좋게 출력하고, 조건 따지기',
    ready: '값을 문장에 끼워 넣고, 조건에 따라 다르게 움직이는 코드를 썼어요.',
    lessons: [
      {
        id: 'fstring',
        title: 'f-string으로 문장 만들기',
        blocks: [
          { type: 'text', text: '따옴표 앞에 `f`를 붙이면 문자열 안의 `{ }` 자리에 변수 값이 들어가요. `+`로 이어 붙이는 것보다 짧고, 숫자를 `str()`로 바꾸지 않아도 돼요.' },
          { type: 'try', code: 'name = "하늘"\nscore = 87.456\nprint(f"{name}의 점수: {score}점")\nprint(f"{name}의 점수: {score:.1f}점")\nprint(f"상금: {1250000:,}원")' },
          { type: 'table', columns: ['서식', '뜻', '결과'], rows: [
            ['`{87.456:.1f}`', '소수 첫째 자리까지 반올림', '`87.5`'],
            ['`{1250000:,}`', '천 단위 쉼표', '`1,250,000`'],
            ['`{7.3:+.1f}`', '부호까지 표시', '`+7.3`'],
          ] },
          { type: 'note', text: '`{ }` 안에는 `{price * 2:,}`처럼 계산식도 쓸 수 있어요.' },
        ],
        exercise: {
          task: ['`연필 3개: 1,500원` 형식으로 출력하세요. 금액은 `price * count`이고 천 단위 쉼표를 넣어요.'],
          variables: { item: '연필', price: 500, count: 3 },
          expected: '연필 3개: 1,500원',
          starter: 'print(f"{item}")\n',
          solution: 'print(f"{item} {count}개: {price * count:,}원")',
          hiddenVariants: [{ item: '가방', price: 32000, count: 2 }, { item: '지우개', price: 300, count: 1 }],
          hints: ['변수가 들어갈 자리마다 `{ }`를 써요: `f"{item} {count}개: ..."`', '금액 자리는 `{price * count:,}`예요.'],
        },
      },
      {
        id: 'if',
        title: '조건에 따라 다르게 실행하기',
        blocks: [
          { type: 'text', text: '`if`는 조건이 참일 때만 그 아래 **들여쓴 줄**을 실행해요. 조건 줄 끝에는 `:`을 붙이고, 다음 줄은 스페이스 4칸 들여써요.' },
          { type: 'try', code: 'age = 15\nif age >= 20:\n    print("성인 요금")\nelif age >= 8:\n    print("청소년 요금")\nelse:\n    print("무료")' },
          { type: 'text', text: '위에서부터 차례로 확인하다가 **처음으로 참인 곳 하나만** 실행해요. `age`를 25, 8, 3으로 바꿔 실행해 보세요.' },
          { type: 'table', columns: ['기호', '뜻'], rows: [['`==`  `!=`', '같다 / 다르다'], ['`>=`  `<=`', '크거나 같다 / 작거나 같다'], ['`A and B`', '둘 다 참'], ['`A or B`', '하나라도 참']] },
          { type: 'note', text: '`=`는 저장, `==`는 비교예요. “이상”은 `>=`, “초과”는 `>`로 써요.' },
        ],
        exercise: {
          lead: '`score`에 따라 한 단어만 출력하세요.',
          task: ['90 이상이면 `우수`', '70 이상 90 미만이면 `통과`', '그 밖에는 `재도전`'],
          variables: { score: 85 },
          expected: '통과',
          starter: 'if score >= 90:\n    print("우수")\n',
          solution: 'if score >= 90:\n    print("우수")\nelif score >= 70:\n    print("통과")\nelse:\n    print("재도전")',
          hiddenVariants: [{ score: 90 }, { score: 70 }, { score: 69 }, { score: 100 }],
          requires: [{ kind: 'node', nodes: ['If'], message: '`if`로 조건을 확인해서 출력하세요.' }],
          hints: ['`elif score >= 70:`을 이어서 써요. 90 이상은 이미 위에서 걸러졌으니 다시 확인하지 않아도 돼요.', '마지막은 조건 없이 `else:`예요.'],
        },
      },
    ],
  },
  {
    id: 'repeat',
    mission: '입문 2·3차시 준비',
    title: '여러 값을 모아 반복하기',
    ready: '리스트를 돌면서 고르고, 더하고, 셀 수 있게 됐어요. 데이터 분석의 기본 동작이에요.',
    lessons: [
      {
        id: 'list',
        title: '리스트에 여러 값 담기',
        blocks: [
          { type: 'text', text: '**리스트**는 여러 값을 순서대로 담는 상자예요. `[ ]` 안에 쉼표로 구분해 써요. 번호는 문자열처럼 0부터 시작해요.' },
          { type: 'try', code: 'steps = [5200, 8100, 3000, 9600]\nprint(steps[0], steps[-1])\nsteps.append(7000)\nprint(steps)\nprint(len(steps), sum(steps), max(steps), min(steps))' },
          { type: 'text', text: '`sorted()`는 정렬한 **새 리스트**를 만들어요. 문자열로 된 리스트는 `"구분자".join(리스트)`로 이어 붙일 수 있어요.' },
          { type: 'try', code: 'steps = [5200, 8100, 3000, 9600]\nprint(sorted(steps))\nprint(sorted(steps, reverse=True))\nnames = ["바다", "구름", "하늘"]\nprint(", ".join(sorted(names)))' },
        ],
        exercise: {
          lead: '`pages`는 하루에 읽은 쪽수예요. 세 줄을 출력하세요.',
          task: ['며칠 동안 기록했는지 (값의 개수)', '하루 평균 쪽수, 소수 첫째 자리까지', '많이 읽은 순서로 정렬한 리스트'],
          variables: { pages: [12, 30, 8, 25, 18] },
          expected: '5\n18.6\n[30, 25, 18, 12, 8]',
          starter: 'print(pages)\n',
          solution: 'print(len(pages))\nprint(f"{sum(pages) / len(pages):.1f}")\nprint(sorted(pages, reverse=True))',
          hiddenVariants: [{ pages: [40, 7, 21] }, { pages: [10, 11, 13, 9, 50, 2] }],
          hints: ['평균은 `sum(pages) / len(pages)`예요.', '소수 첫째 자리까지는 `f"{값:.1f}"`예요.'],
        },
      },
      {
        id: 'for',
        title: 'for로 하나씩 꺼내기',
        blocks: [
          { type: 'text', text: '`for 이름 in 리스트:`는 값을 하나씩 꺼내 이름에 넣고, 들여쓴 코드를 반복해요.' },
          { type: 'try', code: 'for city in ["서울", "부산", "제주"]:\n    print(city, len(city))\n\nfor i in range(1, 4):\n    print(i, "번째")' },
          { type: 'text', text: '`range(1, 4)`는 1부터 3까지예요. 슬라이싱처럼 끝 번호는 포함하지 않아요.' },
          { type: 'text', text: '반복하면서 값을 모으려면 **시작값을 먼저 만들고** 조금씩 더해 가요. `total += x`는 `total = total + x`와 같은 뜻이에요.' },
          { type: 'try', code: 'prices = [1200, 800, 3000, 500]\ntotal = 0\ncount = 0\nfor p in prices:\n    if p >= 1000:\n        total += p\n        count += 1\nprint(total, count)' },
          { type: 'note', text: '`print`를 들여쓰면 반복할 때마다, 들여쓰지 않으면 반복이 **끝난 뒤 한 번만** 실행돼요.' },
        ],
        exercise: {
          lead: '`books`는 책들의 쪽수예요.',
          task: ['200쪽 **이상**인 책의 쪽수를 한 줄에 하나씩 출력하세요.', '마지막 줄에 그 책들의 쪽수 합계를 `합계: 850쪽` 형식으로 출력하세요.'],
          variables: { books: [120, 310, 200, 90, 340] },
          expected: '310\n200\n340\n합계: 850쪽',
          starter: 'total = 0\nfor b in books:\n    print(b)\n',
          solution: 'total = 0\nfor b in books:\n    if b >= 200:\n        print(b)\n        total += b\nprint(f"합계: {total}쪽")',
          hiddenVariants: [{ books: [199, 200, 201] }, { books: [500, 80, 260, 150] }],
          requires: [{ kind: 'node', nodes: ['For'], message: '`for`로 책을 하나씩 확인하세요.' }],
          hints: ['`for` 안에 `if b >= 200:`을 넣고 한 번 더 들여써요.', '`if` 안에서 `total += b`로 더해요.', '합계를 출력하는 줄은 들여쓰지 않아요.'],
        },
      },
      {
        id: 'while',
        title: 'while로 조건이 맞는 동안 반복하기',
        blocks: [
          { type: 'text', text: '몇 번 반복할지 모를 때는 `while`을 써요. 조건이 **참인 동안** 계속 반복해요.' },
          { type: 'try', code: 'water = 100\nhour = 0\nwhile water > 20:\n    water -= 30\n    hour += 1\n    print(f"{hour}시간 뒤: {water}")' },
          { type: 'note', text: '반복문 안에서 조건에 쓰인 값이 바뀌지 않으면 영원히 끝나지 않아요. 여기서는 몇 초 뒤 자동으로 멈추니 안심하고 실험해 보세요.' },
        ],
        exercise: {
          task: ['지금 `money`원이 있고 매주 `weekly`원씩 모아요. `goal`원 **이상**이 되려면 몇 주가 걸리는지 `4주` 형식으로 출력하세요.'],
          variables: { money: 3000, weekly: 2500, goal: 12000 },
          expected: '4주',
          starter: 'week = 0\n\nprint(f"{week}주")\n',
          solution: 'week = 0\nwhile money < goal:\n    money += weekly\n    week += 1\nprint(f"{week}주")',
          hiddenVariants: [{ money: 0, weekly: 1000, goal: 5000 }, { money: 9000, weekly: 700, goal: 8000 }, { money: 500, weekly: 300, goal: 2100 }],
          requires: [{ kind: 'node', nodes: ['While'], message: '`while`로 목표 금액이 될 때까지 반복하세요.' }],
          hints: ['“목표보다 적은 동안” 반복해요: `while money < goal:`', '반복할 때마다 `money`에는 `weekly`를, `week`에는 1을 더해요.'],
        },
      },
    ],
  },
  {
    id: 'bundle',
    mission: '입문 3차시 준비',
    title: '이름표를 붙이고, 함수로 묶기',
    ready: '딕셔너리와 함수까지 익혔어요. 이제 배운 것을 한꺼번에 써 봐요.',
    lessons: [
      {
        id: 'dict',
        title: '딕셔너리: 이름표로 값 찾기',
        blocks: [
          { type: 'text', text: '**딕셔너리**는 번호 대신 **키**라는 이름표로 값을 찾아요. `{키: 값}` 모양으로 써요.' },
          { type: 'try', code: 'phone = {"하늘": 1234, "바다": 5678}\nprint(phone["바다"])\nphone["구름"] = 9999\nprint(len(phone))\nprint(phone.get("별", "없음"))' },
          { type: 'text', text: '없는 키를 `[ ]`로 꺼내면 `KeyError`가 나요. `.get(키, 기본값)`은 없을 때 기본값을 줘요. 모든 키와 값을 돌아보려면 `.items()`를 써요.' },
          { type: 'try', code: 'votes = {"축구": 12, "농구": 9, "배드민턴": 15}\nfor name, count in votes.items():\n    print(f"{name}: {count}표")' },
        ],
        exercise: {
          task: ['`stock`은 문구점의 남은 물건 수예요. 5개 **미만**인 물건만 `지우개: 2개` 형식으로 한 줄씩 출력하세요.'],
          variables: { stock: { 연필: 12, 지우개: 2, 자: 5, 풀: 4 } },
          expected: '지우개: 2개\n풀: 4개',
          starter: 'for name, count in stock.items():\n    print(name)\n',
          solution: 'for name, count in stock.items():\n    if count < 5:\n        print(f"{name}: {count}개")',
          hiddenVariants: [{ stock: { 가위: 5, 테이프: 0, 공책: 30 } }, { stock: { 펜: 1, 색종이: 4, 물감: 9, 붓: 3 } }],
          hints: ['반복문 안에서 `if count < 5:`로 걸러요.', '자는 5개라서 “미만”에 들어가지 않아요.'],
        },
      },
      {
        id: 'def',
        title: '함수 만들기',
        blocks: [
          { type: 'text', text: '같은 계산을 여러 번 한다면 **함수**로 이름을 붙여 두세요. `def`로 만들고, `return`으로 결과를 돌려줘요.' },
          { type: 'try', code: 'def area(width, height):\n    return width * height\n\nprint(area(3, 4))\nroom = area(5, 6) + area(2, 2)\nprint(room)' },
          { type: 'note', text: '`print`는 화면에 보여 주기만 하고, `return`은 값을 돌려줘서 다음 계산에 쓸 수 있게 해요. `return`을 빼고 실행하면 무엇이 나오는지 확인해 보세요.' },
        ],
        exercise: {
          task: ['숫자 리스트를 받아 평균을 돌려주는 함수 `average(numbers)`를 만드세요.', '`korean`과 `math`의 평균을 한 줄에 하나씩 소수 첫째 자리까지 출력하세요.'],
          variables: { korean: [80, 95, 70], math: [60, 75, 91, 88] },
          expected: '81.7\n78.5',
          starter: 'def average(numbers):\n    return 0\n\nprint(f"{average(korean):.1f}")\n',
          solution: 'def average(numbers):\n    return sum(numbers) / len(numbers)\n\nprint(f"{average(korean):.1f}")\nprint(f"{average(math):.1f}")',
          hiddenVariants: [{ korean: [100, 51], math: [33, 34, 37] }],
          requires: [{ kind: 'def', name: 'average', message: '`def average(numbers):`로 함수를 만드세요.' }],
          hints: ['`return sum(numbers) / len(numbers)`', '만든 함수를 `korean`, `math`에 한 번씩 써요.'],
        },
      },
    ],
  },
  {
    id: 'flow-project',
    mission: '실전 문제',
    title: '배운 것 모두 쓰기',
    ready: '표처럼 생긴 자료를 직접 분석했어요! 다음 단계의 **pandas**는 방금 쓴 긴 코드를 한두 줄로 줄여 주는 도구예요.',
    lessons: [
      {
        id: 'class-books',
        title: '실전: 독서왕 학급 찾기',
        blocks: [
          { type: 'text', text: '리스트 안에 딕셔너리를 넣으면 **표**를 만들 수 있어요. 딕셔너리 하나가 표의 한 줄이에요.' },
          { type: 'try', code: 'table = [\n    {"name": "하늘", "score": 80},\n    {"name": "바다", "score": 95},\n]\nprint(table[1]["name"])\nfor row in table:\n    print(row["name"], row["score"])' },
          { type: 'text', text: '가장 큰 값을 찾을 때는 “지금까지의 1등”을 변수에 담아 두고, 더 큰 값이 나오면 바꿔요.' },
          { type: 'try', code: 'scores = [80, 95, 70]\nbest = 0\nfor s in scores:\n    if s > best:\n        best = s\nprint(best)' },
        ],
        exercise: {
          lead: '`classes`에는 반 이름(`name`)과 학생별 읽은 책 수(`books`)가 있어요.',
          task: ['반마다 `1반: 합계 10권, 평균 2.5권` 형식으로 출력하세요. 평균은 소수 첫째 자리까지예요.', '마지막 줄에 **평균**이 가장 높은 반을 `독서왕: 2반` 형식으로 출력하세요.'],
          variables: {
            classes: [
              { name: '1반', books: [3, 5, 2, 0] },
              { name: '2반', books: [4, 6, 1] },
              { name: '3반', books: [2, 2, 5, 3, 1] },
            ],
          },
          expected: '1반: 합계 10권, 평균 2.5권\n2반: 합계 11권, 평균 3.7권\n3반: 합계 13권, 평균 2.6권\n독서왕: 2반',
          starter: 'best_name = ""\nbest_average = 0\n\nfor c in classes:\n    print(c["name"])\n',
          solution: 'best_name = ""\nbest_average = 0\n\nfor c in classes:\n    total = sum(c["books"])\n    average = total / len(c["books"])\n    print(f"{c[\'name\']}: 합계 {total}권, 평균 {average:.1f}권")\n    if average > best_average:\n        best_average = average\n        best_name = c["name"]\nprint(f"독서왕: {best_name}")',
          hiddenVariants: [
            { classes: [{ name: '4반', books: [7, 8] }, { name: '5반', books: [1, 2, 3, 4, 5] }] },
            { classes: [{ name: '가람반', books: [1, 1, 2] }, { name: '나래반', books: [3, 2] }, { name: '다솜반', books: [9, 0, 1] }] },
          ],
          requires: [{ kind: 'node', nodes: ['For'], message: '`for`로 반을 하나씩 꺼내 계산하세요.' }],
          hints: ['`c["books"]`는 리스트예요. `sum()`과 `len()`을 쓸 수 있어요.', '큰따옴표 f-string 안에서는 작은따옴표로 `{c[\'name\']}`이라고 써요.', '`if average > best_average:` 안에서 `best_average`와 `best_name`을 둘 다 바꿔요.'],
        },
      },
    ],
  },
];
