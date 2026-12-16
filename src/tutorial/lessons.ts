import type { PyValue, Requirement } from '../content/types';

/**
 * 1차시 튜토리얼 내용.
 * 게임 미션의 정답이 드러나지 않도록 예제와 연습 문제는 다른 데이터를 씁니다.
 */

export type Block =
  | { type: 'text'; text: string }
  | { type: 'note'; text: string }
  | { type: 'table'; columns: string[]; rows: string[][] }
  /** 학생이 고쳐 가며 실행해 보는 예제 */
  | { type: 'try'; code: string }
  /** 글자 번호를 눌러 보는 그림 */
  | { type: 'cells'; mode: 'index' | 'slice'; name: string; text: string };

export interface Exercise {
  /** 할 일 목록 앞에 놓는 설명 */
  lead?: string;
  task: string[];
  /** 미리 준비된 변수 (게임에서 종이를 수집했을 때와 같음) */
  variables?: Record<string, PyValue>;
  expected: string;
  starter: string;
  solution: string;
  hiddenVariants?: Record<string, PyValue>[];
  requires?: Requirement[];
  hints: string[];
}

export interface Lesson {
  id: string;
  title: string;
  blocks: Block[];
  exercise: Exercise;
}

export interface LessonGroup {
  id: string;
  /** 이 묶음을 마치면 풀 수 있는 게임 미션 */
  mission: string;
  title: string;
  ready: string;
  lessons: Lesson[];
}

export const GROUPS: LessonGroup[] = [
  {
    id: 'boot',
    mission: '미션 1 준비',
    title: '터미널 깨우기',
    ready: '출력, 변수, 문자열 연산을 익혔어요. 게임의 **터미널 깨우기** 미션에 필요한 내용은 여기까지예요.',
    lessons: [
      {
        id: 'print',
        title: 'print()로 화면에 출력하기',
        blocks: [
          { type: 'text', text: '`print()`는 괄호 안의 값을 화면에 보여 주는 명령이에요. 글자는 **따옴표로 감싸고**, 숫자는 그대로 써요. 따옴표로 감싼 글자를 **문자열**이라고 불러요.' },
          { type: 'try', code: 'print("안녕, 파이썬!")\nprint(2024)' },
          { type: 'text', text: '`print()`를 한 번 쓸 때마다 한 줄씩 출력돼요. 코드는 위에서 아래로 차례대로 실행되고요.' },
          { type: 'note', text: '`#` 뒤에 쓴 글은 **주석**이에요. 사람이 읽는 메모라서 Python은 실행하지 않아요. 게임의 시작 코드에도 주석으로 도움말이 적혀 있어요.' },
        ],
        exercise: {
          task: ['첫째 줄에 `문을 열어라`를 출력하세요.', '둘째 줄에 숫자 `119`를 출력하세요.'],
          expected: '문을 열어라\n119',
          starter: '# 여기에 print()를 두 번 써 보세요.\n',
          solution: 'print("문을 열어라")\nprint(119)',
          hints: ['글자를 출력할 때는 `print("글자")`처럼 따옴표가 필요해요.', '출력할 줄이 2개니까 `print()`도 2번 써요.'],
        },
      },
      {
        id: 'variable',
        title: '변수에 값 저장하기',
        blocks: [
          { type: 'text', text: '**변수**는 값에 붙이는 이름이에요. `이름 = 값`이라고 쓰면 오른쪽 값이 왼쪽 이름에 저장돼요. 여기서 `=`는 “같다”가 아니라 “저장한다”는 뜻이에요.' },
          { type: 'try', code: 'room = "기록실"\nprint(room)\nprint("room")' },
          { type: 'text', text: '두 출력이 다르죠? 따옴표가 **없으면** 변수에 저장된 값이, 따옴표가 **있으면** 그 글자 그대로 나와요.' },
          { type: 'note', text: '게임에서 종이를 수집하면 종이에 적힌 값이 **변수로 미리 준비**돼요. 값을 직접 옮겨 적지 말고 변수 이름을 쓰면 됩니다. 아래 연습의 “준비된 변수”도 같은 방식이에요.' },
        ],
        exercise: {
          task: ['변수 `team`에 저장된 값을 출력하세요.', '변수 `key`를 만들어 숫자 `7`을 저장하고, 다음 줄에 `key`를 출력하세요.'],
          variables: { team: '청동' },
          expected: '청동\n7',
          starter: '# team은 이미 준비되어 있어요.\nprint("team")\n',
          solution: 'print(team)\nkey = 7\nprint(key)',
          hiddenVariants: [{ team: '은' }, { team: '금' }],
          requires: [{ kind: 'node', nodes: ['Assign'], message: '`key = 7`처럼 변수를 만들어 값을 저장한 다음 출력하세요.' }],
          hints: ['변수의 값을 출력하려면 따옴표를 빼요.', '`key = 7`을 쓴 **다음 줄**에 `print(key)`를 써요.'],
        },
      },
      {
        id: 'string-ops',
        title: '문자열 붙이고 반복하기',
        blocks: [
          { type: 'text', text: '문자열에도 `+`와 `*`를 쓸 수 있어요. 숫자 계산과는 뜻이 달라요.' },
          { type: 'table', columns: ['쓰는 법', '뜻', '결과'], rows: [['`"비밀" + "문"`', '이어 붙이기', '`비밀문`'], ['`"하" * 3`', '반복하기', '`하하하`']] },
          { type: 'try', code: 'first = "비밀"\nsecond = "문"\nprint(first + second)\nprint("하" * 3)\nprint(first + "의 " + second + "~" * 5)' },
          { type: 'text', text: '마지막 줄처럼 한 번에 섞어 쓸 수도 있어요. `*`를 먼저 계산하고 `+`로 이어 붙여요. `+`는 사이에 공백을 넣지 않으니, 띄우고 싶으면 공백도 문자열에 넣어야 해요.' },
        ],
        exercise: {
          task: ['`beat`를 4번 반복한 뒤, 바로 뒤에 `last`를 붙여 **한 줄로** 출력하세요.'],
          variables: { beat: '둥', last: '탁' },
          expected: '둥둥둥둥탁',
          starter: 'print(beat)\n',
          solution: 'print(beat * 4 + last)',
          hiddenVariants: [{ beat: '쿵', last: '짝' }, { beat: '딩', last: '동' }],
          hints: ['`beat * 4`는 `beat`를 4번 반복한 문자열이에요.', '반복한 문자열과 `last`를 `+`로 연결해 `print()` 하나에 넣어요.'],
        },
      },
    ],
  },
  {
    id: 'power',
    mission: '미션 2 준비',
    title: '전력 복구',
    ready: '계산 결과를 변수에 저장하고, 몫과 나머지까지 구했어요. 이제 **전력 복구** 미션을 풀 수 있어요.',
    lessons: [
      {
        id: 'arithmetic',
        title: '숫자 계산하고 저장하기',
        blocks: [
          { type: 'text', text: '더하기 `+`, 빼기 `-`, 곱하기 `*`, 나누기 `/`를 써요. 수학처럼 **곱셈과 나눗셈을 먼저** 계산하고, 먼저 하고 싶은 계산은 괄호로 묶어요.' },
          { type: 'try', code: 'print(2 + 3 * 4)\nprint((2 + 3) * 4)' },
          { type: 'text', text: '변수로도 계산할 수 있고, 계산한 결과를 새 변수에 저장할 수도 있어요. 값이 바뀌어도 식은 그대로 쓸 수 있다는 게 변수의 장점이에요.' },
          { type: 'try', code: 'ticket_price = 1500\npeople = 4\ntotal = ticket_price * people\nprint(total)' },
        ],
        exercise: {
          task: ['펜과 공책을 사는 데 필요한 돈을 모두 더해 변수 `total`에 저장하고 출력하세요. 물건마다 `가격 × 개수`예요.'],
          variables: { pen_price: 500, pen_count: 4, note_price: 1200, note_count: 3 },
          expected: '5600',
          starter: 'total = 0\n\nprint(total)\n',
          solution: 'total = pen_price * pen_count + note_price * note_count\nprint(total)',
          hiddenVariants: [
            { pen_price: 700, pen_count: 2, note_price: 900, note_count: 5 },
            { pen_price: 350, pen_count: 10, note_price: 2000, note_count: 1 },
          ],
          hints: ['펜값은 `pen_price * pen_count`예요.', '`total = 펜값 식 + 공책값 식` 모양으로, `total = 0` 줄을 고쳐요.'],
        },
      },
      {
        id: 'divmod',
        title: '몫과 나머지 구하기',
        blocks: [
          { type: 'text', text: '사탕 17개를 5명이 똑같이 나누면 3개씩 갖고 2개가 남아요. 이때 **몫** 3은 `//`로, **나머지** 2는 `%`로 구해요.' },
          { type: 'table', columns: ['기호', '뜻', '예', '결과'], rows: [['`/`', '나누기', '`17 / 5`', '`3.4`'], ['`//`', '몫', '`17 // 5`', '`3`'], ['`%`', '나머지', '`17 % 5`', '`2`']] },
          { type: 'text', text: '`print()` 안에 값을 **쉼표로** 나열하면 한 줄에 공백으로 띄워 출력해요.' },
          { type: 'try', code: 'candy = 17\nprint(candy // 5)\nprint(candy % 5)\nprint(candy // 5, candy % 5)' },
        ],
        exercise: {
          task: ['`minutes`분은 몇 시간 몇 분인지 구해, **시간과 분을 공백으로 구분해 한 줄로** 출력하세요. 1시간은 60분이에요.'],
          variables: { minutes: 135 },
          expected: '2 15',
          starter: 'print(minutes / 60)\n',
          solution: 'print(minutes // 60, minutes % 60)',
          hiddenVariants: [{ minutes: 200 }, { minutes: 59 }, { minutes: 360 }],
          hints: ['시간은 60으로 나눈 몫, 남은 분은 60으로 나눈 나머지예요.', '`print(몫 식, 나머지 식)`처럼 쉼표로 나열해요.'],
        },
      },
    ],
  },
  {
    id: 'card',
    mission: '미션 3 준비',
    title: '출입 카드 해독',
    ready: '문자열을 잘라 숫자로 바꾸는 것까지 해냈어요. 마지막으로 오류 읽는 법만 보고 **출입 카드 해독**에 도전하세요.',
    lessons: [
      {
        id: 'index',
        title: '글자 수 세기, 한 글자 꺼내기',
        blocks: [
          { type: 'text', text: '`len(문자열)`은 글자 수를 알려 줘요. 공백과 `-` 같은 기호도 한 글자로 세요.' },
          { type: 'text', text: '글자마다 **인덱스**라는 번호가 있고, 첫 글자의 번호는 1이 아니라 **0**이에요. 뒤에서부터는 -1, -2, …로 세요. 글자를 눌러 번호를 확인해 보세요.' },
          { type: 'cells', mode: 'index', name: 'word', text: 'SECRET-9' },
          { type: 'try', code: 'word = "SECRET-9"\nprint(len(word))\nprint(word[0])\nprint(word[2])\nprint(word[-1])' },
          { type: 'note', text: '글자가 8개면 마지막 번호는 8이 아니라 **7**이에요. `word[8]`로 고쳐 실행하면 어떤 오류가 나는지 확인해 보세요.' },
        ],
        exercise: {
          lead: '다음 세 가지를 한 줄에 하나씩 차례대로 출력하세요.',
          task: ['`word`의 글자 수', '`word`의 첫 글자', '`word`의 마지막 글자'],
          variables: { word: 'PUZZLE' },
          expected: '6\nP\nE',
          starter: 'print(word)\n',
          solution: 'print(len(word))\nprint(word[0])\nprint(word[-1])',
          hiddenVariants: [{ word: 'KEY' }, { word: 'LANTERN' }],
          hints: ['글자 수는 `len(word)`예요.', '첫 글자 번호는 0이에요.', '마지막 글자는 길이가 달라져도 항상 -1번이에요.'],
        },
      },
      {
        id: 'slice',
        title: '문자열 잘라 내기',
        blocks: [
          { type: 'text', text: '`문자열[시작:끝]`은 여러 글자를 한 번에 잘라 내요. 이걸 **슬라이싱**이라고 해요. **시작 번호는 포함하고, 끝 번호는 포함하지 않아요.**' },
          { type: 'cells', mode: 'slice', name: 'code', text: 'BOX-305-RED' },
          { type: 'text', text: '위에서 시작과 끝을 바꿔 가며 `305`만 남겨 보세요. 잘라 낸 글자 수는 항상 `끝 - 시작`이에요.' },
          { type: 'table', columns: ['쓰는 법', '뜻', '결과'], rows: [['`code[0:3]`', '0번부터 2번까지', '`BOX`'], ['`code[4:]`', '4번부터 끝까지', '`305-RED`'], ['`code[-2:]`', '뒤에서 2글자', '`ED`']] },
          { type: 'try', code: 'code = "BOX-305-RED"\nprint(code[0:3])\nprint(code[4:])\nprint(code[-2:])' },
        ],
        exercise: {
          lead: '좌석표 `ticket`은 항상 `SEAT-07-B12` 같은 모양이에요. 다음 두 가지를 한 줄에 하나씩 출력하세요.',
          task: ['가운데 번호 두 글자 (`07` 자리)', '마지막 3글자 (`B12` 자리)'],
          variables: { ticket: 'SEAT-07-B12' },
          expected: '07\nB12',
          starter: '# S=0, E=1, A=2, T=3, -=4 ...\nprint(ticket[0:4])\n',
          solution: 'print(ticket[5:7])\nprint(ticket[-3:])',
          hiddenVariants: [{ ticket: 'SEAT-31-C05' }, { ticket: 'SEAT-19-A88' }],
          requires: [{ kind: 'node', nodes: ['Slice'], message: '슬라이싱(`ticket[시작:끝]`)으로 잘라서 출력하세요.' }],
          hints: ['`07`은 5번과 6번 글자예요. 끝 번호는 포함되지 않으니 하나 더 크게 써요.', '마지막 2글자가 `[-2:]`라면, 마지막 3글자는 어떻게 쓸까요?'],
        },
      },
      {
        id: 'int',
        title: '글자를 숫자로 바꾸기',
        blocks: [
          { type: 'text', text: '`"30"`은 숫자처럼 보여도 따옴표가 있으니 **문자열**이에요. 문자열끼리 `+`하면 더해지지 않고 이어 붙어요.' },
          { type: 'try', code: 'a = "30"\nb = "12"\nprint(a + b)\nprint(int(a) + int(b))' },
          { type: 'text', text: '`int()`는 숫자로 된 문자열을 **정수**로 바꿔요. 문자열에서 잘라 낸 조각은 숫자 모양이어도 항상 문자열이니, 계산하기 전에 `int()`로 감싸야 해요.' },
          { type: 'note', text: '`int("08")`은 8이에요. 앞의 0은 사라져요. `int("8-")`처럼 숫자가 아닌 글자가 섞이면 오류가 나니, 그럴 때는 자른 범위를 확인하세요.' },
        ],
        exercise: {
          task: ['꼬리표 `label`은 항상 `A15-B27`처럼 생겼어요. 두 숫자 부분(`15`와 `27` 자리)을 정수로 바꿔 **더한 값**을 출력하세요.'],
          variables: { label: 'A15-B27' },
          expected: '42',
          starter: 'print(label[1:3])\n',
          solution: 'print(int(label[1:3]) + int(label[5:7]))',
          hiddenVariants: [{ label: 'A40-B08' }, { label: 'C09-D90' }],
          requires: [{ kind: 'call', names: ['int'], message: '잘라 낸 문자열을 `int()`로 바꿔서 더하세요.' }],
          hints: ['두 번째 숫자는 5번과 6번 글자예요.', '조각마다 따로 감싸요: `int(첫 조각) + int(둘째 조각)`'],
        },
      },
    ],
  },
  {
    id: 'final',
    mission: '출발 전 점검',
    title: '오류와 친해지기',
    ready: '준비가 끝났어요. 이제 기록실로 들어가 청동 자물쇠를 여세요!',
    lessons: [
      {
        id: 'errors',
        title: '오류 읽고 고치기',
        blocks: [
          { type: 'text', text: '오류는 실패가 아니라 **어디를 고칠지 알려 주는 안내**예요. 실행하면 문제가 난 줄이 붉게 표시되고 이유가 나와요.' },
          { type: 'table', columns: ['오류 이름', '자주 나는 이유'], rows: [
            ['`SyntaxError`', '따옴표나 괄호를 닫지 않았거나 쉼표를 빠뜨림'],
            ['`NameError`', '변수 이름 오타, 또는 글자에 따옴표를 안 씀'],
            ['`TypeError`', '문자열과 숫자를 `+`로 섞음'],
            ['`ValueError`', '`int()`에 숫자가 아닌 글자를 넣음'],
            ['`IndexError`', '없는 번호의 글자를 꺼내려 함'],
          ] },
          { type: 'note', text: '게임의 **▶ 실행**은 결과를 보기만 하고, **제출하기**가 정답을 확인해요. 제출하면 변수 값을 바꿔서 한 번 더 검사하니, 답을 직접 적지 말고 변수로 계산하세요. 이 튜토리얼의 연습도 똑같아요.' },
        ],
        exercise: {
          task: ['아래 코드에는 틀린 곳이 **두 군데** 있어요. 실행해서 오류를 읽고 하나씩 고치세요.'],
          expected: '기록실\n남은 문제 수: 3',
          starter: 'place = "기록실"\nprint(plase)\nprint("남은 문제 수:" 3)\n',
          solution: 'place = "기록실"\nprint(place)\nprint("남은 문제 수:", 3)',
          hints: ['먼저 나오는 오류부터 고친 뒤 다시 실행해요. 그러면 다음 오류가 보여요.', '셋째 줄은 두 값 사이에 쉼표가 빠졌어요.', '첫째 줄의 변수 이름과 둘째 줄의 이름을 한 글자씩 비교해 보세요.'],
        },
      },
    ],
  },
];

export const LESSONS: Lesson[] = GROUPS.flatMap((group) => group.lessons);
