import { beforeEach, describe, expect, it } from 'vitest'
import { addNote, isWordSaved, listEntries, removeEntry, toggleSavedWord } from './notebook'
import { addMistake } from './progress'
import { resetDb } from './testUtils'

describe('Sổ tay', () => {
  beforeEach(resetDb)

  it('lưu rồi bỏ lưu một từ', async () => {
    expect(await toggleSavedWord('hsk1-ai', '爱', 1)).toBe(true)
    expect(await isWordSaved('hsk1-ai')).toBe(true)
    expect(await toggleSavedWord('hsk1-ai', '爱', 2)).toBe(false)
    expect(await isWordSaved('hsk1-ai')).toBe(false)
  })

  it('ghi chú mới nhất lên đầu, bỏ ghi chú rỗng, xóa được', async () => {
    await addNote('  ', 1)
    await addNote('cũ', 1)
    await addNote('mới', 2)
    const notes = await listEntries('note')
    expect(notes.map((n) => n.text)).toEqual(['mới', 'cũ'])
    await removeEntry(notes[0].id!)
    expect(await listEntries('note')).toHaveLength(1)
  })

  it('câu sai không bị lưu trùng', async () => {
    await addMistake('bai:1', 'a')
    await addMistake('bai:1', 'a')
    expect(await listEntries('mistake')).toHaveLength(1)
  })
})
