import { expect, test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { LESSONS, lessonsOf, PARTS } from '../src/tutorial/lessons';

test('튜토리얼: 연습 id가 겹치지 않는다', () => {
  expect(new Set(LESSONS.map((lesson) => lesson.id)).size).toBe(LESSONS.length);
});

for (const [index, part] of PARTS.entries()) test(`튜토리얼 ${part.id}: 예제가 실행되고 모든 연습을 풀 수 있다`, async ({ page }, testInfo) => {
  test.setTimeout(420_000);
  const lessons = lessonsOf(part);
  const slow = { timeout: 30_000 };
  const log: string[] = [];
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(`./tutorial/?part=${part.id}`);
  const status = page.locator('.status');
  await expect(status).toHaveAttribute('data-state', 'ready', { timeout: 120_000 });

  for (const lesson of lessons) {
    const article = page.locator(`#${lesson.id}`);
    for (const example of await article.locator('.code-box.try').all()) {
      await example.getByRole('button', { name: '실행' }).click();
      await expect(example.locator('.result-out pre, .result .figure').first()).toBeVisible(slow);
      const printed = example.locator('.result-out pre');
      if (await printed.count()) {
        await expect(printed).not.toHaveText('(출력 없음)');
        log.push(`[${lesson.id}]`, await printed.innerText(), '');
      }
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
    await expect(exercise.locator('.result-msg.warn, .result-msg.bad')).toBeVisible(slow);

    // 변수가 있는 연습은 답을 직접 적으면 통과하지 못한다
    if (lesson.exercise.variables) {
      await write(lesson.exercise.expected.split('\n').map((line) => `print(${JSON.stringify(line)})`).join('\n'));
      await submit.click();
      await expect(exercise.locator('.result-msg.warn')).toBeVisible(slow);
    }

    await write(lesson.exercise.solution);
    await submit.click();
    await expect(exercise.locator('.result-msg.good')).toBeVisible(slow);
    // 화면에 적어 둔 예상 출력이 실제 정답 출력과 같다
    if (lesson.exercise.expected) await expect(exercise.locator('.result-out pre')).toHaveText(lesson.exercise.expected);
    if (lesson.exercise.chart) {
      await expect(exercise.locator('.result .figure')).toBeVisible();
      if (!lesson.exercise.free) {
        await exercise.getByRole('button', { name: '목표 그래프 보기' }).click();
        await expect(exercise.locator('.target .figure')).toBeVisible(slow);
      }
      await article.screenshot({ path: testInfo.outputPath(`${lesson.id}.png`) });
    }
  }

  await expect(page.locator('.count')).toHaveText(`연습 ${lessons.length}/${lessons.length}`);
  writeFileSync(testInfo.outputPath('examples.txt'), log.join('\n'));
  await page.screenshot({ path: testInfo.outputPath('tutorial-end.png') });
  await page.reload();
  await expect(page.locator('.count')).toHaveText(`연습 ${lessons.length}/${lessons.length}`);

  // 마지막 버튼은 다음 단계로, 마지막 단계에서는 게임으로 간다
  await page.locator('.ready .btn-primary').click();
  const next = PARTS[index + 1];
  if (next) await expect(page.locator('h1')).toHaveText(next.title);
  else {
    await expect(page.locator('#player-name')).toBeVisible();
    await expect(page.locator('.room-card.active')).toContainText('심화');
    await expect(page.locator('.room-card', { hasText: '튜토리얼' })).toContainText(`연습 ${lessons.length}/${LESSONS.length} 해결`);
  }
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
    for (const part of PARTS.slice(1)) {
      await page.goto(`./tutorial/?part=${part.id}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.screenshot({ path: testInfo.outputPath(`${part.id}-${width}.png`) });
      const given = page.locator('.exercise').nth(2);
      await given.evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
      await page.screenshot({ path: testInfo.outputPath(`${part.id}-exercise-${width}.png`) });
    }
  }
});

test('튜토리얼: 그래프가 틀리면 무엇이 다른지 알려 주고, 자유 연습은 빠진 것을 알려 준다', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('./tutorial/?part=charts');
  await expect(page.locator('.status')).toHaveAttribute('data-state', 'ready', { timeout: 120_000 });
  const submit = async (id: string, code: string) => {
    const exercise = page.locator(`#${id} .exercise`);
    await exercise.locator('.cm-content').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Backspace');
    await page.keyboard.insertText(code);
    await exercise.getByRole('button', { name: '제출하기' }).click();
    return exercise.locator('.result-msg');
  };
  const bar = LESSONS.find((lesson) => lesson.id === 'mp-bar')!.exercise.solution;
  // 정렬 방향이 거꾸로면 통과하지 못한다
  await expect(await submit('mp-bar', bar.replace('.sort_values()', '.sort_values(ascending=False)'))).toContainText('그래프가 목표와 달라요', { timeout: 30_000 });
  await expect(await submit('mp-bar', bar.replace(/plt\.title.*\n/, ''))).toContainText('제목 없음', { timeout: 30_000 });
  const own = LESSONS.find((lesson) => lesson.id === 'mp-own')!.exercise.solution;
  await expect(await submit('mp-own', own.replace(/plt\.ylabel.*\n/, ''))).toContainText('y축 이름', { timeout: 30_000 });
  await expect(await submit('mp-own', own.replace(/\nprint.*/, ''))).toContainText('한 문장', { timeout: 30_000 });
});

test('튜토리얼: 시작 화면의 네 코스 중에서 골라 들어간다', async ({ page }, testInfo) => {
  await page.goto('./?test');
  await expect(page.locator('.room-card')).toHaveCount(4);
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.screenshot({ path: testInfo.outputPath(`start-${width}.png`) });
  }
  await page.locator('.room-card', { hasText: '튜토리얼' }).click();
  await expect(page.locator('h1')).toHaveText(PARTS[0].title);
  await expect(page.locator('.parts a')).toHaveCount(4);
});
