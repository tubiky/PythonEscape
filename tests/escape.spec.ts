import { expect, test, type Page } from '@playwright/test';
import { CODE_LAB } from '../src/content/rooms/codeLab';
import { DATA_LAB } from '../src/content/rooms/dataLab';
import { STAFF_ROOM } from '../src/content/rooms/staffRoom';

const room = CODE_LAB;

async function startGame(page: Page, roomId = CODE_LAB.id) {
  await page.goto(`./?test&room=${roomId}`);
  await page.fill('#player-name', '테스트 학생');
  await page.getByRole('button', { name: '탈출 시작' }).click();
  await page.waitForFunction(() => window.__THREE_GAME_DIAGNOSTICS__?.runner === 'ready', null, { timeout: 120_000 });
}

/** 서랍·보관함 쪽으로 시점을 돌린 뒤, 화면 가운데를 실제로 클릭해 엽니다 */
async function openContainer(page: Page, containerId: string) {
  if (await page.evaluate((id) => window.__PY_ESCAPE__!.isContainerOpen(id), containerId)) return;
  await page.evaluate((id) => window.__PY_ESCAPE__!.lookAtContainer(id), containerId);
  await page.waitForTimeout(150);
  const box = (await page.locator('#game-canvas').boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect.poll(() => page.evaluate((id) => window.__PY_ESCAPE__!.isContainerOpen(id), containerId)).toBe(true);
  await page.waitForTimeout(600); // 서랍이 다 나올 때까지
}

/** 종이 쪽으로 시점을 돌린 뒤, 실제 마우스 클릭으로 열고 수집 */
async function collectPaper(page: Page, paperId: string, inside?: string) {
  if (inside) await openContainer(page, inside);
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

for (const room of [CODE_LAB, DATA_LAB, STAFF_ROOM]) test(`${room.level}: 미션을 모두 풀어 탈출한다`, async ({ page }, testInfo) => {
  const total = room.periods.reduce((s, p) => s + p.missions.length, 0);
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  await startGame(page, room.id);

  for (const [periodIndex, period] of room.periods.entries()) {
    for (const [missionIndex, mission] of period.missions.entries()) {
      await setNotebook(page, false);
      for (const paperId of mission.papers) await collectPaper(page, paperId, room.papers.find((p) => p.id === paperId)?.inside);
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
      if (mission.harness?.includes('__chart_summary')) {
        // 그래프 미션: 실행하면 그림이 나온다
        await expect(page.locator('.console-figure')).toBeVisible({ timeout: 30_000 });
        if (mission.id === 'signal') await page.screenshot({ path: testInfo.outputPath('signal-figure.png') });
      } else {
        await expect(page.locator('.console-block.out pre')).not.toHaveText('(출력 없음)', { timeout: 20_000 });
      }
      const last = missionIndex === period.missions.length - 1;
      const finalMission = last && periodIndex === room.periods.length - 1;
      await page.getByRole('button', { name: '제출하기' }).click();
      // 마지막 미션은 정답이면 곧바로 수첩이 닫히고 탈출 장면으로 넘어가므로 결과 칸은 아래 대화상자로 확인
      if (!finalMission) await expect(page.locator('.console-block.success')).toBeVisible({ timeout: 20_000 });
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
  expect(diag.score).toBe(total);
  expect(diag.doorProgress).toBeGreaterThan(0.95);
  await page.screenshot({ path: testInfo.outputPath('escaped.png') });

  // 새로고침해도 진행이 유지되고, 시작 화면의 코스 카드에도 표시된다
  await page.reload();
  await expect(page.getByRole('button', { name: new RegExp(`이어하기 \\(${total}/${total}\\)`) })).toBeVisible();
  await expect(page.locator('.room-card.active')).toContainText(`${total}/${total} 해결`);
  expect(errors).toEqual([]);
});

test('시작 화면에서 학습 코스를 고를 수 있다', async ({ page }) => {
  await page.goto('./?test');
  await expect(page.locator('.room-card.active')).toContainText('기초 문법');
  await page.locator('.room-card', { hasText: 'pandas' }).click();
  await expect(page).toHaveURL(/room=data-lab/);
  await expect(page.locator('h1')).toHaveText(DATA_LAB.title);
  await expect(page.locator('.room-card.active')).toContainText('심화');
});

test('심화: pandas 실수는 알기 쉽게 설명하고, 그래프는 데이터까지 채점한다', async ({ page }) => {
  test.setTimeout(240_000);
  await startGame(page, DATA_LAB.id);
  const check = (id: string, code: string) => page.evaluate(([i, c]) => window.__PY_ESCAPE__!.checkCode(i, c), [id, code] as const);

  // and로 조건을 묶으면 한국어 설명이 나온다 (실제 화면에서)
  await collectPaper(page, 'weather_log');
  await collectPaper(page, 'alert_manual');
  await setNotebook(page, true);
  await page.locator('.period-tab').nth(0).click();
  await page.locator('.mission-chip').nth(2).click();
  await typeCode(page, 'import io\nimport pandas as pd\ndf = pd.read_csv(io.StringIO(weather_csv))\nprint(df[(df["rain"] >= 30) and (df["humidity"] >= 85)])');
  await page.getByRole('button', { name: '▶ 실행' }).click();
  await expect(page.locator('.console-block.error')).toContainText('and / or', { timeout: 30_000 });

  // 열대야 0일인 관측소를 빠뜨리면 (value_counts 함정) 틀린다
  const valueCounts = `import io
import pandas as pd
df = pd.read_csv(io.StringIO(weather_csv))
for name, n in df[df["tmin"] >= 25]["station"].value_counts().sort_index().items():
    print(f"{name}: {n}일")
df["range"] = df["tmax"] - df["tmin"]
row = df.loc[df["range"].idxmax()]
print(f"최대 일교차: {row['date']} {row['station']} {row['range']:.1f}")`;
  expect(await check('tropical', valueCounts)).toMatch(/^mismatch@2/);

  // 날짜 정렬 없이 그린 선 그래프는 데이터 순서가 달라 틀린다
  const trend = DATA_LAB.periods[2].missions[0];
  expect(await check('trend', trend.solution.replace('.sort_values("date")', ''))).toMatch(/^mismatch/);
  // 범례를 빼면 필수 조건에서 걸린다
  expect(await check('trend', trend.solution.replace('plt.legend()', ''))).toBe('requirement');
  // 가로 막대를 내림차순으로 넘기면 맨 위가 가장 적게 팔린 상품이 되어 틀린다
  const dashboard = DATA_LAB.periods[2].missions[1];
  expect(await check('dashboard', dashboard.solution.replace('qty = df.groupby("item")["qty"].sum().sort_values()', 'qty = df.groupby("item")["qty"].sum().sort_values(ascending=False)'))).toMatch(/^mismatch/);
  // 잡음을 걸러내지 않은 산점도는 틀린다
  const signal = DATA_LAB.periods[2].missions[2];
  expect(await check('signal', signal.solution.replace('points[points["power"] >= 0.6]', 'points'))).toMatch(/^mismatch/);
  // 정답 값을 직접 적으면 숨은 데이터에서 걸린다
  const out = await page.evaluate(() => window.__PY_ESCAPE__!.runMission('ledger'));
  const hardcoded = out.stdout.trim().split('\n').map((line) => `print(${JSON.stringify(line)})`).join('\n');
  expect(await check('ledger', `import pandas as pd\npd.DataFrame(menu).merge(pd.DataFrame(menu)).groupby("item")\n${hardcoded}`)).toBe('hidden');
  // 그래프 제목의 한글이 □로 깨지지 않도록 글꼴이 등록되어 있다
  const font = await page.evaluate(() => window.__PY_ESCAPE__!.runRaw('', 'import matplotlib.pyplot as plt\nprint(plt.rcParams["font.family"][0])'));
  expect((font as { stdout: string }).stdout.trim()).toBe("NanumGothic");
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

test('심화: 편집기가 Jedi로 변수·메서드·열 이름을 자동완성한다', async ({ page }) => {
  test.setTimeout(180_000);
  await startGame(page, DATA_LAB.id);
  // Jedi는 실행기가 준비된 뒤 뒤에서 내려받으므로 준비될 때까지 기다림
  await expect
    .poll(() => page.evaluate(() => window.__PY_ESCAPE__!.complete('', 'pri', 1, 3)), { timeout: 60_000 })
    .not.toBeNull();
  const tip = page.locator('.cm-tooltip-autocomplete');
  await setNotebook(page, true);
  await typeCode(page, 'import io\nimport pandas as pd\ndf = pd.read_csv(io.StringIO(');

  // 아직 수집하지 않은 종이의 변수는 후보에 없음
  await page.keyboard.type('weat');
  await page.waitForTimeout(800);
  await expect(tip.getByText('weather_csv', { exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');

  await setNotebook(page, false);
  await collectPaper(page, 'weather_log');
  await setNotebook(page, true);
  await page.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type('weat');
  await expect(tip.getByRole('option', { name: /weather_csv/ })).toBeVisible();
  // 후보 창이 뜬 직후(75ms)의 Enter는 CodeMirror가 일부러 무시하므로 잠깐 기다림
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter');
  await page.keyboard.type('))\nprint(df.grou');
  await expect(tip.getByRole('option', { name: /groupby/ })).toBeVisible();
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter');
  await page.keyboard.press('End');
  // 대괄호 따옴표 안에서는 CSV의 열 이름
  await page.keyboard.type('\ndf["');
  await expect(tip.getByRole('option', { name: /tmax/ })).toBeVisible();
  await expect(tip.getByRole('option')).toHaveCount(6);
  await page.screenshot({ path: test.info().outputPath('completion.png') });
  await page.keyboard.press('Escape');
  const code = await page.evaluate(() => document.querySelector<HTMLElement & { cmView?: unknown }>('.cm-content')!.innerText);
  expect(code).toContain('df = pd.read_csv(io.StringIO(weather_csv))');
  expect(code).toContain('print(df.groupby');

  // 실행한 뒤에는 Jedi가 모르는 값(plt.subplots()의 ax)도 실제 객체를 보고 후보를 준다
  await typeCode(page, 'import matplotlib.pyplot as plt\nfig, ax = plt.subplots()\n');
  await page.getByRole('button', { name: '▶ 실행' }).click();
  await expect(page.locator('.console')).toContainText('출력 없음', { timeout: 60_000 });
  await page.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type('ax.set_ti');
  await expect(tip.getByRole('option', { name: /set_title/ })).toBeVisible();
});

test('입문: 자동완성은 키워드·내장 함수만 (메서드 후보 없음)', async ({ page }) => {
  await startGame(page);
  await expect(page.evaluate(() => window.__PY_ESCAPE__!.complete('', 'pri', 1, 3))).resolves.toBeNull();
  await setNotebook(page, true);
  const tip = page.locator('.cm-tooltip-autocomplete');
  await typeCode(page, 'nums = [3, 1]\n');
  await page.keyboard.type('pri');
  await expect(tip.getByRole('option', { name: /print/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.type('nt(nums.app');
  await page.waitForTimeout(800);
  await expect(tip.getByRole('option', { name: /append/ })).toHaveCount(0);
});
