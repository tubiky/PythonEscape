import type { PeriodDef } from '../../types';
import {
  ACCEL_HIDDEN, DNA_HIDDEN, FALL_HIDDEN, MENDEL_HIDDEN, MOLE_HIDDEN, PH_HIDDEN, QUAKE_HIDDEN, STARS_HIDDEN,
} from './data';

/*
 * 곽민주 선생님의 과학 퀴즈 8개 (물리 → 화학 → 생명과학 → 지구과학).
 * 대상: Python 기초(변수, 조건문, 반복문, 리스트, 딕셔너리, 함수)를 배운 고등학교 1~2학년.
 * 과학 내용은 통합과학·물리학I·화학I·생명과학I·지구과학I 수준입니다.
 */
export const PERIODS: PeriodDef[] = [
  {
    id: 'physics',
    label: '물리',
    title: '낙하 운동과 가속도',
    lockName: '빨강 자물쇠',
    lockColor: '#c0392b',
    missions: [
      {
        id: 'fall',
        title: '3층 창문 낙하 실험',
        topic: '변수 · 거듭제곱 · round · f-string',
        story: '게시판에 곽민주 선생님의 과학 퀴즈 1번이 붙어 있다. "공구 보관함 빨강 자물쇠의 첫 번째 숫자는 이 퀴즈의 답을 맞힌 사람만 알 수 있지!"',
        task: [
          '동쪽 벽 게시판의 **과학 퀴즈 #1**을 찾아 수집하세요.',
          '공기 저항을 무시할 때, 떨어진 높이는 `h = ½ × g × t²`, 땅에 닿는 순간의 속력은 `v = g × t`입니다. (`t`는 `drop_time`)',
          '`h`와 `v`를 계산하고, 둘 다 `round(값, 1)`로 소수 첫째 자리까지 반올림해 아래 형식으로 출력하세요.',
        ],
        outputExample: 't가 1.0초라면\n낙하 높이: 4.9 m\n도달 속력: 9.8 m/s',
        papers: ['quiz_fall'],
        clue: '동쪽 벽 게시판을 살펴보세요.',
        starter: `# 과학 퀴즈 #1의 g, drop_time 변수를 사용하세요.
# 거듭제곱: t ** 2

h = 0
v = 0

print(f"낙하 높이: {h} m")
print(f"도달 속력: {v} m/s")
`,
        solution: `h = 0.5 * g * drop_time ** 2
v = g * drop_time
print(f"낙하 높이: {round(h, 1)} m")
print(f"도달 속력: {round(v, 1)} m/s")`,
        hiddenVariants: FALL_HIDDEN,
        requires: [{ kind: 'call', names: ['round'], message: '`round(값, 1)`로 소수 첫째 자리까지 반올림하세요.' }],
        hints: [
          '½은 `0.5`로 쓰면 돼요. `0.5 * g * drop_time ** 2`',
          '`**`가 `*`보다 먼저 계산돼서 `drop_time ** 2`는 괄호 없이도 제곱이 돼요.',
          'f-string 안에서 바로 반올림할 수 있어요: `f"낙하 높이: {round(h, 1)} m"`',
        ],
        digit: 3,
      },
      {
        id: 'accel',
        title: '모형 자동차 속도 기록',
        topic: 'for · range · 리스트 인덱스 · if',
        story: '곽 선생님 책상 칸막이에 과학 축제 때 쓴 모형 자동차의 속도 기록지가 붙어 있다. "가속도가 가장 컸던 구간을 찾아보렴."',
        task: [
          '곽민주 선생님 책상 칸막이에 붙은 **속도 기록지**를 찾아 수집하세요.',
          '`speeds`는 `interval`초마다 잰 속도(m/s)입니다. 이웃한 두 기록 사이의 가속도 `a = (나중 속도 - 처음 속도) / interval`을 구간마다 계산하세요.',
          '구간마다 `시작초~끝초: a m/s²` 형식으로 출력하세요. 시작 시각은 `0`초이고, `a`는 계산한 값을 그대로 출력합니다.',
          '마지막 줄에 가속도가 **가장 큰** 구간을 출력하세요. 가장 큰 값이 여러 번이면 **먼저 나온** 구간입니다.',
        ],
        outputExample: 'interval이 1, speeds가 [0, 2, 3]이라면\n0초~1초: 2.0 m/s²\n1초~2초: 1.0 m/s²\n가속도가 가장 큰 구간: 0초~1초',
        papers: ['quiz_speed'],
        clue: '동쪽에 있는 곽민주 선생님 책상의 칸막이를 살펴보세요.',
        starter: `# 속도 기록지의 interval, speeds 변수를 사용하세요.
# 구간 개수는 기록 개수보다 하나 적어요: len(speeds) - 1

for i in range(len(speeds) - 1):
    a = 0
    start = i * interval
    print(f"{start}초~{start + interval}초: {a} m/s²")
`,
        solution: `best_a = None
best_i = 0
for i in range(len(speeds) - 1):
    a = (speeds[i + 1] - speeds[i]) / interval
    start = i * interval
    print(f"{start}초~{start + interval}초: {a} m/s²")
    if best_a is None or a > best_a:
        best_a = a
        best_i = i
start = best_i * interval
print(f"가속도가 가장 큰 구간: {start}초~{start + interval}초")`,
        hiddenVariants: ACCEL_HIDDEN,
        requires: [
          { kind: 'node', nodes: ['For'], message: '`for` 반복문으로 구간을 하나씩 계산하세요.' },
          { kind: 'node', nodes: ['If'], message: '`if`로 지금까지 가장 큰 가속도와 비교하세요.' },
        ],
        hints: [
          '`i`번째 구간의 처음 속도는 `speeds[i]`, 나중 속도는 `speeds[i + 1]`이에요.',
          '반복문 밖에 `best_a = None`, `best_i = 0`을 두고, `a > best_a`일 때만 바꾸면 먼저 나온 구간이 남아요.',
          '처음에는 비교할 값이 없으니 `if best_a is None or a > best_a:`처럼 쓰면 편해요.',
        ],
        digit: 8,
      },
    ],
  },
  {
    id: 'chemistry',
    label: '화학',
    title: '몰과 pH',
    lockName: '파랑 자물쇠',
    lockColor: '#2f6fb3',
    missions: [
      {
        id: 'mole',
        title: '시약병의 몰 수',
        topic: '딕셔너리 반복 · 누적 합 · 서식 지정',
        story: '물리 퀴즈를 풀자 곽 선생님 책상 첫째 서랍이 열렸다. 화학 퀴즈 카드에는 시약병 그림과 함께 "몇 몰일까?"라고 적혀 있다.',
        task: [
          '서쪽 벽의 **원자량 표**와, 곽민주 선생님 책상 첫째 서랍의 **화학 퀴즈 #3**을 수집하세요.',
          '`formula`는 화합물을 이루는 원소와 그 개수입니다. 원소마다 `원자량 × 개수`를 모두 더하면 **몰질량**(g/mol)입니다.',
          '몰 수는 `질량 ÷ 몰질량`입니다. 몰질량은 소수 첫째 자리(`:.1f`), 몰 수는 소수 둘째 자리(`:.2f`)까지 출력하세요.',
        ],
        outputExample: '물(H 2개, O 1개) 9 g이라면\n물의 몰질량: 18.0 g/mol\n9 g은 0.50 mol',
        papers: ['periodic_table', 'quiz_mole'],
        clue: '원자량 표는 서쪽 벽에, 퀴즈 카드는 곽민주 선생님 책상 첫째 서랍(물리 퀴즈를 모두 풀면 열림)에 있어요.',
        starter: `# atomic_mass: 원소 → 원자량, formula: 원소 → 개수
# 딕셔너리 반복: for element in formula:

molar_mass = 0
for element in formula:
    count = formula[element]
    # 여기에 원자량 × 개수를 더하세요

print(f"{compound}의 몰질량: {molar_mass:.1f} g/mol")
`,
        solution: `molar_mass = 0
for element in formula:
    molar_mass += atomic_mass[element] * formula[element]
mol = sample_mass / molar_mass
print(f"{compound}의 몰질량: {molar_mass:.1f} g/mol")
print(f"{sample_mass} g은 {mol:.2f} mol")`,
        hiddenVariants: MOLE_HIDDEN,
        requires: [{ kind: 'node', nodes: ['For'], message: '`for` 반복문으로 `formula`의 원소를 하나씩 더하세요.' }],
        hints: [
          '원소 `element`의 원자량은 `atomic_mass[element]`, 개수는 `formula[element]`예요.',
          '`molar_mass += atomic_mass[element] * formula[element]`',
          '`{mol:.2f}`는 소수 둘째 자리까지 보여 줘요. 0.5라면 `0.50`으로 나와요.',
        ],
        digit: 1,
      },
      {
        id: 'ph',
        title: '시약장 pH 판정',
        topic: 'math.log10 · if/elif/else · 개수 세기',
        story: '서랍 안에 곽 선생님이 측정한 용액들의 수소 이온 농도 기록이 있다. "산성인 용액이 몇 개인지 세어 봐."',
        task: [
          '곽민주 선생님 책상 첫째 서랍의 **pH 측정 기록**을 수집하세요.',
          '`samples`는 용액 이름 → 수소 이온 농도 [H⁺](mol/L)입니다. `pH = -log₁₀[H⁺]`이고, `import math` 후 `math.log10()`으로 계산합니다.',
          'pH를 `round(값, 1)`로 반올림하고, **반올림한 pH**가 7보다 작으면 `산성`, 7이면 `중성`, 크면 `염기성`입니다.',
          '용액마다 `이름: pH 값 (성질)`을 출력하고, 마지막 줄에 `산성 용액 N개`를 출력하세요.',
        ],
        outputExample: '[H⁺]가 0.1인 "염산"이라면\n염산: pH 1.0 (산성)\n산성 용액 1개',
        papers: ['quiz_ph'],
        clue: '곽민주 선생님 책상 첫째 서랍(물리 퀴즈를 모두 풀면 열림)에 있어요.',
        starter: `import math

acid_count = 0
for name in samples:
    h = samples[name]
    ph = round(-math.log10(h), 1)
    # if / elif / else 로 성질을 정하세요
    kind = "?"
    print(f"{name}: pH {ph} ({kind})")
`,
        solution: `import math

acid_count = 0
for name in samples:
    ph = round(-math.log10(samples[name]), 1)
    if ph < 7:
        kind = "산성"
        acid_count += 1
    elif ph == 7:
        kind = "중성"
    else:
        kind = "염기성"
    print(f"{name}: pH {ph} ({kind})")
print(f"산성 용액 {acid_count}개")`,
        hiddenVariants: PH_HIDDEN,
        requires: [
          { kind: 'node', nodes: ['For'], message: '`for` 반복문으로 용액을 하나씩 판정하세요.' },
          { kind: 'node', nodes: ['If'], message: '`if / elif / else`로 산성·중성·염기성을 나누세요.' },
        ],
        hints: [
          '`math.log10(0.01)`은 `-2.0`이에요. 앞에 `-`를 붙이면 pH 2.0이 돼요.',
          '`if ph < 7:` → 산성, `elif ph == 7:` → 중성, `else:` → 염기성',
          '산성일 때만 `acid_count += 1`을 하고, 반복문이 끝난 뒤에 개수를 출력하세요.',
        ],
        digit: 6,
      },
    ],
  },
  {
    id: 'biology',
    label: '생명과학',
    title: 'DNA와 유전',
    lockName: '초록 자물쇠',
    lockColor: '#2e8b57',
    missions: [
      {
        id: 'dna',
        title: 'DNA 상보 가닥',
        topic: '문자열 반복 · 딕셔너리 · 비율 계산',
        story: '화학 퀴즈를 풀자 정보 선생님 책상 첫째 서랍이 열렸다. 곽 선생님이 맡겨 둔 생명과학 퀴즈 카드에 DNA 염기 서열이 적혀 있다.',
        task: [
          '정보 선생님 책상 첫째 서랍의 **생명과학 퀴즈 #5**를 수집하세요.',
          'DNA 염기는 `A`↔`T`, `G`↔`C`로 짝을 짓습니다. `strand`의 염기를 하나씩 짝 염기로 바꾼 **상보 가닥**을 만들어 출력하세요.',
          '`strand`에서 `G`와 `C`가 차지하는 비율(%)을 소수 첫째 자리(`:.1f`)까지 출력하세요.',
        ],
        outputExample: 'strand가 "AATG"라면\n상보 가닥: TTAC\nGC 비율: 25.0%',
        papers: ['quiz_dna'],
        clue: '정보 선생님 책상(서쪽, 터미널 있는 책상) 첫째 서랍에 있어요. 화학 퀴즈를 모두 풀면 열려요.',
        starter: `pair = {"A": "T", "T": "A", "G": "C", "C": "G"}

complement = ""
gc = 0
for base in strand:
    # 짝 염기를 complement 뒤에 이어 붙이세요
    pass

print(f"상보 가닥: {complement}")
`,
        solution: `pair = {"A": "T", "T": "A", "G": "C", "C": "G"}
complement = ""
gc = 0
for base in strand:
    complement += pair[base]
    if base == "G" or base == "C":
        gc += 1
print(f"상보 가닥: {complement}")
print(f"GC 비율: {gc / len(strand) * 100:.1f}%")`,
        hiddenVariants: DNA_HIDDEN,
        requires: [{ kind: 'node', nodes: ['For'], message: '`for base in strand:`로 염기를 하나씩 바꾸세요.' }],
        hints: [
          '`pair["A"]`는 `"T"`예요. `complement += pair[base]`로 한 글자씩 이어 붙여요.',
          '`if base == "G" or base == "C":`일 때 개수를 하나 늘리세요.',
          '비율(%)은 `개수 / len(strand) * 100`이에요.',
        ],
        digit: 4,
      },
      {
        id: 'mendel',
        title: '멘델의 교배 실험',
        topic: '중첩 for · 문자열 정렬 · 딕셔너리 개수 세기',
        story: '다음 카드에는 완두 그림과 함께 "두 부모를 교배하면 자손의 유전자형은 어떤 비율로 나올까?"라고 적혀 있다.',
        task: [
          '정보 선생님 책상 첫째 서랍의 **생명과학 퀴즈 #6**을 수집하세요.',
          '`parent1`의 대립유전자 2개와 `parent2`의 대립유전자 2개를 하나씩 짝지으면 자손 4가지가 나옵니다 (중첩 `for`).',
          '유전자형은 대문자를 앞에 씁니다: `"".join(sorted(a + b))` → `"aA"`도 `"Aa"`가 됩니다.',
          '유전자형별 개수를 `sorted()` 순서로 `유전자형: 개수` 형식으로 출력하세요.',
          '대문자(우성 대립유전자)가 하나라도 있으면 우성 형질입니다. 마지막 줄에 `우성:열성 = 개수:개수`를 출력하세요.',
        ],
        outputExample: 'parent1이 "Bb", parent2가 "BB"라면\nBB: 2\nBb: 2\n우성:열성 = 4:0',
        papers: ['quiz_mendel'],
        clue: '정보 선생님 책상 첫째 서랍에 있어요. 화학 퀴즈를 모두 풀면 열려요.',
        starter: `counts = {}
for a in parent1:
    for b in parent2:
        genotype = "".join(sorted(a + b))
        # counts에 genotype 개수를 1 늘리세요

for genotype in sorted(counts):
    print(f"{genotype}: {counts[genotype]}")
`,
        solution: `counts = {}
for a in parent1:
    for b in parent2:
        genotype = "".join(sorted(a + b))
        counts[genotype] = counts.get(genotype, 0) + 1
dominant = 0
recessive = 0
for genotype in sorted(counts):
    print(f"{genotype}: {counts[genotype]}")
    if genotype[0].isupper():
        dominant += counts[genotype]
    else:
        recessive += counts[genotype]
print(f"우성:열성 = {dominant}:{recessive}")`,
        hiddenVariants: MENDEL_HIDDEN,
        requires: [{ kind: 'node', nodes: ['For'], message: '중첩 `for` 반복문으로 대립유전자를 짝지으세요.' }],
        hints: [
          '`counts[genotype] = counts.get(genotype, 0) + 1` 은 처음 나온 유전자형도 0에서 시작해 1을 더해요.',
          '정렬하면 대문자가 앞에 오므로 `genotype[0]`이 대문자면 우성이에요. `genotype[0].isupper()`',
          '유전자 문자는 A만 나오는 게 아니에요. 대문자/소문자로 판단하세요.',
        ],
        digit: 0,
      },
    ],
  },
  {
    id: 'earth',
    label: '지구과학',
    title: '지진과 별',
    lockName: '노랑 자물쇠',
    lockColor: '#c9971c',
    missions: [
      {
        id: 'quake',
        title: '진원 거리 구하기',
        topic: '함수 def · return · 최솟값 찾기',
        story: '생명과학 퀴즈를 풀자 담임 선생님 책상 첫째 서랍이 열렸다. 지진 관측소 기록 위에 곽 선생님 글씨로 "PS시가 짧을수록 가까운 곳!"이라고 적혀 있다.',
        task: [
          '담임 선생님 책상 첫째 서랍의 **지구과학 퀴즈 #7**을 수집하세요.',
          'P파와 S파의 도착 시간 차이(PS시)가 `t`초일 때, 진원 거리는 `d = t × vp × vs / (vp - vs)` km입니다.',
          '`def epicenter_distance(ps_time):` 함수를 만들어 진원 거리를 `return`하세요.',
          '관측소마다 `관측소: 거리 km`(소수 첫째 자리, `:.1f`)를 출력하고, 마지막 줄에 `가장 가까운 관측소: 이름`을 출력하세요.',
        ],
        outputExample: 'vp=8, vs=4, PS시가 1초인 "울산"이라면\n울산: 8.0 km\n가장 가까운 관측소: 울산',
        papers: ['quiz_quake'],
        clue: '담임 선생님 책상(남쪽) 첫째 서랍에 있어요. 생명과학 퀴즈를 모두 풀면 열려요.',
        starter: `def epicenter_distance(ps_time):
    # vp, vs 변수를 사용해 거리를 계산해 돌려주세요
    return 0

for station in ps_times:
    d = epicenter_distance(ps_times[station])
    print(f"{station}: {d:.1f} km")
`,
        solution: `def epicenter_distance(ps_time):
    return ps_time * vp * vs / (vp - vs)

nearest = None
for station in ps_times:
    d = epicenter_distance(ps_times[station])
    print(f"{station}: {d:.1f} km")
    if nearest is None or d < epicenter_distance(ps_times[nearest]):
        nearest = station
print(f"가장 가까운 관측소: {nearest}")`,
        harness: `print("[함수 검사]", f"{epicenter_distance(10):.1f}", f"{epicenter_distance(2.5):.1f}")`,
        hiddenVariants: QUAKE_HIDDEN,
        requires: [
          { kind: 'def', name: 'epicenter_distance', message: '`def epicenter_distance(ps_time):` 함수를 만드세요.' },
          { kind: 'node', nodes: ['Return'], message: '함수에서 `return`으로 거리를 돌려주세요.' },
        ],
        hints: [
          '함수 안에서도 종이의 `vp`, `vs` 변수를 그대로 쓸 수 있어요.',
          '`return ps_time * vp * vs / (vp - vs)`',
          '가장 가까운 관측소는 거리가 가장 작은 관측소예요. 반복하면서 지금까지의 최솟값과 비교하세요.',
        ],
        digit: 7,
      },
      {
        id: 'stars',
        title: '별까지의 거리',
        topic: '리스트 안 딕셔너리 · sorted(key=) · 거듭제곱',
        story: '마지막 카드. "별의 겉보기 등급과 절대 등급을 알면 거리를 구할 수 있단다. 가까운 별부터 줄을 세워 보렴. 이게 마지막 자물쇠야!"',
        task: [
          '담임 선생님 책상 첫째 서랍의 **지구과학 퀴즈 #8**을 수집하세요.',
          '겉보기 등급 `m`, 절대 등급 `M`인 별까지의 거리는 `d = 10 ** ((m - M + 5) / 5)` 파섹(pc)입니다.',
          '별마다 거리를 구해 `"distance"` 키로 딕셔너리에 저장한 뒤, **가까운 별부터** 정렬하세요.',
          '`순위. 이름 거리 pc`(거리는 `:.1f`) 형식으로 출력하고, 마지막 줄에 `가장 먼 별: 이름`을 출력하세요.',
        ],
        outputExample: 'm=1, M=1인 "별A"가 하나라면\n1. 별A 10.0 pc\n가장 먼 별: 별A',
        papers: ['quiz_stars'],
        clue: '담임 선생님 책상 첫째 서랍에 있어요. 생명과학 퀴즈를 모두 풀면 열려요.',
        starter: `for star in stars:
    star["distance"] = 0  # 거리 공식을 쓰세요

ordered = stars  # 가까운 순서로 정렬하세요

for i, star in enumerate(ordered, start=1):
    print(f"{i}. {star['name']} {star['distance']:.1f} pc")
`,
        solution: `for star in stars:
    star["distance"] = 10 ** ((star["m"] - star["M"] + 5) / 5)
ordered = sorted(stars, key=lambda star: star["distance"])
for i, star in enumerate(ordered, start=1):
    print(f"{i}. {star['name']} {star['distance']:.1f} pc")
print(f"가장 먼 별: {ordered[-1]['name']}")`,
        hiddenVariants: STARS_HIDDEN,
        requires: [{ kind: 'call', names: ['sorted', 'sort'], message: '`sorted()` 또는 `.sort()`로 별을 정렬하세요.' }],
        hints: [
          '`star["m"]`, `star["M"]`으로 등급을 꺼내요. 대문자·소문자 키가 달라요!',
          '`sorted(stars, key=lambda star: star["distance"])`는 거리가 작은 별부터 정렬해요.',
          '정렬한 리스트의 마지막 별 `ordered[-1]`이 가장 먼 별이에요.',
        ],
        digit: 2,
      },
    ],
  },
];
