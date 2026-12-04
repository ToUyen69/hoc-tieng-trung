import { expect, test } from '@playwright/test'

test('lộ trình có đủ bài HSK 2 (10) và HSK 3 (20), mở được bài HSK 3', async ({ page }) => {
  await page.goto('./#/lo-trinh')
  await expect(page.getByTestId('stage-2').locator('[data-testid^="lesson-"]')).toHaveCount(10)
  await expect(page.getByTestId('stage-3').locator('[data-testid^="lesson-"]')).toHaveCount(20)
  await page.goto('./#/bai/hsk3-bai-01')
  await expect(page.getByText('Hàng xóm mới').first()).toBeVisible()
})

test('thư viện ngữ pháp chuyển được giữa HSK 1, 2, 3', async ({ page }) => {
  await page.goto('./#/ngu-phap')
  await expect(page.getByTestId('grammar-count')).toContainText('/70')
  await page.getByTestId('grammar-level-2').click()
  await expect(page.getByTestId('grammar-count')).toContainText('/78')
  await page.getByTestId('grammar-level-3').click()
  await expect(page.getByTestId('grammar-count')).toContainText('/96')
  await page.getByTestId('grammar-g3-175').click()
  await expect(page.getByText('Giới từ 把, 被')).toBeVisible()
})

test('truyện HSK 2 và HSK 3 có ít nhất 15 truyện mỗi cấp', async ({ page }) => {
  for (const level of [2, 3]) {
    await page.goto(`./#/truyen?cap=${level}`)
    await expect(page.getByTestId('stories-count')).toContainText('/15')
  }
})
