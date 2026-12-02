"use client";
import { useState } from "react";
import { api, auth, problem } from "@/lib/client";
import { mechanisms } from "@/lib/analysis";
type Alert = {
  mechanism: string;
  status: string;
  revision: number;
  sources: { id: string; quote: string }[] | null;
};
export default function Workspace() {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [items, setItems] = useState<Alert[]>([]),
    [loaded, setLoaded] = useState(false),
    [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false);
  async function run(work: () => Promise<void>) {
    setBusy(true);
    setMsg("");
    try {
      await work();
      setItems(await api<Alert[]>("review"));
      setLoaded(true);
    } catch (e) {
      setMsg(problem(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="narrow">
      <h1>
        Xét duyệt
        <br />
        <em>cảnh báo.</em>
      </h1>
      <p className="lead">
        Người vận hành đối chiếu các trích đoạn đã được chia sẻ trước khi công
        bố cảnh báo trong không gian này.
      </p>
      {!loaded && (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              const { error } = await auth().auth.signInWithPassword({
                email,
                password,
              });
              if (error) throw Error("Thông tin đăng nhập chưa đúng.");
              setPassword("");
            });
          }}
        >
          <h2>Tài khoản vận hành</h2>
          <label>
            Email
            <input
              autoComplete="username"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Mật khẩu
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy}>
            Đăng nhập
          </button>
        </form>
      )}
      <button disabled={busy} onClick={() => run(async () => {})}>
        Tải danh sách bằng phiên hiện tại
      </button>
      {loaded && <button onClick={async()=>{await auth().auth.signOut();setItems([]);setLoaded(false);setMsg("Đã đăng xuất.");}}>Đăng xuất</button>}
      {msg && (
        <p role="alert" className="error">
          {msg}
        </p>
      )}
      {loaded && !items.length && (
        <p>Chưa có nhóm báo cáo từ hai người gửi độc lập.</p>
      )}
      {items.map((a) => (
        <article className="panel" key={a.mechanism}>
          <small>
            Bản {a.revision} · {a.status}
          </small>
          <h2>{mechanisms[a.mechanism]}</h2>
          {a.sources?.map((s) => (
            <blockquote key={s.id}>{s.quote}</blockquote>
          ))}
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await api(a.status === "ACTIVE" ? "retract" : "publish", {
                  mechanism: a.mechanism,
                  revision: a.revision,
                });
              })
            }
          >
            {a.status === "ACTIVE" ? "Thu hồi cảnh báo" : "Duyệt và công bố"}
          </button>
        </article>
      ))}
    </main>
  );
}
