import { expect, test } from '@playwright/test';
import { LESSONS } from '../src/tutorial/lessons';

test('튜토리얼: 예제가 실행되고 모든 연습을 풀 수 있다', async ({ page }, testInfo) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('./tutorial/');
  const status = page.locator('.status');
  await expect(status).toHaveAttribute('data-state', 'ready', { timeout: 120_000 });

  for (const lesson of LESSONS) {
    const article = page.locator(`#${lesson.id}`);
    for (const example of await article.locator('.code-box.try').all()) {
      await example.getByRole('button', { name: '실행' }).click();
      await expect(example.locator('.result-out pre')).not.toHaveText('(출력 없음)');
      await expect(example.locator('.result-msg')).toHaveCount(0);
    }

    const exercise = article.locator('.exercise');
    const submit = exercise.getByRole('button', { name: '제출하기' });
    const write = async (code: string) => {
      await exercise.locator('.cm-content').click();
      await page.keyboard.press('ControlOrMeta+A');
      await page.keyboard.press('Backspace');
      await page.keyboard.insertText(code);
    };

    // 시작 코드는 정답이 아니다
    await submit.click();
    await expect(exercise.locator('.result-msg.warn, .result-msg.bad')).toBeVisible();

    // 변수가 있는 연습은 답을 직접 적으면 통과하지 못한다
    if (lesson.exercise.variables) {
      await write(lesson.exercise.expected.split('\n').map((line) => `print(${JSON.stringify(line)})`).join('\n'));
      await submit.click();
      await expect(exercise.locator('.result-msg.warn')).toBeVisible();
    }

    await write(lesson.exercise.solution);
    await submit.click();
    await expect(exercise.locator('.result-msg.good')).toBeVisible();
    // 화면에 적어 둔 예상 출력이 실제 정답 출력과 같다
    await expect(exercise.locator('.result-out pre')).toHaveText(lesson.exercise.expected);
  }

  await expect(page.locator('.count')).toHaveText(`연습 ${LESSONS.length}/${LESSONS.length}`);
  await page.screenshot({ path: testInfo.outputPath('tutorial-end.png') });
  await page.reload();
  await expect(page.locator('.count')).toHaveText(`연습 ${LESSONS.length}/${LESSONS.length}`);

  await page.locator('.ready .btn-primary').click();
  await expect(page.locator('#player-name')).toBeVisible();
  expect(errors).toEqual([]);
});

test('튜토리얼: 글자 칸 그림으로 슬라이싱을 해 본다', async ({ page }) => {
  await page.goto('./tutorial/');
  const cells = page.locator('#slice .cells');
  const start = cells.getByRole('button', { name: '시작 번호 늘리기' });
  const end = cells.getByRole('button', { name: '끝 번호 늘리기' });
  for (let i = 0; i < 4; i += 1) {
    await start.click();
    await end.click();
  }
  await expect(cells.locator('.cells-readout')).toHaveText('code[4:7] → "305"');
  await expect(cells.locator('.cell.on')).toHaveCount(3);
  await page.locator('#index .cell').nth(7).click();
  await expect(page.locator('#index .cells-readout')).toContainText('word[-1]');
});

test('튜토리얼: 좁은 화면에서 가로로 넘치지 않는다', async ({ page }, testInfo) => {
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./tutorial/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: testInfo.outputPath(`top-${width}.png`) });
    await page.locator('#slice').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
    await page.screenshot({ path: testInfo.outputPath(`slice-${width}.png`) });
  }
});
