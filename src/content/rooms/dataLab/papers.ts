import type { PaperDef } from '../../types';
import { MENU, SALES, SENSOR_A, SENSOR_B, SENSOR_C, TORN, WEATHER } from './data';

const HALF_PI = Math.PI / 2;

/** CSV 앞부분만 종이 미리보기로 보여 줄 때 사용 */
const head = (csv: string, lines: number) => csv.split('\n').slice(0, lines).join('\n');

/*
 * 좌표 기준은 코드 연구소 방과 같습니다 (방 크기·가구 배치 동일).
 * 벽: 북 [0,0,0] · 서 [0,π/2,0] · 동 [0,-π/2,0] · 남 [0,π,0], 바닥/책상: [-π/2,0,회전]
 */
export const PAPERS: PaperDef[] = [
  // ───────── 1차시: 관측 기록 ─────────
  {
    id: 'weather_log',
    title: '관측 일지 (CSV 출력물)',
    style: 'clipboard',
    position: [-1.08, 1.35, -3.482],
    rotation: [0, 0, 0.03],
    size: [0.32, 0.44],
    where: '북쪽 벽, 문 왼쪽',
    blocks: [
      { type: 'text', text: '세 관측소의 일별 기록. 서버가 꺼지기 직전에 뽑은 출력물이라 행 순서가 뒤섞여 있다.' },
      { type: 'rule', items: ['tmax / tmin: 최고·최저기온(℃)', 'rain: 강수량(mm), 빈칸 = 측정 실패', 'humidity: 평균 습도(%)'] },
      { type: 'code', text: WEATHER.weather_csv, scroll: true },
    ],
    variables: { ...WEATHER },
  },
  {
    id: 'tropical_note',
    title: '열대야 메모',
    style: 'sticky',
    position: [-3.633, 1.3, -0.62],
    rotation: [0, HALF_PI, 0.12],
    size: [0.2, 0.2],
    where: '책상 위 모니터 옆',
    blocks: [
      { type: 'big', text: 'tmin ≥ 25.0' },
      { type: 'text', text: '밤 최저기온이 25℃ 이상이면 열대야.' },
      { type: 'text', text: '일교차 = 최고기온 − 최저기온' },
    ],
  },
  {
    id: 'alert_manual',
    title: '호우 경보 기준표',
    style: 'sheet',
    position: [3.962, 1.66, -1.05],
    rotation: [0, -HALF_PI, 0.04],
    size: [0.3, 0.4],
    where: '동쪽 벽 코르크보드',
    blocks: [
      { type: 'text', text: '강수량이 빈칸인 기록은 비가 오지 않은 것(0mm)으로 본다.' },
      {
        type: 'rule',
        items: ['강수량 30mm 이상 그리고 습도 85% 이상 → 경보', '또는 강수량 60mm 이상 → 습도와 상관없이 경보', '경계값(30, 85, 60)은 경보에 포함'],
      },
    ],
  },

  // ───────── 2차시: 매점 장부 ─────────
  {
    id: 'menu_board',
    title: '매점 가격표',
    style: 'sheet',
    position: [3.876, 1.42, 1.5],
    rotation: [0, -HALF_PI, -0.03],
    size: [0.34, 0.46],
    where: '동쪽 벽 배전반 문',
    blocks: [
      {
        type: 'table',
        columns: ['상품(item)', '분류(category)', '가격(price)'],
        rows: MENU.menu.item.map((item, i) => [item, MENU.menu.category[i], `${MENU.menu.price[i]}원`]),
      },
      { type: 'text', text: '변수 `menu`는 열 이름을 키로 하는 딕셔너리예요.' },
    ],
    variables: { ...MENU },
  },
  {
    id: 'sales_ledger',
    title: '매점 판매 장부 (2주)',
    style: 'clipboard',
    position: [-2.25, 1.34, 3.0],
    rotation: [0, Math.PI, 0.02],
    size: [0.32, 0.44],
    where: '남쪽 선반 앞',
    blocks: [
      { type: 'text', text: '월~금 영업. 날짜·상품별 판매 수량(qty).' },
      { type: 'code', text: SALES.sales_csv, scroll: true },
    ],
    variables: { ...SALES },
  },
  {
    id: 'weekday_note',
    title: '점장 메모',
    style: 'card',
    position: [3.975, 1.15, -2.35],
    rotation: [0, -HALF_PI, 0.02],
    size: [0.26, 0.18],
    where: '동쪽 벽 온도계 아래',
    blocks: [
      { type: 'text', text: '일매출 = 그날 팔린 모든 상품의 (가격 × 수량) 합' },
      { type: 'text', text: '1주차 = 장부 첫날(월)부터 7일, 2주차 = 그다음 7일' },
      { type: 'text', text: '요일 평균은 소수점 아래를 버린다.' },
    ],
  },
  {
    id: 'torn_ledger',
    title: '찢어진 장부 조각',
    style: 'crumpled',
    position: [2.75, 0.012, 2.35],
    rotation: [-HALF_PI, 0, 0.6],
    size: [0.3, 0.34],
    where: '남쪽 휴지통 옆 바닥',
    blocks: [
      { type: 'text', text: '급하게 옮겨 적은 1주일 장부. 공백, 겹쳐 적은 줄, 빈칸이 섞여 있다.' },
      { type: 'code', text: TORN.torn_csv, scroll: true },
    ],
    variables: { ...TORN },
  },
  {
    id: 'torn_rules',
    title: '장부 복원 규칙',
    style: 'sheet',
    position: [-0.85, 1.5, 3.485],
    rotation: [0, Math.PI, -0.02],
    size: [0.3, 0.4],
    where: '남쪽 벽, 선반 오른쪽',
    blocks: [
      {
        type: 'rule',
        items: [
          '① 상품 이름 앞뒤의 공백을 지운다',
          '② 모든 칸이 같은 줄은 한 줄만 남긴다',
          '③ 빈 수량은 같은 상품의 평균 수량(빈칸 제외)으로 채우고, 소수점 아래는 버린다',
          '④ 가격표로 매출을 계산한다',
        ],
      },
      { type: 'text', text: '반드시 ① → ② → ③ → ④ 순서로!' },
    ],
  },

  // ───────── 3차시: 시각화 ─────────
  {
    id: 'chart_rules',
    title: '그래프 보고서 양식',
    style: 'sheet',
    position: [3.962, 1.6, -0.42],
    rotation: [0, -HALF_PI, -0.05],
    size: [0.3, 0.4],
    where: '동쪽 벽 코르크보드',
    blocks: [
      { type: 'rule', items: ['모든 그래프 칸에 제목, x축 이름, y축 이름을 붙인다', '선이 여러 개면 범례(legend)를 단다', '색·선 모양·크기는 자유'] },
      { type: 'text', text: '제출하면 단말기가 그래프의 구조와 데이터 값을 검사한다. 글자 내용은 자유롭게 써도 된다.' },
    ],
  },
  {
    id: 'sensor_a',
    title: 'A 센서 기록',
    style: 'sheet',
    position: [-3.22, 0.772, -1.12],
    rotation: [-HALF_PI, 0, 1.75],
    size: [0.26, 0.34],
    where: '책상 위',
    blocks: [
      { type: 'text', text: '좌표(x, y)와 신호 세기(power)를 열별 리스트로 저장한 딕셔너리.' },
      {
        type: 'table',
        columns: ['x', 'y', 'power'],
        rows: SENSOR_A.sensor_a.x.map((x, i) => [x, SENSOR_A.sensor_a.y[i], SENSOR_A.sensor_a.power[i]]),
        maxHeight: true,
      },
    ],
    variables: { ...SENSOR_A },
  },
  {
    id: 'sensor_b',
    title: 'B 센서 출력물',
    style: 'sheet',
    position: [-2.4, 1.302, -3.17],
    rotation: [-HALF_PI, 0, -0.25],
    size: [0.28, 0.38],
    where: '북쪽 서류함 위',
    blocks: [
      { type: 'text', text: 'CSV 형식 문자열.' },
      { type: 'code', text: head(SENSOR_B.sensor_b, 30), scroll: true },
    ],
    variables: { ...SENSOR_B },
  },
  {
    id: 'sensor_c',
    title: 'C 센서 카드',
    style: 'card',
    position: [-3.12, 0.772, 0.32],
    rotation: [-HALF_PI, 0, 0.35],
    size: [0.26, 0.17],
    where: '책상 위',
    blocks: [
      { type: 'text', text: '"x;y;power" 문자열의 리스트. 고장 난 센서라 좌표를 10배로 기록했다.' },
      { type: 'code', text: SENSOR_C.sensor_c.join('\n'), scroll: true },
    ],
    variables: { ...SENSOR_C },
  },
  {
    id: 'signal_rules',
    title: '신호 해독 규칙',
    style: 'sheet',
    position: [2.0, 1.6, -3.462],
    rotation: [0, 0, -0.03],
    size: [0.32, 0.42],
    where: '북쪽 화이트보드',
    blocks: [
      {
        type: 'rule',
        items: ['A·B·C 기록을 열 x, y, power로 맞춰 하나로 합친다', 'C 기록의 x, y는 10으로 나눈다', 'power 0.6 이상만 진짜 신호, 나머지는 잡음'],
      },
      { type: 'big', text: '찍으면 보인다' },
    ],
  },

  // ───────── 분위기용 ─────────
  {
    id: 'duty',
    title: '관측소 당번표',
    style: 'sheet',
    position: [3.962, 1.5, 0.08],
    rotation: [0, -HALF_PI, 0.07],
    size: [0.28, 0.36],
    where: '동쪽 벽 코르크보드',
    blocks: [
      { type: 'table', columns: ['요일', '당번'], rows: [['월', '김기상'], ['화', '박구름'], ['수', '이소나기'], ['목', '최바람'], ['금', '정햇살']] },
      { type: 'text', text: '퇴근 전 서버 백업 잊지 말 것!' },
    ],
    decoy: true,
  },
  {
    id: 'vending',
    title: '자판기 고장 신고',
    style: 'sticky',
    position: [1.7, 1.68, 3.485],
    rotation: [0, Math.PI, -0.06],
    size: [0.22, 0.22],
    where: '남쪽 벽 금고 위',
    blocks: [{ type: 'text', text: '2층 자판기 동전 걸림. 매점 장부와는 상관없음!' }],
    decoy: true,
  },
];
