// Chỉ chạy Gemini thật với --live. Mỗi dòng kết quả ứng với đúng một đầu vào giả lập.
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
const cases = JSON.parse(
  await readFile(new URL("messages.json", import.meta.url), "utf8"),
);
if (!process.argv.includes("--live")) {
  console.log(
    cases.length +
      " ca sẵn sàng. Đặt PM_BASE_URL, URL/key công khai Supabase rồi dùng npm run eval:ai -- --live. Lệnh live dùng quota.",
  );
  process.exit(0);
}
const base = process.env.PM_BASE_URL;
if (!base) throw Error("Thiếu PM_BASE_URL của bản cần kiểm.");
const client = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false } },
);
const { data, error } = await client.auth.signInAnonymously();
if (error) throw error;
async function api(op, p) {
  const response = await fetch(new URL("/api/check", base), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + data.session.access_token,
    },
    body: JSON.stringify({ op, ...p }),
  });
  const result = await response.json();
  if (!response.ok)
    throw Error("HTTP " + response.status + ": " + result.error);
  return result;
}
let passed = 0;
for (const [index, c] of cases.entries()) {
  const start = Date.now();
  try {
    const { id } = await api("analyze", { source: c.text, key: randomUUID() });
    const { analysis: a } = await api("read", { id });
    const ok =
      a.amount === c.amount &&
      a.concern === c.concern &&
      a.evidence.every((e) => c.text.includes(e.quote)) &&
      (!c.account || a.account === c.account);
    passed += Number(ok);
    console.log(
      JSON.stringify({
        case: c.id,
        ok,
        latency_ms: Date.now() - start,
        amount: a.amount,
        concern: a.concern,
      }),
    );
  } catch (e) {
    console.log(JSON.stringify({ case: c.id, ok: false, error: e.message }));
  }
  if ((index + 1) % 4 === 0 && index + 1 < cases.length)
    await new Promise((resolve) => setTimeout(resolve, 61000)); // Giữ cùng giới hạn như người dùng thật.
}
console.log(
  "Đạt " +
    passed +
    "/" +
    cases.length +
    ". Bộ nhỏ này kiểm hồi quy; cần người đọc đánh giá ý nghĩa của lời khuyên.",
);
if (passed !== cases.length) process.exitCode = 1;
