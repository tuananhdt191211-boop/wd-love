import "server-only";
import type { QuizQuestion } from "./types";

/**
 * Đố vui ẩm thực & văn hoá Việt (tối đa 3 câu/ngày, đúng thì nhận nguyên liệu).
 * Chỉ server đọc file này (có đáp án); client chỉ nhận câu hỏi và các lựa chọn.
 */
export const QUIZ: readonly QuizQuestion[] = [
  { id: "q01", question: "Phở bò truyền thống thường có nguồn gốc gắn với vùng nào?", options: ["Nam Định – Hà Nội", "Cần Thơ", "Đà Lạt", "Phú Quốc"], answer: 0 },
  { id: "q02", question: "Bún bò Huế có vị đặc trưng nhờ loại gia vị nào?", options: ["Mắm ruốc và sả", "Nước cốt dừa", "Phô mai", "Mật ong"], answer: 0 },
  { id: "q03", question: "Bánh chưng thường có hình gì?", options: ["Vuông", "Tròn", "Tam giác", "Ngôi sao"], answer: 0 },
  { id: "q04", question: "Lá nào thường dùng để gói bánh chưng?", options: ["Lá dong", "Lá chuối non", "Lá sen", "Lá lốt"], answer: 0 },
  { id: "q05", question: "Món “cơm tấm” làm từ loại gạo nào?", options: ["Hạt gạo vỡ", "Gạo nếp cẩm", "Gạo lứt", "Gạo Nhật"], answer: 0 },
  { id: "q06", question: "Bún chả Hà Nội ăn kèm nước chấm pha từ gì là chính?", options: ["Nước mắm chua ngọt", "Tương đen", "Xì dầu", "Sốt mayonnaise"], answer: 0 },
  { id: "q07", question: "Cao lầu là đặc sản của nơi nào?", options: ["Hội An", "Huế", "Sa Pa", "Vũng Tàu"], answer: 0 },
  { id: "q08", question: "Bánh xèo kêu “xèo xèo” vì sao?", options: ["Đổ bột vào chảo dầu nóng", "Có nhiều đường", "Nướng trên than", "Hấp cách thuỷ"], answer: 0 },
  { id: "q09", question: "Nước mắm Phú Quốc làm chủ yếu từ cá gì?", options: ["Cá cơm", "Cá hồi", "Cá rô", "Cá chép"], answer: 0 },
  { id: "q10", question: "Gỏi cuốn được cuốn bằng gì?", options: ["Bánh tráng", "Lá cải", "Bánh mì", "Rong biển"], answer: 0 },
  { id: "q11", question: "Bánh mì Việt Nam chịu ảnh hưởng từ ẩm thực nước nào?", options: ["Pháp", "Nhật", "Ấn Độ", "Mexico"], answer: 0 },
  { id: "q12", question: "Mì Quảng là món đặc trưng của tỉnh nào?", options: ["Quảng Nam", "Quảng Ninh", "Quảng Trị", "Quảng Ngãi"], answer: 0 },
  { id: "q13", question: "Trong ẩm thực Việt, “rau răm” thường ăn kèm món nào?", options: ["Trứng vịt lộn", "Chè đậu", "Bánh flan", "Kem"], answer: 0 },
  { id: "q14", question: "Tết Trung thu thường ăn loại bánh nào?", options: ["Bánh nướng, bánh dẻo", "Bánh chưng", "Bánh tét", "Bánh bèo"], answer: 0 },
  { id: "q15", question: "Bánh tét phổ biến nhất ở miền nào?", options: ["Miền Nam", "Miền Bắc", "Tây Bắc", "Không ở đâu"], answer: 0 },
  { id: "q16", question: "Cà phê trứng nổi tiếng ở thành phố nào?", options: ["Hà Nội", "Cần Thơ", "Nha Trang", "Quy Nhơn"], answer: 0 },
  { id: "q17", question: "Chè khúc bạch có màu trắng chủ yếu nhờ nguyên liệu nào?", options: ["Sữa và kem", "Bột than tre", "Lá dứa", "Gấc"], answer: 0 },
  { id: "q18", question: "Xôi gấc có màu đỏ nhờ đâu?", options: ["Quả gấc", "Củ dền", "Phẩm màu ớt", "Thanh long"], answer: 0 },
  { id: "q19", question: "Bánh cuốn Thanh Trì thường ăn kèm gì?", options: ["Chả lụa và nước mắm", "Sữa đặc", "Sốt cà chua", "Mật ong"], answer: 0 },
  { id: "q20", question: "Lẩu mắm là đặc sản của vùng nào?", options: ["Miền Tây Nam Bộ", "Tây Nguyên", "Đồng bằng sông Hồng", "Tây Bắc"], answer: 0 },
  { id: "q21", question: "Bánh căn được nướng trong khuôn bằng gì?", options: ["Đất nung", "Giấy", "Lá chuối", "Nhựa"], answer: 0 },
  { id: "q22", question: "Thắng cố là món ăn truyền thống của vùng nào?", options: ["Vùng cao phía Bắc", "Đồng bằng sông Cửu Long", "Duyên hải Nam Trung Bộ", "Đông Nam Bộ"], answer: 0 },
  { id: "q23", question: "Hủ tiếu Nam Vang có tên gọi gắn với thành phố nào?", options: ["Phnôm Pênh", "Bangkok", "Viêng Chăn", "Yangon"], answer: 0 },
  { id: "q24", question: "Nem rán ở miền Nam thường được gọi là gì?", options: ["Chả giò", "Bánh bột lọc", "Bánh bao", "Gỏi"], answer: 0 },
  { id: "q25", question: "Bánh bèo thường được đựng trong gì khi ăn kiểu Huế?", options: ["Chén nhỏ", "Lá dong", "Ống tre", "Hộp giấy"], answer: 0 },
  { id: "q26", question: "Trà sen Tây Hồ được ướp hương từ phần nào của hoa sen?", options: ["Gạo sen (nhị)", "Cuống sen", "Lá sen", "Rễ sen"], answer: 0 },
  { id: "q27", question: "Món “cá kho tộ” được kho trong dụng cụ gì?", options: ["Nồi đất", "Chảo inox", "Ống tre", "Lò nướng"], answer: 0 },
  { id: "q28", question: "Bánh pía là đặc sản của tỉnh nào?", options: ["Sóc Trăng", "Hà Giang", "Thái Bình", "Bình Định"], answer: 0 },
  { id: "q29", question: "Cốm làng Vòng làm từ gì?", options: ["Lúa nếp non", "Ngô", "Khoai mì", "Đậu xanh"], answer: 0 },
  { id: "q30", question: "Món nào thường dùng mắm tôm để chấm?", options: ["Bún đậu", "Bánh flan", "Chè ba màu", "Bánh bông lan"], answer: 0 },
  { id: "q31", question: "Sầu riêng nổi tiếng nhiều ở vùng nào?", options: ["Miền Tây và Tây Nguyên", "Lạng Sơn", "Hải Phòng", "Hà Nam"], answer: 0 },
  { id: "q32", question: "“Bánh tráng trộn” phổ biến nhất với ai?", options: ["Học sinh, sinh viên", "Chỉ trong tiệc cưới", "Chỉ ngày Tết", "Chỉ ở nhà hàng sang"], answer: 0 },
  { id: "q33", question: "Ốc là món ăn vặt nổi tiếng ở thành phố nào nhất?", options: ["TP. Hồ Chí Minh", "Đà Lạt", "Sơn La", "Điện Biên"], answer: 0 },
  { id: "q34", question: "Món “bún thang” có nhiều loại topping, đặc trưng của đâu?", options: ["Hà Nội", "Cà Mau", "Bình Thuận", "Kon Tum"], answer: 0 },
  { id: "q35", question: "Bánh đa cua là đặc sản của thành phố nào?", options: ["Hải Phòng", "Đà Nẵng", "Cần Thơ", "Huế"], answer: 0 },
];

/** Câu hỏi thứ `n` trong ngày của một người: cố định theo (userId, ngày, n) để không đổi câu bằng cách tải lại */
export function quizFor(userId: string, dayKey: string, n: number): QuizQuestion {
  let h = 2166136261;
  for (const ch of `${userId}|${dayKey}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const idx = (Math.abs(h) + n * 7) % QUIZ.length;
  return QUIZ[idx];
}

/** Xáo các lựa chọn theo id câu để đáp án không luôn ở vị trí đầu; trả về thứ tự gốc của từng ô */
export function shuffledOrder(q: QuizQuestion, seed: string): number[] {
  // FNV-1a làm hạt giống, mulberry32 sinh số (bit thấp của LCG lặp lại nên không dùng)
  let h = 2166136261;
  for (const ch of `${seed}|${q.id}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rand = () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const order = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
