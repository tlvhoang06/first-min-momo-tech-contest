"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function ScrollStory({ children }: { children: ReactNode }) {
  const story = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = story.current;
    if (!root || !("IntersectionObserver" in window)) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    // HTML hiển thị sẵn. Chỉ thêm hiệu ứng cho từng phần khi nó đi vào tầm nhìn.
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const target = entry.target as HTMLElement;
        target.classList.add("story-seen");
        observer.unobserve(target); // Cuộn ngược vẫn đọc được nội dung ngay.
      }
    }, { threshold: 0.12 });
    const targets = root.querySelectorAll<HTMLElement>("[data-reveal]");
    function observe() {
      observer.disconnect();
      for (const target of targets) {
        if (motion.matches) target.classList.add("story-seen");
        else if (!target.classList.contains("story-seen")) observer.observe(target);
      }
    }
    observe();
    motion.addEventListener("change", observe);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", observe);
    };
  }, []);

  return <main ref={story} className="intro">{children}</main>;
}
