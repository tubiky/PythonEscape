import { expect, test } from '@playwright/test';

test('좁은 화면에서도 시작 화면과 수첩이 화면 안에 들어온다', async ({ page }, testInfo) => {
  await page.goto('./?test');
  const dialog = page.getByRole('dialog', { name: '게임 시작' });
  await expect(dialog).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('mobile-intro.png') });
  await page.fill('#player-name', '모바일');
  await page.getByRole('button', { name: '탈출 시작' }).click();
  await page.getByRole('button', { name: '미션 수첩', exact: true }).click();
  const notebook = page.locator('.notebook');
  await expect(notebook).toBeVisible();
  await page.waitForTimeout(400);
  const box = await notebook.boundingBox();
  const viewport = page.viewportSize()!;
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + 1);
  await page.waitForTimeout(400);
  await page.screenshot({ path: testInfo.outputPath('mobile-notebook.png') });
});
