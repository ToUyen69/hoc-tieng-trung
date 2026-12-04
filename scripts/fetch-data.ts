// Tải dữ liệu gốc vào data/raw/. Chạy: node scripts/fetch-data.ts
// (Dùng fetch của Node thay cho curl, vì curl trên Windows có thể lỗi kiểm tra chứng chỉ.)
import { mkdir, writeFile, access } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import path from 'node:path'

const RAW = path.resolve('data/raw')
const HSK = 'https://raw.githubusercontent.com/harukicoder/hsk30/main'

const SOURCES: { file: string; url: string; gunzip?: boolean; unzip?: boolean }[] = [
  ...['PROVENANCE.md', 'syllabus2025_chars.tsv', 'syllabus2025_entries.tsv', 'syllabus2025_words.tsv', 'syllabus2025_writing_chars.tsv'].map(
    (f) => ({ file: `hsk30/${f}`, url: `${HSK}/corpus/syllabus2025/${f}` }),
  ),
  { file: 'hsk30/LICENSE', url: `${HSK}/LICENSE` },
  // ofou/hsk: bản sao hệ thống tra cứu đề cương HSK 2025, có danh sách ngữ pháp (语法.csv)
  ...['语法.csv', 'README.md', 'LICENSE'].map((f) => ({ file: `ofou/${f}`, url: `https://raw.githubusercontent.com/ofou/hsk/main/${encodeURIComponent(f)}` })),
  { file: 'hsk30/README.md', url: `${HSK}/README.md` },
  { file: 'cedict/cedict_ts.u8', url: 'https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz', gunzip: true },
  { file: 'cvdict/CVDICT.u8', url: 'https://raw.githubusercontent.com/ph0ngp/CVDICT/main/CVDICT.u8' },
  { file: 'cvdict/README.md', url: 'https://raw.githubusercontent.com/ph0ngp/CVDICT/main/README.md' },
  { file: 'makemeahanzi/dictionary.txt', url: 'https://raw.githubusercontent.com/skishore/makemeahanzi/master/dictionary.txt' },
  { file: 'makemeahanzi/COPYING', url: 'https://raw.githubusercontent.com/skishore/makemeahanzi/master/COPYING' },
  { file: 'makemeahanzi/README.md', url: 'https://raw.githubusercontent.com/skishore/makemeahanzi/master/README.md' },
  { file: 'fonts/NotoSansSC-wght.ttf', url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf' },
  { file: 'fonts/OFL.txt', url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/OFL.txt' },
  { file: 'unihan/Unihan.zip', url: 'https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip', unzip: true },
]

const force = process.argv.includes('--force')

for (const s of SOURCES) {
  const out = path.join(RAW, s.file)
  if (!force && (await exists(out))) {
    console.log('đã có   ', s.file)
    if (s.unzip) extract(out)
    continue
  }
  await mkdir(path.dirname(out), { recursive: true })
  let buf = await download(s.url)
  if (s.gunzip) buf = gunzipSync(buf)
  await writeFile(out, buf)
  if (s.unzip) extract(out)
  console.log('đã tải  ', s.file, `${(buf.length / 1024).toFixed(0)} KB`)
}

function extract(zip: string) {
  // Windows: tar.exe có sẵn đọc được .zip; nơi khác dùng unzip
  if (process.platform === 'win32') execFileSync(path.join(process.env.SystemRoot ?? 'C:/Windows', 'System32', 'tar.exe'), ['-xf', path.basename(zip)], { cwd: path.dirname(zip) })
  else execFileSync('unzip', ['-o', path.basename(zip)], { cwd: path.dirname(zip) })
}

async function download(url: string, tries = 4): Promise<Buffer> {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'hoc-tieng-trung-data-fetch' } })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return Buffer.from(await res.arrayBuffer())
    } catch (e) {
      if (i >= tries) throw new Error(`Không tải được ${url}: ${(e as Error).message}`)
      console.log(`  thử lại (${i}) ${url}`)
      await new Promise((r) => setTimeout(r, 1500 * i))
    }
  }
}

async function exists(p: string) {
  try {
    await access(p)
    return true
  } catch {
    return false
  }
}
