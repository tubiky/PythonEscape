import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ContainerDef, PaperDef, RoomDef } from '../content/types';
import {
  LockFaceCanvas, ScreenCanvas, cardboardTexture, clockTexture, corkTexture, exitSignTexture,
  paperTexture, plasterTexture, radarPosterTexture, tileFloorTexture, whiteboardTexture, woodFloorTexture,
} from './textures';
import { buildStaffroom, type ContainerSlot } from './staffroom';
import { box, std } from './mesh';

export const ROOM = { halfX: 4, halfZ: 3.5, height: 3.2 };
const DOOR = { width: 1.0, height: 2.15, x: 0 };

export type Interactable =
  | { kind: 'paper'; paperId: string; label: string }
  | { kind: 'terminal'; label: string }
  | { kind: 'door'; label: string }
  | { kind: 'container'; containerId: string; label: string };

interface ContainerObject {
  slot: ContainerSlot;
  def: ContainerDef | undefined;
  /** 0(닫힘)~1(열림) */
  t: number;
  target: number;
  locked: boolean;
  papers: THREE.Mesh[];
}

interface PaperObject {
  def: PaperDef;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  collected: boolean;
  baseScale: number;
}

interface LockObject {
  group: THREE.Group;
  shackle: THREE.Group;
  face: LockFaceCanvas;
  open: boolean;
  /** 열림 애니메이션 진행(초) */
  t: number;
  basePosition: THREE.Vector3;
  fallSpin: number;
}

/** 방 전체(가구, 종이, 문, 자물쇠, 조명)를 만들고 상태를 갱신합니다. */
export class RoomScene {
  readonly scene = new THREE.Scene();
  readonly interactables: THREE.Object3D[] = [];
  readonly screen = new ScreenCanvas();
  private readonly papers = new Map<string, PaperObject>();
  private readonly locks: LockObject[] = [];
  private readonly doorPivot = new THREE.Group();
  private readonly outsideLight: THREE.Mesh;
  private readonly pendant: THREE.PointLight;
  private readonly pendantBulb: THREE.MeshStandardMaterial;
  private readonly ambient: THREE.HemisphereLight;
  private readonly monitorGlow: THREE.PointLight;
  private readonly anemometer = new THREE.Group();
  private readonly containers = new Map<string, ContainerObject>();
  private lightPanels: THREE.Mesh[] = [];
  /** 자물쇠가 걸린 곳의 월드 좌표 (자물쇠가 열릴 때 시점을 돌릴 곳) */
  readonly lockFocus = new THREE.Vector3(0.28, 1.36, -3.5);
  private hovered: PaperObject | null = null;
  private doorOpen = 0;
  private doorOpening = false;
  private powerLevel = 0.55;
  private powerTarget = 0.55;
  private time = 0;

  constructor(private readonly room: RoomDef, renderer: THREE.WebGLRenderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.35;
    pmrem.dispose();
    this.scene.background = new THREE.Color('#0d0d0f');

    this.ambient = new THREE.HemisphereLight('#ffe9c9', '#30261d', 0.55);
    this.scene.add(this.ambient);

    this.pendant = new THREE.PointLight('#ffd49a', 14, 0, 1.6);
    this.pendant.position.set(0, 2.62, 0.1);
    this.pendant.castShadow = true;
    this.pendant.shadow.mapSize.set(1024, 1024);
    this.pendant.shadow.bias = -0.002;
    this.pendant.shadow.radius = 4;
    this.scene.add(this.pendant);
    this.pendantBulb = std('#fff2d6', 0.4, 0, { emissive: '#ffcf85', emissiveIntensity: 2 });

    this.monitorGlow = new THREE.PointLight('#5dffa6', 1.2, 3.2, 2);
    this.monitorGlow.position.set(-3.3, 1.15, -0.4);
    this.scene.add(this.monitorGlow);

    this.buildShell();
    this.buildDoor();
    if (this.room.theme.props === 'staffroom') {
      this.monitorGlow.visible = false;
      this.buildNorthFurniture();
      this.buildStaffroom();
    } else {
      this.buildDesk();
      this.buildEastWall();
      this.buildSouthWall();
      this.buildNorthFurniture();
      this.buildCeiling();
      if (this.room.theme.props === 'observatory') this.buildObservatoryProps();
    }
    this.buildPapers();

    this.outsideLight = new THREE.Mesh(
      new THREE.PlaneGeometry(DOOR.width + 0.1, DOOR.height + 0.05),
      new THREE.MeshBasicMaterial({ color: '#fff7e0', toneMapped: false }),
    );
    this.outsideLight.position.set(DOOR.x, DOOR.height / 2, -ROOM.halfZ - 0.12);
    this.scene.add(this.outsideLight);
  }

  /* ───────────── 상태 갱신 ───────────── */

  setPaperCollected(paperId: string, collected: boolean): void {
    const paper = this.papers.get(paperId);
    if (!paper || paper.collected === collected) return;
    paper.collected = collected;
    paper.mesh.material.map?.dispose();
    paper.mesh.material.map = paperTexture(paper.def, collected);
    paper.mesh.material.needsUpdate = true;
  }

  /** 자물쇠 숫자판을 갱신하고, 다 풀린 자물쇠는 열립니다. */
  setLockState(index: number, digits: (number | null)[], open: boolean, animate: boolean): void {
    const lock = this.locks[index];
    if (!lock) return;
    lock.face.draw(digits);
    if (open && !lock.open) {
      lock.open = true;
      lock.t = animate ? 0 : 10;
    } else if (!open && lock.open) {
      lock.open = false;
      lock.t = 0;
      lock.group.position.copy(lock.basePosition);
      lock.group.rotation.set(0, 0, 0);
      lock.shackle.position.set(0, 0, 0);
      lock.shackle.rotation.set(0, 0, 0);
      lock.group.visible = true;
    }
  }

  setPower(on: boolean, animate: boolean): void {
    this.powerTarget = on ? 1 : 0.55;
    if (!animate) this.powerLevel = this.powerTarget;
  }

  openDoor(animate: boolean): void {
    this.doorOpening = true;
    if (!animate) this.doorOpen = 1;
  }

  closeDoor(): void {
    this.doorOpening = false;
    this.doorOpen = 0;
  }

  /** 이 방에 있는 칸 id (교무실이 아니면 빈 목록) */
  get containerIds(): string[] {
    return [...this.containers.keys()];
  }

  containerLabel(id: string): string {
    const c = this.containers.get(id);
    return c?.def?.label ?? c?.slot.defaultLabel ?? id;
  }

  isContainerOpen(id: string): boolean {
    return (this.containers.get(id)?.target ?? 0) > 0;
  }

  setContainerLocked(id: string, locked: boolean): void {
    const c = this.containers.get(id);
    if (!c) return;
    c.locked = locked;
    c.slot.setLocked(locked);
    if (locked) this.setContainerOpen(id, false, false);
  }

  setContainerOpen(id: string, open: boolean, animate: boolean): void {
    const c = this.containers.get(id);
    if (!c) return;
    c.target = open ? 1 : 0;
    if (!animate) c.t = c.target;
    this.applyContainer(c);
  }

  private applyContainer(c: ContainerObject): void {
    c.slot.apply(c.t);
    // 반쯤 열려야 안의 종이가 보이고 클릭됩니다.
    for (const mesh of c.papers) mesh.visible = c.t > 0.35;
  }

  /** 칸 클릭 영역의 월드 좌표 (테스트에서 시점을 돌릴 때 씀) */
  containerWorldPosition(id: string): THREE.Vector3 | null {
    const c = this.containers.get(id);
    return c ? c.slot.hits[0].getWorldPosition(new THREE.Vector3()) : null;
  }

  setHovered(object: THREE.Object3D | null): void {
    const paperId = (object?.userData.interact as Interactable | undefined)?.kind === 'paper'
      ? (object!.userData.interact as Extract<Interactable, { kind: 'paper' }>).paperId
      : null;
    const next = paperId ? this.papers.get(paperId) ?? null : null;
    if (next === this.hovered) return;
    if (this.hovered) {
      this.hovered.mesh.material.emissive.set('#000000');
      this.hovered.mesh.scale.setScalar(this.hovered.baseScale);
    }
    this.hovered = next;
    if (next) {
      next.mesh.material.emissive.set('#ffbf5a');
      next.mesh.material.emissiveIntensity = 0.22;
      next.mesh.scale.setScalar(next.baseScale * 1.06);
    }
  }

  paperWorldPosition(paperId: string): THREE.Vector3 | null {
    const paper = this.papers.get(paperId);
    return paper ? paper.mesh.getWorldPosition(new THREE.Vector3()) : null;
  }

  update(delta: number, reducedMotion: boolean): void {
    this.time += reducedMotion ? 0 : delta;
    this.powerLevel += (this.powerTarget - this.powerLevel) * Math.min(1, delta * 2.5);
    const flicker = this.powerLevel < 0.9 && !reducedMotion ? 0.93 + Math.sin(this.time * 23) * 0.04 * Math.sin(this.time * 3.1) : 1;
    this.pendant.intensity = 14 * this.powerLevel * flicker;
    this.pendantBulb.emissiveIntensity = 2.2 * this.powerLevel * flicker;
    for (const panel of this.lightPanels) (panel.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.6 * this.powerLevel * flicker;
    for (const c of this.containers.values()) {
      if (c.t === c.target) continue;
      const step = delta / (c.slot.kind === 'cabinet' ? 0.9 : 0.45);
      c.t = c.target > c.t ? Math.min(c.target, c.t + step) : Math.max(c.target, c.t - step);
      if (reducedMotion) c.t = c.target;
      this.applyContainer(c);
    }
    this.ambient.intensity = 0.25 + 0.4 * this.powerLevel;
    this.monitorGlow.intensity = 1.1 + (reducedMotion ? 0 : Math.sin(this.time * 2) * 0.1);
    if (!reducedMotion) this.anemometer.rotation.y += delta * 1.6;

    for (const lock of this.locks) {
      if (!lock.open) continue;
      lock.t += delta;
      const t = lock.t;
      // 1) 걸쇠가 튀어 오름 2) 몸체가 바닥으로 떨어짐
      const pop = Math.min(1, t / 0.35);
      lock.shackle.position.y = 0.05 * easeOut(pop);
      lock.shackle.rotation.y = Math.min(1, Math.max(0, (t - 0.2) / 0.3)) * 1.2;
      if (t > 0.9) {
        const f = Math.min(1, (t - 0.9) / 0.6);
        const drop = lock.basePosition.y - 0.06;
        lock.group.position.set(
          lock.basePosition.x + f * 0.12,
          lock.basePosition.y - drop * f * f,
          lock.basePosition.z + f * 0.35,
        );
        lock.group.rotation.z = f * lock.fallSpin;
        lock.group.rotation.x = f * 1.4;
      }
    }

    if (this.doorOpening && this.doorOpen < 1) this.doorOpen = Math.min(1, this.doorOpen + delta / 2.2);
    this.doorPivot.rotation.y = -easeInOut(this.doorOpen) * 1.75;
  }

  get doorProgress(): number {
    return this.doorOpen;
  }

  /* ───────────── 방 구조 ───────────── */

  private buildShell(): void {
    const { halfX, halfZ, height } = ROOM;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(halfX * 2, halfZ * 2),
      std('#ffffff', 0.62, 0, { map: this.room.theme.props === 'staffroom' ? tileFloorTexture() : woodFloorTexture() }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    if (this.room.theme.props !== 'staffroom') this.buildRug();

    const wallMat = std('#ffffff', 0.92, 0, { map: plasterTexture(this.room.theme.wall, 5) });
    const lowerMat = std(this.room.theme.lower, 0.7);
    const trimMat = std('#2a211a', 0.6);

    const addWall = (w: number, x: number, z: number, ry: number, y = height / 2, h = height) => {
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
      wall.position.set(x, y, z);
      wall.rotation.y = ry;
      wall.receiveShadow = true;
      this.scene.add(wall);
    };
    // 북쪽 벽은 문 구멍을 남기고 세 조각
    const sideW = halfX - DOOR.width / 2;
    addWall(sideW, -halfX + sideW / 2, -halfZ, 0);
    addWall(sideW, halfX - sideW / 2, -halfZ, 0);
    addWall(DOOR.width, 0, -halfZ, 0, DOOR.height + (height - DOOR.height) / 2, height - DOOR.height);
    addWall(halfX * 2, 0, halfZ, Math.PI);
    addWall(halfZ * 2, -halfX, 0, Math.PI / 2);
    addWall(halfZ * 2, halfX, 0, -Math.PI / 2);

    // 아래쪽 판넬과 걸레받이
    const panelH = 0.95;
    const addLower = (w: number, x: number, z: number, ry: number) => {
      const g = new THREE.Group();
      const panel = new THREE.Mesh(new THREE.BoxGeometry(w, panelH, 0.02), lowerMat);
      panel.position.y = panelH / 2;
      panel.receiveShadow = true;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.04), trimMat);
      rail.position.y = panelH;
      const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.03), trimMat);
      base.position.y = 0.06;
      g.add(panel, rail, base);
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      this.scene.add(g);
    };
    addLower(sideW, -halfX + sideW / 2, -halfZ + 0.011, 0);
    addLower(sideW, halfX - sideW / 2, -halfZ + 0.011, 0);
    addLower(halfX * 2, 0, halfZ - 0.011, Math.PI);
    addLower(halfZ * 2, -halfX + 0.011, 0, Math.PI / 2);
    addLower(halfZ * 2, halfX - 0.011, 0, -Math.PI / 2);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(halfX * 2, halfZ * 2), std('#d9d4ca', 0.95));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = height;
    this.scene.add(ceiling);

    // 문 밖 복도 (문이 열리면 보임)
    const corridor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 0.1), std('#f2ead8', 0.9));
    corridor.position.set(0, 1.3, -halfZ - 1.4);
    this.scene.add(corridor);
  }

  private buildRug(): void {
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), std(this.room.theme.rug, 0.95));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.004, 0.2);
    rug.receiveShadow = true;
    this.scene.add(rug);
    const rugBorder = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.0, 4, 1), std('#c9a45c', 0.9));
    rugBorder.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
    rugBorder.scale.set(2.2, 1.5, 1);
    rugBorder.position.set(0, 0.006, 0.2);
    this.scene.add(rugBorder);
  }

  private buildDoor(): void {
    const z = -ROOM.halfZ;
    const frameMat = std('#3a2a1e', 0.55);
    this.scene.add(box(0.08, DOOR.height + 0.08, 0.14, frameMat, -DOOR.width / 2 - 0.04, DOOR.height / 2, z + 0.02));
    this.scene.add(box(0.08, DOOR.height + 0.08, 0.14, frameMat, DOOR.width / 2 + 0.04, DOOR.height / 2, z + 0.02));
    this.scene.add(box(DOOR.width + 0.16, 0.08, 0.14, frameMat, 0, DOOR.height + 0.04, z + 0.02));

    // 문짝: 왼쪽 경첩 기준으로 회전
    this.doorPivot.position.set(-DOOR.width / 2, 0, z + 0.03);
    this.scene.add(this.doorPivot);
    const slabMat = std('#5b3b26', 0.5, 0.05);
    const slab = box(DOOR.width, DOOR.height, 0.05, slabMat, DOOR.width / 2, DOOR.height / 2, 0);
    this.doorPivot.add(slab);
    const insetMat = std('#4b301f', 0.55);
    for (const [y, h] of [[1.55, 0.7], [0.62, 0.8]] as const) {
      this.doorPivot.add(box(DOOR.width - 0.22, h, 0.012, insetMat, DOOR.width / 2, y, 0.03));
    }
    const brass = std('#c49a4a', 0.3, 0.9);
    const handle = box(0.12, 0.025, 0.04, brass, DOOR.width - 0.14, 1.0, 0.06);
    this.doorPivot.add(handle);
    this.doorPivot.add(box(0.05, 0.14, 0.012, brass, DOOR.width - 0.1, 1.0, 0.03));

    // 자물쇠: 문 오른쪽에 걸쇠와 함께 세로로. 교무실은 문이 아니라 공구 보관함에 겁니다 (buildStaffroom).
    const ys = [1.68, 1.36, 1.04].slice(0, this.room.periods.length);
    if (this.room.theme.props !== 'staffroom') this.room.periods.forEach((period, i) => {
      const y = ys[i] ?? 1.68 - i * 0.32;
      const hasp = box(0.2, 0.05, 0.02, std('#555a5e', 0.4, 0.8), DOOR.width - 0.27, y + 0.15, 0.035);
      this.doorPivot.add(hasp);
      const lock = this.makeLock(period.lockColor, period.missions.length);
      lock.group.position.set(DOOR.width - 0.22, y, 0.06);
      lock.group.scale.setScalar(1.3);
      lock.basePosition.copy(lock.group.position);
      lock.fallSpin = (i % 2 === 0 ? 1 : -1) * (0.8 + i * 0.3);
      this.doorPivot.add(lock.group);
      this.locks.push(lock);
    });

    // 문 클릭 영역
    const hit = new THREE.Mesh(
      new THREE.PlaneGeometry(DOOR.width, DOOR.height),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hit.position.set(DOOR.width / 2, DOOR.height / 2, 0.09);
    hit.userData.interact = { kind: 'door', label: '잠긴 문' } satisfies Interactable;
    this.doorPivot.add(hit);
    this.interactables.push(hit);

    const exit = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.16),
      new THREE.MeshBasicMaterial({ map: exitSignTexture(), toneMapped: false }),
    );
    exit.position.set(0, DOOR.height + 0.28, z + 0.02);
    this.scene.add(exit);
    const exitLight = new THREE.PointLight('#3cff8a', 0.6, 2, 2);
    exitLight.position.set(0, DOOR.height + 0.2, z + 0.3);
    this.scene.add(exitLight);
  }

  private makeLock(color: string, slots: number): LockObject {
    const group = new THREE.Group();
    const metal = std(color, 0.28, 0.95);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.05), metal);
    body.castShadow = true;
    group.add(body);
    const shackle = new THREE.Group();
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 10, 24, Math.PI), std('#b9bec4', 0.25, 1));
    arc.position.y = 0.1;
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 10), arc.material);
    legL.position.set(-0.045, 0.075, 0);
    const legR = legL.clone();
    legR.position.x = 0.045;
    shackle.add(arc, legL, legR);
    group.add(shackle);
    const face = new LockFaceCanvas(color);
    face.draw(Array.from({ length: slots }, () => null));
    const facePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 0.06),
      new THREE.MeshBasicMaterial({ map: face.texture, toneMapped: false }),
    );
    facePlane.position.set(0, 0.012, 0.0255);
    group.add(facePlane);
    const keyhole = new THREE.Mesh(new THREE.CircleGeometry(0.009, 16), std('#111111', 0.6));
    keyhole.position.set(0, -0.042, 0.0255);
    group.add(keyhole);
    return { group, shackle, face, open: false, t: 0, basePosition: new THREE.Vector3(), fallSpin: 1 };
  }

  private buildDesk(): void {
    const wood = std('#6b4a32', 0.55);
    const dark = std('#2b2622', 0.6);
    const x = -3.45;
    const z = -0.4;
    this.scene.add(box(0.8, 0.05, 1.8, wood, x, 0.745, z));
    for (const [dx, dz] of [[-0.35, -0.85], [0.35, -0.85], [-0.35, 0.85], [0.35, 0.85]]) {
      this.scene.add(box(0.05, 0.72, 0.05, dark, x + dx, 0.36, z + dz));
    }
    this.scene.add(box(0.7, 0.3, 0.5, wood, x, 0.55, z + 0.55));
    this.scene.add(box(0.02, 0.04, 0.16, std('#c49a4a', 0.3, 0.9), x + 0.36, 0.58, z + 0.55));

    // 모니터
    const plastic = std('#d9d4c7', 0.5);
    this.scene.add(box(0.22, 0.02, 0.3, plastic, -3.66, 0.78, z));
    this.scene.add(box(0.05, 0.16, 0.06, plastic, -3.7, 0.86, z));
    const monitor = box(0.12, 0.46, 0.66, plastic, -3.7, 1.12, z);
    this.scene.add(monitor);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.37),
      new THREE.MeshBasicMaterial({ map: this.screen.texture, toneMapped: false }),
    );
    screen.position.set(-3.639, 1.13, z);
    screen.rotation.y = Math.PI / 2;
    screen.userData.interact = { kind: 'terminal', label: '터미널 (미션 수첩 열기)' } satisfies Interactable;
    this.scene.add(screen);
    this.interactables.push(screen);
    monitor.userData.interact = screen.userData.interact;
    this.interactables.push(monitor);

    // 키보드, 머그컵, 스탠드
    this.scene.add(box(0.18, 0.02, 0.48, std('#cfc9bb', 0.6), -3.32, 0.78, z));
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 18), std('#a33b2f', 0.4));
    mug.position.set(-3.2, 0.82, z + 0.62);
    mug.castShadow = true;
    this.scene.add(mug);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.03, 20), dark);
    lampBase.position.set(-3.65, 0.785, z - 0.72);
    this.scene.add(lampBase);
    this.scene.add(box(0.02, 0.4, 0.02, dark, -3.65, 0.98, z - 0.72));
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.14, 20, 1, true), std('#2f5c46', 0.5, 0.2, { side: THREE.DoubleSide }));
    shade.position.set(-3.55, 1.17, z - 0.72);
    shade.rotation.z = 0.9;
    this.scene.add(shade);
    const lamp = new THREE.SpotLight('#ffcf8a', 6, 2.5, 0.8, 0.6, 1.5);
    lamp.position.set(-3.52, 1.14, z - 0.72);
    lamp.target.position.set(-3.15, 0.75, z - 0.6);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(512, 512);
    this.scene.add(lamp, lamp.target);

    // 의자
    const chair = std('#3b3f45', 0.7);
    this.scene.add(box(0.45, 0.05, 0.45, chair, -2.85, 0.46, z));
    this.scene.add(box(0.05, 0.5, 0.42, chair, -2.6, 0.75, z));
    this.scene.add(box(0.04, 0.44, 0.04, dark, -2.85, 0.22, z));

    // 벽시계 (밤 11시)
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.2, 40), std('#ffffff', 0.5, 0, { map: clockTexture() }));
    clock.position.set(-ROOM.halfX + 0.01, 2.25, z);
    clock.rotation.y = Math.PI / 2;
    this.scene.add(clock);
  }

  private buildEastWall(): void {
    const x = ROOM.halfX;
    // 코르크보드
    const frame = std('#4a3424', 0.6);
    this.scene.add(box(0.03, 1.08, 1.72, frame, x - 0.015, 1.6, -0.5));
    const cork = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.98), std('#ffffff', 0.95, 0, { map: corkTexture() }));
    cork.position.set(x - 0.032, 1.6, -0.5);
    cork.rotation.y = -Math.PI / 2;
    cork.receiveShadow = true;
    this.scene.add(cork);

    // 온도계
    const thermoBoard = box(0.02, 0.42, 0.1, std('#e9e5da', 0.5), x - 0.012, 1.55, -2.35);
    this.scene.add(thermoBoard);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 10), std('#ffffff', 0.1, 0, { transparent: true, opacity: 0.6 }));
    tube.position.set(x - 0.03, 1.58, -2.35);
    this.scene.add(tube);
    const mercury = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.2, 8), std('#d0302a', 0.4, 0, { emissive: '#601010' }));
    mercury.position.set(x - 0.03, 1.53, -2.35);
    this.scene.add(mercury);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 10), mercury.material);
    bulb.position.set(x - 0.03, 1.41, -2.35);
    this.scene.add(bulb);

    // 배전반
    const panel = box(0.12, 0.8, 0.6, std('#8e959b', 0.45, 0.6), x - 0.06, 1.45, 1.5);
    this.scene.add(panel);
    this.scene.add(box(0.01, 0.04, 0.04, std('#e0b13a', 0.4, 0.7), x - 0.125, 1.75, 1.75));
    const warning = new THREE.Mesh(new THREE.CircleGeometry(0.035, 3), std('#f0c419', 0.5, 0, { emissive: '#4a3a00' }));
    warning.position.set(x - 0.121, 1.77, 1.3);
    warning.rotation.set(0, -Math.PI / 2, Math.PI / 2);
    this.scene.add(warning);
    // 전선관
    this.scene.add(box(0.05, 1.4, 0.05, std('#7c8288', 0.5, 0.5), x - 0.03, 2.5, 1.65));
  }

  private buildSouthWall(): void {
    const z = ROOM.halfZ;
    const wood = std('#5e4330', 0.6);
    const sx = -2.25;
    const depth = 0.45;
    const cz = z - depth / 2 - 0.02;
    this.scene.add(box(0.04, 2.1, depth, wood, sx - 0.72, 1.05, cz));
    this.scene.add(box(0.04, 2.1, depth, wood, sx + 0.72, 1.05, cz));
    this.scene.add(box(1.44, 2.1, 0.02, std('#4a3424', 0.7), sx, 1.05, z - 0.02));
    const shelves = [0.08, 0.6, 1.1, 1.6, 2.08];
    for (const y of shelves) this.scene.add(box(1.44, 0.035, depth, wood, sx, y, cz));
    let seed = 1;
    for (const y of shelves.slice(0, 4)) {
      let x = sx - 0.6;
      for (;;) {
        const w = 0.22 + ((seed * 37) % 10) / 50;
        if (x + w > sx + 0.68) break;
        const h = 0.2 + ((seed * 53) % 10) / 40;
        const mat = std('#ffffff', 0.85, 0, { map: cardboardTexture(seed) });
        this.scene.add(box(w, Math.min(h, 0.42), 0.34, mat, x + w / 2, y + 0.02 + Math.min(h, 0.42) / 2, cz + 0.02));
        x += w + 0.04;
        seed += 1;
      }
    }

    // 벽금고
    const safe = box(0.6, 0.6, 0.16, std('#3d4247', 0.35, 0.7), 1.7, 1.2, z - 0.08);
    this.scene.add(safe);
    this.scene.add(box(0.5, 0.5, 0.01, std('#4b5157', 0.3, 0.8), 1.7, 1.2, z - 0.165));
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.035, 32), std('#c9ced4', 0.25, 1));
    dial.rotation.x = Math.PI / 2;
    dial.position.set(1.7, 1.24, z - 0.185);
    this.scene.add(dial);
    const lever = box(0.14, 0.025, 0.03, std('#c9ced4', 0.25, 1), 1.82, 1.08, z - 0.185);
    this.scene.add(lever);

    // 휴지통
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.38, 20, 1, true), std('#5b6168', 0.5, 0.5, { side: THREE.DoubleSide }));
    bin.position.set(3.1, 0.19, 2.85);
    bin.castShadow = true;
    this.scene.add(bin);
  }

  private buildNorthFurniture(): void {
    const z = -ROOM.halfZ;
    // 서류함
    const metal = std('#6f7a6e', 0.5, 0.45);
    this.scene.add(box(0.5, 1.3, 0.6, metal, -2.4, 0.65, z + 0.32));
    for (let i = 0; i < 4; i += 1) {
      this.scene.add(box(0.44, 0.27, 0.012, std('#7d887b', 0.45, 0.45), -2.4, 0.18 + i * 0.31, z + 0.625));
      this.scene.add(box(0.12, 0.025, 0.03, std('#c9ced4', 0.3, 0.9), -2.4, 0.26 + i * 0.31, z + 0.64));
    }
    // 화이트보드
    this.scene.add(box(1.5, 0.98, 0.03, std('#9aa0a6', 0.4, 0.6), 2.3, 1.58, z + 0.015));
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.9), std('#ffffff', 0.3, 0, { map: whiteboardTexture(this.room.theme.props) }));
    board.position.set(2.3, 1.58, z + 0.032);
    this.scene.add(board);
    this.scene.add(box(0.6, 0.03, 0.06, std('#9aa0a6', 0.4, 0.6), 2.3, 1.1, z + 0.05));
  }

  /** 기상 관측소 소품: 풍속계, 레이더 포스터, 우량계 */
  private buildObservatoryProps(): void {
    const metal = std('#c9ced4', 0.3, 0.9);
    // 선반 위 풍속계 (컵 3개가 천천히 돎)
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 10), metal);
    mast.position.set(-2.25, 2.35, 3.2);
    this.scene.add(mast);
    this.anemometer.position.set(-2.25, 2.6, 3.2);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#e2e6ea', 0.35, 0.6, { side: THREE.DoubleSide }));
    for (let i = 0; i < 3; i += 1) {
      const arm = new THREE.Group();
      arm.rotation.y = (i * Math.PI * 2) / 3;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 6), metal);
      rod.rotation.z = Math.PI / 2;
      rod.position.x = 0.09;
      const c = cup.clone();
      c.position.set(0.18, 0, 0);
      c.rotation.x = Math.PI / 2;
      arm.add(rod, c);
      this.anemometer.add(arm);
    }
    this.scene.add(this.anemometer);

    // 서쪽 벽 레이더 포스터
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.63), std('#ffffff', 0.6, 0, { map: radarPosterTexture() }));
    poster.position.set(-ROOM.halfX + 0.012, 1.75, 1.7);
    poster.rotation.y = Math.PI / 2;
    this.scene.add(poster);

    // 남동쪽 바닥의 우량계
    const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.5, 20), std('#dfe5e9', 0.35, 0.5));
    gauge.position.set(3.4, 0.25, 3.0);
    gauge.castShadow = true;
    this.scene.add(gauge);
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.06, 20, 1, true), std('#aeb6bc', 0.3, 0.8, { side: THREE.DoubleSide }));
    funnel.position.set(3.4, 0.53, 3.0);
    this.scene.add(funnel);
  }

  private buildCeiling(): void {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.45, 6), std('#222222'));
    cord.position.set(0, ROOM.height - 0.22, 0.1);
    this.scene.add(cord);
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.2, 32, 1, true),
      std('#2f3a33', 0.5, 0.4, { side: THREE.DoubleSide }),
    );
    shade.position.set(0, ROOM.height - 0.5, 0.1);
    this.scene.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), this.pendantBulb);
    bulb.position.set(0, ROOM.height - 0.6, 0.1);
    this.scene.add(bulb);
  }

  private buildStaffroom(): void {
    const cabinetSign = this.room.containers?.find((c) => c.id === 'cabinet')?.label ?? '공용 수납장';
    const built = buildStaffroom(this.scene, this.screen.texture, '터미널 (미션 수첩 열기)', cabinetSign, ROOM.halfX, ROOM.halfZ, ROOM.height);
    // 과목 자물쇠를 보관함 앞에 위에서 아래로 겁니다.
    this.room.periods.forEach((period, i) => {
      const lock = this.makeLock(period.lockColor, period.missions.length);
      lock.group.position.copy(built.lockPosition(i, this.room.periods.length));
      lock.group.scale.setScalar(1.2);
      lock.basePosition.copy(lock.group.position);
      lock.fallSpin = (i % 2 === 0 ? 1 : -1) * (0.8 + i * 0.3);
      built.lockMount.add(lock.group);
      this.locks.push(lock);
    });
    built.lockMount.updateMatrixWorld(true);
    built.lockMount.localToWorld(this.lockFocus.copy(built.lockPosition(Math.floor((this.room.periods.length - 1) / 2), this.room.periods.length)));
    this.interactables.push(...built.terminal);
    this.lightPanels = built.lightPanels;
    // 형광등 아래쪽이 밝게: 전등 위치를 천장 가까이로
    this.pendant.position.set(0, ROOM.height - 0.25, 0.2);
    const defs = new Map((this.room.containers ?? []).map((d) => [d.id, d]));
    for (const id of defs.keys()) {
      if (!built.slots.some((slot) => slot.id === id)) throw new Error(`교무실에 없는 칸입니다: ${id}`);
    }
    for (const slot of built.slots) {
      const def = defs.get(slot.id);
      const c: ContainerObject = { slot, def, t: 0, target: 0, locked: false, papers: [] };
      slot.setLockable(Boolean(def?.unlockedBy));
      const interact: Interactable = { kind: 'container', containerId: slot.id, label: def?.label ?? slot.defaultLabel };
      for (const hit of slot.hits) {
        hit.userData.interact = interact;
        this.interactables.push(hit);
      }
      this.containers.set(slot.id, c);
      this.applyContainer(c);
    }
  }

  private buildPapers(): void {
    for (const def of this.room.papers) {
      const [w, h] = def.size ?? [0.3, 0.4];
      const material = new THREE.MeshStandardMaterial({
        map: paperTexture(def, false),
        roughness: 0.85,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
      mesh.position.set(...def.position);
      mesh.rotation.set(...def.rotation);
      mesh.receiveShadow = true;
      mesh.castShadow = def.rotation[0] === 0;
      mesh.userData.interact = { kind: 'paper', paperId: def.id, label: def.title } satisfies Interactable;
      if (def.inside) {
        const container = this.containers.get(def.inside);
        if (!container) throw new Error(`종이 ${def.id}: 칸 ${def.inside}이(가) 이 방에 없습니다.`);
        container.slot.interior.add(mesh);
        container.papers.push(mesh);
        mesh.visible = false;
      } else {
        this.scene.add(mesh);
      }
      this.interactables.push(mesh);
      this.papers.set(def.id, { def, mesh, collected: false, baseScale: 1 });

      // 벽 종이에는 압정
      if (def.rotation[0] === 0 && def.style !== 'clipboard' && !def.inside) {
        const pin = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), std('#c0392b', 0.35));
        pin.position.set(0, h / 2 - 0.03, 0.01);
        mesh.add(pin);
      }
    }
  }
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}
