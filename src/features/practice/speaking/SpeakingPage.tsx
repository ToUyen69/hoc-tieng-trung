import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Volume2 } from 'lucide-react'
import { recordSkill } from '../../../db/progress'
import { loadWords, useLoad } from '../../../data/load'
import { pick } from '../../../lib/random'
import { playSound } from '../../../lib/audio'
import { vi } from '../../../i18n/vi'
import { PageHeader } from '../../common/PageHeader'
import { RubyWord, SentenceText } from '../../common/HanziText'
import { SpeakPanel } from '../../common/SpeakPanel'
import { LevelChips, Tabs, Tally, useLevel, useTab } from '../ui'
import { useSentenceBank, wordsOf } from '../writing/SentenceDrills'
import { SpeakingExam } from './SpeakingExam'
import { SpeechCheck } from '../SpeechCheck'

const KEYS = ['nhac', 'thi'] as const

export function SpeakingPage() {
  const t = vi.speaking
  const [tab, setTab] = useTab(KEYS)
  return (
    <>
      <Link to="/luyen" className="btn-ghost -ml-2 mb-2 px-2 text-sm">
        <ArrowLeft size={16} aria-hidden /> {vi.practice.title}
      </Link>
      <PageHeader title={t.title}>{vi.practice.skills.speaking.desc}</PageHeader>
      <Tabs value={tab} labels={t.tabs} onChange={setTab} />
      {tab === 'nhac' ? <Shadowing /> : <SpeakingExam />}
    </>
  )
}

interface Target {
  id: string
  zh: string
  pinyin: string
  vi: string
  sentence?: import('../../../data/load').BankSentence
}

/** Nghe mẫu → nói theo → máy chấm (nếu có mạng) + ghi âm, nghe lại, so đồ thị thanh (offline) */
function Shadowing() {
  const t = vi.speaking
  const [level, setLevel] = useLevel()
  const [kind, setKind] = useState<'word' | 'sentence'>('word')
  const words = useLoad(() => loadWords(level), [level])
  const bank = useSentenceBank(level)
  const [seed, setSeed] = useState(0)
  const [tally, setTally] = useState({ c: 0, n: 0 })

  const target = useMemo<Target | null>(() => {
    void seed
    if (kind === 'word') {
      if (words.status !== 'ok') return null
      const w = pick(words.data)!
      return { id: w.id, zh: w.hanzi, pinyin: w.pinyin, vi: w.meaningVi }
    }
    if (bank.status !== 'ok') return null
    const s = pick(bank.data.sentences.filter((x) => wordsOf(x).length >= 2 && wordsOf(x).length <= 7))
    return s ? { id: s.zh, zh: s.zh, pinyin: s.pinyin, vi: s.vi, sentence: s } : null
  }, [kind, words, bank, seed])

  const available = kind === 'word' ? [1, 2, 3] : bank.status === 'ok' ? bank.data.available : [1]

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-3">
        <LevelChips value={level} onChange={setLevel} available={available} />
        {(['word', 'sentence'] as const).map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`rounded-full border-2 px-3 py-1 text-xs ${kind === k ? 'border-lilac-400 bg-lilac-100 font-semibold text-lilac-700 dark:bg-stone-800 dark:text-lilac-200' : 'border-brand-100 dark:border-stone-700'}`}>
            {t.kind[k]}
          </button>
        ))}
        <span className="ml-auto">
          <Tally correct={tally.c} total={tally.n} />
        </span>
      </div>

      {target && (
        <section key={`${target.id}:${seed}`} className="card space-y-5 text-center" data-testid="shadow-card">
          <div>
            {target.sentence ? (
              <div className="flex justify-center">
                <SentenceText sentence={target.sentence} size="text-3xl" />
              </div>
            ) : (
              <div className="text-6xl">
                <RubyWord hanzi={target.zh} pinyin={target.pinyin} />
              </div>
            )}
            <p className="mt-2 text-stone-600 dark:text-stone-300">{target.vi}</p>
            <button type="button" className="btn-ghost mt-1" onClick={() => void playSound(target.zh)}>
              <Volume2 size={18} aria-hidden /> {vi.common.listen}
            </button>
          </div>
          <SpeechCheck
            target={target.zh}
            onResult={(ok) => {
              setTally((x) => ({ c: x.c + (ok ? 1 : 0), n: x.n + 1 }))
              void recordSkill('speaking', ok, `shadow:${target.id}`)
            }}
          />
          <div className="border-t-2 border-brand-50 pt-4 dark:border-stone-800">
            <h3 className="mb-3 text-sm font-bold text-stone-500">{t.graphTitle}</h3>
            <SpeakPanel audio={target.zh} pinyin={target.pinyin} />
          </div>
          <button type="button" className="btn-primary" onClick={() => setSeed((s) => s + 1)} data-testid="next-item">
            {vi.practice.next} <ArrowRight size={16} aria-hidden />
          </button>
        </section>
      )}
    </div>
  )
}
