import { CHARTS } from './parts/charts';
import { FIRST } from './parts/first';
import { FLOW } from './parts/flow';
import { PANDAS } from './parts/pandas';
import type { Lesson, TutorialPart } from './types';

/** 튜토리얼 단계 목록. 이 순서대로 배우고, 연습 id는 모든 단계에서 겹치지 않아야 합니다. */
export const PARTS: TutorialPart[] = [
  {
    id: 'first',
    name: '첫걸음',
    title: 'Python 첫걸음',
    intro: ['출력, 변수, 문자열을 익혀요. Python을 처음 써 봐도 괜찮아요. 입문 코스의 첫 번째 자물쇠를 여는 데 필요한 내용이에요.'],
    packages: [],
    room: 'code-lab',
    groups: FIRST,
  },
  {
    id: 'flow',
    name: '조건·반복·자료',
    title: '조건, 반복, 자료 묶음',
    intro: ['조건에 따라 움직이고, 여러 값을 한꺼번에 다루는 법을 익혀요. 입문 코스의 나머지 자물쇠를 열 수 있고, pandas를 배우는 준비도 돼요.'],
    packages: [],
    room: 'code-lab',
    groups: FLOW,
  },
  {
    id: 'pandas',
    name: 'pandas',
    title: 'pandas로 표 다루기',
    intro: ['표를 읽고, 고르고, 정리하고, 묶어서 요약해요. `for`, 리스트, 딕셔너리, f-string을 안다면 바로 시작해도 돼요.'],
    packages: ['pandas', 'matplotlib'],
    room: 'data-lab',
    groups: PANDAS,
  },
  {
    id: 'charts',
    name: 'matplotlib',
    title: 'matplotlib으로 그래프 그리기',
    intro: ['분석한 결과를 그래프로 보여 줘요. 마지막에는 내 자료로 질문부터 결론까지 직접 만들어요.'],
    packages: ['pandas', 'matplotlib'],
    room: 'data-lab',
    groups: CHARTS,
  },
];

export const lessonsOf = (part: TutorialPart): Lesson[] => part.groups.flatMap((group) => group.lessons);

export const LESSONS: Lesson[] = PARTS.flatMap(lessonsOf);
