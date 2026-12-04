import type { PitchPoint } from '../../lib/recorder'
import { levelToY, templateLines, toPath, userLines } from '../../lib/toneShape'
import { vi } from '../../i18n/vi'

const W = 320
const H = 140

/** Đồ thị: hình dạng chuẩn của thanh (nét đứt tím) và đường cao độ giọng người học (hồng) */
export function ToneGraph({ tones, points, labels }: { tones: number[]; points: PitchPoint[]; labels?: string[] }) {
  const model = templateLines(tones, W, H)
  const mine = userLines(points, W, H)
  const t = vi.lesson.speak
  return (
    <figure className="w-full max-w-md">
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full rounded-2xl bg-white dark:bg-stone-900" role="img" aria-label={t.graphTitle} data-testid="tone-graph">
        {[1, 2, 3, 4, 5].map((lv) => (
          <g key={lv}>
            <line x1="0" x2={W} y1={levelToY(lv, H)} y2={levelToY(lv, H)} stroke="currentColor" className="text-brand-100 dark:text-stone-800" strokeWidth="1" />
            <text x="3" y={levelToY(lv, H) - 2} fontSize="8" className="fill-stone-300 dark:fill-stone-600">
              {lv}
            </text>
          </g>
        ))}
        {model.map((l, i) => (
          <path key={`m${i}`} d={toPath(l)} fill="none" stroke="#a78bfa" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 11" opacity="0.9" />
        ))}
        {mine.map((l, i) => (
          <path key={`u${i}`} d={toPath(l)} fill="none" stroke="#ee4f92" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {labels &&
          model.map((l, i) =>
            labels[i] ? (
              <text key={`t${i}`} x={(l[0][0] + l[l.length - 1][0]) / 2} y={H + 13} textAnchor="middle" fontSize="12" className="fill-stone-500">
                {labels[i]}
              </text>
            ) : null,
          )}
      </svg>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
        <span className="flex items-center gap-1">
          <span className="inline-block h-1.5 w-5 rounded-full bg-lilac-400" /> {t.graphLegendModel}
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-1.5 w-5 rounded-full bg-brand-500" /> {t.graphLegendYou}
        </span>
        <span className="w-full">{t.graphNote}</span>
      </figcaption>
    </figure>
  )
}
