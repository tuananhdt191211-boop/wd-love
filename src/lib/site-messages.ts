import type { SiteLang } from "./site-lang";

/*
 * Câu báo của server (lỗi form, lỗi tải file, câu "Đã lưu"…) bằng tiếng Anh cho người đang dùng giao diện EN.
 * Thư viện và schema vẫn viết tiếng Việt; server action / route handler đổi kết quả ở một chỗ:
 *   return stateIn(await getSiteLang(), state)   hoặc   msgIn(lang, err.message)
 * Câu cố định: thêm vào EN. Câu có số / tên động: tạo bằng both(vi, en) (trả bản tiếng Việt và nhớ bản tiếng Anh),
 * hoặc thêm một mẫu vào PATTERNS. Câu không có bản dịch giữ nguyên tiếng Việt.
 */

const EN: Record<string, string> = {
  // Chung
  "Vui lòng kiểm tra lại các ô báo lỗi.": "Please check the highlighted fields.",
  "Có lỗi xảy ra, vui lòng thử lại": "Something went wrong, please try again",
  "Vui lòng đăng nhập lại": "Please log in again",
  "Bạn thao tác quá nhiều, vui lòng thử lại sau.": "Too many attempts, please try again later.",
  "Đã lưu": "Saved",
  "Đã lưu thay đổi": "Changes saved",
  "Vui lòng chọn": "Please choose one",
  // Thiệp
  "Không tìm thấy thiệp": "Invitation not found",
  "Mẫu thiệp không tồn tại": "This template does not exist",
  "Mẫu này thuộc gói Premium. Hãy nâng cấp để sử dụng.": "This template is part of the Premium plan. Upgrade to use it.",
  "Vui lòng chọn ngày giờ": "Please choose a date and time",
  "Vui lòng chọn ngày giờ tổ chức": "Please choose the date and time",
  "Link bản đồ phải bắt đầu bằng http(s)://": "The map link must start with http(s)://",
  "Link bản đồ phải bắt đầu bằng http:// hoặc https://": "The map link must start with http:// or https://",
  "Link khách sạn phải bắt đầu bằng http:// hoặc https://": "The hotel link must start with http:// or https://",
  "Danh sách lễ không hợp lệ": "The ceremony list is invalid",
  "Bên khách không hợp lệ": "Invalid guest side",
  "Ngân hàng không hợp lệ": "Invalid bank",
  "Số tài khoản chỉ gồm 6–19 chữ số": "The account number must be 6–19 digits",
  "Vui lòng chọn ngân hàng": "Please choose a bank",
  "Vui lòng nhập số tài khoản": "Please enter the account number",
  "Danh sách phát quá dài": "The playlist is too long",
  "Ít nhất 1 người": "At least 1 person",
  "Tối đa 20 người": "At most 20 people",
  // Tải ảnh / nhạc
  "Thiếu file ảnh": "No photo file",
  "Thiếu file nhạc": "No music file",
  "File không phải ảnh": "This file is not an image",
  "Ảnh quá lớn (tối đa 20MB)": "The photo is too large (max 20MB)",
  "Chỉ nhận file nhạc MP3 hoặc M4A": "Only MP3 or M4A music files are accepted",
  "File nhạc quá lớn (tối đa 10MB)": "The music file is too large (max 10MB)",
  "Không tìm thấy bài": "Track not found",
  "Tên bài không hợp lệ": "Invalid track title",
  "Không tìm thấy ảnh": "Photo not found",
  "Chưa đọc được ảnh HEIC trên máy chủ. Hãy chuyển ảnh sang JPG rồi tải lại.": "HEIC photos cannot be read on the server yet. Convert it to JPG and upload again.",
  "Không đọc được ảnh. Hãy thử ảnh JPG hoặc PNG khác.": "Could not read this photo. Try another JPG or PNG.",
  "Bạn tìm hơi nhanh, đợi một phút rồi thử lại nhé": "You are searching a bit fast, wait a minute and try again",
  "Bạn thao tác hơi nhanh, đợi một phút rồi thử lại nhé": "You are going a bit fast, wait a minute and try again",
  "Yêu cầu không hợp lệ": "Invalid request",
  "Không có quyền": "Not allowed",
  "Không tìm thấy bài này trên Jamendo": "This track was not found on Jamendo",
  "Kho nhạc Jamendo chưa được bật": "The Jamendo library is not enabled",
  "Không kết nối được Jamendo, thử lại sau ít phút": "Could not reach Jamendo, try again in a few minutes",
  "Client ID Jamendo không hợp lệ": "Invalid Jamendo client ID",
  "Jamendo đang lỗi, thử lại sau": "Jamendo is having problems, try again later",
  // Trợ lý AI
  "Trợ lý AI đang lỗi, thử lại sau": "The AI assistant is having problems, try again later",
  "Trợ lý AI chưa được bật": "The AI assistant is not enabled",
  "Đăng nhập để dùng Trợ lý AI": "Log in to use the AI assistant",
  "Chưa có chữ tiếng Việt để dịch": "There is no Vietnamese text to translate",
  "Không tìm thấy nội dung": "Content not found",
  "Không kết nối được tới dịch vụ AI": "Could not reach the AI service",
  "Không gọi được AI": "Could not call the AI",
  "AI trả lời quá lâu, thử lại sau nhé": "The AI took too long, try again later",
  "Không tìm thấy model AI (admin kiểm tra lại tên model)": "AI model not found (the admin should check the model name)",
  "AI không trả lời, thử lại sau": "The AI did not answer, try again later",
  "AI trả lời sai định dạng, thử lại sau": "The AI answered in the wrong format, try again later",
  // Khách mời
  "Hãy nhập ít nhất một tên khách (mỗi dòng một khách)": "Enter at least one guest name (one per line)",
  "Tên khách không được để trống": "The guest name cannot be empty",
  "Không tìm thấy khách": "Guest not found",
  // Thanh toán
  "Không tạo được mã đơn": "Could not create an order code",
  // Blog, Cộng đồng, bình luận
  "Không tìm thấy bài viết.": "Post not found.",
  "Không tìm thấy bài viết": "Post not found",
  "Ảnh bìa không hợp lệ": "Invalid cover image",
  "Chọn một chủ đề": "Choose a topic",
  "Đăng nhập để bình luận": "Log in to comment",
  "Nhập nội dung bình luận": "Write a comment",
  "Bạn bình luận nhanh quá, thử lại sau vài phút nhé": "You are commenting too fast, try again in a few minutes",
  "Bình luận này không còn để trả lời": "This comment can no longer be replied to",
  "Đăng nhập để tải ảnh": "Log in to upload photos",
  "Bạn tải ảnh nhanh quá, thử lại sau ít phút": "You are uploading too fast, try again in a few minutes",
  "Chỉ nhận file ảnh": "Only image files are accepted",
  "Không lưu được ảnh, vui lòng thử lại": "Could not save the photo, please try again",
  "Nhập tiêu đề hoặc vài ý chính trước đã": "Enter a title or a few key points first",
  "Chưa có nội dung để sửa": "There is no text to polish yet",
  "Viết vài dòng hoặc lập dàn ý trước đã": "Write a few lines or an outline first",
  "AI trả lời sai định dạng, thử lại nhé": "The AI answered in the wrong format, try again",
  "Thêm ít nhất 1 ảnh tác phẩm": "Add at least 1 photo of your work",
  "Chọn kiểu bài đăng": "Choose a post type",
  "Tạo hồ sơ Studio nhiếp ảnh gia / họa sĩ để đăng tác phẩm.": "Create a photographer / artist Studio profile to post work.",
  "Có ảnh không còn hợp lệ, hãy xóa và tải lại ảnh đó": "A photo is no longer valid, remove it and upload it again",
  "Không tìm thấy bài đăng của bạn.": "Your post was not found.",
  "Không tìm thấy bài đăng": "Post not found",
  "Bạn đã tải 10 ảnh trong một giờ, thử lại sau nhé": "You have uploaded 10 photos in an hour, try again later",
  // Studio cưới (nhà cung cấp, nhận trang)
  "Chọn loại dịch vụ": "Choose a service type",
  "Hiện chỉ nhận studio chụp ảnh, quay phim, váy cưới và vest chú rể": "Only photo/video studios, bridal dresses and groom suits are accepted for now",
  "Chọn tỉnh / thành phố": "Choose a province / city",
  "Địa chỉ tối đa 200 ký tự": "The address can have at most 200 characters",
  "Nhập số tiền, không có dấu chấm": "Enter the amount without dots",
  "Giá không hợp lệ": "Invalid price",
  "Số điện thoại không hợp lệ": "Invalid phone number",
  "Số Zalo không hợp lệ": "Invalid Zalo number",
  "Địa điểm Google không hợp lệ": "Invalid Google place",
  "Vị trí trên bản đồ phải ở Việt Nam": "The map location must be in Vietnam",
  "Không tìm thấy trang dịch vụ.": "Listing not found.",
  "Có ảnh không hợp lệ, hãy tải lại ảnh": "A photo is invalid, upload it again",
  "Nhập tên cửa hàng (ít nhất 3 ký tự)": "Enter the shop name (at least 3 characters)",
  "Tìm trên Google Maps chưa được bật": "Google Maps search is not enabled",
  "Bạn tìm nhanh quá, thử lại sau ít phút": "You are searching too fast, try again in a few minutes",
  "Không tìm được trên Google Maps lúc này, thử lại sau": "Could not search Google Maps right now, try again later",
  "Thông tin chưa phù hợp": "The information is not suitable",
  "Nhập họ tên": "Enter your full name",
  "Họ tên tối đa 80 ký tự": "Your name can have at most 80 characters",
  "Chọn vai trò của bạn": "Choose your role",
  "Số điện thoại / Zalo không hợp lệ": "Invalid phone / Zalo number",
  "Link tối đa 300 ký tự": "The link can have at most 300 characters",
  "Cần link Fanpage / website chính thức hoặc ít nhất một ảnh chứng minh": "Add the official Fanpage / website link or at least one proof image",
  "Bạn đã gửi yêu cầu cho trang này, đang chờ duyệt.": "You have already sent a request for this page; it is waiting for review.",
  "Bạn gửi nhiều yêu cầu quá, thử lại vào ngày mai.": "Too many requests, try again tomorrow.",
  "Đã gửi yêu cầu. Chúng tôi sẽ đối chiếu và phản hồi trong 1–2 ngày làm việc.": "Request sent. We will check it and reply within 1–2 working days.",
  "Trang đã được giao cho người khác sau khi đối chiếu": "After checking, the page was given to someone else",
  "Chưa đủ thông tin để xác nhận": "Not enough information to confirm",
};

/** Tên ô trong câu "Vui lòng nhập …" / "… quá dài" */
const LABEL_EN: Record<string, string> = {
  "họ tên": "your full name",
  "tên chú rể": "the groom's name",
  "tên cô dâu": "the bride's name",
  "tên địa điểm": "the venue name",
  "địa điểm": "the venue",
  "địa chỉ": "the address",
  "tên lễ": "the ceremony name",
  "Tên lễ": "The ceremony name",
  "tên của bạn": "your name",
  "lời chúc": "your wishes",
  "tên bài hát": "the song title",
  "tên bài": "the track title",
  "Nội dung": "The text",
  "Tiêu đề": "The title",
  "Tóm tắt": "The summary",
  "Bình luận": "A comment",
  "Chú thích": "The caption",
  "Tên tác phẩm": "The title",
  "Lời giới thiệu": "The caption",
  "Tên": "The name",
  "Câu giới thiệu": "The tagline",
  "Giới thiệu": "The description",
  "Ghi chú": "The note",
  "Lời nhắn": "The message",
  "Tên ca sĩ": "The artist name",
  "Nhóm nhạc": "The music group",
  "Lịch trình": "The timeline",
};
const label = (s: string) => LABEL_EN[s] ?? s;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const PATTERNS: [RegExp, (...m: string[]) => string][] = [
  [/^Vui lòng nhập (.+)$/, (x) => `Please enter ${label(x)}`],
  [/^(.+) quá dài \(tối đa (\d+) ký tự\)$/, (x, n) => `${cap(label(x))} is too long (max ${n} characters)`],
  [/^(.+) quá dài$/, (x) => `${cap(label(x))} is too long`],
  [/^(.+) cần ít nhất (\d+) ký tự$/, (x, n) => `${cap(label(x))} needs at least ${n} characters`],
  [/^(.+) tối đa ([\d.,]+) ký tự$/, (x, n) => `${cap(label(x))} can have at most ${n.replace(/\./g, ",")} characters`],
  [/^Ảnh tối đa (\d+)MB$/, (n) => `Images can be at most ${n}MB`],
  [/^Bạn đã dùng hết (\d+) lượt Trợ lý AI hôm nay, mai dùng tiếp nhé$/, (n) => `You have used all ${n} AI assistant requests today, come back tomorrow`],
  [/^Tối đa (\d+) ảnh mỗi bài$/, (n) => `At most ${n} photos per post`],
  [/^Tối đa (\d+) ảnh mỗi bài bàn luận$/, (n) => `At most ${n} photos per discussion`],
  [/^Tối đa (\d+) lễ thêm$/, (n) => `At most ${n} extra ceremonies`],
  [/^Lễ thêm thứ (\d+): (.+)$/, (n, rest) => `Extra ceremony ${n}: ${en(rest)}`],
];

// Câu động đã tạo bằng both(): nhớ trong bộ nhớ của tiến trình (ít câu, giới hạn kích thước)
const g = globalThis as unknown as { __siteMsgEn?: Map<string, string> };
const runtime = (g.__siteMsgEn ??= new Map());

/** Câu động hai ngôn ngữ: trả bản tiếng Việt (như mọi câu khác) và nhớ bản tiếng Anh cho msgIn */
export function both(vi: string, enText: string) {
  if (runtime.size > 2000) runtime.clear();
  runtime.set(vi, enText);
  return vi;
}

function en(msg: string): string {
  const hit = EN[msg] ?? runtime.get(msg);
  if (hit) return hit;
  for (const [re, f] of PATTERNS) {
    const m = msg.match(re);
    if (m) return f(...m.slice(1));
  }
  return msg;
}

/** Một câu theo ngôn ngữ giao diện */
export const msgIn = (lang: SiteLang, msg: string) => (lang === "en" ? en(msg) : msg);

/** Đổi message + mọi lỗi theo ô của một FormState (hoặc { error }) */
export function stateIn<T extends object | null | undefined | void>(lang: SiteLang, state: T): T {
  if (lang === "vi" || !state) return state;
  const s = state as { message?: string; error?: string; errors?: Record<string, string[] | undefined> };
  return {
    ...s,
    ...(s.message ? { message: en(s.message) } : {}),
    ...(s.error ? { error: en(s.error) } : {}),
    ...(s.errors ? { errors: Object.fromEntries(Object.entries(s.errors).map(([k, v]) => [k, v?.map(en)])) } : {}),
  } as T;
}
