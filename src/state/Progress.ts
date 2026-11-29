import type { MissionDef, RoomDef } from '../content/types';

interface SavedProgress {
  version: 1;
  playerName: string;
  startedAt: number | null;
  escapedAt: number | null;
  collected: string[];
  solved: Record<string, { at: number; attempts: number }>;
  attempts: Record<string, number>;
  hints: Record<string, number>;
  code: Record<string, string>;
  /** 처음 본 시각 — 탈출 시간 계산용 */
  activeMs: number;
}

function empty(): SavedProgress {
  return {
    version: 1,
    playerName: '',
    startedAt: null,
    escapedAt: null,
    collected: [],
    solved: {},
    attempts: {},
    hints: {},
    code: {},
    activeMs: 0,
  };
}

/** 진행 상황을 브라우저(localStorage)에 저장합니다. */
export class Progress {
  private data: SavedProgress;
  private readonly key: string;
  private listeners = new Set<() => void>();

  constructor(private readonly room: RoomDef) {
    this.key = `python-escape:${room.id}`;
    this.data = this.load();
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  get playerName(): string {
    return this.data.playerName;
  }

  get started(): boolean {
    return this.data.startedAt !== null;
  }

  get escaped(): boolean {
    return this.data.escapedAt !== null;
  }

  get activeMs(): number {
    return this.data.activeMs;
  }

  start(name: string): void {
    this.data.playerName = name.trim();
    if (this.data.startedAt === null) this.data.startedAt = Date.now();
    this.save();
  }

  addActiveTime(ms: number): void {
    if (this.escaped || !this.started) return;
    this.data.activeMs += ms;
    // 너무 자주 저장하지 않도록 10초마다 기록
    if (Math.floor(this.data.activeMs / 10000) !== Math.floor((this.data.activeMs - ms) / 10000)) this.persist();
  }

  isCollected(paperId: string): boolean {
    return this.data.collected.includes(paperId);
  }

  get collected(): readonly string[] {
    return this.data.collected;
  }

  collect(paperId: string): boolean {
    if (this.isCollected(paperId)) return false;
    this.data.collected.push(paperId);
    this.save();
    return true;
  }

  isSolved(missionId: string): boolean {
    return missionId in this.data.solved;
  }

  solvedAt(missionId: string): number | null {
    return this.data.solved[missionId]?.at ?? null;
  }

  solvedCount(): number {
    return Object.keys(this.data.solved).length;
  }

  missingPapers(mission: MissionDef): string[] {
    return mission.papers.filter((id) => !this.isCollected(id));
  }

  recordAttempt(missionId: string): number {
    this.data.attempts[missionId] = (this.data.attempts[missionId] ?? 0) + 1;
    this.persist();
    return this.data.attempts[missionId];
  }

  attempts(missionId: string): number {
    return this.data.attempts[missionId] ?? 0;
  }

  solve(missionId: string): void {
    if (this.isSolved(missionId)) return;
    this.data.solved[missionId] = { at: Date.now(), attempts: this.attempts(missionId) };
    const total = this.room.periods.reduce((sum, p) => sum + p.missions.length, 0);
    if (this.solvedCount() >= total && this.data.escapedAt === null) this.data.escapedAt = Date.now();
    this.save();
  }

  periodSolved(periodIndex: number): boolean {
    return this.room.periods[periodIndex].missions.every((m) => this.isSolved(m.id));
  }

  hintsShown(missionId: string): number {
    return this.data.hints[missionId] ?? 0;
  }

  showHint(missionId: string): number {
    this.data.hints[missionId] = this.hintsShown(missionId) + 1;
    this.save();
    return this.data.hints[missionId];
  }

  totalHints(): number {
    return Object.values(this.data.hints).reduce((a, b) => a + b, 0);
  }

  getCode(mission: MissionDef): string {
    return this.data.code[mission.id] ?? mission.starter;
  }

  setCode(missionId: string, code: string): void {
    this.data.code[missionId] = code;
    this.persist();
  }

  reset(): void {
    const name = this.data.playerName;
    this.data = empty();
    this.data.playerName = name;
    this.save();
  }

  private load(): SavedProgress {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return empty();
      const parsed = JSON.parse(raw) as SavedProgress;
      if (parsed.version !== 1) return empty();
      return { ...empty(), ...parsed };
    } catch {
      return empty();
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.data));
    } catch {
      // 저장 공간이 없으면 조용히 무시 (게임은 계속 진행)
    }
  }

  private save(): void {
    this.persist();
    for (const listener of this.listeners) listener();
  }
}
