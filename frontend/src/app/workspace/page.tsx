"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import type { ReportRequest } from "@/types/api";

type StoredReport = ReportRequest & {
  report_id: string;
  campaign_id: string;
  created_at: string;
};

const STORAGE_KEY = "firstmin_mock_reports_v1";

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export default function WorkspacePage() {
  const raw = useSyncExternalStore(
    subscribeStorage,
    () => window.localStorage.getItem(STORAGE_KEY) ?? "[]",
    () => "[]"
  );

  const reports = useMemo<StoredReport[]>(() => {
    try {
      return JSON.parse(raw) as StoredReport[];
    } catch {
      return [];
    }
  }, [raw]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white divide-y divide-slate-200">
        <header className="px-6 py-6">
          <p className="text-xs font-bold text-slate-500">FirstMin · Màn hình 3</p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#d82d8b]">
            FraudOps Workspace (Đội vận hành Fintech)
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            Khu vực này sẽ hoàn thiện ở bước tiếp theo với đăng nhập tài khoản dùng thử, Hộp báo cáo chuẩn hóa, Bảng chiến dịch và chốt Chuyên viên duyệt cảnh báo quay ngược lại người dùng.
          </p>
        </header>

        <section className="px-6 py-6">
          <h2 className="text-sm font-bold text-slate-900">
            Báo cáo ẩn danh vừa nhận từ màn hình Kiểm tra ({reports.length})
          </h2>

          {reports.length === 0 ? (
            <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              Chưa có báo cáo mới. Hãy kiểm tra một tình huống ở trang chủ rồi bấm{" "}
              <strong>“Báo cáo giúp bảo vệ người khác”</strong> để kiểm tra luồng dữ liệu.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200">
              {reports.map((r) => (
                <div key={r.report_id} className="p-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-700">
                      {r.report_id} / {r.campaign_id}
                    </span>
                    <span className="font-bold text-rose-700">
                      Bước {r.kill_chain_stage} trên 4
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {r.suspected_scenario_name}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6">
            <Link
              href="/"
              className="text-sm font-bold text-[#b51d70] hover:underline"
            >
              Quay lại màn hình Kiểm tra
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
