import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import PhoneJourney from "./phone-journey";
import VersionExample from "./version-example";

export default async function Introduction({ searchParams }: { searchParams: Promise<{ case?: string }> }) {
  const { case: caseId } = await searchParams;
  // Khôi phục đường dẫn đã lưu trước khi trang giới thiệu có địa chỉ riêng.
  if (typeof caseId === "string" && caseId) redirect("/kiem-tra?case=" + encodeURIComponent(caseId));
  return (
    <main className="intro story">
      <PhoneJourney />
      <section id="doi-so-tien" className="chapter revision" aria-labelledby="version-title">
        <div className="story-shell chapter-grid">
          <div className="chapter-copy">
            <h2 id="version-title">Còn nếu là <span>2 triệu?</span></h2>
            <p>Thử đổi số tiền. Lời phủ nhận của Minh vẫn thuộc về yêu cầu 20 triệu mà Minh đã đọc.</p>
          </div>
          <VersionExample />
        </div>
      </section>
      <section className="try-story" aria-labelledby="try-title">
        <div className="story-shell try-inner">
          <h2 id="try-title">Đến lượt bạn kiểm tra.</h2>
          <Link className="action-link" href="/kiem-tra?mau=minh">Thử tình huống của Lan <ArrowRight aria-hidden="true" size={18} /></Link>
        </div>
      </section>
    </main>
  );
}
