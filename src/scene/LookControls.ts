import * as THREE from 'three';

/**
 * 방 가운데에서 드래그로 둘러보는 시점 조작.
 * 짧게 누르고 떼면 클릭(onTap), 끌면 회전. 휠/핀치로 확대.
 */
export class LookControls {
  yaw = 0;
  pitch = -0.04;
  private targetYaw = 0;
  private targetPitch = -0.04;
  private targetFov: number;
  private pointers = new Map<number, { x: number; y: number }>();
  private downAt: { x: number; y: number; time: number } | null = null;
  private dragged = false;
  private pinchStart = 0;
  private pinchFov = 0;
  private keys = new Set<string>();
  enabled = true;

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly element: HTMLElement,
    private readonly onTap: (clientX: number, clientY: number) => void,
    private readonly onHover: (clientX: number, clientY: number) => void,
  ) {
    this.targetFov = camera.fov;
    element.addEventListener('pointerdown', this.handleDown);
    element.addEventListener('pointermove', this.handleMove);
    element.addEventListener('pointerup', this.handleUp);
    element.addEventListener('pointercancel', this.handleUp);
    element.addEventListener('pointerleave', this.handleLeave);
    element.addEventListener('wheel', this.handleWheel, { passive: false });
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  lookAt(yaw: number, pitch: number, immediate = false): void {
    this.targetYaw = yaw;
    this.targetPitch = THREE.MathUtils.clamp(pitch, -0.9, 0.6);
    if (immediate) {
      this.yaw = this.targetYaw;
      this.pitch = this.targetPitch;
    }
  }

  /** 월드 좌표의 한 점을 바라보도록 회전 */
  lookAtPoint(point: THREE.Vector3, immediate = false): void {
    const dir = point.clone().sub(this.camera.position);
    const yaw = Math.atan2(-dir.x, -dir.z);
    const pitch = Math.atan2(dir.y, Math.hypot(dir.x, dir.z));
    // 가장 가까운 방향으로 돌도록 보정
    let delta = yaw - this.targetYaw;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    this.lookAt(this.targetYaw + delta, pitch, immediate);
  }

  update(delta: number): void {
    const keyTurn = 1.6 * delta;
    if (this.enabled) {
      if (this.keys.has('ArrowLeft') || this.keys.has('a')) this.targetYaw += keyTurn;
      if (this.keys.has('ArrowRight') || this.keys.has('d')) this.targetYaw -= keyTurn;
      if (this.keys.has('ArrowUp') || this.keys.has('w')) this.targetPitch = Math.min(0.6, this.targetPitch + keyTurn * 0.6);
      if (this.keys.has('ArrowDown') || this.keys.has('s')) this.targetPitch = Math.max(-0.9, this.targetPitch - keyTurn * 0.6);
    }
    const k = 1 - Math.exp(-delta * 12);
    this.yaw += (this.targetYaw - this.yaw) * k;
    this.pitch += (this.targetPitch - this.pitch) * k;
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    if (Math.abs(this.camera.fov - this.targetFov) > 0.01) {
      this.camera.fov += (this.targetFov - this.camera.fov) * k;
      this.camera.updateProjectionMatrix();
    }
  }

  setFov(fov: number): void {
    this.targetFov = THREE.MathUtils.clamp(fov, 30, 72);
  }

  get fovTarget(): number {
    return this.targetFov;
  }

  dispose(): void {
    this.element.removeEventListener('pointerdown', this.handleDown);
    this.element.removeEventListener('pointermove', this.handleMove);
    this.element.removeEventListener('pointerup', this.handleUp);
    this.element.removeEventListener('pointercancel', this.handleUp);
    this.element.removeEventListener('pointerleave', this.handleLeave);
    this.element.removeEventListener('wheel', this.handleWheel);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }

  private handleDown = (event: PointerEvent) => {
    if (!this.enabled) return;
    this.element.setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.pointers.size === 1) {
      this.downAt = { x: event.clientX, y: event.clientY, time: performance.now() };
      this.dragged = false;
    } else if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
      this.pinchFov = this.targetFov;
      this.dragged = true;
    }
  };

  private handleMove = (event: PointerEvent) => {
    const prev = this.pointers.get(event.pointerId);
    if (!prev) {
      if (event.pointerType === 'mouse') this.onHover(event.clientX, event.clientY);
      return;
    }
    const dx = event.clientX - prev.x;
    const dy = event.clientY - prev.y;
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (this.pinchStart > 0) this.setFov(this.pinchFov * (this.pinchStart / dist));
      return;
    }
    if (this.downAt && Math.hypot(event.clientX - this.downAt.x, event.clientY - this.downAt.y) > 6) {
      this.dragged = true;
    }
    if (this.dragged) {
      const scale = (this.camera.fov / 60) * 0.0042;
      this.targetYaw += dx * scale;
      this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + dy * scale, -0.9, 0.6);
      this.element.style.cursor = 'grabbing';
    }
  };

  private handleUp = (event: PointerEvent) => {
    const wasSingle = this.pointers.size === 1;
    this.pointers.delete(event.pointerId);
    if (wasSingle && !this.dragged && this.downAt && event.type === 'pointerup') {
      this.onTap(event.clientX, event.clientY);
    }
    if (this.pointers.size === 0) {
      this.downAt = null;
      this.element.style.cursor = '';
    }
  };

  private handleLeave = () => {
    if (this.pointers.size === 0) this.onHover(-1, -1);
  };

  private handleWheel = (event: WheelEvent) => {
    if (!this.enabled) return;
    event.preventDefault();
    this.setFov(this.targetFov + Math.sign(event.deltaY) * 4);
  };

  private handleKeyDown = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    if (target && (target.closest('.cm-editor') || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    this.keys.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  };

  private handleKeyUp = (event: KeyboardEvent) => {
    this.keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  };
}
