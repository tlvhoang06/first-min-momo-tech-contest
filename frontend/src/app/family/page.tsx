"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api, session, problem } from "@/lib/client";
import {
  fields,
  fieldValue,
  type CaseFile,
  type Ticket,
  type Details,
} from "@/lib/analysis";
type Pair = { id: string; a: string; b: string };
type Invite = { id: string; guest: string | null };
const labels: Record<string, string> = {
  PENDING: "Đang chờ trả lời",
  RESPONDED: "Đã nhận phản hồi",
  EXPIRED: "Đã hết 30 phút",
  REVOKED: "Người gửi đã thu hồi",
  SUPERSEDED: "Hồ sơ đã thay đổi",
};
const outcomes: Record<string, string> = {
  DENIED: "Tôi không yêu cầu việc này",
  UNCLEAR: "Tôi chưa xác minh được",
  MISMATCH: "Chi tiết không khớp",
  ADVICE_ONLY: "Tôi chỉ góp ý hỗ trợ",
  MATCHED: "Tôi đã đối chiếu các chi tiết",
};
function VerifyFacts({
  ticket,
  submit,
  disabled,
}: {
  ticket: Ticket;
  submit: (p: Record<string, unknown>) => void;
  disabled: boolean;
}) {
  const [method, setMethod] = useState(""),
    [note, setNote] = useState(""),
    [checks, setChecks] = useState<string[]>([]);
  const required = ["action", "amount", "bank", "account"] as const;
  if (
    !required.every(
      (k) => ticket.snapshot[k] != null && ticket.snapshot[k] !== "",
    )
  )
    return null;
  return (
    <details>
      <summary>Tôi đã đối chiếu và thấy thông tin khớp</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit({ id: ticket.id, outcome: "MATCHED", method, note, checks });
        }}
      >
        {required.map((k) => (
          <label className="check" key={k}>
            <input
              type="checkbox"
              required
              checked={checks.includes(k)}
              onChange={(e) =>
                setChecks(
                  e.target.checked
                    ? [...checks, k]
                    : checks.filter((s) => s !== k),
                )
              }
            />
            {fields[k]} · {fieldValue(k, ticket.snapshot[k])}
          </label>
        ))}
        <label>
          Kênh đối chiếu độc lập
          <input
            required
            maxLength={500}
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          />
        </label>
        <label>
          Điều đã kiểm tra
          <input
            required
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <button disabled={disabled}>Ghi kết quả đối chiếu</button>
      </form>
    </details>
  );
}
export default function Family() {
  const [me, setMe] = useState(""),
    [file, setFile] = useState<CaseFile | null>(null),
    [tickets, setTickets] = useState<Ticket[]>([]),
    [links, setLinks] = useState<Pair[]>([]),
    [invites, setInvites] = useState<Invite[]>([]);
  const [code, setCode] = useState(""),
    [peer, setPeer] = useState(""),
    [selected, setSelected] = useState<string[]>([]),
    [ack, setAck] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const sent = useRef({ payload: "", key: "" });
  const pending = useRef(false);
  const refresh = useCallback(async () => {
    const [list, connections, codes] = await Promise.all([
      api<Ticket[]>("inbox"),
      api<Pair[]>("links"),
      api<Invite[]>("list"),
    ]);
    setTickets(list);
    setLinks(connections);
    setInvites(codes);
    if (connections.length === 1) setPeer(connections[0].id);
  }, []);
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        if (!document.hidden) await refresh();
      } catch (e) {
        if (alive) setError(problem(e));
      } finally {
        if (alive) timer = setTimeout(poll, 5000);
      }
    };
    async function start() {
      try {
        const s = await session();
        if (!alive) return;
        setMe(s.user.id);
        const id = new URLSearchParams(location.search).get("case");
        if (id) {
          const c = await api<CaseFile>("read", { id });
          if (alive) setFile(c);
        }
      } catch (e) {
        if (alive) setError(problem(e));
        return;
      }
      if (alive) await poll();
    }
    void start();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [refresh]);
  async function act(fn: () => Promise<void>, message: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await fn();
      await refresh();
      setNotice(message);
    } catch (e) {
      setError(problem(e));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  const linkForm = (
    <section className="panel">
      <h2>Liên kết người thân</h2>
      <p>
        Hai người mở trang này ở hai trình duyệt riêng. Gửi mã qua kênh quen
        thuộc, rồi đối chiếu trực tiếp trước khi xác nhận.
      </p>
      <button
        disabled={busy || !me}
        onClick={() =>
          act(async () => {
            await api("invite");
          }, "Mã mời có hiệu lực 30 phút.")
        }
      >
        Tạo mã mời
      </button>
      {invites.map((i) => (
        <div className="notice" key={i.id}>
          <label>
            Mã mời của bạn
            <input readOnly value={i.id} onFocus={(e) => e.target.select()} />
          </label>
          {i.guest && (
            <button
              disabled={busy}
              onClick={() =>
                act(async () => {
                  await api("confirm", { code: i.id });
                }, "Hai tài khoản đã liên kết.")
              }
            >
              Tôi đã đối chiếu đúng người
            </button>
          )}
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void act(async () => {
            await api("accept", { code: code.trim() });
            setCode("");
          }, "Đã nhận lời. Người mời cần xác nhận bên cửa sổ của họ.");
        }}
      >
        <label>
          Mã nhận từ người thân
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            placeholder="Dán mã mời"
          />
        </label>
        <button disabled={busy || !me}>Nhận lời mời</button>
      </form>
    </section>
  );
  return (
    <main className="narrow">
      <Link href={file ? "/kiem-tra?case=" + file.id : "/kiem-tra"}>← Trở lại hồ sơ</Link>
      <h1>
        Hộp phiếu
        <br />
        <em>người thân.</em>
      </h1>
      <p className="lead">Đối chiếu đúng yêu cầu với người bạn đã liên kết.</p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <p role="status" className="status">
        {notice}
      </p>
      {file && (
        <section className="panel">
          <small>Hồ sơ bản {file.version}</small>
          <h2>Chọn phần muốn hỏi</h2>
          {links.length ? (
            <>
              <label>
                Người nhận
                <select value={peer} onChange={(e) => setPeer(e.target.value)}>
                  <option value="">Chọn người thân</option>
                  {links.map((l) => (
                    <option key={l.id} value={l.id}>
                      Người thân · {(l.a === me ? l.b : l.a).slice(0, 8)}
                    </option>
                  ))}
                </select>
              </label>
              {(Object.keys(fields) as (keyof Details)[]).map((k) => (
                <label key={k} className="check">
                  <input
                    type="checkbox"
                    checked={selected.includes(k)}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked
                          ? [...selected, k]
                          : selected.filter((v) => v !== k),
                      )
                    }
                  />
                  {fields[k]} · {fieldValue(k, file.details[k])}
                </label>
              ))}
              <label className="check">
                <input
                  type="checkbox"
                  checked={ack}
                  onChange={(e) => setAck(e.target.checked)}
                />
                Đây là người được nhắc đến trong tin nhắn.
              </label>
              <p className="hint">
                Bỏ ô trên nếu người nhận chỉ góp ý. Phiếu hết hạn sau 30 phút.
              </p>
              <button
                className="primary"
                disabled={busy || !peer || !selected.length}
                onClick={() =>
                  act(async () => {
                    const p = {
                      id: file.id,
                      version: file.version,
                      link: peer,
                      fields: selected,
                      claimed: ack,
                    };
                    const fingerprint = JSON.stringify(p);
                    if (sent.current.payload !== fingerprint)
                      sent.current = {
                        payload: fingerprint,
                        key: crypto.randomUUID(),
                      };
                    await api("share", { ...p, key: sent.current.key });
                    setSelected([]);
                    setAck(false);
                    sent.current = { payload: "", key: "" };
                  }, "Đã gửi phiếu. Người nhận chỉ thấy các chi tiết bạn chọn.")
                }
              >
                Gửi phiếu xác minh →
              </button>
            </>
          ) : (
            <p>Liên kết với người được nhắc đến để chọn người nhận.</p>
          )}
        </section>
      )}
      {!links.length && linkForm}
      <section className="panel">
        <h2>Phiếu đã gửi và nhận</h2>
        {!tickets.length && <p>Chưa có phiếu trong phiên này.</p>}
        {tickets.map((t) => (
          <article key={t.id} className="receipt">
            <small>
              {t.recipient === me
                ? "Phiếu gửi đến bạn"
                : "Bạn đã hỏi người thân"}{" "}
              · bản {t.version}
            </small>
            <h3>
              {t.outcome === "DENIED"
                ? "Người thân phủ nhận yêu cầu"
                : labels[t.validity]}
            </h3>
            {t.outcome === "DENIED" && t.snapshot.amount != null && (
              <p className="lead">
                Số tiền đã đối chiếu:{" "}
                <strong>{fieldValue("amount", t.snapshot.amount)}</strong>
              </p>
            )}
            {t.validity === "SUPERSEDED" && (
              <p className="notice">
                Hồ sơ đã sang bản {t.current_version}. Phản hồi này chỉ áp dụng
                cho bản {t.version}. Hãy gửi phiếu mới nếu cần đối chiếu lại.
              </p>
            )}
            {t.outcome && (
              <p>
                {outcomes[t.outcome]} · {labels[t.validity]}
              </p>
            )}
            <dl className="facts">
              {Object.entries(t.snapshot).map(([k, v]) => (
                <div key={k}>
                  <dt>{fields[k as keyof Details]}</dt>
                  <dd>{fieldValue(k, v)}</dd>
                </div>
              ))}
            </dl>
            {t.note && (
              <p>
                {t.note} · {t.method}
              </p>
            )}
            {t.validity === "PENDING" && t.recipient === me && (
              <>
                <div className="buttons">
                  {(t.claimed
                    ? ["DENIED", "UNCLEAR", "MISMATCH"]
                    : ["ADVICE_ONLY", "UNCLEAR"]
                  ).map((o) => (
                    <button
                      className={o === "DENIED" ? "primary" : ""}
                      disabled={busy}
                      key={o}
                      onClick={() =>
                        act(async () => {
                          await api("respond", { id: t.id, outcome: o });
                        }, "Đã ghi phản hồi đúng phiên bản.")
                      }
                    >
                      {outcomes[o]}
                    </button>
                  ))}
                </div>
                {t.claimed && (
                  <VerifyFacts
                    ticket={t}
                    disabled={busy}
                    submit={(p) =>
                      void act(async () => {
                        await api("respond", p);
                      }, "Đã ghi kết quả đối chiếu.")
                    }
                  />
                )}
              </>
            )}
            {t.sender === me && (
              <div className="buttons">
                <Link href={"/kiem-tra?case=" + t.case_id}>Mở hồ sơ gốc</Link>
                {["PENDING", "RESPONDED"].includes(t.validity) && (
                  <button
                    className="text"
                    disabled={busy}
                    onClick={() =>
                      act(async () => {
                        await api("revoke", { id: t.id });
                      }, "Đã thu hồi phiếu.")
                    }
                  >
                    Thu hồi phiếu
                  </button>
                )}
              </div>
            )}
          </article>
        ))}
      </section>
      {!!links.length && (
        <details>
          <summary>Quản lý liên kết ({links.length})</summary>
          {linkForm}
          {links.map((l) => (
            <p key={l.id}>
              Người thân · {(l.a === me ? l.b : l.a).slice(0, 8)}{" "}
              <button
                className="text"
                disabled={busy}
                onClick={() =>
                  act(async () => {
                    await api("unlink", { id: l.id });
                  }, "Đã hủy liên kết và thu hồi phiếu liên quan.")
                }
              >
                Hủy liên kết
              </button>
            </p>
          ))}
        </details>
      )}
    </main>
  );
}
