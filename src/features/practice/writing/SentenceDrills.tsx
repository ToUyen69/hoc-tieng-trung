import { useMemo, useState, type ReactNode } from 'react'
import { ArrowRight, RotateCcw, Volume2 } from 'lucide-react'
import { recordSkill } from '../../../db/progress'
import { LEVELS, loadSentences, loadWords, useLoad, type BankSentence } from '../../../data/load'
import type { HskLevel, Word } from '../../../data/types'
import { sameHanzi } from '../../../lib/pinyin'
import { pick, shuffle } from '../../../lib/random'
import { playSound } from '../../../lib/audio'
import { vi } from '../../../i18n/vi'
import { SentenceText } from '../../common/HanziText'
import { Feedback, LevelChips, Tally, useLevel } from '../ui'

/** Câu trong ngân hàng của một cấp + danh sách cấp đã có câu */
export function useSentenceBank(level: HskLevel) {
  return useLoad(async () => {
    const all = await Promise.all(LEVELS.map((l) => loadSentences(l)))
    const available = LEVELS.filter((_, i) => all[i].length > 0)
    return { sentences: all[level - 1], available }
  }, [level])
}

const isPunct = (t: string) => /^[\p{P}\s]+$/u.test(t)
export const wordsOf = (s: BankSentence) => s.tokens.filter((t) => !isPunct(t.t))

function Shell({ children, tally, level, setLevel, available, extra }: { children: ReactNode; tally: { c: number; n: number }; level: HskLevel; setLevel: (l: HskLevel) => void; available: number[]; extra?: ReactNode }) {
  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-3">
        <LevelChips value={level} onChange={setLevel} available={available} />
        {extra}
        <span className="ml-auto">
          <Tally correct={tally.c} total={tally.n} />
        </span>
      </div>
      {children}
      <p className="text-xs text-stone-400">{vi.practice.aiNote}</p>
    </div>
  )
}

function useTally(prefix: string) {
  const [tally, setTally] = useState({ c: 0, n: 0 })
  const add = (ok: boolean, id: string) => {
    setTally((x) => ({ c: x.c + (ok ? 1 : 0), n: x.n + 1 }))
    void recordSkill('writing', ok, `${prefix}:${id}`)
  }
  return [tally, add] as const
}

// ---------------- Gõ chữ ----------------

export function TypeHanzi() {
  const t = vi.writing
  const [level, setLevel] = useLevel()
  const [mode, setMode] = useState<'word' | 'sentence'>('word')
  const bank = useSentenceBank(level)
  const words = useLoad(() => loadWords(level), [level])
  const [seed, setSeed] = useState(0)
  const [tally, add] = useTally('type')

  const item = useMemo(() => {
    void seed
    if (mode === 'word') {
      if (words.status !== 'ok') return null
      const w = pick(words.data) as Word
      return { id: w.id, zh: w.hanzi, pinyin: w.pinyin, vi: w.meaningVi }
    }
    if (bank.status !== 'ok') return null
    const s = pick(bank.data.sentences.filter((x) => wordsOf(x).length <= 8))
    return s ? { id: s.zh, zh: s.zh, pinyin: s.pinyin, vi: s.vi } : null
  }, [mode, words, bank, seed])

  return (
    <Shell
      tally={tally}
      level={level}
      setLevel={setLevel}
      available={mode === 'word' ? [1, 2, 3] : bank.status === 'ok' ? bank.data.available : [1]}
      extra={(['word', 'sentence'] as const).map((k) => (
        <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} className={`rounded-full border-2 px-3 py-1 text-xs ${mode === k ? 'border-lilac-400 bg-lilac-100 font-semibold text-lilac-700 dark:bg-stone-800 dark:text-lilac-200' : 'border-brand-100 dark:border-stone-700'}`}>
          {t.typeMode[k]}
        </button>
      ))}
    >
      {item && <TypeCard key={`${item.id}:${seed}`} item={item} onDone={(ok) => add(ok, item.id)} onNext={() => setSeed((s) => s + 1)} />}
      <p className="text-xs text-stone-500">{t.typeHelp}</p>
    </Shell>
  )
}

function TypeCard({ item, onDone, onNext }: { item: { zh: string; pinyin: string; vi: string }; onDone: (ok: boolean) => void; onNext: () => void }) {
  const t = vi.writing
  const [val, setVal] = useState('')
  const [res, setRes] = useState<boolean | null>(null)
  const check = () => {
    if (res != null || !val.trim()) return
    const ok = sameHanzi(val, item.zh)
    setRes(ok)
    onDone(ok)
    void playSound(item.zh)
  }
  return (
    <section className="card space-y-3 text-center" data-testid="type-card">
      <p className="text-sm text-stone-500">{t.typePrompt}</p>
      <p className="text-xl font-semibold">{item.vi}</p>
      <p className="text-lg text-brand-700 dark:text-brand-300">{item.pinyin}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (res == null) check()
          else onNext()
        }}
        className="mx-auto flex max-w-md gap-2"
      >
        <input autoFocus value={val} onChange={(e) => setVal(e.target.value)} disabled={res != null} lang="zh-CN" className="font-han min-w-0 flex-1 rounded-full border-2 border-brand-200 bg-transparent px-4 py-2 text-xl outline-none focus:border-brand-400 dark:border-stone-700" data-testid="type-input" aria-label={t.typePrompt} />
        {res == null ? (
          <button type="submit" className="btn-primary" disabled={!val.trim()}>
            {vi.practice.check}
          </button>
        ) : (
          <button type="submit" className="btn-primary" data-testid="next-item">
            {vi.practice.next} <ArrowRight size={16} aria-hidden />
          </button>
        )}
      </form>
      {res != null && (
        <Feedback ok={res}>
          {!res && <span className="font-han text-lg">{vi.practice.answerIs(item.zh)}</span>}
        </Feedback>
      )}
    </section>
  )
}

// ---------------- Sắp xếp câu ----------------

export function OrderSentence() {
  const [level, setLevel] = useLevel()
  const bank = useSentenceBank(level)
  const [seed, setSeed] = useState(0)
  const [tally, add] = useTally('order')
  const s = useMemo(() => {
    void seed
    return bank.status === 'ok' ? pick(bank.data.sentences.filter((x) => wordsOf(x).length >= 3 && wordsOf(x).length <= 9)) : undefined
  }, [bank, seed])
  return (
    <Shell tally={tally} level={level} setLevel={setLevel} available={bank.status === 'ok' ? bank.data.available : [1]}>
      {s && <OrderCard key={`${s.zh}:${seed}`} s={s} onDone={(ok) => add(ok, s.zh)} onNext={() => setSeed((x) => x + 1)} />}
    </Shell>
  )
}

function OrderCard({ s, onDone, onNext }: { s: BankSentence; onDone: (ok: boolean) => void; onNext: () => void }) {
  const t = vi.writing
  const parts = wordsOf(s)
  // trộn đến khi khác thứ tự gốc
  const [pool] = useState(() => {
    let p = shuffle(parts.map((x, i) => ({ ...x, i })))
    for (let k = 0; k < 5 && p.every((x, j) => x.t === parts[j].t); k++) p = shuffle(p)
    return p
  })
  const [chosen, setChosen] = useState<number[]>([])
  const [res, setRes] = useState<boolean | null>(null)
  const built = chosen.map((i) => pool[i].t).join('')
  const target = parts.map((x) => x.t).join('')

  const tap = (i: number) => {
    if (res != null || chosen.includes(i)) return
    const next = [...chosen, i]
    setChosen(next)
    if (next.length === pool.length) {
      const ok = next.map((k) => pool[k].t).join('') === target
      setRes(ok)
      onDone(ok)
      void playSound(s.zh)
    }
  }

  return (
    <section className="card space-y-4" data-testid="order-card">
      <p className="text-center text-sm text-stone-500">{t.orderPrompt}</p>
      <p className="text-center text-lg font-semibold">{s.vi}</p>
      <div className="font-han flex min-h-14 flex-wrap items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-brand-200 p-2 text-2xl dark:border-stone-700" data-testid="order-built">
        {built || <span className="text-sm text-stone-400">…</span>}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {pool.map((p, i) => (
          <button key={i} type="button" disabled={chosen.includes(i) || res != null} onClick={() => tap(i)} className="font-han rounded-xl border-2 border-brand-200 bg-white px-3 py-2 text-xl transition hover:border-brand-400 disabled:opacity-30 dark:border-stone-700 dark:bg-stone-900" data-testid={`order-piece-${i}`}>
            {p.t}
          </button>
        ))}
      </div>
      {res == null && chosen.length > 0 && (
        <div className="text-center">
          <button type="button" className="btn-ghost text-sm" onClick={() => setChosen([])}>
            <RotateCcw size={14} aria-hidden /> {t.orderReset}
          </button>
        </div>
      )}
      {res != null && (
        <>
          <Feedback ok={res}>{!res && <SentenceText sentence={s} size="text-xl" />}</Feedback>
          {res && <SentenceText sentence={s} size="text-xl" />}
          <div className="text-center">
            <button type="button" className="btn-primary" onClick={onNext} data-testid="next-item">
              {vi.practice.next} <ArrowRight size={16} aria-hidden />
            </button>
          </div>
        </>
      )}
    </section>
  )
}

// ---------------- Viết câu: dịch Việt → Trung, hoặc viết câu với từ cho sẵn ----------------

export function WriteSentence() {
  const t = vi.writing
  const [level, setLevel] = useLevel()
  const [mode, setMode] = useState<'translate' | 'free'>('translate')
  const bank = useSentenceBank(level)
  const [seed, setSeed] = useState(0)
  const [tally, add] = useTally('sentence')
  const s = useMemo(() => {
    void seed
    return bank.status === 'ok' ? pick(bank.data.sentences.filter((x) => wordsOf(x).length >= 3 && wordsOf(x).length <= 8)) : undefined
  }, [bank, seed])
  return (
    <Shell
      tally={tally}
      level={level}
      setLevel={setLevel}
      available={bank.status === 'ok' ? bank.data.available : [1]}
      extra={(['translate', 'free'] as const).map((k) => (
        <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} className={`rounded-full border-2 px-3 py-1 text-xs ${mode === k ? 'border-lilac-400 bg-lilac-100 font-semibold text-lilac-700 dark:bg-stone-800 dark:text-lilac-200' : 'border-brand-100 dark:border-stone-700'}`}>
          {t.sentenceMode[k]}
        </button>
      ))}
    >
      {s && <WriteCard key={`${s.zh}:${seed}:${mode}`} s={s} mode={mode} onDone={(ok) => add(ok, s.zh)} onNext={() => setSeed((x) => x + 1)} />}
    </Shell>
  )
}

function WriteCard({ s, mode, onDone, onNext }: { s: BankSentence; mode: 'translate' | 'free'; onDone: (ok: boolean) => void; onNext: () => void }) {
  const t = vi.writing
  const [val, setVal] = useState('')
  const [shown, setShown] = useState(false)
  const [res, setRes] = useState<boolean | null>(null)
  // 2 từ "có nghĩa" trong câu (bỏ đại từ ngắn nhất nếu được)
  const given = useMemo(() => {
    const ws = wordsOf(s).filter((x) => x.w)
    return shuffle(ws).slice(0, 2)
  }, [s])
  const autoOk = mode === 'translate' && sameHanzi(val, s.zh)

  const check = () => {
    if (!val.trim()) return
    setShown(true)
    if (autoOk) {
      setRes(true)
      onDone(true)
    }
    void playSound(s.zh)
  }
  const self = (ok: boolean) => {
    setRes(ok)
    onDone(ok)
  }

  return (
    <section className="card space-y-3" data-testid="write-card">
      <p className="text-center text-sm text-stone-500">{mode === 'translate' ? t.translatePrompt : t.freePrompt}</p>
      {mode === 'translate' ? (
        <p className="text-center text-xl font-semibold">{s.vi}</p>
      ) : (
        <div className="flex flex-wrap justify-center gap-2">
          {given.map((g) => (
            <span key={g.t} className="rounded-2xl bg-brand-50 px-3 py-2 text-center dark:bg-stone-800">
              <span className="font-han block text-2xl">{g.t}</span>
              <span className="block text-xs text-stone-500">
                {g.p} · {g.m}
              </span>
            </span>
          ))}
        </div>
      )}
      <textarea value={val} onChange={(e) => setVal(e.target.value)} disabled={shown} rows={2} lang="zh-CN" placeholder={t.yourAnswer} className="font-han w-full rounded-2xl border-2 border-brand-200 bg-transparent p-3 text-xl outline-none focus:border-brand-400 dark:border-stone-700" data-testid="write-input" />
      {!shown ? (
        <div className="text-center">
          <button type="button" className="btn-primary" onClick={check} disabled={!val.trim()}>
            {vi.practice.check}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {mode === 'free' && <p className="text-xs text-stone-500">{t.freeNote}</p>}
          <div className="rounded-2xl bg-brand-50/60 p-3 dark:bg-stone-800">
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-brand-600">
              {t.sample}
              <button type="button" className="btn-ghost p-1" onClick={() => void playSound(s.zh)} aria-label={vi.common.listen}>
                <Volume2 size={14} />
              </button>
            </div>
            <SentenceText sentence={s} size="text-xl" />
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">{s.vi}</p>
          </div>
          {res == null ? (
            <div className="flex justify-center gap-2">
              <button type="button" className="btn-primary" onClick={() => self(true)} data-testid="self-ok">
                {vi.practice.selfOk}
              </button>
              <button type="button" className="btn-secondary" onClick={() => self(false)}>
                {vi.practice.selfNo}
              </button>
            </div>
          ) : (
            <>
              <Feedback ok={res} />
              <div className="text-center">
                <button type="button" className="btn-primary" onClick={onNext} data-testid="next-item">
                  {vi.practice.next} <ArrowRight size={16} aria-hidden />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}
