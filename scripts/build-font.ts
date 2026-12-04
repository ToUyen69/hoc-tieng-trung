// Cắt font Noto Sans SC chỉ giữ các chữ Hán (và dấu câu CJK) mà app dùng, để học offline nhẹ.
// Chạy sau build-data: node scripts/build-font.ts
import { readFile, writeFile, readdir, mkdir, copyFile } from 'node:fs/promises'
import path from 'node:path'
import subsetFont from 'subset-font'

const SRC = path.resolve('data/raw/fonts/NotoSansSC-wght.ttf')
const OUT_DIR = path.resolve('src/assets/fonts') // Vite gắn hash + đưa vào precache

const CJK = /[⺀-⿿　-〿㐀-䶿一-鿿豈-﫿＀-￯]/gu

async function walk(dir: string, exts: string[]): Promise<string[]> {
  const out: string[] = []
  for (const ent of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) {
      if (ent.name !== 'strokes') out.push(...(await walk(p, exts)))
    } else if (exts.some((e) => ent.name.endsWith(e))) out.push(p)
  }
  return out
}

const files = [...(await walk('src', ['.ts', '.tsx', '.json'])), ...(await walk('public/data', ['.json']))]
const chars = new Set<string>()
for (const f of files) {
  const text = await readFile(f, 'utf8')
  for (const m of text.matchAll(CJK)) chars.add(m[0])
  // Ký hiệu nét chữ CJK Strokes (U+31C0–U+31EF), dùng trong bài nét cơ bản
  for (const ch of text) if (ch >= '㇀' && ch <= '㇯') chars.add(ch)
}
// Dấu câu thường dùng trong hội thoại / truyện, phòng khi nội dung về sau cần
for (const c of '，。！？、：；“”‘’（）《》…—·「」') chars.add(c)

const text = [...chars].sort().join('')
const ttf = await readFile(SRC)
const woff2 = await subsetFont(ttf, text, { targetFormat: 'woff2', variationAxes: { wght: { min: 400, max: 700 } } })

await mkdir(OUT_DIR, { recursive: true })
await writeFile(path.join(OUT_DIR, 'noto-sans-sc-subset.woff2'), woff2)
await copyFile('data/raw/fonts/OFL.txt', path.join(OUT_DIR, 'NotoSansSC-OFL.txt'))
console.log(`Font: ${chars.size} ký tự, ${(woff2.length / 1024).toFixed(0)} KB → src/assets/fonts/noto-sans-sc-subset.woff2`)
