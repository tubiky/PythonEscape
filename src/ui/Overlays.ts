import { ROOMS } from '../content/rooms';
import type { PeriodDef, RoomDef } from '../content/types';
import type { Progress } from '../state/Progress';
import { LESSONS } from '../tutorial/lessons';
import { loadTutorialProgress } from '../tutorial/progress';
import { formatDuration, h } from './dom';
import { trapFocus } from './PaperModal';

/** 가운데 뜨는 대화상자들 (시작, 도움말, 메뉴, 수집 자료, 차시 완료, 탈출) */
export class Overlays {
  readonly root: HTMLElement;
  private readonly panel: HTMLElement;
  private dismissable = true;
  private lastFocus: HTMLElement | null = null;
  private closeListeners: Array<() => void> = [];

  constructor(private readonly room: RoomDef, private readonly progress: Progress) {
    this.panel = h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', tabindex: '-1' });
    this.root = h('div', { class: 'modal-backdrop', hidden: true }, this.panel);
    this.root.addEventListener('pointerdown', (event) => {
      if (event.target === this.root && this.dismissable) this.close();
    });
    this.root.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && this.dismissable) this.close();
      if (event.key === 'Tab') trapFocus(event, this.panel);
    });
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  close(): void {
    if (this.root.hidden) return;
    this.root.hidden = true;
    this.panel.className = 'dialog';
    this.lastFocus?.focus?.();
    const listeners = this.closeListeners.splice(0);
    for (const listener of listeners) listener();
  }

  private open(variant: string, label: string, dismissable: boolean, ...children: (Node | null)[]): void {
    this.lastFocus = document.activeElement as HTMLElement | null;
    this.dismissable = dismissable;
    this.panel.className = `dialog ${variant}`;
    this.panel.setAttribute('aria-label', label);
    this.panel.replaceChildren(
      ...(dismissable ? [h('button', { class: 'icon-btn dialog-close', type: 'button', 'aria-label': '닫기', onClick: () => this.close() }, '✕')] : []),
      ...children.filter((c): c is Node => c !== null),
    );
    this.root.hidden = false;
    requestAnimationFrame(() => {
      const first = this.panel.querySelector<HTMLElement>('input, .btn-primary, .btn');
      (first ?? this.panel).focus({ preventScroll: true });
    });
  }

  intro(onStart: (name: string, fresh: boolean) => void, leaderboardOn = false): void {
    const hasProgress = this.progress.started && (this.progress.solvedCount() > 0 || this.progress.collected.length > 0);
    const input = h('input', {
      type: 'text',
      id: 'player-name',
      maxlength: '20',
      placeholder: leaderboardOn ? '예) 코딩고양이' : '예) 2학년 3반 김코딩',
      value: this.progress.playerName,
      autocomplete: 'off',
    });
    const start = (fresh: boolean) => {
      this.close();
      onStart(input.value, fresh);
    };
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') start(false);
    });
    const total = this.room.periods.reduce((s, p) => s + p.missions.length, 0);
    this.open(
      'intro',
      '게임 시작',
      false,
      this.roomPicker(),
      h('p', { class: 'eyebrow' }, this.room.subtitle),
      h('h1', {}, this.room.title),
      h('div', { class: 'intro-story' }, this.room.intro.map((line) => h('p', {}, line))),
      h(
        'ol',
        { class: 'intro-periods' },
        this.room.periods.map((p) =>
          h('li', { style: { '--lock': p.lockColor } }, h('strong', {}, `${p.label} · ${p.lockName}`), h('span', {}, p.title)),
        ),
      ),
      h('label', { class: 'field', for: 'player-name' }, leaderboardOn ? '닉네임' : '이름 또는 학번', input),
      leaderboardOn
        ? h('p', { class: 'field-note' }, '미션을 풀면 이 닉네임이 리더보드에 공개돼요. 실명이나 학번 대신 별명을 쓰세요.')
        : null,
      h(
        'div',
        { class: 'dialog-actions' },
        hasProgress
          ? [
              h('button', { class: 'btn btn-primary', type: 'button', onClick: () => start(false) }, `이어하기 (${this.progress.solvedCount()}/${total})`),
              h('button', { class: 'btn btn-ghost', type: 'button', onClick: () => {
                if (window.confirm('지금까지의 진행 기록을 지우고 처음부터 시작할까요?')) start(true);
              } }, '처음부터'),
            ]
          : h('button', { class: 'btn btn-primary', type: 'button', onClick: () => start(false) }, '탈출 시작'),
      ),
      h('p', { class: 'fine' }, `차시는 미션 수첩에서 원하는 순서로 골라 풀 수 있어요. 진행 기록은 이 브라우저에 코스별로 저장됩니다. ${this.room.downloadNote}`),
    );
  }

  /** 학습 코스 선택. 튜토리얼은 별도 페이지로 가고, 방을 고르면 주소의 ?room= 을 바꿔 다시 불러옵니다. */
  private roomPicker(): HTMLElement {
    const learned = loadTutorialProgress().solved;
    const done = LESSONS.filter((lesson) => learned.includes(lesson.id)).length;
    return h(
      'div',
      { class: 'room-picker', role: 'group', 'aria-label': '학습 코스 선택' },
      h(
        'a',
        { class: 'room-card', href: './tutorial/' },
        h('span', { class: 'room-level' }, '튜토리얼'),
        h('strong', { class: 'room-name' }, '방탈출 전에 배우기'),
        h('span', { class: 'room-summary' }, 'Python 기초부터 pandas, matplotlib까지 예제와 연습으로 익혀요'),
        h('span', { class: 'room-progress' }, done ? `연습 ${done}/${LESSONS.length} 해결` : `연습 ${LESSONS.length}개`),
      ),
      ROOMS.filter((room) => !room.hidden).map((room) => {
        const current = room.id === this.room.id;
        const total = room.periods.reduce((s, p) => s + p.missions.length, 0);
        const solved = savedSolvedCount(room.id);
        return h(
          'button',
          {
            class: `room-card${current ? ' active' : ''}`,
            type: 'button',
            'aria-pressed': String(current),
            onClick: () => {
              if (current) return;
              const params = new URLSearchParams(location.search);
              params.set('room', room.id);
              location.search = params.toString();
            },
          },
          h('span', { class: 'room-level' }, room.level),
          h('strong', { class: 'room-name' }, room.subtitle),
          h('span', { class: 'room-summary' }, room.summary),
          h('span', { class: 'room-progress' }, solved ? `${solved}/${total} 해결` : `미션 ${total}개`),
        );
      }),
    );
  }

  leaderboard(content: HTMLElement): void {
    this.open('leaderboard', '미션별 순위', true, content);
  }

  help(): void {
    this.open(
      'help',
      '도움말',
      true,
      h('h2', {}, '플레이 방법'),
      h(
        'dl',
        { class: 'help-list' },
        h('dt', {}, '둘러보기'), h('dd', {}, '화면을 드래그하거나 방향키(← → ↑ ↓)'),
        h('dt', {}, '확대'), h('dd', {}, '마우스 휠 또는 두 손가락 벌리기'),
        h('dt', {}, '종이 읽기'), h('dd', {}, '종이를 클릭 → [수집하기]. 수집한 종이의 데이터가 Python 변수가 됩니다.'),
        h('dt', {}, '코드 실행'), h('dd', {}, '미션 수첩에서 ▶ 실행 (Ctrl+Enter)'),
        this.room.smartCompletion
          ? [
              h('dt', {}, '자동완성'),
              h('dd', {}, '글자를 치거나 df. 처럼 점을 찍으면 후보가 떠요. ↑↓로 고르고 Enter. 직접 열려면 Ctrl+Space. 한 번 ▶ 실행하면 그래프(ax 등)의 후보도 나와요.'),
            ]
          : null,
        h('dt', {}, '제출'), h('dd', {}, '제출하기 (Shift+Enter). 다른 숨은 데이터로도 검사하니 값을 직접 적지 말고 변수로 계산하세요.'),
        h('dt', {}, '자물쇠'), h('dd', {}, '미션을 풀 때마다 자물쇠에 숫자가 켜지고, 한 차시의 미션을 모두 풀면 그 자물쇠가 열립니다.'),
      ),
    );
  }

  menu(onReset: () => void): void {
    this.open(
      'menu',
      '메뉴',
      true,
      h('h2', {}, '메뉴'),
      h('p', {}, `플레이어: ${this.progress.playerName || '(이름 없음)'}`),
      h('p', {}, `해결한 미션: ${this.progress.solvedCount()}개 · 사용한 힌트: ${this.progress.totalHints()}개`),
      h(
        'div',
        { class: 'dialog-actions' },
        h('button', { class: 'btn btn-danger', type: 'button', onClick: () => {
          if (window.confirm('모든 진행 기록(수집 자료, 해결한 미션, 작성한 코드)을 지울까요?')) {
            this.close();
            onReset();
          }
        } }, '진행 기록 초기화'),
        h('button', { class: 'btn btn-ghost', type: 'button', onClick: () => this.close() }, '닫기'),
      ),
    );
  }

  inventory(onOpenPaper: (id: string) => void): void {
    const items = this.room.papers.filter((p) => this.progress.isCollected(p.id));
    this.open(
      'inventory',
      '수집 자료',
      true,
      h('h2', {}, '수집 자료'),
      items.length
        ? h(
            'ul',
            { class: 'inventory-list' },
            items.map((paper) =>
              h(
                'li',
                {},
                h('button', { class: 'inventory-item', type: 'button', onClick: () => {
                  this.close();
                  onOpenPaper(paper.id);
                } },
                  h('strong', {}, paper.title),
                  h('span', {}, paper.variables ? Object.keys(paper.variables).join(', ') : paper.decoy ? '단서 아님' : '규칙'),
                ),
              ),
            ),
          )
        : h('p', { class: 'empty' }, '아직 수집한 종이가 없어요. 방을 둘러보며 종이를 클릭해 보세요.'),
    );
  }

  periodComplete(period: PeriodDef, onContinue: () => void): void {
    this.closeListeners.push(onContinue);
    this.open(
      'celebrate',
      `${period.lockName} 해제`,
      true,
      h('div', { class: 'celebrate-lock', style: { '--lock': period.lockColor } }, period.missions.map((m) => h('span', {}, String(m.digit)))),
      h('h2', {}, `${period.lockName}가 열렸다!`),
      h('p', {}, `${period.label} "${period.title}" 미션을 모두 해결했어요.`),
      h('div', { class: 'dialog-actions' }, h('button', { class: 'btn btn-primary', type: 'button', onClick: () => this.close() }, '계속하기')),
    );
  }

  escaped(onClose: () => void): void {
    this.closeListeners.push(onClose);
    const total = this.room.periods.reduce((s, p) => s + p.missions.length, 0);
    const attempts = this.room.periods.flatMap((p) => p.missions).reduce((s, m) => s + this.progress.attempts(m.id), 0);
    const date = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
    this.open(
      'escaped',
      '탈출 성공',
      true,
      h('p', { class: 'eyebrow' }, '탈출 인증서'),
      h('h1', {}, '탈출 성공!'),
      h('p', { class: 'cert-name' }, this.progress.playerName || '이름 없는 탈출자'),
      h('p', {}, `${this.room.title}의 자물쇠 ${this.room.periods.length}개를 Python으로 모두 열었습니다.`),
      h(
        'dl',
        { class: 'cert-stats' },
        h('div', {}, h('dt', {}, '해결한 미션'), h('dd', {}, `${total}개`)),
        h('div', {}, h('dt', {}, '플레이 시간'), h('dd', {}, formatDuration(this.progress.activeMs))),
        h('div', {}, h('dt', {}, '제출 횟수'), h('dd', {}, `${attempts}회`)),
        h('div', {}, h('dt', {}, '사용한 힌트'), h('dd', {}, `${this.progress.totalHints()}개`)),
      ),
      h('p', { class: 'fine' }, date),
      h('div', { class: 'dialog-actions' }, h('button', { class: 'btn btn-primary', type: 'button', onClick: () => this.close() }, '방 둘러보기')),
    );
  }
}

function savedSolvedCount(roomId: string): number {
  try {
    const raw = localStorage.getItem(`python-escape:${roomId}`);
    if (!raw) return 0;
    return Object.keys((JSON.parse(raw) as { solved?: Record<string, unknown> }).solved ?? {}).length;
  } catch {
    return 0;
  }
}
