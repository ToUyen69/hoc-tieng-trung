import { describe, expect, it } from 'vitest'
import { levelToY, templateLines, userLines } from './toneShape'
import { cleanPitch } from './recorder'

const W = 300
const H = 120

describe('đồ thị thanh điệu', () => {
  it('thanh 2 đi lên, thanh 4 đi xuống, thanh 1 nằm ngang ở cao', () => {
    const [t2] = templateLines([2], W, H)
    expect(t2[t2.length - 1][1]).toBeLessThan(t2[0][1]) // y nhỏ hơn = cao hơn
    const [t4] = templateLines([4], W, H)
    expect(t4[t4.length - 1][1]).toBeGreaterThan(t4[0][1])
    const [t1] = templateLines([1], W, H)
    expect(t1[0][1]).toBe(levelToY(5, H))
    expect(t1[1][1]).toBe(levelToY(5, H))
  })

  it('thanh 3 đứng trước âm tiết khác chỉ còn nửa đầu (không đi lên)', () => {
    const [first, second] = templateLines([3, 4], W, H)
    expect(first[first.length - 1][1]).toBeGreaterThanOrEqual(first[0][1])
    expect(second.length).toBe(2)
  })

  it('giọng đi lên được vẽ thành đường đi lên, không phụ thuộc giọng cao hay thấp', () => {
    for (const base of [110, 220]) {
      const pts = Array.from({ length: 30 }, (_, i) => ({ t: i * 0.02, hz: base * 2 ** ((i / 29) * 0.6) }))
      const [line] = userLines(pts, W, H)
      expect(line[line.length - 1][1]).toBeLessThan(line[0][1] - 20)
    }
  })

  it('khoảng lặng cắt đường thành nhiều đoạn', () => {
    const a = Array.from({ length: 10 }, (_, i) => ({ t: i * 0.02, hz: 200 }))
    const b = Array.from({ length: 10 }, (_, i) => ({ t: 0.6 + i * 0.02, hz: 180 }))
    expect(userLines([...a, ...b], W, H)).toHaveLength(2)
  })

  it('lọc bỏ điểm nhiễu ngoài giọng nói và nhảy quãng tám', () => {
    const pts = [
      ...Array.from({ length: 10 }, (_, i) => ({ t: i, hz: 200 })),
      { t: 11, hz: 30 },
      { t: 12, hz: 800 },
      { t: 13, hz: 410 },
    ]
    expect(cleanPitch(pts)).toHaveLength(10)
  })
})
