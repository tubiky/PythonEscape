import * as THREE from 'three';
import { box, std } from './mesh';
import { clockTexture, corkTexture, namePlateTexture } from './textures';

/**
 * 교무실 배치: 선생님 책상 3개(서랍 3칸씩)와 공용 수납장.
 *
 * 위에서 본 모습 (북쪽 = 출입문)
 *
 *            [서류함]   [ 문 ]   [학사일정 보드]
 *   [책장]                                    [복사기]
 *   [책상 A ▶]        (플레이어)        [◀ 책상 B]   [게시판]
 *                    [▲ 책상 C]      [공용 수납장 ▲]
 *
 * 책상 서랍은 방 가운데(플레이어)를 보고 있어서 그 자리에서 열어 볼 수 있습니다.
 */

/** 여닫을 수 있는 칸 하나 */
export interface ContainerSlot {
  id: string;
  kind: 'drawer' | 'cabinet';
  /** 콘텐츠에서 이름을 안 정했을 때 쓰는 이름 */
  defaultLabel: string;
  /** 칸 안 기준점 (서랍: 서류 더미 윗면 가운데, 수납장: 바닥 가운데). 안에 든 종이를 여기에 붙입니다 (x: 좌우, y: 위, z: 앞쪽). */
  interior: THREE.Object3D;
  /** 클릭 영역 */
  hits: THREE.Object3D[];
  /** 열린 정도 0(닫힘)~1(열림)을 모양에 반영 */
  apply(t: number): void;
  /** 잠금 장치(열쇠 구멍, 자물쇠)를 보일지 */
  setLockable(lockable: boolean): void;
  /** 잠금이 풀리면 자물쇠를 치우는 등 모양 변화 */
  setLocked(locked: boolean): void;
}

export interface StaffroomBuild {
  slots: ContainerSlot[];
  /** 미션 수첩을 여는 모니터 화면 */
  terminal: THREE.Object3D[];
  /** 천장 형광등 (전원 상태에 따라 밝기가 바뀜) */
  lightPanels: THREE.Mesh[];
  /** 과목 자물쇠를 거는 곳 (보관함 앞면, 문 사이 이음매). 자물쇠는 이 물체의 자식으로 붙입니다. */
  lockMount: THREE.Object3D;
  /** 자물쇠 i번을 거는 높이와 앞쪽 위치 (lockMount 기준) */
  lockPosition(index: number, total: number): THREE.Vector3;
}

interface DeskSpec {
  key: 'a' | 'b' | 'c';
  name: string;
  /** 책상 가운데 바닥 위치 */
  x: number;
  z: number;
  /** 서랍 쪽(앉는 쪽)이 바라보는 방향 */
  rotY: number;
  /** 서랍장이 붙는 쪽 (책상 기준 오른쪽 +1, 왼쪽 -1). 플레이어 쪽에 두어 의자에 가리지 않게 합니다. */
  side: 1 | -1;
  terminal?: boolean;
}

const DESKS: DeskSpec[] = [
  { key: 'a', name: '정보 선생님', x: -2.45, z: -0.4, rotY: Math.PI / 2, side: -1, terminal: true },
  { key: 'b', name: '곽민주 선생님', x: 2.45, z: -0.4, rotY: -Math.PI / 2, side: 1 },
  { key: 'c', name: '담임 선생님', x: -0.9, z: 2.55, rotY: Math.PI, side: -1 },
];

const DRAWER_NAMES = ['첫째', '둘째', '셋째'];

const DESK = { w: 1.4, d: 0.7, top: 0.74 };
const PED = { w: 0.42, d: 0.6, x: 0.44 };
/** 아래에서부터 서랍 [바닥 높이, 높이] */
const DRAWERS: [number, number][] = [
  [0.47, 0.17],
  [0.26, 0.2],
  [0.05, 0.2],
];
const DRAWER_TRAVEL = 0.46;

export function buildStaffroom(
  scene: THREE.Scene,
  screenTexture: THREE.Texture,
  terminalLabel: string,
  cabinetSign: string,
  halfX: number,
  halfZ: number,
  height: number,
): StaffroomBuild {
  const slots: ContainerSlot[] = [];
  const terminal: THREE.Object3D[] = [];

  for (const spec of DESKS) {
    const desk = buildDesk(spec, slots, terminal, screenTexture, terminalLabel);
    scene.add(desk);
  }
  const cabinet = buildCabinet(slots, cabinetSign, 2.25, halfZ - 0.25);
  scene.add(cabinet);
  buildWallDecor(scene, halfX, halfZ);
  const lightPanels = buildLights(scene, height);
  return {
    slots,
    terminal,
    lightPanels,
    lockMount: cabinet,
    // 문 이음매를 따라 위에서 아래로
    lockPosition: (index, total) => new THREE.Vector3(0, 1.45 - index * (total > 3 ? 0.22 : 0.28), CABINET.d / 2 + 0.07),
  };
}

/* ───────────── 책상 ───────────── */

function buildDesk(spec: DeskSpec, slots: ContainerSlot[], terminal: THREE.Object3D[], screenTexture: THREE.Texture, terminalLabel: string): THREE.Group {
  const g = new THREE.Group();
  g.position.set(spec.x, 0, spec.z);
  g.rotation.y = spec.rotY;

  const top = std('#d8d2c4', 0.55);
  const edge = std('#8b7a62', 0.6);
  const frame = std('#9aa0a6', 0.45, 0.5);
  const partition = std('#5d7d6e', 0.95);

  // 상판, 다리 쪽 판, 칸막이
  g.add(box(DESK.w, 0.04, DESK.d, top, 0, DESK.top, 0));
  g.add(box(DESK.w, 0.03, 0.02, edge, 0, DESK.top, DESK.d / 2));
  g.add(box(0.03, DESK.top - 0.02, DESK.d - 0.06, frame, -spec.side * (DESK.w / 2 - 0.03), (DESK.top - 0.02) / 2, 0));
  g.add(box(DESK.w - 0.06, 0.4, 0.02, frame, 0, 0.45, -DESK.d / 2 + 0.04));
  g.add(box(DESK.w + 0.04, 0.38, 0.04, partition, 0, DESK.top + 0.21, -DESK.d / 2 - 0.02));
  g.add(box(DESK.w + 0.06, 0.03, 0.06, frame, 0, DESK.top + 0.41, -DESK.d / 2 - 0.02));

  // 서랍장 몸체 (앞면은 뚫어 두고 서랍이 채움)
  const ped = std('#b9bcbf', 0.5, 0.35);
  const px = PED.x * spec.side;
  const s = spec.side;
  const pz = DESK.d / 2 - PED.d / 2 - 0.02;
  g.add(box(0.015, DESK.top - 0.05, PED.d, ped, px - PED.w / 2, (DESK.top - 0.05) / 2 + 0.03, pz));
  g.add(box(0.015, DESK.top - 0.05, PED.d, ped, px + PED.w / 2, (DESK.top - 0.05) / 2 + 0.03, pz));
  g.add(box(PED.w, 0.015, PED.d, ped, px, 0.035, pz));
  g.add(box(PED.w, DESK.top - 0.05, 0.015, ped, px, (DESK.top - 0.05) / 2 + 0.03, pz - PED.d / 2));
  g.add(box(PED.w, 0.03, PED.d, ped, px, 0.015, pz));

  DRAWERS.forEach(([y, h], i) => {
    const slot = makeDrawer(`desk-${spec.key}-${i + 1}`, `${spec.name} 책상 ${DRAWER_NAMES[i]} 서랍`, PED.w - 0.02, h - 0.012, PED.d - 0.04);
    slot.group.position.set(px, y, pz + 0.01);
    g.add(slot.group);
    slots.push(slot.slot);
  });

  // 의자 (서랍 반대쪽)
  const chairMat = std('#2f3b4a', 0.75);
  const dark = std('#2b2622', 0.6);
  const cx = -0.22 * s;
  const cz = DESK.d / 2 + 0.4;
  g.add(box(0.46, 0.06, 0.46, chairMat, cx, 0.47, cz));
  g.add(box(0.44, 0.52, 0.05, chairMat, cx, 0.8, cz + 0.22));
  g.add(box(0.04, 0.42, 0.04, dark, cx, 0.24, cz));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 5), dark);
  base.position.set(cx, 0.03, cz);
  g.add(base);

  // 명패
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.025), std('#1f2a36', 0.4));
  plate.position.set(-0.45 * s, DESK.top + 0.055, DESK.d / 2 - 0.08);
  plate.rotation.x = -0.35;
  g.add(plate);
  const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.062), std('#ffffff', 0.5, 0, { map: namePlateTexture(spec.name) }));
  plateFace.position.set(0, 0, 0.0131);
  plate.add(plateFace);

  // 모니터
  const plastic = std(spec.terminal ? '#2a2d31' : '#3a3d42', 0.45);
  g.add(box(0.24, 0.015, 0.18, plastic, 0.0, DESK.top + 0.03, -0.18));
  g.add(box(0.05, 0.18, 0.04, plastic, 0.0, DESK.top + 0.12, -0.22));
  const monitor = box(0.62, 0.4, 0.04, plastic, 0.0, DESK.top + 0.4, -0.2);
  g.add(monitor);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.34),
    spec.terminal
      ? new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false })
      : std('#0b0d10', 0.25, 0.2),
  );
  screen.position.set(0.0, DESK.top + 0.4, -0.179);
  g.add(screen);
  if (spec.terminal) {
    const interact = { kind: 'terminal', label: terminalLabel };
    screen.userData.interact = interact;
    monitor.userData.interact = interact;
    terminal.push(screen, monitor);
    const glow = new THREE.PointLight('#5dffa6', 0.9, 2.4, 2);
    glow.position.set(0, DESK.top + 0.4, 0.15);
    g.add(glow);
  }
  // 키보드
  g.add(box(0.44, 0.02, 0.15, std('#d9d6cf', 0.6), 0.0, DESK.top + 0.03, 0.12));

  // 책상 위 소품: 책꽂이, 출석부 더미, 머그컵, 펜꽂이
  const bookColors = ['#a33b2f', '#2f5c86', '#d8b13a', '#3f7a4c', '#6c4f8a', '#c7c2b5'];
  let bx = s > 0 ? -0.66 : 0.4;
  bookColors.forEach((color, i) => {
    const w = 0.035 + (i % 3) * 0.01;
    const h = 0.22 + ((i * 7) % 5) * 0.015;
    g.add(box(w, h, 0.17, std(color, 0.7), bx + w / 2, DESK.top + 0.02 + h / 2, -0.2));
    bx += w + 0.004;
  });
  for (let i = 0; i < 3; i += 1) {
    const b = box(0.22, 0.025, 0.3, std(['#2c5b8a', '#8a2c2c', '#2c7a5a'][i], 0.7), 0.45 * s, DESK.top + 0.035 + i * 0.026, 0.02);
    b.rotation.y = (i - 1) * 0.08;
    g.add(b);
  }
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 18), std(spec.key === 'a' ? '#f0ece2' : spec.key === 'b' ? '#2f5c86' : '#a33b2f', 0.4));
  mug.position.set(0.32 * s, DESK.top + 0.07, 0.2);
  mug.castShadow = true;
  g.add(mug);
  const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.11, 14), std('#4a4e54', 0.5, 0.3));
  holder.position.set(-0.35 * s, DESK.top + 0.075, -0.15);
  g.add(holder);
  for (let i = 0; i < 3; i += 1) {
    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 6), std(['#1c3faa', '#c0392b', '#222222'][i], 0.4));
    pen.position.set(-0.35 * s + (i - 1) * 0.012, DESK.top + 0.13, -0.15 + (i % 2) * 0.01);
    pen.rotation.z = (i - 1) * 0.15;
    g.add(pen);
  }
  return g;
}

function makeDrawer(id: string, label: string, w: number, h: number, d: number): { group: THREE.Group; slot: ContainerSlot } {
  // group = 서랍장 안의 서랍 자리 (앞면 바닥 가운데 기준), slide = 앞으로 나오는 서랍
  const group = new THREE.Group();
  const slide = new THREE.Group();
  group.add(slide);

  const metal = std('#c9ccce', 0.45, 0.35);
  const inner = std('#8d9195', 0.7, 0.2);
  const front = box(w, h, 0.02, metal, 0, h / 2, d / 2);
  slide.add(front);
  // 안쪽 통 (위가 뚫린 상자)
  const wall = 0.008;
  const ih = h * 0.8;
  slide.add(box(w - 0.02, wall, d - 0.02, inner, 0, 0.012, 0));
  slide.add(box(wall, ih, d - 0.02, inner, -w / 2 + 0.012, ih / 2 + 0.01, 0));
  slide.add(box(wall, ih, d - 0.02, inner, w / 2 - 0.012, ih / 2 + 0.01, 0));
  slide.add(box(w - 0.02, ih, wall, inner, 0, ih / 2 + 0.01, -d / 2 + 0.01));

  // 손잡이 (가로 막대)
  const handleMat = std('#5a5f64', 0.35, 0.8);
  slide.add(box(0.16, 0.018, 0.022, handleMat, 0, h * 0.62, d / 2 + 0.02));
  // 열쇠 구멍 (잠글 수 있는 서랍에만)
  const lockMark = new THREE.Group();
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 16), std('#c49a4a', 0.3, 0.9));
  cyl.rotation.x = Math.PI / 2;
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.014, 0.002), std('#111111', 0.6));
  slot.position.z = 0.007;
  lockMark.add(cyl, slot);
  lockMark.position.set(w / 2 - 0.045, h * 0.62, d / 2 + 0.014);
  lockMark.visible = false;
  slide.add(lockMark);

  // 서랍 속 서류 더미. 단서 종이는 그 위에 올려 두어야 앞판에 가리지 않고 보입니다.
  const fillH = ih * 0.6;
  const fill = box(w - 0.05, fillH, d - 0.08, std('#e9e4d6', 0.85), 0, 0.016 + fillH / 2, -0.01);
  slide.add(fill);
  const interior = new THREE.Object3D();
  interior.position.set(0, 0.018 + fillH, 0);
  slide.add(interior);

  return {
    group,
    slot: {
      id,
      kind: 'drawer',
      defaultLabel: label,
      interior,
      hits: [front],
      apply: (t) => {
        slide.position.z = easeOut(t) * DRAWER_TRAVEL;
      },
      setLockable: (lockable) => {
        lockMark.visible = lockable;
      },
      setLocked: () => undefined,
    },
  };
}

/* ───────────── 공용 수납장 ───────────── */

const CABINET = { w: 1.0, h: 1.85, d: 0.45 };

function buildCabinet(slots: ContainerSlot[], sign: string, x: number, z: number): THREE.Group {
  const W = CABINET.w;
  const H = CABINET.h;
  const D = CABINET.d;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = Math.PI; // 앞면이 북쪽(방 가운데)을 봄

  const body = std('#c3c8c2', 0.5, 0.35);
  const inner = std('#9ea49e', 0.7, 0.25);
  const t = 0.02;
  g.add(box(t, H, D, body, -W / 2 + t / 2, H / 2, 0));
  g.add(box(t, H, D, body, W / 2 - t / 2, H / 2, 0));
  g.add(box(W, t, D, body, 0, H - t / 2, 0));
  g.add(box(W, 0.06, D, body, 0, 0.03, 0));
  g.add(box(W, H, t, inner, 0, H / 2, -D / 2 + t / 2));
  const shelfYs = [0.5, 0.95, 1.4];
  for (const y of shelfYs) g.add(box(W - 2 * t, 0.015, D - t, inner, 0, y, 0.005));

  // 안쪽 소품: 바인더, 상자, 시험지 묶음
  const binderColors = ['#2c5b8a', '#8a2c2c', '#2c7a5a', '#d8b13a', '#2c5b8a'];
  binderColors.forEach((c, i) => {
    g.add(box(0.06, 0.3, 0.28, std(c, 0.7), -0.4 + i * 0.07, 1.4 + 0.16, -0.05));
  });
  // 맨 아래 칸: 빨간 공구 상자, 망치, 빠루
  const red = std('#b3342b', 0.45, 0.3);
  g.add(box(0.42, 0.2, 0.24, red, 0.2, 0.06 + 0.1, -0.04));
  g.add(box(0.3, 0.03, 0.03, std('#2b2b2b', 0.5), 0.2, 0.06 + 0.23, -0.04));
  const steelTool = std('#8a9096', 0.35, 0.85);
  const handleWood = std('#9a6a3a', 0.6);
  const hammer = new THREE.Group();
  hammer.add(box(0.03, 0.32, 0.03, handleWood, 0, 0.16, 0));
  hammer.add(box(0.13, 0.045, 0.045, steelTool, 0, 0.33, 0));
  hammer.position.set(-0.32, 0.06, -0.05);
  hammer.rotation.z = 0.25;
  g.add(hammer);
  const crowbar = new THREE.Group();
  crowbar.add(box(0.022, 0.75, 0.022, std('#b3342b', 0.4, 0.6), 0, 0.375, 0));
  crowbar.add(box(0.07, 0.022, 0.022, std('#b3342b', 0.4, 0.6), 0.03, 0.755, 0));
  crowbar.position.set(-0.12, 0.06, -0.15);
  crowbar.rotation.z = -0.12;
  g.add(crowbar);
  g.add(box(0.3, 0.06, 0.22, std('#f2efe6', 0.8), -0.25, 0.95 + 0.04, -0.03));
  g.add(box(0.3, 0.05, 0.22, std('#e9e4d6', 0.8), -0.25, 0.95 + 0.095, -0.03));

  // 양쪽 여닫이문 (바깥쪽 경첩)
  const doorMat = std('#cfd4ce', 0.45, 0.35);
  const doorW = W / 2 - 0.01;
  const leftPivot = new THREE.Group();
  leftPivot.position.set(-W / 2, 0, D / 2);
  const leftDoor = box(doorW, H - 0.1, 0.02, doorMat, doorW / 2, H / 2 + 0.02, 0.01);
  leftPivot.add(leftDoor);
  const rightPivot = new THREE.Group();
  rightPivot.position.set(W / 2, 0, D / 2);
  const rightDoor = box(doorW, H - 0.1, 0.02, doorMat, -doorW / 2, H / 2 + 0.02, 0.01);
  rightPivot.add(rightDoor);
  g.add(leftPivot, rightPivot);

  // 손잡이와 통풍구 무늬
  const handleMat = std('#5a5f64', 0.35, 0.8);
  leftPivot.add(box(0.025, 0.2, 0.025, handleMat, doorW - 0.05, 1.0, 0.035));
  rightPivot.add(box(0.025, 0.2, 0.025, handleMat, -doorW + 0.05, 1.0, 0.035));
  for (let i = 0; i < 5; i += 1) {
    leftPivot.add(box(0.28, 0.012, 0.004, inner, doorW / 2, 1.55 + i * 0.035, 0.022));
    rightPivot.add(box(0.28, 0.012, 0.004, inner, -doorW / 2, 1.55 + i * 0.035, 0.022));
  }
  // 이름표
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.075), std('#ffffff', 0.5, 0, { map: namePlateTexture(sign) }));
  label.position.set(-doorW / 2, 1.68, 0.021);
  rightPivot.add(label);

  // 잠금 바: 문 가장자리에 세로 철판과 고리. 과목 자물쇠(RoomScene이 lockMount에 검)가 여기에 걸립니다.
  const steel = std('#8a9096', 0.35, 0.85);
  const barL = new THREE.Group();
  const barR = new THREE.Group();
  barL.add(box(0.035, 0.95, 0.012, steel, doorW - 0.02, 1.12, 0.03));
  barR.add(box(0.035, 0.95, 0.012, steel, -doorW + 0.02, 1.12, 0.03));
  for (let i = 0; i < 4; i += 1) {
    const y = 1.45 - i * 0.22 + 0.11;
    barL.add(box(0.05, 0.03, 0.03, steel, doorW - 0.01, y, 0.05));
    barR.add(box(0.05, 0.03, 0.03, steel, -doorW + 0.01, y, 0.05));
  }
  barL.visible = false;
  barR.visible = false;
  leftPivot.add(barL);
  rightPivot.add(barR);

  const interior = new THREE.Object3D();
  interior.position.set(0, 0.06, 0);
  g.add(interior);

  slots.push({
    id: 'cabinet',
    kind: 'cabinet',
    defaultLabel: sign,
    interior,
    hits: [leftDoor, rightDoor],
    apply: (t) => {
      const a = easeInOut(t) * 2.2;
      leftPivot.rotation.y = -a;
      rightPivot.rotation.y = a;
    },
    setLockable: (lockable) => {
      barL.visible = lockable;
      barR.visible = lockable;
    },
    setLocked: () => undefined,
  });
  return g;
}

/* ───────────── 벽 장식, 조명 ───────────── */

function buildWallDecor(scene: THREE.Scene, halfX: number, halfZ: number): void {
  // 서쪽 벽: 바인더 책장, 시계
  const wood = std('#8a6a4a', 0.6);
  const sx = -halfX + 0.2;
  const sz = 2.1;
  scene.add(box(0.36, 1.8, 0.03, wood, sx, 0.9, sz - 0.6));
  scene.add(box(0.36, 1.8, 0.03, wood, sx, 0.9, sz + 0.6));
  scene.add(box(0.02, 1.8, 1.2, std('#6d5238', 0.7), -halfX + 0.02, 0.9, sz));
  const binderColors = ['#2c5b8a', '#8a2c2c', '#2c7a5a', '#d8b13a', '#6c4f8a', '#c7c2b5', '#2c5b8a', '#3f7a4c'];
  for (const [row, y] of [0.05, 0.62, 1.2, 1.78].entries()) {
    scene.add(box(0.36, 0.025, 1.2, wood, sx, y, sz));
    if (row === 3) continue;
    let z = sz - 0.55;
    let i = row * 3;
    while (z < sz + 0.5) {
      const w = 0.07;
      const h = 0.3 + ((i * 5) % 4) * 0.03;
      scene.add(box(0.28, h, w, std(binderColors[i % binderColors.length], 0.7), sx, y + 0.015 + h / 2, z + w / 2));
      z += w + 0.012;
      i += 1;
    }
  }
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.2, 40), std('#ffffff', 0.5, 0, { map: clockTexture() }));
  clock.position.set(-halfX + 0.01, 2.3, -0.4);
  clock.rotation.y = Math.PI / 2;
  scene.add(clock);

  // 동쪽 벽: 게시판
  const frame = std('#4a3424', 0.6);
  scene.add(box(0.03, 1.0, 1.6, frame, halfX - 0.015, 1.65, 1.4));
  const cork = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), std('#ffffff', 0.95, 0, { map: corkTexture() }));
  cork.position.set(halfX - 0.032, 1.65, 1.4);
  cork.rotation.y = -Math.PI / 2;
  scene.add(cork);
  const notes = ['#f6d860', '#bfe3f0', '#f7c6c6'];
  notes.forEach((c, i) => {
    const n = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.28), std(c, 0.85));
    n.position.set(halfX - 0.035, 1.75 - (i % 2) * 0.3, 0.85 + i * 0.27);
    n.rotation.set(0, -Math.PI / 2, (i % 2 ? 1 : -1) * 0.05);
    scene.add(n);
  });

  // 북동쪽 구석: 복사기
  const copier = std('#e4e2dc', 0.5);
  const cx = halfX - 0.45;
  const cz = -halfZ + 0.5;
  scene.add(box(0.6, 0.9, 0.6, copier, cx, 0.45, cz));
  scene.add(box(0.62, 0.12, 0.62, std('#cfccc4', 0.5), cx, 0.96, cz));
  scene.add(box(0.3, 0.02, 0.2, std('#3a3d42', 0.4), cx - 0.1, 1.03, cz + 0.18));
  for (let i = 0; i < 3; i += 1) scene.add(box(0.5, 0.012, 0.5, std('#b9b6ae', 0.5), cx, 0.25 + i * 0.18, cz + 0.301));
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.008, 10), new THREE.MeshBasicMaterial({ color: '#3cff8a' }));
  led.rotation.x = -Math.PI / 2;
  led.position.set(cx + 0.1, 1.031, cz + 0.2);
  scene.add(led);

  // 정수기 (책상 C 옆)
  const water = std('#eef1f3', 0.4);
  scene.add(box(0.32, 1.1, 0.32, water, 0.55, 0.55, halfZ - 0.2));
  const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.36, 20), std('#8fc3e6', 0.1, 0, { transparent: true, opacity: 0.55 }));
  jug.position.set(0.55, 1.28, halfZ - 0.2);
  scene.add(jug);

  // 화분 (북서쪽)
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 18), std('#a0522d', 0.8));
  pot.position.set(-halfX + 0.35, 0.15, -halfZ + 0.35);
  scene.add(pot);
  const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), std('#3f7a4c', 0.9));
  leaves.scale.set(1, 1.4, 1);
  leaves.position.set(-halfX + 0.35, 0.68, -halfZ + 0.35);
  scene.add(leaves);
}

function buildLights(scene: THREE.Scene, height: number): THREE.Mesh[] {
  const panels: THREE.Mesh[] = [];
  const housing = std('#e6e3dc', 0.6);
  for (const [x, z] of [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.6], [1.6, 1.6]]) {
    scene.add(box(1.24, 0.04, 0.34, housing, x, height - 0.02, z));
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.28), new THREE.MeshStandardMaterial({ color: '#fbfaf5', emissive: '#fff6e0', emissiveIntensity: 1.5 }));
    panel.rotation.x = Math.PI / 2;
    panel.position.set(x, height - 0.042, z);
    scene.add(panel);
    panels.push(panel);
  }
  return panels;
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}
