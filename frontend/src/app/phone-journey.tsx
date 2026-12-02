"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, BatteryFull, CheckCheck, ChevronLeft, Fingerprint, ScanLine, Signal, Wifi } from "lucide-react";

const limit = (value: number) => Math.max(0, Math.min(1, value));

function Handset() {
  // Điện thoại chỉ minh họa. Phần văn bản bên cạnh cung cấp cùng thông tin cho trình đọc màn hình.
  return <div className="phone-studio" aria-hidden="true">
    <div className="pool-light" />
    <div className="phone-camera">
      <div className="handset">
        {[0, 1, 2, 3, 4, 5, 6].map(layer => <i key={layer} className="metal-layer" style={{ transform: `translateZ(${layer * 2 - 6}px)` }} />)}
        <div className="device-back"><div className="camera-island"><i /><i /><b /></div><Fingerprint size={40} strokeWidth={1} /></div>
        <div className="device-front">
          <div className="phone-display">
            <div className="phone-status"><span>9:41</span><i /><span><Signal /><Wifi /><BatteryFull /></span></div>
            <div className="phone-message">
              <div className="phone-contact"><ChevronLeft /><b>M</b><span>Minh</span></div>
              <p className="chat-bubble">Mẹ ơi, con là Minh. Mẹ chuyển giúp con <mark>20 triệu</mark> ngay nhé, <mark>đừng gọi lại.</mark></p>
              <div className="ai-caption"><ScanLine size={19} /><span>Đối chiếu qua số đã lưu trong danh bạ.</span></div>
            </div>
            <div className="phone-ticket">
              <span className="ticket-app"><Fingerprint size={20} /> Phút Một</span>
              <p>Lan gửi Minh</p><h3>Phiếu xác minh</h3>
              <div className="ticket-detail"><small>Yêu cầu chuyển tiền</small><strong>20.000.000</strong><span>đồng</span></div>
              <div className="phone-response"><CheckCheck size={18} /><div><small>Minh đã trả lời</small><b>Tôi không yêu cầu việc này.</b></div></div>
            </div>
            <i className="home-bar" />
          </div>
        </div>
      </div>
    </div>
  </div>;
}

export default function PhoneJourney() {
  const region = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = region.current;
    if (!root) return;
    const stage = root.querySelector<HTMLElement>(".journey-pin")!;
    const chapters = Array.from(root.querySelectorAll<HTMLElement>(".journey-copy article"));
    const preference = window.matchMedia("(prefers-reduced-motion: reduce), (max-height: 540px)");
    let frame = 0;

    function paint() {
      frame = 0;
      if (!root) return;
      // Mẫu tĩnh là mặc định nếu thiết bị yêu cầu giảm chuyển động hoặc màn hình quá thấp.
      root.classList.toggle("scrubbing", !preference.matches);
      const distance = root.offsetHeight - stage.offsetHeight;
      const p = limit(-root.getBoundingClientRect().top / Math.max(1, distance));
      // Máy quay trọn một vòng, màn hình thay nội dung lúc mặt lưng hướng về người xem.
      const turn = limit((p - 0.42) / 0.44);
      const eased = turn * turn * (3 - 2 * turn);
      root.style.setProperty("--yaw", (-16 + p * 16 + eased * 360).toFixed(2) + "deg");
      root.style.setProperty("--tilt", (-6 + p * 6).toFixed(2) + "deg");
      root.style.setProperty("--evidence", String(limit((p - 0.20) / 0.20)));
      root.dataset.screen = turn >= 0.5 ? "receipt" : "message";
      root.style.setProperty("--journey-progress", String(p));
      // Các câu có khoảng dừng để đọc. Độ mờ và độ nét phụ thuộc đúng vị trí cuộn.
      const values = [
        1 - limit((p - 0.10) / 0.13),
        Math.min(limit((p - 0.23) / 0.12), 1 - limit((p - 0.54) / 0.11)),
        limit((p - 0.65) / 0.14),
      ];
      chapters.forEach((chapter, index) => {
        const clarity = values[index];
        chapter.style.setProperty("--clarity", clarity.toFixed(3));
        chapter.style.setProperty("--blur", ((1 - clarity) * 6).toFixed(1) + "px");
        chapter.style.setProperty("--lift", ((1 - clarity) * 12).toFixed(1) + "px");
      });
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    paint();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    preference.addEventListener("change", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      preference.removeEventListener("change", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <section ref={region} className="phone-journey" aria-label="Từ tin nhắn của Lan đến phiếu xác minh của Minh">
    <div className="journey-pin">
      <div className="journey-inner story-shell">
        <div className="story-column">
          <div className="journey-copy">
            <article><p>Tin nhắn của Lan</p><h1>Một phút <br />trước khi <br /><span>chuyển tiền.</span></h1>
              <div>Một tin nhắn mang tên Minh. Một yêu cầu chuyển 20 triệu. Lan có nên tin?</div></article>
            <article><p>Đọc lại bằng chứng</p><h2>Vì sao lại <br /><span>“đừng gọi lại”?</span></h2>
              <div>Gemini trích lời thúc giục. Lan có thể gọi Minh qua số quen thuộc để kiểm tra.</div></article>
            <article><p>Phiếu Lan gửi Minh</p><h2>Minh nhận phiếu <br /><span>20 triệu.</span></h2>
              <div>Minh chỉ thấy hành động và số tiền Lan chọn chia sẻ. Minh trả lời: “Tôi không yêu cầu việc này.”</div></article>
          </div>
          <div className="journey-actions"><Link className="action-link" href="/kiem-tra">Kiểm tra tin nhắn <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link href="/kiem-tra?mau=minh">Dùng tin mẫu</Link></div>
        </div>
        <Handset />
        <div className="journey-track" aria-hidden="true"><span>Cuộn để đọc tiếp ↓</span><i /><span>Phiếu của Minh</span></div>
      </div>
    </div>
    <span id="cach-hoat-dong" className="journey-anchor evidence-anchor" aria-hidden="true" />
    <span id="hoi-nguoi-than" className="journey-anchor receipt-anchor" aria-hidden="true" />
  </section>;
}
