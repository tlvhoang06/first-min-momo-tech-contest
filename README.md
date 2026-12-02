# Phút Một

Khi nhận được tin nhắn giục chuyển tiền, người dùng đọc lại câu nào cần kiểm chứng, chọn chi tiết muốn chia sẻ rồi hỏi người thân. Quyết định của người nhận gắn với phiên bản yêu cầu mà họ thật sự đã thấy.

## Chạy đúng bản dự thi

**Ứng dụng ở thư mục `frontend`.** Next.js App Router phục vụ trang web và API. Supabase Auth quản lý phiên, PostgreSQL lưu hồ sơ, phiếu, phiên bản và nguồn cảnh báo. PostgreSQL RLS kiểm quyền đọc, giao dịch SQL kiểm quyền và trạng thái lúc ghi. Supabase Storage giữ ảnh riêng. Gemini nhận văn bản hoặc ảnh qua route phía máy chủ. Bản Python/SQLite trong `backend` là nguyên mẫu học tập trước đó.

1. Tạo project tại [Supabase Dashboard](https://supabase.com/dashboard). Đặt mật khẩu DB trong trình quản lý mật khẩu. Vào **Authentication → Sign In / Providers** và bật **Anonymous Sign-Ins** để khách bắt đầu ngay với danh tính riêng.
2. Mở **SQL Editor → New query**. Chạy lần lượt ba file trong [supabase/migrations](supabase/migrations). Chạy mỗi file một lần trên project mới. File đầu tạo bảng, chính sách RLS và giao dịch hồ sơ. File thứ hai tạo luồng Family và Campaign. File thứ ba tạo bucket ảnh riêng. [Supabase với Next.js](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs)
3. Trong **Connect / Project Settings → API Keys**, lấy Project URL, publishable key và secret key của project. Với project dùng key cũ, anon tương ứng publishable, service_role tương ứng secret. Tại thư mục `frontend`, sao chép `.env.example` thành `.env.local`. Điền các giá trị trong bảng bên dưới.
4. Cài Node 24 và npm. Trong `frontend`, chạy `npm ci`, `npm run build`, `npm start`. Mở http://localhost:3000. Để phát triển dùng `npm run dev`. Giữ tập tin môi trường ngoài Git và ZIP.
5. Để host, mở [Vercel New Project](https://vercel.com/new), đăng nhập GitHub, import repo, đặt **Root Directory** là `frontend`, preset **Next.js**. Chọn nhánh có code mới (`feat/backend-dev-a`) làm Production Branch hoặc merge bản đã kiểm vào nhánh production trước khi deploy. Trong **Environment Variables**, điền cùng các giá trị cho Production. Redeploy khi đổi biến public. [Vercel và GitHub](https://vercel.com/docs/git/vercel-for-github)
6. Dùng URL HTTPS của deployment trên điện thoại qua mạng khác. Mở cửa sổ mới độc lập làm Minh. Tạo phiếu, phản hồi rồi đổi số tiền và F5. Chỉ điền URL vào bộ bài nộp sau khi bước này thành công.

| Biến | Nơi lấy và công dụng |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Thông tin public để trình duyệt kết nối đúng project và tạo phiên. |
| `SUPABASE_SECRET_KEY` | Secret của backend. Route dùng để giữ quota và lưu kết quả AI đã kiểm. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Key và ID chính xác của model hỗ trợ ảnh cùng structured output, có quota trong project AI Studio. |
| `PM_DAILY_LIMIT` | Trần số lượt Gemini mỗi ngày cho cả ứng dụng. Mặc định 20; đối chiếu quota thực tế trước buổi chấm. |

## Cách thử và dữ liệu

[Đọc code theo thứ tự bấm nút, kịch bản kiểm thử và quay video](Doc/09-Ban-nop-Nextjs-Supabase.md) · [Slide trình bày sáu trang](Ban-nop/Phut-Mot-Trinh-bay.pdf)

Lan mở trang giới thiệu, xem sơ đồ rồi bấm **Kiểm tra tin nhắn** (hoặc mở trực tiếp `/kiem-tra`). Tại đây Lan chọn **Dùng tin mẫu** hoặc đưa một tin mới vào. **Phân tích tin nhắn** gọi Gemini. **Lưu bản nháp** cho phép tự ghi chi tiết. Trong kết quả, xem trích dẫn được đánh dấu, sửa dữ kiện nếu cần rồi chọn **Hỏi người thân**. Tại Family, Lan tạo mã. Minh nhập mã ở trình duyệt khác. Lan xác nhận sau khi đối chiếu người nhận qua kênh quen thuộc. Lan gửi phần đã chọn, Minh trả lời và Lan quan sát hiệu lực sau khi sửa số tiền.

Luồng cộng đồng chỉ thu trích đoạn khi người gửi mở mục góp nguồn và đồng ý. Hai chủ tài khoản khác nhau trong cùng workspace phải báo cùng cơ chế có căn cứ mới tạo nhóm xem xét. Người vận hành dùng trang `/workspace` để duyệt hoặc thu hồi. Để cấp quyền, quản trị viên Supabase tạo tài khoản email/mật khẩu và đặt **app_metadata** `pm_ops=true` và `pm_workspace` bằng UUID workspace của Lan, qua Admin API hoặc SQL Editor. Với mọi quyền vận hành, phải làm mới phiên sau khi đổi metadata. Dùng project demo riêng và tài khoản vận hành dành riêng cho buổi chấm.

Mẫu “Mẹ ơi, con là Minh…” và dữ liệu kiểm thử là hư cấu do nhóm soạn. Khi phân tích, tin hoặc ảnh được gửi đến Gemini. Không đưa mật khẩu, mã OTP hay dữ liệu cá nhân thật vào demo. Số tiền và trích dẫn do AI đọc có thể sai; người dùng có thể đối chiếu với nguồn và sửa. Phản hồi không tự cho phép chuyển tiền.

## Tài sản và công cụ

Nhóm dùng khung Next.js/React, TypeScript, Supabase JS, Supabase Auth, PostgreSQL, Supabase Storage và Gemini API. PGlite dùng để thực thi kiểm thử SQL cục bộ. Thư viện và phiên bản được khóa trong `frontend/package-lock.json`. Các file trong `Doc/` gồm đặc tả, đề xuất, thể lệ và nhật ký phát triển. Codex hỗ trợ lập trình, kiểm thử và soạn tài liệu. Nhạc, ảnh người dùng thật và logo MoMo không được dùng làm tài sản thương hiệu của ứng dụng.

Điện thoại ở trang chủ được dựng bằng CSS 3D, dùng tình huống Lan–Minh hư cấu. Bản thiết kế trước dùng ảnh tạo bằng ImageGen. Chữ trên bản hiện tại dùng Be Vietnam Pro được phân phối theo [giấy phép đi kèm](frontend/src/app/fonts).
