import { describe, expect, it } from 'vitest'
import { samePinyin, sameHanzi, splitPinyin, toMarked, toNumbered, tonesOf } from './pinyin'

describe('pinyin', () => {
  it('đổi dấu ↔ số', () => {
    expect(toNumbered('mǎ')).toBe('ma3')
    expect(toNumbered('lǜ')).toBe('lv4')
    expect(toNumbered('ma')).toBe('ma5')
    expect(toMarked('ma3')).toBe('mǎ')
    expect(toMarked('lv4')).toBe('lǜ')
    expect(toMarked('hao3')).toBe('hǎo')
    expect(toMarked('gou3')).toBe('gǒu')
    expect(toMarked('gui4')).toBe('guì')
    expect(toMarked('liu2')).toBe('liú')
    expect(toMarked('xue2')).toBe('xué')
    expect(toMarked('ma5')).toBe('ma')
  })

  it('tách âm tiết', () => {
    expect(splitPinyin('Nǐ hǎo')).toEqual(['ni3', 'hao3'])
    expect(splitPinyin('nǐhǎo')).toEqual(['ni3', 'hao3'])
    expect(splitPinyin('ni3hao3')).toEqual(['ni3', 'hao3'])
    expect(splitPinyin('xièxie')).toEqual(['xie4', 'xie5'])
    expect(splitPinyin("Xī'ān")).toEqual(['xi1', 'an1'])
    expect(splitPinyin('zhōngguó')).toEqual(['zhong1', 'guo2'])
    expect(tonesOf('māma')).toEqual([1, 5])
  })

  it('so đáp án', () => {
    expect(samePinyin('ni3 hao3', 'nǐ hǎo')).toBe(true)
    expect(samePinyin('NI3HAO3', 'nǐ hǎo')).toBe(true)
    expect(samePinyin('xie4xie', 'xièxie')).toBe(true)
    expect(samePinyin('ni2 hao3', 'nǐ hǎo')).toBe(false)
    expect(samePinyin('lv4', 'lǜ')).toBe(true)
    expect(samePinyin('', 'a')).toBe(false)
    expect(sameHanzi('你好！', '你好')).toBe(true)
    expect(sameHanzi('你们', '你好')).toBe(false)
  })
})
