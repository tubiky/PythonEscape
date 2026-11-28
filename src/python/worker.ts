/// <reference lib="webworker" />
import runnerSource from './runner.py?raw';
import { PYODIDE_INDEX_URL, type WorkerRequest, type WorkerResponse } from './protocol';

declare const self: DedicatedWorkerGlobalScope;

interface PyProxyFn {
  (...args: unknown[]): string;
  destroy(): void;
}
interface Pyodide {
  runPython(code: string): unknown;
  loadPackagesFromImports(code: string): Promise<unknown>;
  globals: { get(name: string): PyProxyFn };
}

function post(message: WorkerResponse): void {
  self.postMessage(message);
}

const ready: Promise<Pyodide> = (async () => {
  const mod = (await import(/* @vite-ignore */ `${PYODIDE_INDEX_URL}pyodide.mjs`)) as {
    loadPyodide(options: { indexURL: string }): Promise<Pyodide>;
  };
  const pyodide = await mod.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
  pyodide.runPython(runnerSource);
  return pyodide;
})();

ready.then(
  () => post({ type: 'ready' }),
  (error: unknown) => post({ type: 'load-error', message: String(error) }),
);

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  try {
    const pyodide = await ready;
    const usesMatplotlib = /\bmatplotlib\b/.test(request.code) || /\bmatplotlib\b/.test(request.setup);
    // import 문을 보고 필요한 패키지(matplotlib, numpy 등)를 자동으로 내려받습니다.
    await pyodide.loadPackagesFromImports(`${request.setup}\n${request.code}\n${request.harness}`);
    const run = pyodide.globals.get('__escape_run');
    const json = run(request.setup, request.code, request.harness, usesMatplotlib);
    run.destroy();
    post({ type: 'result', id: request.id, result: JSON.parse(json) });
  } catch (error) {
    post({
      type: 'result',
      id: request.id,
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
