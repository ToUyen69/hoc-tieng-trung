import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Volume2 } from 'lucide-react'
import { loadAllWords, loadChars, useLoad } from '../../data/load'
import { vi } from '../../i18n/vi'
import { speak } from '../../lib/tts'
import { ReportButton } from '../common/ReportButton'

export function CharDetailPage() {
  const { char = '' } = useParams()
  const navigate = useNavigate()
  const t = vi.words
  const data = useLoad(async () => {
    const [chars, words] = await Promise.all([loadChars(), loadAllWords()])
    const c = chars.find((x) => x.char === char)
    return { c, words: c ? words.filter((w) => c.words.includes(w.id)) : [] }
  }, [char])

  if (data.status === 'loading') return <p className="text-stone-500">{vi.common.loading}</p>
  if (data.status === 'error') return <p className="text-red-600">{t.loadFailed}</p>
  const { c, words } = data.data
  if (!c) return <p>{t.charNotFound}</p>

  return (
    <article className="space-y-4">
      <button type="button" className="btn-ghost -ml-2 px-2" onClick={() => navigate(-1)}>
        <ArrowLeft size={18} aria-hidden /> {vi.common.back}
      </button>

      <section className="card flex flex-wrap items-center gap-6">
        <div className="font-han grid size-32 place-items-center rounded-3xl border-2 border-dashed border-brand-200 text-7xl" data-testid="char-big">
          {c.char}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="text-xl font-semibold text-brand-700 dark:text-brand-300">{c.pinyin.join(', ')}</div>
          <div className="text-lg font-semibold tracking-wide text-lilac-700 uppercase dark:text-lilac-200">{c.hanViet.join(', ')}</div>
          <div className="flex flex-wrap gap-2 pt-1 text-xs">
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-brand-700 dark:bg-stone-800 dark:text-brand-200">{t.recognize(c.level)}</span>
            {c.writeLevel && (
              <span className="rounded-full bg-lilac-100 px-2 py-0.5 text-lilac-700 dark:bg-stone-800 dark:text-lilac-200">{t.write(c.writeLevel)}</span>
            )}
            <span className="rounded-full bg-stone-100 px-2 py-0.5 dark:bg-stone-800">{t.strokes(c.strokeCount)}</span>
          </div>
          <button type="button" className="btn-secondary mt-2" onClick={() => void speak(c.char)}>
            <Volume2 size={18} aria-hidden /> {vi.common.listen}
          </button>
        </div>
      </section>

      <section className="card">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {c.radical && (
            <>
              <dt className="font-semibold text-stone-500">{t.radical}</dt>
              <dd className="font-han text-base">{c.radical}</dd>
            </>
          )}
          {c.decomposition && (
            <>
              <dt className="font-semibold text-stone-500">{t.decomposition}</dt>
              <dd className="font-han text-base">{c.decomposition}</dd>
            </>
          )}
          {c.traditional && (
            <>
              <dt className="font-semibold text-stone-500">{t.traditional}</dt>
              <dd className="font-han text-base">{c.traditional}</dd>
            </>
          )}
          {c.meaningEn && (
            <>
              <dt className="font-semibold text-stone-500">{t.meaningEn}</dt>
              <dd className="text-stone-600 dark:text-stone-400">{c.meaningEn}</dd>
            </>
          )}
        </dl>
      </section>

      <section className="card">
        <h2 className="mb-3 font-bold">{t.wordsWithChar}</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {words.map((w) => (
            <li key={w.id}>
              <Link to={`/tu/${w.id}`} className="flex items-baseline gap-2 rounded-xl px-2 py-1 hover:bg-brand-50 dark:hover:bg-stone-800">
                <span className="font-han text-lg">{w.hanzi}</span>
                <span className="text-sm text-brand-700 dark:text-brand-300">{w.pinyin}</span>
                <span className="truncate text-sm text-stone-500">{w.meaningVi}</span>
                <span className="ml-auto shrink-0 text-xs text-stone-400">{t.level(w.level)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <ReportButton contentId={`char:${c.char}`} />
    </article>
  )
}
