import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, Eye, Volume2 } from 'lucide-react'
import { db } from '../../../db/db'
import { recordSkill } from '../../../db/progress'
import { loadAllWords, loadChars, useLoad } from '../../../data/load'
import type { Word } from '../../../data/types'
import { needsWriting } from '../../../lib/srsActions'
import { shuffle } from '../../../lib/random'
import { playSound } from '../../../lib/audio'
import { vi } from '../../../i18n/vi'
import { StrokeBox } from '../../common/StrokeBox'
import { RubyWord } from '../../common/HanziText'
import { Feedback, LevelChips, Tally, useLevel } from '../ui'

/** Nhìn pinyin và nghĩa, viết ra chữ không gợi ý. Từ phải viết tay được ưu tiên. */
export function MemoryWrite() {
  const t = vi.writing
  const [level, setLevel] = useLevel()
  const [source, setSource] = useState<'srs' | 'level'>('srs')
  const data = useLoad(async () => {
    const [words, chars] = await Promise.all([loadAllWords(), loadChars()])
    return { words, chars: new Map(chars.map((c) => [c.char, c])) }
  }, [])
  const studied = useLiveQuery(async () => new Set((await db.srsCards.toArray()).map((c) => c.itemId)), [])

  const pool = useMemo(() => {
    if (data.status !== 'ok' || !studied) return []
    const ws = data.data.words.filter((w) => (source === 'srs' ? studied.has(w.id) : w.level === level))
    const req = ws.filter((w) => needsWriting(w, data.data.chars))
    const rest = ws.filter((w) => !needsWriting(w, data.data.chars))
    return [...shuffle(req), ...shuffle(rest)]
  }, [data, studied, source, level])

  const [idx, setIdx] = useState(0)
  const [tally, setTally] = useState({ c: 0, n: 0 })
  const word = pool[idx % Math.max(1, pool.length)]

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-3">
        {(['srs', 'level'] as const).map((k) => (
          <button key={k} type="button" aria-pressed={source === k} onClick={() => (setSource(k), setIdx(0))} className={`rounded-full border-2 px-3 py-1 text-xs ${source === k ? 'border-lilac-400 bg-lilac-100 font-semibold text-lilac-700 dark:bg-stone-800 dark:text-lilac-200' : 'border-brand-100 dark:border-stone-700'}`}>
            {t.memorySource[k]}
          </button>
        ))}
        {source === 'level' && <LevelChips value={level} onChange={(l) => (setLevel(l), setIdx(0))} />}
        <span className="ml-auto">
          <Tally correct={tally.c} total={tally.n} />
        </span>
      </div>
      {data.status === 'ok' && pool.length === 0 && <p className="card text-stone-600">{t.memoryEmpty}</p>}
      {word && data.status === 'ok' && (
        <MemoryCard
          key={`${word.id}:${idx}`}
          word={word}
          required={needsWriting(word, data.data.chars)}
          onDone={(ok) => {
            setTally((x) => ({ c: x.c + (ok ? 1 : 0), n: x.n + 1 }))
            void recordSkill('writing', ok, `writeword:${word.id}`)
          }}
          onNext={() => setIdx((i) => i + 1)}
        />
      )}
    </div>
  )
}

function MemoryCard({ word, required, onDone, onNext }: { word: Word; required: boolean; onDone: (ok: boolean) => void; onNext: () => void }) {
  const t = vi.writing
  const chars = [...word.hanzi]
  const [i, setI] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [result, setResult] = useState<boolean | null>(null)

  const finish = (ok: boolean) => {
    if (result != null) return
    setResult(ok)
    onDone(ok)
    void playSound(word.hanzi)
  }

  return (
    <section className="card text-center" data-testid="memory-card">
      <p className="text-sm text-stone-500">
        {t.memoryPrompt}
        {required && <span className="ml-2 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-700 dark:bg-stone-800 dark:text-brand-200">✍️ {t.charSet.write}</span>}
      </p>
      <p className="mt-2 text-2xl font-semibold text-brand-700 dark:text-brand-300">{word.pinyin}</p>
      <p className="text-lg">{word.meaningVi}</p>
      <p className="text-xs tracking-wide text-lilac-700 uppercase dark:text-lilac-200">{word.hanViet.join(' ')}</p>

      {result == null ? (
        <div className="mt-4 flex flex-col items-center gap-2">
          <span className="text-xs text-stone-500">
            {i + 1}/{chars.length}
          </span>
          <StrokeBox
            key={i}
            char={chars[i]}
            size={220}
            quiz="blind"
            autoQuiz
            hideButtons
            onComplete={(m) => {
              const total = mistakes + m
              setMistakes(total)
              if (i + 1 < chars.length) setTimeout(() => setI(i + 1), 500)
              else setTimeout(() => finish(total <= chars.length * 2), 500)
            }}
          />
          <button type="button" className="btn-secondary mt-2" onClick={() => finish(false)}>
            <Eye size={16} aria-hidden /> {t.showAnswer}
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="text-6xl">
            <RubyWord hanzi={word.hanzi} pinyin={word.pinyin} />
          </div>
          <Feedback ok={result}>{result && vi.writing.blindOk(mistakes)}</Feedback>
          <div className="flex justify-center gap-2">
            <button type="button" className="btn-ghost" onClick={() => void playSound(word.hanzi)}>
              <Volume2 size={18} aria-hidden /> {vi.common.listen}
            </button>
            <button type="button" className="btn-primary" onClick={onNext} data-testid="next-item">
              {vi.practice.next} <ArrowRight size={16} aria-hidden />
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
