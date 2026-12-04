import { Hourglass } from 'lucide-react'
import { PageHeader } from './PageHeader'
import { vi } from '../../i18n/vi'

export function ComingSoon({ title, desc, milestone }: { title: string; desc: string; milestone: number }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="card flex items-start gap-4">
        <Hourglass className="mt-1 shrink-0 text-brand-700" aria-hidden />
        <div>
          <p>{desc}</p>
          <p className="mt-1 text-sm text-stone-500">{vi.common.comingSoon(milestone)}</p>
        </div>
      </div>
    </>
  )
}
