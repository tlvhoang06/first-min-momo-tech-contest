"use client";

import { useRef, useState } from "react";
import type { AnalyzeRequest, AnalyzeResponse } from "@/types/api";
import { analyzeContent } from "@/lib/api-client";
import { InputPanel } from "@/components/InputPanel";
import { AnalysisResultCard } from "@/components/AnalysisResultCard";

const LOADING_MESSAGES = [
  "Đang đọc nội dung và bóc tách thực thể...",
  "Đang đối chiếu chiến dịch lừa đảo đã xác nhận...",
  "Đang phân tích kịch bản và dự đoán nước đi tiếp theo...",
];

export default function HomePage() {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);

  const handleAnalyze = async (req: AnalyzeRequest) => {
    setIsLoading(true);
    setApiError(null);
    setLoadingStepIdx(0);

    const t1 = setTimeout(() => setLoadingStepIdx(1), 260);
    const t2 = setTimeout(() => setLoadingStepIdx(2), 520);

    try {
      const data = await analyzeContent(req);
      setResult(data);
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Có lỗi khi phân tích nội dung. Vui lòng thử lại."
      );
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      setIsLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:pt-12">
      {/* Left-aligned Editorial Opening (Zero template eyebrow pill, zero partial color-swap) */}
      <header className="mb-7 max-w-2xl">
        <h1 className="text-[28px] font-extrabold leading-[1.2] tracking-tight text-[#d82d8b] sm:text-[38px]">
          Kiểm tra tin nhắn, đường link nghi ngờ ngay từ phút đầu
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-slate-600">
          Dán tin nhắn hoặc tải ảnh chụp màn hình lên FirstMin. Hệ thống đối chiếu với các chiến dịch lừa đảo đang diễn ra, báo trước nước đi tiếp theo của kẻ gian và đọc lời khuyên trấn an bằng giọng nói.
        </p>
      </header>

      <InputPanel
        isLoading={isLoading}
        loadingStep={LOADING_MESSAGES[loadingStepIdx]}
        onAnalyze={handleAnalyze}
      />

      {apiError && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          {apiError}
        </div>
      )}

      {result && (
        <div ref={resultRef} className="mt-7 scroll-mt-20">
          <AnalysisResultCard
            result={result}
            onReset={() => {
              setResult(null);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      )}
    </main>
  );
}
