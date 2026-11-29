import type { RoomDef } from '../../types';
import { PERIODS } from './missions';
import { PAPERS } from './papers';

export const CODE_LAB: RoomDef = {
  id: 'code-lab',
  title: '코드 연구소 B-3 기록실',
  subtitle: 'Python 기초 문법 방탈출',
  level: '입문',
  summary: 'print, 변수, 조건문, 반복문, 리스트, 딕셔너리, 함수',
  theme: { wall: '#cfc6b3', lower: '#3f5149', rug: '#5a2b2b', props: 'lab', terminal: 'CODE LAB TERMINAL v3.14' },
  downloadNote: '처음 시작할 때 Python(약 10MB)을 내려받습니다.',
  intro: [
    '자료를 정리하다 깜빡 잠이 들었다. 눈을 떠 보니 밤 11시, 기록실 문이 자동 보안 장치로 잠겨 있다.',
    '문에는 청동·은·금 세 개의 자물쇠. 방 곳곳에 흩어진 종이와 책상 위 터미널이 유일한 단서다.',
    '종이를 찾아 수집하고, Python 코드로 문제를 풀어 자물쇠를 모두 열어라!',
  ],
  periods: PERIODS,
  papers: PAPERS,
};
