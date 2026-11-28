import { expect, test, type Page } from '@playwright/test';
import { CODE_LAB } from '../src/content/rooms/codeLab';

const room = CODE_LAB;

async function startGame(page: Page) {
  await page.goto('./?test');
  await page.fill('#player-name', '테스트 학생');
  await page.getByRole('button', { name: '탈출 시작' }).click();
  await page.waitForFunction(() => window.__THREE_GAME_DIAGNOSTICS__?.runner === 'ready', null, { timeout: 120_000 });
}

/** 종이 쪽으로 시점을 돌린 뒤, 실제 마우스 클릭으로 열고 수집 */
async function collectPaper(page: Page, paperId: string) {
  await page.evaluate((id) => window.__PY_ESCAPE__!.lookAtPaper(id), paperId);
  await page.waitForTimeout(150);
  const point = await page.evaluate((id) => window.__PY_ESCAPE__!.projectPaper(id), paperId);
  expect(point?.visible).toBe(true);
  await page.mouse.click(point!.x, point!.y);
  const modal = page.locator('.paper-modal');
  await expect(modal).toBeVisible();
  const collect = modal.getByRole('button', { name: '수집하기' });
  if (await collect.isVisible()) await collect.click();
  else await modal.getByRole('button', { name: '닫기' }).last().click();
  await expect(modal).toBeHidden();
}

async function setNotebook(page: Page, open: boolean) {
  const isOpen = await page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__!.notebookOpen);
  if (isOpen !== open) await page.getByRole('button', { name: '미션 수첩', exact: true }).click();
  await expect(page.locator('#app')).toHaveClass(open ? /notebook-open/ : /^(?!.*notebook-open)/);
  await page.waitForTimeout(350); // 수첩 슬라이드 애니메이션(0.28초)이 끝날 때까지
}

async function typeCode(page: Page, code: string) {
  await page.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Backspace');
  await page.keyboard.insertText(code);
}

test('9개 미션을 모두 풀어 탈출한다', async ({ page }, testInfo) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  await startGame(page);

  for (const [periodIndex, period] of room.periods.entries()) {
    for (const [missionIndex, mission] of period.missions.entries()) {
      await setNotebook(page, false);
      for (const paperId of mission.papers) await collectPaper(page, paperId);
      await setNotebook(page, true);
      await page.locator('.period-tab').nth(periodIndex).click();
      await page.locator('.mission-chip').nth(missionIndex).click();
      await expect(page.locator('.mission-info h3')).toHaveText(mission.title);

      // 시작 코드는 정답이 아니어야 한다
      await typeCode(page, mission.starter);
      await page.getByRole('button', { name: '제출하기' }).click();
      await expect(page.locator('.console-block.warn, .console-block.error').first()).toBeVisible({ timeout: 20_000 });

      await typeCode(page, mission.solution);
      await page.getByRole('button', { name: '▶ 실행' }).click();
      await expect(page.locator('.console-block.out pre')).not.toHaveText('(출력 없음)', { timeout: 20_000 });
      await page.getByRole('button', { name: '제출하기' }).click();
      await expect(page.locator('.console-block.success')).toBeVisible({ timeout: 20_000 });

      const last = missionIndex === period.missions.length - 1;
      const finalMission = last && periodIndex === room.periods.length - 1;
      if (finalMission) {
        await expect(page.getByRole('dialog', { name: '탈출 성공' })).toBeVisible({ timeout: 15_000 });
      } else if (last) {
        const dialog = page.getByRole('dialog', { name: `${period.lockName} 해제` });
        await expect(dialog).toBeVisible({ timeout: 10_000 });
        await page.screenshot({ path: testInfo.outputPath(`lock-${periodIndex + 1}.png`) });
        await dialog.getByRole('button', { name: '계속하기' }).click();
      }
    }
  }

  const diag = await page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__!);
  expect(diag.complete).toBe(true);
  expect(diag.score).toBe(9);
  expect(diag.doorProgress).toBeGreaterThan(0.95);
  await page.screenshot({ path: testInfo.outputPath('escaped.png') });

  // 새로고침해도 진행이 유지된다
  await page.reload();
  await expect(page.getByRole('button', { name: /이어하기 \(9\/9\)/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('오류 설명, 무한 반복 차단, 하드코딩 감지', async ({ page }) => {
  test.setTimeout(120_000);
  await startGame(page);
  const mission = room.periods[0].missions[0];
  await collectPaper(page, mission.papers[0]);
  await setNotebook(page, true);

  await typeCode(page, 'print("CODE" + "LAB" + "!!!")');
  await page.getByRole('button', { name: '제출하기' }).click();
  await expect(page.locator('.console')).toContainText('숨은 시험 데이터', { timeout: 20_000 });

  await typeCode(page, 'print(word1 + 3)');
  await page.getByRole('button', { name: '▶ 실행' }).click();
  await expect(page.locator('.console-block.error')).toContainText('문자열과 숫자를 섞었어요');

  await typeCode(page, 'if word1 == "CODE"\n    print(1)');
  await page.getByRole('button', { name: '▶ 실행' }).click();
  await expect(page.locator('.console-block.error')).toContainText('콜론');

  await typeCode(page, 'while True:\n    pass');
  await page.getByRole('button', { name: '▶ 실행' }).click();
  await expect(page.locator('.console-block.error')).toContainText('무한 반복', { timeout: 20_000 });
  await page.waitForFunction(() => window.__THREE_GAME_DIAGNOSTICS__?.runner === 'ready', null, { timeout: 60_000 });

  await typeCode(page, 'print(word1)');
  await page.getByRole('button', { name: '▶ 실행' }).click();
  await expect(page.locator('.console-block.out pre')).toHaveText('CODE');
});

test('미션 자료가 없으면 실행을 막고 단서를 보여준다', async ({ page }) => {
  await startGame(page);
  await setNotebook(page, true);
  await page.getByRole('button', { name: '▶ 실행' }).click();
  await expect(page.locator('.console')).toContainText('단서');
});
