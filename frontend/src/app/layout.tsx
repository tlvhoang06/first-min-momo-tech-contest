import type { Metadata } from "next";
import Link from "next/link";
import { newsreader, beVietnam } from "./story-fonts";
import "./globals.css";
import "./product.css";

export const metadata: Metadata = {
  title: "Phút Một · Một phút trước khi chuyển tiền",
  description: "Đọc lại yêu cầu đáng ngờ và đối chiếu với đúng người thân.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${newsreader.variable} ${beVietnam.variable}`}>
      <body>
        <header className="mast">
          <nav>
            <Link href="/" className="brand" aria-label="Phút Một, trang chủ">
              <i aria-hidden="true" />
              Phút Một
            </Link>
            <div>
              <Link className="nav-check" href="/kiem-tra">Kiểm tra tin</Link>
              <Link href="/family">Người thân</Link>
            </div>
          </nav>
        </header>
        {children}
        <footer>
          <Link href="/huong-dan">Hướng dẫn dùng thử</Link>
          <Link href="/workspace">Vận hành</Link>
          <span>MoMo Tech Contest 2026</span>
        </footer>
      </body>
    </html>
  );
}
