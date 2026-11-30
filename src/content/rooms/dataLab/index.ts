import type { RoomDef } from '../../types';
import { PERIODS } from './missions';
import { PAPERS } from './papers';

export const DATA_LAB: RoomDef = {
  id: 'data-lab',
  title: '하늘마루 기상 관측소',
  subtitle: 'pandas · matplotlib 데이터 분석 방탈출',
  level: '심화',
  summary: 'pandas 데이터 처리와 matplotlib 시각화. 스타터 코드 없이 직접 작성',
  theme: { wall: '#bfc9cf', lower: '#2f4858', rug: '#29465b', props: 'observatory', terminal: 'OBSERVATORY DATA v2.6' },
  packages: ['pandas', 'matplotlib'],
  smartCompletion: true,
  downloadNote: '처음 시작할 때 Python과 pandas·matplotlib(약 30MB)을 내려받습니다. 다음부터는 브라우저에 저장된 파일을 써서 빨라요.',
  intro: [
    '태풍이 지나간 밤, 하늘마루 기상 관측소에 정전이 났다. 자동 보안 장치가 작동해 출입문이 잠겨 버렸다.',
    '문에는 구름·비·번개 세 개의 자물쇠. 관측 일지, 매점 장부, 센서 기록이 방 곳곳에 흩어져 있다.',
    '이번에는 도와줄 코드 조각이 없다. pandas와 matplotlib으로 데이터를 직접 분석해 탈출하라!',
  ],
  periods: PERIODS,
  papers: PAPERS,
};
