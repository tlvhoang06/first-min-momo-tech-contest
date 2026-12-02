// Kiểu chung cho React và route Next.js. Tiền lưu theo đồng, tài khoản lưu chuỗi để giữ số 0 đầu.
export type Details = {
  actor?: string | null;
  action?: string | null;
  amount?: number | null;
  bank?: string | null;
  account?: string | null;
};
export type Finding = Details & {
  source: string;
  storagePath?: string;
  concern: boolean;
  mechanism: string;
  evidence: { quote: string; reason: string }[];
  next: string;
};
export type CaseFile = {
  id: string;
  source: string;
  details: Details;
  analysis: Finding | null;
  version: number;
};
export type Ticket = {
  id: string;
  case_id: string;
  sender: string;
  recipient: string;
  version: number;
  current_version: number;
  snapshot: Details;
  validity: string;
  outcome: string | null;
  claimed: boolean;
  method?: string;
  note?: string;
};
export const fields = {
  actor: "Người tự xưng",
  action: "Yêu cầu",
  amount: "Số tiền",
  bank: "Ngân hàng",
  account: "Tài khoản",
} as const;
export const mechanisms: Record<string, string> = {
  IMPERSONATION_TRANSFER: "Mạo danh để yêu cầu chuyển tiền",
  ADVANCE_FEE: "Yêu cầu đóng phí trước để nhận tiền",
  SECRET_REQUEST: "Yêu cầu tiết lộ mã hoặc mật khẩu",
  NONE: "Chưa xác định thủ đoạn",
};
export function fieldValue(key: string, value: unknown) {
  if (value == null || value === "") return "Chưa rõ"; // Thiếu dữ kiện trong nguồn.
  return key === "amount"
    ? Number(value).toLocaleString("vi-VN") + " đồng"
    : String(value);
}
