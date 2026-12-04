import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Volume2, X } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { toggleSavedWord } from '../../db/notebook'
import type { Sentence, Token } from '../../content/types'
import { splitPinyin, toMarked } from '../../lib/pinyin'
import { playSound } from '../../lib/audio'
import { useSettings } from '../../lib/settings'
import { vi } from '../../i18n/vi'

/** Chữ Hán có pinyin đặt phía trên bằng <ruby>; tô màu theo thanh nếu bật trong Cài đặt */
export function RubyWord({ hanzi, pinyin, showPinyin = true, className = '' }: { hanzi: string; pinyin?: string; showPinyin?: boolean; className?: string }) {
  const { toneColors } = useSettings()
  const chars = [...hanzi]
  const syl = pinyin ? splitPinyin(pinyin) : []
  if (!pinyin || syl.length !== chars.length) {
    return (
      <ruby className={`font-han ${className}`}>
        {hanzi}
        <rt>{showPinyin ? pinyin : ''}</rt>
      </ruby>
    )
  }
  return (
    <span className={`font-han ${className}`}>
      {chars.map((c, i) => {
        const tone = syl[i].slice(-1)
        return (
          <ruby key={i} className={toneColors ? `tone-${tone}` : undefined}>
            {c}
            <rt>{showPinyin ? toMarked(syl[i]) : ''}</rt>
          </ruby>
        )
      })}
    </span>
  )
}

/**
 * Một câu đã tách từ: pinyin phía trên (ruby), Hán Việt phía dưới, chạm vào từ để tra nhanh.
 * Các nút bật/tắt do nơi dùng quyết định (mặc định theo Cài đặt).
 */
export function SentenceText({
  sentence,
  showPinyin,
  showHanViet,
  size = 'text-2xl',
  lookup = true,
}: {
  sentence: Sentence
  showPinyin?: boolean
  showHanViet?: boolean
  size?: string
  lookup?: boolean
}) {
  const settings = useSettings()
  const py = showPinyin ?? settings.showPinyin
  const hv = showHanViet ?? settings.showHanViet
  const [picked, setPicked] = useState<Token | null>(null)

  return (
    <div>
      <p className={`flex flex-wrap items-end gap-x-1 gap-y-2 leading-none ${size}`} lang="zh-CN">
        {sentence.tokens.map((tok, i) =>
          !tok.p ? (
            <span key={i} className="font-han">
              {tok.t}
            </span>
          ) : (
            <Fragment key={i}>
              <button
                type="button"
                disabled={!lookup}
                onClick={() => setPicked(picked === tok ? null : tok)}
                className={`inline-flex flex-col items-center rounded-lg px-0.5 transition-colors ${lookup ? 'hover:bg-brand-50 dark:hover:bg-stone-800' : ''} ${picked === tok ? 'bg-brand-100 dark:bg-stone-700' : ''}`}
                aria-label={`${tok.t} ${tok.p}${tok.m ? ': ' + tok.m : ''}`}
              >
                <RubyWord hanzi={tok.t} pinyin={tok.p} showPinyin={py} />
                {hv && <span className="mt-1 text-[10px] tracking-wide text-lilac-700 uppercase dark:text-lilac-200">{tok.h}</span>}
              </button>
            </Fragment>
          ),
        )}
      </p>
      {picked && (
        <div className="mt-3 flex items-start gap-3 rounded-2xl border-2 border-brand-100 bg-brand-50/60 p-3 text-sm dark:border-stone-700 dark:bg-stone-800" data-testid="word-lookup">
          <span className="font-han text-3xl">{picked.t}</span>
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-brand-700 dark:text-brand-300">
              {picked.p} <span className="ml-1 text-xs tracking-wide text-lilac-700 uppercase dark:text-lilac-200">{picked.h}</span>
            </div>
            <div>{picked.m}</div>
            <div className="mt-1 flex gap-2">
              <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => void playSound(picked.t)}>
                <Volume2 size={14} aria-hidden /> {vi.common.listen}
              </button>
              {picked.w && (
                <Link to={`/tu/${picked.w}`} className="btn-ghost px-2 py-1 text-xs">
                  {vi.lesson.sentence.openWord}
                </Link>
              )}
              {picked.w && <SaveWordButton wordId={picked.w} text={`${picked.t} · ${picked.p} · ${picked.m ?? ''}`} />}
            </div>
          </div>
          <button type="button" className="btn-ghost p-1" onClick={() => setPicked(null)} aria-label={vi.lesson.sentence.lookupClose}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  )
}

/** Câu ví dụ gọn: câu, nút nghe, bản dịch */
export function ExampleLine({ sentence, showTranslation = true }: { sentence: Sentence; showTranslation?: boolean }) {
  return (
    <div className="flex items-start gap-2">
      <button type="button" className="btn-ghost mt-3 shrink-0 p-2" onClick={() => void playSound(sentence.zh)} aria-label={`${vi.common.listen}: ${sentence.zh}`}>
        <Volume2 size={18} />
      </button>
      <div className="min-w-0">
        <SentenceText sentence={sentence} size="text-xl" />
        {showTranslation && <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{sentence.vi}</p>}
      </div>
    </div>
  )
}

/** Nút nhỏ ♡ lưu từ vào Sổ tay (dùng trong ô tra từ) */
export function SaveWordButton({ wordId, text }: { wordId: string; text: string }) {
  const saved = useLiveQuery(async () => (await db.notebook.where('refId').equals(wordId).filter((n) => n.kind === 'word').count()) > 0, [wordId])
  return (
    <button type="button" className="btn-ghost px-2 py-1 text-xs" aria-pressed={!!saved} onClick={() => void toggleSavedWord(wordId, text)} data-testid="lookup-save">
      <Heart size={14} aria-hidden fill={saved ? 'currentColor' : 'none'} /> {saved ? vi.notebook.saved : vi.notebook.save}
    </button>
  )
}
