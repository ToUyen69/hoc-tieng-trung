import { expect, test } from '@playwright/test'

test('thêm từ vào ôn tập, ôn với 4 nút, thẻ hẹn lại đúng', async ({ page }) => {
  await page.goto('./#/tu/hsk1-xuexi')
  await page.getByTestId('add-srs').click()
  await expect(page.getByTestId('srs-status')).toContainText('Đang nhớ')

  await page.goto('./#/on-tap')
  await expect(page.getByTestId('new-count')).toHaveText('1')
  await page.getByTestId('start-review').click()
  // thẻ 1: nhìn chữ
  await expect(page.getByTestId('review-card')).toHaveAttribute('data-dim', 'recognize')
  // máy bận có thể bấm trước khi phím tắt kịp gắn: thử lại đến khi lật thẻ
  await expect(async () => {
    await page.keyboard.press('Space')
    await expect(page.getByTestId('review-back')).toBeVisible({ timeout: 500 })
  }).toPass()
  await expect(page.getByTestId('review-back')).toContainText('học')
  await expect(page.getByTestId('rate-4')).toContainText('ngày')
  await page.keyboard.press('4')
  // thẻ 2: nghe
  await expect(page.getByTestId('review-card')).toHaveAttribute('data-dim', 'listen')
  await page.getByTestId('show-answer').click()
  await page.getByTestId('rate-4').click()
  await expect(page.getByTestId('review-done')).toBeVisible()

  // hôm nay không còn thẻ, có dự báo 7 ngày
  await page.reload()
  await expect(page.getByText('Hôm nay không còn thẻ nào')).toBeVisible()
  await expect(page.getByTestId('forecast')).toBeVisible()
})

test('Ctrl+K: gõ pinyin số tìm ra từ, Enter mở trang từ', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByTestId('continue-card')).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByTestId('search-input').fill('xue2xi2')
  await expect(page.getByTestId('search-hit-hsk1-xuexi')).toBeVisible()
  await page.getByTestId('search-input').press('Enter')
  await expect(page).toHaveURL(/#\/tu\/hsk1-xuexi$/)
})

test('Sổ tay: lưu từ, ghi chú', async ({ page }) => {
  await page.goto('./#/tu/hsk1-ai')
  await page.getByTestId('save-word').click()
  await page.goto('./#/so-tay')
  await expect(page.getByTestId('notebook-list')).toContainText('爱')
  await page.getByTestId('tab-note').click()
  await page.getByTestId('note-input').fill('的 đọc nhẹ là de')
  await page.getByTestId('note-input').press('Enter')
  await expect(page.getByTestId('notebook-list')).toContainText('的 đọc nhẹ là de')
})

test('Sổ từ: lọc theo mức nhớ', async ({ page }) => {
  await page.goto('./#/tu/hsk1-ai')
  await page.getByTestId('add-srs').click()
  await expect(page.getByTestId('srs-status')).toBeVisible()
  await page.goto('./#/tu-vung?cap=1')
  await page.getByTestId('mem-learning').click()
  await expect(page.getByTestId('word-count')).toContainText('1')
  await expect(page.getByTestId('word-list')).toContainText('爱')
})
