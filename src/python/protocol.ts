export const PYODIDE_VERSION = '314.0.8';
export const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

export interface PyError {
  type: string;
  message: string;
  line: number | null;
  text: string | null;
  stage: 'setup' | 'code' | 'harness';
}

export interface RunResult {
  ok: boolean;
  stdout: string;
  error: PyError | null;
  nodes: string[];
  calls: string[];
  defs: string[];
  /** base64 PNG (matplotlib 그림) */
  figures: string[];
}

export interface WorkerRequest {
  id: number;
  setup: string;
  code: string;
  harness: string;
}

export type WorkerResponse =
  | { type: 'ready' }
  | { type: 'load-error'; message: string }
  | { type: 'result'; id: number; result: RunResult };
