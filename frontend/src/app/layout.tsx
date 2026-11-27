import type { Metadata } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppNavbar } from "@/components/AppNavbar";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "FirstMin — Kiểm tra lừa đảo từ phút đầu tiên",
  description:
    "Phân tích tin nhắn, đường link và ảnh chụp đáng ngờ ngay từ phút đầu. Dự đoán nước đi tiếp theo của kẻ gian, trấn an bằng giọng nói và kết nối bảo hộ gia đình.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f8f9fb] text-slate-900 font-sans selection:bg-pink-100 selection:text-pink-950">
        <AppNavbar />
        <div className="flex-1">{children}</div>
        <footer className="border-t border-slate-200 bg-white py-5 text-xs text-slate-500">
          <div className="mx-auto flex max-w-4xl flex-col items-start justify-between gap-1 px-4 sm:flex-row sm:items-center">
            <span className="font-semibold text-slate-700">FirstMin</span>
            <span>
              Dự thi MoMo Tech Contest 2026 — Dữ liệu mẫu hoàn toàn giả lập, ẩn danh người dùng.
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
