/**
 * 방탈출 콘텐츠 타입.
 * 새 방을 추가하려면 src/content/rooms/<방이름>/ 아래에 RoomDef를 만들고
 * src/content/rooms/index.ts의 ROOMS 목록에 추가하면 됩니다.
 */

/** Python 리터럴로 바꿀 수 있는 값 */
export type PyValue = number | string | boolean | null | PyValue[] | { [key: string]: PyValue };

export type Vec3 = [number, number, number];

export type PaperBlock =
  | { type: 'text'; text: string }
  | { type: 'rule'; items: string[] }
  | { type: 'table'; columns: string[]; rows: (string | number)[][]; maxHeight?: boolean }
  | { type: 'code'; text: string; scroll?: boolean }
  | { type: 'big'; text: string };

export type PaperStyle = 'sheet' | 'sticky' | 'card' | 'clipboard' | 'crumpled';

export interface PaperDef {
  id: string;
  /** 종이 제목 (3D 종이와 확대 화면에 표시) */
  title: string;
  style: PaperStyle;
  /** 3D 방 안의 위치/회전(라디안)/크기(m) */
  position: Vec3;
  rotation: Vec3;
  size?: [number, number];
  /** 사람이 읽는 위치 설명 (힌트에 사용) */
  where: string;
  blocks: PaperBlock[];
  /** 수집하면 Python에서 쓸 수 있게 되는 변수들 */
  variables?: Record<string, PyValue>;
  /** 문제와 관계없는 분위기용 종이 */
  decoy?: boolean;
  /**
   * 서랍·수납장 안에 든 종이면 그 칸의 id (ContainerDef.id).
   * 이때 position/rotation은 그 칸 안쪽 바닥 가운데를 기준으로 한 좌표이고,
   * 칸이 열려야 보이고 클릭할 수 있습니다.
   */
  inside?: string;
}

/**
 * 여닫을 수 있는 칸(책상 서랍, 수납장).
 * 칸의 위치와 모양은 방 배치(theme.props)가 정하고, 여기서는 이름과 잠금만 정합니다.
 * 목록에 없는 칸도 방에 있고, 잠기지 않은 빈 칸으로 열립니다.
 */
export interface ContainerDef {
  /** 배치에 정해진 칸 id. 교무실: desk-a-1~3, desk-b-1~3, desk-c-1~3 (1이 맨 위), cabinet */
  id: string;
  /** 마우스를 올리면 보이는 이름 */
  label?: string;
  /** 이 미션(목록이면 모두)을 풀면 잠금이 풀립니다. 없으면 처음부터 열려 있습니다. */
  unlockedBy?: string | string[];
  /** 잠긴 칸을 눌렀을 때 보이는 안내 */
  lockedMessage?: string;
}

export type Requirement =
  | { kind: 'node'; nodes: string[]; message: string }
  | { kind: 'call'; names: string[]; message: string }
  | { kind: 'def'; name: string; message: string };

export interface MissionDef {
  id: string;
  title: string;
  /** 배우는 문법 (배지) */
  topic: string;
  story: string;
  /** 해야 할 일. `백틱`은 코드로 표시됩니다. */
  task: string[];
  /** 출력 예시 형식 설명 (실제 정답 아님) */
  outputExample?: string;
  /** 반드시 수집해야 하는 종이 id */
  papers: string[];
  /** 종이를 못 찾았을 때 보여줄 위치 단서 */
  clue: string;
  starter: string;
  /** 정답 코드 — 숨은 데이터로 기대 출력을 계산할 때 사용 */
  solution: string;
  /** 제출할 때만 학생 코드 뒤에 덧붙여 실행하는 검사 코드 */
  harness?: string;
  /** 값을 바꾼 숨은 시험 데이터. 같은 변수 이름을 덮어씁니다. */
  hiddenVariants?: Record<string, PyValue>[];
  requires?: Requirement[];
  hints: string[];
  /** 해결하면 자물쇠에 켜지는 숫자 */
  digit: number;
  /** 해결했을 때 방에 생기는 효과 */
  effect?: 'power';
}

export interface PeriodDef {
  id: string;
  /** 예: '1차시' */
  label: string;
  title: string;
  lockName: string;
  lockColor: string;
  missions: MissionDef[];
}

/** 방 분위기 (벽·바닥 색, 소품 세트) */
export interface RoomTheme {
  wall: string;
  lower: string;
  rug: string;
  props: 'lab' | 'observatory' | 'staffroom';
  /** 책상 위 터미널 화면 제목 */
  terminal: string;
}

export interface RoomDef {
  id: string;
  title: string;
  subtitle: string;
  /** 방 선택 화면에 보이는 수준 (예: 입문, 심화) */
  level: string;
  /** 방 선택 화면 한 줄 설명 */
  summary: string;
  theme: RoomTheme;
  /** 방에 들어갈 때 미리 내려받을 Python 패키지 */
  packages?: string[];
  /** true면 편집기에서 Jedi 자동완성(메서드·열 이름 후보)을 씁니다. 아니면 키워드·내장 함수만. */
  smartCompletion?: boolean;
  /** 시작 화면에 보이는 다운로드 안내 */
  downloadNote: string;
  intro: string[];
  periods: PeriodDef[];
  papers: PaperDef[];
  /** 서랍·수납장의 이름과 잠금 */
  containers?: ContainerDef[];
  /** 문을 클릭했을 때 안내 앞부분 (기본: '문이 잠겨 있다') */
  doorMessage?: string;
  /**
   * 마지막 자물쇠를 열었을 때 이 칸을 먼저 열고 안내를 보여 준 뒤 문이 열립니다.
   * 교무실처럼 자물쇠가 문이 아니라 보관함에 걸린 방에서 씁니다.
   */
  finale?: { container: string; message: string };
  /** true면 시작 화면 코스 목록에 보이지 않습니다 (?room=<id>로만 들어감). 만드는 중인 방에 씁니다. */
  hidden?: boolean;
}
