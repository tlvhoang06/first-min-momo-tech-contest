// Chạy migration thật trên PostgreSQL nhúng. Test cung cấp danh tính thử thay cho Supabase Auth.
import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
const db = new PGlite();
const lan = randomUUID(),
  minh = randomUUID(),
  other = randomUUID(),
  ops = randomUUID();
async function one(sql, args = []) {
  return (await db.query(sql, args)).rows[0];
}
async function as(person, metadata = {}) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claims',$1,false)", [
    JSON.stringify({ sub: person, app_metadata: metadata }),
  ]);
  await db.exec("set role authenticated");
}
async function rpc(fn, op, p = {}) {
  return (
    await one("select public." + fn + "($1,$2::jsonb) as v", [
      op,
      JSON.stringify(p),
    ])
  ).v;
}
const action = (o, p) => rpc("pm_case_action", o, p);
const pair = (o, p) => rpc("pm_pair", o, p);
const community = (o, p) => rpc("pm_campaign", o, p);
async function expectError(f, pattern) {
  await assert.rejects(f, pattern);
}
try {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
 create schema auth; create table auth.users(id uuid primary key,raw_app_meta_data jsonb default '{}');
 create function auth.jwt() returns jsonb language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb$$;
 create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
 grant usage on schema auth to authenticated; create schema storage;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid,bucket_id text,name text); alter table storage.objects enable row level security;`);
  for (const f of ["001_phut_mot", "002_family_campaign", "003_private_images"])
    await db.exec(
      await readFile(
        new URL("../../supabase/migrations/" + f + ".sql", import.meta.url),
        "utf8",
      ),
    );
  for (const id of [lan, minh, other, ops])
    await db.query("insert into auth.users(id) values($1)", [id]);
  await as(lan);
  const invite = await pair("invite");
  await as(minh);
  const priorInvite = await pair("invite");
  await as(other);
  await pair("accept", { code: priorInvite.id });
  await as(minh);
  await pair("accept", { code: invite.id });
  await as(lan);
  await pair("confirm", { code: invite.id });
  await as(minh);
  assert.deepEqual(await pair("list"), []);
  await expectError(() => pair("confirm", { code: priorInvite.id }), /không phù hợp/);
  await as(lan);
  const link = (await one("select id from pm_links")).id;
  const key = randomUUID();
  const draft = await action("draft", { source: "Con cần 20 triệu.", key });
  assert.equal(
    (await action("draft", { source: "Con cần 20 triệu.", key })).id,
    draft.id,
  );
  await expectError(() => action("draft", { source: "Khác", key }), /khác/);
  const edited = await action("edit", {
    id: draft.id,
    version: 1,
    details: { amount: 20000000, account: "00012", action: "Chuyển tiền" },
  });
  assert.equal(edited.version, 2);
  await expectError(
    () =>
      action("edit", { id: draft.id, version: 1, details: { amount: 100 } }),
    /đổi/,
  );
  const s = {
    id: draft.id,
    version: 2,
    link,
    fields: ["action", "amount"],
    key: randomUUID(),
  };
  const ticket = await action("share", s);
  assert.equal((await action("share", s)).id, ticket.id);
  assert.deepEqual(Object.keys(ticket.snapshot).sort(), ["action", "amount"]);
  await as(other);
  assert.equal((await db.query("select * from pm_tickets")).rows.length, 0);
  await expectError(
    () => action("respond", { id: ticket.id, outcome: "DENIED" }),
    /no rows/,
  );
  await as(minh);
  assert.equal((await db.query("select * from pm_cases")).rows.length, 0);
  await expectError(
    () => db.query("update pm_tickets set outcome='DENIED'"),
    /permission denied/,
  );
  await expectError(
    () => action("respond", { id: ticket.id, outcome: "MATCHED" }),
    /bốn/,
  );
  await action("respond", { id: ticket.id, outcome: "DENIED" });
  await as(lan);
  assert.equal((await action("inbox"))[0].validity, "RESPONDED");
  await action("edit", {
    id: draft.id,
    version: 2,
    details: { amount: 2000000 },
  });
  const old = (await action("inbox"))[0];
  assert.equal(old.snapshot.amount, 20000000);
  assert.equal(old.validity, "SUPERSEDED");
  console.log(
    "PASS Family: two identities, replay, RLS, version conflict, limited snapshot, denial, superseded.",
  );
  async function analyzed(owner) {
    await db.exec("reset role;set role service_role");
    const k = randomUUID();
    const params = [owner, k, "test", "test", 20];
    const reserve = async () =>
      (await one("select pm_reserve($1,$2,$3,$4,$5) as j", params)).j;
    const j = await reserve();
    assert.equal((await reserve()).error, "busy");
    const a = {
      source: "Nộp phí để được hoàn tiền",
      mechanism: "ADVANCE_FEE",
      concern: true,
      evidence: [{ quote: "Nộp phí", reason: "Yêu cầu trả trước" }],
    };
    const id = (
      await one("select pm_finish($1,$2,$3,$4,$5,$6::jsonb) as id", [
        owner,
        lan,
        k,
        j.lease,
        a.source,
        JSON.stringify(a),
      ])
    ).id;
    assert.equal((await reserve()).id, id);
    return id;
  }
  const a = await analyzed(lan),
    b = await analyzed(minh);
  await as(lan);
  await expectError(
    () => community("report", { id: a, consent: false }),
    /đồng ý/,
  );
  await community("report", { id: a, consent: true });
  await as(minh);
  await community("report", { id: b, consent: true });
  assert.equal((await community("match", { id: b })).active, false);
  await expectError(
    () => community("publish", { mechanism: "ADVANCE_FEE", revision: 1 }),
    /vận hành/,
  );
  await as(ops, { pm_workspace: lan, pm_ops: true });
  let candidates = await community("review");
  assert.equal(candidates[0].sources.length, 2);
  await community("publish", { mechanism: "ADVANCE_FEE", revision: 1 });
  await as(lan);
  assert.equal((await community("match", { id: a })).active, true);
  await community("withdraw", { id: a });
  await as(minh);
  assert.equal((await community("match", { id: b })).active, false);
  await as(lan);
  await pair("unlink", { id: link });
  assert.equal((await action("inbox"))[0].validity, "REVOKED");
  await action("delete", { id: draft.id, version: 3 });
  assert.equal((await action("inbox")).length, 0);
  await as(other);
  await expectError(
    () =>
      db.query("select pm_reserve($1,$2,'x','y',20)", [other, randomUUID()]),
    /permission denied/,
  );
  await db.exec("reset role;set role service_role");
  for (let i = 0; i < 4; i++)
    await db.query("select pm_reserve($1,$2,'x','y',20)", [
      other,
      randomUUID(),
    ]);
  await expectError(
    () =>
      db.query("select pm_reserve($1,$2,'x','y',20)", [other, randomUUID()]),
    /giới hạn/,
  );
  console.log(
    "PASS Campaign, independent sources, operator access, approval, withdrawal, deletion and quotas.",
  );
} finally {
  await db.close();
}
