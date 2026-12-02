import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Phút Một · Kiểm tra tin nhắn",
  description: "Đọc lại yêu cầu đáng ngờ và đối chiếu với đúng người thân.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <header className="mast">
          <nav>
            <Link href="/" className="brand" aria-label="Phút Một, trang chủ">
              <i aria-hidden="true" />
              Phút Một
            </Link>
            <div>
              <Link href="/family">Người thân</Link>
              <Link href="/workspace">Vận hành</Link>
            </div>
          </nav>
        </header>
        {children}
        <footer>
          <Link href="/huong-dan">Hướng dẫn dùng thử</Link>
          <span>MoMo Tech Contest 2026</span>
        </footer>
      </body>
    </html>
  );
}
