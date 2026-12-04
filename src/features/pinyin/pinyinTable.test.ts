import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { availableTones, FINAL_GROUPS, INITIALS, spell, type FinalGroup } from './pinyinTable'

describe('bảng pinyin', () => {
  it('ghép đúng quy tắc chính tả', () => {
    expect(spell('j', 'ü', 'v')).toBe('ju')
    expect(spell('x', 'üan', 'v')).toBe('xuan')
    expect(spell('l', 'ü', 'v')).toBe('lv')
    expect(spell('n', 'üe', 'v')).toBe('nve')
    expect(spell('b', 'ü', 'v')).toBeNull()
    expect(spell('', 'iou', 'i')).toBe('you')
    expect(spell('d', 'iou', 'i')).toBe('diu')
    expect(spell('g', 'uei', 'u')).toBe('gui')
    expect(spell('', 'ü', 'v')).toBe('yu')
    expect(spell('zh', 'i', 'a')).toBe('zhi')
    expect(spell('zh', 'i', 'i')).toBeNull()
    expect(spell('b', 'i', 'i')).toBe('bi')
    expect(spell('b', 'i', 'a')).toBeNull()
  })

  it('bảng phủ gần hết các âm tiết thông dụng (≥ 380 âm có tiếng đọc mẫu)', () => {
    const map = JSON.parse(readFileSync('public/data/syllables.json', 'utf8')) as Record<string, string>
    const cells = new Set<string>()
    for (const g of Object.keys(FINAL_GROUPS) as FinalGroup[])
      for (const ini of INITIALS)
        for (const f of FINAL_GROUPS[g]) {
          const b = spell(ini, f, g)
          if (b && availableTones(b, map).length) cells.add(b)
        }
    expect(cells.size).toBeGreaterThanOrEqual(380)
    for (const s of ['ma', 'zhi', 'lv', 'xue', 'yuan', 'wo', 'er', 'jiong']) expect(cells.has(s), s).toBe(true)
  })
})
