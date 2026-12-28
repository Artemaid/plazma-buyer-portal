import { expect, test } from '@playwright/test';

test('buyer portal fullstack showcase smoke', async ({ page, request, baseURL }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(String(error)));

  await page.goto('./');
  await expect(page.locator('[data-item-id]')).toHaveCount(10);
  await expect(page.locator('.summary-total')).toContainText('131');
  await expect(page.locator('.summary-caption')).toContainText('9 из 10');

  await page
    .getByRole('group', { name: 'Сценарии статуса' })
    .getByRole('button', { name: 'Оплата 9/10 · доплата' })
    .click();
  await expect(page.locator('.summary-total')).toContainText('152');
  expect(new URL(page.url()).searchParams.get('scenario')).toBe('partial_paid');

  await page
    .getByRole('button', { name: /2–3 раб\. дня/ })
    .first()
    .click();
  expect(new URL(page.url()).searchParams.get('wave')).toBe('2-3');

  await page.getByRole('button', { name: 'Открыть предпросмотр' }).click();
  await page.getByRole('tab', { name: 'Сверка счёта vs спецификация' }).click();
  await expect(page.locator('.reconciliation-summary')).toContainText('+1 позиция');
  await expect(page.locator('.reconciliation-summary')).toContainText('20 800,00 ₽');

  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Открыть учебный счёт v2 (печать / PDF)' }).click();
  const invoiceV2 = await popupPromise;
  await invoiceV2.waitForLoadState('domcontentloaded');
  await expect(invoiceV2.locator('.warning')).toContainText('УЧЕБНЫЙ ДОКУМЕНТ');
  await expect(invoiceV2.locator('body')).toContainText('20 800,00 ₽');
  await expect(invoiceV2.locator('a[href*="invoice-demo.pdf"]')).toContainText(
    'Оплаченный счёт v1',
  );
  await invoiceV2.close();

  const pdfResponse = await request.get(new URL('invoice-demo.pdf', baseURL).toString());
  expect(pdfResponse.status()).toBe(200);
  expect(pdfResponse.headers()['content-type']).toContain('application/pdf');
  expect((await pdfResponse.body()).subarray(0, 4).toString()).toBe('%PDF');
  expect(consoleErrors).toEqual([]);
});

test('ready scenario renders the complete invoice v2 and deep links stay reversible', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-write'], { origin: 'http://127.0.0.1:4173' });
  await page.goto('./?scenario=ready_for_approval&wave=unknown');
  await expect(page.locator('[data-item-id]')).toHaveCount(10);
  await expect(page.locator('.summary-total')).toContainText('152');
  expect(new URL(page.url()).searchParams.get('scenario')).toBe('ready_for_approval');
  expect(new URL(page.url()).searchParams.get('wave')).toBeNull();

  await page.getByRole('button', { name: 'Открыть предпросмотр' }).click();
  await page.getByRole('tab', { name: 'Сверка счёта vs спецификация' }).click();
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Открыть учебный счёт v2 (печать / PDF)' }).click();
  const invoiceV2 = await popupPromise;
  await invoiceV2.waitForLoadState('domcontentloaded');
  await expect(invoiceV2.locator('body')).toContainText('152 586,00 ₽');
  await expect(invoiceV2.locator('tbody tr')).toHaveCount(10);
  await expect(invoiceV2.locator('a[href*="invoice-demo.pdf"]')).toContainText('Исходный счёт v1');
  await invoiceV2.close();

  await page.getByRole('button', { name: 'Закрыть' }).click();
  await page.getByRole('button', { name: 'Сбросить 9/10' }).click();
  await expect(page.locator('.summary-caption')).toContainText('9 из 10');
  expect(new URL(page.url()).search).toBe('');

  await page.getByRole('button', { name: 'Сводка для руководителя / согласования' }).click();
  await expect(page.getByRole('status')).toContainText('Сводка для руководителя скопирована');

  await page.locator('#item-search').blur();
  await page.keyboard.press('/');
  await expect(page.locator('#item-search')).toBeFocused();
});

test('demo approval is local, repeat-safe and keeps modal tab focus', async ({ page }) => {
  await page.goto('./?scenario=ready_for_approval');
  const approve = page.getByRole('button', { name: 'Согласовать подбор' });
  await approve.click();
  await expect(page.getByRole('status')).toContainText('Согласование зафиксировано в демо-истории');
  await expect(page.getByRole('button', { name: 'Согласовано ✓' })).toBeDisabled();
  await expect(page.locator('.timeline-list')).toContainText(
    'Подбор согласован покупателем (демо-режим)',
  );
  expect(
    await page
      .locator('.timeline-list')
      .getByText('Подбор согласован покупателем (демо-режим)')
      .count(),
  ).toBe(1);

  await page.getByRole('button', { name: 'Открыть предпросмотр' }).click();
  await page.getByRole('tab', { name: 'Сверка счёта vs спецификация' }).click();
  await expect(page.getByRole('tab', { name: 'Сверка счёта vs спецификация' })).toBeFocused();
});

test('partial payment and mobile first screen stay buyer-facing', async ({ page }) => {
  await page.goto('./?scenario=partial_paid');
  await expect(page.locator('.status-badge')).toContainText('Оплачено 9/10');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const total = page.locator('.summary-total');
  await expect(total).toContainText('131');
  await expect(page.getByRole('link', { name: 'Скачать предварительный счёт' })).toBeVisible();
  const totalBox = await total.boundingBox();
  expect(totalBox).not.toBeNull();
  expect(totalBox!.y + totalBox!.height).toBeLessThanOrEqual(844);
  const downloadBox = await page
    .getByRole('link', { name: 'Скачать предварительный счёт' })
    .boundingBox();
  expect(downloadBox).not.toBeNull();
  expect(downloadBox!.y + downloadBox!.height).toBeLessThanOrEqual(844);
  const overflow = await page.evaluate(() => {
    const offenders = Array.from(document.querySelectorAll<HTMLElement>('*'))
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          tag: element.tagName,
          className: element.className,
          left: rect.left,
          right: rect.right,
          width: rect.width,
        };
      })
      .filter((element) => element.left < -0.5 || element.right > window.innerWidth + 0.5)
      .slice(0, 12);
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      offenders,
    };
  });
  console.log('mobile overflow metrics', JSON.stringify(overflow));
  expect(overflow.scrollWidth > overflow.innerWidth).toBe(false);
});
