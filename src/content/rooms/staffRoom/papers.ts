import type { PaperDef } from '../../types';
import { ACCEL, ATOMIC, DNA, FALL, MENDEL, MOLE, PH, QUAKE, STARS } from './data';

const HALF_PI = Math.PI / 2;
const SIGN = '— 곽민주 (과학, 학교의 맥가이버)';

/*
 * 좌표 기준: 방은 x -4~4, z -3.5~3.5, 높이 3.2m. 문은 북쪽(z=-3.5) 벽.
 * 벽에 붙는 종이 회전: 북쪽 [0,0,0], 서쪽 [0,π/2,0], 동쪽 [0,-π/2,0], 남쪽 [0,π,0]
 * 서랍 안 종이(inside)는 그 서랍 기준 좌표입니다. index.ts의 설명을 보세요.
 */
export const PAPERS: PaperDef[] = [
  // ───────── 이야기 ─────────
  {
    id: 'kwak_note',
    title: '곽 선생님의 쪽지',
    style: 'sheet',
    position: [1.42, 1.45, 3.488],
    rotation: [0, Math.PI, 0.03],
    size: [0.28, 0.34],
    where: '공구 보관함 옆 남쪽 벽',
    blocks: [
      { type: 'text', text: '공구 보관함(빠루·망치·드라이버)은 위험하니 자물쇠 4개로 잠가 둡니다.' },
      { type: 'rule', items: ['빨강 = 물리', '파랑 = 화학', '초록 = 생명과학', '노랑 = 지구과학'] },
      { type: 'text', text: '자물쇠 번호는 제 과학 퀴즈의 정답이에요. 퀴즈 카드는 게시판과 선생님들 서랍에 나눠 두었어요. 하나씩 풀면 다음 서랍이 열립니다!' },
      { type: 'text', text: SIGN },
    ],
    decoy: true,
  },
  {
    id: 'monitor_sticky',
    title: '모니터 메모',
    style: 'sticky',
    position: [-2.622, 1.24, -0.65],
    rotation: [0, HALF_PI, 0.1],
    size: [0.14, 0.14],
    where: '정보 선생님 책상 모니터',
    blocks: [{ type: 'text', text: '곽 선생님 퀴즈는 이 터미널에서 Python으로 풀 것!' }],
    decoy: true,
  },
  {
    id: 'makeup_list',
    title: '보충수업 명단',
    style: 'sheet',
    inside: 'desk-a-2',
    position: [0, 0.003, 0.08],
    rotation: [-HALF_PI, 0, 0.1],
    size: [0.21, 0.28],
    where: '정보 선생님 책상 둘째 서랍',
    blocks: [{ type: 'text', text: '12월 보충수업: 월·수 7교시, 컴퓨터실. 노트북 충전기 챙기기.' }],
    decoy: true,
  },

  // ───────── 물리 ─────────
  {
    id: 'quiz_fall',
    title: '과학 퀴즈 #1',
    style: 'sheet',
    position: [3.962, 1.62, 1.85],
    rotation: [0, -HALF_PI, 0.03],
    size: [0.3, 0.4],
    where: '동쪽 벽 게시판',
    blocks: [
      { type: 'text', text: '3층 과학실 창문에서 공을 가만히 놓았더니 땅에 닿을 때까지 아래 시간이 걸렸다. 공기 저항은 무시!' },
      { type: 'table', columns: ['값', '크기', 'Python 변수'], rows: [['중력 가속도', `${FALL.g} m/s²`, 'g'], ['낙하 시간', `${FALL.drop_time} s`, 'drop_time']] },
      { type: 'big', text: 'h = ½gt²   v = gt' },
      { type: 'text', text: SIGN },
    ],
    variables: { ...FALL },
  },
  {
    id: 'quiz_speed',
    title: '속도 기록지',
    style: 'clipboard',
    position: [2.793, 1.0, 0.1],
    rotation: [0, -HALF_PI, 0.03],
    size: [0.2, 0.26],
    where: '곽민주 선생님 책상 칸막이',
    blocks: [
      { type: 'text', text: `과학 축제 모형 자동차: ${ACCEL.interval}초마다 측정한 속도 (m/s)` },
      { type: 'table', columns: ['시각(s)', '속도(m/s)'], rows: (ACCEL.speeds as number[]).map((v, i) => [i * (ACCEL.interval as number), v]) },
      { type: 'text', text: '과학 퀴즈 #2: 가속도 a = Δv / Δt 가 가장 컸던 구간은?' },
    ],
    variables: { ...ACCEL },
  },

  // ───────── 화학 ─────────
  {
    id: 'periodic_table',
    title: '원자량 표',
    style: 'sheet',
    position: [-3.985, 1.55, 0.9],
    rotation: [0, HALF_PI, 0],
    size: [0.5, 0.42],
    where: '서쪽 벽',
    blocks: [
      { type: 'text', text: '자주 쓰는 원소의 원자량 (g/mol)' },
      { type: 'table', columns: ['원소', '원자량'], rows: Object.entries(ATOMIC.atomic_mass as Record<string, number>) },
    ],
    variables: { ...ATOMIC },
  },
  {
    id: 'quiz_mole',
    title: '과학 퀴즈 #3',
    style: 'card',
    inside: 'desk-b-1',
    position: [-0.085, 0.003, 0.06],
    rotation: [-HALF_PI, 0, 0.06],
    size: [0.15, 0.2],
    where: '곽민주 선생님 책상 첫째 서랍',
    blocks: [
      { type: 'text', text: `시약병에 ${MOLE.compound} ${MOLE.sample_mass} g이 들어 있다. 몇 몰일까?` },
      { type: 'table', columns: ['원소', '개수'], rows: Object.entries(MOLE.formula as Record<string, number>) },
      { type: 'text', text: '몰질량 = Σ(원자량 × 개수), 몰 수 = 질량 ÷ 몰질량' },
    ],
    variables: { ...MOLE },
  },
  {
    id: 'quiz_ph',
    title: 'pH 측정 기록',
    style: 'card',
    inside: 'desk-b-1',
    position: [0.09, 0.003, 0.05],
    rotation: [-HALF_PI, 0, -0.08],
    size: [0.15, 0.2],
    where: '곽민주 선생님 책상 첫째 서랍',
    blocks: [
      { type: 'text', text: '과학 퀴즈 #4: 수소 이온 농도 [H⁺] (mol/L)' },
      { type: 'table', columns: ['용액', '[H⁺]'], rows: Object.entries(PH.samples as Record<string, number>).map(([k, v]) => [k, String(v)]) },
      { type: 'text', text: 'pH = -log₁₀[H⁺]. 산성 용액은 몇 개?' },
    ],
    variables: { ...PH },
  },

  // ───────── 생명과학 ─────────
  {
    id: 'quiz_dna',
    title: '과학 퀴즈 #5',
    style: 'card',
    inside: 'desk-a-1',
    position: [-0.085, 0.003, 0.06],
    rotation: [-HALF_PI, 0, 0.05],
    size: [0.15, 0.2],
    where: '정보 선생님 책상 첫째 서랍',
    blocks: [
      { type: 'text', text: 'DNA 한 가닥의 염기 서열' },
      { type: 'big', text: String(DNA.strand) },
      { type: 'text', text: 'A–T, G–C. 상보 가닥과 GC 비율은?' },
    ],
    variables: { ...DNA },
  },
  {
    id: 'quiz_mendel',
    title: '과학 퀴즈 #6',
    style: 'card',
    inside: 'desk-a-1',
    position: [0.09, 0.003, 0.05],
    rotation: [-HALF_PI, 0, -0.07],
    size: [0.15, 0.2],
    where: '정보 선생님 책상 첫째 서랍',
    blocks: [
      { type: 'text', text: '완두 교배 실험 (A: 둥근 완두, a: 주름진 완두)' },
      { type: 'big', text: `${MENDEL.parent1} × ${MENDEL.parent2}` },
      { type: 'text', text: '자손의 유전자형 비와 우성:열성 비는?' },
    ],
    variables: { ...MENDEL },
  },

  // ───────── 지구과학 ─────────
  {
    id: 'quiz_quake',
    title: '과학 퀴즈 #7',
    style: 'card',
    inside: 'desk-c-1',
    position: [-0.085, 0.003, 0.06],
    rotation: [-HALF_PI, 0, 0.05],
    size: [0.15, 0.2],
    where: '담임 선생님 책상 첫째 서랍',
    blocks: [
      { type: 'text', text: `지진 관측 기록 (vp = ${QUAKE.vp} km/s, vs = ${QUAKE.vs} km/s)` },
      { type: 'table', columns: ['관측소', 'PS시(s)'], rows: Object.entries(QUAKE.ps_times as Record<string, number>) },
      { type: 'text', text: 'd = t·vp·vs / (vp − vs). 가장 가까운 곳은?' },
    ],
    variables: { ...QUAKE },
  },
  {
    id: 'quiz_stars',
    title: '과학 퀴즈 #8',
    style: 'card',
    inside: 'desk-c-1',
    position: [0.09, 0.003, 0.05],
    rotation: [-HALF_PI, 0, -0.06],
    size: [0.15, 0.2],
    where: '담임 선생님 책상 첫째 서랍',
    blocks: [
      { type: 'text', text: '별의 겉보기 등급 m, 절대 등급 M' },
      {
        type: 'table',
        columns: ['별', 'm', 'M'],
        rows: (STARS.stars as { name: string; m: number; M: number }[]).map((s) => [s.name, s.m, s.M]),
      },
      { type: 'text', text: 'd = 10^((m − M + 5) / 5) pc. 가까운 순서는?' },
    ],
    variables: { ...STARS },
  },
];
