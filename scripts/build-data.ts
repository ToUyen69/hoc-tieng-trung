// Tạo dữ liệu từ vựng, chữ Hán, nét chữ cho app.
// Chạy: node scripts/fetch-data.ts (lần đầu) rồi node scripts/build-data.ts
// Kết quả: public/data/*.json, public/data/strokes/*.json và báo cáo data/report.md
import { readFile, writeFile, mkdir, rm, copyFile, access, readdir } from 'node:fs/promises'
import { pinyin as pinyinPro } from 'pinyin-pro'
import path from 'node:path'
import type { Char, DataIndex, HskLevel, Word } from '../src/data/types.ts'

const RAW = 'data/raw'
const CURATED = 'data/curated'
const OUT = 'public/data'
const EXPECTED = { 1: 300, 2: 200, 3: 500 } as const
const EXPECTED_CUMULATIVE = { 1: 300, 2: 500, 3: 1000 } as const
const EXPECTED_CHARS = 655
const EXPECTED_WRITE = 250

const problems: string[] = [] // lỗi làm build thất bại
const notes: string[] = [] // mục cần rà lại (không làm thất bại)

// ---------- Đọc nguồn ----------
const tsv = async (f: string) =>
  (await readFile(f, 'utf8'))
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.startsWith('#'))
    .map((l) => l.split('\t'))

const entries = (await tsv(`${RAW}/hsk30/syllabus2025_entries.tsv`))
  .slice(1)
  .map(([index, level, also, entry, word, py, pos]) => ({ index: +index, level: +level, also, entry, word, pinyin: py, pos }))
  .filter((e) => e.level <= 3)

const recogChars = (await tsv(`${RAW}/hsk30/syllabus2025_chars.tsv`)).slice(1).filter((r) => +r[1] <= 3)
const writeChars = new Map((await tsv(`${RAW}/hsk30/syllabus2025_writing_chars.tsv`)).slice(1).filter((r) => +r[1] <= 3).map((r) => [r[0], +r[1]]))

// Nghĩa tiếng Việt (biên soạn)
const meanings = new Map<number, { word: string; vi: string; flag: string; note: string }>()
for (const lv of [1, 2, 3]) {
  for (const [idx, word, vi, flag = '', note = ''] of await tsv(`${CURATED}/meanings-hsk${lv}.tsv`)) {
    meanings.set(+idx, { word, vi: vi?.trim() ?? '', flag: flag.trim(), note: note.trim() })
  }
}

// Âm Hán Việt (biên soạn)
const hanViet = new Map<string, { def: string; byPinyin: Map<string, string> }>()
for (const [ch, def, alts = ''] of await tsv(`${CURATED}/hanviet.tsv`)) {
  const byPinyin = new Map(
    alts
      .split(',')
      .filter(Boolean)
      .map((a) => a.split('=').map((s) => s.trim()) as [string, string]),
  )
  hanViet.set(ch, { def: def.trim(), byPinyin })
}

// Unihan: âm Hán Việt tham khảo + chữ phồn thể
const fromU = (u: string) => String.fromCodePoint(parseInt(u.slice(2), 16))
const unihanViet = new Map<string, string[]>()
for (const l of (await readFile(`${RAW}/unihan/Unihan_Readings.txt`, 'utf8')).split('\n')) {
  const m = l.match(/^(U\+\w+)\tkVietnamese\t(.*)$/)
  if (m) unihanViet.set(fromU(m[1]), m[2].trim().split(/\s+/))
}
const traditional = new Map<string, string[]>()
for (const l of (await readFile(`${RAW}/unihan/Unihan_Variants.txt`, 'utf8')).split('\n')) {
  const m = l.match(/^(U\+\w+)\tkTraditionalVariant\t(.*)$/)
  if (m) traditional.set(fromU(m[1]), m[2].trim().split(/\s+/).map(fromU))
}

// Make Me a Hanzi: bộ thủ, cấu tạo
interface Mmah { character: string; definition?: string; pinyin?: string[]; decomposition?: string; radical?: string }
const mmah = new Map<string, Mmah>()
for (const l of (await readFile(`${RAW}/makemeahanzi/dictionary.txt`, 'utf8')).split('\n')) {
  if (!l.trim()) continue
  const d = JSON.parse(l) as Mmah
  mmah.set(d.character, d)
}

// CC-CEDICT: nghĩa tiếng Anh đối chiếu
const cedict = new Map<string, { py: string; defs: string[] }[]>()
for (const l of (await readFile(`${RAW}/cedict/cedict_ts.u8`, 'utf8')).split('\n')) {
  const m = l.match(/^(\S+) (\S+) \[([^\]]+)\] \/(.*)\/\s*$/)
  if (!m) continue
  const list = cedict.get(m[2]) ?? []
  list.push({ py: m[3], defs: m[4].split('/') })
  cedict.set(m[2], list)
}

// ---------- Pinyin ----------
const TONE_MARKS: Record<string, [string, number]> = {}
for (const [base, marks] of Object.entries({ a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' }))
  [...marks].forEach((m, i) => (TONE_MARKS[m] = [base, i + 1]))

/** "xué" → "xue2", thanh nhẹ → 5 */
function toNumbered(syl: string): string {
  let tone = 5
  let out = ''
  for (const ch of syl.toLowerCase()) {
    const t = TONE_MARKS[ch]
    if (t) {
      out += t[0]
      tone = t[1]
    } else out += ch
  }
  return out.replace(/ü/g, 'v') + tone
}
const toneless = (s: string) => toNumbered(s).replace(/\d/g, '')

const SYLLABLE = /(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?[aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+(?:ng(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])|n(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])|r(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]))?/gi

/** Tách pinyin của đề cương thành từng âm tiết khớp với từng chữ */
function syllablesFor(word: string, py: string): string[] | null {
  const chars = [...word]
  const parts = py
    .split('/')[0]
    .split(/[\s\-’']+/)
    .flatMap((p) => p.match(SYLLABLE) ?? [])
  if (parts.length === chars.length) return parts.map((p) => p.toLowerCase())
  // nhi hóa: 哪儿 nǎr, 一点儿 yìdiǎnr
  if (chars.at(-1) === '儿' && parts.length === chars.length - 1 && /r$/i.test(py.trim())) {
    return [...parts.map((p) => p.replace(/r$/i, '')), 'r'].map((p) => p.toLowerCase())
  }
  return null
}

function hvFor(ch: string, syl: string): string | null {
  const hv = hanViet.get(ch)
  if (!hv) return null
  return hv.byPinyin.get(syl) ?? hv.def
}

// ---------- Từ loại ----------
const POS: Record<string, string> = {
  名: 'danh từ', 动: 'động từ', 形: 'tính từ', 副: 'phó từ', 数: 'số từ', 量: 'lượng từ', 代: 'đại từ',
  介: 'giới từ', 连: 'liên từ', 助: 'trợ từ', 叹: 'thán từ', 后缀: 'hậu tố', 前缀: 'tiền tố', 数量: 'số lượng từ',
  拟声: 'từ tượng thanh',
}
function mapPos(raw: string, word: string): string[] {
  if (!raw.trim()) return ['cụm từ']
  const tags = raw.replace(/[（）()]/g, '、').split('、').map((s) => s.trim()).filter(Boolean)
  const out: string[] = []
  for (const t of tags) {
    const v = POS[t]
    if (!v) notes.push(`Từ loại chưa biết "${t}" ở ${word}`)
    else if (!out.includes(v)) out.push(v)
  }
  return out
}

// ---------- Nghĩa tiếng Anh ----------
function englishFor(word: string, syls: string[] | null): string | null {
  const clean = (defs: string[]) => defs.filter((d) => d && !/^(CL:|variant of|old variant|see |also written|erhua variant|used in )/i.test(d))
  const list = (cedict.get(word) ?? cedict.get(word.replace(/儿$/, '')) ?? []).map((e) => ({ ...e, defs: clean(e.defs) })).filter((e) => e.defs.length)
  if (!list.length) return null
  const sy = syls?.filter((s) => s !== 'r') ?? []
  const exact = sy.map(toNumbered).join(' ')
  const loose = sy.map(toneless).join(' ')
  const norm = (py: string) => py.toLowerCase().replace(/u:/g, 'v')
  const lower = list.filter((e) => !/^[A-Z]/.test(e.py))
  const pick =
    lower.find((e) => norm(e.py) === exact) ??
    lower.find((e) => norm(e.py).replace(/\d/g, '') === loose) ??
    lower[0] ??
    list[0]
  return pick.defs.slice(0, 3).join('; ')
}

// Nghĩa Anh ghi đè (khi CEDICT chọn sai nghĩa cho cách dùng trong đề cương)
const enOverrides = new Map<number, { word: string; en: string }>()
for (const line of (await readFile(path.join(CURATED, 'english-overrides.tsv'), 'utf8')).split(/\r?\n/)) {
  if (!line.trim() || line.startsWith('#')) continue
  const [idx, word, en] = line.split('\t')
  enOverrides.set(Number(idx), { word, en })
}

function enOverrideFor(index: number, word: string): string | null {
  const o = enOverrides.get(index)
  if (!o) return null
  if (o.word !== word) problems.push(`english-overrides lệch từ ở #${index}: ${o.word} ≠ ${word}`)
  return o.en
}

// ---------- Từ vựng ----------
const slug = (py: string) =>
  toNumbered(py.split('/')[0].replace(/[\s\-’']+/g, ''))
    .replace(/\d/g, '')
    .replace(/[^a-z]/g, '')
const usedIds = new Set<string>()
const words: Word[] = []
for (const e of entries) {
  const level = e.level as HskLevel
  let id = `hsk${level}-${slug(e.pinyin) || e.index}`
  for (let n = 2; usedIds.has(id); n++) id = `hsk${level}-${slug(e.pinyin)}-${n}`
  usedIds.add(id)

  const m = meanings.get(e.index)
  if (!m) problems.push(`Thiếu nghĩa tiếng Việt: #${e.index} ${e.word}`)
  else if (m.word !== e.word) problems.push(`Lệch từ ở #${e.index}: đề cương ${e.word}, file nghĩa ${m.word}`)

  const syls = syllablesFor(e.word, e.pinyin)
  if (!syls) problems.push(`Không tách được pinyin: #${e.index} ${e.word} ${e.pinyin}`)
  const hv = [...e.word].map((ch, i) => hvFor(ch, syls?.[i] ?? ''))
  if (hv.some((x) => !x)) problems.push(`Thiếu âm Hán Việt: #${e.index} ${e.word}`)

  const flag = m?.flag === 'f' ? 'familiar' : m?.flag === 't' ? 'trap' : undefined
  words.push({
    id,
    hanzi: e.word,
    pinyin: e.pinyin.split('/')[0],
    level,
    syllabusIndex: e.index,
    alsoLevels: e.also ? e.also.split(/[,、]/).map(Number).filter(Boolean) : [],
    pos: mapPos(e.pos, e.word),
    meaningVi: m?.vi ?? '',
    meaningEn: enOverrideFor(e.index, e.word) ?? englishFor(e.word, syls) ?? englishFor(e.word.replace(/儿$/, ''), syls?.slice(0, -1) ?? null),
    hanViet: hv.map((x) => x ?? ''),
    ...(flag ? { hanVietNote: flag } : {}),
    ...(m?.note ? { hanVietExplain: m.note } : {}),
    examples: [],
    lessonId: null,
  })
}
for (const idx of meanings.keys()) if (!entries.some((e) => e.index === idx)) problems.push(`File nghĩa có mục thừa #${idx}`)

// ---------- Chữ Hán ----------
const charPinyin = new Map<string, Set<string>>()
const charWords = new Map<string, string[]>()
for (const w of words) {
  const syls = syllablesFor(w.hanzi, w.pinyin) ?? []
  ;[...w.hanzi].forEach((ch, i) => {
    const s = syls[i]
    if (s && s !== 'r') (charPinyin.get(ch) ?? charPinyin.set(ch, new Set()).get(ch)!).add(s)
    const list = charWords.get(ch) ?? charWords.set(ch, []).get(ch)!
    if (!list.includes(w.id)) list.push(w.id)
  })
}

const STROKES_SRC = 'node_modules/hanzi-writer-data'
await rm(`${OUT}/strokes`, { recursive: true, force: true })
await mkdir(`${OUT}/strokes`, { recursive: true })
const IDS = /[⿰-⿻？]/g
const chars: Char[] = []
for (const [ch, lv] of recogChars) {
  const d = mmah.get(ch)
  const hv = hanViet.get(ch)
  if (!hv) problems.push(`Thiếu âm Hán Việt cho chữ ${ch}`)
  const unihan = new Set([...(unihanViet.get(ch) ?? []), ...(traditional.get(ch) ?? []).flatMap((t) => unihanViet.get(t) ?? [])])
  const norm = (s: string) => s.normalize('NFC').replace(/òa/g, 'oà').replace(/óa/g, 'oá').replace(/ỏa/g, 'oả').replace(/õa/g, 'oã').replace(/ọa/g, 'oạ').replace(/ùy/g, 'uỳ').replace(/úy/g, 'uý').replace(/ủy/g, 'uỷ').replace(/ũy/g, 'uỹ').replace(/ụy/g, 'uỵ')
  const unihanNorm = new Set([...unihan].map((u) => norm(u).replace(/y$/, 'i').replace(/ỳ/, 'ì').replace(/ý/, 'í').replace(/ỷ/, 'ỉ').replace(/ỹ/, 'ĩ').replace(/ỵ/, 'ị')))
  const mine = hv ? norm(hv.def).replace(/y$/, 'i').replace(/ỳ/, 'ì').replace(/ý/, 'í').replace(/ỷ/, 'ỉ').replace(/ỹ/, 'ĩ').replace(/ỵ/, 'ị') : ''
  if (hv && unihan.size && !unihanNorm.has(mine)) notes.push(`Hán Việt ${ch} = "${hv.def}", Unihan ghi: ${[...unihan].join(', ')}`)

  const strokeFile = path.join(STROKES_SRC, `${ch}.json`)
  let strokeCount = 0
  try {
    await access(strokeFile)
    const data = JSON.parse(await readFile(strokeFile, 'utf8')) as { strokes: string[] }
    strokeCount = data.strokes.length
    await copyFile(strokeFile, `${OUT}/strokes/${ch.codePointAt(0)!.toString(16)}.json`)
  } catch {
    problems.push(`Thiếu dữ liệu nét chữ cho ${ch}`)
  }

  const trad = (traditional.get(ch) ?? []).filter((t) => t !== ch)
  const wl = writeChars.get(ch)
  chars.push({
    char: ch,
    level: +lv as HskLevel,
    writeLevel: wl === 1 ? 2 : wl === 3 ? 3 : null,
    pinyin: [...(charPinyin.get(ch) ?? new Set(d?.pinyin ?? []))],
    hanViet: hv ? [hv.def, ...[...hv.byPinyin.values()].filter((v) => v !== hv.def)] : [],
    traditional: trad.length ? trad.join('') : null,
    radical: d?.radical ?? null,
    decomposition: d?.decomposition ?? null,
    components: d?.decomposition ? [...new Set([...d.decomposition.replace(IDS, '')].filter((c) => c !== ch))] : [],
    strokeCount,
    meaningEn: d?.definition ?? null,
    words: charWords.get(ch) ?? [],
  })
}
const wordChars = new Set(words.flatMap((w) => [...w.hanzi]))
for (const c of wordChars) if (!chars.some((x) => x.char === c)) problems.push(`Chữ ${c} có trong từ nhưng không có trong danh sách chữ nhận biết`)

// ---------- Kiểm tra số lượng ----------
const counts = { 1: 0, 2: 0, 3: 0 } as Record<HskLevel, number>
for (const w of words) counts[w.level]++
const cumulative = { 1: counts[1], 2: counts[1] + counts[2], 3: counts[1] + counts[2] + counts[3] } as Record<HskLevel, number>
for (const lv of [1, 2, 3] as HskLevel[]) {
  if (counts[lv] !== EXPECTED[lv]) problems.push(`HSK ${lv}: có ${counts[lv]} từ, cần ${EXPECTED[lv]}`)
  if (cumulative[lv] !== EXPECTED_CUMULATIVE[lv]) problems.push(`Tích lũy HSK ${lv}: ${cumulative[lv]}, cần ${EXPECTED_CUMULATIVE[lv]}`)
}
if (chars.length !== EXPECTED_CHARS) problems.push(`Có ${chars.length} chữ nhận biết, cần ${EXPECTED_CHARS}`)
const writeCount = chars.filter((c) => c.writeLevel).length
if (writeCount !== EXPECTED_WRITE) problems.push(`Có ${writeCount} chữ viết tay, cần ${EXPECTED_WRITE}`)

const pct = (n: number, d: number) => `${((n / d) * 100).toFixed(1)}%`
const total = words.length
const cov = {
  pinyin: words.filter((w) => w.pinyin).length,
  vi: words.filter((w) => w.meaningVi).length,
  hv: words.filter((w) => w.hanViet.every(Boolean)).length,
  en: words.filter((w) => w.meaningEn).length,
  familiar: words.filter((w) => w.hanVietNote === 'familiar').length,
  trap: words.filter((w) => w.hanVietNote === 'trap').length,
}
for (const w of words) if (!w.meaningEn) notes.push(`Không có trong CC-CEDICT: ${w.hanzi} (${w.pinyin})`)
for (const c of chars) if (!c.radical) notes.push(`Make Me a Hanzi thiếu bộ thủ cho ${c.char}`)

// ---------- Ghi file ----------
await mkdir(OUT, { recursive: true })
for (const lv of [1, 2, 3] as HskLevel[])
  await writeFile(`${OUT}/words-hsk${lv}.json`, JSON.stringify(words.filter((w) => w.level === lv)))
await writeFile(`${OUT}/chars.json`, JSON.stringify(chars))

// ---------- Âm tiết pinyin → chữ để phát âm bằng TTS (bài Nhập môn, bảng pinyin) ----------
// Mỗi âm tiết có thanh (vd "ma3") chọn một chữ mà cách đọc mặc định đúng âm đó, ưu tiên chữ HSK và chữ thông dụng.
const hskCharSet = new Set(recogChars.map((r) => r[0]))
const freq = new Map<string, number>()
for (const [simp] of cedict) if ([...simp].length > 1) for (const ch of new Set(simp)) freq.set(ch, (freq.get(ch) ?? 0) + 1)
const normPy = (py: string) => py.toLowerCase().replace(/u:/g, 'v')
const sylCands = new Map<string, Set<string>>()
for (const [simp, list] of cedict) {
  if ([...simp].length !== 1 || !/[一-鿿]/.test(simp)) continue
  for (const e of list) {
    if (/^[A-Z]/.test(e.py)) continue
    const key = normPy(e.py)
    if (!/^[a-z]+[1-4]$/.test(key)) continue
    ;(sylCands.get(key) ?? sylCands.set(key, new Set()).get(key)!).add(simp)
  }
}
const SYL_OVERRIDES = Object.fromEntries(
  (await readFile(path.join(CURATED, 'syllable-overrides.tsv'), 'utf8'))
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.startsWith('#'))
    .map((l) => l.split('\t').slice(0, 2)),
) as Record<string, string>
const syllables: Record<string, string> = {}
for (const [key, set] of [...sylCands].sort()) {
  if (SYL_OVERRIDES[key]) {
    syllables[key] = SYL_OVERRIDES[key]
    continue
  }
  let best: string | null = null
  let bestScore = -1
  for (const ch of set) {
    const def = normPy(toNumbered(pinyinPro(ch, { toneType: 'symbol' }).trim()))
    if (def !== key) continue // TTS đọc chữ đứng một mình theo âm mặc định
    const score = (hskCharSet.has(ch) ? 1e6 : 0) + (freq.get(ch) ?? 0)
    if (score > bestScore) [best, bestScore] = [ch, score]
  }
  if (best && bestScore >= 5) syllables[key] = best
}
await writeFile(`${OUT}/syllables.json`, JSON.stringify(syllables))

// Nét chữ cho các chữ ngoài HSK dùng trong bài học (vd chữ minh họa nét cơ bản, bộ thủ)
const contentChars = new Set<string>()
for (const f of await readdirRec('src/content')) if (f.endsWith('.json')) for (const m of (await readFile(f, 'utf8')).matchAll(/[⺀-⿟一-鿿]/gu)) contentChars.add(m[0])
let extraStrokes = 0
for (const ch of contentChars) {
  if (hskCharSet.has(ch)) continue
  try {
    await copyFile(path.join(STROKES_SRC, `${ch}.json`), `${OUT}/strokes/${ch.codePointAt(0)!.toString(16)}.json`)
    extraStrokes++
  } catch {
    /* không có dữ liệu nét: chữ chỉ để hiển thị */
  }
}

async function readdirRec(dir: string): Promise<string[]> {
  const out: string[] = []
  for (const ent of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) out.push(...(await readdirRec(p)))
    else out.push(p)
  }
  return out
}

const index: DataIndex = {
  builtAt: new Date().toISOString(),
  standard: 'hsk-syllabus-2025',
  counts: { words: counts, cumulative, chars: chars.length, writeChars: writeCount },
}
await writeFile(`${OUT}/index.json`, JSON.stringify(index, null, 2))

const report = `# Báo cáo dữ liệu (tạo bởi scripts/build-data.ts)

Thời điểm: ${index.builtAt} · Chuẩn: đề cương HSK 2025

## Số lượng

| Cấp | Từ mới | Tích lũy | Cần |
| --- | --- | --- | --- |
${([1, 2, 3] as HskLevel[]).map((lv) => `| HSK ${lv} | ${counts[lv]} | ${cumulative[lv]} | ${EXPECTED_CUMULATIVE[lv]} |`).join('\n')}

- Chữ nhận biết: ${chars.length} / ${EXPECTED_CHARS}
- Chữ phải viết tay: ${writeCount} / ${EXPECTED_WRITE} (HSK 2: ${chars.filter((c) => c.writeLevel === 2).length}, HSK 3: ${chars.filter((c) => c.writeLevel === 3).length})
- Dữ liệu nét chữ: ${chars.filter((c) => c.strokeCount > 0).length} / ${chars.length} (thêm ${extraStrokes} chữ dùng trong bài học)
- Âm tiết pinyin có chữ để phát âm: ${Object.keys(syllables).length}

## Độ phủ (${total} từ)

| Trường | Số từ | Tỉ lệ |
| --- | --- | --- |
| Pinyin | ${cov.pinyin} | ${pct(cov.pinyin, total)} |
| Nghĩa tiếng Việt | ${cov.vi} | ${pct(cov.vi, total)} |
| Âm Hán Việt | ${cov.hv} | ${pct(cov.hv, total)} |
| Nghĩa tiếng Anh (CC-CEDICT) | ${cov.en} | ${pct(cov.en, total)} |
| Nhãn "Từ Hán Việt quen thuộc" | ${cov.familiar} | ${pct(cov.familiar, total)} |
| Nhãn "Bẫy Hán Việt" | ${cov.trap} | ${pct(cov.trap, total)} |
| Câu ví dụ | 0 | 0% — biên soạn ở Mốc 4 và 8 cùng bài học |

## Lỗi (${problems.length})

${problems.length ? problems.map((p) => `- ${p}`).join('\n') : 'Không có.'}

## Mục cần rà lại (${notes.length})

Đây không phải lỗi. Phần lớn là chữ mà Unihan chỉ ghi âm Nôm hoặc thiếu âm Hán Việt, nên âm do mình biên soạn khác Unihan.

${notes.map((n) => `- ${n}`).join('\n')}
`
await writeFile('data/report.md', report)

console.log(`Từ: HSK1 ${counts[1]}, HSK2 ${counts[2]}, HSK3 ${counts[3]} (tích lũy ${cumulative[1]}/${cumulative[2]}/${cumulative[3]})`)
console.log(`Chữ: ${chars.length}, viết tay: ${writeCount}, có nét: ${chars.filter((c) => c.strokeCount > 0).length}`)
console.log(`Độ phủ: pinyin ${pct(cov.pinyin, total)}, nghĩa Việt ${pct(cov.vi, total)}, Hán Việt ${pct(cov.hv, total)}, nghĩa Anh ${pct(cov.en, total)}`)
console.log(`Báo cáo: data/report.md — ${problems.length} lỗi, ${notes.length} mục cần rà lại`)
if (problems.length) {
  console.error('\nLỖI:\n' + problems.map((p) => '  - ' + p).join('\n'))
  process.exit(1)
}
