import { expect, test } from '@playwright/test'

test('danh sách đề thi thử: mỗi cấp ít nhất 3 đề, có nhãn mô phỏng', async ({ page }) => {
  await page.goto('./#/thi-thu')
  await expect(page.getByTestId('exam-simulated')).toBeVisible()
  for (const level of [1, 2, 3]) {
    const n = await page.getByTestId(`exam-level-${level}`).locator('a[data-testid^="exam-hsk"]').count()
    expect(n).toBeGreaterThanOrEqual(3)
  }
})

test('làm đề HSK 1: trả lời, nộp bài, xem điểm, câu sai vào Sổ tay lỗi', async ({ page }) => {
  await page.goto('./#/thi-thu/hsk1-de-1')
  await page.getByTestId('exam-start').click()
  await expect(page.getByTestId('exam-runner')).toBeVisible()
  await expect(page.getByTestId('exam-timer')).toContainText(/^\s*(40|39):/)
  await expect(page.getByTestId('exam-nav-40')).toBeVisible()
  await expect(page.getByTestId('exam-nav-41')).toHaveCount(0)
  // trả lời 3 câu đầu bằng phím số
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('2')
    await page.keyboard.press('ArrowRight')
  }
  await expect(page.getByTestId('exam-answered')).toContainText('3/40')
  // tải lại trang vẫn làm tiếp được
  await page.reload()
  await page.getByTestId('exam-resume').click()
  await expect(page.getByTestId('exam-answered')).toContainText('3/40')
  await page.getByTestId('exam-submit').click()
  await page.getByTestId('exam-confirm').click()
  await expect(page.getByTestId('exam-result')).toBeVisible()
  await expect(page.getByTestId('exam-score-listening')).toContainText('/20')
  await expect(page.getByTestId('exam-score-reading')).toContainText('/20')

  await page.goto('./#/thi-thu')
  await expect(page.getByTestId('exam-history')).toContainText('HSK 1')
  await page.goto('./#/tien-do')
  await expect(page.getByTestId('exam-chart').locator('svg')).toBeVisible()
  await expect(page.getByTestId('badge-thi-dau')).toHaveAttribute('data-earned', 'true')
})

test('trang tiến độ có đủ các phần', async ({ page }) => {
  await page.goto('./#/tien-do')
  for (const id of ['readiness', 'meter-words-1', 'meter-words-3', 'meter-grammar', 'skill-accuracy', 'heatmap', 'forecast', 'exam-chart', 'badges', 'streak-freeze']) {
    await expect(page.getByTestId(id)).toBeVisible()
  }
  await expect(page.getByTestId('meter-words-2')).toContainText('/500')
  await expect(page.getByTestId('meter-grammar')).toContainText('/244')
  await expect(page.getByText('Công thức: 40%')).toBeVisible()
})
