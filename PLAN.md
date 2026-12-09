# Mốc 0 — Kế hoạch xây dựng "Học Tiếng Trung HSK"

> **Trạng thái (12/2026):** đã làm xong Mốc 0 → Mốc 10. Xem README.md để chạy, kiểm thử và đưa lên GitHub Pages.

Ngày lập: 04/12/2026 · Trạng thái: **chờ duyệt**

---

## 1. Những gì đã kiểm tra trước khi lập kế hoạch

| Hạng mục | Kết quả |
| --- | --- |
| Môi trường | Node 22 LTS, npm 10, git 2.53 — đủ để làm |
| Gói `hsk30` (npm, MIT) | Có dữ liệu đề cương **2025** (mặc định) và bản 2021, tách riêng |
| Chữ nhận biết 2025 | Tích lũy **246 / 371 / 655** — khớp đúng đề cương |
| Chữ viết tay 2025 | 100 chữ gắn cấp 1, 0 chữ cấp 2, 150 chữ cấp 3 → tích lũy **100 (đến HSK 2) / 250** — khớp tổng |
| Từ vựng 2025 trong gói npm | Tích lũy **300 / 497 / 988**, thiếu 3 và 12 so với 500 / 1000 |
| `hanzi-writer-data` | Có, giấy phép Arphic Public License (dùng được, phải ghi nguồn) |
| `ts-fsrs` 6.x, `pinyin-pro` 3.x | Có, MIT |

**Vì sao từ vựng thiếu 3 và 12 từ:** gói npm lưu dạng `{chữ: cấp}`, nên những từ cùng mặt chữ nhưng khác âm hoặc khác nghĩa (ví dụ 会 huì "biết" và 会 huì "cuộc họp", 还 hái / huán) bị gộp làm một. Repo gốc có thư mục `corpus/syllabus2025` gồm đủ mục từ, kèm pinyin và từ đồng hình. Ở Mốc 2 em sẽ lấy dữ liệu từ đó và script phải ra **đúng 300 / 500 / 1000 mục**; nếu vẫn lệch, em dừng lại báo anh/chị.

---

## 2. Kiến trúc tổng thể

Chạy hoàn toàn trên trình duyệt, không backend. Ba lớp tách bạch:

```
┌─────────────────────────────────────────────────────────────┐
│ Giao diện (React + Tailwind)  — src/features/*, src/ui/*      │
├─────────────────────────────────────────────────────────────┤
│ Trạng thái (Zustand)          — phiên học, cài đặt, UI        │
│ Dịch vụ                       — TTS, ghi âm, nhận diện giọng,  │
│                                 đồ thị thanh, FSRS, tra từ    │
├───────────────────────────┬─────────────────────────────────┤
│ Nội dung tĩnh (chỉ đọc)    │ Tiến độ người học (đọc/ghi)      │
│ public/data/*.json         │ IndexedDB qua Dexie              │
│ tải theo cấp, có cache SW  │ lưu ngay sau mỗi thao tác        │
└───────────────────────────┴─────────────────────────────────┘
```

- **Nội dung** (từ, chữ, ngữ pháp, bài học, truyện, đề thi) là JSON, sửa bài không cần sửa code. Chia file theo cấp (`hsk1.words.json`, `hsk2.words.json`…), tải khi cần.
- **Tiến độ** chỉ tham chiếu nội dung bằng `id` ổn định (ví dụ `hsk1-xuesheng`, `g1-ma-question`). Sửa nội dung không làm hỏng tiến độ.
- **Service worker** (Workbox qua `vite-plugin-pwa`) cache sẵn app + toàn bộ JSON + nét chữ 655 chữ + font, nên học offline được. Chỉ nhận diện giọng nói cần mạng.

### Công nghệ — giữ đúng Phần 4, với 3 điều chỉnh nhỏ

| Điều chỉnh | Lý do |
| --- | --- |
| **Cắt font (subset)** Noto Sans SC chỉ giữ các chữ dùng trong app (~1.500–2.000 chữ) | Bản đầy đủ nặng >5 MB mỗi kiểu chữ, làm cache offline nặng và mở chậm. Bản cắt còn khoảng 0,5–1 MB. Script build tự quét nội dung để biết cần chữ nào |
| Dùng **HashRouter** (`/#/bai-hoc/...`) nếu đưa lên GitHub Pages | GitHub Pages không hỗ trợ điều hướng SPA. Nếu chọn Vercel thì dùng BrowserRouter bình thường |
| Tách từ trong `validate-content` bằng **thuật toán khớp dài nhất theo danh sách HSK** tự viết | Không cần thư viện tách từ nặng; danh sách từ của app chính là từ điển |

---

## 3. Schema dữ liệu

### 3.1 Nội dung tĩnh (build ra `public/data/`)

```ts
// Từ vựng
interface Word {
  id: string;              // "hsk1-xuesheng" (thêm hậu tố nếu đồng hình: "hsk1-hui-2")
  hanzi: string;           // "学生"
  pinyin: string;          // "xuésheng"
  level: 1 | 2 | 3;
  pos: string[];           // ["danh từ"]
  meaningVi: string;
  meaningEn?: string;      // từ CC-CEDICT, để đối chiếu
  hanViet: string[];       // ["học", "sinh"]
  hanVietNote?: "familiar" | "trap";  // Từ Hán Việt quen thuộc / Bẫy Hán Việt
  trapExplain?: string;    // "东西 (đông tây) = đồ vật, không phải hướng"
  examples: { zh: string; pinyin: string; vi: string }[];  // đúng 2 câu
  lessonId: string;
}

// Chữ Hán
interface Char {
  char: string;            // "学"
  pinyin: string[];
  hanViet: string[];       // từ Unihan kVietnamese, đã duyệt lại
  level: 1 | 2 | 3;        // cấp nhận biết
  writeLevel?: 2 | 3;      // có trong danh sách phải viết tay
  radical: string;         // bộ thủ
  components: string[];    // thành phần (Make Me a Hanzi)
  traditional?: string;    // chữ phồn thể nếu khác
  strokeCount: number;
  etymologyHint?: string;  // gợi ý nguồn gốc ngắn (tiếng Việt)
}

// Ngữ pháp
interface GrammarPoint {
  id: string;              // "g1-ma"
  level: 1 | 2 | 3;
  title: string;           // "Câu hỏi với 吗"
  rows: { pattern: string; meaning: string; zh: string; pinyin: string; vi: string }[];
  why: string;             // giải thích vì sao
  viCompare: string;       // so sánh với câu tiếng Việt
  commonMistakes: { wrong: string; right: string; note: string }[];
  exercises: Exercise[];   // 3–5 câu
  lessonId?: string;
}

// Bài học
interface Lesson {
  id: string;              // "hsk1-07"
  stage: 0 | 1 | 2 | 3;
  order: number;
  title: string;
  topic: string;
  newWords: string[];      // id từ
  grammar: string[];       // id ngữ pháp
  dialogue: Dialogue;      // hoặc reading
  practice: Exercise[];    // 10–15 câu
  test: Exercise[];        // kiểm tra cuối bài
}

// Một dạng bài tập chung, dùng lại ở mọi nơi
type Exercise =
  | { type: "tone-pick";      id: string; syllable: string; answer: 1|2|3|4|5 }
  | { type: "listen-choose";  id: string; audioText: string; options: string[]; answer: number }
  | { type: "listen-picture"; id: string; audioText: string; options: { emoji: string; label: string }[]; answer: number }
  | { type: "read-choose";    id: string; prompt: string; options: string[]; answer: number }
  | { type: "fill-blank";     id: string; sentence: string; options: string[]; answer: number }
  | { type: "reorder";        id: string; tokens: string[]; answer: string }
  | { type: "dictation";      id: string; audioText: string; accept: string[] }
  | { type: "speak";          id: string; target: string; pinyin: string }
  | { type: "write-char";     id: string; char: string; mode: "trace" | "recall" }
  | { type: "translate-vi-zh";id: string; vi: string; accept: string[] };
  // mỗi loại có thêm: skill ("listening"|"speaking"|"reading"|"writing"), explainVi

// Truyện đọc, đề thi thử: cùng dùng Exercise + đoạn văn/audio
```

### 3.2 Tiến độ người học (Dexie, IndexedDB)

| Bảng | Khóa | Nội dung chính |
| --- | --- | --- |
| `position` | `"current"` | lessonId, stepIndex, itemIndex, updatedAt |
| `lessonProgress` | lessonId | status (chưa / đang / xong / thành thạo), bestScore, attempts, stepState (đáp án từng câu đã làm) |
| `srsCards` | `[itemId+dimension]` | thẻ FSRS: due, stability, difficulty, reps, lapses, state, lastReview. `dimension` = `recognize` / `listen` / `write` |
| `reviewLogs` | ++id | cardKey, rating, reviewedAt, elapsedDays (lịch sử ôn) |
| `grammarProgress` | grammarId | learned, correct, total, mastered |
| `skillStats` | ++id | skill, correct, at (ghi từng lần, để tính 30 ngày gần nhất) |
| `mockTests` | ++id | level, testId, takenAt, sectionScores, wrongItems |
| `notebook` | ++id | kind (từ đã lưu / câu sai / ghi chú), refId, text, createdAt |
| `errorReports` | ++id | contentId, message, createdAt (nút "Báo lỗi") |
| `sessions` | ++id | start, end, minutes, xp |
| `meta` | key | streak, longestStreak, streakFreezeUsedWeek, badges, lastBackupAt, schemaVersion, persistGranted |
| `settings` | `"user"` | showPinyin, showHanViet, toneColors, voiceURI, rate, examDate, dailyMinutes, newWordsPerDay, theme, sound, notifications |

- **Phiên bản schema** dùng `db.version(n).upgrade(...)` của Dexie; mỗi lần đổi cấu trúc thêm một version + migration + unit test migration.
- **Sao lưu** là một file JSON `{ app, schemaVersion, exportedAt, tables: {...} }`. Khôi phục: kiểm tra `app` và `schemaVersion`, chạy migration nếu file cũ, rồi hỏi **Gộp** (giữ bản ghi mới hơn theo thời gian) hay **Thay thế**.
- **Tự sao lưu vào thư mục** (Chrome/Edge): lưu handle thư mục trong IndexedDB, ghi file sau mỗi phiên học; nếu trình duyệt hỏi lại quyền thì hiện nút cấp quyền.

---

## 4. Danh sách màn hình

| # | Màn hình | Đường dẫn | Mốc |
| --- | --- | --- | --- |
| 1 | Trang chủ: thẻ "Học tiếp", "Ôn tập hôm nay: N thẻ", chuỗi ngày, mục tiêu hôm nay, nút cài app | `/` | 1 |
| 2 | Lộ trình: 4 giai đoạn, danh sách bài, trạng thái, khóa/mở (xem trước được) | `/lo-trinh` | 1 (khung), 3–8 |
| 3 | Bài học 7 bước (thanh bước, tự lưu) | `/bai/:id/:buoc` | 4 |
| 4 | Ôn tập SRS (Quên/Khó/Được/Dễ, phím 1–4) | `/on-tap` | 5 |
| 5 | Sổ từ: tìm theo chữ / pinyin / `xue2` / nghĩa / Hán Việt, lọc cấp, bài, trạng thái | `/so-tu` | 5 |
| 6 | Chi tiết từ / chữ: Hán Việt, bộ thủ, thành phần, phồn thể, thứ tự nét | `/tu/:id`, `/chu/:char` | 2, 5 |
| 7 | Tra nhanh Ctrl+K (hộp nổi ở mọi màn hình) | — | 5 |
| 8 | Luyện kỹ năng — trang chọn | `/luyen` | 6–7 |
| 8a | Luyện Nghe: phân biệt thanh, cặp âm dễ nhầm, nghe chọn, chép chính tả | `/luyen/nghe` | 7 |
| 8b | Luyện Nói: shadowing, ghi âm, chấm nhận diện, đồ thị thanh, nhập vai, dạng thi Nói | `/luyen/noi` | 6 |
| 8c | Luyện Viết: hanzi-writer 3 mức, viết từ trí nhớ, sắp xếp câu, dịch | `/luyen/viet` | 6 |
| 8d | Luyện Đọc: nhận mặt chữ, điền từ, đọc hiểu | `/luyen/doc` | 7 |
| 9 | Thư viện truyện + màn đọc truyện (chạm từ để tra, bật/tắt pinyin/dịch) | `/truyen`, `/truyen/:id` | 7 |
| 10 | Thư viện ngữ pháp + chi tiết điểm ngữ pháp | `/ngu-phap`, `/ngu-phap/:id` | 4, 8 |
| 11 | Sổ tay: từ đã lưu, câu sai, ghi chú | `/so-tay` | 4–5 |
| 12 | Thi thử: chọn đề, làm bài có đồng hồ, kết quả + đáp án giải thích | `/thi-thu`, `/thi-thu/:id` | 9 |
| 13 | Tiến độ: mốc chuẩn, 4 kỹ năng 30 ngày, heatmap, dự báo ôn 7 ngày, điểm thi thử, mức sẵn sàng | `/tien-do` | 9 |
| 14 | Cài đặt: hiển thị, giọng đọc, tốc độ, ngày thi, mục tiêu, bộ nhớ đã bảo vệ chưa, sao lưu/khôi phục, thông báo | `/cai-dat` | 1 |
| 15 | Hướng dẫn cài app (Chrome / Edge / macOS) | `/huong-dan-cai` | 1 |
| 16 | Giới thiệu và nguồn dữ liệu (giấy phép, nhãn "nội dung do AI biên soạn") | `/gioi-thieu` | 1 (khung), 2 |
| 17 | Bảng phím tắt (phím `?`) | — | 1 |

Bố cục: laptop có thanh bên trái 10 mục như Phần 7; điện thoại có thanh dưới đáy 5 mục (Trang chủ, Lộ trình, Ôn tập, Luyện, Thêm).

---

## 5. Lộ trình bài học dự kiến

| Giai đoạn | Số bài | Ghi chú |
| --- | --- | --- |
| 0. Nhập môn | 9 bài | 1) 4 thanh + thanh nhẹ (so gần đúng với dấu Việt) · 2) Thanh mẫu dễ: b p m f d t n l g k h · 3) j q x và ü · 4) z c s / zh ch sh r · 5) Vận mẫu đơn, kép, -n/-ng · 6) Biến điệu thanh 3, 一, 不 · 7) Nét cơ bản và quy tắc thứ tự nét · 8) ~50 bộ thủ thường gặp · 9) Gõ pinyin, số đếm, chào hỏi |
| 1. HSK 1 | 20 bài × 15 từ = 300 | 70 điểm ngữ pháp, ≥15 truyện |
| 2. HSK 2 | 10 bài × 20 từ = 200 | +78 điểm ngữ pháp, bắt đầu viết tay 100 chữ, ≥15 truyện |
| 3. HSK 3 | 20 bài × 25 từ = 500 | +96 điểm ngữ pháp, viết tay thêm 150 chữ, luyện dạng thi Nói, ≥15 truyện |

Thứ tự từ trong bài xếp theo chủ đề và độ phụ thuộc (từ dễ, chữ đơn giản trước), để quy tắc "chỉ dùng từ đã học" làm được.

---

## 6. Kiểm thử

- **Vitest:** FSRS (lịch ôn đúng ngày, dùng đồng hồ giả), migration Dexie, sao lưu/khôi phục (gộp và thay thế), chuyển pinyin số → dấu, tìm `xue2`, chấm phát âm (so chữ), tính chuỗi ngày + giữ chuỗi, tách từ của `validate-content`.
- **Playwright** (Mốc 10, có thể làm sớm phần nào ở Mốc 1): học đến câu 5 bước 3 → tải lại trang → "Học tiếp" về đúng câu 5; xuất sao lưu → xóa dữ liệu → nhập lại; chế độ offline.
- **Script:** `build-data` báo cáo số lượng và mục thiếu; `validate-content` báo mọi câu dùng từ chưa học.

---

## 7. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
| --- | --- |
| Lượng nội dung rất lớn (1.000 từ × 2 câu ví dụ, 244 điểm ngữ pháp, ≥45 truyện, ≥9 đề thi) đều do AI viết | Viết theo từng cấp ở đúng mốc, chạy `validate-content` mỗi lần; nhãn "AI biên soạn" + nút "Báo lỗi"; anh/chị học thử và góp ý sau mỗi mốc |
| Âm Hán Việt trong Unihan có chữ nhiều âm hoặc thiếu | Lấy Unihan làm gốc, chọn âm phổ biến nhất, em rà lại thủ công cho 655 chữ; báo cáo chữ còn thiếu |
| Máy chưa có giọng đọc tiếng Trung | Phát hiện và hiện hướng dẫn cài gói giọng nói Windows; vẫn học được bằng chữ và pinyin |
| Nhận diện giọng nói cần mạng, Firefox không có | Tự chuyển sang chế độ "ghi âm rồi tự so với mẫu" + đồ thị thanh (chạy offline) |
| Đề thi HSK 3.0 mới, chi tiết dạng câu còn ít | Bám theo thông tin công khai; chỗ nào không rõ ghi nhãn "dạng đề mô phỏng" |

---

## 8. Câu hỏi còn mở (cần anh/chị trả lời)

1. **Danh sách 244 điểm ngữ pháp chính thức (70 / 148 / 244).** Gói `hsk30` không có dữ liệu ngữ pháp. Ở Mốc 4 em sẽ thử tìm đề cương chính thức trên mạng; nếu không lấy được dạng dữ liệu, em sẽ nhờ anh/chị tải file PDF đề cương HSK 2025 vào `data/raw/`. Anh/chị có sẵn file PDF này không?
2. **Chữ viết tay ở HSK 1.** Dữ liệu đề cương gắn 100 chữ viết tay đầu tiên vào cấp 1, nhưng bài thi HSK 1 không có phần Viết. Em đề xuất: ở HSK 1 cho tập viết 100 chữ này **tùy chọn** (khuyến khích), đến HSK 2 thì **bắt buộc**. Anh/chị đồng ý không?
3. **Nơi đưa web lên mạng (Mốc 10):** GitHub Pages (chỉ cần tài khoản GitHub) hay Vercel (địa chỉ đẹp hơn, cần thêm tài khoản Vercel)? Em đề xuất **GitHub Pages**. Chọn sớm giúp em đặt kiểu điều hướng đúng từ Mốc 1, tránh đổi đường dẫn về sau.
4. **Đồng bộ Supabase:** em mặc định **không làm**, chỉ dùng sao lưu file. Đúng ý anh/chị chứ?
5. **Cách xưng hô trong giao diện:** em đề xuất app gọi người học là **"bạn"**, giọng thân thiện, ngắn gọn.

---

## 9. Bước tiếp theo khi được duyệt

Mốc 1 — Khung app, cài app, lưu tiến độ: khởi tạo Vite + React + TS + Tailwind, bố cục và điều hướng đủ 10 mục (nội dung giả), Dexie + autosave + thẻ "Học tiếp", sao lưu/khôi phục, PWA (manifest, icon, lối tắt, thông báo cập nhật), trang Cài đặt và Hướng dẫn cài app, unit test + 1 test Playwright cho "đóng giữa chừng rồi học tiếp".
