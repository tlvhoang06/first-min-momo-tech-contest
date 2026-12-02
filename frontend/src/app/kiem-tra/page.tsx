import CheckForm from "./check-form";

export const metadata = { title: "Kiểm tra tin nhắn · Phút Một" };

export default async function CheckPage({ searchParams }: { searchParams: Promise<{ case?: string; mau?: string }> }) {
  // Mã hồ sơ cũ ưu tiên hơn tin mẫu. React mở lại biểu mẫu khi đi từ hồ sơ sang một tin mới.
  const params = await searchParams;
  const caseId = typeof params.case === "string" ? params.case : undefined;
  const useSample = !caseId && params.mau === "minh";
  return <CheckForm key={caseId || (useSample ? "sample" : "new")} caseId={caseId} useSample={useSample} />;
}
