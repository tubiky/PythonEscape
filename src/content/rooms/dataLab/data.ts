import { createSeededRandom } from '../../../utils/random';
import type { PyValue } from '../../types';

/**
 * 데이터 관측소 방의 가짜 데이터.
 * 시드가 고정이라 항상 같은 값이 나오고, 숨은 시험 데이터는 다른 시드로 만듭니다.
 * 동점이나 반올림 경계처럼 채점을 애매하게 만드는 경우는 생성할 때 피합니다.
 */

type Rng = () => number;

const int = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));

function shuffle<T>(rng: Rng, items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const tenth = (t: number) => (t / 10).toFixed(1);

/* ───────────── 기상 관측 기록 ───────────── */

export const STATIONS = ['도심', '산정', '해안'] as const;

interface WeatherRow {
  date: string;
  station: string;
  /** 0.1℃ 단위 정수 */
  tmax: number;
  tmin: number;
  /** 0.1mm 단위 정수, null = 결측 */
  rain: number | null;
  humidity: number;
}

const STATION_PROFILE: Record<string, { tmax: number; range: [number, number] }> = {
  도심: { tmax: 325, range: [60, 82] },
  산정: { tmax: 268, range: [85, 112] },
  해안: { tmax: 300, range: [55, 108] },
};

function weatherRows(seed: number, days: number, start: string): WeatherRow[] {
  const rng = createSeededRandom(seed);
  const rainyDays = new Set(shuffle(rng, Array.from({ length: days }, (_, i) => i)).slice(0, 4));
  const rows: WeatherRow[] = [];
  for (let d = 0; d < days; d += 1) {
    const wave = Math.round(Math.sin((d / days) * Math.PI * 1.6 + seed) * 18);
    for (const station of STATIONS) {
      const p = STATION_PROFILE[station];
      const rainy = rainyDays.has(d);
      const tmax = p.tmax + wave + int(rng, -16, 16) - (rainy ? 25 : 0);
      let tmin = tmax - int(rng, p.range[0], p.range[1]);
      if (station === '산정') tmin = Math.min(tmin, 238); // 산정은 열대야 0일
      const rain = rainy ? int(rng, 20, 900) : rng() < 0.15 ? int(rng, 2, 60) : 0;
      const humidity = rainy ? int(rng, 78, 97) : int(rng, 52, 80);
      rows.push({ date: addDays(start, d), station, tmax, tmin, rain, humidity });
    }
  }

  // 경보 판정의 경계 사례를 꼭 넣습니다.
  const pick = (i: number) => rows[(i * 7 + seed) % rows.length];
  Object.assign(pick(1), { rain: 345, humidity: 84 }); // 비는 많지만 습도 미달 → 경보 아님
  Object.assign(pick(2), { rain: 612, humidity: 70 }); // 60mm 이상 → 습도와 상관없이 경보
  Object.assign(pick(3), { rain: 300, humidity: 85 }); // 경계값 정확히 → 경보
  // 결측치 3칸 (그중 하나는 습도가 높아도 비 정보가 없음 → 0으로 봄)
  const missing = [pick(4), pick(5), pick(6)];
  for (const row of missing) row.rain = null;
  missing[0].humidity = 95;

  // 일교차 최댓값이 딱 하나만 나오도록 보정
  const ranges = rows.map((r) => r.tmax - r.tmin);
  const max = Math.max(...ranges);
  const top = ranges.indexOf(max);
  ranges.forEach((v, i) => {
    if (i !== top && v >= max - 1) rows[i].tmin += max - v + 2;
  });
  for (const r of rows) if (r.station !== '산정' && r.tmin === 250 - 1) r.tmin -= 1; // 25.0 바로 아래 값은 피함
  return rows;
}

function weatherCsv(rows: WeatherRow[], seed: number): string {
  const rng = createSeededRandom(seed * 31 + 7);
  const lines = shuffle(rng, rows).map((r) =>
    [r.date, r.station, tenth(r.tmax), tenth(r.tmin), r.rain === null ? '' : tenth(r.rain), r.humidity].join(','),
  );
  return ['date,station,tmax,tmin,rain,humidity', ...lines].join('\n');
}

const WEATHER_MAIN = weatherRows(7, 12, '2026-07-20');
export const WEATHER = { weather_csv: weatherCsv(WEATHER_MAIN, 7) };
export const WEATHER_HIDDEN: Record<string, PyValue>[] = [
  { weather_csv: weatherCsv(weatherRows(19, 10, '2026-08-03'), 19) },
  { weather_csv: weatherCsv(weatherRows(42, 14, '2026-06-29'), 42) },
];

/* ───────────── 매점 가격표 · 판매 장부 ───────────── */

export const MENU = {
  menu: {
    item: ['삼각김밥', '컵라면', '초코우유', '이온음료', '젤리', '과자'],
    category: ['식사', '식사', '음료', '음료', '간식', '간식'],
    price: [1500, 1800, 1300, 1600, 1000, 1700],
  },
};

const ITEMS = MENU.menu.item;
const PRICE: Record<string, number> = Object.fromEntries(ITEMS.map((item, i) => [item, MENU.menu.price[i]]));
const CATEGORY: Record<string, string> = Object.fromEntries(ITEMS.map((item, i) => [item, MENU.menu.category[i]]));
const BASE_DEMAND: Record<string, number> = { 삼각김밥: 34, 컵라면: 26, 초코우유: 30, 이온음료: 21, 젤리: 18, 과자: 23 };
/** 월~금 수요 배율 */
const WEEKDAY_FACTOR = [0.82, 0.95, 1.0, 0.92, 1.22];

interface SaleRow {
  date: string;
  item: string;
  qty: number | null;
}

function totals(rows: SaleRow[]) {
  const byCat: Record<string, number> = {};
  const byItemRevenue: Record<string, number> = {};
  const byItemQty: Record<string, number> = {};
  const byDate: Record<string, number> = {};
  for (const r of rows) {
    const q = r.qty ?? 0;
    const rev = q * PRICE[r.item];
    byCat[CATEGORY[r.item]] = (byCat[CATEGORY[r.item]] ?? 0) + rev;
    byItemRevenue[r.item] = (byItemRevenue[r.item] ?? 0) + rev;
    byItemQty[r.item] = (byItemQty[r.item] ?? 0) + q;
    byDate[r.date] = (byDate[r.date] ?? 0) + rev;
  }
  return { byCat, byItemRevenue, byItemQty, byDate };
}

const hasTie = (values: number[]) => new Set(values).size !== values.length;

/** 2주(월~금 10일) 판매 장부. 동점과 반올림 경계를 피할 때까지 시드를 바꿔 다시 만듭니다. */
function salesRows(seed: number, monday: string): SaleRow[] {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const rng = createSeededRandom(seed * 1000 + attempt);
    const rows: SaleRow[] = [];
    for (let week = 0; week < 2; week += 1) {
      const growth = week === 0 ? 1 : 0.9 + rng() * 0.25;
      for (let wd = 0; wd < 5; wd += 1) {
        const date = addDays(monday, week * 7 + wd);
        for (const item of ITEMS) {
          const qty = Math.max(3, Math.round(BASE_DEMAND[item] * WEEKDAY_FACTOR[wd] * growth + int(rng, -6, 6)));
          rows.push({ date, item, qty });
        }
      }
    }
    const t = totals(rows);
    const daily = Object.values(t.byDate);
    const weekdayAvg = [0, 1, 2, 3, 4].map((wd) => daily[wd] + daily[wd + 5]);
    const week1 = daily.slice(0, 5).reduce((a, b) => a + b, 0);
    const week2 = daily.slice(5).reduce((a, b) => a + b, 0);
    const change = ((week2 - week1) / week1) * 1000; // 0.1% 단위
    const nearHalf = Math.abs(change - Math.floor(change) - 0.5) < 0.08;
    const avgSorted = [...weekdayAvg].sort((a, b) => b - a);
    if (
      hasTie(Object.values(t.byCat)) ||
      hasTie(Object.values(t.byItemRevenue)) ||
      hasTie(Object.values(t.byItemQty)) ||
      avgSorted[0] === avgSorted[1] ||
      nearHalf
    ) {
      continue;
    }
    return rows;
  }
  throw new Error('판매 장부를 만들지 못했어요');
}

function salesCsv(rows: SaleRow[]): string {
  return ['date,item,qty', ...rows.map((r) => `${r.date},${r.item},${r.qty ?? ''}`)].join('\n');
}

export const SALES = { sales_csv: salesCsv(salesRows(3, '2026-09-07')) };
export const SALES_HIDDEN: Record<string, PyValue>[] = [
  { sales_csv: salesCsv(salesRows(11, '2026-10-05')) },
  { sales_csv: salesCsv(salesRows(23, '2026-11-02')) },
];

/* ───────────── 찢어진 장부 (지저분한 데이터) ───────────── */

/**
 * 1주일 장부에 세 가지 문제를 일부러 넣습니다.
 * - 상품 이름 앞뒤 공백 4곳
 * - 같은 줄을 두 번 적은 중복 3줄 (그중 2줄은 공백까지 섞여 있어 공백을 먼저 지워야 찾을 수 있음)
 * - 수량 빈칸 3곳
 */
function tornCsv(seed: number, monday: string): string {
  const rng = createSeededRandom(seed);
  const rows: { date: string; item: string; qty: number | null }[] = [];
  for (let wd = 0; wd < 5; wd += 1) {
    for (const item of ITEMS) {
      rows.push({ date: addDays(monday, wd), item, qty: Math.max(3, Math.round(BASE_DEMAND[item] * WEEKDAY_FACTOR[wd] + int(rng, -5, 5))) });
    }
  }
  const order = shuffle(rng, rows.map((_, i) => i));
  const [m1, m2, m3, d1, d2, d3, s1, s2] = order;
  for (const i of [m1, m2, m3]) rows[i].qty = null;
  // 빈칸이 있는 상품도 다른 날 기록은 남아 있도록 같은 상품에 몰리지 않게 둡니다.
  const display = rows.map((r) => ({ ...r, text: r.item }));
  display[s1].text = ` ${display[s1].item}`;
  display[s2].text = `${display[s2].item} `;
  const dupes = [
    { ...display[d1] },
    { ...display[d2], text: ` ${display[d2].item}` },
    { ...display[d3], text: `${display[d3].item}  ` },
  ];
  const out = [...display];
  dupes.forEach((dupe, k) => {
    const at = out.findIndex((r) => r === display[[d1, d2, d3][k]]);
    out.splice(at + 1, 0, dupe);
  });
  return ['date,item,qty', ...out.map((r) => `${r.date},${r.text},${r.qty ?? ''}`)].join('\n');
}

export const TORN = { torn_csv: tornCsv(5, '2026-09-21') };
export const TORN_HIDDEN: Record<string, PyValue>[] = [
  { torn_csv: tornCsv(13, '2026-10-19') },
  { torn_csv: tornCsv(29, '2026-11-16') },
];

/* ───────────── 숨은 신호 좌표 ───────────── */

/** 숫자 획(꺾은선). 가로 0~4, 세로 0~6 좌표 */
type Stroke = [number, number][];

function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number, steps = 24): Stroke {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as [number, number];
  });
}

const DIGIT_STROKES: Record<number, Stroke[]> = {
  3: [arc(2, 4.6, 1.8, 1.4, Math.PI * 0.9, -Math.PI * 0.5), arc(2, 1.6, 2, 1.6, Math.PI * 0.5, -Math.PI * 0.85)],
  5: [[[3.9, 6], [0.3, 6], [0.1, 3.3]], arc(1.8, 1.9, 2.1, 1.9, Math.PI * 0.72, -Math.PI * 0.72)],
  8: [arc(2, 4.6, 1.5, 1.4, 0, Math.PI * 2, 30), arc(2, 1.6, 1.9, 1.6, 0, Math.PI * 2, 34)],
};

/** 획을 따라 일정한 간격으로 점을 찍습니다. */
function sampleStrokes(strokes: Stroke[], spacing: number): [number, number][] {
  const out: [number, number][] = [];
  for (const stroke of strokes) {
    let carry = 0;
    for (let i = 1; i < stroke.length; i += 1) {
      const [x0, y0] = stroke[i - 1];
      const [x1, y1] = stroke[i];
      const len = Math.hypot(x1 - x0, y1 - y0);
      let t = carry;
      while (t <= len) {
        out.push([x0 + ((x1 - x0) * t) / len, y0 + ((y1 - y0) * t) / len]);
        t += spacing;
      }
      carry = t - len;
    }
  }
  return out;
}

interface SignalPoint {
  x: number; // 0.1 단위 정수
  y: number;
  power: number; // 0.01 단위 정수
}

function signalPoints(seed: number, digit: number): SignalPoint[] {
  const rng = createSeededRandom(seed);
  const points: SignalPoint[] = [];
  const used = new Set<string>();
  const add = (p: SignalPoint) => {
    const key = `${p.x},${p.y}`;
    if (used.has(key)) return false;
    used.add(key);
    points.push(p);
    return true;
  };
  const ox = int(rng, 100, 160);
  const oy = int(rng, 200, 260);
  for (const [px, py] of sampleStrokes(DIGIT_STROKES[digit], 0.5)) {
    add({ x: ox + Math.round(px * 10) + int(rng, -1, 1), y: oy + Math.round(py * 10) + int(rng, -1, 1), power: int(rng, 62, 99) });
  }
  let noise = 0;
  while (noise < 24) {
    if (add({ x: ox + int(rng, -20, 60), y: oy + int(rng, -15, 75), power: int(rng, 5, 55) })) noise += 1;
  }
  return shuffle(rng, points);
}

interface SignalVariables {
  sensor_a: { x: number[]; y: number[]; power: number[] };
  sensor_b: string;
  sensor_c: string[];
  [name: string]: PyValue;
}

function signalVariables(seed: number, digit: number): SignalVariables {
  const points = signalPoints(seed, digit);
  const a = points.filter((_, i) => i % 3 === 0);
  const b = points.filter((_, i) => i % 3 === 1);
  const c = points.filter((_, i) => i % 3 === 2);
  return {
    sensor_a: { x: a.map((p) => p.x / 10), y: a.map((p) => p.y / 10), power: a.map((p) => p.power / 100) },
    sensor_b: ['x,y,power', ...b.map((p) => `${tenth(p.x)},${tenth(p.y)},${(p.power / 100).toFixed(2)}`)].join('\n'),
    // C 센서는 좌표를 10배 키운 정수로 기록
    sensor_c: c.map((p) => `${p.x};${p.y};${(p.power / 100).toFixed(2)}`),
  };
}

export const SIGNAL_DIGIT = 5;
const SIGNAL = signalVariables(8, SIGNAL_DIGIT);
export const SENSOR_A = { sensor_a: SIGNAL.sensor_a };
export const SENSOR_B = { sensor_b: SIGNAL.sensor_b };
export const SENSOR_C = { sensor_c: SIGNAL.sensor_c };
export const SIGNAL_HIDDEN: Record<string, PyValue>[] = [signalVariables(31, 3), signalVariables(57, 8)];
