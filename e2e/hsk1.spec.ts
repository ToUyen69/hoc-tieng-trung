import { readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'

interface Item {
  kind: string
  answer?: number
  answers?: string[]
}
interface Lesson {
  id: string
  steps: { kind: string; items: Item[] }[]
}

const lesson = JSON.parse(readFileSync(path.resolve('src/content/hsk1/lessons/hsk1-bai-01.json'), 'utf8')) as Lesson

test('học trọn bài 1 HSK 1 qua đủ 7 bước, đạt Thành thạo', async ({ page }) => {
  test.setTimeout(180_000)
  expect(lesson.steps.map((s) => s.kind)).toHaveLength(7)
  await page.goto(`./#/bai/${lesson.id}/1/1`)
  await expect(page.getByTestId('ai-badge')).toBeAttached()
  for (const [s, step] of lesson.steps.entries()) {
    await expect(page.getByTestId('step-title')).toContainText(`Bước ${s + 1}/7`)
    if (step.kind === 'summary') break
    for (const [i, item] of step.items.entries()) {
      await expect(page.getByTestId('item-counter')).toHaveText(`Câu ${i + 1}/${step.items.length}`)
      if (item.kind === 'choice') {
        await page.getByTestId(`option-${item.answer! + 1}`).click()
        await expect(page.getByTestId('feedback')).toContainText('Đúng rồi')
      } else if (item.kind === 'input') {
        await page.getByTestId('answer-input').fill(item.answers![0])
        await page.getByTestId('answer-input').press('Enter')
        await expect(page.getByTestId('feedback')).toContainText('Đúng rồi')
      } else if (item.kind === 'word') {
        await expect(page.getByTestId('word-card')).toBeVisible()
      } else if (item.kind === 'grammar') {
        await expect(page.getByTestId('grammar-card')).toBeVisible()
      } else if (item.kind === 'dialogue') {
        await expect(page.getByTestId('dialogue')).toBeVisible()
      }
      await page.getByTestId('next-button').click()
    }
  }
  await expect(page.getByTestId('summary-score')).toBeVisible()
  await expect(page.getByText('Bạn thành thạo bài này rồi')).toBeVisible()
})

test('đóng giữa bài HSK 1 rồi mở lại: Học tiếp về đúng chỗ', async ({ page }) => {
  await page.goto(`./#/bai/${lesson.id}/2/5`)
  await expect(page.getByTestId('word-card')).toBeVisible()
  // chờ vị trí đã ghi vào IndexedDB rồi mới "đóng"
  await page.goto('./#/')
  await expect(page.getByTestId('continue-card')).toContainText('Câu 5/15')
  await page.goto('about:blank')
  await page.goto('./')
  await expect(page.getByTestId('continue-card')).toContainText('Xin chào')
  await page.getByTestId('continue-card').click()
  await expect(page).toHaveURL(new RegExp(`#/bai/${lesson.id}/2/5$`))
  await expect(page.getByTestId('item-counter')).toHaveText('Câu 5/15')
})

test('hội thoại: chạm vào từ để tra nghĩa', async ({ page }) => {
  await page.goto(`./#/bai/${lesson.id}/4/1`)
  await expect(page.getByTestId('dialogue')).toBeVisible()
  await page.getByTestId('dialogue-line-0').getByRole('button', { name: /^你好/ }).click()
  await expect(page.getByTestId('word-lookup')).toContainText('nǐ hǎo')
})

test('thư viện ngữ pháp: đánh dấu đã nắm', async ({ page }) => {
  await page.goto('./#/ngu-phap')
  await expect(page.getByTestId('grammar-count')).toContainText('0/70')
  await page.getByTestId('grammar-g1-09').click()
  await expect(page.getByTestId('grammar-card')).toBeVisible()
  await page.getByTestId('mark-mastered').click()
  await page.goto('./#/ngu-phap')
  await expect(page.getByTestId('grammar-count')).toContainText('1/70')
})
