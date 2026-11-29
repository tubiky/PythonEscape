/**
 * 구글 시트(Apps Script 웹 앱) 리더보드와 통신합니다.
 *
 * 주소는 다음 순서로 정합니다.
 *  1. 주소창의 ?lb=<웹 앱 URL>  (한 번 열면 이 브라우저에 기억)
 *  2. 이 브라우저에 기억된 주소
 *  3. 아래 DEFAULT_LEADERBOARD_URL
 * 셋 다 없으면 리더보드 기능은 화면에 나타나지 않습니다.
 * 자동 테스트(?test)에서는 실제 시트에 기록이 쌓이지 않도록 ?lb= 로 준 주소만 씁니다.
 *
 * 네트워크가 막혀도 게임 진행에는 영향을 주지 않습니다. 보내지 못한 기록은
 * 이 브라우저에 쌓아 두었다가 다음에 다시 보냅니다.
 */

/** 학교에서 쓸 기본 리더보드 주소. 비워 두면 ?lb= 로 연 경우에만 켜집니다. */
export const DEFAULT_LEADERBOARD_URL =
  'https://script.google.com/macros/s/AKfycbzny-hqnWhGkXpg7lnymNGTmcM3KKC721kQmdygvtCKrhck44ZOHv3fd54uqiGFMw6_/exec';

const URL_KEY = 'python-escape:leaderboard-url';
const PLAYER_KEY = 'python-escape:player-id';
const QUEUE_KEY = 'python-escape:leaderboard-queue';
const ALLOWED = /^https:\/\/script\.google(usercontent)?\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;
const TIMEOUT_MS = 12000;

export interface SolveRecord {
  room: string;
  mission: string;
  nickname: string;
  solvedAt: number;
  attempts: number;
  hints: number;
}

export interface SubmitResult {
  rank: number;
  total: number;
  duplicate: boolean;
}

export interface BoardRow {
  rank: number;
  nickname: string;
  solvedAt: number;
  attempts: number;
  hints: number;
  me: boolean;
}

export interface MissionBoard {
  total: number;
  myRank: number | null;
  top: BoardRow[];
}

export type RoomBoard = Record<string, MissionBoard>;

export class LeaderboardClient {
  readonly url: string | null;
  readonly playerId: string;

  constructor() {
    this.url = resolveUrl();
    this.playerId = loadPlayerId();
  }

  get enabled(): boolean {
    return this.url !== null;
  }

  async fetchRoom(room: string): Promise<RoomBoard> {
    if (!this.url) throw new Error('leaderboard disabled');
    const query = new URLSearchParams({ room, player: this.playerId });
    const data = await request<{ ok: boolean; missions?: RoomBoard }>(`${this.url}?${query}`);
    if (!data.ok || !data.missions) throw new Error('bad response');
    return data.missions;
  }

  /** 해결 기록을 보냅니다. 실패하면 대기열에 남기고 null을 돌려줍니다. */
  async submit(record: SolveRecord): Promise<SubmitResult | null> {
    if (!this.url || !record.nickname.trim()) return null;
    this.enqueue(record);
    const result = await this.send(record);
    if (result) this.dequeue(record);
    return result;
  }

  /** 지난번에 보내지 못한 기록을 다시 보냅니다. */
  async flush(): Promise<void> {
    if (!this.url) return;
    for (const record of this.queue()) {
      const result = await this.send(record);
      if (!result) return;
      this.dequeue(record);
    }
  }

  private async send(record: SolveRecord): Promise<SubmitResult | null> {
    try {
      // text/plain 으로 보내야 브라우저가 사전 요청(CORS preflight)을 하지 않습니다.
      const data = await request<{ ok: boolean; rank?: number; total?: number; duplicate?: boolean; error?: string }>(this.url!, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ ...record, playerId: this.playerId }),
      });
      if (!data.ok) {
        // 서버가 형식 오류로 거절한 기록은 다시 보내도 소용없으므로 버립니다.
        if (data.error === 'invalid' || data.error === 'json') this.dequeue(record);
        return null;
      }
      return { rank: data.rank ?? 0, total: data.total ?? 0, duplicate: data.duplicate ?? false };
    } catch {
      return null;
    }
  }

  private queue(): SolveRecord[] {
    try {
      const parsed = JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]') as SolveRecord[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private writeQueue(items: SolveRecord[]): void {
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(items.slice(-50)));
    } catch {
      // 저장 공간이 없으면 무시
    }
  }

  private enqueue(record: SolveRecord): void {
    const items = this.queue().filter((r) => !(r.room === record.room && r.mission === record.mission));
    this.writeQueue([...items, record]);
  }

  private dequeue(record: SolveRecord): void {
    this.writeQueue(this.queue().filter((r) => !(r.room === record.room && r.mission === record.mission)));
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { ...init, redirect: 'follow', signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

function resolveUrl(): string | null {
  const params = new URLSearchParams(location.search);
  const fromQuery = params.get('lb')?.trim();
  if (fromQuery && ALLOWED.test(fromQuery)) {
    try {
      localStorage.setItem(URL_KEY, fromQuery);
    } catch {
      // 무시
    }
    return fromQuery;
  }
  if (params.has('test')) return null;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(URL_KEY);
  } catch {
    stored = null;
  }
  if (stored && ALLOWED.test(stored)) return stored;
  return DEFAULT_LEADERBOARD_URL && ALLOWED.test(DEFAULT_LEADERBOARD_URL) ? DEFAULT_LEADERBOARD_URL : null;
}

function loadPlayerId(): string {
  try {
    const saved = localStorage.getItem(PLAYER_KEY);
    if (saved && /^[a-z0-9]{8,40}$/.test(saved)) return saved;
    const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 20);
    localStorage.setItem(PLAYER_KEY, id);
    return id;
  } catch {
    return 'anon' + Math.random().toString(36).slice(2, 12);
  }
}
