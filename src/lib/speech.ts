// Chấm phát âm bằng Web Speech API (SpeechRecognition, zh-CN).
// Chrome và Edge gửi âm thanh lên máy chủ nhận dạng nên cần mạng. Không có thì app chuyển sang tự đánh giá.

/** Bỏ dấu câu, khoảng trắng; đổi số Ả Rập sang chữ Hán (máy nhận dạng hay trả "3" thay vì 三) */
export function normalizeHan(s: string): string {
  const digits = '零一二三四五六七八九'
  return s
    .replace(/\d+/g, (d) => numberToHan(Number(d)) ?? [...d].map((c) => digits[Number(c)]).join(''))
    .replace(/[\s\p{P}\p{S}a-zA-Z]/gu, '')
}

/** 0–99 theo cách đọc thường (十, 二十五); số lớn hơn thì đọc từng chữ số */
function numberToHan(n: number): string | null {
  const d = '零一二三四五六七八九'
  if (n < 10) return d[n]
  if (n < 20) return '十' + (n % 10 ? d[n % 10] : '')
  if (n < 100) return d[Math.floor(n / 10)] + '十' + (n % 10 ? d[n % 10] : '')
  return null
}

export interface CharMark {
  char: string
  ok: boolean
}

export interface SpeechScore {
  marks: CharMark[]
  /** 0..1: số chữ đúng / số chữ của câu mẫu, trừ chữ thừa */
  score: number
}

/** So câu nhận dạng được với câu mẫu theo dãy con chung dài nhất (LCS) để biết chữ nào nói đúng */
export function scoreSpeech(target: string, heard: string): SpeechScore {
  const a = [...normalizeHan(target)]
  const b = [...normalizeHan(heard)]
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const ok = new Array<boolean>(a.length).fill(false)
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      ok[i] = true
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++
    else j++
  }
  const right = ok.filter(Boolean).length
  const extra = Math.max(0, b.length - right)
  const score = a.length ? Math.max(0, (right - extra * 0.5) / a.length) : 0
  return { marks: a.map((char, k) => ({ char, ok: ok[k] })), score: Math.round(score * 100) / 100 }
}

type Recognition = {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  continuous: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

function ctor(): (new () => Recognition) | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export type RecognitionAvailability = 'ok' | 'unsupported' | 'offline'

export function recognitionAvailability(): RecognitionAvailability {
  if (!ctor()) return 'unsupported'
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline'
  return 'ok'
}

export type RecognizeError = 'no-speech' | 'denied' | 'network' | 'unsupported' | 'aborted' | 'other'

/**
 * Nghe một lượt và trả về các phương án chữ nhận dạng được (tốt nhất trước).
 * Trả về hàm hủy để dừng sớm.
 */
export function recognizeOnce(onDone: (r: { alternatives: string[] } | { error: RecognizeError }) => void): () => void {
  const C = ctor()
  if (!C) {
    onDone({ error: 'unsupported' })
    return () => {}
  }
  const rec = new C()
  rec.lang = 'zh-CN'
  rec.interimResults = false
  rec.maxAlternatives = 5
  rec.continuous = false
  let settled = false
  const finish = (r: { alternatives: string[] } | { error: RecognizeError }) => {
    if (settled) return
    settled = true
    onDone(r)
  }
  rec.onresult = (e) => {
    const res = e.results[0]
    const alts: string[] = []
    for (let k = 0; k < res.length; k++) alts.push(res[k].transcript)
    finish({ alternatives: alts })
  }
  rec.onerror = (e) => {
    const map: Record<string, RecognizeError> = {
      'no-speech': 'no-speech',
      'not-allowed': 'denied',
      'service-not-allowed': 'denied',
      network: 'network',
      aborted: 'aborted',
      'audio-capture': 'denied',
    }
    finish({ error: map[e.error] ?? 'other' })
  }
  rec.onend = () => finish({ error: 'no-speech' })
  try {
    rec.start()
  } catch {
    finish({ error: 'other' })
  }
  return () => {
    try {
      rec.stop()
    } catch {
      /* đã dừng */
    }
  }
}

/** Chọn phương án nhận dạng khớp câu mẫu nhất */
export function bestScore(target: string, alternatives: string[]): SpeechScore & { heard: string } {
  let best = { ...scoreSpeech(target, alternatives[0] ?? ''), heard: alternatives[0] ?? '' }
  for (const alt of alternatives.slice(1)) {
    const s = scoreSpeech(target, alt)
    if (s.score > best.score) best = { ...s, heard: alt }
  }
  return best
}
