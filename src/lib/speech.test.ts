import { describe, expect, it } from 'vitest'
import { bestScore, normalizeHan, scoreSpeech } from './speech'

describe('chấm phát âm theo chữ nhận dạng được', () => {
  it('chuẩn hóa: bỏ dấu câu, đổi số sang chữ Hán', () => {
    expect(normalizeHan('你好！我 3 岁。')).toBe('你好我三岁')
    expect(normalizeHan('25个')).toBe('二十五个')
    expect(normalizeHan('10点')).toBe('十点')
  })
  it('nói đúng hết: 100%', () => {
    const s = scoreSpeech('我是学生。', '我是学生')
    expect(s.score).toBe(1)
    expect(s.marks.every((m) => m.ok)).toBe(true)
  })
  it('sai một chữ: tô đỏ đúng chữ đó', () => {
    const s = scoreSpeech('我是学生。', '我是学校')
    expect(s.marks.map((m) => m.ok)).toEqual([true, true, true, false])
    // 3 đúng, 1 thừa → (3 - 0.5) / 4
    expect(s.score).toBe(0.63)
  })
  it('thiếu chữ và không nói gì', () => {
    expect(scoreSpeech('我爱我的家', '我爱家').marks.map((m) => m.ok)).toEqual([true, true, false, false, true])
    expect(scoreSpeech('你好', '').score).toBe(0)
  })
  it('chọn phương án nhận dạng khớp nhất', () => {
    const b = bestScore('他是老师', ['她是老师', '他是老师'])
    expect(b.score).toBe(1)
    expect(b.heard).toBe('他是老师')
  })
})
