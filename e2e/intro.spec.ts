import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'

interface Item {
  kind: string
  answer?: number
  answers?: string[]
}
interface Lesson {
  id: string
  title: string
  steps: { kind: string; title: string; items: Item[] }[]
}

const dir = path.resolve('src/content/intro')
const lessons: Lesson[] = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((f) => JSON.parse(readFileSync(path.join(dir, f), 'utf8')) as Lesson)

/** Học trọn một bài: trả lời đúng mọi câu, bấm qua mọi bước, tới trang tổng kết */
async function completeLesson(page: Page, lesson: Lesson) {
  await page.goto(`./#/bai/${lesson.id}/1/1`)
  for (const [s, step] of lesson.steps.entries()) {
    await expect(page.getByTestId('step-title')).toContainText(`Bước ${s + 1}/${lesson.steps.length}`)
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
      }
      await page.getByTestId('next-button').click()
    }
  }
  await expect(page.getByTestId('summary-score')).toBeVisible()
}

test('học trọn giai đoạn Nhập môn: 9 bài đều đạt Thành thạo và mở khóa lần lượt', async ({ page }) => {
  test.setTimeout(240_000)
  await page.goto('./#/lo-trinh')
  await expect(page.getByTestId(`lesson-${lessons[1].id}`)).toContainText('Học xong bài trước để mở khóa')

  for (const lesson of lessons) {
    await completeLesson(page, lesson)
    await expect(page.getByText('Bạn thành thạo bài này rồi')).toBeVisible()
  }

  await page.goto('./#/lo-trinh')
  await expect(page.getByTestId('stage-0')).toContainText('9/9 bài')
  for (const l of lessons) await expect(page.getByTestId(`lesson-${l.id}`)).toContainText('Thành thạo')
})

test('đóng giữa bài rồi mở lại: Học tiếp về đúng câu của bài Nhập môn', async ({ page }) => {
  await page.goto('./#/bai/nhap-mon-6/3/4')
  await page.getByTestId('option-2').click()
  await expect(page.getByTestId('feedback')).toBeVisible()
  await page.goto('about:blank')
  await page.goto('./')
  await expect(page.getByTestId('continue-card')).toContainText('Bài 6')
  await page.getByTestId('continue-card').click()
  await expect(page).toHaveURL(/#\/bai\/nhap-mon-6\/3\/4$/)
  await expect(page.getByTestId('feedback')).toBeVisible()
})

test('xem thứ tự nét và viết thử', async ({ page }) => {
  await page.goto('./#/bai/nhap-mon-7/1/3')
  const box = page.getByTestId('stroke-box')
  await expect(box.locator('svg path').first()).toBeAttached()
  await page.getByRole('button', { name: 'Viết thử' }).click()
  await expect(page.getByText('Viết theo nét mờ')).toBeVisible()
})

test('bảng pinyin: bấm ô hiện đủ 4 thanh', async ({ page }) => {
  await page.goto('./#/bang-pinyin')
  await page.getByTestId('pinyin-table').getByRole('button', { name: 'ma', exact: true }).click()
  for (const t of [1, 2, 3, 4]) await expect(page.getByTestId(`tone-${t}`)).toBeEnabled()
  await expect(page.getByTestId('tone-3')).toContainText('马')
})
