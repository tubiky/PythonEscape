import type { PyValue, Requirement } from '../content/types';

export type Block =
  | { type: 'text'; text: string }
  | { type: 'note'; text: string }
  | { type: 'table'; columns: string[]; rows: string[][] }
  /** 학생이 고쳐 가며 실행해 보는 예제 */
  | { type: 'try'; code: string; variables?: Record<string, PyValue> }
  /** 글자 번호를 눌러 보는 그림 */
  | { type: 'cells'; mode: 'index' | 'slice'; name: string; text: string };

export interface Exercise {
  /** 할 일 목록 앞에 놓는 설명 */
  lead?: string;
  task: string[];
  /** 미리 준비된 변수 (게임에서 종이를 수집했을 때와 같음) */
  variables?: Record<string, PyValue>;
  /** 예상 출력. 그래프만 그리는 연습은 빈 문자열 */
  expected: string;
  /** true면 출력과 함께 그래프의 구조·데이터도 채점하고, 목표 그래프를 볼 수 있습니다. */
  chart?: boolean;
  /** true면 정답과 비교하지 않고, 자기 자료로 만든 표·그래프·결론을 갖췄는지만 봅니다. */
  free?: boolean;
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
  /** 제목 위 작은 글씨 (예: 준비하는 게임 미션) */
  mission: string;
  title: string;
  ready: string;
  lessons: Lesson[];
}

/** 튜토리얼의 한 단계. 주소의 ?part=<id>로 고릅니다. */
export interface TutorialPart {
  id: string;
  /** 단계 고르기 버튼에 보이는 짧은 이름 */
  name: string;
  title: string;
  intro: string[];
  /** 미리 내려받을 Python 패키지 */
  packages: string[];
  /** 이 단계를 마치면 도전할 게임 코스 */
  room: string;
  groups: LessonGroup[];
}
