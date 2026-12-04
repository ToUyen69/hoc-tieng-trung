const pad = (n: number) => String(n).padStart(2, '0')

/** Ngày theo giờ máy dạng YYYY-MM-DD */
export function dayKey(ts: number | Date = Date.now()): string {
  const d = ts instanceof Date ? ts : new Date(ts)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return dayKey(new Date(y, m - 1, d + n))
}

export const MINUTE = 60_000
export const DAY = 86_400_000

export function formatDateTimeVi(ts: number): string {
  return new Date(ts).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDateVi(day: string): string {
  const [y, m, d] = day.split('-')
  return `${d}/${m}/${y}`
}
