import type { PaperDef } from '../../types';
import { BOXES, CARD, DIAL, POWER, SCORES, THERMO, VISITS, WORDS, WORD_LIST } from './data';

const HALF_PI = Math.PI / 2;

/*
 * 좌표 기준: 방은 x -4~4, z -3.5~3.5, 높이 3.2m. 문은 북쪽(z=-3.5) 벽.
 * 벽에 붙는 종이 회전: 북쪽 [0,0,0], 서쪽 [0,π/2,0], 동쪽 [0,-π/2,0], 남쪽 [0,π,0]
 * 바닥/책상 위: [-π/2, 0, 회전]
 */
export const PAPERS: PaperDef[] = [
  // ───────── 1차시 ─────────
  {
    id: 'boot_sticky',
    title: '부팅 메모',
    style: 'sticky',
    position: [-3.633, 1.3, -0.62],
    rotation: [0, HALF_PI, 0.12],
    size: [0.17, 0.17],
    where: '책상 위 모니터 옆',
    blocks: [
      { type: 'text', text: '터미널 부팅 암호 조각' },
      { type: 'big', text: `${WORDS.word1} + ${WORDS.word2}` },
      { type: 'text', text: '두 조각을 붙이고, 끝에 느낌표 3개!' },
    ],
    variables: { ...WORDS },
  },
  {
    id: 'power_sheet',
    title: '배전반 점검표',
    style: 'sheet',
    position: [3.876, 1.42, 1.5],
    rotation: [0, -HALF_PI, -0.03],
    size: [0.34, 0.46],
    where: '동쪽 벽 배전반 문',
    blocks: [
      { type: 'text', text: '사용 전력량(Wh) = 소비전력(W) × 사용 시간(h)' },
      {
        type: 'table',
        columns: ['장비', '소비전력(W)', '사용 시간(h)', 'Python 변수'],
        rows: [
          ['조명', POWER.lamp_w, POWER.lamp_h, 'lamp_w, lamp_h'],
          ['컴퓨터', POWER.pc_w, POWER.pc_h, 'pc_w, pc_h'],
          ['난방기', POWER.heater_w, POWER.heater_h, 'heater_w, heater_h'],
          ['냉장고', POWER.fridge_w, POWER.fridge_h, 'fridge_w, fridge_h'],
        ],
      },
      { type: 'text', text: '총 전력량과, 그것을 1000으로 나눈 몫·나머지를 입력하면 전원 복구.' },
    ],
    variables: { ...POWER },
  },
  {
    id: 'id_card',
    title: '출입 카드',
    style: 'card',
    position: [-3.12, 0.772, 0.32],
    rotation: [-HALF_PI, 0, 0.35],
    size: [0.24, 0.15],
    where: '책상 위',
    blocks: [
      { type: 'text', text: '코드 연구소 출입 카드' },
      { type: 'big', text: CARD.card },
      { type: 'text', text: '형식: LAB-연도-월일-이름' },
    ],
    variables: { ...CARD },
  },

  // ───────── 2차시 ─────────
  {
    id: 'thermo_card',
    title: '온도 기록 카드',
    style: 'card',
    position: [3.975, 1.15, -2.35],
    rotation: [0, -HALF_PI, 0.02],
    size: [0.24, 0.16],
    where: '동쪽 벽 온도계 아래',
    blocks: [
      { type: 'text', text: '기록실 현재 온도' },
      { type: 'big', text: `${THERMO.temp} ℃` },
    ],
    variables: { ...THERMO },
  },
  {
    id: 'alarm_manual',
    title: '온도 경보 장치 설명서',
    style: 'sheet',
    position: [3.962, 1.66, -1.05],
    rotation: [0, -HALF_PI, 0.04],
    size: [0.3, 0.4],
    where: '동쪽 벽 코르크보드',
    blocks: [
      { type: 'text', text: '위에서부터 순서대로 판단하고, 처음 맞는 상태 하나만 표시한다.' },
      {
        type: 'rule',
        items: ['35도 이상 → 위험', '28도 이상 → 경고', '18도 이상 → 정상', '그 밖의 경우 → 저온'],
      },
    ],
  },
  {
    id: 'visitor_log',
    title: '방문자 기록부 (60일)',
    style: 'clipboard',
    position: [-1.08, 1.35, -3.482],
    rotation: [0, 0, 0.03],
    size: [0.32, 0.44],
    where: '북쪽 벽, 문 왼쪽',
    blocks: [
      { type: 'text', text: '하루 방문자가 50명 이상이면 혼잡일.' },
      {
        type: 'table',
        columns: ['일차', '방문자 수'],
        rows: VISITS.visits.map((v, i) => [`${i + 1}일`, v]),
        maxHeight: true,
      },
    ],
    variables: { ...VISITS },
  },
  {
    id: 'safe_note',
    title: '금고 다이얼 규칙',
    style: 'sticky',
    position: [1.7, 1.68, 3.485],
    rotation: [0, Math.PI, -0.06],
    size: [0.24, 0.24],
    where: '남쪽 벽 금고 위',
    blocks: [
      { type: 'big', text: `시작 숫자: ${DIAL.dial}` },
      { type: 'rule', items: ['짝수면 2로 나눈다', '홀수면 3을 곱하고 1을 더한다', '1이 되면 금고가 열린다'] },
      { type: 'text', text: '몇 번 돌려야 할까?' },
    ],
    variables: { ...DIAL },
  },

  // ───────── 3차시 ─────────
  {
    id: 'cargo_list',
    title: '창고 상자 무게표 (kg)',
    style: 'clipboard',
    position: [-2.25, 1.34, 3.0],
    rotation: [0, Math.PI, 0.02],
    size: [0.32, 0.44],
    where: '남쪽 선반 앞',
    blocks: [
      {
        type: 'table',
        columns: ['상자', '무게(kg)'],
        rows: BOXES.boxes.map((w, i) => [`#${String(i + 1).padStart(2, '0')}`, w]),
        maxHeight: true,
      },
    ],
    variables: { ...BOXES },
  },
  {
    id: 'staff_scores',
    title: '연구원 보안 점수표',
    style: 'sheet',
    position: [-0.85, 1.5, 3.485],
    rotation: [0, Math.PI, -0.02],
    size: [0.32, 0.44],
    where: '남쪽 벽, 선반 오른쪽',
    blocks: [
      {
        type: 'table',
        columns: ['이름', '보안 점수'],
        rows: Object.entries(SCORES.scores),
        maxHeight: true,
      },
    ],
    variables: { ...SCORES },
  },
  {
    id: 'word_list',
    title: '암호 단어 목록',
    style: 'sheet',
    position: [-2.4, 1.302, -3.17],
    rotation: [-HALF_PI, 0, -0.25],
    size: [0.28, 0.38],
    where: '북쪽 서류함 위',
    blocks: [
      {
        type: 'table',
        columns: ['번호', '단어'],
        rows: WORD_LIST.words.map((w, i) => [i + 1, w]),
      },
    ],
    variables: { ...WORD_LIST },
  },
  {
    id: 'final_formula',
    title: '최종 암호 공식',
    style: 'sheet',
    position: [2.0, 1.6, -3.462],
    rotation: [0, 0, -0.03],
    size: [0.32, 0.42],
    where: '북쪽 화이트보드',
    blocks: [
      { type: 'code', text: 'def make_code(word):\n    ...\n    return 암호' },
      { type: 'rule', items: ['암호 = 단어의 글자 수 × 7', '      + 단어 안 모음(a, e, i, o, u) 개수'] },
      { type: 'text', text: '목록의 모든 단어로 만든 암호를 더하면 금 자물쇠가 열린다.' },
    ],
  },

  // ───────── 분위기용 종이 ─────────
  {
    id: 'notice',
    title: '연구소 공지',
    style: 'sheet',
    position: [3.962, 1.6, -0.42],
    rotation: [0, -HALF_PI, -0.05],
    size: [0.3, 0.4],
    where: '동쪽 벽 코르크보드',
    decoy: true,
    blocks: [
      { type: 'text', text: 'B-3 기록실은 밤 11시에 자동 잠금됩니다.' },
      { type: 'text', text: '잠금 해제 장치는 Python 코드로만 작동합니다. 자물쇠는 청동 → 은 → 금 순서로 설계되었으나, 어느 것부터 풀어도 됩니다.' },
      { type: 'text', text: '— 시설 관리팀' },
    ],
  },
  {
    id: 'manual',
    title: '탈출 매뉴얼',
    style: 'sheet',
    position: [-3.22, 0.772, -1.12],
    rotation: [-HALF_PI, 0, 1.75],
    size: [0.26, 0.34],
    where: '책상 위',
    decoy: true,
    blocks: [
      {
        type: 'rule',
        items: [
          '화면을 드래그해 방을 둘러본다.',
          '종이를 클릭해 읽고 [수집하기]를 누른다.',
          '수집한 종이의 데이터는 Python 변수가 된다.',
          '미션 수첩에서 코드를 작성하고 실행한다.',
          '제출해서 맞으면 자물쇠에 숫자가 켜진다.',
        ],
      },
    ],
  },
  {
    id: 'cleaning',
    title: '청소 당번표',
    style: 'sheet',
    position: [3.962, 1.5, 0.08],
    rotation: [0, -HALF_PI, 0.07],
    size: [0.28, 0.36],
    where: '동쪽 벽 코르크보드',
    decoy: true,
    blocks: [
      {
        type: 'table',
        columns: ['요일', '담당'],
        rows: [['월', '서도윤'], ['화', '김하은'], ['수', '박시우'], ['목', '최지유'], ['금', '정주원']],
      },
      { type: 'text', text: '(이 종이는 탈출과 관계없어 보인다.)' },
    ],
  },
  {
    id: 'coffee',
    title: '구겨진 메모',
    style: 'crumpled',
    position: [2.75, 0.012, 2.35],
    rotation: [-HALF_PI, 0, 0.6],
    size: [0.22, 0.22],
    where: '남쪽 휴지통 옆 바닥',
    decoy: true,
    blocks: [
      { type: 'text', text: '아메리카노 3, 라떼 2, 유자차 1' },
      { type: 'text', text: '…print("커피") 를 출력하면 커피가 나올까? (안 나온다)' },
    ],
  },
];
