/** Trộn mảng (Fisher–Yates), không sửa mảng gốc */
export function shuffle<T>(arr: readonly T[], rnd: () => number = Math.random): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const pick = <T,>(arr: readonly T[], rnd: () => number = Math.random): T | undefined => arr[Math.floor(rnd() * arr.length)]
