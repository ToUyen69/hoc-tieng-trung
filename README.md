# Học Tiếng Trung HSK 🐱🌸

Web app học tiếng Trung **từ con số 0 đến HSK 3** (đề cương HSK 3.0, công bố 11/2025) dành cho người Việt. Cài được như app trên laptop và điện thoại (PWA), học offline, không cần tài khoản: mọi tiến độ lưu ngay trên máy bạn.

## Có gì trong app

| Phần | Nội dung |
|---|---|
| **Nhập môn** | 9 bài: pinyin, thanh điệu, biến điệu, nét và bộ thủ, có đồ thị giọng nói để luyện thanh |
| **Lộ trình HSK 1 → 3** | 40 bài (10 + 10 + 20), mỗi bài: từ mới, ngữ pháp, hội thoại, luyện 4 kỹ năng, kiểm tra cuối bài (đạt 80% thì mở bài sau) |
| **Từ vựng** | Đủ 300 / 500 / 1000 từ cộng dồn và 655 chữ Hán; nghĩa tiếng Việt, âm Hán Việt, cảnh báo "bẫy Hán Việt", thứ tự nét |
| **Ngữ pháp** | Thư viện 244 điểm ngữ pháp (70 / 78 / 96) có ví dụ và bài tập |
| **Ôn tập** | Lặp lại ngắt quãng (FSRS) theo 3 chiều: nhìn chữ, nghe, viết |
| **Luyện kỹ năng** | Nghe (thanh, chính tả), Nói (chấm phát âm, đồ thị thanh điệu, thi Nói mô phỏng), Đọc, Viết (tập viết theo nét, viết từ trí nhớ, sắp xếp câu) |
| **Truyện đọc** | 45 truyện phân cấp, chạm vào từ để tra nghĩa |
| **Thi thử** | 5 đề mỗi cấp, *dạng đề mô phỏng*, đúng số câu và thời gian, tự chấm và giải thích bằng tiếng Việt |
| **Tiến độ** | Từ/chữ/ngữ pháp đã nắm, độ chính xác 4 kỹ năng, lịch học, dự báo ôn tập, điểm thi thử, mức sẵn sàng HSK |
| **Động lực** | Chuỗi ngày học (mỗi tuần 1 lượt giữ chuỗi), mục tiêu phút mỗi ngày, XP, huy hiệu, thông báo nhắc học |

> **Nội dung do AI biên soạn.** Nghĩa tiếng Việt, câu ví dụ, giải thích ngữ pháp, hội thoại, truyện, câu hỏi và đề thi thử do AI (Claude) soạn, có kiểm tra tự động. Đề thi thử chỉ mô phỏng *dạng* đề, không phải đề chính thức. Thấy sai thì bấm "Báo lỗi" trong app.

## Đưa web lên mạng (GitHub Pages)

Cài app từ một **địa chỉ cố định** thì tiến độ luôn gắn với địa chỉ đó. Repo đã có sẵn file `.github/workflows/deploy.yml`: mỗi lần đẩy code lên nhánh `main`, GitHub tự chạy unit test, build và đưa web lên.

1. **Tạo repo trống trên GitHub.** Vào <https://github.com/new>, đặt tên (ví dụ `hoc-tieng-trung`), chọn **Public** (GitHub Pages miễn phí cần repo công khai), **không** tích "Add a README". Bấm *Create repository*.
2. **Đẩy code lên.** Mở PowerShell trong thư mục dự án, thay `TEN-BAN` bằng tên tài khoản GitHub của bạn:
   ```powershell
   git remote add origin https://github.com/TEN-BAN/hoc-tieng-trung.git
   git push -u origin main
   ```
   Lần đầu Git sẽ mở cửa sổ đăng nhập GitHub, bạn tự đăng nhập trong cửa sổ đó.
3. **Bật GitHub Pages.** Trong repo: *Settings* → *Pages* → mục *Build and deployment* → *Source*: chọn **GitHub Actions**.
4. **Chạy lần đầu.** Vào tab *Actions* → chọn *Đưa lên GitHub Pages* → *Run workflow* (nếu lượt chạy lúc push bị lỗi vì chưa bật Pages thì bấm *Re-run all jobs*). Đợi khoảng 2–3 phút đến khi có dấu ✓ xanh.
5. **Mở web.** Địa chỉ có dạng `https://TEN-BAN.github.io/hoc-tieng-trung/` (cũng hiện ở *Settings* → *Pages*).
6. **Cài app.** Mở địa chỉ đó bằng Edge hoặc Chrome → bấm biểu tượng cài đặt ở cuối thanh địa chỉ (hoặc nút "Cài app" trong app). Trên iPhone: Safari → *Chia sẻ* → *Thêm vào MH chính*. Mở app một lần khi có mạng để tải sẵn dữ liệu, sau đó học offline được.
7. **Chuyển tiến độ cũ (nếu đã học ở `localhost`).** Ở bản cũ: *Cài đặt* → *Sao lưu và chuyển máy* → *Sao lưu tiến độ*. Ở bản mới: *Cài đặt* → *Sao lưu và chuyển máy* → *Khôi phục từ file* → chọn file vừa tải.

Cập nhật về sau: sửa code rồi `git push`, web tự cập nhật; app đã cài sẽ hiện thông báo "Có bản cập nhật" để bạn bấm tải lại.

> Muốn đổi tên repo thì không phải sửa gì: app dùng đường dẫn tương đối (`base: './'`) và `HashRouter` nên chạy được ở bất kỳ thư mục con nào. Nhưng **địa chỉ đổi thì tiến độ cũng tách riêng**, nhớ sao lưu trước.

## Chạy trên máy

Cần Node.js bản LTS (22 trở lên).

```powershell
npm install
```

```powershell
npm run dev
```

Bản phát triển chạy ở <http://localhost:5173>. Để thử bản đóng gói (có service worker, cài app được):

```powershell
npm run build
```

```powershell
npx vite preview --port 4173
```

## Kiểm thử

```powershell
npm test
```

```powershell
npm run test:e2e
```

- `npm test`: unit test (Vitest) cho dữ liệu, nội dung bài, đề thi, ôn tập, chuỗi ngày, số liệu tiến độ…
- `npm run test:e2e`: build rồi chạy Playwright trên Microsoft Edge có sẵn: học Nhập môn, học tiếp đúng chỗ sau khi tải lại, sao lưu/khôi phục, ôn tập, luyện 4 kỹ năng, truyện, làm đề thi thử, trang tiến độ, **kiểm tra điều kiện cài PWA** (bộ kiểm tra cài đặt của trình duyệt) và **chạy offline**.
- `npm run validate-content`: kiểm tra toàn bộ bài học, ngữ pháp, truyện chỉ dùng từ trong phạm vi cấp.

Kiểm tra bằng Lighthouse: mở bản đã đưa lên mạng trong Edge → `F12` → tab *Lighthouse* → chạy. Lighthouse từ bản 12 đã bỏ mục "PWA"; điều kiện cài app được kiểm tra trong `e2e/pwa.spec.ts` bằng chính bộ kiểm tra của trình duyệt, và ở tab *Application* → *Manifest* của DevTools.

## Dữ liệu và nội dung

Dữ liệu đã build sẵn nằm trong `public/data/` (đã commit), không cần chạy lại khi chỉ sửa giao diện.

```powershell
npm run data:fetch
```

```powershell
npm run data:build
```

`data:fetch` tải nguồn gốc vào `data/raw/`; `data:build` tạo `public/data/*.json`, nét chữ, bài học, truyện, báo cáo `data/report.md` và font chữ Hán cắt gọn.

Phần soạn tay nằm ở `data/curated/`: âm Hán Việt, nghĩa tiếng Việt, bài học (`hsk*/lessons.txt`), ngữ pháp (`hsk*/grammar.txt`), truyện (`stories/`). Đề thi thử không lưu sẵn mà được tạo từ ngân hàng câu (câu ví dụ, truyện, từ vựng) theo cấu trúc trong `src/features/exam/generate.ts`, cố định theo mã đề.

## Nguồn dữ liệu và giấy phép

| Nguồn | Dùng cho | Giấy phép |
|---|---|---|
| [hsk30](https://github.com/harukicoder/hsk30) | Danh sách từ và chữ HSK 3.0 (đề cương 2025) | MIT |
| [ofou/hsk](https://github.com/ofou/hsk) | Danh sách điểm ngữ pháp và ví dụ (bản sao đề cương HSK 2025 của chinesetest.cn) | MIT |
| [CC-CEDICT](https://cc-cedict.org/) | Pinyin, nghĩa tiếng Anh | CC BY-SA 3.0 |
| [Unicode Unihan](https://www.unicode.org/charts/unihan.html) | Đối chiếu âm Hán Việt, chữ phồn thể | Unicode License |
| [hanzi-writer, hanzi-writer-data](https://hanziwriter.org/) | Thứ tự nét | MIT / Arphic Public License |
| [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) | Bộ thủ, cấu tạo chữ | LGPL 3.0 (đồ họa nét: Arphic) |
| [pitchy](https://github.com/ianprime0509/pitchy) | Đo cao độ giọng cho đồ thị thanh điệu | MIT |
| [pinyin-pro](https://github.com/zh-lx/pinyin-pro) | Chọn chữ đọc mẫu cho âm tiết pinyin | MIT |
| [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) | Thuật toán ôn tập ngắt quãng | MIT |
| Be Vietnam Pro, Quicksand, Noto Sans SC | Phông chữ | SIL Open Font License |

Vì nghĩa tiếng Anh lấy từ CC-CEDICT, phần dữ liệu từ vựng dẫn xuất cũng theo **CC BY-SA**. Danh sách này cũng có trong app ở trang *Giới thiệu và nguồn dữ liệu*.

## Quyền riêng tư

App không gửi dữ liệu học của bạn đi đâu. Ngoại lệ duy nhất: khi luyện nói có chấm điểm bằng nhận diện giọng nói, trình duyệt (Chrome/Edge) gửi đoạn ghi âm lên máy chủ nhận diện của trình duyệt. Thông báo nhắc học chỉ xin quyền khi bạn bật, và chỉ hiện khi app đang mở (app không có máy chủ đẩy thông báo).

## Cấu trúc thư mục

```
.github/workflows/  tự build và đưa lên GitHub Pages
data/raw/           dữ liệu gốc tải về (không commit)
data/curated/       phần soạn tay: Hán Việt, nghĩa, bài học, ngữ pháp, truyện
public/data/        JSON từ vựng, chữ Hán, ngữ pháp, câu, truyện, nét chữ (do script tạo)
scripts/            tải dữ liệu, build dữ liệu/bài/truyện/font, kiểm tra nội dung
src/content/        bài học dạng JSON
src/db/             Dexie: schema, tự lưu, sao lưu/khôi phục
src/features/       các màn hình theo tính năng (exam = thi thử, progress = tiến độ…)
src/i18n/vi.ts      toàn bộ chữ trên giao diện
src/lib/            ôn tập, chuỗi ngày, huy hiệu, nhắc học, số liệu tiến độ, giọng đọc
e2e/                test Playwright
```

## Ghi chú kỹ thuật

- Vite + React + TypeScript + Tailwind, Dexie (IndexedDB), vite-plugin-pwa (Workbox).
- Dùng `HashRouter` (đường dẫn dạng `/#/cai-dat`) để chạy được trên GitHub Pages.
- `package.json` ép `rollup` dùng bản WebAssembly (`@rollup/wasm-node`), vì Windows Smart App Control chặn file `.node` native của rollup khi build service worker.
- Tiến độ lưu trong IndexedDB theo địa chỉ web: bản `localhost` và bản trên mạng có tiến độ riêng, dùng file sao lưu để chuyển.
