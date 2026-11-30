/// <reference lib="webworker" />
import runnerSource from './runner.py?raw';
import { PYODIDE_INDEX_URL, type CompleteRequest, type CompletionList, type WorkerInit, type WorkerRequest, type WorkerResponse } from './protocol';

declare const self: DedicatedWorkerGlobalScope;

interface PyProxyFn {
  (...args: unknown[]): string;
  destroy(): void;
}
interface Pyodide {
  runPython(code: string): unknown;
  loadPackage(names: string[]): Promise<unknown>;
  loadPackagesFromImports(code: string): Promise<unknown>;
  FS: { mkdirTree(path: string): void; writeFile(path: string, data: Uint8Array): void };
  globals: { get(name: string): PyProxyFn };
}

const FONT_PATH = '/home/pyodide/fonts/NanumGothic.ttf';

function post(message: WorkerResponse): void {
  self.postMessage(message);
}

let resolveInit: (init: WorkerInit) => void;
const initReceived = new Promise<WorkerInit>((resolve) => (resolveInit = resolve));

const ready: Promise<Pyodide> = (async () => {
  const init = await initReceived;
  const mod = (await import(/* @vite-ignore */ `${PYODIDE_INDEX_URL}pyodide.mjs`)) as {
    loadPyodide(options: { indexURL: string }): Promise<Pyodide>;
  };
  const pyodide = await mod.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
  pyodide.runPython(runnerSource);
  if (init.packages.length) {
    post({ type: 'progress', message: `${init.packages.join(', ')} 불러오는 중…` });
    await pyodide.loadPackage(init.packages);
  }
  if (init.fontUrl) {
    try {
      const response = await fetch(init.fontUrl);
      if (!response.ok) throw new Error(String(response.status));
      pyodide.FS.mkdirTree('/home/pyodide/fonts');
      pyodide.FS.writeFile(FONT_PATH, new Uint8Array(await response.arrayBuffer()));
      pyodide.runPython(`__escape_set_font(${JSON.stringify(FONT_PATH)})`);
    } catch {
      // 글꼴이 없어도 그래프는 그려집니다 (한글만 네모로 보임)
    }
  }
  return pyodide;
})();

ready.then(
  () => post({ type: 'ready' }),
  (error: unknown) => post({ type: 'load-error', message: String(error) }),
);

/** 자동완성 엔진(Jedi): 실행기가 준비된 뒤 뒤에서 내려받습니다. 실패하면 null로 남습니다. */
let completer: PyProxyFn | null = null;
void Promise.all([ready, initReceived]).then(async ([pyodide, init]) => {
  if (!init.completion) return;
  try {
    await pyodide.loadPackage(['jedi']);
    const warmup = pyodide.globals.get('__escape_complete_warmup');
    warmup();
    warmup.destroy();
    completer = pyodide.globals.get('__escape_complete');
  } catch {
    completer = null;
  }
}, () => undefined);

function complete(req: CompleteRequest): void {
  let result: CompletionList | null = null;
  if (completer) {
    try {
      result = JSON.parse(completer(req.setup, req.code, req.line, req.column)) as CompletionList;
    } catch {
      result = { items: [], truncated: false };
    }
  }
  post({ type: 'completions', id: req.id, result });
}

self.onmessage = async (event: MessageEvent<WorkerRequest | CompleteRequest | WorkerInit>) => {
  const request = event.data;
  if (request.type === 'init') {
    resolveInit(request);
    return;
  }
  if (request.type === 'complete') {
    complete(request);
    return;
  }
  const req = request as WorkerRequest;
  try {
    const pyodide = await ready;
    const all = `${req.setup}\n${req.code}\n${req.harness}`;
    const usesMatplotlib = /\b(matplotlib|plt)\b/.test(all) || /\.plot\(/.test(all);
    // import 문을 보고 필요한 패키지(matplotlib, numpy 등)를 자동으로 내려받습니다.
    await pyodide.loadPackagesFromImports(all);
    const run = pyodide.globals.get('__escape_run');
    const json = run(req.setup, req.code, req.harness, usesMatplotlib);
    run.destroy();
    post({ type: 'result', id: req.id, result: JSON.parse(json) });
  } catch (error) {
    post({
      type: 'result',
      id: req.id,
      result: {
        ok: false,
        stdout: '',
        nodes: [],
        calls: [],
        defs: [],
        figures: [],
        error: { type: 'InternalError', message: String(error), line: null, text: null, stage: 'code' },
      },
    });
  }
};
