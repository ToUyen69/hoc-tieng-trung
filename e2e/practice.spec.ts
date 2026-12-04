import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

interface Tok {
  t: string
}
interface Sent {
  zh: string
  vi: string
  tokens: Tok[]
}
const sentences = JSON.parse(readFileSync('public/data/sentences-hsk1.json', 'utf8')) as Sent[]
const words = JSON.parse(readFileSync('public/data/words-hsk1.json', 'utf8')) as { hanzi: string; pinyin: string; meaningVi: string }[]

/** Vẽ một nét bằng chuột trong ô viết (toạ độ tương đối 0..1) */
async function drawStroke(page: Page, box: { x: number; y: number; width: number; height: number }, from: [number, number], to: [number, number]) {
  await page.mouse.move(box.x + from[0] * box.width, box.y + from[1] * box.height)
  await page.mouse.down()
  await page.mouse.move(box.x + to[0] * box.width, box.y + to[1] * box.height, { steps: 15 })
  await page.mouse.up()
}

test('Viết: viết chữ 一 không gợi ý thì được tính "đã viết được"', async ({ page }) => {
  await page.goto('./#/luyen/viet?muc=chu&cap=2')
  await expect(page.getByTestId('written-count')).toContainText('0/100')
  await page.getByTestId('char-grid').getByRole('button', { name: '一', exact: true }).click()
  await page.getByTestId('mode-blind').click()
  const svg = page.getByTestId('char-practice').getByTestId('stroke-box').locator('svg')
  await expect(svg).toBeVisible()
  const box = (await svg.boundingBox())!
  await drawStroke(page, box, [0.15, 0.5], [0.85, 0.5])
  await expect(page.getByTestId('blind-result')).toContainText('Viết được rồi')
  await expect(page.getByTestId('written-count')).toContainText('1/100')
})

test('Viết: sắp xếp câu đúng thứ tự', async ({ page }) => {
  await page.goto('./#/luyen/viet?muc=xep')
  const card = page.getByTestId('order-card')
  await expect(card).toBeVisible()
  const viText = (await card.locator('p').nth(1).innerText()).trim()
  const s = sentences.find((x) => x.vi === viText)!
  const parts = s.tokens.map((t) => t.t).filter((t) => !/^[\p{P}\s]+$/u.test(t))
  const used = new Set<number>()
  for (const p of parts) {
    const pieces = card.locator('[data-testid^="order-piece-"]')
    const n = await pieces.count()
    for (let i = 0; i < n; i++) {
      if (used.has(i)) continue
      if ((await pieces.nth(i).innerText()) === p) {
        used.add(i)
        await pieces.nth(i).click()
        break
      }
    }
  }
  await expect(page.getByTestId('practice-feedback')).toContainText('Đúng rồi')
  await expect(page.getByTestId('tally')).toContainText('1/1')
})

test('Viết: gõ chữ Hán cho từ', async ({ page }) => {
  await page.goto('./#/luyen/viet?muc=go')
  const card = page.getByTestId('type-card')
  await expect(card).toBeVisible()
  const meaning = (await card.locator('p').nth(1).innerText()).trim()
  const pinyin = (await card.locator('p').nth(2).innerText()).trim()
  const w = words.find((x) => x.meaningVi === meaning && x.pinyin === pinyin)!
  await page.getByTestId('type-input').fill(w.hanzi)
  await page.getByTestId('type-input').press('Enter')
  await expect(page.getByTestId('practice-feedback')).toContainText('Đúng rồi')
})

test('Nói: mất mạng thì chuyển sang tự đánh giá, vẫn ghi vào thống kê', async ({ page, context }) => {
  await page.goto('./#/luyen/noi?muc=nhac')
  await expect(page.getByTestId('shadow-card')).toBeVisible()
  await context.setOffline(true)
  await expect(page.getByTestId('speech-fallback')).toBeVisible()
  await page.getByTestId('self-good').click()
  await expect(page.getByTestId('tally')).toContainText('1/1')
  // ghi âm + đồ thị thanh vẫn có (chạy offline)
  await expect(page.getByTestId('record-start')).toBeVisible()
  await context.setOffline(false)
  await page.goto('./#/luyen')
  await expect(page.getByTestId('skill-speaking')).toContainText('100%')
})

test('Thi Nói mô phỏng: làm hết 7 câu rồi xem lại', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('./#/luyen/noi?muc=thi')
  await page.getByTestId('exam-start').click()
  for (let i = 0; i < 7; i++) {
    const q = page.getByTestId('exam-question')
    await expect(q).toContainText(`Câu ${i + 1}/7`)
    if (i >= 3) await page.getByTestId('exam-skip-prep').click({ timeout: 20_000 })
    await page.getByTestId('exam-finish-now').click({ timeout: 20_000 })
  }
  await expect(page.getByTestId('exam-review')).toBeVisible()
  await expect(page.getByTestId('exam-review')).toContainText('Câu trả lời gợi ý')
})
