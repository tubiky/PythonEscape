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
  type?: 'run';
  id: number;
  setup: string;
  code: string;
  harness: string;
}

export interface CompletionItem {
  label: string;
  /** CodeMirror 아이콘 종류 (function, method, property, variable, class, namespace, keyword, text) */
  type: string;
  detail?: string;
}

export interface CompletionList {
  items: CompletionItem[];
  /** 후보가 너무 많아 잘렸으면 true: 글자를 더 치면 다시 물어봐야 함 */
  truncated: boolean;
}

/** 자동완성 요청. line은 1부터, column은 그 줄의 글자 위치(0부터) */
export interface CompleteRequest {
  type: 'complete';
  id: number;
  setup: string;
  code: string;
  line: number;
  column: number;
}

/** 워커를 띄운 직후 한 번 보내는 설정 */
export interface WorkerInit {
  type: 'init';
  /** 미리 내려받을 패키지 (예: pandas, matplotlib) */
  packages: string[];
  /** matplotlib 한글 글꼴 주소 (절대 URL) */
  fontUrl: string | null;
  /** Jedi 자동완성을 미리 준비할지 */
  completion: boolean;
}

export type WorkerResponse =
  | { type: 'ready' }
  | { type: 'progress'; message: string }
  | { type: 'load-error'; message: string }
  | { type: 'result'; id: number; result: RunResult }
  /** result가 null이면 자동완성 엔진이 아직 준비되지 않은 것 */
  | { type: 'completions'; id: number; result: CompletionList | null };
