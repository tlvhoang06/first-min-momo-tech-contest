"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import type { FamilyAlertResponse } from "@/types/api";

const STORAGE_KEY = "firstmin_mock_family_alerts_v1";

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export default function FamilyPage() {
  const raw = useSyncExternalStore(
    subscribeStorage,
    () => window.localStorage.getItem(STORAGE_KEY) ?? "[]",
    () => "[]"
  );

  const alerts = useMemo<FamilyAlertResponse[]>(() => {
    try {
      return JSON.parse(raw) as FamilyAlertResponse[];
    } catch {
      return [];
    }
  }, [raw]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white divide-y divide-slate-200">
        <header className="px-6 py-6">
          <p className="text-xs font-bold text-teal-700">FirstMin · Màn hình 2</p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#d82d8b]">
            Bảo hộ gia đình (Family Co-Sign)
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            Khu vực này sẽ hoàn thiện ở bước tiếp theo với 2 chế độ đồng bộ Realtime: Ví chế độ an toàn cho Bố/Mẹ và màn hình Con cái bấm Chặn hoặc Phê duyệt tức thì.
          </p>
        </header>

        <section className="px-6 py-6">
          <h2 className="text-sm font-bold text-slate-900">
            Thẻ Rủi Ro vừa nhận từ màn hình Kiểm tra ({alerts.length})
          </h2>

          {alerts.length === 0 ? (
            <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              Chưa có cảnh báo nào. Hãy kiểm tra một tình huống ở trang chủ rồi bấm{" "}
              <strong>“Gửi cho Con hoặc Người bảo hộ”</strong> để xem dữ liệu xuất hiện tại đây.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200">
              {alerts.map((a) => (
                <div key={a.alert_id} className="p-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-teal-800">
                      {a.alert_id} — {a.payload?.sender_label} gửi {a.payload?.guardian_label}
                    </span>
                    <span className="font-bold text-amber-800">{a.status}</span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {a.payload?.summary}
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
