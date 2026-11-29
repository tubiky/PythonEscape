import type { RoomDef } from '../content/types';
import type { LeaderboardClient, RoomBoard } from '../leaderboard/LeaderboardClient';
import { h } from './dom';

/** 리더보드 대화상자의 내용: 미션 선택 + 그 미션을 먼저 해결한 순서대로 순위표 */
export class LeaderboardView {
  readonly root: HTMLElement;
  private readonly picker: HTMLElement;
  private readonly summary: HTMLElement;
  private readonly body: HTMLElement;
  private readonly refreshButton: HTMLButtonElement;
  private board: RoomBoard | null = null;
  private loading = false;
  private failed = false;

  constructor(
    private readonly room: RoomDef,
    private readonly client: LeaderboardClient,
    private missionId: string,
    nickname: string,
  ) {
    this.picker = h('div', { class: 'lb-picker', role: 'group', 'aria-label': '미션 선택' });
    this.summary = h('p', { class: 'lb-summary', 'aria-live': 'polite' });
    this.body = h('div', { class: 'lb-body' });
    this.refreshButton = h('button', { class: 'btn btn-ghost small', type: 'button', onClick: () => void this.load() }, '새로고침');
    this.root = h(
      'div',
      { class: 'lb' },
      h('div', { class: 'lb-head' }, h('h2', {}, '미션별 순위'), this.refreshButton),
      h('p', { class: 'lb-note' }, `먼저 해결한 순서예요. ${nickname ? `내 닉네임: ${nickname}` : '닉네임 없이 시작하면 순위에 오르지 않아요.'}`),
      this.picker,
      this.summary,
      this.body,
    );
    this.render();
    void this.load();
  }

  async load(): Promise<void> {
    if (this.loading) return;
    this.loading = true;
    this.failed = false;
    this.render();
    try {
      await this.client.flush();
      this.board = await this.client.fetchRoom(this.room.id);
    } catch {
      this.failed = true;
    } finally {
      this.loading = false;
      this.render();
    }
  }

  private select(missionId: string): void {
    this.missionId = missionId;
    this.render();
    this.picker.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
  }

  private render(): void {
    this.refreshButton.disabled = this.loading;
    this.picker.replaceChildren(
      ...this.room.periods.map((period) =>
        h(
          'div',
          { class: 'lb-period', style: { '--lock': period.lockColor } },
          h('span', { class: 'lb-period-label' }, period.label),
          period.missions.map((mission) => {
            const count = this.board?.[mission.id]?.total ?? 0;
            return h(
              'button',
              {
                class: 'lb-mission',
                type: 'button',
                'aria-pressed': String(mission.id === this.missionId),
                onClick: () => this.select(mission.id),
              },
              h('span', { class: 'lb-mission-title' }, mission.title),
              h('span', { class: 'lb-mission-count' }, this.board ? `${count}명` : '…'),
            );
          }),
        ),
      ),
    );

    const mission = this.room.periods.flatMap((p) => p.missions).find((m) => m.id === this.missionId);
    const data = this.board?.[this.missionId];

    if (this.loading && !this.board) {
      this.summary.textContent = '';
      this.body.replaceChildren(h('p', { class: 'lb-state' }, '순위를 불러오는 중…'));
      return;
    }
    if (this.failed && !this.board) {
      this.summary.textContent = '';
      this.body.replaceChildren(
        h('p', { class: 'lb-state warn' }, '순위를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침을 눌러 보세요. 게임 진행과 기록 저장에는 영향이 없어요.'),
      );
      return;
    }
    if (!mission) return;

    const total = data?.total ?? 0;
    const mine = data?.myRank ? ` · 내 순위 ${data.myRank}위` : '';
    this.summary.textContent = `${mission.title}: ${total}명 해결${mine}${this.failed ? ' · 최신 순위를 불러오지 못했어요' : ''}`;

    if (!data || data.top.length === 0) {
      this.body.replaceChildren(h('p', { class: 'lb-state' }, '아직 이 미션을 해결한 사람이 없어요. 첫 번째 해결자가 되어 보세요!'));
      return;
    }

    const rows = data.top.map((row) =>
      h(
        'tr',
        { class: row.me ? 'me' : '' },
        h('td', { class: 'lb-rank' }, row.rank <= 3 ? h('span', { class: `medal m${row.rank}` }, String(row.rank)) : String(row.rank)),
        h('td', { class: 'lb-name' }, row.nickname, row.me ? h('span', { class: 'lb-me' }, '나') : null),
        h('td', { class: 'lb-time' }, formatTime(row.solvedAt)),
        h('td', { class: 'lb-num' }, `${row.attempts}회`),
        h('td', { class: 'lb-num' }, `${row.hints}개`),
      ),
    );
    const more = data.total > data.top.length ? h('p', { class: 'lb-more' }, `상위 ${data.top.length}명만 보여요.`) : null;
    const table = h(
        'div',
        { class: 'lb-table-wrap', tabindex: '0', 'aria-label': `${mission.title} 순위표` },
        h(
          'table',
          { class: 'lb-table' },
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, '순위'), h('th', { scope: 'col' }, '닉네임'), h('th', { scope: 'col' }, '해결 시각'), h('th', { scope: 'col' }, '제출'), h('th', { scope: 'col' }, '힌트'))),
          h('tbody', {}, rows),
        ),
      );
    this.body.replaceChildren(...(more ? [table, more] : [table]));
  }
}

function formatTime(ms: number): string {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '-';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
