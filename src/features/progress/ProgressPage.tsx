import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Flame, Snowflake } from 'lucide-react'
import { db } from '../../db/db'
import type { MockTestResult, Skill } from '../../db/types'
import { loadAllWords, loadChars, useLoad } from '../../data/load'
import { vi } from '../../i18n/vi'
import { useHabitStats } from '../../lib/stats'
import { useSettings } from '../../lib/settings'
import { CUMULATIVE_WORDS, forecast } from '../../lib/srs'
import { dayKey, formatDateTimeVi, formatDateVi } from '../../lib/date'
import { BADGES, earnedBadges, useBadgeContext } from '../../lib/badges'
import {
  CHARS_RECOGNIZE_TOTAL,
  CHARS_WRITE_TOTAL,
  CUMULATIVE_GRAMMAR,
  LEVEL_LIST,
  SKILLS,
  charCounts,
  examPercent,
  grammarMasteredByLevel,
  heatLevel,
  heatmap,
  knownWordsByLevel,
  readiness,
  skillAccuracy,
} from '../../lib/progressStats'
import { PageHeader } from '../common/PageHeader'

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

/** Màu phân loại cố định theo kỹ năng (không đổi theo thứ hạng) */
const SKILL_COLOR: Record<Skill, string> = { listening: '#257de0', reading: '#f47230', writing: '#00b894', speaking: '#d28e05' }
const skillName = (s: Skill) => vi.practice.skills[s].name

export function ProgressPage() {
  const t = vi.progress
  const s = useHabitStats()
  const settings = useSettings()
  const db0 = useLiveQuery(async () => {
    const [cards, grammar, stats, tests] = await Promise.all([db.srsCards.toArray(), db.grammarProgress.toArray(), db.skillStats.toArray(), db.mockTests.orderBy('takenAt').toArray()])
    const sessions = await db.sessions.toArray()
    return { cards, grammar, stats, tests, sessions }
  }, [])
  const statics = useLoad(async () => {
    const [words, chars] = await Promise.all([loadAllWords(), loadChars()])
    return { wordHanzi: new Map(words.map((w) => [w.id, w.hanzi])), chars }
  }, [])

  const data = useMemo(() => {
    if (!db0) return null
    const known = knownWordsByLevel(db0.cards)
    const gram = grammarMasteredByLevel(db0.grammar)
    const chars = statics.status === 'ok' ? charCounts(db0.cards, statics.data.wordHanzi, statics.data.chars, db0.stats) : null
    return {
      known,
      gram,
      chars,
      skills: skillAccuracy(db0.stats),
      fc: forecast(db0.cards, Date.now(), 7),
      heat: heatmap(db0.sessions, dayKey()),
      ready: LEVEL_LIST.map((l) => readiness(l, known, gram, db0.tests)),
      tests: db0.tests,
    }
  }, [db0, statics])

  const tiles: [string, string][] = [
    [t.totalMinutes, vi.common.minutes(Math.round(s?.totalMinutes ?? 0))],
    [t.currentStreak, t.days(s?.streak.current ?? 0)],
    [t.longestStreak, t.days(s?.streak.longest ?? 0)],
    [t.xp, `${s?.totalXp ?? 0} XP`],
  ]
  const target = settings.targetLevel

  return (
    <div className="space-y-6">
      <PageHeader title={t.title}>{t.intro}</PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="card">
            <div className="text-sm text-stone-500">{label}</div>
            <div className="mt-1 text-2xl font-bold" data-testid={label === t.currentStreak ? 'progress-streak' : undefined}>
              {value}
            </div>
          </div>
        ))}
      </div>

      {s && (
        <div className="flex flex-wrap items-start gap-3 rounded-2xl bg-sky-50 p-3 text-sm text-sky-900 dark:bg-stone-800 dark:text-sky-100" data-testid="streak-freeze">
          <Snowflake size={18} className="mt-0.5 shrink-0" aria-hidden />
          <div>
            <b>{s.streak.freezePending ? t.freezePending : s.streak.freezeAvailable ? t.freezeAvailable : t.freezeUsed}</b>
            {s.streak.frozenDays.length > 0 && <span> · {t.frozenDays(s.streak.frozenDays.length)}</span>}
            <div className="mt-1 text-sky-800/80 dark:text-sky-200/80">{t.freezeHelp}</div>
          </div>
        </div>
      )}

      {data && (
        <>
          <section className="grid gap-4 md:grid-cols-3" data-testid="readiness">
            {data.ready.map((r) => (
              <div key={r.level} className={`card ${r.level === target ? 'ring-2 ring-brand-300' : ''}`}>
                <div className="text-sm font-semibold text-stone-500">{t.readinessTitle(r.level)}</div>
                <div className="mt-1 text-3xl font-bold" data-testid={`readiness-${r.level}`}>
                  {r.score}%
                </div>
                <Bar value={r.score} />
                <div className="mt-2 text-xs text-stone-500">{t.readinessParts(Math.round(r.words * 100), Math.round(r.grammar * 100), r.exam == null ? null : Math.round(r.exam * 100))}</div>
              </div>
            ))}
            <p className="text-xs text-stone-500 md:col-span-3">{t.readinessFormula}</p>
          </section>

          <section className="card space-y-4">
            <h2 className="font-bold">{t.vocabTitle}</h2>
            {LEVEL_LIST.map((l) => (
              <Meter key={l} label={t.wordsKnown(l)} value={data.known[l]} total={CUMULATIVE_WORDS[l]} testid={`meter-words-${l}`} />
            ))}
            <p className="-mt-2 text-xs text-stone-500">{t.wordsNote}</p>
            <Meter label={t.charsRecognized} value={data.chars?.recognized ?? 0} total={CHARS_RECOGNIZE_TOTAL} loading={!data.chars} />
            <Meter label={t.charsWritten} value={data.chars?.written ?? 0} total={CHARS_WRITE_TOTAL} loading={!data.chars} />
            <Meter label={t.grammarMastered} value={data.gram[3]} total={CUMULATIVE_GRAMMAR[3]} testid="meter-grammar" />
          </section>

          <section className="card">
            <h2 className="mb-3 font-bold">{t.skillsTitle}</h2>
            <div className="grid gap-3 sm:grid-cols-2" data-testid="skill-accuracy">
              {SKILLS.map((k) => {
                const v = data.skills[k]
                return (
                  <div key={k}>
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold">{skillName(k)}</span>
                      <span className="text-stone-500">{v.total ? `${pct(v.correct, v.total)}% · ${t.skillLine(v.correct, v.total)}` : t.noSkillData}</span>
                    </div>
                    <Bar value={pct(v.correct, v.total)} />
                  </div>
                )
              })}
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <Heatmap cols={data.heat} goal={settings.dailyMinutes} />
            <Forecast fc={data.fc} />
          </div>

          <ExamChart tests={data.tests} />
        </>
      )}

      <Badges />
    </div>
  )
}

function Bar({ value }: { value: number }) {
  return (
    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-brand-100 dark:bg-stone-700" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-lilac-500 transition-all" style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  )
}

function Meter({ label, value, total, testid, loading }: { label: string; value: number; total: number; testid?: string; loading?: boolean }) {
  return (
    <div data-testid={testid}>
      <div className="flex justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-stone-500">{loading ? vi.common.loading : `${value}/${total} · ${pct(value, total)}%`}</span>
      </div>
      <Bar value={pct(value, total)} />
    </div>
  )
}

const HEAT_CLASS = ['bg-stone-100 dark:bg-stone-800', 'bg-brand-100 dark:bg-brand-900', 'bg-brand-200 dark:bg-brand-700', 'bg-brand-400 dark:bg-brand-500', 'bg-brand-600 dark:bg-brand-300']
const WEEKDAYS = ['T2', '', 'T4', '', 'T6', '', 'CN']

function Heatmap({ cols, goal }: { cols: ReturnType<typeof heatmap>; goal: number }) {
  const t = vi.progress
  return (
    <section className="card" data-testid="heatmap">
      <h2 className="mb-3 font-bold">{t.heatTitle}</h2>
      <div className="flex gap-[3px] overflow-x-auto pb-1">
        <div className="mr-1 grid grid-rows-7 gap-[3px] text-[10px] leading-3 text-stone-400">
          {WEEKDAYS.map((d, i) => (
            <span key={i} className="h-3">
              {d}
            </span>
          ))}
        </div>
        {cols.map((col, i) => (
          <div key={i} className="grid grid-rows-7 gap-[3px]">
            {col.map((c) => (
              <span
                key={c.day}
                className={`h-3 w-3 rounded-[3px] ${c.future ? 'opacity-0' : HEAT_CLASS[heatLevel(c.minutes, goal)]}`}
                title={c.future ? undefined : t.heatCell(formatDateVi(c.day), Math.round(c.minutes))}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1 text-xs text-stone-500">
        <span>{t.less}</span>
        {HEAT_CLASS.map((c) => (
          <span key={c} className={`h-3 w-3 rounded-[3px] ${c}`} />
        ))}
        <span>{t.more}</span>
        <span className="ml-2">{t.heatLegend(goal)}</span>
      </div>
    </section>
  )
}

function Forecast({ fc }: { fc: { day: string; count: number }[] }) {
  const t = vi.progress
  const max = Math.max(1, ...fc.map((f) => f.count))
  return (
    <section className="card" data-testid="forecast">
      <h2 className="mb-3 font-bold">{t.forecastTitle}</h2>
      <div className="flex h-32 items-end gap-2">
        {fc.map((f, i) => (
          <div key={f.day} className="flex flex-1 flex-col items-center gap-1" title={`${formatDateVi(f.day)}: ${f.count}`}>
            <span className="text-xs font-semibold">{f.count}</span>
            <div className="w-full max-w-10 rounded-t bg-lilac-400 dark:bg-lilac-500" style={{ height: `${Math.max(2, (f.count / max) * 80)}px` }} />
            <span className="text-[11px] text-stone-500">{i === 0 ? t.forecastToday : formatDateVi(f.day).slice(0, 5)}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-stone-500">{t.forecastNote}</p>
    </section>
  )
}

/** Điểm từng phần (%) qua các lần thi thử — một trục, mỗi kỹ năng một đường */
function ExamChart({ tests }: { tests: MockTestResult[] }) {
  const t = vi.progress
  const [hover, setHover] = useState<number | null>(null)
  const list = tests.slice(-12)
  const W = 640
  const H = 220
  const pad = { l: 36, r: 16, t: 12, b: 28 }
  const x = (i: number) => pad.l + (list.length <= 1 ? (W - pad.l - pad.r) / 2 : (i / (list.length - 1)) * (W - pad.l - pad.r))
  const y = (p: number) => pad.t + (1 - p / 100) * (H - pad.t - pad.b)
  const skills = SKILLS.filter((k) => list.some((r) => r.sectionScores[k]))
  const val = (r: MockTestResult, k: Skill) => {
    const v = r.sectionScores[k]
    return v && v.total ? Math.round((v.correct / v.total) * 100) : null
  }
  return (
    <section className="card" data-testid="exam-chart">
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <h2 className="font-bold">{t.examTitle}</h2>
        {skills.length > 0 && (
          <ul className="ml-auto flex flex-wrap gap-3 text-xs" aria-label="Chú thích">
            {skills.map((k) => (
              <li key={k} className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: SKILL_COLOR[k] }} />
                {skillName(k)}
              </li>
            ))}
          </ul>
        )}
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-stone-500">
          {t.noExam}{' '}
          <Link to="/thi-thu" className="font-semibold text-brand-600 underline">
            {vi.nav.mockTest}
          </Link>
        </p>
      ) : (
        <>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t.examTitle} onMouseLeave={() => setHover(null)}>
            {[0, 25, 50, 75, 100].map((g) => (
              <g key={g}>
                <line x1={pad.l} x2={W - pad.r} y1={y(g)} y2={y(g)} className="stroke-stone-200 dark:stroke-stone-700" strokeWidth={1} />
                <text x={pad.l - 6} y={y(g) + 4} textAnchor="end" className="fill-stone-400 text-[10px]">
                  {g}%
                </text>
              </g>
            ))}
            {hover != null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} className="stroke-stone-300 dark:stroke-stone-600" strokeWidth={1} />}
            {skills.map((k) => {
              const pts = list.map((r, i) => [i, val(r, k)] as const).filter((p): p is readonly [number, number] => p[1] != null)
              return (
                <g key={k}>
                  {pts.length > 1 && <polyline points={pts.map(([i, v]) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={SKILL_COLOR[k]} strokeWidth={2} strokeLinejoin="round" />}
                  {pts.map(([i, v]) => (
                    <circle key={i} cx={x(i)} cy={y(v)} r={4} fill={SKILL_COLOR[k]} className="stroke-white dark:stroke-stone-900" strokeWidth={2} />
                  ))}
                </g>
              )
            })}
            {list.map((r, i) => (
              <g key={r.id ?? i}>
                <text x={x(i)} y={H - 8} textAnchor="middle" className="fill-stone-400 text-[10px]">
                  {formatDateVi(dayKey(r.takenAt)).slice(0, 5)}
                </text>
                <rect x={x(i) - 20} y={pad.t} width={40} height={H - pad.t - pad.b} fill="transparent" onMouseEnter={() => setHover(i)} />
              </g>
            ))}
          </svg>
          <p className="min-h-5 text-xs text-stone-600 dark:text-stone-300" aria-live="polite">
            {hover != null &&
              `HSK ${list[hover].level} · ${formatDateTimeVi(list[hover].takenAt)} · ${skills
                .map((k) => `${skillName(k)} ${val(list[hover], k) ?? '—'}%`)
                .join(' · ')} · Tổng ${examPercent(list[hover])}%`}
          </p>
        </>
      )}
    </section>
  )
}

function Badges() {
  const t = vi.progress
  const ctx = useBadgeContext()
  if (!ctx) return null
  const earned = new Set(earnedBadges(ctx).map((b) => b.id))
  return (
    <section className="card" data-testid="badges">
      <div className="mb-3 flex items-center gap-2">
        <Flame size={18} className="text-brand-500" aria-hidden />
        <h2 className="font-bold">{t.badgesTitle}</h2>
        <span className="ml-auto text-sm text-stone-500">{t.badgesCount(earned.size, BADGES.length)}</span>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {BADGES.map((b) => {
          const on = earned.has(b.id)
          return (
            <li key={b.id} className={`flex items-start gap-3 rounded-2xl border-2 p-3 ${on ? 'border-brand-200 bg-brand-50 dark:border-brand-800 dark:bg-stone-800' : 'border-stone-100 opacity-60 grayscale dark:border-stone-800'}`} data-testid={`badge-${b.id}`} data-earned={on}>
              <span className="text-2xl" aria-hidden>
                {b.icon}
              </span>
              <div>
                <div className="font-semibold">{b.title}</div>
                <div className="text-xs text-stone-500">{on ? b.desc : `${t.badgeLocked} · ${b.desc}`}</div>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
