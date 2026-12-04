// Bảng ghép thanh mẫu × vận mẫu theo quy tắc chính tả pinyin

export const INITIALS = ['', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's'] as const

export const FINAL_GROUPS = {
  a: ['a', 'o', 'e', 'i', 'er', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong'],
  i: ['i', 'ia', 'ie', 'iao', 'iou', 'ian', 'in', 'iang', 'ing', 'iong'],
  u: ['u', 'ua', 'uo', 'uai', 'uei', 'uan', 'uen', 'uang', 'ueng'],
  v: ['ü', 'üe', 'üan', 'ün'],
} as const

export type FinalGroup = keyof typeof FINAL_GROUPS

const ZERO: Record<string, string> = {
  i: 'yi', ia: 'ya', ie: 'ye', iao: 'yao', iou: 'you', ian: 'yan', in: 'yin', iang: 'yang', ing: 'ying', iong: 'yong',
  u: 'wu', ua: 'wa', uo: 'wo', uai: 'wai', uei: 'wei', uan: 'wan', uen: 'wen', uang: 'wang', ueng: 'weng',
  ü: 'yu', üe: 'yue', üan: 'yuan', ün: 'yun',
}

/**
 * Cách viết âm tiết (dạng khóa, ü viết là v) từ thanh mẫu + vận mẫu, ví dụ ("j","ü") → "ju", ("l","ü") → "lv".
 * Trả về null với tổ hợp không tồn tại về chính tả (vẫn cần đối chiếu danh sách âm có thật).
 */
export function spell(initial: string, final: string, group: FinalGroup): string | null {
  // Cột "i" của nhóm a dành cho zi ci si zhi chi shi ri; nhóm i dành cho các thanh mẫu khác
  const retroOrDental = ['z', 'c', 's', 'zh', 'ch', 'sh', 'r'].includes(initial)
  if (final === 'i' && group === 'a' && !retroOrDental) return null
  if (final === 'i' && group === 'i' && retroOrDental) return null
  if (!initial) {
    if (final === 'i' && group === 'a') return null
    return (ZERO[final] ?? final).replace(/ü/g, 'v')
  }
  let f = final
  if (f === 'iou') f = 'iu'
  else if (f === 'uei') f = 'ui'
  else if (f === 'uen') f = 'un'
  if (f.startsWith('ü')) {
    if (['j', 'q', 'x'].includes(initial)) f = 'u' + f.slice(1)
    else if (['n', 'l'].includes(initial)) f = 'v' + f.slice(1)
    else return null
  }
  return initial + f
}

/** Nhãn hiển thị: v → ü */
export const displaySyllable = (key: string) => key.replace(/v/g, 'ü')

/** Các thanh (1–4) có trong danh sách âm tiết đọc mẫu */
export function availableTones(base: string, map: Record<string, string>): number[] {
  return [1, 2, 3, 4].filter((t) => map[`${base}${t}`])
}
