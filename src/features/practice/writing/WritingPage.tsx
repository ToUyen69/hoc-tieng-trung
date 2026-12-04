import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { vi } from '../../../i18n/vi'
import { PageHeader } from '../../common/PageHeader'
import { Tabs, useTab } from '../ui'
import { CharPractice } from './CharPractice'
import { MemoryWrite } from './MemoryWrite'
import { OrderSentence, TypeHanzi, WriteSentence } from './SentenceDrills'

const KEYS = ['chu', 'nho', 'go', 'xep', 'cau'] as const

export function WritingPage() {
  const t = vi.writing
  const [tab, setTab] = useTab(KEYS)
  return (
    <>
      <Link to="/luyen" className="btn-ghost -ml-2 mb-2 px-2 text-sm">
        <ArrowLeft size={16} aria-hidden /> {vi.practice.title}
      </Link>
      <PageHeader title={t.title}>{vi.practice.skills.writing.desc}</PageHeader>
      <Tabs value={tab} labels={t.tabs} onChange={setTab} />
      {tab === 'chu' && <CharPractice />}
      {tab === 'nho' && <MemoryWrite />}
      {tab === 'go' && <TypeHanzi />}
      {tab === 'xep' && <OrderSentence />}
      {tab === 'cau' && <WriteSentence />}
    </>
  )
}
