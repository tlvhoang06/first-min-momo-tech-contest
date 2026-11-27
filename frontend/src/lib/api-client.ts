import type {
  AnalyzeRequest,
  AnalyzeResponse,
  FamilyAlertRequest,
  FamilyAlertResponse,
  ReportRequest,
  ReportResponse,
} from "@/types/api";
import {
  mockAnalyze,
  mockSendFamilyAlert,
  mockSubmitReport,
} from "./mock-engine";

export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");

async function postJson<TReq, TRes>(path: string, body: TReq): Promise<TRes> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "Lỗi kết nối máy chủ");
    throw new Error(`API ${path} failed (${res.status}): ${errText}`);
  }

  return (await res.json()) as TRes;
}

export async function analyzeContent(req: AnalyzeRequest): Promise<AnalyzeResponse> {
  if (USE_MOCK) {
    return mockAnalyze(req);
  }
  return postJson<AnalyzeRequest, AnalyzeResponse>("/api/analyze", req);
}

export async function submitReport(req: ReportRequest): Promise<ReportResponse> {
  if (USE_MOCK) {
    return mockSubmitReport(req);
  }
  return postJson<ReportRequest, ReportResponse>("/api/reports", req);
}

export async function sendFamilyAlert(
  req: FamilyAlertRequest
): Promise<FamilyAlertResponse> {
  if (USE_MOCK) {
    return mockSendFamilyAlert(req);
  }
  return postJson<FamilyAlertRequest, FamilyAlertResponse>("/api/family/alert", req);
}

