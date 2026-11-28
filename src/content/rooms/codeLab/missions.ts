import type { PeriodDef } from '../../types';
import {
  BOXES_HIDDEN, CARD_HIDDEN, DIAL_HIDDEN, POWER_HIDDEN, SCORES_HIDDEN,
  THERMO_HIDDEN, VISITS_HIDDEN, WORDS_HIDDEN, WORD_LIST_HIDDEN,
} from './data';

export const PERIODS: PeriodDef[] = [
  {
    id: 'p1',
    label: '1차시',
    title: '출력 · 변수 · 문자열',
    lockName: '청동 자물쇠',
    lockColor: '#b87333',
    missions: [
      {
        id: 'boot',
        title: '터미널 깨우기',
        topic: 'print · 문자열 연산',
        story: '책상 위 모니터가 깜빡인다. 부팅 암호를 화면에 출력해야 터미널이 깨어난다.',
        task: [
          '모니터 근처의 **부팅 메모**를 찾아 수집하세요.',
          '변수 `word1`과 `word2`를 이어 붙이고, 끝에 `"!"`를 3번 반복해 붙인 문자열을 `print()`로 출력하세요.',
        ],
        outputExample: 'word1이 "AB", word2가 "CD"라면\nABCD!!!',
        papers: ['boot_sticky'],
        clue: '책상 위 모니터 주변을 살펴보세요.',
        starter: `# 부팅 메모의 word1, word2 변수를 사용하세요.
# 문자열 + 문자열 → 이어 붙이기
# 문자열 * 숫자   → 반복하기

print(word1)
`,
        solution: `print(word1 + word2 + "!" * 3)`,
        hiddenVariants: WORDS_HIDDEN,
        hints: [
          '`print()` 괄호 안에 출력할 값을 넣어요.',
          '`word1 + word2` 는 두 문자열을 이어 붙여요.',
          '`"!" * 3` 은 `"!!!"` 와 같아요. 셋을 모두 `+` 로 연결해 보세요.',
        ],
        digit: 4,
      },
      {
        id: 'power',
        title: '전력 복구',
        topic: '변수 · 사칙연산 · //, %',
        story: '방이 어둡다. 배전반에 사용한 전력량을 입력해야 전원이 돌아온다.',
        task: [
          '**배전반 점검표**를 찾아 수집하세요.',
          '장비 4개의 사용 전력량(소비전력 × 사용 시간)을 모두 더해 변수 `total`에 저장하고 출력하세요.',
          '다음 줄에 `total`을 1000으로 나눈 **몫**과 **나머지**를 공백으로 구분해 출력하세요.',
        ],
        outputExample: 'total이 5250이라면\n5250\n5 250',
        papers: ['power_sheet'],
        clue: '전기 장치가 있는 벽을 찾아보세요.',
        starter: `# 배전반 점검표의 변수를 사용하세요.
# 예: lamp_w * lamp_h → 조명의 사용 전력량

total = 0

print(total)
`,
        solution: `total = lamp_w * lamp_h + pc_w * pc_h + heater_w * heater_h + fridge_w * fridge_h
print(total)
print(total // 1000, total % 1000)`,
        hiddenVariants: POWER_HIDDEN,
        hints: [
          '장비 하나의 전력량은 `소비전력 * 시간` 이에요. 예: `lamp_w * lamp_h`',
          '`total = lamp_w * lamp_h + pc_w * pc_h + ...` 처럼 네 장비를 모두 더해요.',
          '몫은 `//`, 나머지는 `%`. `print(a, b)` 는 a와 b를 공백으로 띄워 출력해요.',
        ],
        digit: 7,
        effect: 'power',
      },
      {
        id: 'card',
        title: '출입 카드 해독',
        topic: '인덱싱 · 슬라이싱 · len · int',
        story: '단말기가 출입 카드 정보를 요구한다. 카드 문자열을 잘라서 읽어야 한다.',
        task: [
          '**출입 카드**를 찾아 수집하세요. 카드 번호는 변수 `card`에 들어 있습니다.',
          '1줄: `card`의 전체 글자 수',
          '2줄: 연도 부분(`2024` 자리)과 월일 부분(`0917` 자리)을 각각 정수로 바꿔 더한 값',
          '3줄: `card`의 마지막 3글자',
        ],
        outputExample: 'card가 "LAB-2000-0101-HAN"이라면\n17\n2101\nHAN',
        papers: ['id_card'],
        clue: '연구원이 책상에 무언가를 두고 갔어요.',
        starter: `# card = "LAB-2024-0917-KIM" 같은 형태
# 인덱스는 0부터 셉니다:  L=0, A=1, B=2, -=3, 2=4 ...
# card[4:8] → 4번부터 7번 글자까지 잘라내기

print(len(card))
`,
        solution: `print(len(card))
print(int(card[4:8]) + int(card[9:13]))
print(card[-3:])`,
        hiddenVariants: CARD_HIDDEN,
        requires: [
          { kind: 'node', nodes: ['Slice'], message: '슬라이싱(`card[시작:끝]`)으로 카드 문자열을 잘라 사용하세요.' },
        ],
        hints: [
          '`len(card)` 는 글자 수를 알려줘요.',
          '연도는 `card[4:8]`, 월일은 `card[9:13]` 이에요. `int()` 로 감싸야 숫자로 더할 수 있어요.',
          '마지막 3글자는 음수 인덱스를 써서 `card[-3:]`.',
        ],
        digit: 2,
      },
    ],
  },
  {
    id: 'p2',
    label: '2차시',
    title: '조건문 · 반복문',
    lockName: '은 자물쇠',
    lockColor: '#c9ced4',
    missions: [
      {
        id: 'thermo',
        title: '온도 경보 장치',
        topic: 'if · elif · else',
        story: '경보 장치가 온도 상태를 판단하지 못하고 있다. 판단 프로그램을 대신 만들어 주자.',
        task: [
          '**온도 기록 카드**(변수 `temp`)와 **온도 경보 장치 설명서**를 찾아 수집하세요.',
          '설명서의 규칙대로 `temp`의 상태를 판단해 `위험`, `경고`, `정상`, `저온` 중 하나만 출력하세요.',
          '제출하면 다른 온도로도 검사합니다. 모든 경우에 맞게 작동해야 해요.',
        ],
        papers: ['thermo_card', 'alarm_manual'],
        clue: '온도계가 걸린 벽과, 그 옆의 게시판을 살펴보세요.',
        starter: `# 비교 연산자: >=  >  <=  <  ==
if temp >= 35:
    print("위험")
`,
        solution: `if temp >= 35:
    print("위험")
elif temp >= 28:
    print("경고")
elif temp >= 18:
    print("정상")
else:
    print("저온")`,
        hiddenVariants: THERMO_HIDDEN,
        requires: [{ kind: 'node', nodes: ['If'], message: '`if` 조건문을 사용하세요.' }],
        hints: [
          '조건이 여러 개면 `if` → `elif` → `else` 순서로 써요.',
          '위에서부터 차례로 검사하니, 가장 큰 기준(35)부터 비교해야 해요.',
          '`elif`, `else` 줄 끝에도 콜론(`:`)이 필요하고, 그 아래 줄은 들여쓰기 해요.',
        ],
        digit: 9,
      },
      {
        id: 'visits',
        title: '혼잡일 세기',
        topic: 'for 반복 · 누적 · 조건',
        story: '보안 질문: "지난 60일 동안 혼잡일은 며칠이었고, 그날 방문자는 모두 몇 명인가?"',
        task: [
          '**방문자 기록부**(변수 `visits`, 60일치)를 찾아 수집하세요.',
          '방문자가 **50명 이상**인 날을 혼잡일이라고 합니다.',
          '1줄: 혼잡일의 수,  2줄: 혼잡일 방문자 수의 합계',
          '`for` 반복문과 `if` 조건문을 사용하세요.',
        ],
        papers: ['visitor_log'],
        clue: '문 근처 벽에 걸린 클립보드를 찾아보세요.',
        starter: `count = 0   # 혼잡일 수
total = 0   # 혼잡일 방문자 합계

for v in visits:
    pass    # 여기에 조건과 누적을 작성하세요

print(count)
print(total)
`,
        solution: `count = 0
total = 0
for v in visits:
    if v >= 50:
        count += 1
        total += v
print(count)
print(total)`,
        hiddenVariants: VISITS_HIDDEN,
        requires: [
          { kind: 'node', nodes: ['For'], message: '`for` 반복문을 사용하세요.' },
          { kind: 'node', nodes: ['If'], message: '`if` 조건문으로 혼잡일인지 검사하세요.' },
        ],
        hints: [
          '`for v in visits:` 는 리스트의 값을 하나씩 꺼내 `v`에 넣어요.',
          '반복문 안에서 `if v >= 50:` 으로 혼잡일인지 검사해요.',
          '조건이 맞으면 `count += 1`, `total += v`. `pass` 는 지워도 돼요.',
        ],
        digit: 1,
      },
      {
        id: 'dial',
        title: '금고 다이얼',
        topic: 'while 반복',
        story: '벽 금고의 다이얼은 이상한 규칙으로 돌아간다. 1이 될 때까지 몇 번 돌려야 할까?',
        task: [
          '금고 위의 **다이얼 규칙** 메모(변수 `dial`)를 찾아 수집하세요.',
          '`dial`이 짝수면 2로 나누고(`//`), 홀수면 3을 곱하고 1을 더합니다.',
          '`dial`이 1이 될 때까지 반복하고, 바꾼 **횟수**를 출력하세요.',
          '`while` 반복문을 사용하세요.',
        ],
        outputExample: 'dial이 6이라면 6→3→10→5→16→8→4→2→1 이므로\n8',
        papers: ['safe_note'],
        clue: '방 뒤쪽 벽에 금고가 있어요.',
        starter: `steps = 0

# while 조건:          ← dial이 1이 아닌 동안 반복
#     짝수면 dial = dial // 2
#     홀수면 dial = dial * 3 + 1
#     steps += 1

print(steps)
`,
        solution: `steps = 0
while dial != 1:
    if dial % 2 == 0:
        dial = dial // 2
    else:
        dial = dial * 3 + 1
    steps += 1
print(steps)`,
        hiddenVariants: DIAL_HIDDEN,
        requires: [{ kind: 'node', nodes: ['While'], message: '`while` 반복문을 사용하세요.' }],
        hints: [
          '`while 조건:` 은 조건이 참인 동안 반복해요. 조건은 `dial != 1`.',
          '짝수 판별은 `dial % 2 == 0`. 반복문 안에서 `dial` 값을 꼭 바꿔야 해요. 안 바꾸면 무한 반복!',
          '반복할 때마다 `steps += 1`, 반복이 끝난 뒤(들여쓰기 밖에서) `print(steps)`.',
        ],
        digit: 5,
      },
    ],
  },
  {
    id: 'p3',
    label: '3차시',
    title: '리스트 · 딕셔너리 · 함수',
    lockName: '금 자물쇠',
    lockColor: '#e2b23c',
    missions: [
      {
        id: 'boxes',
        title: '창고 상자 정리',
        topic: '리스트 · len · max · sorted',
        story: '선반의 상자를 옮겨야 한다. 무게표를 분석해 운반 계획을 세우자.',
        task: [
          '**창고 상자 무게표**(변수 `boxes`)를 찾아 수집하세요.',
          '1줄: 상자의 개수',
          '2줄: 가장 무거운 상자의 무게',
          '3줄: 가장 무거운 상자 3개의 무게 합',
          '`sorted()` 또는 `.sort()`를 사용하세요.',
        ],
        papers: ['cargo_list'],
        clue: '방 뒤쪽 선반을 살펴보세요.',
        starter: `print(len(boxes))

# sorted(리스트)               → 작은 값부터 정렬한 새 리스트
# sorted(리스트, reverse=True) → 큰 값부터 정렬
`,
        solution: `print(len(boxes))
print(max(boxes))
top = sorted(boxes, reverse=True)
print(top[0] + top[1] + top[2])`,
        hiddenVariants: BOXES_HIDDEN,
        requires: [
          { kind: 'call', names: ['sorted', 'sort'], message: '`sorted()` 또는 `.sort()`로 리스트를 정렬하세요.' },
        ],
        hints: [
          '`max(boxes)` 는 리스트에서 가장 큰 값이에요.',
          '`sorted(boxes, reverse=True)` 로 큰 값부터 정렬해요.',
          '정렬한 리스트의 앞 3개는 `[:3]` 슬라이싱, 합계는 `sum()`.',
        ],
        digit: 3,
      },
      {
        id: 'scores',
        title: '보안 책임자 찾기',
        topic: '딕셔너리 · for',
        story: '보안 점수가 가장 높은 연구원이 금 자물쇠의 관리자다.',
        task: [
          '**연구원 보안 점수표**(변수 `scores`, 이름 → 점수 딕셔너리)를 찾아 수집하세요.',
          '1줄: 점수가 가장 높은 연구원의 이름과 점수 (공백으로 구분)',
          '2줄: 전체 평균 점수를 소수 첫째 자리까지 반올림한 값 (`round(값, 1)`)',
          '`for` 반복문으로 딕셔너리를 돌아보세요.',
        ],
        outputExample: '김철수 97\n74.5',
        papers: ['staff_scores'],
        clue: '방 뒤쪽 벽에 붙은 표를 찾아보세요.',
        starter: `best_name = ""
best_score = 0

for name in scores:
    score = scores[name]
    # 더 높은 점수를 찾으면 best_name, best_score를 바꾸세요

print(best_name, best_score)
`,
        solution: `best_name = ""
best_score = 0
for name in scores:
    if scores[name] > best_score:
        best_name = name
        best_score = scores[name]
print(best_name, best_score)
print(round(sum(scores.values()) / len(scores), 1))`,
        hiddenVariants: SCORES_HIDDEN,
        requires: [{ kind: 'node', nodes: ['For'], message: '`for` 반복문으로 딕셔너리를 돌아보세요.' }],
        hints: [
          '`for name in scores:` 는 딕셔너리의 키(이름)를 하나씩 꺼내요. 점수는 `scores[name]`.',
          '`if score > best_score:` 일 때 이름과 점수를 함께 바꿔요.',
          '평균 = `sum(scores.values()) / len(scores)`. 마지막에 `round(평균, 1)`.',
        ],
        digit: 8,
      },
      {
        id: 'final',
        title: '최종 암호 생성기',
        topic: '함수 def · return',
        story: '화이트보드의 공식을 함수로 만들어, 모든 단어의 암호를 더하면 금 자물쇠가 열린다.',
        task: [
          '**최종 암호 공식**과 **암호 단어 목록**(변수 `words`)을 찾아 수집하세요.',
          '단어 하나를 받아 암호 숫자를 **return** 하는 함수 `make_code(word)`를 만드세요.',
          '암호 = 단어의 글자 수 × 7 + 단어 안 모음(a, e, i, o, u)의 개수',
          '`words`의 모든 단어로 만든 암호를 더한 값을 출력하세요.',
          '제출하면 다른 단어로도 함수를 검사합니다.',
        ],
        papers: ['final_formula', 'word_list'],
        clue: '문 오른쪽 화이트보드와, 문 왼쪽 서류함 위를 보세요.',
        starter: `def make_code(word):
    vowels = 0
    # 단어의 글자를 하나씩 보며 모음 개수를 세세요

    return len(word) * 7 + vowels


total = 0
# words의 단어마다 make_code를 불러 total에 더하세요

print(total)
`,
        solution: `def make_code(word):
    vowels = 0
    for ch in word:
        if ch in "aeiou":
            vowels += 1
    return len(word) * 7 + vowels

total = 0
for w in words:
    total += make_code(w)
print(total)`,
        harness: `print("[함수 검사]", make_code("banana"), make_code("sky"), make_code("aeiou"), make_code(""))`,
        hiddenVariants: WORD_LIST_HIDDEN,
        requires: [
          { kind: 'def', name: 'make_code', message: '`def make_code(word):` 함수를 만드세요.' },
          { kind: 'node', nodes: ['Return'], message: '함수에서 `return`으로 값을 돌려주세요.' },
        ],
        hints: [
          '`for ch in word:` 로 단어의 글자를 하나씩 볼 수 있어요.',
          '`if ch in "aeiou":` 이면 모음이에요. 그때 `vowels += 1`.',
          '아래쪽에서 `for w in words:` 로 반복하며 `total += make_code(w)`.',
        ],
        digit: 6,
      },
    ],
  },
];
