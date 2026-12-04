import { getSettings } from './settings'

// Đọc mẫu bằng Web Speech API (speechSynthesis), giọng zh-CN.

export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function chineseVoices(): SpeechSynthesisVoice[] {
  if (!ttsSupported()) return []
  return speechSynthesis
    .getVoices()
    .filter((v) => /^zh[-_](CN|Hans)/i.test(v.lang) || v.lang.toLowerCase() === 'zh')
    .sort((a, b) => voiceScore(b) - voiceScore(a))
}

/** Ưu tiên giọng tự nhiên (Natural/Online), rồi giọng Google, rồi giọng có sẵn trên máy */
function voiceScore(v: SpeechSynthesisVoice): number {
  let s = 0
  if (/natural/i.test(v.name)) s += 4
  if (/online/i.test(v.name)) s += 2
  if (/xiaoxiao|xiaoyi|yunxi/i.test(v.name)) s += 2
  if (/google/i.test(v.name)) s += 1
  if (/^zh-CN$/i.test(v.lang)) s += 1
  return s
}

/** Danh sách giọng nạp không đồng bộ; đợi tối đa 1,5 giây */
export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    if (!ttsSupported()) return resolve([])
    if (speechSynthesis.getVoices().length) return resolve(chineseVoices())
    const done = () => resolve(chineseVoices())
    speechSynthesis.addEventListener('voiceschanged', done, { once: true })
    setTimeout(done, 1500)
  })
}

export async function speak(text: string, opts: { rate?: number } = {}): Promise<void> {
  if (!ttsSupported() || !text) return
  const settings = await getSettings()
  const voices = await loadVoices()
  const voice = voices.find((v) => v.voiceURI === settings.voiceURI) ?? voices[0]
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'zh-CN'
  if (voice) u.voice = voice
  u.rate = opts.rate ?? settings.rate
  // Trả về khi đọc xong (có hạn chờ phòng khi trình duyệt không báo onend)
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, 2000 + text.length * 500)
    u.onend = u.onerror = () => {
      clearTimeout(timer)
      resolve()
    }
    speechSynthesis.speak(u)
  })
}

export function stopSpeaking() {
  if (ttsSupported()) speechSynthesis.cancel()
}
