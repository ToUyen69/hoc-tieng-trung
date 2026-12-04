// Phát âm một "âm thanh" trong nội dung: chuỗi chữ Hán, hoặc khóa âm tiết như "ma3".
// Âm tiết được đọc qua một chữ có cách đọc mặc định đúng âm đó (public/data/syllables.json).
import { isSyllableKey } from './pinyin'
import { speak } from './tts'

let syllableMap: Promise<Record<string, string>> | null = null

export function loadSyllables(): Promise<Record<string, string>> {
  if (!syllableMap) {
    syllableMap = fetch(`${import.meta.env.BASE_URL}data/syllables.json`).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json() as Promise<Record<string, string>>
    })
    syllableMap.catch(() => (syllableMap = null))
  }
  return syllableMap
}

/** Chuỗi văn bản thật sẽ đưa cho TTS */
export async function soundText(sound: string): Promise<string> {
  const parts = sound.trim().split(/\s+/)
  if (parts.every(isSyllableKey)) {
    const map = await loadSyllables()
    return parts.map((p) => map[p] ?? '').join('')
  }
  return sound
}

export async function playSound(sound: string | undefined, opts: { rate?: number } = {}): Promise<void> {
  if (!sound) return
  const text = await soundText(sound)
  if (text) await speak(text, opts)
}
