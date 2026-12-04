/** Kiểu dữ liệu cho đề bài thi Viết (FLYERS Writing Test). */

export interface WritingStoryImage {
  /** Tên slot ngữ nghĩa — định danh nơi ảnh sẽ render. */
  slot: "story-img-1" | "story-img-2" | "story-img-3"
  /** Đường dẫn ảnh đã promote. `null` = chưa thu hoạch được → render TODO placeholder. */
  src: string | null
  alt: string
}

export interface WritingPrompt {
  /** Tên phần, VD: "Phần 1". */
  title: string
  /** Gợi ý viết gốc từ đề Luyện Thi Ảo. */
  instruction: string
  /** Ảnh minh hoạ câu chuyện (3 tấm). */
  images: WritingStoryImage[]
  /** Đáp án mẫu / bài gợi ý (Gợi ý). */
  sampleAnswer: string
  /** Đề bài dạng ngắn (khi chưa có title/instruction chi tiết). */
  text?: string
  /** Số từ tối thiểu gợi ý. */
  minWords?: number
}

export interface WritingFeedback {
  /** Nhận xét chung từ Luyện Thi Ảo AI. */
  comment: string
  /** Danh sách lỗi sai (dạng đoạn text). */
  errors: string
  /** Gợi ý cải thiện. */
  tips: string
}

export interface WritingAttempt {
  id: string
  /** Tiêu đề bài thi, VD: "[FLYERS] Bài thi Viết 1 - Writing". */
  headerBadge: string
  headerTitle: string
  badge: string
  /** Số điểm tối đa. */
  maxScore: number
  score: number
  prompt: WritingPrompt
  userAnswer: string
  /** Điểm và nhận xét giáo viên hoặc mặc định cho phần viết. */
  feedback: WritingFeedback
  /** Điểm & nhận xét sơ bộ do AI gợi ý khi bài chờ duyệt / tham khảo. */
  aiScore?: number | null
  aiFeedback?: WritingFeedback | null
  /** Thời lượng làm bài (phút) hiển thị trên đồng hồ. */
  minutes: number
  submittedAt: string
}

export interface WritingTest {
  id: string
  name: string
  attempt: WritingAttempt
}