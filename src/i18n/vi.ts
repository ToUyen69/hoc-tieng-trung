// Mọi chữ hiển thị trên giao diện nằm ở đây. Giọng thân thiện, ngắn gọn, gọi người học là "bạn".

export const vi = {
  app: {
    name: 'Học Tiếng Trung HSK',
    shortName: 'Tiếng Trung',
    tagline: 'Từ con số 0 đến HSK 3',
  },

  nav: {
    home: 'Trang chủ',
    roadmap: 'Lộ trình',
    review: 'Ôn tập',
    practice: 'Luyện kỹ năng',
    practiceShort: 'Luyện',
    stories: 'Đọc truyện',
    grammar: 'Ngữ pháp',
    notebook: 'Sổ tay',
    mockTest: 'Thi thử',
    progress: 'Tiến độ',
    settings: 'Cài đặt',
    more: 'Thêm',
    about: 'Giới thiệu và nguồn dữ liệu',
    installGuide: 'Hướng dẫn cài app',
    shortcuts: 'Phím tắt',
  },

  common: {
    loading: 'Đang tải…',
    back: 'Quay lại',
    next: 'Tiếp',
    prev: 'Trước',
    close: 'Đóng',
    cancel: 'Hủy',
    confirm: 'Xác nhận',
    save: 'Lưu',
    listen: 'Nghe',
    minutes: (n: number) => `${n} phút`,
    days: (n: number) => `${n} ngày`,
    comingSoon: (milestone: number) => `Phần này sẽ có ở Mốc ${milestone}.`,
    reportError: 'Báo lỗi',
    reportPrompt: 'Bạn thấy lỗi gì ở mục này? Mô tả ngắn giúp mình nhé:',
    reportThanks: 'Cảm ơn bạn nhiều nha! Báo lỗi đã được lưu lại 💌',
  },

  install: {
    button: 'Cài app lên máy',
    installed: 'Đã cài app',
    howTo: 'Hướng dẫn cài app',
    hint: 'Cài app để mở nhanh từ desktop và học được cả khi không có mạng.',
  },

  update: {
    available: 'Có bản cập nhật',
    reload: 'Tải lại',
    later: 'Để sau',
    note: 'Tiến độ học của bạn được giữ nguyên.',
    offlineReady: 'App sẵn sàng học cả khi không có mạng rồi nha ✨',
  },

  home: {
    greeting: (h: number) => (h < 11 ? 'Chào buổi sáng nha 🌸' : h < 18 ? 'Chào buổi chiều nha 🌷' : 'Chào buổi tối nha 🌙'),
    mochi: (streak: number, started: boolean) =>
      !started
        ? 'Mình là Mochi nè! Cùng học tiếng Trung từ chữ đầu tiên nha~'
        : streak >= 3
          ? `Giỏi quá! ${streak} ngày liên tiếp rồi đó 💖`
          : 'Hôm nay học một chút thôi cũng được nè, Mochi đợi bạn 🐾',
    continueTitle: 'Học tiếp',
    continueLine: (lesson: string, step: number, total: number, stepTitle: string) =>
      `${lesson} · Bước ${step}/${total} — ${stepTitle}`,
    continueItem: (n: number, total: number) => `Câu ${n}/${total}`,
    continueHintKey: 'Nhấn Enter để học tiếp',
    startTitle: 'Bắt đầu học',
    startLine: 'Chưa có bài nào đang học. Bắt đầu với bài mẫu nhé!',
    reviewTitle: 'Ôn tập hôm nay',
    reviewCount: (n: number) => (n === 0 ? 'Không có thẻ nào đến hạn' : `${n} thẻ`),
    reviewNote: 'Ôn tập SRS sẽ có ở Mốc 5.',
    streakTitle: 'Chuỗi ngày học',
    streakValue: (n: number) => `${n} ngày`,
    goalTitle: 'Mục tiêu hôm nay',
    goalValue: (done: number, goal: number) => `${done}/${goal} phút`,
    goalDone: 'Xong mục tiêu hôm nay rồi, yêu ghê 💕',
    backupReminder: 'Đã hơn 7 ngày bạn chưa sao lưu tiến độ.',
    backupNow: 'Sao lưu ngay',
    lastUpdated: (when: string) => `Lần cuối: ${when}`,
  },

  roadmap: {
    title: 'Lộ trình học',
    intro: 'Bốn giai đoạn mở khóa lần lượt, nhưng bạn luôn có thể xem trước.',
    stages: [
      { name: 'Giai đoạn 0 · Nhập môn', desc: 'Pinyin, 4 thanh, biến điệu, nét cơ bản, bộ thủ, cách gõ pinyin.', milestone: 3 },
      { name: 'Giai đoạn 1 · HSK 1', desc: '300 từ, 246 chữ nhận biết, 70 điểm ngữ pháp.', milestone: 4 },
      { name: 'Giai đoạn 2 · HSK 2', desc: 'Tổng 500 từ, 371 chữ nhận biết, viết tay 100 chữ.', milestone: 8 },
      { name: 'Giai đoạn 3 · HSK 3', desc: 'Tổng 1000 từ, 655 chữ nhận biết, viết tay 250 chữ, thi Nói.', milestone: 8 },
    ],
    demoTag: 'Bài mẫu',
    status: { notStarted: 'Chưa học', inProgress: 'Đang học', done: 'Đã xong', mastered: 'Thành thạo' },
    open: 'Mở bài',
  },

  lesson: {
    stepOf: (n: number, total: number) => `Bước ${n}/${total}`,
    itemOf: (n: number, total: number) => `Câu ${n}/${total}`,
    exit: 'Thoát bài',
    check: 'Kiểm tra',
    correct: 'Đúng rồi nè! 🎀',
    wrong: 'Hơi tiếc xíu~ thử nhớ lại nha',
    answerIs: 'Đáp án đúng:',
    nextItem: 'Câu tiếp',
    nextStep: 'Sang bước tiếp',
    finish: 'Hoàn thành bài',
    savedAuto: 'Tiến độ được lưu tự động',
    notFound: 'Không tìm thấy bài học này.',
    summaryTitle: 'Tổng kết bài học',
    summaryScore: (c: number, t: number) => `Kiểm tra cuối bài: ${c}/${t} câu đúng`,
    summaryMastered: 'Bạn thành thạo bài này rồi, Mochi tự hào lắm! 💖',
    summaryReview: 'Chưa đạt 80% — bài được đưa vào danh sách cần ôn. Bạn vẫn học tiếp được.',
    summaryXp: (xp: number) => `+${xp} XP`,
    summaryWrong: (n: number) => `${n} câu sai đã được ghi lại để ôn.`,
    backToRoadmap: 'Về lộ trình',
    keysHint: 'Phím 1–4 chọn đáp án · Enter sang câu tiếp · Space nghe · Esc thoát',
  },

  progress: {
    title: 'Tiến độ',
    totalMinutes: 'Tổng thời gian học',
    sessions: 'Số buổi học',
    longestStreak: 'Chuỗi dài nhất',
    xp: 'Điểm kinh nghiệm',
    more: 'Biểu đồ kỹ năng, lịch học, dự báo ôn tập và mức sẵn sàng HSK sẽ có ở Mốc 9.',
  },

  settings: {
    title: 'Cài đặt',
    display: 'Hiển thị',
    showPinyin: 'Hiện pinyin',
    showHanViet: 'Hiện âm Hán Việt',
    toneColors: 'Tô màu theo thanh điệu',
    theme: 'Giao diện',
    themeOptions: { system: 'Theo máy', light: 'Sáng', dark: 'Tối' },
    sound: 'Âm báo đúng/sai',
    voiceSection: 'Giọng đọc',
    voice: 'Giọng tiếng Trung',
    voiceAuto: 'Tự chọn giọng tốt nhất',
    rate: 'Tốc độ đọc',
    testVoice: 'Nghe thử',
    testSentence: '你好！我们一起学中文吧。',
    noVoiceTitle: 'Máy chưa có giọng đọc tiếng Trung',
    noVoiceSteps: [
      'Mở Settings của Windows → Time & language → Speech (hoặc Language & region).',
      'Bấm "Add voices" / "Add a language", chọn "中文(中华人民共和国) — Chinese (Simplified, China)".',
      'Đánh dấu "Text-to-speech" (và "Speech recognition" nếu có), cài đặt, rồi khởi động lại trình duyệt.',
      'Trên Edge, giọng "Microsoft Xiaoxiao Online (Natural)" có sẵn khi có mạng và rất tự nhiên.',
    ],
    plan: 'Kế hoạch học',
    examDate: 'Ngày thi dự kiến',
    dailyMinutes: 'Số phút học mỗi ngày',
    newWordsPerDay: 'Số từ mới mỗi ngày',
    storage: 'Bộ nhớ và dữ liệu',
    storageStatus: 'Bộ nhớ',
    storagePersisted: 'Đã được bảo vệ',
    storageNotPersisted: 'Chưa được bảo vệ',
    storageUnknown: 'Trình duyệt không hỗ trợ',
    storageProtect: 'Bảo vệ ngay',
    storageUsage: (mb: string) => `Đang dùng khoảng ${mb} MB`,
    storageNote:
      'Tiến độ nằm trong trình duyệt của máy này. Nếu bạn xóa dữ liệu duyệt web, đổi trình duyệt, hoặc mở web ở địa chỉ khác (bản chạy localhost khác với bản đã đưa lên mạng) thì sẽ không thấy tiến độ cũ — khi đó hãy dùng file sao lưu.',
    storageProtectedNote: 'Khi được bảo vệ, trình duyệt sẽ không tự xóa dữ liệu học khi máy thiếu dung lượng.',
    backup: 'Sao lưu và chuyển máy',
    backupExport: 'Sao lưu tiến độ',
    backupImport: 'Khôi phục từ file',
    backupLast: (when: string) => `Lần sao lưu gần nhất: ${when}`,
    backupNever: 'Bạn chưa sao lưu lần nào.',
    backupDone: 'Đã tải file sao lưu.',
    restoreAsk: 'Bạn muốn khôi phục theo cách nào?',
    restoreMerge: 'Gộp với tiến độ hiện tại',
    restoreMergeDesc: 'Giữ cả hai; mục nào có ở cả hai thì lấy bản mới hơn.',
    restoreReplace: 'Thay thế toàn bộ',
    restoreReplaceDesc: 'Xóa tiến độ hiện tại trên máy này và dùng đúng nội dung trong file.',
    restoreDone: 'Đã khôi phục tiến độ.',
    restoreFileInfo: (date: string, n: number) => `File sao lưu ngày ${date}, ${n} mục dữ liệu.`,
    autoBackup: 'Tự sao lưu vào thư mục',
    autoBackupDesc: 'Chọn một thư mục trên máy; app sẽ tự ghi file sao lưu sau mỗi buổi học.',
    autoBackupChoose: 'Chọn thư mục',
    autoBackupChange: 'Đổi thư mục',
    autoBackupOff: 'Tắt tự sao lưu',
    autoBackupFolder: (name: string) => `Đang tự sao lưu vào thư mục "${name}".`,
    autoBackupNeedPermission: 'Trình duyệt cần bạn cho phép lại để ghi vào thư mục.',
    autoBackupGrant: 'Cho phép',
    autoBackupUnsupported:
      'Trình duyệt này không hỗ trợ chọn thư mục. Hãy dùng nút "Sao lưu tiến độ" để tải file về (Chrome và Edge hỗ trợ tự sao lưu).',
    autoBackupRunNow: 'Sao lưu vào thư mục ngay',
    autoBackupDone: 'Đã ghi file sao lưu vào thư mục.',
    install: 'Cài app',
    sync: 'Đồng bộ giữa các máy (Supabase) chưa bật. Hiện tại hãy dùng file sao lưu để chuyển tiến độ.',
    errors: {
      notJson: 'File này không phải JSON hợp lệ.',
      wrongApp: 'File này không phải file sao lưu của app Học Tiếng Trung HSK.',
      newer: 'File sao lưu được tạo từ phiên bản app mới hơn. Hãy tải lại app để cập nhật rồi thử lại.',
      badShape: 'File sao lưu bị thiếu hoặc sai dữ liệu.',
      readFailed: 'Không đọc được file. Hãy chép file sang thư mục khác (ví dụ Tài liệu) rồi thử lại.',
    },
  },

  installGuide: {
    title: 'Hướng dẫn cài app',
    intro:
      'App này là một "web app cài được" (PWA). Sau khi cài, app có biểu tượng riêng, mở trong cửa sổ riêng không có thanh địa chỉ, và học được cả khi không có mạng. Tiến độ vẫn lưu trên máy như trước.',
    sections: [
      {
        title: 'Chrome trên Windows',
        steps: [
          'Mở trang web của app bằng Chrome.',
          'Bấm biểu tượng cài đặt (màn hình có mũi tên ⤓) ở cuối thanh địa chỉ, hoặc bấm nút "Cài app lên máy" trong app.',
          'Bấm "Cài đặt". Chrome tự tạo shortcut ngoài desktop và trong Start menu.',
          'Muốn ghim vào taskbar: mở app, chuột phải vào biểu tượng trên taskbar → "Ghim vào thanh tác vụ".',
        ],
      },
      {
        title: 'Microsoft Edge trên Windows',
        steps: [
          'Mở trang web của app bằng Edge.',
          'Bấm biểu tượng "App available / Cài đặt app" ở thanh địa chỉ, hoặc menu ··· → Ứng dụng → "Cài đặt trang web này dưới dạng ứng dụng".',
          'Sau khi cài, Edge hỏi bạn muốn: ghim vào taskbar, ghim vào Start, tạo shortcut desktop, và tự mở khi đăng nhập Windows. Đánh dấu những mục bạn muốn rồi bấm "Cho phép".',
          'Muốn đổi lại sau này: mở địa chỉ edge://apps, bấm ··· ở app "Tiếng Trung" → "Chi tiết ứng dụng".',
        ],
      },
      {
        title: 'macOS (Chrome hoặc Edge)',
        steps: [
          'Cài như trên Windows: biểu tượng cài ở thanh địa chỉ, rồi bấm "Cài đặt".',
          'App xuất hiện trong Launchpad và thư mục Applications của Chrome/Edge.',
          'Mở app rồi chuột phải biểu tượng trên Dock → Tùy chọn → "Giữ trên Dock".',
        ],
      },
      {
        title: 'Điện thoại',
        steps: [
          'Android (Chrome): menu ⋮ → "Cài đặt ứng dụng" hoặc "Thêm vào màn hình chính".',
          'iPhone (Safari): nút Chia sẻ → "Thêm vào MH chính".',
          'Lưu ý: tiến độ trên điện thoại và laptop là riêng; dùng file sao lưu để chuyển.',
        ],
      },
    ],
    shortcutsTitle: 'Lối tắt nhanh',
    shortcutsDesc:
      'Chuột phải vào biểu tượng app (trên taskbar, Start hoặc Dock) để mở thẳng "Học tiếp", "Ôn tập hôm nay" hoặc "Luyện viết".',
    noteTitle: 'Lưu ý quan trọng',
    note:
      'Tiến độ gắn với địa chỉ web. Bản chạy ở localhost và bản đã đưa lên mạng là hai "nơi" khác nhau. Hãy cài app từ địa chỉ cố định (sẽ có ở Mốc 10) và dùng file sao lưu khi chuyển máy.',
    offlineTitle: 'Học offline',
    offline:
      'Sau lần mở đầu tiên khi có mạng, app lưu sẵn mọi thứ cần thiết. Khi mất mạng vẫn học bài, ôn từ, tập viết được; chỉ phần chấm phát âm bằng nhận diện giọng nói là cần mạng.',
  },

  about: {
    title: 'Giới thiệu và nguồn dữ liệu',
    intro:
      'App học tiếng Trung miễn phí dành cho người Việt, bám theo đề cương HSK 3.0 (công bố 11/2025). Không quảng cáo, không cần tài khoản, mọi tiến độ lưu ngay trên máy bạn.',
    aiNoteTitle: 'Nội dung do AI biên soạn',
    aiNote:
      'Nghĩa tiếng Việt, câu ví dụ, giải thích ngữ pháp, hội thoại, bài đọc, câu hỏi luyện tập và đề thi thử do AI (Claude) biên soạn, có kiểm tra tự động. Có thể còn sai sót — hãy bấm "Báo lỗi" ở mục bạn thấy chưa đúng. Đề thi thử chỉ mô phỏng dạng đề, không phải đề chính thức.',
    sourcesTitle: 'Nguồn dữ liệu và giấy phép',
    sourcesNote: 'Danh sách đầy đủ sẽ được cập nhật khi các bộ dữ liệu được đưa vào (Mốc 2).',
    sources: [
      { name: 'hsk30 — danh sách từ và chữ HSK 3.0 (đề cương 2025)', license: 'MIT', url: 'https://github.com/harukicoder/hsk30' },
      { name: 'CC-CEDICT — pinyin và nghĩa tiếng Anh', license: 'CC BY-SA 3.0', url: 'https://cc-cedict.org/' },
      { name: 'Unicode Unihan (kVietnamese) — âm Hán Việt', license: 'Unicode License', url: 'https://www.unicode.org/charts/unihan.html' },
      { name: 'hanzi-writer, hanzi-writer-data — thứ tự nét', license: 'MIT / Arphic Public License', url: 'https://hanziwriter.org/' },
      { name: 'Make Me a Hanzi — bộ thủ, thành phần chữ', license: 'Arphic Public License / LGPL', url: 'https://github.com/skishore/makemeahanzi' },
      { name: 'Be Vietnam Pro, Noto Sans SC — phông chữ', license: 'SIL Open Font License', url: 'https://fonts.google.com/' },
    ],
    privacyTitle: 'Quyền riêng tư',
    privacy:
      'App không gửi dữ liệu học của bạn đi đâu. Ngoại lệ duy nhất: khi luyện nói với chấm điểm bằng nhận diện giọng nói, trình duyệt (Chrome/Edge) gửi đoạn ghi âm lên máy chủ nhận diện của trình duyệt.',
    reports: (n: number) => `Bạn đã gửi ${n} báo lỗi (lưu trên máy).`,
  },

  shortcuts: {
    title: 'Phím tắt',
    list: [
      ['?', 'Mở bảng phím tắt này'],
      ['Ctrl + K', 'Tra cứu nhanh (có ở Mốc 5)'],
      ['Enter', 'Học tiếp (ở trang chủ) / sang câu tiếp'],
      ['Space', 'Phát âm'],
      ['1 – 4', 'Chọn đáp án'],
      ['Esc', 'Đóng hộp thoại / thoát bài'],
    ] as [string, string][],
  },

  search: {
    title: 'Tra cứu nhanh',
    placeholder: 'Gõ chữ Hán, pinyin (xue2), nghĩa hoặc âm Hán Việt…',
  },

  placeholder: {
    review: 'Ôn tập ngắt quãng (FSRS) với 4 nút Quên / Khó / Được / Dễ.',
    practice: 'Khu luyện riêng cho Nghe, Nói, Đọc, Viết.',
    stories: 'Thư viện truyện đọc phân cấp, chạm vào từ để tra nghĩa.',
    grammar: 'Thư viện 244 điểm ngữ pháp HSK 1–3, mỗi điểm có bảng cấu trúc và bài tập.',
    notebook: 'Từ đã lưu, câu làm sai và ghi chú riêng của bạn.',
    mockTest: 'Đề thi thử HSK 1, 2, 3 mô phỏng đúng số câu và thời gian.',
  },
} as const

export type Vi = typeof vi
