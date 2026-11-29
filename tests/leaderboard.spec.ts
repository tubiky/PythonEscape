import { expect, test, type Page, type Route } from '@playwright/test';
import { CODE_LAB } from '../src/content/rooms/codeLab';

const LB = 'https://script.google.com/macros/s/TESTBOARD/exec';

interface Row {
  room: string;
  mission: string;
  nickname: string;
  playerId: string;
  solvedAt: number;
  attempts: number;
  hints: number;
}

/** Apps Script 웹 앱을 흉내 내는 가짜 서버 (apps-script.gs 와 같은 응답 형식) */
function mockBoard(page: Page, opts: { failPost?: () => boolean } = {}) {
  const now = Date.now();
  const rows: Row[] = [
    { room: 'code-lab', mission: 'boot', nickname: '번개토끼', playerId: 'other1', solvedAt: now - 60_000, attempts: 1, hints: 0 },
    { room: 'code-lab', mission: 'boot', nickname: '<b>꼼수</b>', playerId: 'other2', solvedAt: now - 30_000, attempts: 3, hints: 2 },
  ];
  const posts: Record<string, unknown>[] = [];
  const headers = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };

  void page.route(`${LB}*`, async (route: Route) => {
    const request = route.request();
    if (request.method() === 'POST') {
      if (opts.failPost?.()) return route.abort('internetdisconnected');
      const body = JSON.parse(request.postData() ?? '{}');
      posts.push(body);
      const dup = rows.some((r) => r.room === body.room && r.mission === body.mission && r.playerId === body.playerId);
      if (!dup) rows.push({ ...body, solvedAt: Math.min(body.solvedAt, Date.now()) });
      const same = rows.filter((r) => r.room === body.room && r.mission === body.mission).sort((a, b) => a.solvedAt - b.solvedAt);
      return route.fulfill({ headers, body: JSON.stringify({ ok: true, duplicate: dup, rank: same.findIndex((r) => r.playerId === body.playerId) + 1, total: same.length }) });
    }
    const url = new URL(request.url());
    const room = url.searchParams.get('room');
    const player = url.searchParams.get('player');
    const missions: Record<string, unknown> = {};
    for (const mission of new Set(rows.filter((r) => r.room === room).map((r) => r.mission))) {
      const same = rows.filter((r) => r.room === room && r.mission === mission).sort((a, b) => a.solvedAt - b.solvedAt);
      const mine = same.findIndex((r) => r.playerId === player);
      missions[mission] = {
        total: same.length,
        myRank: mine >= 0 ? mine + 1 : null,
        top: same.map((r, i) => ({ rank: i + 1, nickname: r.nickname, solvedAt: r.solvedAt, attempts: r.attempts, hints: r.hints, me: r.playerId === player })),
      };
    }
    return route.fulfill({ headers, body: JSON.stringify({ ok: true, room, missions }) });
  });
  return { posts, rows };
}

async function solveBoot(page: Page) {
  const mission = CODE_LAB.periods[0].missions[0];
  await page.evaluate(() => window.__PY_ESCAPE__!.lookAtPaper('boot_sticky'));
  await page.waitForTimeout(150);
  const point = await page.evaluate(() => window.__PY_ESCAPE__!.projectPaper('boot_sticky'));
  await page.mouse.click(point!.x, point!.y);
  await page.locator('.paper-modal').getByRole('button', { name: '수집하기' }).click();
  await page.getByRole('button', { name: '미션 수첩', exact: true }).click();
  await page.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Backspace');
  await page.keyboard.insertText(mission.solution);
  await page.getByRole('button', { name: '제출하기' }).click();
  await expect(page.locator('.console-block.success')).toBeVisible({ timeout: 20_000 });
}

async function start(page: Page, nickname: string) {
  await page.goto(`./?test&room=code-lab&lb=${encodeURIComponent(LB)}`);
  await expect(page.getByText('닉네임', { exact: true })).toBeVisible();
  await expect(page.getByText('리더보드에 공개돼요')).toBeVisible();
  await page.fill('#player-name', nickname);
  await page.getByRole('button', { name: '탈출 시작' }).click();
  await page.waitForFunction(() => window.__THREE_GAME_DIAGNOSTICS__?.runner === 'ready', null, { timeout: 120_000 });
}

test('테스트 모드에서는 기본 리더보드를 쓰지 않고, 허용되지 않은 주소는 무시한다', async ({ page }) => {
  const google: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('script.google')) google.push(r.url());
  });
  await page.goto('./?test&room=code-lab');
  await expect(page.getByText('이름 또는 학번')).toBeVisible();
  await expect(page.getByRole('button', { name: '순위' })).toHaveCount(0);
  // 허용되지 않은 주소는 무시한다
  await page.goto(`./?test&room=code-lab&lb=${encodeURIComponent('https://evil.example.com/exec')}`);
  await expect(page.getByRole('button', { name: '순위' })).toHaveCount(0);
  expect(google).toEqual([]);
});

test('미션을 풀면 기록이 올라가고 미션별 순위에 닉네임이 보인다', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const server = mockBoard(page);
  await start(page, '코딩고양이');

  await solveBoot(page);
  await expect(page.locator('.toast', { hasText: '리더보드: 터미널 깨우기 3번째 해결자!' })).toBeVisible();
  expect(server.posts).toHaveLength(1);
  expect(server.posts[0]).toMatchObject({ room: 'code-lab', mission: 'boot', nickname: '코딩고양이', attempts: 1, hints: 0 });
  expect(String(server.posts[0].playerId)).toMatch(/^[a-z0-9]{8,40}$/);

  await page.getByRole('button', { name: '순위' }).click();
  const dialog = page.getByRole('dialog', { name: '미션별 순위' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.lb-summary')).toHaveText('터미널 깨우기: 3명 해결 · 내 순위 3위');
  const rows = dialog.locator('tbody tr');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText('번개토끼');
  // 닉네임은 글자 그대로 보여야 한다 (HTML로 해석하지 않음)
  await expect(rows.nth(1).locator('.lb-name')).toHaveText('<b>꼼수</b>');
  await expect(rows.nth(2)).toHaveClass(/me/);
  await expect(rows.nth(2).locator('.lb-name')).toHaveText('코딩고양이나');
  await expect(dialog.getByRole('button', { name: /터미널 깨우기/ })).toContainText('3명');

  await dialog.getByRole('button', { name: /전력 복구/ }).click();
  await expect(dialog.locator('.lb-state')).toContainText('첫 번째 해결자');
  await page.screenshot({ path: test.info().outputPath('leaderboard.png') });

  await page.setViewportSize({ width: 390, height: 844 });
  await dialog.getByRole('button', { name: /터미널 깨우기/ }).click();
  await expect(rows).toHaveCount(3);
  await page.screenshot({ path: test.info().outputPath('leaderboard-mobile.png') });
  expect(errors).toEqual([]);
});

test('인터넷이 끊겨도 게임은 계속되고, 못 보낸 기록은 나중에 보낸다', async ({ page }) => {
  test.setTimeout(180_000);
  let offline = true;
  const server = mockBoard(page, { failPost: () => offline });
  await start(page, '느린와이파이');

  await solveBoot(page);
  await expect(page.locator('.hud-lock').first()).toContainText('4');
  expect(server.posts).toHaveLength(0);
  const queued = await page.evaluate(() => localStorage.getItem('python-escape:leaderboard-queue'));
  expect(queued).toContain('느린와이파이');

  offline = false;
  await page.getByRole('button', { name: '순위' }).click();
  const dialog = page.getByRole('dialog', { name: '미션별 순위' });
  await expect(dialog.locator('tbody tr.me')).toContainText('느린와이파이');
  expect(server.posts).toHaveLength(1);
  expect(await page.evaluate(() => localStorage.getItem('python-escape:leaderboard-queue'))).toBe('[]');
});

test('닉네임 없이 시작하면 기록을 보내지 않는다', async ({ page }) => {
  test.setTimeout(180_000);
  const server = mockBoard(page);
  await start(page, '');
  await expect(page.locator('.toast', { hasText: '순위에는 오르지 않아요' })).toBeVisible({ timeout: 8000 });
  await solveBoot(page);
  await page.waitForTimeout(500);
  expect(server.posts).toHaveLength(0);
});
