// Tiện ích pinyin: đổi qua lại giữa dấu thanh (mǎ) và số (ma3), tách âm tiết, so đáp án.

const MARKS: Record<string, string> = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' }
const MARK_TO: Record<string, [string, number]> = {}
for (const [base, m] of Object.entries(MARKS)) [...m].forEach((c, i) => (MARK_TO[c] = [base, i + 1]))

/** "mǎ" → "ma3"; "lǜ" → "lv4"; thanh nhẹ → 5 */
export function toNumbered(syl: string): string {
  let tone = 5
  let out = ''
  for (const ch of syl.normalize('NFC').toLowerCase()) {
    const t = MARK_TO[ch]
    if (t) {
      out += t[0]
      tone = t[1]
    } else out += ch
  }
  out = out.replace(/ü/g, 'v').replace(/u:/g, 'v')
  const m = out.match(/^([a-zv]+)([1-5])$/)
  return m ? out : out + tone
}

/** "ma3" → "mǎ", "lv4" → "lǜ", "ma5"/"ma" → "ma" */
export function toMarked(numbered: string): string {
  const m = numbered.toLowerCase().match(/^([a-zv:]+)([0-5])?$/)
  if (!m) return numbered
  const base = m[1].replace(/v|u:/g, 'ü')
  const tone = Number(m[2] ?? 5)
  if (tone < 1 || tone > 4) return base
  // Quy tắc đặt dấu: a, e luôn nhận dấu; "ou" dấu trên o; còn lại đặt trên nguyên âm cuối
  let idx = base.search(/[ae]/)
  if (idx < 0) idx = base.indexOf('ou')
  if (idx < 0) {
    for (let i = base.length - 1; i >= 0; i--)
      if ('iouü'.includes(base[i])) {
        idx = i
        break
      }
  }
  if (idx < 0) return base
  const v = base[idx]
  return base.slice(0, idx) + MARKS[v][tone - 1] + base.slice(idx + 1)
}

export const isSyllableKey = (s: string) => /^[a-zv]+[1-5]$/.test(s)

const SYL =
  /(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(?:[aeiouüvāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]|u:)+(?:ng|n|r)?(?![aeiouüvāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])[1-5]?|(?:hm|hng|ng|m|n)[1-5]?(?=\s|$)/gi

/** Tách chuỗi pinyin (dấu hoặc số, có/không dấu cách) thành âm tiết dạng số. "Nǐ hǎo" → ["ni3","hao3"] */
export function splitPinyin(text: string): string[] {
  const cleaned = text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’'·\-,.!?，。！？、]/g, ' ')
  const out: string[] = []
  for (const word of cleaned.split(/\s+/).filter(Boolean)) {
    const parts = word.match(SYL) ?? []
    for (const p of parts) out.push(toNumbered(p))
  }
  return out
}

/** Thanh của từng âm tiết, ví dụ "nǐ hǎo" → [3, 3] */
export const tonesOf = (text: string) => splitPinyin(text).map((s) => Number(s.slice(-1)))

/** So đáp án pinyin: không phân biệt dấu cách, hoa thường, dấu hay số; thanh nhẹ có thể bỏ số */
export function samePinyin(a: string, b: string): boolean {
  const norm = (s: string) =>
    splitPinyin(s)
      .map((x) => x.replace(/5$/, ''))
      .join(' ')
  const na = norm(a)
  return na.length > 0 && na === norm(b)
}

/** So đáp án chữ Hán: bỏ khoảng trắng và dấu câu */
export function sameHanzi(a: string, b: string): boolean {
  const norm = (s: string) => s.replace(/[\s，。！？、,.!?：:；;“”"'（）()]/g, '')
  return norm(a).length > 0 && norm(a) === norm(b)
}
