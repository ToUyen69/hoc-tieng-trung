import { Mochi } from './Mochi'
import { PageHeader } from './PageHeader'
import { vi } from '../../i18n/vi'

export function ComingSoon({ title, desc, milestone }: { title: string; desc: string; milestone: number }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="card flex items-center gap-4">
        <Mochi size={72} mood="sleepy" className="shrink-0" />
        <div>
          <p>{desc}</p>
          <p className="mt-1 text-sm text-stone-500">{vi.common.comingSoon(milestone)}</p>
        </div>
      </div>
    </>
  )
}
