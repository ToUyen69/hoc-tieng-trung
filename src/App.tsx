import { useEffect } from 'react'
import { WordListPage } from './features/words/WordListPage'
import { WordDetailPage } from './features/words/WordDetailPage'
import { CharDetailPage } from './features/words/CharDetailPage'
import { PinyinChartPage } from './features/pinyin/PinyinChartPage'
import { GrammarListPage } from './features/grammar/GrammarListPage'
import { GrammarDetailPage } from './features/grammar/GrammarDetailPage'
import { HashRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { ReviewPage } from './features/review/ReviewPage'
import { NotebookPage } from './features/notebook/NotebookPage'
import { PracticeHub } from './features/practice/PracticeHub'
import { WritingPage } from './features/practice/writing/WritingPage'
import { SpeakingPage } from './features/practice/speaking/SpeakingPage'
import { ListeningPage } from './features/practice/listening/ListeningPage'
import { ReadingPage } from './features/practice/reading/ReadingPage'
import { StoryListPage } from './features/stories/StoryListPage'
import { StoryPage } from './features/stories/StoryPage'
import { AppLayout } from './features/layout/AppLayout'
import { HomePage } from './features/dashboard/HomePage'
import { RoadmapPage } from './features/roadmap/RoadmapPage'
import { LessonPage } from './features/lesson/LessonPage'
import { SettingsPage } from './features/settings/SettingsPage'
import { InstallGuidePage } from './features/install/InstallGuidePage'
import { AboutPage } from './features/about/AboutPage'
import { ProgressPage } from './features/progress/ProgressPage'
import { ComingSoon } from './features/common/ComingSoon'
import { vi } from './i18n/vi'
import { getPosition, lessonPath } from './db/progress'
import { FIRST_LESSON_ID, getLessonMeta } from './content'

// GitHub Pages không hỗ trợ điều hướng SPA, nên dùng HashRouter (/#/duong-dan)
export default function App() {
  return (
    <HashRouter>
      <ShortcutRedirect />
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="lo-trinh" element={<RoadmapPage />} />
          <Route path="bai/:lessonId/:step?/:item?" element={<LessonPage />} />
          <Route path="on-tap" element={<ReviewPage />} />
          <Route path="luyen" element={<PracticeHub />} />
          <Route path="luyen/viet" element={<WritingPage />} />
          <Route path="luyen/noi" element={<SpeakingPage />} />
          <Route path="luyen/nghe" element={<ListeningPage />} />
          <Route path="luyen/doc" element={<ReadingPage />} />
          <Route path="truyen" element={<StoryListPage />} />
          <Route path="truyen/:id" element={<StoryPage />} />
          <Route path="ngu-phap" element={<GrammarListPage />} />
          <Route path="ngu-phap/:id" element={<GrammarDetailPage />} />
          <Route path="tu-vung" element={<WordListPage />} />
          <Route path="bang-pinyin" element={<PinyinChartPage />} />
          <Route path="tu/:id" element={<WordDetailPage />} />
          <Route path="chu/:char" element={<CharDetailPage />} />
          <Route path="so-tay" element={<NotebookPage />} />
          <Route path="thi-thu" element={<ComingSoon title={vi.nav.mockTest} desc={vi.placeholder.mockTest} milestone={9} />} />
          <Route path="tien-do" element={<ProgressPage />} />
          <Route path="cai-dat" element={<SettingsPage />} />
          <Route path="huong-dan-cai" element={<InstallGuidePage />} />
          <Route path="gioi-thieu" element={<AboutPage />} />
          <Route path="*" element={<HomePage />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

/** Lối tắt của app (chuột phải biểu tượng): ./?go=hoc-tiep | on-tap | luyen-viet */
function ShortcutRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    const url = new URL(window.location.href)
    const go = url.searchParams.get('go')
    if (!go) return
    url.searchParams.delete('go')
    window.history.replaceState(null, '', url.pathname + url.search + url.hash)
    void (async () => {
      if (go === 'hoc-tiep') {
        const p = await getPosition()
        navigate(p && getLessonMeta(p.lessonId) ? lessonPath(p.lessonId, p.stepIndex, p.itemIndex) : lessonPath(FIRST_LESSON_ID), { replace: true })
      } else if (go === 'on-tap') navigate('/on-tap', { replace: true })
      else if (go === 'luyen-viet') navigate('/luyen/viet', { replace: true })
    })()
  }, [navigate])
  return null
}
