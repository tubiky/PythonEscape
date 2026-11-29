import { describeValue, toPythonPretty } from '../content/pyValue';
import type { PaperBlock, PaperDef } from '../content/types';
import { h, rich } from './dom';

/** 종이를 크게 펼쳐 읽는 창 */
export class PaperModal {
  readonly root: HTMLElement;
  private readonly sheet: HTMLElement;
  private lastFocus: HTMLElement | null = null;
  private onCloseCallback: (() => void) | null = null;

  constructor() {
    this.sheet = h('div', { class: 'paper-sheet', role: 'dialog', 'aria-modal': 'true', tabindex: '-1' });
    this.root = h('div', { class: 'modal-backdrop paper-modal', hidden: true }, this.sheet);
    this.root.addEventListener('pointerdown', (event) => {
      if (event.target === this.root) this.close();
    });
    this.root.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') this.close();
      if (event.key === 'Tab') trapFocus(event, this.sheet);
    });
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  show(paper: PaperDef, collected: boolean, onCollect: () => void, onClose?: () => void): void {
    this.lastFocus = document.activeElement as HTMLElement | null;
    this.onCloseCallback = onClose ?? null;
    const vars = Object.entries(paper.variables ?? {});
    const titleId = `paper-title-${paper.id}`;
    this.sheet.setAttribute('aria-labelledby', titleId);
    this.sheet.dataset.style = paper.style;

    const collectButton = h(
      'button',
      {
        class: `btn ${collected ? 'btn-ghost' : 'btn-collect'}`,
        type: 'button',
        disabled: collected,
        onClick: () => {
          onCollect();
          this.close();
        },
      },
      collected ? '수집 완료' : '수집하기',
    );

    this.sheet.replaceChildren(
      h('button', { class: 'icon-btn paper-close', type: 'button', 'aria-label': '닫기', onClick: () => this.close() }, '✕'),
      h('div', { class: 'paper-where' }, paper.where),
      h('h2', { id: titleId }, paper.title),
      h('div', { class: 'paper-body' }, paper.blocks.map(renderBlock)),
      h(
        'div',
        { class: 'paper-python' },
        vars.length
          ? [
              h('div', { class: 'paper-python-title' }, '수집하면 Python에서 쓸 수 있는 변수'),
              h('ul', { class: 'paper-vars' }, vars.map(([name, value]) => h('li', {}, h('code', {}, name), ` — ${describeValue(value)}`))),
              h('details', {}, h('summary', {}, 'Python 코드로 보기'), h('pre', {}, vars.map(([n, v]) => toPythonPretty(n, v)).join('\n'))),
            ]
          : h('div', { class: 'paper-python-title' }, paper.decoy ? '이 종이에는 Python 변수가 없어요.' : '규칙이 적힌 종이예요. 수집해 두면 미션에서 확인할 수 있어요.'),
      ),
      h('div', { class: 'paper-actions' }, collectButton, h('button', { class: 'btn btn-ghost', type: 'button', onClick: () => this.close() }, '닫기')),
    );
    this.root.hidden = false;
    requestAnimationFrame(() => (collected ? this.sheet : collectButton).focus());
  }

  close(): void {
    if (this.root.hidden) return;
    this.root.hidden = true;
    this.lastFocus?.focus?.();
    const cb = this.onCloseCallback;
    this.onCloseCallback = null;
    cb?.();
  }
}

function renderBlock(block: PaperBlock): HTMLElement {
  switch (block.type) {
    case 'text':
      return h('p', { html: rich(block.text) });
    case 'big':
      return h('div', { class: 'paper-big' }, block.text);
    case 'rule':
      return h('ul', { class: 'paper-rule' }, block.items.map((item) => h('li', {}, item)));
    case 'code':
      return h('pre', { class: `paper-code${block.scroll ? ' scroll' : ''}`, tabindex: block.scroll ? '0' : undefined }, block.text);
    case 'table':
      return h(
        'div',
        { class: `paper-table${block.maxHeight ? ' scroll' : ''}`, tabindex: block.maxHeight ? '0' : undefined },
        h(
          'table',
          {},
          h('thead', {}, h('tr', {}, block.columns.map((c) => h('th', { scope: 'col' }, c)))),
          h('tbody', {}, block.rows.map((row) => h('tr', {}, row.map((cell) => h('td', {}, String(cell)))))),
        ),
      );
  }
}

export function trapFocus(event: KeyboardEvent, container: HTMLElement): void {
  const focusable = [...container.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input, summary, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => el.offsetParent !== null);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}
