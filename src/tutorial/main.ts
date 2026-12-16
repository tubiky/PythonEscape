import './tutorial.css';
import { toPython, toPythonPretty } from '../content/pyValue';
import type { MissionDef, PyValue, RoomDef } from '../content/types';
import { checkMission, checkRequirements, type CheckOutcome } from '../python/checker';
import { explainError } from '../python/errors';
import { PythonRunner } from '../python/PythonRunner';
import type { PyError, RunResult } from '../python/protocol';
import { CodeEditor } from '../ui/Editor';
import { h, rich } from '../ui/dom';
import { lessonsOf, PARTS } from './lessons';
import { loadTutorialProgress, saveTutorialProgress } from './progress';
import type { Block, Exercise, Lesson, TutorialPart } from './types';

const part = PARTS.find((p) => p.id === new URLSearchParams(location.search).get('part')) ?? PARTS[0];
const nextPart: TutorialPart | undefined = PARTS[PARTS.indexOf(part) + 1];
const lessons = lessonsOf(part);
const partUrl = (p: TutorialPart) => `./?part=${p.id}`;
const gameUrl = `../?room=${part.room}`;

const saved = loadTutorialProgress();
const save = () => saveTutorialProgress(saved);

const root = document.querySelector<HTMLElement>('#tutorial');
if (!root) throw new Error('Missing #tutorial element.');

const runner = new PythonRunner({
  packages: part.packages,
  fontUrl: part.packages.includes('matplotlib') ? new URL('../fonts/NanumGothic-subset.ttf', document.baseURI).href : null,
});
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

/** 채점할 때 코드 뒤에 덧붙는 그래프 요약(runner.py의 _chart_summary)의 첫 줄 */
const CHART_MARK = '=== 그래프 검사 ===';
const FREE_HARNESS = `__chart_summary()
print("가장 긴 표:", max([len(v) for v in list(globals().values()) if type(v).__name__ == "DataFrame"], default=0))`;

const figureImages = (figures: string[], alt: string) =>
  figures.map((data) => h('img', { class: 'figure', src: `data:image/png;base64,${data}`, alt }));

function showRun(editor: CodeEditor, result: HTMLElement, run: RunResult): void {
  editor.markErrorLine(run.error?.line ?? null);
  const printed = run.stdout.split(CHART_MARK)[0];
  result.replaceChildren(
    ...(printed || (run.ok && !run.figures.length) ? [outputBlock(printed)] : []),
    ...figureImages(run.figures, '내 코드로 그린 그래프'),
    ...(run.error ? [errorBlock(run.error)] : []),
  );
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

/** 준비된 변수 보여 주기. CSV처럼 여러 줄인 문자열은 줄을 나눠 보여 줍니다. */
function givenVariables(variables: Record<string, PyValue>): HTMLElement {
  const text = Object.entries(variables)
    .map(([name, value]) => (typeof value === 'string' && value.includes('\n') ? `${name} = """${value}"""` : toPythonPretty(name, value)))
    .join('\n');
  return h('div', {}, h('span', {}, '준비된 변수'), h('pre', { tabindex: '0' }, text));
}

const setupCode = (variables: Record<string, PyValue> = {}) =>
  Object.entries(variables).map(([name, value]) => `${name} = ${toPython(value)}`).join('\n');

function tryBlock(code: string, variables?: Record<string, PyValue>): HTMLElement {
  const host = h('div', { class: 'editor' });
  const result = h('div', { class: 'result', 'aria-live': 'polite' });
  const run = () => void whenIdle(result, async () => showRun(editor, result, await runner.run(setupCode(variables), editor.code)));
  const editor = new CodeEditor(host, () => undefined, run, run);
  editor.setCode(code);
  return h(
    'div',
    { class: 'code-box try' },
    h('div', { class: 'code-bar' }, h('span', {}, '예제 · 고쳐서 실행해도 돼요'), runButton('▶ 실행', 'btn-dark', run)),
    variables ? h('div', { class: 'given given-dark' }, givenVariables(variables)) : null,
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
  if (block.type === 'try') return tryBlock(block.code, block.variables);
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
    task: exercise.task, starter: exercise.starter, solution: exercise.solution, harness: exercise.chart ? '__chart_summary()' : undefined,
    hiddenVariants: exercise.hiddenVariants, requires: exercise.requires, hints: exercise.hints,
  };
  return { room, mission };
}

/** 정답이 정해지지 않은 연습: 표, 그래프, 결론을 갖췄는지만 확인합니다. */
async function checkFree(exercise: Exercise, code: string): Promise<{ result: RunResult; problem: string | null }> {
  const result = await runner.run('', code, FREE_HARNESS);
  const [printed, chart = ''] = result.stdout.split(CHART_MARK);
  const rows = Number(/가장 긴 표: (\d+)/.exec(chart)?.[1] ?? 0);
  let problem = checkRequirements(result, exercise.requires);
  if (!problem && rows < 5) problem = `표가 ${rows}줄이에요. 5줄 이상으로 늘려 보세요.`;
  if (!problem && /그림: 0개/.test(chart)) problem = '아직 그래프가 없어요. 알맞은 그래프를 하나 그려 보세요.';
  if (!problem && /(제목|축 이름) 없음/.test(chart)) problem = '그래프에 제목, x축 이름, y축 이름을 모두 붙이세요.';
  if (!problem && !printed.trim()) problem = '알게 된 점을 `print()`로 한 문장 출력하세요.';
  return { result, problem };
}

function outcomeMessage(outcome: CheckOutcome): HTMLElement | null {
  switch (outcome.status) {
    case 'pass':
      return message('good', '정답이에요!');
    case 'requirement':
      return message('warn', '조금만 더 고쳐 보세요', outcome.message);
    case 'mismatch': {
      const chartLine = outcome.result.stdout.split('\n').indexOf(CHART_MARK);
      if (chartLine >= 0 && outcome.lineNumber > chartLine) {
        return message('warn', '그래프가 목표와 달라요', `“목표 그래프 보기”와 비교해 보세요. 달라진 부분: \`${outcome.got.trim()}\``);
      }
      return outcome.gotLines !== outcome.expectedLines
        ? message('warn', '출력한 줄 수가 달라요', `${outcome.expectedLines}줄이 나와야 하는데 ${outcome.gotLines}줄이 나왔어요.`)
        : message('warn', `${outcome.lineNumber}번째 줄이 달라요`, '위의 “이렇게 나와야 해요”와 한 글자씩 비교해 보세요. 공백도 같아야 해요.');
    }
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
  const setup = setupCode(exercise.variables);
  const host = h('div', { class: 'editor' });
  const result = h('div', { class: 'result', 'aria-live': 'polite' });

  const run = () => void whenIdle(result, async () => showRun(editor, result, await runner.run(setup, editor.code)));
  const markSolved = () => {
    if (saved.solved.includes(lesson.id)) return;
    saved.solved.push(lesson.id);
    save();
    progressListeners.forEach((listener) => listener());
  };
  const submit = () => void whenIdle(result, async () => {
    if (exercise.free) {
      const free = await checkFree(exercise, editor.code);
      showRun(editor, result, free.result);
      if (!free.result.ok) return;
      result.append(free.problem ? message('warn', '조금만 더 채워 보세요', free.problem) : message('good', '나만의 분석을 완성했어요!'));
      if (!free.problem) markSolved();
      return;
    }
    const outcome = await checkMission(runner, room, mission, editor.code);
    if (outcome.status === 'internal') result.replaceChildren();
    else showRun(editor, result, outcome.result);
    const note = outcomeMessage(outcome);
    if (note) result.append(note);
    if (outcome.status === 'pass') markSolved();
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

  const target = h('div', { class: 'target', 'aria-live': 'polite' });
  const showTarget = () => void whenIdle(target, async () => {
    const run = await runner.run(setup, exercise.solution);
    target.replaceChildren(...figureImages(run.figures, `${lesson.title} 목표 그래프`));
    targetButton.hidden = true;
  });
  const targetButton = runButton('목표 그래프 보기', 'btn-line', showTarget);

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
      exercise.variables ? givenVariables(exercise.variables) : null,
      exercise.expected ? h('div', {}, h('span', {}, '이렇게 나와야 해요'), h('pre', {}, exercise.expected)) : null,
    ),
    exercise.chart && !exercise.free ? [targetButton, target] : null,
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
  part.groups.flatMap((group) => [
    h('p', {}, group.title),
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
    h(
      'nav',
      { class: 'parts', 'aria-label': '튜토리얼 단계' },
      PARTS.map((p, i) => {
        const all = lessonsOf(p);
        const done = h('span', {});
        const sync = () => {
          done.textContent = `${all.filter((lesson) => saved.solved.includes(lesson.id)).length}/${all.length}`;
        };
        progressListeners.push(sync);
        sync();
        return h('a', { href: partUrl(p), 'aria-current': p === part ? 'page' : null }, h('strong', {}, `${i + 1}. ${p.name}`), done);
      }),
    ),
    h('h1', {}, part.title),
    part.intro.map((line) => h('p', { html: rich(line) })),
    h('p', {}, '예제를 실행해 보고, 연습을 풀고, 다음으로 넘어가세요. 설치할 것은 없고, 푼 기록은 이 브라우저에 저장돼요.'),
  ),
  part.groups.map((group, i) =>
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
        h(
          'div',
          { class: 'ready-links' },
          h('a', { class: `btn ${i === part.groups.length - 1 && !nextPart ? 'btn-primary' : 'btn-line'}`, href: gameUrl }, i === part.groups.length - 1 ? '방탈출 시작하기' : '게임으로 가기'),
          i === part.groups.length - 1 && nextPart ? h('a', { class: 'btn btn-primary', href: partUrl(nextPart) }, `다음 단계: ${nextPart.name}`) : null,
        ),
      ),
    ),
  ),
);

root.append(
  h(
    'div',
    { class: 'topbar' },
    h('strong', {}, '파이썬 튜토리얼'),
    status,
    h('div', { class: 'progress' }, count, bar),
    h('a', { class: 'btn btn-top', href: gameUrl }, '게임으로'),
  ),
  h('div', { class: 'page' }, nav, main),
);

document.title = `파이썬 방탈출 튜토리얼 · ${part.title}`;

const syncProgress = () => {
  const done = lessons.filter((lesson) => saved.solved.includes(lesson.id)).length;
  count.textContent = `연습 ${done}/${lessons.length}`;
  bar.querySelector('i')!.style.width = `${(done / lessons.length) * 100}%`;
  for (const lesson of lessons) navItems.get(lesson.id)!.classList.toggle('done', saved.solved.includes(lesson.id));
};
progressListeners.push(syncProgress);
syncProgress();

runner.onStatus((state) => {
  status.dataset.state = state;
  status.textContent = {
    loading: `Python 준비 중… (처음엔 약 ${part.packages.length ? 30 : 10}MB)`,
    ready: 'Python 준비 완료',
    running: '실행 중…',
    error: 'Python을 불러오지 못했어요. 인터넷을 확인하고 새로고침하세요.',
  }[state];
  for (const button of runButtons) button.disabled = state !== 'ready';
});

// 본문을 스크립트로 그리므로, 주소의 #연습이름 위치로 직접 이동합니다.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
