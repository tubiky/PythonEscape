import * as THREE from 'three';
import { Loop } from '../core/Loop';
import { createRenderer, resizeRenderer } from '../core/Renderer';
import { buildSetup } from '../content/pyValue';
import type { MissionDef, RoomDef } from '../content/types';
import { checkMission, type CheckOutcome } from '../python/checker';
import { explainError } from '../python/errors';
import { LeaderboardClient } from '../leaderboard/LeaderboardClient';
import { PythonRunner } from '../python/PythonRunner';
import { LookControls } from '../scene/LookControls';
import { RoomScene, type Interactable } from '../scene/RoomScene';
import { Progress } from '../state/Progress';
import { AudioSystem } from '../systems/AudioSystem';
import { Hud } from '../ui/Hud';
import { LeaderboardView } from '../ui/LeaderboardView';
import { Notebook } from '../ui/Notebook';
import { Overlays } from '../ui/Overlays';
import { PaperModal } from '../ui/PaperModal';

export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera = new THREE.PerspectiveCamera(62, 1, 0.05, 40);
  private readonly roomScene: RoomScene;
  private readonly look: LookControls;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly runner: PythonRunner;
  private readonly progress: Progress;
  private readonly audio = new AudioSystem();
  private readonly leaderboard = new LeaderboardClient();
  private readonly hud: Hud;
  private readonly notebook: Notebook;
  private readonly paperModal = new PaperModal();
  private readonly overlays: Overlays;
  private readonly loop: Loop;
  private frame = 0;
  private screenTimer = 0;
  private secondTimer = 0;
  private cursorOn = true;
  private notebookOpen = false;
  private playing = false;
  private pausedForScreenshot = false;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private readonly app: HTMLElement, private readonly canvas: HTMLCanvasElement, private readonly room: RoomDef) {
    const wantsFont = room.packages?.includes('matplotlib') ?? false;
    this.runner = new PythonRunner({
      packages: room.packages,
      fontUrl: wantsFont ? new URL('fonts/NanumGothic-subset.ttf', document.baseURI).href : null,
      completion: room.smartCompletion ?? false,
    });
    this.renderer = createRenderer(canvas);
    this.renderer.toneMappingExposure = 1.0;
    this.progress = new Progress(room);
    this.roomScene = new RoomScene(room, this.renderer);
    this.camera.position.set(0, 1.6, 0.7);

    this.look = new LookControls(
      this.camera,
      canvas,
      (x, y) => this.handleTap(x, y),
      (x, y) => this.handleHover(x, y),
    );

    this.hud = new Hud(room, this.progress, {
      onNotebook: () => this.toggleNotebook(),
      onInventory: () => this.overlays.inventory((id) => this.openPaper(id)),
      onHelp: () => this.overlays.help(),
      onMenu: () => this.overlays.menu(() => this.resetProgress()),
      onLeaderboard: this.leaderboard.enabled ? () => this.openLeaderboard() : undefined,
    });

    this.notebook = new Notebook(room, this.progress, {
      onRun: (mission, code) => void this.runCode(mission, code),
      onSubmit: (mission, code) => void this.submitCode(mission, code),
      onOpenPaper: (id) => this.openPaper(id),
      onClose: () => this.setNotebook(false),
      onMissionChange: () => this.drawScreen(),
      onComplete: room.smartCompletion
        ? (mission, code, line, column) => {
            // 아직 수집하지 않은 종이의 변수는 후보에 보이지 않게 합니다.
            const collected = { ...mission, papers: mission.papers.filter((id) => this.progress.isCollected(id)) };
            return this.runner.complete(buildSetup(this.room, collected), code, line, column);
          }
        : undefined,
    });
    this.overlays = new Overlays(room, this.progress);

    app.append(this.hud.root, this.notebook.root, this.hud.tooltip, this.hud.toasts, this.paperModal.root, this.overlays.root);

    this.runner.onStatus((status, detail) => {
      this.notebook.setRunnerStatus(status, detail);
      this.drawScreen();
    });

    this.restoreState();
    this.look.lookAt(0, -0.02, true);
    this.loop = new Loop((delta) => this.update(delta), () => this.render());
    this.installTestHooks();

    window.addEventListener('keydown', this.handleGlobalKey);
  }

  start(): void {
    resizeRenderer(this.renderer, this.camera, 2);
    this.loop.start();
    this.overlays.intro((name, fresh) => {
      if (fresh) this.resetProgress(false);
      this.progress.start(name);
      this.playing = true;
      if (this.progress.escaped) {
        this.hud.toast('이미 탈출에 성공한 기록이 있어요. 메뉴에서 기록을 초기화할 수 있어요.', 'info', 5000);
      } else {
        this.hud.toast('드래그로 방을 둘러보고, 종이를 클릭해 단서를 모으세요.', 'info', 5000);
        window.setTimeout(() => this.hud.toast('책상 위 모니터(터미널)를 클릭하면 미션 수첩이 열려요.', 'info', 5000), 1800);
        if (this.roomScene.containerIds.length) {
          window.setTimeout(() => this.hud.toast('책상 서랍과 수납장도 클릭해서 열어 보세요. 잠긴 곳도 있어요.', 'info', 5000), 3600);
        }
      }
      if (this.leaderboard.enabled) {
        if (!this.progress.playerName) {
          window.setTimeout(() => this.hud.toast('닉네임 없이 시작해서 순위에는 오르지 않아요.', 'warn', 5000), 3600);
        }
        void this.leaderboard.flush();
      }
    }, this.leaderboard.enabled);
  }

  dispose(): void {
    this.loop.stop();
    this.look.dispose();
    this.runner.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    window.removeEventListener('keydown', this.handleGlobalKey);
  }

  /* ───────────── 루프 ───────────── */

  private update(delta: number): void {
    this.frame += 1;
    resizeRenderer(this.renderer, this.camera, 2);
    if (this.pausedForScreenshot) {
      this.publishDiagnostics();
      return;
    }
    this.look.update(delta);
    this.roomScene.update(delta, this.reducedMotion);

    this.screenTimer += delta;
    if (this.screenTimer > 0.55) {
      this.screenTimer = 0;
      this.cursorOn = !this.cursorOn;
      this.drawScreen();
    }
    if (this.playing && !document.hidden) {
      this.progress.addActiveTime(delta * 1000);
      this.secondTimer += delta;
      if (this.secondTimer > 0.5) {
        this.secondTimer = 0;
        this.hud.setTime(this.progress.activeMs);
      }
    }
    this.publishDiagnostics();
  }

  private render(): void {
    this.renderer.render(this.roomScene.scene, this.camera);
  }

  /* ───────────── 상태 ───────────── */

  private restoreState(): void {
    for (const id of this.progress.collected) this.roomScene.setPaperCollected(id, true);
    this.room.periods.forEach((_, index) => this.updateLock(index, false));
    this.roomScene.setPower(this.powerRestored(), false);
    for (const id of this.roomScene.containerIds) {
      this.roomScene.setContainerLocked(id, this.containerLocked(id));
      this.roomScene.setContainerOpen(id, false, false);
    }
    if (this.progress.escaped && this.room.finale) this.roomScene.setContainerOpen(this.room.finale.container, true, false);
    if (this.progress.escaped) this.roomScene.openDoor(false);
    else this.roomScene.closeDoor();
    this.hud.refresh();
    this.notebook.refresh();
  }

  private resetProgress(announce = true): void {
    this.progress.reset();
    for (const paper of this.room.papers) this.roomScene.setPaperCollected(paper.id, false);
    this.restoreState();
    this.notebook.selectMission(this.notebook.firstUnsolved(), false);
    if (announce) this.hud.toast('진행 기록을 초기화했어요.', 'info');
  }

  /** 잠금을 풀 미션이 정해져 있고 그중 하나라도 아직 풀지 않았으면 잠김 */
  private containerLocked(id: string): boolean {
    const def = this.room.containers?.find((c) => c.id === id);
    if (!def?.unlockedBy) return false;
    const missions = Array.isArray(def.unlockedBy) ? def.unlockedBy : [def.unlockedBy];
    return missions.some((m) => !this.progress.isSolved(m));
  }

  private powerRestored(): boolean {
    // 전원 복구 미션이 없는 방은 처음부터 불이 켜져 있습니다.
    const hasPowerMission = this.room.periods.some((p) => p.missions.some((m) => m.effect === 'power'));
    if (!hasPowerMission) return true;
    return this.room.periods.some((p) => p.missions.some((m) => m.effect === 'power' && this.progress.isSolved(m.id)));
  }

  private updateLock(index: number, animate: boolean): void {
    const period = this.room.periods[index];
    const digits = period.missions.map((m) => (this.progress.isSolved(m.id) ? m.digit : null));
    this.roomScene.setLockState(index, digits, this.progress.periodSolved(index), animate);
  }

  private drawScreen(): void {
    const status = this.runner.status;
    const total = this.room.periods.reduce((s, p) => s + p.missions.length, 0);
    const lines: { text: string; color?: string }[] = [
      { text: this.room.theme.terminal, color: '#bfffd8' },
      { text: '──────────────────────', color: '#2f7a52' },
    ];
    if (status === 'loading') lines.push({ text: this.room.packages?.length ? 'Python·pandas 불러오는 중...' : 'Python 불러오는 중...', color: '#ffd27a' });
    else if (status === 'error') lines.push({ text: 'Python 로드 실패!', color: '#ff7a6b' });
    else lines.push({ text: 'Python 준비 완료' });
    lines.push({ text: `해결한 미션: ${this.progress.solvedCount()} / ${total}` });
    if (this.progress.escaped) lines.push({ text: '모든 잠금 해제됨', color: '#ffd27a' });
    else lines.push({ text: `현재: ${this.notebook?.currentMission.title ?? ''}` });
    lines.push({ text: '' });
    lines.push({ text: this.notebookOpen ? '>>> 미션 수첩 열림' : '>>> 클릭해서 미션 수첩 열기', color: '#ffd27a' });
    this.roomScene.screen.draw(lines, this.cursorOn);
  }

  /* ───────────── 입력 ───────────── */

  private pick(clientX: number, clientY: number): THREE.Object3D | null {
    const rect = this.canvas.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;
    this.pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.roomScene.interactables, false);
    // 닫힌 서랍 속 종이처럼 숨겨진 물체는 건너뜁니다.
    return hits.find((hit) => isShown(hit.object))?.object ?? null;
  }

  private handleHover(clientX: number, clientY: number): void {
    if (!this.playing || clientX < 0) {
      this.roomScene.setHovered(null);
      this.hud.hideTooltip();
      this.canvas.style.cursor = '';
      return;
    }
    const object = this.pick(clientX, clientY);
    this.roomScene.setHovered(object);
    const interact = object?.userData.interact as Interactable | undefined;
    if (interact) {
      let label = interact.label;
      if (interact.kind === 'paper' && this.progress.isCollected(interact.paperId)) label += ' · 수집함';
      if (interact.kind === 'container' && this.containerLocked(interact.containerId)) label += ' · 잠김';
      this.hud.showTooltip(label, clientX, clientY);
      this.canvas.style.cursor = 'pointer';
    } else {
      this.hud.hideTooltip();
      this.canvas.style.cursor = '';
    }
  }

  private handleTap(clientX: number, clientY: number): void {
    if (!this.playing) return;
    const interact = this.pick(clientX, clientY)?.userData.interact as Interactable | undefined;
    if (!interact) return;
    this.hud.hideTooltip();
    if (interact.kind === 'paper') this.openPaper(interact.paperId);
    else if (interact.kind === 'terminal') this.setNotebook(true);
    else if (interact.kind === 'door') this.inspectDoor();
    else if (interact.kind === 'container') this.toggleContainer(interact.containerId);
  }

  private toggleContainer(id: string): void {
    const label = this.roomScene.containerLabel(id);
    if (this.containerLocked(id)) {
      const def = this.room.containers?.find((c) => c.id === id);
      this.hud.toast(def?.lockedMessage ?? `${label}: 잠겨 있다.`, 'warn', 3500);
      this.audio.wrong();
      return;
    }
    const open = !this.roomScene.isContainerOpen(id);
    this.roomScene.setContainerOpen(id, open, true);
    this.audio.paper();
    if (open) {
      const inside = this.room.papers.filter((p) => p.inside === id && !this.progress.isCollected(p.id));
      if (!inside.length) this.hud.toast(`${label}: 아무것도 없다.`, 'info', 2200);
    }
  }

  private handleGlobalKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && this.notebookOpen && !this.paperModal.isOpen && !this.overlays.isOpen) {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('.cm-editor')) this.setNotebook(false);
    }
  };

  private inspectDoor(): void {
    if (this.progress.escaped) {
      this.overlays.escaped(() => undefined);
      return;
    }
    const lines = this.room.periods.map((p, i) => {
      const solved = p.missions.filter((m) => this.progress.isSolved(m.id)).length;
      return `${p.lockName} ${this.progress.periodSolved(i) ? '열림' : `${solved}/${p.missions.length}`}`;
    });
    this.hud.toast(`${this.room.doorMessage ?? '문이 잠겨 있다'} — ${lines.join(' · ')}`, 'info', 4500);
  }

  private toggleNotebook(): void {
    this.setNotebook(!this.notebookOpen);
  }

  private setNotebook(open: boolean): void {
    this.notebookOpen = open;
    this.app.classList.toggle('notebook-open', open);
    this.notebook.root.setAttribute('aria-hidden', String(!open));
    this.notebook.root.toggleAttribute('inert', !open);
    this.hud.notebookButton.setAttribute('aria-expanded', String(open));
    this.drawScreen();
    if (open) {
      this.notebook.refresh();
      this.audio.paper();
    }
  }

  private openPaper(paperId: string): void {
    const paper = this.room.papers.find((p) => p.id === paperId);
    if (!paper) return;
    this.audio.paper();
    this.paperModal.show(paper, this.progress.isCollected(paperId), () => this.collectPaper(paperId));
  }

  private collectPaper(paperId: string): void {
    const paper = this.room.papers.find((p) => p.id === paperId);
    if (!paper || !this.progress.collect(paperId)) return;
    this.roomScene.setPaperCollected(paperId, true);
    this.audio.collect();
    this.hud.refresh();
    this.notebook.refresh();
    const vars = Object.keys(paper.variables ?? {});
    if (vars.length) {
      const shown = vars.length > 3 ? `${vars.slice(0, 3).join(', ')} 외 ${vars.length - 3}개` : vars.join(', ');
      this.hud.toast(`'${paper.title}' 수집! 이제 변수 ${shown}을(를) 쓸 수 있어요.`, 'success');
    } else {
      this.hud.toast(`'${paper.title}' 수집!`, 'success');
    }
  }

  /* ───────────── Python 실행 ───────────── */

  private blockIfMissing(mission: MissionDef): boolean {
    const missing = this.progress.missingPapers(mission);
    if (!missing.length) return false;
    this.notebook.clearConsole();
    this.notebook.print('warn', `이 미션에 필요한 자료를 아직 ${missing.length}개 찾지 못했어요. 방을 둘러보고 종이를 수집하세요.\n단서: ${mission.clue}`, '자료가 부족해요');
    this.audio.error();
    return true;
  }

  private async runCode(mission: MissionDef, code: string): Promise<void> {
    if (this.blockIfMissing(mission)) return;
    this.notebook.setBusy(true);
    this.notebook.clearConsole();
    this.notebook.markErrorLine(null);
    this.audio.run();
    try {
      const result = await this.runner.run(buildSetup(this.room, mission), code);
      this.notebook.print('out', result.stdout, '출력');
      this.notebook.printFigures(result.figures);
      if (result.error) {
        this.notebook.printError(explainError(result.error));
        this.audio.error();
      }
    } finally {
      this.notebook.setBusy(false);
    }
  }

  private async submitCode(mission: MissionDef, code: string): Promise<void> {
    if (this.progress.isSolved(mission.id) || this.blockIfMissing(mission)) return;
    this.notebook.setBusy(true);
    this.notebook.clearConsole();
    this.notebook.markErrorLine(null);
    this.notebook.print('muted', '채점 중… 숨은 시험 데이터로도 검사하고 있어요.');
    this.progress.recordAttempt(mission.id);
    let outcome: CheckOutcome;
    try {
      outcome = await checkMission(this.runner, this.room, mission, code);
    } finally {
      this.notebook.setBusy(false);
    }
    this.notebook.clearConsole();
    this.reportOutcome(mission, outcome);
  }

  private reportOutcome(mission: MissionDef, outcome: CheckOutcome): void {
    if (outcome.status === 'internal') {
      this.notebook.print('error', outcome.message, '채점 오류 (선생님께 알려 주세요)');
      return;
    }
    this.notebook.print('out', outcome.result.stdout, '출력');
    this.notebook.printFigures(outcome.result.figures);
    switch (outcome.status) {
      case 'error':
        if (outcome.result.error) this.notebook.printError(explainError(outcome.result.error));
        if (outcome.result.error?.stage === 'harness') {
          this.notebook.print('warn', '내 코드는 실행됐지만, 함수 검사 단계에서 오류가 났어요. 함수 이름과 매개변수를 확인하세요.');
        }
        this.audio.error();
        break;
      case 'requirement':
        this.notebook.print('warn', outcome.message, '필수 문법 조건');
        this.audio.wrong();
        break;
      case 'mismatch':
        this.notebook.print(
          'warn',
          `${outcome.lineNumber}번째 줄이 정답과 달라요.\n내 출력: \`${outcome.got}\`\n` +
            (outcome.gotLines !== outcome.expectedLines
              ? `정답은 ${outcome.expectedLines}줄을 출력해야 하는데, 지금은 ${outcome.gotLines}줄이에요.`
              : '계산 과정과 출력 형식(띄어쓰기, 순서)을 다시 확인하세요.'),
          '아직 열리지 않아요',
        );
        this.audio.wrong();
        break;
      case 'hidden':
        this.notebook.print(
          'warn',
          outcome.errored
            ? `종이의 데이터로는 맞았지만, 숨은 시험 데이터 ${outcome.variant}번에서 오류가 났어요. 다른 값에서도 작동하도록 고쳐 보세요.`
            : `종이의 데이터로는 맞았지만, 숨은 시험 데이터 ${outcome.variant}번에서 결과가 달라요.\n답을 직접 적지 말고, 변수를 사용해 계산하도록 코드를 만드세요.`,
          '거의 다 왔어요!',
        );
        this.audio.wrong();
        break;
      case 'pass':
        this.handleSolved(mission);
        break;
    }
  }

  private handleSolved(mission: MissionDef): void {
    const periodIndex = this.room.periods.findIndex((p) => p.missions.includes(mission));
    const period = this.room.periods[periodIndex];
    const wasEscaped = this.progress.escaped;
    this.progress.solve(mission.id);
    this.reportSolve(mission);
    this.audio.success();
    this.notebook.print('success', `정답! ${period.lockName}에 숫자 **${mission.digit}**이(가) 켜졌어요.`, '미션 해결');
    if (!this.progress.periodSolved(periodIndex)) this.notebook.offerNext();
    this.updateLock(periodIndex, true);
    for (const container of this.room.containers ?? []) {
      const needs = Array.isArray(container.unlockedBy) ? container.unlockedBy : [container.unlockedBy];
      // 이번 미션으로 마지막 조건이 채워진 칸만 엽니다. 마무리 칸은 탈출 장면에서 엽니다.
      if (!needs.includes(mission.id) || this.containerLocked(container.id)) continue;
      this.roomScene.setContainerLocked(container.id, false);
      if (container.id !== this.room.finale?.container) {
        this.hud.toast(`${this.roomScene.containerLabel(container.id)}의 잠금이 풀렸다!`, 'success', 5000);
      }
    }
    if (mission.effect === 'power') {
      this.roomScene.setPower(true, true);
      this.hud.toast('전원이 복구되어 방이 밝아졌다!', 'success');
    }
    this.hud.refresh();
    this.notebook.refresh();
    this.drawScreen();

    const periodDone = this.progress.periodSolved(periodIndex);
    if (this.progress.escaped && !wasEscaped) {
      this.playEscape();
    } else if (periodDone) {
      this.playLockOpen(periodIndex);
    } else {
      this.hud.toast(`${mission.title} 해결! (${period.label} ${period.missions.filter((m) => this.progress.isSolved(m.id)).length}/${period.missions.length})`, 'success');
    }
  }

  /** 해결 기록을 리더보드에 보냅니다. 실패해도 게임은 그대로 진행되고, 기록은 다음에 다시 보냅니다. */
  private reportSolve(mission: MissionDef): void {
    if (!this.leaderboard.enabled || !this.progress.playerName) return;
    void this.leaderboard
      .submit({
        room: this.room.id,
        mission: mission.id,
        nickname: this.progress.playerName,
        solvedAt: this.progress.solvedAt(mission.id) ?? Date.now(),
        attempts: this.progress.attempts(mission.id),
        hints: this.progress.hintsShown(mission.id),
      })
      .then((result) => {
        if (result && !result.duplicate && result.rank > 0) {
          this.hud.toast(`리더보드: ${mission.title} ${result.rank}번째 해결자!`, 'success', 4000);
        }
      });
  }

  private openLeaderboard(): void {
    const current = this.notebook.currentMission.id;
    const view = new LeaderboardView(this.room, this.leaderboard, current, this.progress.playerName);
    this.overlays.leaderboard(view.root);
  }

  private playLockOpen(periodIndex: number): void {
    const period = this.room.periods[periodIndex];
    const prevFov = this.look.fovTarget;
    this.look.lookAtPoint(this.roomScene.lockFocus);
    this.look.setFov(42);
    window.setTimeout(() => this.audio.lockOpen(), 250);
    window.setTimeout(() => {
      this.overlays.periodComplete(period, () => {
        this.look.setFov(prevFov > 50 ? prevFov : 62);
        const next = this.notebook.firstUnsolved();
        this.notebook.selectMission(next, false);
      });
    }, 1900);
  }

  private playEscape(): void {
    if (this.room.finale) {
      this.playFinaleEscape(this.room.finale);
      return;
    }
    this.setNotebook(false);
    this.look.lookAtPoint(this.roomScene.lockFocus);
    this.look.setFov(48);
    window.setTimeout(() => this.audio.lockOpen(), 250);
    window.setTimeout(() => {
      this.roomScene.openDoor(true);
      this.audio.door();
    }, 1700);
    window.setTimeout(() => {
      this.look.setFov(62);
      this.overlays.escaped(() => undefined);
    }, 4300);
  }

  /** 보관함 자물쇠가 모두 열림 → 보관함이 열리고 공구를 꺼냄 → 문을 부수고 나감 */
  private playFinaleEscape(finale: NonNullable<RoomDef['finale']>): void {
    this.setNotebook(false);
    this.look.lookAtPoint(this.roomScene.lockFocus);
    this.look.setFov(48);
    window.setTimeout(() => this.audio.lockOpen(), 250);
    window.setTimeout(() => {
      this.roomScene.setContainerOpen(finale.container, true, true);
      this.audio.door();
      this.hud.toast(finale.message, 'success', 4000);
    }, 1900);
    window.setTimeout(() => {
      this.look.lookAtPoint(new THREE.Vector3(0, 1.2, -3.5));
      this.look.setFov(55);
    }, 3700);
    window.setTimeout(() => {
      this.roomScene.openDoor(true);
      this.audio.door();
    }, 4600);
    window.setTimeout(() => {
      this.look.setFov(62);
      this.overlays.escaped(() => undefined);
    }, 7000);
  }

  /* ───────────── 테스트 훅 / 진단 ───────────── */

  private installTestHooks(): void {
    window.__THREE_GAME_TEST_HOOKS__ = {
      seed: () => undefined,
      setState: async (name: string) => {
        const known = ['intro', 'active-play', 'notebook', 'paper', 'complete'];
        if (!known.includes(name)) throw new Error(`Unknown test state: ${name}`);
        if (name !== 'intro' && this.overlays.isOpen) {
          this.overlays.close();
          this.progress.start(this.progress.playerName || '테스트');
          this.playing = true;
        }
        this.paperModal.close();
        this.setNotebook(name === 'notebook');
        if (name === 'paper') {
          const paper = this.room.papers.find((p) => p.blocks.some((b) => b.type === 'table')) ?? this.room.papers[0];
          this.openPaper(paper.id);
        }
        if (name === 'complete') {
          for (const paper of this.room.papers) if (!paper.decoy) this.progress.collect(paper.id);
          for (const p of this.room.periods) for (const m of p.missions) this.progress.solve(m.id);
          this.restoreState();
          this.roomScene.openDoor(false);
          this.roomScene.update(0.016, true);
        }
        this.look.lookAt(0, -0.02, true);
        this.look.update(1);
        this.render();
        return { state: name };
      },
      setPausedForScreenshot: (paused: boolean) => {
        this.pausedForScreenshot = paused;
      },
      setReducedMotion: (enabled: boolean) => {
        this.reducedMotion = enabled;
      },
      hideDebugUi: () => undefined,
    };

    if (import.meta.env.DEV || new URLSearchParams(location.search).has('test')) {
      window.__PY_ESCAPE__ = {
        verifyAll: async () => {
          const results: Record<string, string> = {};
          for (const period of this.room.periods) {
            for (const mission of period.missions) {
              const outcome = await checkMission(this.runner, this.room, mission, mission.solution);
              results[mission.id] = outcome.status;
              const starter = await checkMission(this.runner, this.room, mission, mission.starter);
              results[`${mission.id}:starter`] = starter.status;
            }
          }
          return results;
        },
        runRaw: (setup: string, code: string) => this.runner.run(setup, code),
        complete: (setup: string, code: string, line: number, column: number) => this.runner.complete(setup, code, line, column),
        /** 미션의 정답(또는 주어진 코드)을 실제 데이터(variant 0) 또는 숨은 데이터(1, 2…)로 실행 */
        runMission: (missionId: string, code?: string, variant = 0) => {
          const mission = this.room.periods.flatMap((p) => p.missions).find((m) => m.id === missionId);
          if (!mission) throw new Error(`Unknown mission: ${missionId}`);
          const overrides = variant ? mission.hiddenVariants?.[variant - 1] : undefined;
          return this.runner.run(buildSetup(this.room, mission, overrides), code ?? mission.solution, mission.harness ?? '');
        },
        checkCode: async (missionId: string, code: string) => {
          const mission = this.room.periods.flatMap((p) => p.missions).find((m) => m.id === missionId);
          if (!mission) throw new Error(`Unknown mission: ${missionId}`);
          const outcome = await checkMission(this.runner, this.room, mission, code);
          return outcome.status === 'mismatch' ? `${outcome.status}@${outcome.lineNumber}: ${outcome.got}` : outcome.status;
        },
        look: (yaw: number, pitch: number, fov?: number) => {
          this.look.lookAt(yaw, pitch, true);
          if (fov) {
            this.camera.fov = fov;
            this.look.setFov(fov);
            this.camera.updateProjectionMatrix();
          }
        },
        projectPaper: (id: string) => {
          const pos = this.roomScene.paperWorldPosition(id);
          if (!pos) return null;
          const p = pos.project(this.camera);
          const rect = this.canvas.getBoundingClientRect();
          return { x: rect.left + ((p.x + 1) / 2) * rect.width, y: rect.top + ((1 - p.y) / 2) * rect.height, visible: p.z < 1 };
        },
        isContainerOpen: (id: string) => this.roomScene.isContainerOpen(id),
        openContainer: (id: string, open = true) => {
          this.roomScene.setContainerLocked(id, false);
          this.roomScene.setContainerOpen(id, open, false);
        },
        lookAtContainer: (id: string) => {
          const pos = this.roomScene.containerWorldPosition(id);
          if (pos) this.look.lookAtPoint(pos, true);
        },
        lookAtPaper: (id: string) => {
          const pos = this.roomScene.paperWorldPosition(id);
          if (pos) this.look.lookAtPoint(pos, true);
        },
      };
    }
  }

  private publishDiagnostics(): void {
    const info = this.renderer.info;
    window.__THREE_GAME_DIAGNOSTICS__ = {
      frame: this.frame,
      elapsed: this.progress.activeMs / 1000,
      score: this.progress.solvedCount(),
      targetScore: this.room.periods.reduce((s, p) => s + p.missions.length, 0),
      complete: this.progress.escaped,
      runner: this.runner.status,
      collected: this.progress.collected.length,
      notebookOpen: this.notebookOpen,
      doorProgress: this.roomScene.doorProgress,
      camera: { yaw: this.look.yaw, pitch: this.look.pitch, fov: this.camera.fov },
      renderer: {
        calls: info.render.calls,
        triangles: info.render.triangles,
        geometries: info.memory.geometries,
        textures: info.memory.textures,
      },
      canvas: {
        clientWidth: this.canvas.clientWidth,
        clientHeight: this.canvas.clientHeight,
        width: this.canvas.width,
        height: this.canvas.height,
        dpr: Math.min(window.devicePixelRatio || 1, 2),
      },
    };
  }
}

/** 자신과 모든 부모가 보이는 상태인지 */
function isShown(object: THREE.Object3D): boolean {
  for (let o: THREE.Object3D | null = object; o; o = o.parent) if (!o.visible) return false;
  return true;
}
