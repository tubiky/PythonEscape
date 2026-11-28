import { createSeededRandom } from '../../../utils/random';

/** 코드 연구소 방의 가짜 데이터 (시드 고정이라 항상 같은 값) */

function intList(seed: number, count: number, min: number, max: number): number[] {
  const rng = createSeededRandom(seed);
  return Array.from({ length: count }, () => min + Math.floor(rng() * (max - min + 1)));
}

const FAMILY = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '류', '홍'];
const GIVEN = [
  '민준', '서연', '도윤', '하은', '시우', '지유', '주원', '서윤', '예준', '지민',
  '하준', '수아', '건우', '채원', '우진', '다은', '현우', '예린', '지호', '소율',
  '유찬', '나은', '태윤', '가온',
];

/** 이름 → 점수 딕셔너리. 최고 점수는 한 명만 나오도록 보정합니다. */
function scoreDict(seed: number, count: number): Record<string, number> {
  const rng = createSeededRandom(seed);
  const used = new Set<string>();
  const result: Record<string, number> = {};
  while (Object.keys(result).length < count) {
    const name = FAMILY[Math.floor(rng() * FAMILY.length)] + GIVEN[Math.floor(rng() * GIVEN.length)];
    if (used.has(name)) continue;
    used.add(name);
    result[name] = 52 + Math.floor(rng() * 44);
  }
  const values = Object.values(result);
  const top = Math.max(...values);
  const names = Object.keys(result);
  const topIndex = names.findIndex((n) => result[n] === top);
  result[names[topIndex]] = Math.min(top + 3, 99);
  for (const n of names) {
    if (n !== names[topIndex] && result[n] >= result[names[topIndex]]) result[n] = result[names[topIndex]] - 1;
  }
  return result;
}

// 1차시
export const WORDS = { word1: 'CODE', word2: 'LAB' };
export const WORDS_HIDDEN = [{ word1: 'OPEN', word2: 'DOOR' }, { word1: 'Py', word2: 'thon' }];

export const POWER = {
  lamp_w: 60, lamp_h: 5,
  pc_w: 350, pc_h: 8,
  heater_w: 1500, heater_h: 3,
  fridge_w: 120, fridge_h: 24,
};
export const POWER_HIDDEN = [
  { lamp_w: 40, lamp_h: 9, pc_w: 420, pc_h: 6, heater_w: 1800, heater_h: 2, fridge_w: 95, fridge_h: 24 },
  { lamp_w: 75, lamp_h: 3, pc_w: 280, pc_h: 11, heater_w: 1200, heater_h: 5, fridge_w: 150, fridge_h: 12 },
];

export const CARD = { card: 'LAB-2024-0917-KIM' };
export const CARD_HIDDEN = [{ card: 'LAB-1998-1203-LEE' }, { card: 'LAB-2031-0405-PARK' }];

// 2차시
export const THERMO = { temp: 31.4 };
export const THERMO_HIDDEN = [36.0, 35.0, 28.0, 22.3, 18.0, 9.5].map((temp) => ({ temp }));

export const VISITS = { visits: intList(2024, 60, 12, 95) };
export const VISITS_HIDDEN = [{ visits: intList(77, 45, 5, 99) }, { visits: intList(9, 30, 10, 60) }];

export const DIAL = { dial: 27 };
export const DIAL_HIDDEN = [{ dial: 7 }, { dial: 97 }, { dial: 1 }];

// 3차시
export const BOXES = { boxes: intList(3141, 40, 5, 80) };
export const BOXES_HIDDEN = [{ boxes: intList(271, 25, 1, 99) }, { boxes: intList(42, 12, 10, 30) }];

export const SCORES = { scores: scoreDict(1004, 20) };
export const SCORES_HIDDEN = [{ scores: scoreDict(55, 12) }, { scores: scoreDict(808, 6) }];

export const WORD_LIST = {
  words: ['python', 'escape', 'variable', 'loop', 'function', 'key', 'door', 'algorithm'],
};
export const WORD_LIST_HIDDEN = [
  { words: ['banana', 'sky', 'queue', 'rhythm', 'education'] },
  { words: ['a', 'io', 'code'] },
];
