import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

interface Q {
  options: string[]
  answer: number
}
const stories = JSON.parse(readFileSync('public/data/stories-hsk1.json', 'utf8')) as { id: string; title: string; questions: Q[] }[]
const words = JSON.parse(readFileSync('public/data/words-hsk1.json', 'utf8')) as { hanzi: string; meaningVi: string }[]

test('Truyện: mở từ thư viện, trả lời đúng hết thì được đánh dấu "Đã đọc"', async ({ page }) => {
  const s = stories[0]
  await page.goto('./#/truyen')
  await expect(page.getByTestId('stories-count')).toContainText(`0/${stories.length}`)
  await page.getByTestId(`story-${s.id}`).click()
  await expect(page.getByTestId('story-text')).toBeVisible()
  // HSK 1: pinyin hiện sẵn, bản dịch ẩn
  await expect(page.getByTestId('toggle-pinyin')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('toggle-translation')).toHaveAttribute('aria-pressed', 'false')
  for (const [i, q] of s.questions.entries()) await page.getByTestId(`q${i + 1}-opt-${q.answer + 1}`).click()
  await expect(page.getByTestId('story-done')).toContainText(`${s.questions.length}/${s.questions.length}`)
  await page.getByRole('link', { name: 'Thư viện truyện' }).click()
  await expect(page.getByTestId('stories-count')).toContainText(`1/${stories.length}`)
  await expect(page.getByTestId(`story-${s.id}`)).toContainText('Đã đọc')
})

test('Nghe: nghe từ, chọn chữ, có phản hồi và câu tiếp', async ({ page }) => {
  await page.goto('./#/luyen/nghe?muc=tu')
  await expect(page.getByTestId('replay')).toBeVisible()
  await page.getByTestId('choice-opt-1').click()
  await expect(page.getByTestId('practice-feedback')).toBeVisible()
  await expect(page.getByTestId('tally')).toContainText('/1')
  await page.getByTestId('drill-next').click()
  await expect(page.getByTestId('practice-feedback')).toHaveCount(0)
})

test('Nghe: chính tả pinyin chấm đáp án', async ({ page }) => {
  await page.goto('./#/luyen/nghe?muc=chinhta')
  await page.getByTestId('dict-input').fill('zzz9')
  await page.getByTestId('dict-check').click()
  await expect(page.getByTestId('practice-feedback')).toContainText('Chưa đúng')
})

test('Đọc: nhận mặt chữ chọn đúng nghĩa', async ({ page }) => {
  await page.goto('./#/luyen/doc?muc=nhan')
  const hanzi = (await page.getByTestId('recog-word').innerText()).trim()
  const meanings = new Set(words.filter((w) => w.hanzi === hanzi).map((w) => w.meaningVi))
  const opts = page.getByTestId('choice').getByRole('button')
  for (let i = 0; i < 4; i++) {
    const txt = (await opts.nth(i).innerText()).replace(/^\d\s*/, '').trim()
    if (meanings.has(txt)) {
      await opts.nth(i).click()
      break
    }
  }
  await expect(page.getByTestId('practice-feedback')).toContainText('Đúng rồi')
})

test('Đọc: ghép 5 cặp chữ – nghĩa', async ({ page }) => {
  await page.goto('./#/luyen/doc?muc=ghep')
  const left = page.locator('[data-testid^="match-l-"]')
  await expect(left).toHaveCount(5)
  for (let i = 0; i < 5; i++) {
    const id = (await left.nth(i).getAttribute('data-testid'))!.replace('match-l-', '')
    await left.nth(i).click()
    await page.getByTestId(`match-r-${id}`).click()
  }
  await expect(page.getByTestId('match-done')).toContainText('Sai 0 lần')
})
