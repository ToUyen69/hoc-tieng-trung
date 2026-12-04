// Nội dung luyện nghe do AI soạn (đã kiểm tra trong test: chỉ dùng chữ có trong từ vựng HSK 1).

/** Cặp âm dễ nhầm với người Việt, dạng khóa âm tiết (đọc qua public/data/syllables.json).
 *  Cặp nào thiếu âm tiết trong bảng sẽ tự bị bỏ qua. */
export const MINIMAL_PAIRS: Record<string, [string, string][]> = {
  zz: [['zhi1', 'zi1'], ['zhu1', 'zu1'], ['zhang1', 'zang1'], ['zhong1', 'zong1'], ['zhao3', 'zao3'], ['zhe4', 'ze2']],
  cq: [['chi1', 'qi1'], ['chu1', 'qu1'], ['chang2', 'qiang2'], ['chao3', 'qiao3'], ['chen2', 'qin2'], ['chu4', 'qu4']],
  sx: [['shi4', 'xi4'], ['shu1', 'xu1'], ['shao3', 'xiao3'], ['shang4', 'xiang4'], ['shou3', 'xiu3'], ['shen1', 'xin1']],
  nng: [['shan1', 'shang1'], ['fen1', 'feng1'], ['jin1', 'jing1'], ['qin2', 'qing2'], ['san1', 'sang1'], ['men2', 'meng2'], ['wan3', 'wang3']],
  uv: [['lu4', 'lv4'], ['nu3', 'nv3'], ['lu3', 'lv3'], ['lu2', 'lv2'], ['nu4', 'nv4']],
}

/** Nghe câu, chọn hình (emoji). Câu HSK 1 ngắn, mỗi câu một hình rõ nghĩa. */
export const PICTURE_SENTENCES: { zh: string; vi: string; pic: string }[] = [
  { zh: '我喝水。', vi: 'Tôi uống nước.', pic: '💧' },
  { zh: '他在看书。', vi: 'Anh ấy đang đọc sách.', pic: '📖' },
  { zh: '我们吃米饭。', vi: 'Chúng tôi ăn cơm.', pic: '🍚' },
  { zh: '她在睡觉。', vi: 'Cô ấy đang ngủ.', pic: '😴' },
  { zh: '今天天气很热。', vi: 'Hôm nay trời rất nóng.', pic: '☀️' },
  { zh: '下雨了。', vi: 'Trời mưa rồi.', pic: '🌧️' },
  { zh: '我坐出租车。', vi: 'Tôi đi taxi.', pic: '🚕' },
  { zh: '他去医院。', vi: 'Anh ấy đi bệnh viện.', pic: '🏥' },
  { zh: '他在打电话。', vi: 'Anh ấy đang gọi điện thoại.', pic: '📞' },
  { zh: '我买苹果。', vi: 'Tôi mua táo.', pic: '🍎' },
  { zh: '我喜欢狗。', vi: 'Tôi thích chó.', pic: '🐶' },
  { zh: '我喜欢猫。', vi: 'Tôi thích mèo.', pic: '🐱' },
  { zh: '他们在学校。', vi: 'Họ ở trường.', pic: '🏫' },
  { zh: '我喝茶。', vi: 'Tôi uống trà.', pic: '🍵' },
  { zh: '我们去饭店吃饭。', vi: 'Chúng tôi đến nhà hàng ăn cơm.', pic: '🍽️' },
  { zh: '他坐飞机去北京。', vi: 'Anh ấy đi máy bay đến Bắc Kinh.', pic: '✈️' },
  { zh: '我在看电视。', vi: 'Tôi đang xem ti vi.', pic: '📺' },
  { zh: '她在写字。', vi: 'Cô ấy đang viết chữ.', pic: '✍️' },
  { zh: '我的电脑很好。', vi: 'Máy tính của tôi rất tốt.', pic: '💻' },
  { zh: '今天很冷。', vi: 'Hôm nay rất lạnh.', pic: '🥶' },
]
