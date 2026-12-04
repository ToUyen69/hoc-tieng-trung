import { expect, test } from '@playwright/test'

// Kiểm tra điều kiện cài PWA bằng chính bộ kiểm tra của trình duyệt Chromium/Edge
// (Page.getInstallabilityErrors — cùng nguồn mà Lighthouse từng dùng cho mục "Installable").
test('PWA: manifest hợp lệ, có service worker, trình duyệt báo cài được', async ({ page, context }) => {
  await page.goto('./')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)

  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBeTruthy()
  const res = await page.request.get(new URL(href!, page.url()).toString())
  expect(res.ok()).toBe(true)
  const m = await res.json()
  expect(m.name).toBe('Học Tiếng Trung HSK')
  expect(m.lang).toBe('vi')
  expect(m.display).toBe('standalone')
  expect(m.start_url).toBeTruthy()
  const sizes = m.icons.map((i: { sizes: string }) => i.sizes)
  expect(sizes).toContain('192x192')
  expect(sizes).toContain('512x512')
  expect(m.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true)
  for (const icon of m.icons) {
    expect((await page.request.get(new URL(icon.src, page.url()).toString())).ok()).toBe(true)
  }

  const cdp = await context.newCDPSession(page)
  const { installabilityErrors } = (await cdp.send('Page.getInstallabilityErrors')) as { installabilityErrors: { errorId: string }[] }
  // Playwright luôn chạy hồ sơ ẩn danh nên trình duyệt báo "in-incognito"; đó là do môi trường test, không phải lỗi của app
  expect(installabilityErrors.map((e) => e.errorId).filter((id) => id !== 'in-incognito')).toEqual([])
  const { errors } = (await cdp.send('Page.getAppManifest')) as { errors: { message: string; critical: number }[] }
  expect(errors.filter((e) => e.critical)).toEqual([])
})

test('offline: thi thử, tiến độ, truyện vẫn mở được khi mất mạng', async ({ page, context }) => {
  await page.goto('./')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)

  await context.setOffline(true)
  await page.goto('./#/thi-thu/hsk3-de-2')
  await expect(page.getByTestId('exam-start')).toBeEnabled()
  await page.getByTestId('exam-start').click()
  await expect(page.getByTestId('exam-nav-70')).toBeVisible()
  await page.goto('./#/tien-do')
  await expect(page.getByTestId('meter-grammar')).toBeVisible()
  await page.goto('./#/truyen?cap=3')
  await expect(page.getByTestId('stories-count')).toContainText('/15')
  await context.setOffline(false)
})
