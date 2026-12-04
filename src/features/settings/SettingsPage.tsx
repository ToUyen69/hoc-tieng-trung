import { useEffect, useState, type ReactNode } from 'react'
import { Volume2 } from 'lucide-react'
import { vi } from '../../i18n/vi'
import { updateSettings, useSettings } from '../../lib/settings'
import { loadVoices, speak } from '../../lib/tts'
import type { Settings } from '../../db/types'
import { PageHeader } from '../common/PageHeader'
import { InstallButton } from '../install/InstallButton'
import { StorageSection } from './StorageSection'
import { BackupSection } from './BackupSection'
import { ReminderSection } from './ReminderSection'

export function SettingsPage() {
  const s = useSettings()
  const set = (patch: Partial<Settings>) => void updateSettings(patch)
  const t = vi.settings

  return (
    <>
      <PageHeader title={t.title} />
      <div className="space-y-4">
        <Section title={t.display}>
          <Toggle label={t.showPinyin} checked={s.showPinyin} onChange={(v) => set({ showPinyin: v })} />
          <Toggle label={t.showHanViet} checked={s.showHanViet} onChange={(v) => set({ showHanViet: v })} />
          <Toggle label={t.toneColors} checked={s.toneColors} onChange={(v) => set({ toneColors: v })} />
          <Toggle label={t.sound} checked={s.sound} onChange={(v) => set({ sound: v })} />
          <Row label={t.theme}>
            <Segmented
              value={s.theme}
              options={(['system', 'light', 'dark'] as const).map((k) => [k, t.themeOptions[k]])}
              onChange={(v) => set({ theme: v })}
            />
          </Row>
        </Section>

        <VoiceSection settings={s} />

        <Section title={t.plan}>
          <Row label={t.examDate}>
            <input
              type="date"
              className="rounded-lg border border-stone-300 bg-transparent px-3 py-1.5 dark:border-stone-600"
              value={s.examDate ?? ''}
              onChange={(e) => set({ examDate: e.target.value || null })}
            />
          </Row>
          <Row label={t.targetLevel}>
            <Segmented value={String(s.targetLevel)} options={(['1', '2', '3'] as const).map((k) => [k, `HSK ${k}`])} onChange={(v) => set({ targetLevel: Number(v) as 1 | 2 | 3 })} />
          </Row>
          <Row label={t.dailyMinutes}>
            <NumberInput value={s.dailyMinutes} min={5} max={180} onChange={(v) => set({ dailyMinutes: v })} />
          </Row>
          <Row label={t.newWordsPerDay}>
            <NumberInput value={s.newWordsPerDay} min={0} max={50} onChange={(v) => set({ newWordsPerDay: v })} />
          </Row>
        </Section>

        <ReminderSection />

        <StorageSection />
        <BackupSection />

        <Section title={t.install}>
          <InstallButton />
          <p className="text-sm text-stone-500">{t.sync}</p>
        </Section>
      </div>
    </>
  )
}

function VoiceSection({ settings }: { settings: Settings }) {
  const t = vi.settings
  const [voices, setVoices] = useState<SpeechSynthesisVoice[] | null>(null)
  useEffect(() => {
    void loadVoices().then(setVoices)
  }, [])

  return (
    <Section title={t.voiceSection}>
      {voices && voices.length === 0 ? (
        <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="font-semibold">{t.noVoiceTitle}</div>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            {t.noVoiceSteps.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
        </div>
      ) : (
        <Row label={t.voice}>
          <select
            className="max-w-64 rounded-lg border border-stone-300 bg-transparent px-3 py-1.5 dark:border-stone-600 dark:bg-stone-900"
            value={settings.voiceURI ?? ''}
            onChange={(e) => void updateSettings({ voiceURI: e.target.value || null })}
          >
            <option value="">{t.voiceAuto}</option>
            {voices?.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name}
              </option>
            ))}
          </select>
        </Row>
      )}
      <Row label={t.rate}>
        <Segmented
          value={String(settings.rate)}
          options={[
            ['0.6', '0.6x'],
            ['0.8', '0.8x'],
            ['1', '1x'],
          ]}
          onChange={(v) => void updateSettings({ rate: Number(v) as Settings['rate'] })}
        />
      </Row>
      <div>
        <button type="button" className="btn-secondary" onClick={() => void speak(t.testSentence)}>
          <Volume2 size={18} aria-hidden /> {t.testVoice}
        </button>
        <span className="font-han ml-3 text-stone-500">{t.testSentence}</span>
      </div>
    </Section>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </div>
  )
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3">
      <span className="text-sm font-medium">{label}</span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-6 w-11 rounded-full bg-stone-300 transition-colors peer-checked:bg-brand-500 peer-focus-visible:outline-3 peer-focus-visible:outline-brand-500 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5 dark:bg-stone-600" />
    </label>
  )
}

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-full border-2 border-brand-100 p-0.5 dark:border-stone-600" role="radiogroup">
      {options.map(([k, label]) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          onClick={() => onChange(k)}
          className={`rounded-full px-3 py-1 text-sm ${value === k ? 'bg-brand-500 font-semibold text-white' : 'text-stone-600 dark:text-stone-300'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function NumberInput({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <input
      type="number"
      min={min}
      max={max}
      className="w-24 rounded-lg border border-stone-300 bg-transparent px-3 py-1.5 dark:border-stone-600"
      value={value}
      onChange={(e) => {
        const n = Number(e.target.value)
        if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, Math.round(n))))
      }}
    />
  )
}
