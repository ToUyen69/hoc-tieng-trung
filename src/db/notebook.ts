// Sổ tay: từ đã lưu, câu làm sai, ghi chú
import { db } from './db'
import type { NotebookEntry } from './types'

export async function isWordSaved(wordId: string): Promise<boolean> {
  return (await db.notebook.where('refId').equals(wordId).filter((n) => n.kind === 'word').count()) > 0
}

/** Lưu / bỏ lưu một từ. Trả về true nếu sau thao tác từ đang được lưu. */
export async function toggleSavedWord(wordId: string, text: string, now = Date.now()): Promise<boolean> {
  return db.transaction('rw', db.notebook, async () => {
    const rows = await db.notebook.where('refId').equals(wordId).filter((n) => n.kind === 'word').toArray()
    if (rows.length) {
      await db.notebook.bulkDelete(rows.map((r) => r.id!))
      return false
    }
    await db.notebook.add({ kind: 'word', refId: wordId, text, createdAt: now })
    return true
  })
}

export async function addNote(text: string, now = Date.now()): Promise<void> {
  const t = text.trim()
  if (t) await db.notebook.add({ kind: 'note', refId: `note:${now}`, text: t, createdAt: now })
}

export async function removeEntry(id: number): Promise<void> {
  await db.notebook.delete(id)
}

export async function listEntries(kind: NotebookEntry['kind']): Promise<NotebookEntry[]> {
  return (await db.notebook.where('kind').equals(kind).toArray()).sort((a, b) => b.createdAt - a.createdAt)
}
