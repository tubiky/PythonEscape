import type { CompleteRequest, CompletionList, RunResult, WorkerInit, WorkerRequest, WorkerResponse } from './protocol';

export type RunnerStatus = 'loading' | 'ready' | 'running' | 'error';

const BASE_TIMEOUT_MS = 6000;
const IMPORT_TIMEOUT_MS = 90000;
const PRELOADED_TIMEOUT_MS = 20000;
const COMPLETE_TIMEOUT_MS = 4000;

export interface RunnerOptions {
  /** 워커 시작 시 미리 내려받을 패키지 */
  packages?: string[];
  /** matplotlib 한글 글꼴 주소 */
  fontUrl?: string | null;
  /** Jedi 자동완성을 쓸지 (심화 코스) */
  completion?: boolean;
}

interface Pending {
  resolve: (result: RunResult) => void;
  timer: number;
}

/**
 * Pyodide를 Web Worker에서 실행합니다.
 * 무한 반복 등으로 시간이 초과되면 워커를 종료하고 새로 띄웁니다.
 */
export class PythonRunner {
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<number, Pending>();
  private completions = new Map<number, (result: CompletionList | null) => void>();
  private queue: Promise<unknown> = Promise.resolve();
  private statusValue: RunnerStatus = 'loading';
  private listeners = new Set<(status: RunnerStatus, detail?: string) => void>();
  private readyResolvers: Array<() => void> = [];

  constructor(private readonly options: RunnerOptions = {}) {
    this.spawn();
  }

  get status(): RunnerStatus {
    return this.statusValue;
  }

  onStatus(listener: (status: RunnerStatus, detail?: string) => void): () => void {
    this.listeners.add(listener);
    listener(this.statusValue);
    return () => this.listeners.delete(listener);
  }

  whenReady(): Promise<void> {
    if (this.statusValue === 'ready' || this.statusValue === 'running') return Promise.resolve();
    return new Promise((resolve) => this.readyResolvers.push(resolve));
  }

  /** 실행 요청은 한 번에 하나씩 순서대로 처리합니다. */
  run(setup: string, code: string, harness = ''): Promise<RunResult> {
    const task = this.queue.then(() => this.runNow(setup, code, harness));
    this.queue = task.catch(() => undefined);
    return task;
  }

  /**
   * 커서 위치의 자동완성 후보를 묻습니다. 실행기가 바쁘거나 엔진이 아직 준비되지 않았으면 null.
   * 실행 요청과 달리 줄을 서지 않고 바로 보냅니다.
   */
  complete(setup: string, code: string, line: number, column: number): Promise<CompletionList | null> {
    const worker = this.worker;
    if (!worker || !this.options.completion || this.statusValue !== 'ready') return Promise.resolve(null);
    const id = this.nextId++;
    return new Promise((resolve) => {
      const timer = window.setTimeout(() => finish(null), COMPLETE_TIMEOUT_MS);
      const finish = (result: CompletionList | null) => {
        window.clearTimeout(timer);
        this.completions.delete(id);
        resolve(result);
      };
      this.completions.set(id, finish);
      const request: CompleteRequest = { type: 'complete', id, setup, code, line, column };
      worker.postMessage(request);
    });
  }

  dispose(): void {
    this.worker?.terminate();
    this.worker = null;
  }

  private setStatus(status: RunnerStatus, detail?: string): void {
    this.statusValue = status;
    for (const listener of this.listeners) listener(status, detail);
    if (status === 'ready') {
      const resolvers = this.readyResolvers.splice(0);
      for (const resolve of resolvers) resolve();
    }
  }

  private spawn(): void {
    for (const finish of [...this.completions.values()]) finish(null);
    this.setStatus('loading');
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const message = event.data;
      if (message.type === 'ready') this.setStatus('ready');
      else if (message.type === 'progress') this.setStatus('loading', message.message);
      else if (message.type === 'load-error') this.setStatus('error', message.message);
      else if (message.type === 'completions') this.completions.get(message.id)?.(message.result);
      else {
        const entry = this.pending.get(message.id);
        if (!entry) return;
        window.clearTimeout(entry.timer);
        this.pending.delete(message.id);
        entry.resolve(message.result);
      }
    };
    worker.onerror = (event) => {
      this.setStatus('error', event.message || 'Python 실행기를 불러오지 못했어요.');
    };
    this.worker = worker;
    const init: WorkerInit = {
      type: 'init',
      packages: this.options.packages ?? [],
      fontUrl: this.options.fontUrl ?? null,
      completion: this.options.completion ?? false,
    };
    worker.postMessage(init);
  }

  private async runNow(setup: string, code: string, harness: string): Promise<RunResult> {
    await this.whenReady();
    const worker = this.worker;
    if (!worker) throw new Error('Python 실행기가 없습니다.');
    const id = this.nextId++;
    const hasImport = /^\s*(import|from)\s+\w/m.test(code);
    // 패키지를 미리 받아 둔 경우 import는 빠르므로 무한 반복을 일찍 끊습니다.
    const preloaded = (this.options.packages ?? []).length > 0;
    const timeout = hasImport ? (preloaded ? PRELOADED_TIMEOUT_MS : IMPORT_TIMEOUT_MS) : BASE_TIMEOUT_MS;
    this.setStatus('running');

    const result = await new Promise<RunResult>((resolve) => {
      const timer = window.setTimeout(() => {
        this.pending.delete(id);
        worker.terminate();
        this.worker = null;
        this.spawn();
        resolve({
          ok: false,
          stdout: '',
          nodes: [],
          calls: [],
          defs: [],
          figures: [],
          error: {
            type: 'Timeout',
            message: `${Math.round(timeout / 1000)}초 안에 끝나지 않았어요.`,
            line: null,
            text: null,
            stage: 'code',
          },
        });
      }, timeout);
      this.pending.set(id, { resolve, timer });
      const request: WorkerRequest = { id, setup, code, harness };
      worker.postMessage(request);
    });

    if (this.statusValue === 'running') this.setStatus('ready');
    return result;
  }
}
