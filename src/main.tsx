import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { listenInstallEvents } from './store/ui'
import { startSessionTracking } from './lib/session'
import { runAutoBackup } from './lib/backupActions'
import { ensureFirstUse } from './db/progress'

listenInstallEvents()
void ensureFirstUse()
// Phiên học tự đóng khi rời app hoặc sau 5 phút không thao tác; sau đó tự sao lưu vào thư mục (nếu đã chọn)
startSessionTracking(() => void runAutoBackup())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
