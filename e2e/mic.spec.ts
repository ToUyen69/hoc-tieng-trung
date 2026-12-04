import { expect, test } from '@playwright/test'

// Micro giả của Chromium/Edge phát tiếng bíp đều, đủ để đo cao độ
test.use({ launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] } })

test('ghi âm xong vẽ được đường giọng trên đồ thị thanh điệu', async ({ page }) => {
  await page.goto('./#/bai/nhap-mon-1/2/1')
  await page.getByTestId('record-start').click()
  await expect(page.getByTestId('record-stop')).toBeVisible()
  // Bản ghi tự dừng sau vài giây
  await expect(page.getByRole('button', { name: 'Nghe giọng mình' })).toBeVisible({ timeout: 10_000 })
  await expect(page.getByTestId('tone-graph').locator('path[stroke="#ee4f92"]').first()).toBeAttached()
})
