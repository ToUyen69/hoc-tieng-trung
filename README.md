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

## Kiểm thử

```powershell
npm test             # unit test (Vitest)
npm run test:e2e     # build + test luồng chính bằng Playwright, chạy trên Microsoft Edge có sẵn
```

## Cấu trúc thư mục

```
data/raw/        dữ liệu gốc tải về (Mốc 2)
scripts/         build-data, validate-content (Mốc 2, 4)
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
