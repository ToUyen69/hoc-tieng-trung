# Học Tiếng Trung HSK

Web app học tiếng Trung từ con số 0 đến HSK 3 (đề cương HSK 3.0, 11/2025) dành cho người Việt. Cài được như app trên laptop (PWA), học offline, tự lưu tiến độ trên máy.

> Đang xây dựng theo từng mốc. Xem kế hoạch trong [PLAN.md](PLAN.md).

## Chạy trên máy

Cần Node.js bản LTS.

```powershell
npm install
npm run dev          # chạy bản phát triển: http://localhost:5173
npm run build        # đóng gói bản chính thức vào dist/
npx vite preview --port 4173   # chạy bản đã đóng gói (có service worker, cài app được)
```

## Dữ liệu từ vựng (Mốc 2)

Dữ liệu đã build sẵn nằm trong `public/data/` (đã commit), không cần chạy lại khi chỉ sửa giao diện.

```powershell
npm run data:fetch   # tải nguồn gốc vào data/raw/ (hsk30, CC-CEDICT, Make Me a Hanzi, Unihan, font Noto Sans SC)
npm run data:build   # tạo public/data/*.json, file nét chữ, báo cáo data/report.md và font chữ Hán cắt gọn
```

Phần do AI soạn tay nằm ở `data/curated/`: âm Hán Việt theo từng cách đọc (`hanviet.tsv`), nghĩa tiếng Việt + đánh dấu "Hán Việt quen thuộc" / "bẫy Hán Việt" (`meanings-hsk*.tsv`), và ghi đè nghĩa tiếng Anh (`english-overrides.tsv`). Script dừng với lỗi nếu thiếu số lượng hoặc thiếu pinyin / nghĩa / Hán Việt.

## Nội dung bài học

Mỗi bài là một file JSON trong `src/content/<giai đoạn>/` (kiểu dữ liệu ở `src/content/types.ts`). Giai đoạn Nhập môn có 9 bài trong `src/content/intro/`. Âm thanh được đọc bằng giọng tiếng Trung của trình duyệt; âm tiết pinyin như `ma3` được đọc qua một chữ có âm mặc định đúng như vậy (`public/data/syllables.json`, ghi đè ở `data/curated/syllable-overrides.tsv`). Sửa bài xong chạy `npm test` để kiểm tra đáp án, âm thanh và dữ liệu nét.

## Kiểm thử

```powershell
npm test             # unit test (Vitest)
npm run test:e2e     # build + test luồng chính bằng Playwright, chạy trên Microsoft Edge có sẵn
```

## Cấu trúc thư mục

```
data/raw/        dữ liệu gốc tải về (không commit)
data/curated/    phần soạn tay: Hán Việt, nghĩa tiếng Việt, ghi đè
data/report.md   báo cáo kiểm tra dữ liệu
public/data/     JSON từ vựng, chữ Hán, nét chữ (do build-data tạo)
scripts/         fetch-data, build-data, build-font
src/content/     nội dung bài học dạng JSON
src/db/          Dexie: schema, migration, tự lưu, sao lưu/khôi phục
src/features/    các màn hình theo tính năng
src/i18n/vi.ts   toàn bộ chữ trên giao diện
src/lib/         phiên học, chuỗi ngày, giọng đọc, bộ nhớ
e2e/             test Playwright
```

## Ghi chú kỹ thuật

- Dùng `HashRouter` (đường dẫn dạng `/#/cai-dat`) để chạy được trên GitHub Pages.
- `package.json` ép `rollup` dùng bản WebAssembly (`@rollup/wasm-node`), vì Windows Smart App Control chặn file `.node` native của rollup khi build service worker.
- Tiến độ lưu trong IndexedDB theo địa chỉ web. Bản `localhost` và bản đưa lên mạng có tiến độ riêng; dùng file sao lưu để chuyển.
