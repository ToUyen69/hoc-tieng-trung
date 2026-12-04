import { expect, test } from '@playwright/test'

test('xem danh sách từ HSK, lọc, mở chi tiết từ và chữ', async ({ page }) => {
  await page.goto('./#/tu-vung?cap=1')
  await expect(page.getByTestId('word-count')).toHaveText('300 từ')
  await page.getByRole('tab', { name: 'HSK 3' }).click()
  await expect(page.getByTestId('word-count')).toHaveText('500 từ')

  await page.getByRole('tab', { name: 'HSK 1' }).click()
  await page.getByTestId('word-filter').fill('xuexi')
  await page.getByTestId('word-list').getByRole('link', { name: /学习/ }).click()
  await expect(page.getByTestId('word-hanzi')).toHaveText('学习')
  await expect(page.getByText('học tập', { exact: false }).first()).toBeVisible()

  await page.getByRole('link', { name: /学/ }).first().click()
  await expect(page.getByTestId('char-big')).toHaveText('学')
  await expect(page.getByText('Nhận biết ở HSK 1')).toBeVisible()
})

test('từ bẫy Hán Việt hiện cảnh báo', async ({ page }) => {
  await page.goto('./#/tu/hsk1-dajia')
  await expect(page.getByTestId('hanviet-note')).toContainText('Bẫy Hán Việt')
  await expect(page.getByTestId('hanviet-note')).toContainText('đại gia')
})

test('font chữ Hán tự host được nạp', async ({ page }) => {
  await page.goto('./#/tu/hsk1-dajia')
  await expect(page.getByTestId('word-hanzi')).toBeVisible()
  const ok = await page.evaluate(async () => {
    await document.fonts.ready
    return document.fonts.check('16px "Noto Sans SC"', '大家')
  })
  expect(ok).toBe(true)
})
