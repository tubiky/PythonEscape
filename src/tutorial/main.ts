import './tutorial.css';
import { toPython } from '../content/pyValue';
import type { MissionDef, RoomDef } from '../content/types';
import { checkMission, type CheckOutcome } from '../python/checker';
import { explainError } from '../python/errors';
import { PythonRunner } from '../python/PythonRunner';
import type { PyError, RunResult } from '../python/protocol';
import { CodeEditor } from '../ui/Editor';
import { h, rich } from '../ui/dom';
import { GROUPS, LESSONS, type Block, type Exercise, type Lesson } from './lessons';

const GAME_URL = '../?room=code-lab';
const STORAGE_KEY = 'python-escape-tutorial:p1';

interface Saved {
  solved: string[];
  code: Record<string, string>;
}

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<Saved>;
    return { solved: Array.isArray(raw.solved) ? raw.solved : [], code: raw.code ?? {} };
  } catch {
    return { solved: [], code: {} };
  }
}

const saved = load();
function save(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // 저장이 막힌 브라우저에서도 학습은 계속할 수 있습니다
  }
}

const root = document.querySelector<HTMLElement>('#tutorial');
if (!root) throw new Error('Missing #tutorial element.');

const runner = new PythonRunner();
const runButtons: HTMLButtonElement[] = [];
const progressListeners: Array<() => void> = [];

// ───────── 실행 결과 ─────────

function outputBlock(stdout: string): HTMLElement {
  return h('div', { class: 'result-out' }, h('span', {}, '실행 결과'), h('pre', {}, stdout.replace(/\n$/, '') || '(출력 없음)'));
}

function message(kind: 'good' | 'warn' | 'bad', title: string, detail = ''): HTMLElement {
  return h('div', { class: `result-msg ${kind}` }, h('strong', { html: rich(title) }), detail ? h('p', { html: rich(detail) }) : null);
}

function errorBlock(error: PyError): HTMLElement {
  const info = explainError(error);
  const block = message('bad', info.line ? `${info.line}번째 줄: ${info.title}` : info.title, info.detail);
  block.append(h('code', { class: 'original' }, info.original));
  return block;
}

function showRun(editor: CodeEditor, result: HTMLElement, run: RunResult): void {
  editor.markErrorLine(run.error?.line ?? null);
  result.replaceChildren(...(run.stdout || run.ok ? [outputBlock(run.stdout)] : []), ...(run.error ? [errorBlock(run.error)] : []));
}

function runButton(label: string, kind: string, onClick: () => void): HTMLButtonElement {
  const button = h('button', { class: `btn ${kind}`, type: 'button', disabled: true, onClick }, label);
  runButtons.push(button);
  return button;
}

/** 실행기가 준비되지 않았거나 다른 코드를 실행 중이면 단축키도 무시합니다. */
async function whenIdle(result: HTMLElement, task: () => Promise<void>): Promise<void> {
  if (runner.status !== 'ready') return;
  result.replaceChildren(h('p', { class: 'result-wait' }, '실행 중…'));
  try {
    await task();
  } catch (error) {
    result.replaceChildren(message('bad', '실행하지 못했어요', String(error)));
  }
}

// ───────── 본문 조각 ─────────

function tryBlock(code: string): HTMLElement {
  const host = h('div', { class: 'editor' });
  const result = h('div', { class: 'result', 'aria-live': 'polite' });
  const run = () => void whenIdle(result, async () => showRun(editor, result, await runner.run('', editor.code)));
  const editor = new CodeEditor(host, () => undefined, run, run);
  editor.setCode(code);
  return h(
    'div',
    { class: 'code-box try' },
    h('div', { class: 'code-bar' }, h('span', {}, '예제 · 고쳐서 실행해도 돼요'), runButton('▶ 실행', 'btn-dark', run)),
    host,
    result,
  );
}

function tableBlock(columns: string[], rows: string[][]): HTMLElement {
  return h(
    'div',
    { class: 'table-wrap' },
    h(
      'table',
      {},
      h('thead', {}, h('tr', {}, columns.map((c) => h('th', { scope: 'col' }, c)))),
      h('tbody', {}, rows.map((row) => h('tr', {}, row.map((cell) => h('td', { html: rich(cell) }))))),
    ),
  );
}

/** 글자 칸 그림: 한 글자 고르기(index) 또는 시작:끝 범위 고르기(slice) */
function cellsBlock(mode: 'index' | 'slice', name: string, text: string): HTMLElement {
  const chars = [...text];
  const readout = h('p', { class: 'cells-readout', 'aria-live': 'polite' });
  const cells = chars.map((ch, i) => {
    const inner = [h('span', { class: 'cell-n' }, String(i)), h('span', { class: 'cell-ch' }, ch), h('span', { class: 'cell-n' }, String(i - chars.length))];
    return mode === 'index'
      ? h('button', { class: 'cell', type: 'button', 'aria-label': `${i}번 글자 ${ch}`, onClick: () => pick(i) }, inner)
      : h('div', { class: 'cell' }, inner);
  });
  const show = (from: number, to: number, code: string, value: string) => {
    cells.forEach((cell, i) => {
      cell.classList.toggle('on', i >= from && i < to);
      if (mode === 'index') cell.setAttribute('aria-pressed', String(i === from));
    });
    readout.innerHTML = rich(`${code} → `);
    readout.append(value ? h('code', { class: 'value' }, `"${value}"`) : '빈 문자열 (시작이 끝보다 작아야 해요)');
  };
  const pick = (i: number) => show(i, i + 1, `\`${name}[${i}]\` 또는 \`${name}[${i - chars.length}]\``, chars[i]);
  const strip = h('div', { class: 'cells-strip' }, cells);

  if (mode === 'index') {
    pick(0);
    return h('div', { class: 'cells' }, strip, readout);
  }

  const range = { start: 0, end: 3 };
  const update = () => show(range.start, range.end, `\`${name}[${range.start}:${range.end}]\``, text.slice(range.start, Math.max(range.start, range.end)));
  const stepper = (key: 'start' | 'end', label: string) => {
    const value = h('output', {}, String(range[key]));
    const move = (delta: number) => {
      range[key] = Math.min(chars.length, Math.max(0, range[key] + delta));
      value.textContent = String(range[key]);
      update();
    };
    return h(
      'div',
      { class: 'stepper', role: 'group', 'aria-label': `${label} 번호` },
      h('span', {}, label),
      h('button', { type: 'button', 'aria-label': `${label} 번호 줄이기`, onClick: () => move(-1) }, '−'),
      value,
      h('button', { type: 'button', 'aria-label': `${label} 번호 늘리기`, onClick: () => move(1) }, '+'),
    );
  };
  update();
  return h('div', { class: 'cells' }, strip, h('div', { class: 'steppers' }, stepper('start', '시작'), stepper('end', '끝')), readout);
}

function renderBlock(block: Block): HTMLElement {
  if (block.type === 'text') return h('p', { html: rich(block.text) });
  if (block.type === 'note') return h('p', { class: 'note', html: rich(block.text) });
  if (block.type === 'table') return tableBlock(block.columns, block.rows);
  if (block.type === 'try') return tryBlock(block.code);
  return cellsBlock(block.mode, block.name, block.text);
}

// ───────── 연습 문제 ─────────

/** 게임의 채점기(checkMission)를 그대로 쓰기 위해 연습 문제를 방·미션 모양으로 감쌉니다. */
function asMission(id: string, exercise: Exercise): { room: RoomDef; mission: MissionDef } {
  const room: RoomDef = {
    id: 'tutorial', title: '', subtitle: '', level: '', summary: '', downloadNote: '', intro: [], periods: [],
    theme: { wall: '', lower: '', rug: '', props: 'lab', terminal: '' },
    papers: [{ id: 'given', title: '', style: 'sheet', position: [0, 0, 0], rotation: [0, 0, 0], where: '', blocks: [], variables: exercise.variables }],
  };
  const mission: MissionDef = {
    id, title: '', topic: '', story: '', clue: '', digit: 0, papers: ['given'],
    task: exercise.task, starter: exercise.starter, solution: exercise.solution,
    hiddenVariants: exercise.hiddenVariants, requires: exercise.requires, hints: exercise.hints,
  };
  return { room, mission };
}

function outcomeMessage(outcome: CheckOutcome): HTMLElement | null {
  switch (outcome.status) {
    case 'pass':
      return message('good', '정답이에요!');
    case 'requirement':
      return message('warn', '조금만 더 고쳐 보세요', outcome.message);
    case 'mismatch':
      return outcome.gotLines !== outcome.expectedLines
        ? message('warn', '출력한 줄 수가 달라요', `${outcome.expectedLines}줄이 나와야 하는데 ${outcome.gotLines}줄이 나왔어요.`)
        : message('warn', `${outcome.lineNumber}번째 줄이 달라요`, '위의 “이렇게 나와야 해요”와 한 글자씩 비교해 보세요. 공백도 같아야 해요.');
    case 'hidden':
      return message('warn', '변수 값을 바꾸면 결과가 달라져요', '지금 값에서는 맞지만, 다른 값으로 검사하니 틀렸어요. 답을 직접 적지 말고 준비된 변수로 만들어 보세요.');
    case 'internal':
      return message('bad', '채점하지 못했어요', outcome.message);
    case 'error':
      return null;
  }
}

function exerciseBlock(lesson: Lesson): HTMLElement {
  const { exercise } = lesson;
  const { room, mission } = asMission(lesson.id, exercise);
  const setup = Object.entries(exercise.variables ?? {}).map(([k, v]) => `${k} = ${toPython(v)}`).join('\n');
  const host = h('div', { class: 'editor' });
  const result = h('div', { class: 'result', 'aria-live': 'polite' });

  const run = () => void whenIdle(result, async () => showRun(editor, result, await runner.run(setup, editor.code)));
  const submit = () => void whenIdle(result, async () => {
    const outcome = await checkMission(runner, room, mission, editor.code);
    if (outcome.status === 'internal') result.replaceChildren();
    else showRun(editor, result, outcome.result);
    const note = outcomeMessage(outcome);
    if (note) result.append(note);
    if (outcome.status === 'pass' && !saved.solved.includes(lesson.id)) {
      saved.solved.push(lesson.id);
      save();
      progressListeners.forEach((listener) => listener());
    }
  });
  const editor = new CodeEditor(host, (code) => { saved.code[lesson.id] = code; save(); }, run, submit);
  editor.setCode(saved.code[lesson.id] ?? exercise.starter);

  const hintList = h('ol', { class: 'hints' });
  const hintButton = h('button', { class: 'btn btn-line', type: 'button' });
  const labelHint = () => {
    const left = exercise.hints.length - hintList.children.length;
    hintButton.textContent = `힌트 보기 (${left})`;
    hintButton.hidden = left === 0;
  };
  hintButton.addEventListener('click', () => {
    hintList.append(h('li', { html: rich(exercise.hints[hintList.children.length]) }));
    labelHint();
  });
  labelHint();

  const badge = h('span', { class: 'done-badge' }, '✓ 해결');
  const section = h(
    'section',
    { class: 'exercise', 'aria-label': `${lesson.title} 연습` },
    h('div', { class: 'exercise-head' }, h('h4', {}, '연습'), badge),
    exercise.lead ? h('p', { html: rich(exercise.lead) }) : null,
    exercise.task.length > 1 ? h('ol', { class: 'task' }, exercise.task.map((t) => h('li', { html: rich(t) }))) : h('p', { html: rich(exercise.task[0]) }),
    h(
      'div',
      { class: 'given' },
      setup ? h('div', {}, h('span', {}, '준비된 변수'), h('pre', {}, setup)) : null,
      h('div', {}, h('span', {}, '이렇게 나와야 해요'), h('pre', {}, exercise.expected)),
    ),
    h(
      'div',
      { class: 'code-box' },
      h(
        'div',
        { class: 'code-bar' },
        h('button', { class: 'btn btn-dark', type: 'button', onClick: () => { editor.setCode(exercise.starter); result.replaceChildren(); } }, '처음 코드로'),
        h('div', { class: 'code-actions' }, runButton('▶ 실행', 'btn-dark', run), runButton('제출하기', 'btn-primary', submit)),
      ),
      host,
      result,
    ),
    hintList,
    hintButton,
  );
  const sync = () => {
    badge.hidden = !saved.solved.includes(lesson.id);
  };
  progressListeners.push(sync);
  sync();
  return section;
}

// ───────── 페이지 ─────────

const status = h('span', { class: 'status', role: 'status' });
const count = h('span', { class: 'count' });
const bar = h('div', { class: 'bar' }, h('i', {}));

const navItems = new Map<string, HTMLElement>();
const nav = h(
  'nav',
  { class: 'toc', 'aria-label': '차례' },
  GROUPS.flatMap((group) => [
    h('p', {}, group.mission),
    h('ol', {}, group.lessons.map((lesson) => {
      const link = h('a', { href: `#${lesson.id}` }, lesson.title);
      navItems.set(lesson.id, link);
      return h('li', {}, link);
    })),
  ]),
);

const main = h(
  'main',
  {},
  h(
    'header',
    { class: 'intro' },
    h('h1', {}, '1차시 미션, 들어가기 전에'),
    h('p', {}, '파이썬 방탈출의 첫 번째 자물쇠를 여는 데 필요한 출력, 변수, 문자열을 익혀요. Python을 처음 써 봐도 괜찮아요.'),
    h('p', {}, '예제를 실행해 보고, 연습을 풀고, 다음으로 넘어가세요. 설치할 것은 없고, 푼 기록은 이 브라우저에 저장돼요.'),
  ),
  GROUPS.map((group) =>
    h(
      'section',
      { class: 'group', 'aria-labelledby': `group-${group.id}` },
      h('div', { class: 'group-head' }, h('p', {}, group.mission), h('h2', { id: `group-${group.id}` }, group.title)),
      group.lessons.map((lesson) =>
        h('article', { class: 'lesson', id: lesson.id }, h('h3', {}, lesson.title), lesson.blocks.map(renderBlock), exerciseBlock(lesson)),
      ),
      h(
        'div',
        { class: 'ready' },
        h('p', { html: rich(group.ready) }),
        h('a', { class: `btn ${group.id === 'final' ? 'btn-primary' : 'btn-line'}`, href: GAME_URL }, group.id === 'final' ? '방탈출 시작하기' : '게임으로 가기'),
      ),
    ),
  ),
);

root.append(
  h(
    'div',
    { class: 'topbar' },
    h('strong', {}, '1차시 튜토리얼'),
    status,
    h('div', { class: 'progress' }, count, bar),
    h('a', { class: 'btn btn-top', href: GAME_URL }, '게임으로'),
  ),
  h('div', { class: 'page' }, nav, main),
);

const syncProgress = () => {
  const done = LESSONS.filter((lesson) => saved.solved.includes(lesson.id)).length;
  count.textContent = `연습 ${done}/${LESSONS.length}`;
  bar.querySelector('i')!.style.width = `${(done / LESSONS.length) * 100}%`;
  for (const lesson of LESSONS) navItems.get(lesson.id)!.classList.toggle('done', saved.solved.includes(lesson.id));
};
progressListeners.push(syncProgress);
syncProgress();

runner.onStatus((state) => {
  status.dataset.state = state;
  status.textContent = {
    loading: 'Python 준비 중… (처음엔 약 10MB)',
    ready: 'Python 준비 완료',
    running: '실행 중…',
    error: 'Python을 불러오지 못했어요. 인터넷을 확인하고 새로고침하세요.',
  }[state];
  for (const button of runButtons) button.disabled = state !== 'ready';
});

// 본문을 스크립트로 그리므로, 주소의 #연습이름 위치로 직접 이동합니다.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
