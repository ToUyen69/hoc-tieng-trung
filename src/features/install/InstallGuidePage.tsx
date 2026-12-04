import { vi } from '../../i18n/vi'
import { PageHeader } from '../common/PageHeader'
import { InstallButton } from './InstallButton'
import { useUi } from '../../store/ui'

export function InstallGuidePage() {
  const installed = useUi((s) => s.installed)
  const g = vi.installGuide
  return (
    <>
      <PageHeader title={g.title}>{g.intro}</PageHeader>
      <div className="mb-6">
        {installed ? <p className="font-medium text-emerald-700">✓ {vi.install.installed}</p> : <InstallButton showGuideLink={false} />}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {g.sections.map((sec) => (
          <section key={sec.title} className="card">
            <h2 className="font-bold">{sec.title}</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
              {sec.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </section>
        ))}
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {[
          [g.shortcutsTitle, g.shortcutsDesc],
          [g.offlineTitle, g.offline],
          [g.noteTitle, g.note],
        ].map(([t, d]) => (
          <section key={t} className="card">
            <h2 className="font-bold">{t}</h2>
            <p className="mt-2 text-sm">{d}</p>
          </section>
        ))}
      </div>
    </>
  )
}
