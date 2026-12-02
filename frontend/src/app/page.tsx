import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, MessageCircle, PhoneCall } from "lucide-react";
import ScrollStory from "./scroll-story";
import VersionExample from "./version-example";

const chapters = [
  { id: "cach-hoat-dong", name: "Đọc tin", icon: MessageCircle },
  { id: "hoi-nguoi-than", name: "Hỏi người thân", icon: PhoneCall },
  { id: "doi-so-tien", name: "Đối chiếu lại", icon: Check },
];

export default async function Introduction({ searchParams }: { searchParams: Promise<{ case?: string }> }) {
  const { case: caseId } = await searchParams;
  // Giữ đường dẫn hồ sơ đã lưu từ trước khi có trang giới thiệu.
  if (typeof caseId === "string" && caseId) redirect("/kiem-tra?case=" + encodeURIComponent(caseId));
  return (
    <ScrollStory>
      <div className="story">
        <section className="cover" aria-labelledby="intro-title">
          <div className="story-shell cover-grid">
            <div className="cover-copy">
              <h1 id="intro-title">Một phút<br />trước khi<br /><span>chuyển tiền.</span></h1>
              <p>Đọc lại tin đáng ngờ. Hỏi đúng người thân.</p>
              <div className="cover-actions">
                <Link href="/kiem-tra" className="action-link">Kiểm tra tin nhắn <ArrowRight aria-hidden="true" size={18} /></Link>
                <a href="#cach-hoat-dong">Cách hoạt động <ArrowDown aria-hidden="true" size={16} /></a>
              </div>
            </div>
            <div className="cover-portrait">
              <picture>
                <source media="(max-width: 740px)" srcSet="/images/lan-doc-tin-mobile.webp" />
                <Image src="/images/lan-doc-tin.webp" alt="Lan dừng tay đọc một tin nhắn trên điện thoại." fill loading="eager" fetchPriority="high" unoptimized />
              </picture>
              <Link href="/kiem-tra?mau=minh" className="message-paper">
                <span>Tin mẫu · Minh</span>
                <strong>“Mẹ chuyển giúp con 20 triệu ngay nhé, đừng gọi lại.”</strong>
                <b>Thử tin nhắn này <ArrowUpRight aria-hidden="true" size={15} /></b>
              </Link>
            </div>
          </div>
        </section>
        <nav className="chapter-nav story-shell" aria-label="Các bước đối chiếu">
          {chapters.map(({ id, name, icon: Icon }) => <a key={id} href={"#" + id}><Icon size={17} aria-hidden="true" />{name}<ArrowRight className="trail-arrow" size={15} aria-hidden="true" /></a>)}
        </nav>

        <section id="cach-hoat-dong" className="chapter reading" aria-labelledby="reading-title">
          <div className="story-shell chapter-grid">
            <div className="chapter-copy" data-reveal>
              <h2 id="reading-title">Câu nào khiến Lan <span>dừng lại?</span></h2>
              <p>Gemini trích nguyên văn lời thúc giục. Lan đọc câu đó trong ngữ cảnh trước khi quyết định có chuyển tiền.</p>
            </div>
            <figure className="quote-sheet" data-reveal>
              <figcaption>Tin nhắn Lan nhận</figcaption>
              <blockquote>“Mẹ ơi, con là Minh. Mẹ chuyển giúp con <mark>20 triệu ngay nhé</mark>, <mark>đừng gọi lại</mark>.”</blockquote>
              <div className="margin-note"><PhoneCall aria-hidden="true" size={20} /><p>Hãy gọi Minh qua số đã lưu trong danh bạ.</p></div>
            </figure>
          </div>
        </section>

        <section id="hoi-nguoi-than" className="chapter family-story" aria-labelledby="family-title">
          <div className="story-shell chapter-grid">
            <div className="chapter-copy" data-reveal>
              <h2 id="family-title">Hỏi Minh về <span>đúng yêu cầu.</span></h2>
              <p>Lan chọn gửi hai chi tiết: hành động và số tiền. Minh chỉ thấy phần Lan chia sẻ trên phiếu.</p>
            </div>
            <figure className="family-preview" data-reveal>
              <figcaption>Phiếu minh họa · Lan gửi Minh</figcaption>
              <dl><div><dt>Yêu cầu</dt><dd>Chuyển tiền</dd></div><div><dt>Số tiền</dt><dd>20.000.000 đồng</dd></div></dl>
              <div className="reply-strip"><span aria-hidden="true">M</span><div><small>Minh trả lời</small><strong>“Tôi không yêu cầu việc này.”</strong></div></div>
            </figure>
          </div>
        </section>

        <section id="doi-so-tien" className="chapter revision" aria-labelledby="version-title">
          <div className="story-shell chapter-grid">
            <div className="chapter-copy" data-reveal>
              <h2 id="version-title">Còn nếu là <span>2 triệu?</span></h2>
              <p>Thử đổi số tiền trên phiếu. Lời phủ nhận của Minh vẫn thuộc về yêu cầu 20 triệu mà Minh đã đọc.</p>
            </div>
            <div data-reveal><VersionExample /></div>
          </div>
        </section>
        <section className="try-story" aria-labelledby="try-title">
          <div className="story-shell try-inner" data-reveal>
            <h2 id="try-title">Đến lượt bạn kiểm tra.</h2>
            <Link className="action-link" href="/kiem-tra?mau=minh">Thử tình huống của Lan <ArrowRight aria-hidden="true" size={18} /></Link>
          </div>
        </section>
      </div>
    </ScrollStory>
  );
}
