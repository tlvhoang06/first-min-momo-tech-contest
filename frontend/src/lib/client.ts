"use client";
import {
  createClient,
  type SupabaseClient,
  type Session,
} from "@supabase/supabase-js";
let db: SupabaseClient | undefined;
let pending: Promise<Session> | undefined;
export function auth() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key)
    throw Error(
      "Bản chạy này chưa kết nối Supabase. Hãy cấu hình URL và publishable key.",
    );
  return (db ??= createClient(url, key)); // Trình duyệt chỉ giữ khóa công khai và JWT của chính người dùng.
}
export async function session(): Promise<Session> {
  const client = auth();
  const { data, error } = await client.auth.getSession(); // Khôi phục danh tính đã đăng nhập khi F5.
  if (error) throw error;
  if (data.session) return data.session;
  if (!pending)
    pending = client.auth
      .signInAnonymously()
      .then(({ data, error }) => {
        if (error || !data.session)
          throw Error(
            "Không tạo được phiên khách. Kiểm tra kết nối và Anonymous Sign-Ins trong Supabase.",
          );
        return data.session;
      })
      .finally(() => {
        pending = undefined;
      });
  return pending;
}
export async function api<T>(
  op: string,
  p: Record<string, unknown> = {},
): Promise<T> {
  const token = (await session()).access_token;
  const res = await fetch("/api/check", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({ op, ...p }),
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok)
    throw Error(data.error || "Máy chủ chưa thực hiện được yêu cầu.");
  return data as T;
}
export function problem(e: unknown) {
  return e instanceof Error ? e.message : "Chưa kết nối được. Hãy thử lại.";
}
