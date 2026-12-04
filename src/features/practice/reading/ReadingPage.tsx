import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, RotateCcw } from 'lucide-react'
import { loadWords, useLoad } from '../../../data/load'
import type { Word } from '../../../data/types'
import { pick, shuffle } from '../../../lib/random'
import { recordSkill } from '../../../db/progress'
import { playFeedback } from '../../../lib/sound'
import { vi } from '../../../i18n/vi'
import { PageHeader } from '../../common/PageHeader'
import { ChoiceDrill, withDistractors } from '../drill'
import { LevelChips, Tabs, useLevel, useTab } from '../ui'
import { OrderSentence, useSentenceBank, wordsOf } from '../writing/SentenceDrills'

const TABS = ['nhan', 'ghep', 'dien', 'xep', 'truyen'] as const

export function ReadingPage() {
  const t = vi.reading
  const [tab, setTab] = useTab(TABS)
  return (
    <>
      <PageHeader title={t.title}>{vi.practice.skills.reading.desc}</PageHeader>
      <Tabs value={tab} labels={t.tabs} onChange={setTab} />
      {tab === 'nhan' && <Recognize />}
      {tab === 'ghep' && <Match />}
      {tab === 'dien' && <FillBlank />}
      {tab === 'xep' && <OrderSentence />}
      {tab === 'truyen' && (
        <Link to="/truyen" className="card flex items-center gap-3 hover:border-brand-200" data-testid="stories-link">
          <BookOpen className="text-brand-500" aria-hidden /> {t.storiesLink} <ArrowRight size={16} className="ml-auto" aria-hidden />
        </Link>
      )}
    </>
  )
}

function LevelBar() {
  const [level, setLevel] = useLevel()
  return (
    <div className="card mb-3 flex flex-wrap items-center gap-3">
      <LevelChips value={level} onChange={setLevel} />
    </div>
  )
}

function useWords() {
  const [level] = useLevel()
  const words = useLoad(() => loadWords(level), [level])
  return { level, list: words.status === 'ok' ? words.data : [] }
}

// ---------- Nhận mặt chữ ----------
function Recognize() {
  const t = vi.reading
  const { level, list } = useWords()
  return (
    <>
      <LevelBar />
      {list.length > 0 && (
        <ChoiceDrill
          skill="reading"
          prefix="recog"
          deps={[level, list.length]}
          make={() => {
            const w = pick(list)!
            const { options, answer } = withDistractors(w, list, 3, (x) => x.meaningVi)
            return {
              id: w.id,
              prompt: (
                <span>
                  {t.recognizeQ} <span className="font-han ml-2 text-4xl" data-testid="recog-word">{w.hanzi}</span>
                </span>
              ),
              options: options.map((o) => o.meaningVi),
              answer,
              explain: <span>{w.pinyin}</span>,
            }
          }}
        />
      )}
    </>
  )
}

// ---------- Ghép chữ với nghĩa ----------
function Match() {
  const { level, list } = useWords()
  const [seed, setSeed] = useState(0)
  const set = useMemo(() => {
    const seen = new Set<string>()
    return shuffle(list).filter((w) => (seen.has(w.meaningVi) ? false : (seen.add(w.meaningVi), true))).slice(0, 5)
  }, [list, seed]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <LevelBar />
      {set.length === 5 && <MatchBoard key={`${level}-${seed}`} words={set} onNext={() => setSeed((s) => s + 1)} />}
    </>
  )
}

function MatchBoard({ words, onNext }: { words: Word[]; onNext: () => void }) {
  const t = vi.reading
  const right = useMemo(() => shuffle(words), [words])
  const [sel, setSel] = useState<string | null>(null)
  const [done, setDone] = useState<Set<string>>(new Set())
  const [wrong, setWrong] = useState<string | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const finished = done.size === words.length

  function tryMatch(id: string) {
    if (!sel || done.has(id)) return
    const ok = sel === id
    void playFeedback(ok)
    void recordSkill('reading', ok, `match:${sel}`)
    if (ok) {
      setDone(new Set(done).add(id))
      setSel(null)
    } else {
      setMistakes((m) => m + 1)
      setWrong(id)
      setTimeout(() => setWrong(null), 500)
    }
  }
  const cell = 'w-full rounded-2xl border-2 px-3 py-2 text-left transition'
  return (
    <div className="card space-y-4" data-testid="match">
      <p className="font-semibold">{t.matchQ}</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          {words.map((w) => (
            <button
              key={w.id}
              type="button"
              disabled={done.has(w.id)}
              onClick={() => setSel(w.id)}
              data-testid={`match-l-${w.id}`}
              className={`${cell} font-han text-2xl ${done.has(w.id) ? 'border-emerald-300 bg-emerald-50 opacity-60 dark:bg-emerald-950/40' : sel === w.id ? 'border-brand-400 bg-brand-50 dark:bg-stone-800' : 'border-brand-100 dark:border-stone-700'}`}
            >
              {w.hanzi}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {right.map((w) => (
            <button
              key={w.id}
              type="button"
              disabled={done.has(w.id)}
              onClick={() => tryMatch(w.id)}
              data-testid={`match-r-${w.id}`}
              className={`${cell} text-sm ${done.has(w.id) ? 'border-emerald-300 bg-emerald-50 opacity-60 dark:bg-emerald-950/40' : wrong === w.id ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/40' : 'border-brand-100 dark:border-stone-700'}`}
            >
              {w.meaningVi}
            </button>
          ))}
        </div>
      </div>
      {finished && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold" data-testid="match-done">
            {t.matchDone(mistakes)}
          </span>
          <button type="button" className="btn-primary" onClick={onNext}>
            <RotateCcw size={16} aria-hidden /> {vi.practice.next}
          </button>
        </div>
      )}
    </div>
  )
}

// ---------- Điền từ vào câu ----------
function FillBlank() {
  const t = vi.reading
  const { level, list } = useWords()
  const [, setLevel] = useLevel()
  const bank = useSentenceBank(level)
  const sentences = bank.status === 'ok' ? bank.data.sentences : []
  const byHanzi = useMemo(() => new Map(list.map((w) => [w.hanzi, w])), [list])
  return (
    <>
      <div className="card mb-3 flex flex-wrap items-center gap-3">
        <LevelChips value={level} onChange={setLevel} available={bank.status === 'ok' ? bank.data.available : [1]} />
      </div>
      {sentences.length > 0 && list.length > 0 && (
        <ChoiceDrill
          skill="reading"
          prefix="fill"
          deps={[level, sentences.length, list.length]}
          make={() => {
            // chọn câu có ít nhất một từ thuộc cấp để làm chỗ trống
            for (let tries = 0; tries < 30; tries++) {
              const s = pick(sentences)!
              const cands = wordsOf(s).filter((tk) => byHanzi.has(tk.t))
              if (!cands.length) continue
              const blank = pick(cands)!
              const w = byHanzi.get(blank.t)!
              const sameLen = list.filter((x) => x.hanzi.length === w.hanzi.length)
              const { options, answer } = withDistractors(w, sameLen.length >= 4 ? sameLen : list, 3, (x) => x.hanzi)
              let used = false
              const shown = s.tokens.map((tk) => (!used && tk === blank ? ((used = true), '＿'.repeat(tk.t.length)) : tk.t)).join('')
              return {
                id: `${s.zh}#${w.id}`,
                prompt: (
                  <span className="space-y-1">
                    <span className="block text-sm text-stone-500">{t.fillQ}</span>
                    <span className="font-han block text-2xl" data-testid="fill-sentence">
                      {shown}
                    </span>
                    <span className="block text-sm font-normal text-stone-500">{s.vi}</span>
                  </span>
                ),
                options: options.map((o) => o.hanzi),
                answer,
                han: true,
                explain: (
                  <span>
                    <span className="font-han text-lg">{s.zh}</span> <span>{s.pinyin}</span>
                  </span>
                ),
              }
            }
            return null
          }}
        />
      )}
    </>
  )
}
