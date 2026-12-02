export const dynamic = "force-dynamic";

export function GET() {
  // Phân biệt trang đã deploy với việc quản trị đã đặt đủ tên biến cần cho demo.
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && process.env.SUPABASE_SECRET_KEY &&
    process.env.GEMINI_API_KEY && process.env.GEMINI_MODEL);
  return Response.json({ application: "Phút Một", configured }, {
    status: configured ? 200 : 503, headers: { "Cache-Control": "no-store" },
  });
}
