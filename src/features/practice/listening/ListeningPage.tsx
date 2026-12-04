import { useMemo, useState } from 'react'
import { ArrowRight, Eye } from 'lucide-react'
import { LEVELS, loadStories, loadWords, useLoad } from '../../../data/load'
import type { HskLevel, Word } from '../../../data/types'
import type { Story } from '../../../content/types'
import { MINIMAL_PAIRS, PICTURE_SENTENCES } from '../../../content/listening'
import { loadSyllables } from '../../../lib/audio'
import { samePinyin, sameHanzi, toMarked } from '../../../lib/pinyin'
import { pick } from '../../../lib/random'
import { recordSkill } from '../../../db/progress'
import { playFeedback } from '../../../lib/sound'
import { vi } from '../../../i18n/vi'
import { PageHeader } from '../../common/PageHeader'
import { SentenceText } from '../../common/HanziText'
import { ChoiceQuestion } from '../ChoiceQuestion'
import { ChoiceDrill, ListenBar, withDistractors, type DrillQ } from '../drill'
import { Feedback, LevelChips, Tabs, Tally, useLevel, useTab } from '../ui'
import { useSentenceBank } from '../writing/SentenceDrills'

const TABS = ['thanh', 'cap', 'tu', 'hinh', 'doan', 'chinhta'] as const

export function ListeningPage() {
  const t = vi.listening
  const [tab, setTab] = useTab(TABS)
  return (
    <>
      <PageHeader title={t.title}>{vi.practice.skills.listening.desc}</PageHeader>
      <Tabs value={tab} labels={t.tabs} onChange={setTab} />
      {tab === 'thanh' && <ToneDrill />}
      {tab === 'cap' && <PairDrill />}
      {tab === 'tu' && <WordDrill />}
      {tab === 'hinh' && <PictureDrill />}
      {tab === 'doan' && <PassageDrill />}
      {tab === 'chinhta' && <Dictation />}
    </>
  )
}

const useSyllables = () => useLoad(loadSyllables, [])

// ---------- Phân biệt thanh ----------
function ToneDrill() {
  const t = vi.listening
  const syl = useSyllables()
  const keys = useMemo(() => (syl.status === 'ok' ? Object.keys(syl.data).filter((k) => /[1-4]$/.test(k)) : []), [syl])
  if (!keys.length) return <p className="text-stone-500">{vi.common.loading}</p>
  return (
    <ChoiceDrill
      skill="listening"
      prefix="tone"
      deps={[keys.length]}
      make={() => {
        const key = pick(keys)!
        const tone = Number(key.slice(-1))
        return {
          id: key,
          sound: key,
          prompt: t.toneQ,
          options: t.tones.slice(0, 4),
          answer: tone - 1,
          explain: <span className="text-lg">{toMarked(key)}</span>,
        }
      }}
    />
  )
}

// ---------- Cặp âm dễ nhầm ----------
function PairDrill() {
  const t = vi.listening
  const syl = useSyllables()
  const [group, setGroup] = useState<string>('all')
  const pairs = useMemo(() => {
    if (syl.status !== 'ok') return []
    const groups = group === 'all' ? Object.keys(MINIMAL_PAIRS) : [group]
    return groups.flatMap((g) => MINIMAL_PAIRS[g].filter(([a, b]) => syl.data[a] && syl.data[b]))
  }, [syl, group])
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {['all', ...Object.keys(MINIMAL_PAIRS)].map((g) => (
          <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)} className={`rounded-full px-3 py-1 text-xs font-semibold ${group === g ? 'bg-brand-500 text-white' : 'bg-brand-50 dark:bg-stone-800'}`}>
            {g === 'all' ? vi.words.allMemory : t.pairGroups[g]}
          </button>
        ))}
      </div>
      {pairs.length > 0 && (
        <ChoiceDrill
          skill="listening"
          prefix="pair"
          deps={[group, pairs.length]}
          make={() => {
            const pair = pick(pairs)!
            const right = Math.random() < 0.5 ? 0 : 1
            return {
              id: pair.join('-'),
              sound: pair[right],
              prompt: t.pairQ,
              options: pair.map(toMarked),
              answer: right,
              render: (o) => <span className="text-2xl">{o}</span>,
            }
          }}
        />
      )}
    </div>
  )
}

function useLevelWords(level: HskLevel) {
  return useLoad(async () => {
    // từ của cấp đang chọn; cấp chưa có nội dung bài học vẫn có từ vựng
    return loadWords(level)
  }, [level])
}

// ---------- Nghe từ ----------
function WordDrill() {
  const t = vi.listening
  const [level, setLevel] = useLevel()
  const [mode, setMode] = useState<'hanzi' | 'meaning'>('hanzi')
  const words = useLevelWords(level)
  const list = words.status === 'ok' ? words.data : []
  return (
    <div className="space-y-3">
      <div className="card flex flex-wrap items-center gap-3">
        <LevelChips value={level} onChange={setLevel} />
        {(['hanzi', 'meaning'] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} data-testid={`word-mode-${m}`} className={`rounded-full px-3 py-1 text-xs font-semibold ${mode === m ? 'bg-brand-500 text-white' : 'bg-brand-50 dark:bg-stone-800'}`}>
            {t.wordQ[m]}
          </button>
        ))}
      </div>
      {list.length > 0 && (
        <ChoiceDrill
          skill="listening"
          prefix="word"
          deps={[level, mode, list.length]}
          make={() => {
            const w = pick(list)!
            const key = mode === 'hanzi' ? (x: Word) => x.hanzi : (x: Word) => x.meaningVi
            const { options, answer } = withDistractors(w, list, 3, key)
            return {
              id: w.id,
              sound: w.hanzi,
              prompt: t.wordQ[mode],
              options: options.map(key),
              answer,
              han: mode === 'hanzi',
              explain: (
                <span>
                  <span className="font-han text-lg">{w.hanzi}</span> <span>{w.pinyin}</span> — {w.meaningVi}
                </span>
              ),
            }
          }}
        />
      )}
    </div>
  )
}

// ---------- Nghe câu chọn hình ----------
function PictureDrill() {
  const t = vi.listening
  return (
    <ChoiceDrill
      skill="listening"
      prefix="pic"
      make={(): DrillQ => {
        const s = pick(PICTURE_SENTENCES)!
        const { options, answer } = withDistractors(s, PICTURE_SENTENCES, 3, (x) => x.pic)
        return {
          id: s.zh,
          sound: s.zh,
          prompt: t.picQ,
          options: options.map((o) => o.pic),
          answer,
          render: (o) => <span className="text-4xl">{o}</span>,
          explain: (
            <span>
              <span className="font-han text-lg">{s.zh}</span> — {s.vi}
            </span>
          ),
        }
      }}
    />
  )
}

// ---------- Nghe đoạn ----------
function PassageDrill() {
  const [level, setLevel] = useLevel()
  const data = useLoad(async () => {
    const all = await Promise.all(LEVELS.map(loadStories))
    return { stories: all[level - 1], available: LEVELS.filter((_, i) => all[i].length > 0) }
  }, [level])
  const [seed, setSeed] = useState(0)
  const stories = data.status === 'ok' ? data.data.stories : []
  const story = useMemo(() => (stories.length ? stories[Math.floor(Math.random() * stories.length)] : null), [stories, seed]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-3">
      <div className="card flex flex-wrap items-center gap-3">
        <LevelChips value={level} onChange={setLevel} available={data.status === 'ok' ? data.data.available : [1]} />
      </div>
      {story && <Passage key={story.id + seed} story={story} onNext={() => setSeed((s) => s + 1)} />}
    </div>
  )
}

function Passage({ story, onNext }: { story: Story; onNext: () => void }) {
  const t = vi.listening
  const [rate, setRate] = useState(0.8)
  const [show, setShow] = useState(false)
  const [answers, setAnswers] = useState<(boolean | null)[]>(story.questions.map(() => null))
  const lines = story.paragraphs.flat()
  const text = lines.map((l) => l.zh).join('')
  const done = answers.every((a) => a != null)
  return (
    <div className="card space-y-4" data-testid="passage">
      <p className="font-semibold">
        {t.passageQ} <span className="text-2xl">{story.emoji}</span>
      </p>
      <ListenBar sound={text} rate={rate} setRate={setRate} auto={false} />
      <button type="button" className="btn-ghost text-sm" onClick={() => setShow(!show)} data-testid="show-text">
        <Eye size={16} aria-hidden /> {t.showText}
      </button>
      {show && (
        <div className="space-y-2 rounded-2xl bg-brand-50/60 p-3 dark:bg-stone-800/60">
          {lines.map((l) => (
            <SentenceText key={l.zh} sentence={l} showPinyin={story.level === 1} size="text-xl" />
          ))}
        </div>
      )}
      {story.questions.map((q, i) => (
        <div key={i} className="space-y-2">
          <p className="font-han text-xl">
            {i + 1}. {q.zh}
          </p>
          {answers[i] != null && <p className="text-sm text-stone-500">{q.vi}</p>}
          <ChoiceQuestion
            options={q.options}
            answer={q.answer}
            han
            keys={false}
            testId={`pq${i + 1}`}
            onAnswer={(ok) => {
              setAnswers((a) => a.map((x, j) => (j === i ? ok : x)))
              void recordSkill('listening', ok, `passage:${story.id}:${i}`)
            }}
          />
        </div>
      ))}
      {done && (
        <button type="button" className="btn-primary" onClick={onNext}>
          {vi.practice.next} <ArrowRight size={16} aria-hidden />
        </button>
      )}
    </div>
  )
}

// ---------- Chính tả ----------
function Dictation() {
  const t = vi.listening
  const [level, setLevel] = useLevel()
  const [mode, setMode] = useState<'pinyin' | 'hanzi'>('pinyin')
  const words = useLevelWords(level)
  const bank = useSentenceBank(level)
  const [seed, setSeed] = useState(0)
  const [rate, setRate] = useState(1)
  const [input, setInput] = useState('')
  const [result, setResult] = useState<boolean | null>(null)
  const [tally, setTally] = useState({ c: 0, n: 0 })

  // pinyin: nghe một từ; chữ Hán: nghe câu ngắn (≤ 8 chữ) nếu cấp đã có câu, không thì nghe từ
  const item = useMemo(() => {
    if (words.status !== 'ok' || bank.status !== 'ok') return null
    const short = bank.data.sentences.filter((s) => s.zh.replace(/[。，！？]/g, '').length <= 8)
    if (mode === 'hanzi' && short.length && Math.random() < 0.5) {
      const s = pick(short)!
      return { id: s.zh, zh: s.zh, pinyin: s.pinyin, vi: s.vi }
    }
    const w = pick(words.data)!
    return { id: w.id, zh: w.hanzi, pinyin: w.pinyin, vi: w.meaningVi }
  }, [words, bank, mode, seed]) // eslint-disable-line react-hooks/exhaustive-deps

  function check() {
    if (!item || result != null || !input.trim()) return
    const ok = mode === 'pinyin' ? samePinyin(input, item.pinyin) : sameHanzi(input, item.zh)
    setResult(ok)
    setTally((x) => ({ c: x.c + (ok ? 1 : 0), n: x.n + 1 }))
    void playFeedback(ok)
    void recordSkill('listening', ok, `dict:${item.id}`)
  }
  function next() {
    setInput('')
    setResult(null)
    setSeed((s) => s + 1)
  }

  return (
    <div className="space-y-3">
      <div className="card flex flex-wrap items-center gap-3">
        <LevelChips value={level} onChange={setLevel} />
        {(['pinyin', 'hanzi'] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => (setMode(m), next())} data-testid={`dict-mode-${m}`} className={`rounded-full px-3 py-1 text-xs font-semibold ${mode === m ? 'bg-brand-500 text-white' : 'bg-brand-50 dark:bg-stone-800'}`}>
            {t.dictMode[m]}
          </button>
        ))}
        <span className="ml-auto">
          <Tally correct={tally.c} total={tally.n} />
        </span>
      </div>
      {item && (
        <div className="card space-y-4" data-testid="dictation">
          <p className="font-semibold">{t.dictQ}</p>
          <ListenBar key={item.id + seed} sound={item.zh} rate={rate} setRate={setRate} />
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (result == null) check()
              else next()
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              readOnly={result != null}
              className={`min-w-0 flex-1 rounded-full border-2 border-brand-200 bg-transparent px-4 py-2 text-lg outline-none focus:border-brand-400 dark:border-stone-700 ${mode === 'hanzi' ? 'font-han' : ''}`}
              placeholder={mode === 'pinyin' ? 'ni3 hao3' : '你好'}
              lang={mode === 'hanzi' ? 'zh-CN' : undefined}
              autoComplete="off"
              autoFocus
              data-testid="dict-input"
            />
            <button type="submit" className="btn-primary" data-testid="dict-check">
              {result == null ? vi.practice.check : vi.practice.next}
            </button>
          </form>
          {mode === 'pinyin' && <p className="text-xs text-stone-500">{t.dictHint}</p>}
          {result != null && (
            <Feedback ok={result}>
              <span>
                <span className="font-han text-lg">{item.zh}</span> <span>{item.pinyin}</span> — {item.vi}
              </span>
            </Feedback>
          )}
        </div>
      )}
    </div>
  )
}
