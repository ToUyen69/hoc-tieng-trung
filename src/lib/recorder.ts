// Ghi âm giọng người học + đo cao độ (pitch) theo thời gian để vẽ đồ thị thanh điệu.
// Chạy hoàn toàn trên máy (không cần mạng): MediaRecorder để nghe lại, pitchy để đo cao độ.
import { useCallback, useEffect, useRef, useState } from 'react'
import { PitchDetector } from 'pitchy'

export interface PitchPoint {
  /** giây kể từ lúc bắt đầu ghi */
  t: number
  hz: number
}

export type RecorderStatus = 'idle' | 'recording' | 'done' | 'denied' | 'unsupported' | 'error'

export function recordingSupported(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
}

/** Lọc điểm cao độ: chỉ giữ giọng nói người (60–600 Hz), bỏ điểm nhảy quãng tám bất thường */
export function cleanPitch(points: PitchPoint[]): PitchPoint[] {
  const voiced = points.filter((p) => p.hz >= 60 && p.hz <= 600)
  if (voiced.length < 3) return voiced
  const sorted = voiced.map((p) => p.hz).sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)]
  return voiced.filter((p) => p.hz > median / 1.8 && p.hz < median * 1.8)
}

export function useRecorder(maxSeconds: number) {
  const [status, setStatus] = useState<RecorderStatus>(() => (recordingSupported() ? 'idle' : 'unsupported'))
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [points, setPoints] = useState<PitchPoint[]>([])
  const [level, setLevel] = useState(0)
  const cleanup = useRef<() => void>(() => {})

  useEffect(
    () => () => {
      cleanup.current()
    },
    [],
  )
  useEffect(
    () => () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl)
    },
    [audioUrl],
  )

  const stop = useCallback(() => cleanup.current(), [])

  const start = useCallback(async () => {
    if (!recordingSupported()) return setStatus('unsupported')
    cleanup.current()
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    } catch (e) {
      const name = (e as DOMException).name
      setStatus(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'error')
      return
    }

    const ctx = new AudioContext()
    const source = ctx.createMediaStreamSource(stream)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 2048
    source.connect(analyser)
    const buf = new Float32Array(analyser.fftSize)
    const detector = PitchDetector.forFloat32Array(analyser.fftSize)
    detector.minVolumeDecibels = -45
    const collected: PitchPoint[] = []
    const t0 = performance.now()

    const chunks: Blob[] = []
    const rec = new MediaRecorder(stream)
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    rec.onstop = () => {
      setAudioUrl(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })))
    }
    rec.start()

    let raf = 0
    const tick = () => {
      analyser.getFloatTimeDomainData(buf)
      let sum = 0
      for (const v of buf) sum += v * v
      setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 6))
      const [hz, clarity] = detector.findPitch(buf, ctx.sampleRate)
      const t = (performance.now() - t0) / 1000
      if (clarity > 0.88) collected.push({ t, hz })
      if (t >= maxSeconds) return finish()
      raf = requestAnimationFrame(tick)
    }

    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      cancelAnimationFrame(raf)
      if (rec.state !== 'inactive') rec.stop()
      stream.getTracks().forEach((tr) => tr.stop())
      void ctx.close()
      setLevel(0)
      setPoints(cleanPitch(collected))
      setStatus('done')
      cleanup.current = () => {}
    }
    cleanup.current = finish

    setPoints([])
    setAudioUrl(null)
    setStatus('recording')
    raf = requestAnimationFrame(tick)
  }, [maxSeconds])

  return { status, start, stop, audioUrl, points, level }
}

export type ClipError = 'denied' | 'unsupported' | 'error'

/**
 * Ghi một đoạn âm thanh tối đa maxSeconds giây (dùng cho thi Nói).
 * Trả về hàm stop() để dừng sớm; kết quả là Blob (người gọi tự giữ và giải phóng URL).
 */
export async function recordClip(maxSeconds: number): Promise<{ stop: () => void; done: Promise<Blob> } | { error: ClipError }> {
  if (!recordingSupported()) return { error: 'unsupported' }
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
  } catch (e) {
    const name = (e as DOMException).name
    return { error: name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'error' }
  }
  const chunks: Blob[] = []
  const rec = new MediaRecorder(stream)
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
  const done = new Promise<Blob>((resolve) => {
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      resolve(new Blob(chunks, { type: rec.mimeType }))
    }
  })
  rec.start()
  const timer = setTimeout(() => stop(), maxSeconds * 1000)
  function stop() {
    clearTimeout(timer)
    if (rec.state !== 'inactive') rec.stop()
  }
  return { stop, done }
}
