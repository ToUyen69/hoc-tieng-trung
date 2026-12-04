import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Volume2 } from 'lucide-react'
import type { WordItem } from '../../content/types'
import { playSound } from '../../lib/audio'
import { useSettings } from '../../lib/settings'
import { vi } from '../../i18n/vi'
import { RubyWord, ExampleLine } from '../common/HanziText'
import { StrokeBox } from '../common/StrokeBox'
import { SpeakPanel } from '../common/SpeakPanel'
import { ReportButton } from '../common/ReportButton'

/** Thẻ từ mới: chữ to + pinyin (ruby), Hán Việt, nghĩa, loại từ, 2 câu ví dụ, phân tích chữ, nét, nghe rồi nhắc lại */
export function WordView({ item, contentId }: { item: WordItem; contentId: string }) {
  const w = item.word
  const t = vi.lesson.word
  const { showPinyin, showHanViet } = useSettings()
  const [charIdx, setCharIdx] = useState(0)
  const ch = w.chars[charIdx]

  return (
    <div className="space-y-4">
      <section className="card text-center" data-testid="word-card">
        <div className="flex flex-wrap justify-center gap-1.5">
          {w.pos.map((p) => (
            <span key={p} className="rounded-full bg-lilac-100 px-2.5 py-0.5 text-xs font-semibold text-lilac-700 dark:bg-stone-800 dark:text-lilac-200">
              {p}
            </span>
          ))}
        </div>
        <div className="mt-3 text-6xl sm:text-7xl" data-testid="word-hanzi">
          <RubyWord hanzi={w.hanzi} pinyin={w.pinyin} showPinyin={showPinyin} />
        </div>
        {!showPinyin && <div className="mt-1 text-lg font-semibold text-brand-700 dark:text-brand-300">{w.pinyin}</div>}
        {showHanViet && (
          <div className="mt-2 text-sm tracking-wide text-lilac-700 uppercase dark:text-lilac-200" title={t.hanViet}>
            {w.hanViet.join(' ')}
          </div>
        )}
        <p className="mt-3 text-xl font-semibold">{w.meaningVi}</p>
        <div className="mt-4 flex justify-center gap-2">
          <button type="button" className="btn-primary" onClick={() => void playSound(w.hanzi)} title={`${t.listen} (Space)`}>
            <Volume2 size={18} aria-hidden /> {t.listen}
          </button>
          <button type="button" className="btn-secondary" onClick={() => void playSound(w.hanzi, { rate: 0.6 })}>
            {t.slow}
          </button>
        </div>
      </section>

      {w.hanVietNote && (
        <section
          className={`card ${w.hanVietNote === 'trap' ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30' : 'border-lilac-200 bg-lilac-100/40 dark:border-lilac-700 dark:bg-stone-900'}`}
        >
          <h2 className="font-bold">{w.hanVietNote === 'trap' ? `⚠️ ${t.trap}` : `💡 ${t.familiar}`}</h2>
          {w.hanVietExplain && <p className="mt-1 text-sm">{w.hanVietExplain}</p>}
        </section>
      )}

      {w.examples.length > 0 && (
        <section className="card">
          <h2 className="mb-2 font-bold">{t.examples}</h2>
          <div className="space-y-3">
            {w.examples.map((ex) => (
              <ExampleLine key={ex.zh} sentence={ex} />
            ))}
          </div>
          <p className="mt-2 text-xs text-stone-400">{vi.lesson.sentence.tapHint}</p>
        </section>
      )}

      <section className="card">
        <h2 className="mb-3 font-bold">{t.chars}</h2>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div className="flex flex-wrap gap-2 sm:w-1/2 sm:flex-col">
            {w.chars.map((c, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCharIdx(i)}
                className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 text-left ${i === charIdx ? 'border-brand-400 bg-brand-50 dark:bg-stone-800' : 'border-brand-100 dark:border-stone-700'}`}
              >
                <span className="font-han text-4xl">{c.char}</span>
                <span className="text-sm">
                  <span className="block font-semibold">
                    {c.pinyin} · <span className="uppercase text-lilac-700 dark:text-lilac-200">{c.hanViet}</span>
                  </span>
                  <span className="block text-stone-500">
                    {c.radical && `${t.radical} ${c.radical} · `}
                    {c.decomposition && !c.decomposition.includes('？') && `${t.parts} ${c.decomposition} · `}
                    {t.strokes(c.strokeCount)}
                  </span>
                </span>
              </button>
            ))}
          </div>
          {ch && <StrokeBox key={ch.char} char={ch.char} size={180} />}
        </div>
      </section>

      <section className="card">
        <h2 className="mb-3 font-bold">{t.repeat}</h2>
        <SpeakPanel audio={w.hanzi} pinyin={w.pinyin} />
      </section>

      <div className="flex items-center justify-between">
        <Link to={`/tu/${w.id}`} className="btn-ghost -ml-2 px-2 text-sm">
          {t.detail}
        </Link>
        <ReportButton contentId={contentId} />
      </div>
    </div>
  )
}
