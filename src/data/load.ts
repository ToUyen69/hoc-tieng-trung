// Tải dữ liệu từ vựng / chữ Hán từ public/data (service worker đã cache sẵn nên dùng offline được)
import { useEffect, useState } from 'react'
import type { Char, HskLevel, Word } from './types'
import type { GrammarPoint } from '../content/types'

export const LEVELS: HskLevel[] = [1, 2, 3]

const cache = new Map<string, Promise<unknown>>()

function loadJson<T>(file: string): Promise<T> {
  let p = cache.get(file)
  if (!p) {
    // Đường dẫn tương đối để chạy được cả khi app nằm trong thư mục con (GitHub Pages)
    p = fetch(`${import.meta.env.BASE_URL}data/${file}`).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status} ${file}`)
      return r.json()
    })
    p.catch(() => cache.delete(file))
    cache.set(file, p)
  }
  return p as Promise<T>
}

export const loadWords = (level: HskLevel) => loadJson<Word[]>(`words-hsk${level}.json`)
export const loadAllWords = async () => (await Promise.all(LEVELS.map(loadWords))).flat()
export const loadChars = () => loadJson<Char[]>('chars.json')

export type Loaded<T> = { status: 'loading' } | { status: 'error' } | { status: 'ok'; data: T }

/** Hook nhỏ: chạy hàm tải, trả về trạng thái */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]): Loaded<T> {
  const [state, setState] = useState<Loaded<T>>({ status: 'loading' })
  useEffect(() => {
    let alive = true
    setState({ status: 'loading' })
    fn().then(
      (data) => alive && setState({ status: 'ok', data }),
      (e) => {
        console.error(e)
        if (alive) setState({ status: 'error' })
      },
    )
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return state
}

export const loadGrammar = (level: HskLevel) => loadJson<GrammarPoint[]>(`grammar-hsk${level}.json`)

export interface BankSentence {
  zh: string
  pinyin: string
  vi: string
  tokens: import('../content/types').Token[]
  lessonId: string
  level: number
}

/** Ngân hàng câu theo cấp (cấp chưa có nội dung trả về mảng rỗng) */
export const loadSentences = (level: HskLevel) => loadJson<BankSentence[]>(`sentences-hsk${level}.json`).catch(() => [] as BankSentence[])

/** Truyện đọc theo cấp (cấp chưa có truyện trả về mảng rỗng) */
export const loadStories = (level: HskLevel) =>
  loadJson<import('../content/types').Story[]>(`stories-hsk${level}.json`).catch(() => [] as import('../content/types').Story[])

export async function loadStory(id: string) {
  const level = Number(id.match(/^hsk(\d)/)?.[1] ?? 1) as HskLevel
  return (await loadStories(level)).find((s) => s.id === id)
}
