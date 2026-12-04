import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, Volume2 } from 'lucide-react'
import type { SrsCard } from '../../db/types'
import type { Word } from '../../data/types'
import { previewDue, formatInterval, isNew, RATINGS, type Rating } from '../../lib/srs'
import { playSound } from '../../lib/audio'
import { useSettings } from '../../lib/settings'
import { vi } from '../../i18n/vi'
import { anyModalOpen, isTypingTarget } from '../layout/useGlobalShortcuts'
import { RubyWord } from '../common/HanziText'
import { StrokeBox } from '../common/StrokeBox'

const RATING_STYLE: Record<Rating, string> = {
  1: 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200',
  2: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200',
  3: 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200',
  4: 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200',
}

/** Một thẻ ôn: mặt trước theo chiều (nhận mặt / nghe / viết), mặt sau đầy đủ, 4 nút chấm */
export function ReviewCardView({ card, word, onRate }: { card: SrsCard; word: Word; onRate: (r: Rating) => void }) {
  const t = vi.review
  const { showHanViet } = useSettings()
  const [shown, setShown] = useState(false)
  const [charIdx, setCharIdx] = useState(0)
  const [busy, setBusy] = useState(false)
  const due = useMemo(() => previewDue(card), [card])
  const chars = [...word.hanzi]

  // Thẻ nghe: phát âm ngay; mặt sau: phát âm khi lật
  useEffect(() => {
    if (card.dimension === 'listen') void playSound(word.hanzi)
  }, [card.dimension, word.hanzi])
  useEffect(() => {
    if (shown && card.dimension !== 'listen') void playSound(word.hanzi)
  }, [shown, card.dimension, word.hanzi])

  const rate = (r: Rating) => {
    if (busy) return
    setBusy(true)
    onRate(r)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (anyModalOpen() || isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      if (!shown && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault()
        setShown(true)
      } else if (shown && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault()
        rate(Number(e.key) as Rating)
      } else if (shown && e.key === ' ') {
        e.preventDefault()
        void playSound(word.hanzi)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="space-y-4">
      <section className="card text-center" data-testid="review-card" data-dim={card.dimension}>
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="rounded-full bg-lilac-100 px-2.5 py-0.5 font-semibold text-lilac-700 dark:bg-stone-800 dark:text-lilac-200">{t.dims[card.dimension]}</span>
          {isNew(card) && <span className="rounded-full bg-brand-100 px-2.5 py-0.5 font-semibold text-brand-700 dark:bg-stone-800 dark:text-brand-200">{t.newBadge}</span>}
        </div>

        {/* Mặt trước */}
        {!shown && (
          <div className="py-6">
            {card.dimension === 'recognize' && (
              <>
                <p className="mb-4 text-sm text-stone-500">{t.frontRecognize}</p>
                <div className="font-han text-7xl" data-testid="review-front">
                  {word.hanzi}
                </div>
              </>
            )}
            {card.dimension === 'listen' && (
              <>
                <p className="mb-4 text-sm text-stone-500">{t.frontListen}</p>
                <div className="flex justify-center gap-2">
                  <button type="button" className="btn-primary px-6 py-4" onClick={() => void playSound(word.hanzi)} aria-label={t.replay}>
                    <Volume2 size={28} aria-hidden />
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => void playSound(word.hanzi, { rate: 0.6 })}>
                    {t.slow}
                  </button>
                </div>
              </>
            )}
            {card.dimension === 'write' && (
              <>
                <p className="mb-2 text-sm text-stone-500">{t.frontWrite}</p>
                <p className="text-2xl font-semibold text-brand-700 dark:text-brand-300">{word.pinyin}</p>
                <p className="mt-1 text-lg">{word.meaningVi}</p>
                {showHanViet && <p className="mt-1 text-xs tracking-wide text-lilac-700 uppercase dark:text-lilac-200">{word.hanViet.join(' ')}</p>}
                <div className="mt-4 flex flex-col items-center gap-2">
                  <span className="text-xs text-stone-500">
                    {charIdx + 1}/{chars.length}
                  </span>
                  <StrokeBox
                    key={charIdx}
                    char={chars[charIdx]}
                    size={200}
                    quiz="blind"
                    autoQuiz
                    hideButtons
                    onComplete={() => {
                      if (charIdx + 1 < chars.length) setTimeout(() => setCharIdx(charIdx + 1), 600)
                      else setTimeout(() => setShown(true), 600)
                    }}
                  />
                </div>
              </>
            )}
            <div className="mt-6 flex justify-center">
              <button type="button" className="btn-secondary" onClick={() => setShown(true)} data-testid="show-answer">
                <Eye size={16} aria-hidden /> {card.dimension === 'write' ? t.giveUp : t.show} <kbd className="ml-1 text-[10px] opacity-60">Space</kbd>
              </button>
            </div>
          </div>
        )}

        {/* Mặt sau */}
        {shown && (
          <div className="py-4" data-testid="review-back">
            <div className="text-6xl">
              <RubyWord hanzi={word.hanzi} pinyin={word.pinyin} />
            </div>
            {showHanViet && <div className="mt-2 text-sm tracking-wide text-lilac-700 uppercase dark:text-lilac-200">{word.hanViet.join(' ')}</div>}
            <p className="mt-2 text-xl font-semibold">{word.meaningVi}</p>
            <div className="mt-3 flex justify-center gap-2">
              <button type="button" className="btn-ghost" onClick={() => void playSound(word.hanzi)}>
                <Volume2 size={18} aria-hidden /> {vi.common.listen}
              </button>
              <Link to={`/tu/${word.id}`} className="btn-ghost text-sm">
                {vi.lesson.word.detail}
              </Link>
            </div>
            {word.examples[0] && (
              <div className="mx-auto mt-4 flex max-w-lg items-start gap-2 rounded-2xl bg-brand-50/60 p-3 text-left dark:bg-stone-800">
                <button type="button" className="btn-ghost shrink-0 p-2" onClick={() => void playSound(word.examples[0].zh)} aria-label={`${vi.common.listen}: ${word.examples[0].zh}`}>
                  <Volume2 size={16} />
                </button>
                <div>
                  <div className="text-sm text-stone-500">{word.examples[0].pinyin}</div>
                  <div className="font-han text-xl">{word.examples[0].zh}</div>
                  <div className="text-sm text-stone-600 dark:text-stone-400">{word.examples[0].vi}</div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {shown && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="rating-buttons">
          {RATINGS.map((r) => (
            <button
              key={r}
              type="button"
              disabled={busy}
              onClick={() => rate(r)}
              className={`flex flex-col items-center rounded-2xl border-2 px-3 py-2 font-semibold transition hover:-translate-y-0.5 ${RATING_STYLE[r]}`}
              data-testid={`rate-${r}`}
            >
              <span>
                <kbd className="mr-1 text-xs opacity-60">{r}</kbd>
                {t.ratings[r]}
              </span>
              <span className="text-xs font-normal opacity-80">{formatInterval(due[r] - Date.now())}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
