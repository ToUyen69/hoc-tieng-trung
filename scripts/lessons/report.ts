import type { BuildResult } from './build.ts'

export function printIssues(res: Pick<BuildResult, 'errors' | 'warnings'>, verbose = false) {
  for (const e of res.errors) console.error(`  LỖI     ${e.where}: ${e.msg}`)
  if (verbose) for (const w of res.warnings) console.warn(`  lưu ý   ${w.where}: ${w.msg}`)
  else if (res.warnings.length) console.warn(`  (${res.warnings.length} lưu ý — xem bằng: npm run validate-content -- --all)`)
}
