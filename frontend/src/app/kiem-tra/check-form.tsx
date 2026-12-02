"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ImagePlus, PhoneCall, ScanText } from "lucide-react";
import { api, problem } from "@/lib/client";
import {
  fields,
  fieldValue,
  type CaseFile,
  type Details,
} from "@/lib/analysis";

const sample =
  "Mẹ ơi, con là Minh. Mẹ chuyển giúp con 20 triệu ngay nhé, đừng gọi lại.";
const names = Object.keys(fields) as (keyof Details)[];
function Source({ file }: { file: CaseFile }) {
  const parts: React.ReactNode[] = [];
  let end = 0;
  const spans = (file.analysis?.evidence ?? [])
    .map((e) => ({ at: file.source.indexOf(e.quote), quote: e.quote }))
    .filter((e) => e.at >= 0)
    .sort((a, b) => a.at - b.at || b.quote.length - a.quote.length);
  for (const s of spans) {
    if (s.at < end) continue;
    parts.push(file.source.slice(end, s.at), <mark key={s.at}>{s.quote}</mark>);
    end = s.at + s.quote.length;
  }
  return (
    <blockquote>
      {parts}
      {file.source.slice(end)}
    </blockquote>
  ); // Khoanh đúng vị trí của trích dẫn đã kiểm.
}
export default function CheckForm({ useSample, caseId }: { useSample: boolean; caseId?: string }) {
  const [text, setText] = useState(useSample ? sample : ""),
    [photo, setPhoto] = useState<{
      data: string;
      mimeType: string;
      name: string;
    } | null>(null);
  const [file, setFile] = useState<CaseFile | null>(null),
    [details, setDetails] = useState<Details>({});
  const [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [reported, setReported] = useState(false),
    [matched, setMatched] = useState(false);
  const [consent, setConsent] = useState(false),
    [past, setPast] = useState<{ version: number; details: Details }[]>([]);
  const [recent, setRecent] = useState<
    { id: string; source: string; version: number }[]
  >([]);
  const [askDelete, setAskDelete] = useState(false),
    [originalPhoto, setOriginalPhoto] = useState("");
  const box = useRef<HTMLTextAreaElement>(null),
    out = useRef<HTMLDivElement>(null),
    retry = useRef({ payload: "", key: "" });
  const open = useCallback(async (id: string) => {
    const c = await api<CaseFile>("read", { id });
    setFile(c);
    setDetails(c.details);
    setConsent(false);
    setAskDelete(false);
    setOriginalPhoto("");
    const [versions, community] = await Promise.all([
      api<{ version: number; details: Details }[]>("history", { id }),
      api<{ active: boolean; reported: boolean }>("match", { id }),
    ]);
    setPast(versions);
    setReported(community.reported);
    setMatched(community.active);
  }, []);
  useEffect(() => {
    const id = caseId; // Trang Next truyền mã hồ sơ trên URL cho biểu mẫu.
    if (id)
      void Promise.resolve(id)
        .then(open)
        .catch((e) => setError(problem(e)));
  }, [caseId, open]);
  const displayedId = file?.id;
  useEffect(() => {
    if (displayedId) out.current?.focus({ preventScroll: false });
  }, [displayedId]);
  async function task(label: string, fn: () => Promise<void>) {
    if (busy) return;
    setError("");
    setBusy(label);
    try {
      await fn();
    } catch (e) {
      setError(problem(e));
    } finally {
      setBusy("");
    }
  }
  async function send(analyze: boolean) {
    await task(analyze ? "Đang đọc nội dung…" : "Đang lưu…", async () => {
      const op = analyze ? "analyze" : "draft";
      if (!text.trim() && !photo)
        throw Error("Bạn hãy dán tin nhắn hoặc chọn ảnh.");
      if (photo && !analyze)
        throw Error("Để lưu bản nháp, hãy bỏ ảnh rồi nhập phần chữ muốn giữ.");
      const source = photo ? "" : text,
        payload = JSON.stringify([op, source, photo?.data]);
      if (retry.current.payload !== payload)
        retry.current = { payload, key: crypto.randomUUID() };
      // Ẩn kết quả trước để khi lượt mới lỗi, người đọc thấy đúng trạng thái của tin vừa gửi.
      setFile(null);
      const r = await api<{ id: string }>(op, {
        source,
        key: retry.current.key,
        ...(photo
          ? { image: { data: photo.data, mimeType: photo.mimeType } }
          : {}),
      });
      history.replaceState(null, "", "?case=" + r.id);
      await open(r.id);
      retry.current = { payload: "", key: "" };
    });
  }
  function example() {
    setText(sample);
    setPhoto(null);
    setError("");
    // Sau khi React bỏ ảnh đã chọn, ô nhập mới nhận lại được focus.
    requestAnimationFrame(() => box.current?.focus());
  }
  return (
    <main className="checker">
      <header className="checker-title">
        <h1>Kiểm tra <em>tin nhắn.</em></h1>
        <p className="lead">Dán lời nhắn hoặc chọn ảnh để xem chi tiết nào cần đối chiếu.</p>
      </header>
      <div className="workgrid">
        <section className="panel compose" id="compose" tabIndex={-1} aria-labelledby="compose-title">
          <h2 id="compose-title"><ScanText size={26} aria-hidden="true" /> Kiểm tra một yêu cầu</h2>
          <div className="message-tools">
            <label htmlFor="message">Nội dung tin nhắn</label>
            <button type="button" className="text" disabled={!!busy} onClick={example} aria-label="Dùng tin nhắn mẫu của Minh">Dùng tin mẫu</button>
          </div>
          <textarea
            id="message"
            ref={box}
            rows={4}
            disabled={!!photo || !!busy}
            value={text}
            maxLength={8000}
            onChange={(e) => setText(e.target.value)}
            placeholder="Dán tin nhắn bạn vừa nhận…"
          />
          <div className="attach">
            <label className="upload">
              <ImagePlus size={18} aria-hidden="true" /> Chọn ảnh chụp
              <input
                type="file"
                disabled={!!busy}
                accept="image/png,image/jpeg"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  if (
                    f.size > 1800000 ||
                    !["image/png", "image/jpeg"].includes(f.type)
                  ) {
                    setError("Chọn ảnh PNG/JPEG dưới 1,8 MB.");
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = () => {
                    setPhoto({
                      name: f.name,
                      mimeType: f.type,
                      data: String(reader.result).split(",")[1],
                    });
                    setError("");
                  };
                  reader.readAsDataURL(f);
                }}
              />
            </label>
            {photo && (
              <button
                disabled={!!busy}
                className="text"
                onClick={() => setPhoto(null)}
              >
                Bỏ {photo.name} ×
              </button>
            )}
          </div>
          {photo && (
            <img
              className="preview"
              alt="Ảnh bạn chọn để phân tích"
              src={"data:" + photo.mimeType + ";base64," + photo.data}
            />
          )}
          <p className="hint">
            Bấm phân tích sẽ gửi nội dung đã chọn tới Gemini. Hãy che mật khẩu
            và mã OTP.
          </p>
          <div className="buttons">
            <button
              className="primary"
              disabled={!!busy}
              onClick={() => send(true)}
            >
              Phân tích tin nhắn <span>→</span>
            </button>
            <button disabled={!!busy || !!photo} onClick={() => send(false)}>
              Lưu bản nháp
            </button>
          </div>
          {!file && <p role="status" className={busy ? "status loading" : "status"}>{busy}</p>}
          {!file && error && <p role="alert" className="error">{error}</p>}
        </section>
        <aside className="note">
          <PhoneCall className="call-icon" size={33} aria-hidden="true" />
          <h2>Nếu đang bị giục chuyển tiền</h2>
          <p>
            Gọi lại qua số người thân đã lưu trong danh bạ. Bạn có thể làm ngay
            cả khi đang chờ kết quả.
          </p>
          <Link href="/family">Mở hộp phiếu người thân <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </aside>
      </div>
      {file && <p role="status" className={busy ? "status loading" : "status"}>
        {busy}
      </p>}
      {file && error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {file && (
        <div className="result panel" ref={out} tabIndex={-1}>
          <small>Hồ sơ · bản {file.version}</small>
          <h2>
            {file.analysis ? "Việc nên làm tiếp theo" : "Đã lưu bản nháp"}
          </h2>
          <p className="lead">
            {file.analysis?.next ||
              "Kiểm tra các chi tiết rồi hỏi người thân qua tài khoản đã liên kết."}
          </p>
          <section className="evidence" aria-labelledby="source-title">
            <h3 id="source-title">Đối chiếu với tin gốc</h3>
            <Source file={file} />
            {file.analysis?.storagePath && (
              <details
                onToggle={(e) => {
                  if (e.currentTarget.open && !originalPhoto)
                    void api<{ src: string }>("image", { id: file.id })
                      .then((v) => setOriginalPhoto(v.src))
                      .catch((e) => setError(problem(e)));
                }}
              >
                <summary>Đối chiếu bản chép với ảnh gốc riêng tư</summary>
                {originalPhoto && (
                  <img
                    className="preview"
                    src={originalPhoto}
                    alt="Ảnh nguồn của hồ sơ"
                  />
                )}
              </details>
            )}
            {file.analysis?.evidence.map((e, i) => (
              <p key={i}>
                <strong>“{e.quote}”</strong> · {e.reason}
              </p>
            ))}
          </section>
          {file.analysis && !file.analysis.concern && (
            <p>
              Chưa thấy dấu hiệu rõ. Danh tính người gửi vẫn cần được đối chiếu.
            </p>
          )}
          {matched && (
            <p className="notice">
              Có cảnh báo cộng đồng đã được người vận hành duyệt cho thủ đoạn
              này.
            </p>
          )}
          <dl className="facts">
            {names.map((k) => (
              <div key={k}>
                <dt>{fields[k]}</dt>
                <dd>{fieldValue(k, file.details[k])}</dd>
              </div>
            ))}
          </dl>
          <Link className="primary" href={"/family?case=" + file.id}>
            Hỏi người thân →
          </Link>
          <details>
            <summary>Sửa chi tiết đối chiếu</summary>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void task("Đang lưu…", async () => {
                  await api("edit", {
                    id: file.id,
                    version: file.version,
                    details,
                  });
                  await open(file.id);
                });
              }}
            >
              {names.map((k) => (
                <label key={k}>
                  {fields[k]}
                  <input
                    type={k === "amount" ? "number" : "text"}
                    min="0"
                    step="1"
                    maxLength={500}
                    value={details[k] ?? ""}
                    onChange={(e) =>
                      setDetails({
                        ...details,
                        [k]:
                          e.target.value === ""
                            ? null
                            : k === "amount"
                              ? Number(e.target.value)
                              : e.target.value,
                      })
                    }
                  />
                </label>
              ))}
              <button disabled={!!busy}>Lưu chi tiết đã sửa</button>
            </form>
          </details>
          <details>
            <summary>Lịch sử phiên bản</summary>
            {past.map((v) => (
              <p key={v.version}>
                Bản {v.version} ·{" "}
                {names
                  .map((k) => fields[k] + ": " + fieldValue(k, v.details[k]))
                  .join(" · ")}
              </p>
            ))}
          </details>
          {file.analysis?.concern && file.analysis.mechanism !== "NONE" && (
            <details>
              <summary>Góp nguồn cho cảnh báo cộng đồng</summary>
              <p>
                Người vận hành trong không gian này có thể xem trích đoạn “
                {file.analysis.evidence[0]?.quote}”. Việc gửi riêng cho người
                thân không tự tạo báo cáo.
              </p>
              {!reported && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  Tôi đồng ý chia sẻ trích đoạn này.
                </label>
              )}
              <button
                disabled={!!busy || (!reported && !consent)}
                onClick={() =>
                  task("Đang lưu…", async () => {
                    await api(reported ? "withdraw" : "report", {
                      id: file.id,
                      consent,
                    });
                    await open(file.id);
                  })
                }
              >
                {reported ? "Rút báo cáo" : "Gửi báo cáo"}
              </button>
            </details>
          )}
          <details>
            <summary>Xóa hồ sơ</summary>
            <p>Thao tác xóa cả phiên bản, phiếu và nguồn báo cáo của hồ sơ.</p>
            <label className="check">
              <input
                type="checkbox"
                checked={askDelete}
                onChange={(e) => setAskDelete(e.target.checked)}
              />
              Tôi muốn xóa hồ sơ này.
            </label>
            <button
              disabled={!askDelete || !!busy}
              onClick={() =>
                task("Đang xóa…", async () => {
                  await api("delete", { id: file.id, version: file.version });
                  location.assign("/kiem-tra");
                })
              }
            >
              Xóa hồ sơ
            </button>
          </details>
        </div>
      )}
      <details
        className="recent"
        onToggle={(e) => {
          if (e.currentTarget.open)
            void api<typeof recent>("recent")
              .then(setRecent)
              .catch((e) => setError(problem(e)));
        }}
      >
        <summary>Hồ sơ gần đây của bạn</summary>
        {recent.length ? (
          recent.map((c) => (
            <p key={c.id}>
              <a href={"?case=" + c.id}>
                {c.source.slice(0, 80)} · bản {c.version}
              </a>
            </p>
          ))
        ) : (
          <p>Chưa có hồ sơ trong phiên này.</p>
        )}
      </details>
    </main>
  );
}
