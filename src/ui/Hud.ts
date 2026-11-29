import type { RoomDef } from '../content/types';
import type { Progress } from '../state/Progress';
import { formatDuration, h } from './dom';

export interface HudHandlers {
  onNotebook(): void;
  onInventory(): void;
  onHelp(): void;
  onMenu(): void;
  /** 리더보드가 켜져 있을 때만 [순위] 버튼을 보여 줍니다. */
  onLeaderboard?: () => void;
}

/** 상단 표시줄: 방 이름, 자물쇠 진행, 시간, 버튼 */
export class Hud {
  readonly root: HTMLElement;
  readonly tooltip: HTMLElement;
  readonly toasts: HTMLElement;
  private readonly locks: HTMLElement;
  private readonly timer: HTMLElement;
  private readonly inventoryCount: HTMLElement;
  readonly notebookButton: HTMLButtonElement;
  readonly inventoryButton: HTMLButtonElement;

  constructor(private readonly room: RoomDef, private readonly progress: Progress, handlers: HudHandlers) {
    this.locks = h('div', { class: 'hud-locks', role: 'group', 'aria-label': '자물쇠 진행 상황' });
    this.timer = h('span', { class: 'hud-timer', 'aria-label': '경과 시간' }, '0분 00초');
    this.inventoryCount = h('span', { class: 'count' }, '0');
    this.notebookButton = h('button', { class: 'hud-btn primary', type: 'button', onClick: handlers.onNotebook }, '미션 수첩');
    this.inventoryButton = h(
      'button',
      { class: 'hud-btn', type: 'button', onClick: handlers.onInventory, 'aria-haspopup': 'dialog' },
      '수집 자료 ',
      this.inventoryCount,
    );
    this.root = h(
      'header',
      { class: 'hud' },
      h('div', { class: 'hud-title' }, h('strong', {}, room.title), h('span', {}, room.subtitle)),
      this.locks,
      h(
        'div',
        { class: 'hud-actions' },
        this.timer,
        this.notebookButton,
        this.inventoryButton,
        handlers.onLeaderboard
          ? h('button', { class: 'hud-btn', type: 'button', onClick: handlers.onLeaderboard, 'aria-haspopup': 'dialog' }, '순위')
          : null,
        h('button', { class: 'hud-btn', type: 'button', onClick: handlers.onHelp, 'aria-label': '도움말' }, '도움말'),
        h('button', { class: 'hud-btn', type: 'button', onClick: handlers.onMenu, 'aria-label': '메뉴' }, '메뉴'),
      ),
    );
    this.tooltip = h('div', { class: 'tooltip', role: 'tooltip', hidden: true });
    this.toasts = h('div', { class: 'toasts', 'aria-live': 'polite' });
    this.refresh();
  }

  refresh(): void {
    this.locks.replaceChildren(
      ...this.room.periods.map((period, index) => {
        const solved = period.missions.filter((m) => this.progress.isSolved(m.id));
        const open = solved.length === period.missions.length;
        return h(
          'div',
          {
            class: `hud-lock${open ? ' open' : ''}`,
            style: { '--lock': period.lockColor },
            title: `${period.label} ${period.lockName}: ${solved.length}/${period.missions.length}`,
            'aria-label': `${period.label} ${period.lockName} ${open ? '열림' : `${solved.length}/${period.missions.length}`}`,
          },
          h('span', { class: 'lock-icon', html: lockSvg(open) }),
          h(
            'span',
            { class: 'lock-digits', 'aria-hidden': 'true' },
            period.missions.map((m) => h('span', { class: this.progress.isSolved(m.id) ? 'on' : '' }, this.progress.isSolved(m.id) ? String(m.digit) : '–')),
          ),
          h('span', { class: 'lock-label' }, `${index + 1}`),
        );
      }),
    );
    const needed = this.room.papers.filter((p) => !p.decoy).length;
    const have = this.progress.collected.filter((id) => !this.room.papers.find((p) => p.id === id)?.decoy).length;
    this.inventoryCount.textContent = `${have}/${needed}`;
  }

  setTime(ms: number): void {
    this.timer.textContent = formatDuration(ms);
  }

  showTooltip(text: string, x: number, y: number): void {
    this.tooltip.textContent = text;
    this.tooltip.hidden = false;
    this.tooltip.style.transform = `translate(${Math.round(x + 14)}px, ${Math.round(y + 16)}px)`;
  }

  hideTooltip(): void {
    this.tooltip.hidden = true;
  }

  toast(text: string, kind: 'info' | 'success' | 'warn' = 'info', ms = 3200): void {
    const el = h('div', { class: `toast ${kind}` }, text);
    this.toasts.append(el);
    window.setTimeout(() => {
      el.classList.add('leaving');
      window.setTimeout(() => el.remove(), 300);
    }, ms);
  }
}

function lockSvg(open: boolean): string {
  const shackle = open ? 'M8 11V7a4 4 0 0 1 7.6-1.8' : 'M8 11V7a4 4 0 0 1 8 0v4';
  return `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${shackle}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/></svg>`;
}
