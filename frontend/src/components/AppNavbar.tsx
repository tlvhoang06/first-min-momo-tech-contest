"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { USE_MOCK } from "@/lib/api-client";

const NAV_ITEMS = [
  { href: "/", label: "Kiểm tra", mobileLabel: "Kiểm tra" },
  { href: "/family", label: "Bảo hộ gia đình", mobileLabel: "Gia đình" },
  { href: "/workspace", label: "FraudOps Workspace", mobileLabel: "Workspace" },
];

function FirstMinMark() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="9" fill="#d82d8b" />
      <circle
        cx="16"
        cy="16"
        r="9.25"
        stroke="white"
        strokeOpacity="0.35"
        strokeWidth="2"
      />
      <path
        d="M16 6.75A9.25 9.25 0 0 1 24.01 11.38"
        stroke="white"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M16 11V16L19.5 18"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AppNavbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <FirstMinMark />
          <div className="leading-none">
            <span className="text-[17px] font-extrabold tracking-tight text-slate-950">
              FirstMin
            </span>
            <span className="mt-0.5 hidden text-[11px] font-medium text-slate-500 sm:block">
              Chặn lừa đảo từ phút đầu
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`min-h-[40px] inline-flex items-center rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  isActive
                    ? "bg-pink-50 text-[#b51d70]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                }`}
              >
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.mobileLabel}</span>
              </Link>
            );
          })}
        </nav>

        <div
          title={
            USE_MOCK
              ? "Đang chạy Mock Engine (NEXT_PUBLIC_USE_MOCK=true)"
              : "Đang nối API Backend thật"
          }
          className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 md:inline-flex"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              USE_MOCK ? "bg-amber-500" : "bg-emerald-500"
            }`}
          />
          <span>{USE_MOCK ? "Chế độ thử nghiệm" : "API trực tiếp"}</span>
        </div>
      </div>
    </header>
  );
}
