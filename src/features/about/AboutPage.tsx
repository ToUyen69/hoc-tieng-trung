import { useLiveQuery } from 'dexie-react-hooks'
import { ExternalLink } from 'lucide-react'
import { db } from '../../db/db'
import { vi } from '../../i18n/vi'
import { PageHeader } from '../common/PageHeader'

export function AboutPage() {
  const reports = useLiveQuery(() => db.errorReports.count(), []) ?? 0
  return (
    <>
      <PageHeader title={vi.about.title}>{vi.about.intro}</PageHeader>
      <div className="space-y-4">
        <section className="card border-amber-300 dark:border-amber-800">
          <h2 className="font-bold">{vi.about.aiNoteTitle}</h2>
          <p className="mt-2 text-sm">{vi.about.aiNote}</p>
          {reports > 0 && <p className="mt-2 text-sm text-stone-500">{vi.about.reports(reports)}</p>}
        </section>
        <section className="card">
          <h2 className="font-bold">{vi.about.sourcesTitle}</h2>
          <table className="mt-3 w-full text-sm">
            <tbody>
              {vi.about.sources.map((src) => (
                <tr key={src.name} className="border-b border-stone-100 last:border-0 dark:border-stone-800">
                  <td className="py-2 pr-3">
                    <a href={src.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-brand-700">
                      {src.name} <ExternalLink size={12} aria-hidden />
                    </a>
                  </td>
                  <td className="py-2 text-stone-500">{src.license}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-stone-400">{vi.about.sourcesNote}</p>
        </section>
        <section className="card">
          <h2 className="font-bold">{vi.about.privacyTitle}</h2>
          <p className="mt-2 text-sm">{vi.about.privacy}</p>
        </section>
      </div>
    </>
  )
}
