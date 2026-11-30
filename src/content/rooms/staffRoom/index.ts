import type { ContainerDef, PaperDef, PeriodDef, RoomDef } from '../../types';

const HALF_PI = Math.PI / 2;

/*
 * 교무실 (만드는 중)
 *
 * 공간만 먼저 만든 방입니다. 미션과 단서는 아직 임시이고, 시작 화면 코스 목록에도 나오지 않습니다.
 * 주소 끝에 ?room=staffroom 을 붙여 들어가 볼 수 있어요.
 *
 * 배치 (위에서 본 모습, 북쪽 = 출입문)
 *   책상 A  정보 선생님   서쪽, 서랍이 동쪽(방 가운데)을 봄. 미션 수첩 터미널이 있는 책상
 *   책상 B  1학년 부장    동쪽, 서랍이 서쪽을 봄
 *   책상 C  담임 선생님   남쪽, 서랍이 북쪽을 봄
 *   공용 수납장           남동쪽 벽, 양문형, 번호 자물쇠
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

const DEMO_MISSION = 'staff-demo';

/** 임시 차시. 미션을 만들면 바꿉니다. */
const PERIODS: PeriodDef[] = [
  {
    id: 'p1',
    label: '임시',
    title: '공간 미리보기',
    lockName: '교무실 문 자물쇠',
    lockColor: '#8a9096',
    missions: [
      {
        id: DEMO_MISSION,
        title: '(임시) 잠금 풀기 시험',
        topic: 'print',
        story: '공간 미리보기용 임시 미션입니다. 풀면 잠긴 서랍과 수납장이 모두 열리고 문도 열립니다.',
        task: ['`print("열려라")`를 실행하고 제출하세요.'],
        papers: [],
        clue: '종이가 필요 없는 미션입니다.',
        starter: 'print("열려라")\n',
        solution: 'print("열려라")',
        hints: ['그대로 제출하면 됩니다.'],
        digit: 0,
      },
    ],
  },
];

/** 군데군데 잠긴 칸. 여기 없는 칸은 잠기지 않은 빈 칸입니다. */
const CONTAINERS: ContainerDef[] = [
  { id: 'desk-a-1', unlockedBy: DEMO_MISSION, lockedMessage: '정보 선생님 책상 첫째 서랍: 열쇠로 잠겨 있다.' },
  { id: 'desk-b-2', unlockedBy: DEMO_MISSION, lockedMessage: '1학년 부장 책상 둘째 서랍: 잠겨 있다.' },
  { id: 'desk-c-1', unlockedBy: DEMO_MISSION, lockedMessage: '담임 선생님 책상 첫째 서랍: 잠겨 있다.' },
  { id: 'desk-c-3', unlockedBy: DEMO_MISSION, lockedMessage: '담임 선생님 책상 셋째 서랍: 잠겨 있다.' },
  {
    id: 'cabinet',
    unlockedBy: DEMO_MISSION,
    lockedMessage: '공용 수납장: 세 자리 번호 자물쇠가 걸려 있다.',
  },
];

/** 위치 확인용 임시 종이 (분위기용, 미션과 관계없음) */
const PAPERS: PaperDef[] = [
  {
    id: 'staff_sticky',
    title: '모니터 메모',
    style: 'sticky',
    position: [-2.622, 1.24, -0.65],
    rotation: [0, HALF_PI, 0.1],
    size: [0.14, 0.14],
    where: '정보 선생님 책상 모니터',
    blocks: [{ type: 'text', text: '퇴근 전에 서랍 잠그기!' }],
    decoy: true,
  },
  {
    id: 'staff_open_drawer',
    title: '보충수업 명단',
    style: 'sheet',
    inside: 'desk-a-2',
    position: [0, 0.003, 0.08],
    rotation: [-HALF_PI, 0, 0.1],
    size: [0.21, 0.28],
    where: '정보 선생님 책상 둘째 서랍',
    blocks: [{ type: 'text', text: '(임시 종이) 잠기지 않은 서랍 안 종이 위치 확인용' }],
    decoy: true,
  },
  {
    id: 'staff_locked_drawer',
    title: '열쇠 보관 메모',
    style: 'card',
    inside: 'desk-a-1',
    position: [0.02, 0.003, 0.08],
    rotation: [-HALF_PI, 0, -0.15],
    size: [0.18, 0.12],
    where: '정보 선생님 책상 첫째 서랍',
    blocks: [{ type: 'text', text: '(임시 종이) 잠긴 서랍 안 종이 위치 확인용' }],
    decoy: true,
  },
  {
    id: 'staff_cabinet',
    title: '수납장 속 문서',
    style: 'clipboard',
    inside: 'cabinet',
    position: [0.2, 0.9, 0.05],
    rotation: [-HALF_PI, 0, 0.05],
    size: [0.24, 0.32],
    where: '공용 수납장 2단 선반',
    blocks: [{ type: 'text', text: '(임시 종이) 수납장 안 종이 위치 확인용' }],
    decoy: true,
  },
];

export const STAFF_ROOM: RoomDef = {
  id: 'staffroom',
  title: '교무실',
  subtitle: '학교 교무실 방탈출 (만드는 중)',
  level: '준비 중',
  summary: '잠긴 서랍과 수납장에서 단서를 찾아 교무실을 탈출',
  theme: { wall: '#e4e0d4', lower: '#6b7f73', rug: '#556b5f', props: 'staffroom', terminal: 'STAFF ROOM PC' },
  downloadNote: '처음 시작할 때 Python(약 10MB)을 내려받습니다.',
  intro: [
    '방과 후, 성적 처리를 도와 드리러 교무실에 왔다. 잠깐 정신을 판 사이 선생님들은 모두 퇴근했고, 교무실 문은 밖에서 잠겨 버렸다.',
    '선생님 책상 서랍과 공용 수납장은 군데군데 잠겨 있다. 그 안에 교무실 문을 열 단서가 있을지도 모른다.',
    '(만드는 중인 방입니다. 지금은 공간만 둘러볼 수 있어요.)',
  ],
  periods: PERIODS,
  papers: PAPERS,
  containers: CONTAINERS,
  hidden: true,
};
