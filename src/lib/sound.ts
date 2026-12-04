import { getSettings } from './settings'

let ctx: AudioContext | null = null

/** Âm báo đúng/sai nhẹ, tạo bằng Web Audio (không cần file âm thanh) */
export async function playFeedback(correct: boolean): Promise<void> {
  if (!(await getSettings()).sound) return
  try {
    ctx ??= new AudioContext()
    const notes = correct ? [660, 880] : [330, 247]
    notes.forEach((freq, i) => {
      const osc = ctx!.createOscillator()
      const gain = ctx!.createGain()
      const t = ctx!.currentTime + i * 0.11
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
      osc.connect(gain).connect(ctx!.destination)
      osc.start(t)
      osc.stop(t + 0.2)
    })
  } catch {
    /* không có âm thanh cũng không sao */
  }
}
