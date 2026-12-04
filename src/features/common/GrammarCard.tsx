import { Link } from 'react-router-dom'
import { AlertTriangle, BookOpen, Languages, ScrollText } from 'lucide-react'
import type { GrammarPoint } from '../../content/types'
import { vi } from '../../i18n/vi'
import { SentenceText } from './HanziText'

/** Thẻ một điểm ngữ pháp: bảng cấu trúc, giải thích, so sánh tiếng Việt, lỗi hay gặp, đề cương gốc */
export function GrammarCard({ point, showLibraryLink = false }: { point: GrammarPoint; showLibraryLink?: boolean }) {
  const t = vi.lesson.grammar
  return (
    <div className="space-y-4" data-testid="grammar-card">
      <section className="card">
        <div className="text-xs font-semibold text-brand-500">
          HSK {point.level} · #{point.no} · {point.category}
        </div>
        <h2 className="mt-1 text-xl font-bold">{point.title}</h2>
        <p className="mt-1 text-stone-600 dark:text-stone-300">{point.summary}</p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b-2 border-brand-100 text-stone-500 dark:border-stone-700">
                <th className="py-2 pr-3 font-semibold">{t.structure}</th>
                <th className="py-2 pr-3 font-semibold">{t.meaning}</th>
                <th className="py-2 pr-3 font-semibold">{t.example}</th>
                <th className="py-2 font-semibold">{t.translation}</th>
              </tr>
            </thead>
            <tbody>
              {point.table.map((row, i) => (
                <tr key={i} className="border-b border-brand-50 align-top last:border-0 dark:border-stone-800">
                  <td className="py-2 pr-3 font-semibold text-brand-700 dark:text-brand-300">
                    <span className="font-han">{row.structure}</span>
                  </td>
                  <td className="py-2 pr-3">{row.meaning}</td>
                  <td className="py-2 pr-3">
                    <SentenceText sentence={row.example} size="text-lg" showHanViet={false} />
                  </td>
                  <td className="py-2 text-stone-600 dark:text-stone-400">{row.example.vi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 space-y-2">
          {point.explain.map((p, i) => (
            <p key={i} className="flex gap-2">
              <BookOpen size={16} className="mt-1 shrink-0 text-brand-400" aria-hidden />
              <span>{p}</span>
            </p>
          ))}
        </div>
      </section>

      {point.compare && (
        <section className="card border-lilac-200 bg-lilac-100/40 dark:border-lilac-700 dark:bg-stone-900">
          <h3 className="flex items-center gap-2 font-bold">
            <Languages size={18} aria-hidden /> {t.compare}
          </h3>
          <p className="mt-1">{point.compare}</p>
        </section>
      )}

      {point.mistakes.length > 0 && (
        <section className="card border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30" data-testid="grammar-mistakes">
          <h3 className="flex items-center gap-2 font-bold">
            <AlertTriangle size={18} aria-hidden /> {t.mistakes}
          </h3>
          <ul className="mt-2 space-y-2">
            {point.mistakes.map((m, i) => (
              <li key={i}>
                <div className="font-han text-lg">
                  <span className="text-rose-600 line-through decoration-2">✗ {m.wrong}</span>
                  <span className="mx-2 text-stone-400">→</span>
                  <span className="text-emerald-700 dark:text-emerald-400">✓ {m.right}</span>
                </div>
                <div className="text-sm text-stone-600 dark:text-stone-300">{m.why}</div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <h3 className="flex items-center gap-2 text-sm font-bold text-stone-500">
          <ScrollText size={16} aria-hidden /> {t.official}
        </h3>
        <p className="font-han mt-1">{point.official.item}</p>
        <ul className="mt-1 space-y-1">
          {point.official.examples.map((ex, i) => (
            <li key={i} className="font-han text-lg" lang="zh-CN">
              {ex}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-stone-400">{vi.lesson.aiBadgeTitle}</p>
        {showLibraryLink && (
          <Link to={`/ngu-phap/${point.id}`} className="btn-ghost mt-2 -ml-2 px-2 text-sm">
            {t.openLibrary}
          </Link>
        )}
      </section>
    </div>
  )
}
