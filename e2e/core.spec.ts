import os from 'node:os'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'

const LESSON = 'nhap-mon-1'

async function clearAppData(page: Page) {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.deleteDatabase('hoc-tieng-trung')
        req.onsuccess = req.onerror = req.onblocked = () => resolve(null)
      }),
  )
}

test('đang làm câu 5 của bước 3, đóng app, mở lại: "Học tiếp" đưa về đúng câu 5', async ({ page }) => {
  await page.goto(`./#/bai/${LESSON}/3/5`)
  await expect(page.getByTestId('step-title')).toContainText('Bước 3/5')
  await expect(page.getByTestId('item-counter')).toHaveText('Câu 5/8')
  await page.keyboard.press('2') // chọn đáp án bằng phím
  await expect(page.getByTestId('feedback')).toBeVisible()

  // "Đóng app" rồi mở lại từ trang chủ
  await page.goto('about:blank')
  await page.goto('./')
  const card = page.getByTestId('continue-card')
  await expect(card).toContainText('Bước 3/5 — Luyện tai')
  await expect(card).toContainText('Câu 5/8')

  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(new RegExp(`#/bai/${LESSON}/3/5$`))
  await expect(page.getByTestId('feedback')).toBeVisible() // đáp án đã chọn vẫn còn
})

test('xuất sao lưu, xóa dữ liệu, nhập lại: tiến độ trở lại đủ', async ({ page }, testInfo) => {
  await page.goto(`./#/bai/${LESSON}/3/2`)
  await page.getByTestId('option-2').click()
  await expect(page.getByTestId('feedback')).toBeVisible()

  await page.goto('./#/cai-dat')
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Sao lưu tiến độ' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^tieng-trung-backup-\d{4}-\d{2}-\d{2}\.json$/)
  // Đường dẫn không dấu: trình duyệt không đọc được file trong thư mục có tên tiếng Việt của test-results
  const file = path.join(os.tmpdir(), `tieng-trung-e2e-${testInfo.workerIndex}-${Date.now()}.json`)
  await download.saveAs(file)

  await clearAppData(page)
  await page.goto('./')
  await page.reload()
  await expect(page.getByTestId('continue-card')).toContainText('Bắt đầu học')

  await page.goto('./#/cai-dat')
  await page.getByTestId('restore-input').setInputFiles(file)
  await page.getByRole('button', { name: /Thay thế toàn bộ/ }).click()
  await expect(page.getByText('Đã khôi phục tiến độ.')).toBeVisible()

  await page.goto('./')
  await expect(page.getByTestId('continue-card')).toContainText('Câu 2/8')
  await page.getByTestId('continue-card').click()
  await expect(page.getByTestId('feedback')).toBeVisible()
})

test('tắt mạng rồi mở app: vẫn vào được bài học', async ({ page, context }) => {
  await page.goto('./')
  // Đợi service worker cài xong và điều khiển trang
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByTestId('continue-card')).toBeVisible()
  await page.goto(`./#/bai/${LESSON}/2/1`)
  await expect(page.getByTestId('step-title')).toContainText('Nghe và nói theo')
  await page.goto('./#/cai-dat')
  await expect(page.getByRole('heading', { name: 'Cài đặt' })).toBeVisible()
  await context.setOffline(false)
})

test('manifest đủ điều kiện cài app', async ({ request }) => {
  const res = await request.get('./manifest.webmanifest')
  expect(res.ok()).toBe(true)
  const m = await res.json()
  expect(m).toMatchObject({ name: 'Học Tiếng Trung HSK', short_name: 'Tiếng Trung', display: 'standalone' })
  expect(m.icons.map((i: { sizes: string }) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))
  expect(m.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true)
  expect(m.shortcuts.map((s: { name: string }) => s.name)).toEqual(['Học tiếp', 'Ôn tập hôm nay', 'Luyện viết'])
})
