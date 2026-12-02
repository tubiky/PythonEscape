/// <reference types="vite/client" />

declare module '*.py?raw' {
  const source: string;
  export default source;
}

interface ThreeGameDiagnostics {
  frame: number;
  elapsed: number;
  score: number;
  targetScore: number;
  complete: boolean;
  runner: string;
  collected: number;
  notebookOpen: boolean;
  doorProgress: number;
  camera: { yaw: number; pitch: number; fov: number };
  renderer: {
    calls: number;
    triangles: number;
    geometries: number;
    textures: number;
  };
  canvas: {
    clientWidth: number;
    clientHeight: number;
    width: number;
    height: number;
    dpr: number;
  };
}

interface ThreeGameTestHooks {
  seed(value: number): void | Promise<void>;
  setState(name: string): { state: string } | Promise<{ state: string }>;
  setPausedForScreenshot(paused: boolean): void | Promise<void>;
  setReducedMotion(enabled: boolean): void | Promise<void>;
  hideDebugUi(hidden: boolean): void | Promise<void>;
}

interface PyEscapeDevHooks {
  verifyAll(): Promise<Record<string, string>>;
  runRaw(setup: string, code: string): Promise<unknown>;
  complete(setup: string, code: string, line: number, column: number): Promise<import('./python/protocol').CompletionList | null>;
  look(yaw: number, pitch: number, fov?: number): void;
  projectPaper(id: string): { x: number; y: number; visible: boolean } | null;
  isContainerOpen(id: string): boolean;
  openContainer(id: string, open?: boolean): void;
  lookAtContainer(id: string): void;
  lookAtPaper(id: string): void;
  runMission(missionId: string, code?: string, variant?: number): Promise<import('./python/protocol').RunResult>;
  checkCode(missionId: string, code: string): Promise<string>;
}

interface Window {
  __THREE_GAME_DIAGNOSTICS__?: ThreeGameDiagnostics;
  __THREE_GAME_TEST_HOOKS__?: ThreeGameTestHooks;
  __PY_ESCAPE__?: PyEscapeDevHooks;
}
