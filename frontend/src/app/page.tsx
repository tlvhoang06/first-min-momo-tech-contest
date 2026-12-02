import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowDown, ArrowRight, MessageSquareText, ScanText, UsersRound } from "lucide-react";
import VersionExample from "./version-example";

const journey = [
  { icon: MessageSquareText, title: "Lan nhận tin", text: "Lan dán tin nhắn hoặc tải ảnh chụp yêu cầu chuyển tiền." },
  { icon: ScanText, title: "AI chỉ ra bằng chứng", text: "Gemini trích câu cần chú ý. Lan so số tiền và lời thúc giục với tin gốc." },
  { icon: UsersRound, title: "Minh đối chiếu", text: "Lan chọn chi tiết muốn hỏi. Minh xem phiếu và cho biết mình có đưa ra yêu cầu đó hay không." },
];

export default async function Introduction({ searchParams }: { searchParams: Promise<{ case?: string }> }) {
  const { case: caseId } = await searchParams;
  // Người đã lưu đường dẫn hồ sơ trước khi đổi trang chủ vẫn mở được đúng hồ sơ.
  if (typeof caseId === "string" && caseId) redirect("/kiem-tra?case=" + encodeURIComponent(caseId));
  return (
    <main className="intro">
      <section className="product-hero" aria-labelledby="intro-title">
        <div className="intro-wrap hero-grid">
          <div className="pitch">
            <h1 id="intro-title">Một phút trước khi <em>chuyển tiền.</em></h1>
            <p>Phút Một giúp bạn đọc lại tin nhắn đáng ngờ và hỏi đúng người thân trước khi quyết định.</p>
            <div className="pitch-actions">
              <Link className="lime-link" href="/kiem-tra">Kiểm tra tin nhắn <ArrowRight aria-hidden="true" size={19} /></Link>
              <a href="#cach-hoat-dong">Cách hoạt động <ArrowDown aria-hidden="true" size={15} /></a>
            </div>
          </div>
          <div className="sample-scene">
            <div className="minute-face" aria-hidden="true"><i /></div>
            <Link className="message-paper" href="/kiem-tra?mau=minh">
              <span className="paper-from"><span aria-hidden="true">M</span> Tin nhắn mẫu · Minh</span>
              <strong>“Mẹ chuyển giúp con <mark>20 triệu</mark> ngay nhé, đừng gọi lại.”</strong>
              <b>Thử tin nhắn này <ArrowRight size={16} aria-hidden="true" /></b>
            </Link>
          </div>
        </div>
      </section>
      <section id="cach-hoat-dong" className="flow-band" aria-labelledby="flow-title">
        <div className="intro-wrap">
          <h2 id="flow-title">Phút Một hoạt động thế nào?</h2>
          <ol className="flow-chart">
            {journey.map(({ icon: Icon, title, text }) => <li key={title}>
              <div className="flow-node"><Icon size={25} strokeWidth={1.7} aria-hidden="true" /></div>
              <h3>{title}</h3><p>{text}</p>
            </li>)}
          </ol>
        </div>
      </section>
      <section className="version-band" aria-labelledby="version-title">
        <div className="intro-wrap version-grid">
          <div><h2 id="version-title">Minh đã trả lời về <em>khoản tiền nào?</em></h2>
            <p>Nếu Lan sửa số tiền, lời xác minh trước đó vẫn đi cùng yêu cầu mà Minh đã đọc. Bấm hai phiên bản để xem điều gì thay đổi.</p>
            <Link href="/kiem-tra?mau=minh" className="story-link">Tự thử tình huống của Lan <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          <VersionExample />
        </div>
      </section>
    </main>
  );
}
