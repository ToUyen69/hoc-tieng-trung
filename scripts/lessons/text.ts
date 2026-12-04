// Tách từ, gắn pinyin / Hán Việt / nghĩa cho câu tiếng Trung, dựa trên danh sách từ HSK.
// Ưu tiên từ HSK 1 (và vài tên riêng cho phép); chữ nào không thuộc phạm vi thì đánh dấu để báo lỗi.
import type { Char, Word } from '../../src/data/types.ts'
import type { Sentence, Token } from '../../src/content/types.ts'
import { splitPinyin, toMarked } from '../../src/lib/pinyin.ts'

/** Tên riêng và vài từ ngữ pháp được phép dùng dù không nằm trong danh sách từ HSK 1 */
export const EXTRAS: Record<string, { p: string; h: string; m: string }> = {
  阿兰: { p: 'Ā Lán', h: 'a lan', m: 'A Lan (tên bạn nữ người Việt)' },
  小明: { p: 'Xiǎo Míng', h: 'tiểu minh', m: 'Tiểu Minh (tên bạn nam)' },
  王: { p: 'Wáng', h: 'vương', m: 'Vương (họ)' },
  李: { p: 'Lǐ', h: 'lý', m: 'Lý (họ)' },
  越南: { p: 'Yuènán', h: 'việt nam', m: 'Việt Nam' },
  河内: { p: 'Hénèi', h: 'hà nội', m: 'Hà Nội' },
  北京: { p: 'Běijīng', h: 'bắc kinh', m: 'Bắc Kinh' },
  上海: { p: 'Shànghǎi', h: 'thượng hải', m: 'Thượng Hải' },
  没: { p: 'méi', h: 'một', m: 'không, chưa (phủ định quá khứ; xem điểm ngữ pháp 20)' },
  杯: { p: 'bēi', h: 'bôi', m: 'cốc, ly (lượng từ; xem điểm ngữ pháp 13)' },
  啊: { p: 'a', h: 'a', m: 'trợ từ cảm thán cuối câu' },
  常: { p: 'cháng', h: 'thường', m: 'thường, hay (xem điểm ngữ pháp HSK 2 số 87)' },
  瓶: { p: 'píng', h: 'bình', m: 'chai, bình (lượng từ; danh từ là 瓶子 HSK 3)' },
  假: { p: 'jià', h: 'giá', m: 'kỳ nghỉ (khi tách 放假: 放了假, 放几天假)' },
  澡: { p: 'zǎo', h: 'táo', m: 'tắm (khi tách 洗澡: 洗个澡)' },
  成: { p: 'chéng', h: 'thành', m: 'xong, thành (bổ ngữ kết quả: 完不成)' },
  盘: { p: 'pán', h: 'bàn', m: 'đĩa (lượng từ; xem điểm ngữ pháp HSK 3 số 161)' },
}

const PUNCT_MAP: Record<string, string> = { '，': ',', '。': '.', '！': '!', '？': '?', '、': ',', '：': ':', '；': ';', '“': '“', '”': '”', '（': '(', '）': ')', '…': '…', '—': '—' }
const HAN = /\p{Script=Han}/u

export interface Seg {
  t: string
  /** 'hsk1' | 'extra' | 'higher' (từ HSK 2–3) | 'unknown' (chữ lẻ ngoài phạm vi) | 'punct' */
  kind: 'hsk1' | 'extra' | 'higher' | 'unknown' | 'punct'
  word?: Word
}

export class TextTool {
  private hsk1 = new Map<string, Word>()
  private higher = new Map<string, Word>()
  private chars = new Map<string, Char>()
  private maxLen = 1

  /** level: cấp đang soạn; từ ở cấp này trở xuống là "trong phạm vi" (kind 'hsk1') */
  constructor(words: Word[], chars: Char[], level = 1) {
    for (const w of words) {
      const m = w.level <= level ? this.hsk1 : this.higher
      if (!m.has(w.hanzi)) m.set(w.hanzi, w)
      this.maxLen = Math.max(this.maxLen, [...w.hanzi].length)
    }
    for (const c of chars) this.chars.set(c.char, c)
  }

  hsk1Word(hanzi: string) {
    return this.hsk1.get(hanzi)
  }

  /** Tách từ tham lam (dài nhất trước). Dấu cách ASCII trong câu nguồn dùng để ép ranh giới từ. */
  segment(zh: string): Seg[] {
    const out: Seg[] = []
    for (const chunk of zh.split(' ')) {
      const cs = [...chunk]
      let i = 0
      while (i < cs.length) {
        const ch = cs[i]
        if (!HAN.test(ch)) {
          // gộp chuỗi không phải chữ Hán (dấu câu, số, ___)
          let j = i
          while (j < cs.length && !HAN.test(cs[j])) j++
          out.push({ t: cs.slice(i, j).join(''), kind: 'punct' })
          i = j
          continue
        }
        let hit: Seg | undefined
        for (let len = Math.min(this.maxLen, cs.length - i); len >= 1 && !hit; len--) {
          const s = cs.slice(i, i + len).join('')
          if (EXTRAS[s]) hit = { t: s, kind: 'extra' }
          else if (this.hsk1.has(s)) hit = { t: s, kind: 'hsk1', word: this.hsk1.get(s) }
        }
        if (!hit) {
          // ngoài phạm vi HSK 1: thử từ HSK 2–3 dài nhất, không thì chữ lẻ
          for (let len = Math.min(this.maxLen, cs.length - i); len >= 1 && !hit; len--) {
            const s = cs.slice(i, i + len).join('')
            if (this.higher.has(s)) hit = { t: s, kind: 'higher', word: this.higher.get(s) }
          }
          hit ??= { t: ch, kind: 'unknown' }
        }
        out.push(hit)
        i += [...hit.t].length
      }
    }
    return out
  }

  private charPinyin(c: string) {
    return this.chars.get(c)?.pinyin[0] ?? '?'
  }

  private segPinyin(s: Seg): string {
    if (s.kind === 'extra') return EXTRAS[s.t].p
    if (s.word) return s.word.pinyin
    return [...s.t].map((c) => this.charPinyin(c)).join('')
  }

  private segHanViet(s: Seg): string {
    if (s.kind === 'extra') return EXTRAS[s.t].h
    if (s.word?.hanViet.length) return s.word.hanViet.join(' ')
    return [...s.t].map((c) => this.chars.get(c)?.hanViet[0] ?? '').join(' ')
  }

  /** Tạo câu đã tách từ, kèm pinyin cả câu (biến điệu 一, 不 như sách giáo khoa) */
  sentence(zh: string, vi: string): { sentence: Sentence; segs: Seg[] } {
    const segs = this.segment(zh)
    const pins = segs.map((s) => (s.kind === 'punct' ? '' : this.segPinyin(s)))
    const NUM = /^[零一二两三四五六七八九十]$/
    for (let k = 0; k < segs.length; k++) {
      const t = segs[k].t
      if (t !== '一' && t !== '不') continue
      const next = segs[k + 1]
      if (!next || next.kind === 'punct') continue
      const nextTone = Number(splitPinyin(pins[k + 1])[0]?.slice(-1))
      if (t === '不') {
        if (nextTone === 4) pins[k] = 'bú'
      } else {
        const prev = segs[k - 1]?.t ?? ''
        if (prev === '第' || NUM.test(prev) || NUM.test(next.t) || /^[月号日点]/.test(next.t)) continue
        if (nextTone === 4) pins[k] = 'yí'
        else if (nextTone >= 1 && nextTone <= 3) pins[k] = 'yì'
      }
    }
    const tokens: Token[] = segs.map((s, k) => {
      if (s.kind === 'punct') return { t: s.t }
      const tok: Token = { t: s.t, p: pins[k], h: this.segHanViet(s) }
      if (s.kind === 'extra') tok.m = EXTRAS[s.t].m
      else if (s.word) {
        tok.m = shortMeaning(s.word.meaningVi)
        tok.w = s.word.id
      }
      return tok
    })
    // Ghép pinyin: từ cách nhau dấu cách, dấu câu dính vào từ trước
    let py = ''
    segs.forEach((s, k) => {
      if (s.kind === 'punct') {
        const p = [...s.t].map((c) => PUNCT_MAP[c] ?? c).join('')
        py += p === '“' || p === '(' ? ` ${p}` : p
      } else if (s.t === '们' && segs[k - 1] && segs[k - 1].kind !== 'punct') py += pins[k]
      else py += (py && !/[“(]$/.test(py) ? ' ' : '') + pins[k]
    })
    py = py.trim().replace(/(^|[.!?]\s+)([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])/g, (_m, a: string, b: string) => a + b.toUpperCase())
    return { sentence: { zh: zh.replace(/ /g, ''), pinyin: py, vi, tokens }, segs }
  }

  /** Thông tin chữ dùng cho thẻ từ */
  charInfo(c: string, syllable: string) {
    const ch = this.chars.get(c)
    return {
      char: c,
      pinyin: syllable,
      hanViet: ch?.hanViet[0] ?? '',
      strokeCount: ch?.strokeCount ?? 0,
      radical: ch?.radical ?? null,
      decomposition: ch?.decomposition ?? null,
      meaningEn: ch?.meaningEn ?? null,
    }
  }
}

/** Nghĩa ngắn để làm phương án trả lời: lấy cụm đầu trước dấu ";" */
export function shortMeaning(m: string): string {
  let s = m.split(/;|\(/)[0].trim()
  if (s.length > 38) s = s.split(',')[0].trim()
  return s
}

/** Tách pinyin của từ thành từng âm tiết có dấu (để gắn ruby trên từng chữ) */
export function syllablesMarked(pinyin: string): string[] {
  return splitPinyin(pinyin).map(toMarked)
}
