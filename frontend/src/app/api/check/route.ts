import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { analyzeMessage } from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 60;
const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const reply = (
  data: unknown,
  status = 200,
  headers: Record<string, string> = {},
) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });

export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    pub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !pub)
    return reply({ error: "Máy chủ chưa kết nối Supabase." }, 503);
  const authorization = req.headers.get("authorization") ?? ""; // Xác thực JWT tại Supabase cho mọi thao tác.
  if (!authorization.startsWith("Bearer "))
    return reply({ error: "Cần đăng nhập." }, 401);
  const client = createClient(url, pub, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser(authorization.slice(7));
  if (authError || !user) return reply({ error: "Phiên đã hết hạn." }, 401);
  const raw = await req.text();
  if (raw.length > 2600000)
    return reply({ error: "Ảnh vượt kích thước cho phép." }, 413);
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return reply({ error: "Nội dung gửi sai định dạng." }, 422);
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload))
    return reply({ error: "Yêu cầu không hợp lệ." }, 422);
  const { op, ...p } = payload;
  if (typeof op !== "string") return reply({ error: "Thiếu thao tác." }, 422);
  try {
    if (op === "analyze") {
      const source = typeof p.source === "string" ? p.source : ""; // Kiểm dữ liệu trước khi tiêu quota.
      const img = p.image;
      if (
        !uuid.test(p.key) ||
        source.length > 8000 ||
        (!img && !source.trim()) ||
        (img &&
          (source ||
            !["image/png", "image/jpeg"].includes(img.mimeType) ||
            typeof img.data !== "string" ||
            !/^[A-Za-z0-9+/]+=*$/.test(img.data) ||
            img.data.length > 2500000))
      )
        return reply(
          {
            error:
              "Nhập tin tối đa 8.000 ký tự hoặc chọn một ảnh PNG/JPEG dưới 1,8 MB.",
          },
          422,
        );
      if (img) {
        const bytes = Buffer.from(img.data, "base64");
        if (
          !(img.mimeType === "image/png"
            ? bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
            : bytes.subarray(0, 3).toString("hex") === "ffd8ff")
        )
          return reply({ error: "Định dạng ảnh chưa hợp lệ." }, 422);
      }
      const secret = process.env.SUPABASE_SECRET_KEY;
      if (!secret || !process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL)
        return reply(
          { error: "Máy chủ chưa cấu hình dịch vụ phân tích." },
          503,
        );
      const admin = createClient(url, secret, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: ws, error: wsError } = await client.rpc("pm_workspace"); // Workspace lấy từ DB và JWT đã kiểm.
      if (wsError || !ws)
        return reply(
          { error: "Không xác định được không gian của phiên." },
          403,
        );
      const cap = Number(process.env.PM_DAILY_LIMIT || 20);
      const address = process.env.VERCEL
        ? (req.headers.get("x-vercel-forwarded-for") ?? "shared")
        : "local";
      const { data: job, error } = await admin.rpc("pm_reserve", {
        p_owner: user.id,
        p_key: p.key,
        p_hash: hash(JSON.stringify([source, img?.mimeType, img?.data])),
        p_ip: hash(address),
        p_daily: Number.isSafeInteger(cap) && cap > 0 ? cap : 20,
      });
      if (error?.code === "P0429")
        return reply(
          {
            error:
              "Đã đạt giới hạn lượt phân tích. Bạn vẫn có thể lưu bản nháp.",
          },
          429,
          { "Retry-After": /^\d+$/.test(error.details ?? "") ? error.details : "60" },
        );
      if (error) throw error;
      if (job.error)
        return reply(
          { error: "Lần gửi đang xử lý hoặc nội dung đã đổi." },
          409,
        );
      if (job.id) return reply({ id: job.id }); // Mạng thử lại sau khi đã lưu sẽ đọc đúng hồ sơ cũ.
      let stored = "";
      try {
        const a = await analyzeMessage(source, img);
        if (img) {
          // Đường dẫn do server sinh, không nhận bucket hoặc tên file do client gửi.
          const path =
            user.id +
            "/" +
            job.lease +
            (img.mimeType === "image/png" ? ".png" : ".jpg");
          const upload = await admin.storage
            .from("pm-sources")
            .upload(path, Buffer.from(img.data, "base64"), {
              contentType: img.mimeType,
              upsert: false,
            });
          if (upload.error) throw upload.error;
          stored = path;
          a.storagePath = path;
        }
        const done = await admin.rpc("pm_finish", {
          p_owner: user.id,
          p_ws: ws,
          p_key: p.key,
          p_lease: job.lease,
          p_source: a.source,
          p_analysis: a,
        });
        if (done.error) throw done.error;
        return reply({ id: done.data }, 201);
      } catch (e) {
        const failed = await admin.rpc("pm_finish", {
          p_owner: user.id,
          p_ws: ws,
          p_key: p.key,
          p_lease: job.lease,
          p_source: "",
          p_analysis: null,
        });
        if (stored && !failed.error)
          await admin.storage.from("pm-sources").remove([stored]); // Chỉ dọn khi đã xác nhận lượt này chưa commit.
        return reply(
          {
            error:
              e instanceof Error && /^Gemini HTTP|^Kết quả AI/.test(e.message)
                ? e.message
                : "Chưa nhận được kết quả AI. Nội dung vẫn ở đây.",
          },
          503,
        );
      }
    }
    if (op === "image" || op === "delete") {
      const { data: c } = await client
        .from("pm_cases")
        .select("analysis")
        .eq("id", p.id)
        .single(); // RLS chặn đọc chéo chủ.
      if (!c) return reply({ error: "Hồ sơ không khả dụng." }, 404);
      const path = c.analysis?.storagePath;
      if (op === "image") {
        if (typeof path !== "string")
          return reply({ error: "Chưa có ảnh cho hồ sơ này." }, 404);
        const { data, error } = await client.storage
          .from("pm-sources")
          .download(path);
        if (error || !data)
          return reply({ error: "Không đọc được ảnh riêng tư." }, 404);
        return reply({
          src:
            "data:" +
            data.type +
            ";base64," +
            Buffer.from(await data.arrayBuffer()).toString("base64"),
        });
      }
      const { error } = await client.rpc("pm_case_action", { op, p });
      if (error) return reply({ error: "Hồ sơ đã đổi. Hãy tải lại." }, 409);
      if (path && process.env.SUPABASE_SECRET_KEY) {
        const cleanup = await createClient(url, process.env.SUPABASE_SECRET_KEY)
          .storage.from("pm-sources")
          .remove([path]);
        if (cleanup.error)
          return reply(
            {
              error:
                "Hồ sơ đã xóa và quyền đọc ảnh đã thu hồi. Cần kiểm tra việc dọn tệp.",
            },
            503,
          );
      }
      return reply({ deleted: true });
    }
    if (
      op === "read" ||
      op === "history" ||
      op === "links" ||
      op === "recent"
    ) {
      const q =
        op === "read"
          ? client.from("pm_cases").select("*").eq("id", p.id).single()
          : op === "history"
            ? client
                .from("pm_versions")
                .select("version,details")
                .eq("case_id", p.id)
                .order("version")
            : op === "recent"
              ? client
                  .from("pm_cases")
                  .select("id,source,version")
                  .order("created_at", { ascending: false })
                  .limit(10)
              : client.from("pm_links").select("id,a,b").eq("active", true);
      const { data, error } = await q; // Chính sách RLS kiểm lại quyền ngay trong PostgreSQL.
      return error
        ? reply({ error: "Không đọc được dữ liệu của phiên này." }, 404)
        : reply(data);
    }
    const pair = ["invite", "accept", "confirm", "list", "unlink"].includes(op);
    const campaign = [
      "report",
      "withdraw",
      "match",
      "review",
      "publish",
      "retract",
    ].includes(op);
    if (
      !pair &&
      !campaign &&
      ![
        "inbox",
        "draft",
        "edit",
        "share",
        "delete",
        "respond",
        "revoke",
      ].includes(op)
    )
      return reply({ error: "Thao tác không hợp lệ." }, 422);
    const { data, error } = await client.rpc(
      pair ? "pm_pair" : campaign ? "pm_campaign" : "pm_case_action",
      { op, p },
    );
    if (error?.code === "P0429")
      return reply({ error: error.message }, 429, { "Retry-After": "60" });
    if (error)
      return reply(
        {
          error:
            error.code === "P0002"
              ? "Không tìm thấy trong phiên này."
              : error.code.startsWith("22")
                ? "Dữ liệu chưa đúng định dạng."
                : error.message,
        },
        error.code === "42501" ? 403 : error.code === "P0409" ? 409 : 422,
      );
    return reply(data);
  } catch {
    return reply({ error: "Không kết nối được dịch vụ. Hãy thử lại." }, 503);
  }
}
