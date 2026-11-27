"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Flag,
  HeartHandshake,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import type {
  AnalyzeResponse,
  FamilyAlertResponse,
  PsychologicalTactic,
  ReportResponse,
} from "@/types/api";
import { sendFamilyAlert, submitReport } from "@/lib/api-client";
import { VoiceCoachPlayer } from "./VoiceCoachPlayer";

interface AnalysisResultCardProps {
  result: AnalyzeResponse;
  onReset: () => void;
}

const KILL_CHAIN_STEPS = [
  { step: 1, title: "Tiếp cận", desc: "Nhắn tin, gọi lạ" },
  { step: 2, title: "Tạo niềm tin", desc: "Giả danh, mồi nhỏ" },
  { step: 3, title: "Gây áp lực", desc: "Hù dọa, cô lập" },
  { step: 4, title: "Đòi tiền / OTP", desc: "Chiếm đoạt tài sản" },
];

const TACTIC_LABELS: Record<
  PsychologicalTactic,
  { label: string; desc: string }
> = {
  GIẢ_QUYỀN_LỰC: {
    label: "Giả danh quyền lực",
    desc: "Mạo danh công an, ngân hàng hoặc cơ quan nhà nước",
  },
  GẤP_GÁP_GIẢ: {
    label: "Tạo gấp gáp giả",
    desc: "Ép xử lý trong 15 phút – 2 giờ để không kịp kiểm chứng",
  },
  CÔ_LẬP_BÍ_MẬT: {
    label: "Cô lập bí mật",
    desc: "Cấm kể cho con cái hoặc người nhà với cớ 'chuyên án mật'",
  },
  ĐE_DỌA_PHÁP_LÝ: {
    label: "Đe dọa pháp lý",
    desc: "Dọa khóa tài khoản, triệu tập hoặc khởi tố",
  },
  MỒI_NHỬ_LỢI_NHUẬN: {
    label: "Mồi nhử lợi nhuận",
    desc: "Hứa hoa hồng cao bất thường, trả lãi nhỏ ban đầu để dẫn dụ",
  },
  KHẨN_CẤP_NGƯỜI_THÂN: {
    label: "Giả người thân cấp cứu",
    desc: "Dựng tình huống tai nạn hoặc vay gấp để thúc chuyển tiền",
  },
};

function renderHighlightedTranscript(
  transcript: string,
  quotes: string[]
): React.ReactNode {
  const validQuotes = quotes.filter((q) => q.trim().length > 0);
  if (!validQuotes.length) return transcript;

  const escaped = validQuotes.map((q) =>
    q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = transcript.split(regex);

  return parts.map((part, idx) => {
    const isMatch = validQuotes.some(
      (q) => q.toLowerCase() === part.toLowerCase()
    );
    if (isMatch) {
      return (
        <mark
          key={idx}
          className="rounded bg-rose-200/85 px-1 py-0.5 font-semibold text-rose-950"
        >
          {part}
        </mark>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function AnalysisResultCard({ result, onReset }: AnalysisResultCardProps) {
  const [reportLoading, setReportLoading] = useState(false);
  const [reportDone, setReportDone] = useState<ReportResponse | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);

  const [familyModalOpen, setFamilyModalOpen] = useState(false);
  const [senderLabel, setSenderLabel] = useState("Mẹ (Cô Lan)");
  const [guardianLabel, setGuardianLabel] = useState("Con trai (Minh)");
  const [familyLoading, setFamilyLoading] = useState(false);
  const [familyDone, setFamilyDone] = useState<FamilyAlertResponse | null>(null);

  const riskConfig = {
    DANGER: {
      badge: "Nguy hiểm",
      headline: "Rất có khả năng là lừa đảo — Dừng thao tác ngay",
      bannerBg: "bg-red-700 text-white",
      pillBg: "bg-red-900/50 text-white",
      icon: AlertOctagon,
    },
    VERIFY: {
      badge: "Cần kiểm chứng",
      headline: "Có dấu hiệu bất thường — Chưa vội chuyển tiền",
      bannerBg: "bg-amber-600 text-white",
      pillBg: "bg-amber-900/35 text-white",
      icon: AlertTriangle,
    },
    SAFE: {
      badge: "An toàn",
      headline: "Chưa phát hiện dấu hiệu kịch bản lừa đảo",
      bannerBg: "bg-emerald-700 text-white",
      pillBg: "bg-emerald-950/35 text-white",
      icon: ShieldCheck,
    },
  }[result.risk_level];

  const RiskIcon = riskConfig.icon;

  const hasEntities =
    result.extracted_entities.phones.length > 0 ||
    result.extracted_entities.domains.length > 0 ||
    result.extracted_entities.bank_accounts.length > 0 ||
    result.extracted_entities.suspicious_codes.length > 0;

  const handleSubmitReport = async () => {
    setReportLoading(true);
    setReportError(null);
    try {
      const res = await submitReport({
        analysis_id: result.analysis_id,
        raw_content: result.original_transcript,
        suspected_scenario_name:
          result.suspected_scenario?.name ?? "Nội dung nghi ngờ từ người dùng",
        kill_chain_stage: result.kill_chain_stage,
        extracted_entities: result.extracted_entities,
      });
      setReportDone(res);
    } catch (err) {
      setReportError(
        err instanceof Error ? err.message : "Không thể gửi báo cáo lúc này."
      );
    } finally {
      setReportLoading(false);
    }
  };

  const handleSendFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    setFamilyLoading(true);
    try {
      const res = await sendFamilyAlert({
        alert_type: "SCAM_CHECK_SHARE",
        sender_label: senderLabel.trim() || "Người thân",
        guardian_label: guardianLabel.trim() || "Người bảo hộ",
        summary:
          result.suspected_scenario?.name ??
          "Cần người thân kiểm chứng một tin nhắn đáng ngờ",
        risk_level: result.risk_level,
        analysis_id: result.analysis_id,
      });
      setFamilyDone(res);
      setFamilyModalOpen(false);
    } finally {
      setFamilyLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Verified Campaign Alert Banner (Closed-Loop Proof) */}
      {result.matched_verified_campaign && (
        <div className="rounded-2xl border border-red-300 bg-red-50 px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-red-800">
                <span className="rounded bg-red-700 px-2 py-0.5 text-white">
                  Chiến dịch đã được đội vận hành xác nhận
                </span>
                <span className="font-mono">
                  {result.matched_verified_campaign.id}
                </span>
                <span>
                  ({result.matched_verified_campaign.report_count} người đã báo cáo)
                </span>
              </div>
              <p className="mt-1.5 text-[15px] font-bold leading-snug text-red-950">
                {result.matched_verified_campaign.verified_warning}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Single Authoritative Inspection Dossier (Hairline Dividers, Zero Nested Card Clutter) */}
      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white divide-y divide-slate-200">
        {/* 1. Verdict Header (3 levels, no fake %) */}
        <header className={`px-5 py-5 sm:px-7 sm:py-6 ${riskConfig.bannerBg}`}>
          <div className="flex items-start gap-3.5">
            <RiskIcon className="mt-0.5 h-7 w-7 shrink-0 text-white" />
            <div>
              <span
                className={`inline-block rounded-md px-2.5 py-0.5 text-xs font-bold ${riskConfig.pillBg}`}
              >
                Mức rủi ro: {riskConfig.badge}
              </span>
              <h2 className="mt-1.5 text-xl font-extrabold leading-snug sm:text-2xl">
                {riskConfig.headline}
              </h2>
              {result.suspected_scenario && (
                <p className="mt-1.5 text-sm text-white/90">
                  Kịch bản nghi ngờ:{" "}
                  <strong className="font-bold text-white">
                    {result.suspected_scenario.name}
                  </strong>{" "}
                  — {result.suspected_scenario.group}
                </p>
              )}
            </div>
          </div>
        </header>

        {/* 2. Voice De-escalation Coach */}
        <VoiceCoachPlayer
          script={result.voice_coach_script_vi}
          riskLevel={result.risk_level}
        />

        {/* 3. Next Move Prediction (Focal Point of FirstMin) */}
        <section
          className={`px-5 py-5 sm:px-7 ${
            result.risk_level === "SAFE" ? "bg-white" : "bg-pink-50/55"
          }`}
        >
          <h3 className="text-sm font-bold text-[#a51c68]">
            {result.risk_level === "SAFE"
              ? "Lưu ý an toàn tiếp theo"
              : "Cảnh báo trước: Nước đi tiếp theo kẻ gian thường làm"}
          </h3>
          <p className="mt-1.5 text-[16px] leading-[1.7] font-semibold text-slate-900">
            {result.next_move_prediction}
          </p>
        </section>

        {/* 4. 4-Stage Kill-Chain Timeline */}
        {result.kill_chain_stage > 0 && (
          <section className="px-5 py-5 sm:px-7">
            <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Vị trí hiện tại trong kịch bản lừa đảo
              </h3>
              <span className="text-xs font-bold text-rose-700">
                Đang ở bước {result.kill_chain_stage} trên 4
              </span>
            </div>

            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {KILL_CHAIN_STEPS.map((item) => {
                const isCurrent = item.step === result.kill_chain_stage;
                const isPassed = item.step < result.kill_chain_stage;
                return (
                  <li
                    key={item.step}
                    className={`rounded-xl border px-3.5 py-3 ${
                      isCurrent
                        ? "border-rose-500 bg-rose-50/80"
                        : isPassed
                          ? "border-slate-300 bg-white"
                          : "border-slate-200 bg-slate-50/70 text-slate-400"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-mono text-xs font-bold ${
                          isCurrent
                            ? "text-rose-700"
                            : isPassed
                              ? "text-slate-700"
                              : "text-slate-400"
                        }`}
                      >
                        Bước {item.step}
                      </span>
                      {isCurrent && (
                        <span className="h-2 w-2 rounded-full bg-rose-600" />
                      )}
                    </div>
                    <p
                      className={`mt-1 text-sm font-bold ${
                        isCurrent || isPassed
                          ? "text-slate-950"
                          : "text-slate-500"
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500">{item.desc}</p>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {/* 5. Highlighted Evidence */}
        {result.original_transcript && (
          <section className="px-5 py-5 sm:px-7">
            <h3 className="text-sm font-bold text-slate-900">
              Bằng chứng đáng ngờ được tô sáng
            </h3>
            <div className="mt-3 rounded-xl bg-slate-50 p-4 text-[15px] leading-[1.75] text-slate-800 whitespace-pre-wrap ring-1 ring-slate-200/80">
              {renderHighlightedTranscript(
                result.original_transcript,
                result.highlighted_evidence.map((e) => e.quote)
              )}
            </div>

            {result.highlighted_evidence.length > 0 && (
              <ul className="mt-3.5 space-y-2">
                {result.highlighted_evidence.map((item, idx) => (
                  <li key={idx} className="text-sm leading-relaxed text-slate-700">
                    <span className="font-semibold text-slate-950">
                      “{item.quote}”
                    </span>{" "}
                    — {item.reason}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* 6. Psychological Tactics & Deterministic Forensics */}
        {(result.psychological_tactics.length > 0 ||
          result.forensics_flags.length > 0) && (
          <section className="grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-2 md:divide-x md:divide-y-0">
            {result.psychological_tactics.length > 0 && (
              <div className="px-5 py-5 sm:px-7">
                <h3 className="text-sm font-bold text-slate-900">
                  Đòn thao túng tâm lý đang được dùng
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {result.psychological_tactics.map((tactic) => {
                    const info = TACTIC_LABELS[tactic];
                    return (
                      <li key={tactic} className="text-sm">
                        <span className="font-bold text-rose-800">
                          {info.label}:
                        </span>{" "}
                        <span className="text-slate-600">{info.desc}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {result.forensics_flags.length > 0 && (
              <div className="px-5 py-5 sm:px-7">
                <h3 className="text-sm font-bold text-slate-900">
                  Dấu hiệu kỹ thuật phát hiện tự động
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {result.forensics_flags.map((flag, i) => (
                    <li key={i} className="text-sm">
                      <span className="font-bold text-amber-900">
                        {flag.label}:
                      </span>{" "}
                      <span className="text-slate-700">{flag.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* 7. Concrete Action Checklist & Extracted Entities */}
        <section className="px-5 py-5 sm:px-7">
          <h3 className="text-sm font-bold text-slate-900">
            Việc bạn nên làm ngay lúc này
          </h3>
          <ul className="mt-3 space-y-2.5">
            {result.action_checklist.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-[15px] leading-relaxed font-medium text-slate-800"
              >
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-700" />
                <span>{step}</span>
              </li>
            ))}
          </ul>

          {hasEntities && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="mb-2 text-xs font-semibold text-slate-500">
                Thực thể đã bóc tách để đối chiếu chiến dịch
              </p>
              <div className="flex flex-wrap gap-2">
                {result.extracted_entities.domains.map((d) => (
                  <span
                    key={d}
                    className="rounded-md bg-red-50 px-2.5 py-1 font-mono text-xs font-semibold text-red-800 ring-1 ring-red-200"
                  >
                    Domain: {d}
                  </span>
                ))}
                {result.extracted_entities.phones.map((p) => (
                  <span
                    key={p}
                    className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-800"
                  >
                    SĐT: {p}
                  </span>
                ))}
                {result.extracted_entities.bank_accounts.map((b) => (
                  <span
                    key={b}
                    className="rounded-md bg-amber-50 px-2.5 py-1 font-mono text-xs font-semibold text-amber-900 ring-1 ring-amber-200"
                  >
                    STK: {b}
                  </span>
                ))}
                {result.extracted_entities.suspicious_codes.map((c) => (
                  <span
                    key={c}
                    className="rounded-md bg-red-100 px-2.5 py-1 font-mono text-xs font-bold text-red-900"
                  >
                    Cú pháp: {c}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 8. Two Loop-Closing Actions */}
        <footer className="bg-slate-50/70 px-5 py-5 sm:px-7">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setFamilyModalOpen(true)}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-teal-800 active:scale-[0.99]"
            >
              <HeartHandshake className="h-4 w-4" />
              <span>Gửi cho Con hoặc Người bảo hộ</span>
            </button>

            <button
              type="button"
              disabled={reportLoading || Boolean(reportDone)}
              onClick={handleSubmitReport}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#d82d8b] bg-white px-5 py-3 text-sm font-bold text-[#b51d70] transition-colors hover:bg-pink-50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {reportLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : reportDone ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              ) : (
                <Flag className="h-4 w-4" />
              )}
              <span>
                {reportDone
                  ? "Đã gửi báo cáo ẩn danh"
                  : "Báo cáo giúp bảo vệ người khác"}
              </span>
            </button>
          </div>

          {reportError && (
            <p className="mt-3 text-sm font-medium text-red-700">{reportError}</p>
          )}

          {reportDone && (
            <div className="mt-3 flex flex-col justify-between gap-2 rounded-xl bg-white p-3.5 text-sm text-slate-800 ring-1 ring-slate-200 sm:flex-row sm:items-center">
              <div>
                <p className="font-bold text-slate-950">
                  Đã ghi nhận báo cáo {reportDone.report_id} vào chiến dịch{" "}
                  <span className="font-mono text-[#b51d70]">
                    {reportDone.campaign_id}
                  </span>
                </p>
                <p className="text-xs text-slate-600">{reportDone.message}</p>
              </div>
              <Link
                href="/workspace"
                className="min-h-[36px] inline-flex shrink-0 items-center justify-center rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                Xem trong Workspace
              </Link>
            </div>
          )}

          {familyDone && (
            <div className="mt-3 flex flex-col justify-between gap-2 rounded-xl bg-white p-3.5 text-sm text-slate-800 ring-1 ring-teal-200 sm:flex-row sm:items-center">
              <div>
                <p className="font-bold text-teal-950">
                  Đã gửi Thẻ Rủi Ro ({familyDone.alert_id}) sang máy Người bảo hộ
                </p>
                <p className="text-xs text-slate-600">
                  Người thân có thể xem ngay bằng chứng và gọi lại xác minh.
                </p>
              </div>
              <Link
                href="/family"
                className="min-h-[36px] inline-flex shrink-0 items-center justify-center rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-800"
              >
                Mở trang Bảo hộ
              </Link>
            </div>
          )}

          <div className="mt-4">
            <button
              type="button"
              onClick={onReset}
              className="text-xs font-semibold text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline"
            >
              Kiểm tra một nội dung khác
            </button>
          </div>
        </footer>
      </article>

      {/* Family Share Modal */}
      {familyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-950">
                Gửi Thẻ Rủi Ro cho người thân
              </h3>
              <button
                type="button"
                onClick={() => setFamilyModalOpen(false)}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              FirstMin tóm tắt gọn dấu hiệu nguy hiểm và gửi ngay sang màn hình của Người bảo hộ.
            </p>

            <form onSubmit={handleSendFamily} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tên người gửi
                </label>
                <input
                  type="text"
                  value={senderLabel}
                  onChange={(e) => setSenderLabel(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Người bảo hộ nhận cảnh báo
                </label>
                <input
                  type="text"
                  value={guardianLabel}
                  onChange={(e) => setGuardianLabel(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setFamilyModalOpen(false)}
                  className="min-h-[44px] flex-1 rounded-xl border border-slate-300 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={familyLoading}
                  className="min-h-[44px] flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {familyLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Gửi cảnh báo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
