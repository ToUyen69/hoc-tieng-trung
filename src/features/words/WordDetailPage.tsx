import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Volume2 } from 'lucide-react'
import { loadAllWords, loadChars, useLoad } from '../../data/load'
import { vi } from '../../i18n/vi'
import { speak } from '../../lib/tts'
import { ReportButton } from '../common/ReportButton'
import { WordActions } from '../common/WordActions'
import { getLessonMeta } from '../../content'
import { lessonPath } from '../../db/progress'

export function WordDetailPage() {
  const { id = '' } = useParams()
  const t = vi.words
  const data = useLoad(async () => {
    const [words, chars] = await Promise.all([loadAllWords(), loadChars()])
    return { word: words.find((w) => w.id === id), chars }
  }, [id])

  if (data.status === 'loading') return <p className="text-stone-500">{vi.common.loading}</p>
  if (data.status === 'error') return <p className="text-red-600">{t.loadFailed}</p>
  const w = data.data.word
  if (!w) return <p>{t.notFound}</p>
  const lessonMeta = w.lessonId ? getLessonMeta(w.lessonId) : undefined
  const charInfo = [...w.hanzi].map((c) => data.data.chars.find((x) => x.char === c))

  return (
    <article className="space-y-4">
      <Link to={`/tu-vung?cap=${w.level}`} className="btn-ghost -ml-2 px-2">
        <ArrowLeft size={18} aria-hidden /> {t.title}
      </Link>

      <section className="card text-center">
        <div className="text-xs font-semibold text-brand-500">
          {t.level(w.level)} · {t.syllabus(w.syllabusIndex)}
        </div>
        <h1 className="font-han mt-2 text-6xl" data-testid="word-hanzi">
          {w.hanzi}
        </h1>
        <div className="mt-2 text-xl font-semibold text-brand-700 dark:text-brand-300">{w.pinyin}</div>
        <div className="mt-1 text-sm tracking-wide text-lilac-700 uppercase dark:text-lilac-200">{w.hanViet.join(' ')}</div>
        <button type="button" className="btn-secondary mt-4" onClick={() => void speak(w.hanzi)}>
          <Volume2 size={18} aria-hidden /> {vi.common.listen}
        </button>
        <div className="mt-4">
          <WordActions wordId={w.id} text={`${w.hanzi} · ${w.pinyin} · ${w.meaningVi}`} />
        </div>
      </section>

      {w.hanVietNote && (
        <section
          className={`card ${w.hanVietNote === 'trap' ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30' : 'border-lilac-200 bg-lilac-100/40 dark:border-lilac-700 dark:bg-stone-900'}`}
          data-testid="hanviet-note"
        >
          <h2 className="font-bold">{w.hanVietNote === 'trap' ? t.trap : t.familiar}</h2>
          <p className="mt-1 text-sm">{w.hanVietExplain || (w.hanVietNote === 'trap' ? t.trapDesc : t.familiarDesc)}</p>
        </section>
      )}

      <section className="card">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="font-semibold text-stone-500">{t.meaningVi}</dt>
          <dd className="text-base">{w.meaningVi}</dd>
          <dt className="font-semibold text-stone-500">{t.pos}</dt>
          <dd>{w.pos.join(', ')}</dd>
          {w.meaningEn && (
            <>
              <dt className="font-semibold text-stone-500">{t.meaningEn}</dt>
              <dd className="text-stone-600 dark:text-stone-400">{w.meaningEn}</dd>
            </>
          )}
        </dl>
        {w.alsoLevels.length > 0 && <p className="mt-3 text-xs text-stone-500">{t.alsoLevels(w.alsoLevels)}</p>}
      </section>

      {w.examples.length > 0 && (
        <section className="card" data-testid="word-examples">
          <h2 className="mb-2 font-bold">{vi.lesson.word.examples}</h2>
          <ul className="space-y-3">
            {w.examples.map((ex) => (
              <li key={ex.zh} className="flex items-start gap-2">
                <button type="button" className="btn-ghost shrink-0 p-2" onClick={() => void speak(ex.zh)} aria-label={`${vi.common.listen}: ${ex.zh}`}>
                  <Volume2 size={16} />
                </button>
                <div>
                  <div className="text-sm text-stone-500">{ex.pinyin}</div>
                  <div className="font-han text-xl">{ex.zh}</div>
                  <div className="text-sm text-stone-600 dark:text-stone-400">{ex.vi}</div>
                </div>
              </li>
            ))}
          </ul>
          {lessonMeta && (
            <Link to={lessonPath(lessonMeta.id)} className="btn-ghost mt-3 -ml-2 px-2 text-sm">
              {vi.grammarLib.inLesson(lessonMeta.title)}
            </Link>
          )}
        </section>
      )}

      <section className="card">
        <h2 className="mb-3 font-bold">{t.chars}</h2>
        <div className="flex flex-wrap gap-3">
          {charInfo.map((c, i) =>
            c ? (
              <Link
                key={i}
                to={`/chu/${encodeURIComponent(c.char)}`}
                className="flex items-center gap-3 rounded-2xl border-2 border-brand-100 px-4 py-2 hover:border-brand-300 dark:border-stone-700"
              >
                <span className="font-han text-3xl">{c.char}</span>
                <span className="text-sm">
                  <span className="block font-semibold uppercase text-lilac-700 dark:text-lilac-200">{w.hanViet[i]}</span>
                  <span className="block text-stone-500">{t.strokes(c.strokeCount)}</span>
                </span>
              </Link>
            ) : null,
          )}
        </div>
      </section>

      <ReportButton contentId={`word:${w.id}`} />
    </article>
  )
}
