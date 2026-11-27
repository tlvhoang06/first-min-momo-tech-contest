"use client";

import { useRef, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import type { AnalyzeRequest, DemoScenarioPreset } from "@/types/api";
import { DEMO_SCENARIOS } from "@/lib/mock-engine";

interface InputPanelProps {
  isLoading: boolean;
  loadingStep: string;
  onAnalyze: (req: AnalyzeRequest) => Promise<void>;
}

const RISK_DOT: Record<
  DemoScenarioPreset["riskHint"],
  { label: string; dotClass: string; textClass: string }
> = {
  DANGER: {
    label: "Nguy hiểm",
    dotClass: "bg-red-600",
    textClass: "text-red-700",
  },
  VERIFY: {
    label: "Cần kiểm chứng",
    dotClass: "bg-amber-500",
    textClass: "text-amber-800",
  },
  SAFE: {
    label: "An toàn",
    dotClass: "bg-emerald-600",
    textClass: "text-emerald-700",
  },
};

export function InputPanel({ isLoading, loadingStep, onAnalyze }: InputPanelProps) {
  const [activeTab, setActiveTab] = useState<"text" | "image">("text");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (file: File | null) => {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Vui lòng chọn tệp ảnh định dạng PNG, JPG hoặc WEBP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Ảnh vượt quá 5MB, vui lòng chọn ảnh nhẹ hơn.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageBase64(String(reader.result));
      setImageName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const hasText = text.trim().length > 0;
    const hasUrl = url.trim().length > 0;
    const hasImage = Boolean(imageBase64);

    if (!hasText && !hasUrl && !hasImage) {
      setError(
        "Hãy dán nội dung tin nhắn, đường link hoặc tải ảnh chụp màn hình cần kiểm tra."
      );
      return;
    }

    const input_type: AnalyzeRequest["input_type"] = hasImage
      ? hasText || hasUrl
        ? "mixed"
        : "image"
      : hasUrl && !hasText
        ? "link"
        : hasUrl && hasText
          ? "mixed"
          : "text";

    await onAnalyze({
      input_type,
      text: hasText ? text.trim() : undefined,
      url: hasUrl ? url.trim() : undefined,
      image_base64: imageBase64 ?? undefined,
    });
  };

  const handleRunDemo = async (preset: DemoScenarioPreset) => {
    setError(null);
    setActiveTab("text");
    setText(preset.text);
    setUrl(preset.url ?? "");
    setImageBase64(null);
    setImageName(null);

    await onAnalyze({
      input_type: preset.input_type,
      text: preset.text,
      url: preset.url,
      demo_case_id: preset.id,
    });
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {/* Segmented Header Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3 sm:px-6">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("text")}
            className={`min-h-[40px] rounded-lg px-3.5 py-2 text-sm font-bold transition-colors ${
              activeTab === "text"
                ? "bg-white text-slate-950 shadow-xs ring-1 ring-slate-200"
                : "text-slate-600 hover:text-slate-950"
            }`}
          >
            Tin nhắn hoặc đường link
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("image")}
            className={`min-h-[40px] rounded-lg px-3.5 py-2 text-sm font-bold transition-colors ${
              activeTab === "image"
                ? "bg-white text-slate-950 shadow-xs ring-1 ring-slate-200"
                : "text-slate-600 hover:text-slate-950"
            }`}
          >
            Ảnh chụp màn hình
          </button>
        </div>

        {(text || url || imageBase64) && !isLoading && (
          <button
            type="button"
            onClick={() => {
              setText("");
              setUrl("");
              setImageBase64(null);
              setImageName(null);
              setError(null);
            }}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            Xóa hết
          </button>
        )}
      </div>

      {/* Main Composer */}
      <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
        {activeTab === "text" ? (
          <>
            <div>
              <label
                htmlFor="scam-text-input"
                className="mb-1.5 block text-sm font-bold text-slate-800"
              >
                Nội dung tin nhắn Zalo, SMS hoặc lời người lạ vừa nói
              </label>
              <textarea
                id="scam-text-input"
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Dán nguyên văn tin nhắn vào đây. Ví dụ: Công an phường gọi báo hồ sơ VNeID bị lỗi, yêu cầu bấm link trong 2 giờ..."
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-[16px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#d82d8b] focus:outline-none focus:ring-3 focus:ring-pink-100"
              />
            </div>

            <div>
              <label
                htmlFor="scam-url-input"
                className="mb-1.5 block text-sm font-bold text-slate-800"
              >
                Đường link đi kèm{" "}
                <span className="font-normal text-slate-500">(không bắt buộc)</span>
              </label>
              <input
                id="scam-url-input"
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://dichvucong-vneid.vip/..."
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#d82d8b] focus:outline-none focus:ring-3 focus:ring-pink-100"
              />
            </div>
          </>
        ) : (
          <div>
            <label className="mb-1.5 block text-sm font-bold text-slate-800">
              Ảnh chụp tin nhắn Zalo, giấy triệu tập hoặc mã QR
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
            />

            {!imageBase64 ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileChange(e.dataTransfer.files?.[0] ?? null);
                }}
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center transition-colors hover:border-[#d82d8b] hover:bg-pink-50/20"
              >
                <Upload className="mb-2.5 h-6 w-6 text-[#d82d8b]" />
                <p className="text-sm font-bold text-slate-800">
                  Chọn ảnh từ máy hoặc kéo thả vào đây
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  PNG, JPG, WEBP tối đa 5MB
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-2 pb-2">
                  <span className="truncate text-xs font-semibold text-slate-600">
                    {imageName}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setImageBase64(null);
                      setImageName(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 hover:text-red-700"
                  >
                    <X className="h-3.5 w-3.5" />
                    Gỡ ảnh
                  </button>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageBase64}
                  alt="Ảnh chụp màn hình cần kiểm tra"
                  className="max-h-64 w-full rounded-lg bg-white object-contain"
                />
              </div>
            )}

            <div className="mt-3">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Ghi chú thêm nếu cần (ví dụ: Số lạ gọi xưng công an phường...)"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#d82d8b] focus:outline-none focus:ring-3 focus:ring-pink-100"
              />
            </div>
          </div>
        )}

        {error && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800 ring-1 ring-red-200">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Phân tích ẩn danh — FirstMin không lưu thông tin cá nhân của bạn.
          </p>
          <button
            type="submit"
            disabled={isLoading}
            className="min-h-[48px] inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d82d8b] px-6 py-3 text-[15px] font-bold text-white transition-colors hover:bg-[#be1f76] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{loadingStep}</span>
              </>
            ) : (
              <span>Kiểm tra ngay</span>
            )}
          </button>
        </div>
      </form>

      {/* 4 Sample Scenarios — Clean Ledger Rows (No Puffy Cards) */}
      <div className="border-t border-slate-200 bg-slate-50/50 px-5 py-4 sm:px-6">
        <p className="mb-2.5 text-sm font-bold text-slate-800">
          Hoặc bấm thử 1 trong 4 tình huống thực tế
        </p>

        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {DEMO_SCENARIOS.map((preset) => {
            const status = RISK_DOT[preset.riskHint];
            return (
              <button
                key={preset.id}
                type="button"
                disabled={isLoading}
                onClick={() => handleRunDemo(preset)}
                className="group flex min-h-[56px] w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-pink-50/40 disabled:opacity-60"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 group-hover:text-[#b51d70]">
                    {preset.title}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {preset.subtitle}
                  </p>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold ${status.textClass}`}
                >
                  <span className={`h-2 w-2 rounded-full ${status.dotClass}`} />
                  {status.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
