import type { ContainerDef, RoomDef } from '../../types';
import { PERIODS } from './missions';
import { PAPERS } from './papers';

/*
 * 교무실: 곽민주 선생님의 과학 퀴즈
 *
 * 공구 보관함에 과목별 자물쇠 4개(물리·화학·생명과학·지구과학)가 걸려 있고,
 * 과목 하나를 다 풀 때마다 다음 과목 퀴즈 카드가 든 서랍이 열립니다.
 * 자물쇠를 모두 열면 보관함의 공구로 잠긴 문을 부수고 탈출합니다.
 *
 * 배치 (위에서 본 모습, 북쪽 = 출입문)
 *   책상 A  정보 선생님   서쪽, 서랍이 동쪽(방 가운데)을 봄. 미션 수첩 터미널이 있는 책상
 *   책상 B  곽민주 선생님 동쪽, 서랍이 서쪽을 봄 (과학 선생님)
 *   책상 C  담임 선생님   남쪽, 서랍이 북쪽을 봄
 *   공구 보관함           남동쪽 벽, 양문형, 과목별 자물쇠 4개
 *
 * 칸 id: desk-a-1 ~ desk-a-3, desk-b-1 ~ desk-b-3, desk-c-1 ~ desk-c-3 (1이 맨 위 서랍), cabinet
 *
 * 칸 안 종이의 좌표 (inside를 쓴 종이)
 *   서랍:   서랍 속 서류 더미 윗면 가운데가 [0,0,0]. x는 좌우(±0.17), z는 앞쪽이 +(±0.24).
 *           앞쪽(z +0.08쯤)에 두어야 책상 상판에 가리지 않아요.
 *           바닥에 눕힐 때 rotation [-π/2, 0, 살짝 돌림]
 *   수납장: 칸 바닥 가운데가 [0,0,0]. 선반 높이 y = 0.44(1단), 0.89(2단), 1.34(3단).
 *           x는 좌우(±0.45), z는 앞쪽이 +(±0.2)
 */

const PHYSICS = ['fall', 'accel'];
const CHEMISTRY = ['mole', 'ph'];
const BIOLOGY = ['dna', 'mendel'];
const EARTH = ['quake', 'stars'];

/** 잠긴 칸. 여기 없는 칸은 잠기지 않은 칸입니다. */
const CONTAINERS: ContainerDef[] = [
  {
    id: 'desk-b-1',
    unlockedBy: PHYSICS,
    lockedMessage: '곽민주 선생님 책상 첫째 서랍: 잠겨 있다. "물리 퀴즈를 다 푼 학생만 열 수 있음"이라는 쪽지가 붙어 있다.',
  },
  {
    id: 'desk-a-1',
    unlockedBy: CHEMISTRY,
    lockedMessage: '정보 선생님 책상 첫째 서랍: 잠겨 있다. 곽 선생님 글씨로 "화학 퀴즈 다음!"이라고 적혀 있다.',
  },
  {
    id: 'desk-c-1',
    unlockedBy: BIOLOGY,
    lockedMessage: '담임 선생님 책상 첫째 서랍: 잠겨 있다. "생명과학까지 풀었니?"라는 메모가 붙어 있다.',
  },
  {
    id: 'cabinet',
    label: '공구 보관함',
    unlockedBy: [...PHYSICS, ...CHEMISTRY, ...BIOLOGY, ...EARTH],
    lockedMessage: '공구 보관함: 빨강·파랑·초록·노랑 자물쇠 4개가 걸려 있다. 미션 수첩에서 퀴즈를 풀어 숫자를 맞춰야 한다.',
  },
];

export const STAFF_ROOM: RoomDef = {
  id: 'staffroom',
  title: '교무실',
  subtitle: '곽민주 선생님의 과학 퀴즈 방탈출',
  level: '응용',
  summary: '물리·화학·생명과학·지구과학 퀴즈를 Python으로. 조건문, 반복문, 딕셔너리, 함수, 정렬',
  theme: { wall: '#e4e0d4', lower: '#6b7f73', rug: '#556b5f', props: 'staffroom', terminal: 'STAFF ROOM PC' },
  downloadNote: '처음 시작할 때 Python(약 10MB)을 내려받습니다.',
  intro: [
    '방과 후 교무실에서 일을 돕다가 깜빡 잠이 들었다. 눈을 떠 보니 불 꺼진 복도, 경비 아저씨가 교무실 문을 밖에서 잠그고 가 버렸다.',
    '문을 부수려면 공구가 필요하다. 학교의 맥가이버, 곽민주 과학 선생님의 공구 보관함에는 빠루와 망치가 있지만, 위험하다며 자물쇠 4개로 잠가 두셨다.',
    '자물쇠 번호는 선생님이 남긴 물리·화학·생명과학·지구과학 퀴즈의 답. Python으로 퀴즈를 풀어 보관함을 열고 교무실을 탈출하라!',
  ],
  doorMessage: '교무실 문이 밖에서 잠겨 있다. 공구 보관함의 공구로 부숴야 한다',
  finale: { container: 'cabinet', message: '공구 보관함이 열렸다! 빠루와 망치를 꺼내 문을 부순다!' },
  periods: PERIODS,
  papers: PAPERS,
  containers: CONTAINERS,
};
