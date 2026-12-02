import type { PyValue } from '../../types';

/*
 * 교무실 미션 데이터.
 * 종이에 적힌 값(*)과, 채점할 때 몰래 바꿔 넣는 숨은 시험 데이터(*_HIDDEN).
 * 숨은 데이터는 답을 직접 적은 코드를 걸러냅니다. 반올림 경계(…5)에 걸리는 값은 피했습니다.
 */

type Vars = Record<string, PyValue>;

/* ───────── 물리 ───────── */

export const FALL: Vars = { g: 9.8, drop_time: 1.6 };
export const FALL_HIDDEN: Vars[] = [{ drop_time: 2.3 }, { drop_time: 0.9 }];

export const ACCEL: Vars = { interval: 2, speeds: [0, 6, 16, 30, 38, 42, 42, 36] };
export const ACCEL_HIDDEN: Vars[] = [
  { interval: 1, speeds: [5, 9, 11, 15, 15, 12] },
  // 가장 큰 가속도가 두 번 나오면 먼저 나온 구간
  { interval: 2, speeds: [10, 4, 12, 20, 22] },
];

/* ───────── 화학 ───────── */

export const ATOMIC: Vars = {
  atomic_mass: { H: 1, C: 12, N: 14, O: 16, Na: 23, Cl: 35.5 },
};

export const MOLE: Vars = { compound: '포도당', formula: { C: 6, H: 12, O: 6 }, sample_mass: 45 };
export const MOLE_HIDDEN: Vars[] = [
  { compound: '염화나트륨', formula: { Na: 1, Cl: 1 }, sample_mass: 29.25 },
  { compound: '암모니아', formula: { N: 1, H: 3 }, sample_mass: 51 },
];

export const PH: Vars = {
  samples: { 레몬즙: 0.01, 증류수: 1e-7, 비눗물: 1e-10, 탄산음료: 0.001, 바닷물: 6.3e-9 },
};
export const PH_HIDDEN: Vars[] = [
  { samples: { 식초: 3.2e-4, 우유: 2.5e-6, 하수구세정제: 1e-12, 혈액: 4e-8 } },
  { samples: { 증류수: 1e-7, 위액: 0.01, 베이킹소다: 1e-9 } },
];

/* ───────── 생명과학 ───────── */

export const DNA: Vars = { strand: 'ATGCGTACGTTAGC' };
export const DNA_HIDDEN: Vars[] = [{ strand: 'GGCATTAACG' }, { strand: 'ATATATCG' }];

export const MENDEL: Vars = { parent1: 'Aa', parent2: 'Aa' };
export const MENDEL_HIDDEN: Vars[] = [
  { parent1: 'RR', parent2: 'rr' },
  { parent1: 'Tt', parent2: 'tt' },
];

/* ───────── 지구과학 ───────── */

export const QUAKE: Vars = {
  vp: 6.0,
  vs: 3.5,
  ps_times: { 서울: 12.5, 대전: 7.0, 광주: 15.2, 부산: 20.0 },
};
export const QUAKE_HIDDEN: Vars[] = [
  { vp: 8.0, vs: 4.0, ps_times: { 강릉: 9.6, 청주: 4.3, 제주: 15.2 } },
  { vp: 7.5, vs: 5.0, ps_times: { 인천: 3.5, 대구: 10, 포항: 12.5, 춘천: 7.0 } },
];

export const STARS: Vars = {
  stars: [
    { name: '시리우스', m: -1.46, M: 1.42 },
    { name: '베가', m: 0.03, M: 0.58 },
    { name: '데네브', m: 1.25, M: -8.38 },
    { name: '알타이르', m: 0.77, M: 2.21 },
    { name: '북극성', m: 1.98, M: -3.6 },
  ],
};
export const STARS_HIDDEN: Vars[] = [
  {
    stars: [
      { name: '리겔', m: 0.13, M: -7.84 },
      { name: '프로키온', m: 0.34, M: 2.65 },
      { name: '아크투루스', m: -0.05, M: -0.31 },
    ],
  },
  {
    stars: [
      { name: '베가', m: 0.03, M: 0.58 },
      { name: '북극성', m: 1.98, M: -3.6 },
      { name: '시리우스', m: -1.46, M: 1.42 },
      { name: '리겔', m: 0.13, M: -7.84 },
    ],
  },
];
