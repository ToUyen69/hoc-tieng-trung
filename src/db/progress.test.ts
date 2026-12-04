import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { addMistake, completeLesson, getPosition, recordAnswer, restartLesson, savePosition } from './progress'
import { resetDb } from './testUtils'

const pos = {
  lessonId: 'demo',
  lessonTitle: 'Bài mẫu',
  stepIndex: 2,
  stepCount: 7,
  stepTitle: 'Ngữ pháp',
  itemIndex: 4,
  itemCount: 7,
}

describe('tự lưu tiến độ', () => {
  beforeEach(resetDb)

  it('lưu vị trí câu đang làm và đánh dấu bài "đang học"', async () => {
    await savePosition(pos, 1000)
    expect(await getPosition()).toMatchObject({ ...pos, id: 'current', updatedAt: 1000 })
    expect((await db.lessonProgress.get('demo'))?.status).toBe('inProgress')
  })

  it('lưu ngay từng câu trả lời và thống kê kỹ năng', async () => {
    await recordAnswer('demo', 2, 4, { choice: 1, correct: true }, 'reading', 2000)
    await recordAnswer('demo', 2, 5, { choice: 0, correct: false }, 'listening', 2100)
    const lp = await db.lessonProgress.get('demo')
    expect(lp?.answers['2:4']).toEqual({ choice: 1, correct: true, at: 2000 })
    expect(lp?.answers['2:5'].correct).toBe(false)
    expect(await db.skillStats.count()).toBe(2)
  })

  it('hoàn thành bài: thành thạo khi đạt từ 80%', async () => {
    await savePosition(pos)
    expect((await completeLesson('demo', 0.6)).mastered).toBe(false)
    const lp = await completeLesson('demo', 0.8)
    expect(lp).toMatchObject({ status: 'done', mastered: true, bestScore: 0.8 })
    // điểm thấp hơn sau đó không làm mất trạng thái thành thạo
    expect(await completeLesson('demo', 0.2)).toMatchObject({ mastered: true, bestScore: 0.8 })
  })

  it('học lại bài xóa đáp án cũ và tăng số lần học', async () => {
    await recordAnswer('demo', 0, 0, { choice: 1, correct: true }, 'reading')
    await restartLesson('demo')
    const lp = await db.lessonProgress.get('demo')
    expect(lp?.answers).toEqual({})
    expect(lp?.attempts).toBe(2)
  })

  it('câu sai vào sổ tay lỗi, không trùng lặp', async () => {
    await addMistake('demo:g-1', 'câu 1')
    await addMistake('demo:g-1', 'câu 1')
    expect(await db.notebook.where('kind').equals('mistake').count()).toBe(1)
  })
})
