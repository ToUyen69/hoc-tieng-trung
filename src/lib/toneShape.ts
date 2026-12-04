// Hình dạng chuẩn của thanh điệu theo thang 5 bậc của Triệu Nguyên Nhậm (1 = thấp nhất, 5 = cao nhất)
// và cách chuyển đường cao độ giọng người học về cùng thang để so sánh trực quan.
import type { PitchPoint } from './recorder'

export type Pt = [number, number]

/** Thanh 1: 55 · Thanh 2: 35 · Thanh 3: 214 (đứng một mình) · Thanh 4: 51 · Thanh nhẹ: ngắn, trung bình */
export const TONE_CONTOUR: Record<number, number[]> = {
  1: [5, 5],
  2: [3, 5],
  3: [2, 1, 1, 4],
  4: [5, 1],
  5: [3, 2.5],
}
/** Thanh 3 đứng trước âm tiết khác chỉ đọc nửa đầu (21) */
const HALF_THIRD = [2, 1, 1]

/** Các đường chuẩn (mỗi âm tiết một đường) trong khung w × h */
export function templateLines(tones: number[], w: number, h: number, pad = 8): Pt[][] {
  if (!tones.length) return []
  const weights = tones.map((t) => (t === 5 ? 0.55 : 1))
  const total = weights.reduce((a, b) => a + b, 0)
  const gap = tones.length > 1 ? 10 : 0
  const usable = w - 2 * pad - gap * (tones.length - 1)
  const lines: Pt[][] = []
  let x = pad
  tones.forEach((tone, i) => {
    const seg = (usable * weights[i]) / total
    const contour = tone === 3 && i < tones.length - 1 ? HALF_THIRD : (TONE_CONTOUR[tone] ?? TONE_CONTOUR[5])
    lines.push(contour.map((lv, k) => [x + (seg * k) / (contour.length - 1), levelToY(lv, h, pad)] as Pt))
    x += seg + gap
  })
  return lines
}

export function levelToY(level: number, h: number, pad = 8): number {
  return pad + ((5 - level) / 4) * (h - 2 * pad)
}

const semitone = (hz: number, ref: number) => 12 * Math.log2(hz / ref)

/**
 * Đường giọng người học: cao độ đổi sang nửa cung so với trung vị, rồi co giãn về thang 1–5.
 * Giọng mỗi người cao thấp khác nhau nên chỉ so hình dạng (lên, xuống, ngang), không so tuyệt đối.
 * Khoảng lặng dài hơn 0,12 giây cắt thành đoạn riêng.
 */
export function userLines(points: PitchPoint[], w: number, h: number, pad = 8): Pt[][] {
  if (points.length < 3) return []
  const sorted = points.map((p) => p.hz).sort((a, b) => a - b)
  const ref = sorted[Math.floor(sorted.length / 2)]
  const st = points.map((p) => semitone(p.hz, ref))
  const sortedSt = [...st].sort((a, b) => a - b)
  const lo = sortedSt[Math.floor(sortedSt.length * 0.05)]
  const hi = sortedSt[Math.floor(sortedSt.length * 0.95)]
  // Quãng giọng nói chuẩn khoảng 8–12 nửa cung từ bậc 1 đến bậc 5; quãng hẹp hơn thì giữ ở giữa
  const span = Math.max(hi - lo, 8)
  const mid = (hi + lo) / 2
  const toLevel = (s: number) => Math.min(5.3, Math.max(0.7, 3 + ((s - mid) / span) * 4))

  const t0 = points[0].t
  const t1 = points[points.length - 1].t
  const dur = Math.max(t1 - t0, 0.2)
  const lines: Pt[][] = []
  let cur: Pt[] = []
  points.forEach((p, i) => {
    if (i > 0 && p.t - points[i - 1].t > 0.12) {
      if (cur.length > 1) lines.push(cur)
      cur = []
    }
    cur.push([pad + ((p.t - t0) / dur) * (w - 2 * pad), levelToY(toLevel(st[i]), h, pad)])
  })
  if (cur.length > 1) lines.push(smooth(cur))
  return lines.map(smooth)
}

/** Làm mượt nhẹ bằng trung bình trượt 3 điểm */
function smooth(line: Pt[]): Pt[] {
  if (line.length < 3) return line
  return line.map((p, i) => {
    if (i === 0 || i === line.length - 1) return p
    return [p[0], (line[i - 1][1] + p[1] + line[i + 1][1]) / 3] as Pt
  })
}

export const toPath = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
