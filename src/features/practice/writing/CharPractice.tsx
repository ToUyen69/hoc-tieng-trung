import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../db/db'
import { recordSkill } from '../../../db/progress'
import { loadChars, useLoad } from '../../../data/load'
import { vi } from '../../../i18n/vi'
import { StrokeBox, type QuizLevel } from '../../common/StrokeBox'
import { LevelChips, useLevel } from '../ui'

type Mode = 'watch' | QuizLevel

/** Các chữ đã viết được không gợi ý (sai không quá 2 lần) */
export function useWrittenChars() {
  return useLiveQuery(async () => {
    const rows = await db.skillStats.where('skill').equals('writing').toArray()
    return new Set(rows.filter((r) => r.correct && r.sourceId.startsWith('writechar:')).map((r) => r.sourceId.slice(10)))
  }, [])
}

/** Tập viết từng chữ: xem mẫu → viết theo nét mờ → viết không gợi ý, khung 田字格 */
export function CharPractice() {
  const t = vi.writing
  const [level, setLevel] = useLevel()
  const [set, setSet] = useState<'write' | 'read'>(level === 1 ? 'read' : 'write')
  const chars = useLoad(loadChars, [])
  const written = useWrittenChars()
  const [sel, setSel] = useState<string | null>(null)
  const [mode, setMode] = useState<Mode>('watch')
  const [result, setResult] = useState<number | null>(null)
  const [round, setRound] = useState(0)

  const list = useMemo(() => {
    if (chars.status !== 'ok') return []
    return set === 'write' ? chars.data.filter((c) => c.writeLevel === level) : chars.data.filter((c) => c.level === level)
  }, [chars, set, level])
  const writeCount = chars.status === 'ok' ? chars.data.filter((c) => c.writeLevel === level).length : 0
  const info = chars.status === 'ok' && sel ? chars.data.find((c) => c.char === sel) : undefined
  const doneHere = list.filter((c) => written?.has(c.char)).length

  const choose = (m: Mode) => {
    setMode(m)
    setResult(null)
    setRound((r) => r + 1)
  }

  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <LevelChips value={level} onChange={(l) => (setLevel(l), setSel(null), setSet(l === 1 ? 'read' : 'write'))} />
          <div className="flex gap-1.5">
            {(['write', 'read'] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={set === k}
                onClick={() => setSet(k)}
                className={`rounded-full border-2 px-3 py-1 text-xs ${set === k ? 'border-lilac-400 bg-lilac-100 font-semibold text-lilac-700 dark:bg-stone-800 dark:text-lilac-200' : 'border-brand-100 dark:border-stone-700'}`}
              >
                {t.charSet[k]}
              </button>
            ))}
          </div>
          <span className="ml-auto text-sm text-stone-500" data-testid="written-count">
            {t.writtenCount(doneHere, list.length)}
          </span>
        </div>
        <p className="text-xs text-stone-500">{level === 1 ? t.writeNoteHsk1 : t.writeNote(writeCount, level)}</p>
      </div>

      {sel && info && (
        <section className="card" data-testid="char-practice">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <StrokeBox key={`${sel}:${mode}:${round}`} char={sel} size={240} quiz={mode === 'watch' ? 'trace' : mode} autoQuiz={mode !== 'watch'} hideButtons={mode !== 'watch'} onComplete={(m) => {
              setResult(m)
              void recordSkill('writing', m <= 2, `${mode === 'blind' ? 'writechar' : 'tracechar'}:${sel}`)
            }} />
            <div className="flex-1 space-y-3 text-center sm:text-left">
              <div>
                <span className="font-han text-5xl">{info.char}</span>
                <span className="ml-3 text-lg font-semibold text-brand-700 dark:text-brand-300">{info.pinyin.join(', ')}</span>
                <span className="ml-2 text-sm tracking-wide text-lilac-700 uppercase dark:text-lilac-200">{info.hanViet.join(', ')}</span>
              </div>
              <p className="text-sm text-stone-500">
                {vi.words.strokes(info.strokeCount)}
                {info.radical && ` · ${vi.words.radical} ${info.radical}`}
                {written?.has(info.char) && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">{t.written}</span>}
              </p>
              <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                {(['watch', 'trace', 'blind'] as Mode[]).map((m) => (
                  <button key={m} type="button" className={`btn px-3 py-1.5 text-sm ${mode === m ? 'btn-primary' : 'btn-secondary'}`} onClick={() => choose(m)} data-testid={`mode-${m}`}>
                    {t.modes[m]}
                  </button>
                ))}
              </div>
              {result != null && mode === 'blind' && <p className="font-semibold text-brand-700 dark:text-brand-300" data-testid="blind-result">{t.blindOk(result)}</p>}
              <Link to={`/chu/${encodeURIComponent(info.char)}`} className="btn-ghost -ml-2 px-2 text-xs">
                {vi.lesson.word.detail}
              </Link>
            </div>
          </div>
        </section>
      )}
      {!sel && <p className="text-sm text-stone-500">{t.pickChar}</p>}

      <div className="flex flex-wrap gap-1.5" data-testid="char-grid">
        {list.map((c) => (
          <button
            key={c.char}
            type="button"
            onClick={() => (setSel(c.char), choose('watch'))}
            className={`font-han grid h-12 w-12 place-items-center rounded-xl border-2 text-2xl transition ${sel === c.char ? 'border-brand-400 bg-brand-50 dark:bg-stone-800' : written?.has(c.char) ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30' : 'border-brand-100 bg-white/70 hover:border-brand-300 dark:border-stone-800 dark:bg-stone-900/60'}`}
            title={`${c.pinyin.join(', ')} · ${c.hanViet.join(', ')}`}
          >
            {c.char}
          </button>
        ))}
      </div>
    </div>
  )
}
