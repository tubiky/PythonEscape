import { describeValue, toPythonPretty } from '../content/pyValue';
import type { MissionDef, PeriodDef, RoomDef } from '../content/types';
import type { ExplainedError } from '../python/errors';
import type { RunnerStatus } from '../python/PythonRunner';
import type { CompletionList } from '../python/protocol';
import type { Progress } from '../state/Progress';
import { CodeEditor } from './Editor';
import { escapeHtml, h, rich } from './dom';

export interface NotebookHandlers {
  onRun(mission: MissionDef, code: string): void;
  onSubmit(mission: MissionDef, code: string): void;
  onOpenPaper(paperId: string): void;
  onClose(): void;
  onMissionChange(mission: MissionDef): void;
  /** 있으면 편집기 자동완성 후보를 Python 실행기에 묻습니다 (심화 코스). */
  onComplete?(mission: MissionDef, code: string, line: number, column: number): Promise<CompletionList | null>;
}

export class Notebook {
  readonly root: HTMLElement;
  private readonly tabs: HTMLElement;
  private readonly list: HTMLElement;
  private readonly info: HTMLElement;
  private readonly consoleEl: HTMLElement;
  private readonly statusPill: HTMLElement;
  private readonly runButton: HTMLButtonElement;
  private readonly submitButton: HTMLButtonElement;
  private readonly editor: CodeEditor;
  private periodIndex = 0;
  private mission: MissionDef;
  private busy = false;
  private runnerStatus: RunnerStatus = 'loading';
  private suppressSave = false;

  constructor(
    private readonly room: RoomDef,
    private readonly progress: Progress,
    private readonly handlers: NotebookHandlers,
  ) {
    this.mission = room.periods[0].missions[0];
    this.tabs = h('div', { class: 'period-tabs', role: 'tablist', 'aria-label': '차시' });
    this.list = h('div', { class: 'mission-list', role: 'list' });
    this.info = h('section', { class: 'mission-info', 'aria-live': 'polite' });
    this.statusPill = h('span', { class: 'runner-status' });
    this.runButton = h('button', { class: 'btn btn-run', type: 'button', title: 'Ctrl+Enter' }, '▶ 실행');
    this.submitButton = h('button', { class: 'btn btn-submit', type: 'button', title: 'Shift+Enter' }, '제출하기');
    const resetButton = h('button', { class: 'btn btn-ghost', type: 'button', title: '처음 코드로 되돌리기' }, '처음 코드');
    this.consoleEl = h('div', { class: 'console', role: 'log', 'aria-live': 'polite', 'aria-label': '실행 결과' });
    const editorHost = h('div', { class: 'editor-host' });

    this.root = h(
      'aside',
      { class: 'notebook', 'aria-label': '미션 수첩', 'aria-hidden': 'true' },
      h(
        'header',
        { class: 'notebook-head' },
        h('h2', {}, '미션 수첩'),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': '미션 수첩 닫기', onClick: () => handlers.onClose() }, '✕'),
      ),
      this.tabs,
      this.list,
      this.info,
      h(
        'div',
        { class: 'editor-wrap' },
        h('div', { class: 'editor-toolbar' }, this.runButton, this.submitButton, resetButton, this.statusPill),
        editorHost,
      ),
      this.consoleEl,
    );

    this.editor = new CodeEditor(
      editorHost,
      (code) => {
        if (!this.suppressSave) this.progress.setCode(this.mission.id, code);
      },
      () => this.run(),
      () => this.submit(),
      handlers.onComplete
        ? (code, line, column) => handlers.onComplete!(this.mission, code, line, column)
        : undefined,
    );
    this.runButton.addEventListener('click', () => this.run());
    this.submitButton.addEventListener('click', () => this.submit());
    resetButton.addEventListener('click', () => {
      if (!window.confirm('이 미션의 코드를 처음 상태로 되돌릴까요?')) return;
      this.loadCode(this.mission.starter);
      this.progress.setCode(this.mission.id, this.mission.starter);
    });

    this.selectMission(this.firstUnsolved(), false);
  }

  get currentMission(): MissionDef {
    return this.mission;
  }

  get currentPeriodIndex(): number {
    return this.periodIndex;
  }

  get code(): string {
    return this.editor.code;
  }

  setRunnerStatus(status: RunnerStatus, detail?: string): void {
    this.runnerStatus = status;
    const labels: Record<RunnerStatus, string> = {
      loading: 'Python 불러오는 중…',
      ready: 'Python 준비됨',
      running: '실행 중…',
      error: 'Python 로드 실패',
    };
    this.statusPill.textContent = status === 'loading' && detail ? detail : labels[status];
    this.statusPill.dataset.status = status;
    if (status === 'error') {
      this.print('error', `Python 실행기를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침 해 주세요.\n${detail ?? ''}`);
    }
    this.updateButtons();
  }

  setBusy(busy: boolean): void {
    this.busy = busy;
    this.updateButtons();
  }

  refresh(): void {
    this.renderTabs();
    this.renderList();
    this.renderInfo();
  }

  selectMission(mission: MissionDef, focus = true): void {
    this.mission = mission;
    this.periodIndex = this.room.periods.findIndex((p) => p.missions.includes(mission));
    this.loadCode(this.progress.getCode(mission));
    this.clearConsole();
    this.print('muted', '코드를 작성하고 ▶ 실행으로 결과를 확인한 뒤, 맞다고 생각하면 제출하세요.');
    this.refresh();
    this.handlers.onMissionChange(mission);
    if (focus) this.editor.focus();
  }

  firstUnsolved(): MissionDef {
    for (const period of this.room.periods) {
      for (const mission of period.missions) if (!this.progress.isSolved(mission.id)) return mission;
    }
    return this.room.periods[0].missions[0];
  }

  /* ───── 콘솔 출력 ───── */

  clearConsole(): void {
    this.consoleEl.replaceChildren();
  }

  print(kind: 'out' | 'error' | 'muted' | 'success' | 'warn' | 'info', text: string, title?: string): void {
    const block = h('div', { class: `console-block ${kind}` });
    if (title) block.append(h('div', { class: 'console-title' }, title));
    if (kind === 'out') block.append(h('pre', {}, text || '(출력 없음)'));
    else block.append(h('div', { class: 'console-text', html: rich(text) }));
    this.consoleEl.append(block);
    this.consoleEl.scrollTop = this.consoleEl.scrollHeight;
  }

  printError(explained: ExplainedError): void {
    const where = explained.line ? `${explained.line}번째 줄 · ` : '';
    const block = h(
      'div',
      { class: 'console-block error' },
      h('div', { class: 'console-title' }, `${where}${explained.title}`),
      h('div', { class: 'console-text', html: rich(explained.detail) }),
      h('code', { class: 'console-original' }, explained.original),
    );
    this.consoleEl.append(block);
    this.consoleEl.scrollTop = this.consoleEl.scrollHeight;
    this.editor.markErrorLine(explained.line);
  }

  printFigures(figures: string[]): void {
    for (const data of figures) {
      const img = h('img', { src: `data:image/png;base64,${data}`, alt: 'matplotlib 그래프 결과', class: 'console-figure' });
      this.consoleEl.append(h('div', { class: 'console-block figure' }, img));
    }
    if (figures.length) this.consoleEl.scrollTop = this.consoleEl.scrollHeight;
  }

  /** 해결 후 다음 미션으로 가는 버튼 */
  offerNext(): void {
    const next = this.firstUnsolved();
    if (this.progress.isSolved(next.id)) return;
    const button = h('button', { class: 'btn btn-primary small console-next', type: 'button', onClick: () => this.selectMission(next) }, `다음 미션: ${next.title} →`);
    const last = this.consoleEl.lastElementChild;
    (last ?? this.consoleEl).append(button);
    this.consoleEl.scrollTop = this.consoleEl.scrollHeight;
  }

  markErrorLine(line: number | null): void {
    this.editor.markErrorLine(line);
  }

  /* ───── 내부 ───── */

  private run(): void {
    if (this.busy || this.runnerStatus === 'error') return;
    this.handlers.onRun(this.mission, this.editor.code);
  }

  private submit(): void {
    if (this.busy || this.runnerStatus === 'error') return;
    this.handlers.onSubmit(this.mission, this.editor.code);
  }

  private updateButtons(): void {
    const disabled = this.busy || this.runnerStatus === 'error';
    this.runButton.disabled = disabled;
    this.submitButton.disabled = disabled || this.progress.isSolved(this.mission.id);
    this.submitButton.textContent = this.progress.isSolved(this.mission.id) ? '해결 완료' : '제출하기';
  }

  private loadCode(code: string): void {
    this.suppressSave = true;
    this.editor.setCode(code);
    this.suppressSave = false;
  }

  private renderTabs(): void {
    this.tabs.replaceChildren(
      ...this.room.periods.map((period, index) => {
        const solved = period.missions.filter((m) => this.progress.isSolved(m.id)).length;
        const done = solved === period.missions.length;
        const tab = h(
          'button',
          {
            class: `period-tab${index === this.periodIndex ? ' active' : ''}${done ? ' done' : ''}`,
            type: 'button',
            role: 'tab',
            'aria-selected': String(index === this.periodIndex),
            style: { '--lock': period.lockColor },
            onClick: () => {
              const target = period.missions.find((m) => !this.progress.isSolved(m.id)) ?? period.missions[0];
              this.selectMission(target, false);
            },
          },
          h('span', { class: 'tab-label' }, period.label),
          h('span', { class: 'tab-title' }, period.title),
          h('span', { class: 'tab-count' }, done ? '열림' : `${solved}/${period.missions.length}`),
        );
        return tab;
      }),
    );
  }

  private renderList(): void {
    const period: PeriodDef = this.room.periods[this.periodIndex];
    this.list.replaceChildren(
      ...period.missions.map((mission, index) => {
        const solved = this.progress.isSolved(mission.id);
        return h(
          'button',
          {
            class: `mission-chip${mission === this.mission ? ' active' : ''}${solved ? ' solved' : ''}`,
            type: 'button',
            role: 'listitem',
            'aria-current': mission === this.mission ? 'true' : undefined,
            onClick: () => this.selectMission(mission),
          },
          h('span', { class: 'chip-num' }, solved ? '✓' : String(index + 1)),
          h('span', { class: 'chip-title' }, mission.title),
        );
      }),
    );
  }

  private renderInfo(): void {
    const mission = this.mission;
    const period = this.room.periods[this.periodIndex];
    const solved = this.progress.isSolved(mission.id);

    const papers = mission.papers.map((id) => {
      const paper = this.room.papers.find((p) => p.id === id);
      if (!paper) return null;
      const collected = this.progress.isCollected(id);
      if (!collected) {
        return h('li', { class: 'need missing' }, h('span', { class: 'need-icon', 'aria-hidden': 'true' }, '?'), h('span', {}, '아직 찾지 못한 자료'));
      }
      const vars = Object.entries(paper.variables ?? {});
      return h(
        'li',
        { class: 'need found' },
        h('span', { class: 'need-icon', 'aria-hidden': 'true' }, '✓'),
        h('button', { class: 'link-btn', type: 'button', onClick: () => this.handlers.onOpenPaper(id) }, paper.title),
        vars.length
          ? h('span', { class: 'need-vars' }, vars.map(([name, value]) => `${name} (${describeValue(value)})`).join(', '))
          : h('span', { class: 'need-vars' }, '규칙 설명'),
      );
    });
    const missingCount = mission.papers.filter((id) => !this.progress.isCollected(id)).length;

    const hintCount = this.progress.hintsShown(mission.id);
    const hints = mission.hints.slice(0, hintCount).map((hint, i) =>
      h('li', { html: `<span class="hint-n">힌트 ${i + 1}</span> ${rich(hint)}` }),
    );
    const hintButton = hintCount < mission.hints.length
      ? h(
          'button',
          {
            class: 'btn btn-ghost small',
            type: 'button',
            onClick: () => {
              this.progress.showHint(mission.id);
              this.renderInfo();
            },
          },
          `힌트 보기 (${hintCount}/${mission.hints.length})`,
        )
      : null;

    const varPreview = mission.papers
      .filter((id) => this.progress.isCollected(id))
      .flatMap((id) => Object.entries(this.room.papers.find((p) => p.id === id)?.variables ?? {}))
      .map(([name, value]) => toPythonPretty(name, value))
      .join('\n');

    const blocks: (HTMLElement | null)[] = [
      h(
        'div',
        { class: 'mission-head' },
        h('span', { class: 'topic', style: { '--lock': period.lockColor } }, mission.topic),
        h('h3', {}, mission.title),
        solved ? h('span', { class: 'solved-badge' }, `해결 · 숫자 ${mission.digit}`) : null,
      ),
      h('p', { class: 'story' }, mission.story),
      h('ol', { class: 'task' }, mission.task.map((line) => h('li', { html: rich(line) }))),
      mission.outputExample
        ? h('div', { class: 'example' }, h('span', {}, '출력 형식 예시'), h('pre', {}, mission.outputExample))
        : null,
      h(
        'div',
        { class: 'needs' },
        h('div', { class: 'needs-title' }, '필요한 자료'),
        h('ul', {}, papers),
        missingCount ? h('p', { class: 'clue', html: `단서: ${escapeHtml(mission.clue)}` }) : null,
      ),
      varPreview
        ? h('details', { class: 'vars' }, h('summary', {}, '준비된 변수 값 보기'), h('pre', {}, varPreview))
        : null,
      h('div', { class: 'hints' }, hints.length ? h('ol', {}, hints) : null, hintButton),
    ];
    this.info.replaceChildren(...blocks.filter((b): b is HTMLElement => b !== null));
    this.updateButtons();
  }
}
