import { db, setMeta, getMeta } from './db'
import type { AnswerRecord, LessonProgress, Position, Skill } from './types'

export function answerKey(stepIndex: number, itemIndex: number): string {
  return `${stepIndex}:${itemIndex}`
}

function emptyProgress(lessonId: string, now: number): LessonProgress {
  return {
    lessonId,
    status: 'inProgress',
    mastered: false,
    bestScore: null,
    attempts: 1,
    answers: {},
    startedAt: now,
    updatedAt: now,
  }
}

export async function ensureFirstUse(now = Date.now()): Promise<void> {
  if ((await getMeta<number>('firstUseAt')) == null) await setMeta('firstUseAt', now)
}

/** Lưu vị trí học (gọi mỗi lần chuyển câu / chuyển bước) */
export async function savePosition(pos: Omit<Position, 'id' | 'updatedAt'>, now = Date.now()): Promise<void> {
  await db.transaction('rw', db.position, db.lessonProgress, async () => {
    await db.position.put({ ...pos, id: 'current', updatedAt: now })
    const lp = await db.lessonProgress.get(pos.lessonId)
    if (!lp) await db.lessonProgress.put(emptyProgress(pos.lessonId, now))
    else if (lp.status === 'notStarted') await db.lessonProgress.update(pos.lessonId, { status: 'inProgress', updatedAt: now })
  })
}

export async function getPosition(): Promise<Position | undefined> {
  return db.position.get('current')
}

/** Lưu ngay một câu trả lời (không đợi hết bài) */
export async function recordAnswer(
  lessonId: string,
  stepIndex: number,
  itemIndex: number,
  answer: Omit<AnswerRecord, 'at'>,
  skill: Skill,
  now = Date.now(),
): Promise<void> {
  await db.transaction('rw', db.lessonProgress, db.skillStats, async () => {
    const lp = (await db.lessonProgress.get(lessonId)) ?? emptyProgress(lessonId, now)
    lp.answers = { ...lp.answers, [answerKey(stepIndex, itemIndex)]: { ...answer, at: now } }
    lp.updatedAt = now
    if (lp.status === 'notStarted') lp.status = 'inProgress'
    await db.lessonProgress.put(lp)
    await db.skillStats.add({ skill, correct: answer.correct, sourceId: `${lessonId}:${stepIndex}:${itemIndex}`, at: now })
  })
}

export const MASTERY_THRESHOLD = 0.8

export async function completeLesson(lessonId: string, score: number, threshold = MASTERY_THRESHOLD, now = Date.now()): Promise<LessonProgress> {
  return db.transaction('rw', db.lessonProgress, async () => {
    const lp = (await db.lessonProgress.get(lessonId)) ?? emptyProgress(lessonId, now)
    lp.status = 'done'
    lp.bestScore = Math.max(lp.bestScore ?? 0, score)
    lp.mastered = lp.mastered || score >= threshold
    lp.updatedAt = now
    await db.lessonProgress.put(lp)
    return lp
  })
}

/** Học lại bài: xóa đáp án của lần trước, tăng số lần học */
export async function restartLesson(lessonId: string, now = Date.now()): Promise<void> {
  const lp = await db.lessonProgress.get(lessonId)
  if (!lp) return
  await db.lessonProgress.update(lessonId, { answers: {}, attempts: lp.attempts + 1, status: 'inProgress', updatedAt: now })
}

export async function reportContentError(contentId: string, message: string): Promise<void> {
  await db.errorReports.add({ contentId, message, createdAt: Date.now() })
}

export async function addMistake(refId: string, text: string): Promise<void> {
  const exists = await db.notebook.where('refId').equals(refId).filter((n) => n.kind === 'mistake').count()
  if (!exists) await db.notebook.add({ kind: 'mistake', refId, text, createdAt: Date.now() })
}

export function lessonPath(lessonId: string, stepIndex = 0, itemIndex = 0): string {
  return `/bai/${lessonId}/${stepIndex + 1}/${itemIndex + 1}`
}

/** Ghi tiến độ một điểm ngữ pháp: đã học (xem trong bài), đã nắm (tự đánh dấu), số câu luyện đúng */
export async function updateGrammar(
  grammarId: string,
  patch: { learned?: boolean; mastered?: boolean; answered?: boolean; correct?: boolean },
  now = Date.now(),
): Promise<void> {
  await db.transaction('rw', db.grammarProgress, async () => {
    const g = (await db.grammarProgress.get(grammarId)) ?? { grammarId, learned: false, mastered: false, correct: 0, total: 0, updatedAt: now }
    if (patch.learned) g.learned = true
    if (patch.mastered != null) g.mastered = patch.mastered
    if (patch.answered) {
      g.total++
      if (patch.correct) g.correct++
    }
    g.updatedAt = now
    await db.grammarProgress.put(g)
  })
}

/** Ghi một lượt luyện ở khu Luyện kỹ năng vào thống kê */
export async function recordSkill(skill: Skill, correct: boolean, sourceId: string, now = Date.now()): Promise<void> {
  await db.skillStats.add({ skill, correct, sourceId, at: now })
}
