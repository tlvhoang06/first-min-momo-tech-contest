-- Chạy một lần trong SQL Editor của project Supabase mới. Dữ liệu mẫu dùng Auth thật.
begin;
create table public.pm_cases (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users on delete cascade,
  workspace uuid not null, source text not null check (length(source) between 1 and 8000),
  analysis jsonb, details jsonb not null default '{}', version integer not null default 1,
  send_key uuid not null, created_at timestamptz not null default now(), unique(owner_id,send_key)
);
create table public.pm_versions (
  case_id uuid references public.pm_cases on delete cascade, version integer not null, details jsonb not null,
  primary key(case_id,version)
);
create table public.pm_links (
  id uuid primary key default gen_random_uuid(), workspace uuid not null, a uuid not null references auth.users on delete cascade,
  b uuid not null references auth.users on delete cascade, active boolean not null default true, check(a<>b), unique(workspace,a,b)
);
create table public.pm_tickets (
  id uuid primary key default gen_random_uuid(), case_id uuid not null references public.pm_cases on delete cascade,
  link_id uuid not null references public.pm_links on delete cascade, sender uuid not null, recipient uuid not null,
  version integer not null, snapshot jsonb not null, send_key uuid not null, outcome text,
  answered timestamptz, claimed boolean not null default true, method text, note text, revoked boolean not null default false, expires timestamptz not null default now()+interval '30 minutes',
  created_at timestamptz not null default now(), unique(sender,send_key)
);
-- Chỉ dữ liệu xác thực do quản trị viên gán được phép quyết định workspace và vai.
create function public.pm_workspace() returns uuid language sql stable set search_path='' as $$
  select coalesce(nullif(auth.jwt()->'app_metadata'->>'pm_workspace','')::uuid,auth.uid())
$$;
alter table public.pm_cases enable row level security;
alter table public.pm_versions enable row level security;
alter table public.pm_links enable row level security;
alter table public.pm_tickets enable row level security;
revoke all on public.pm_cases,public.pm_versions,public.pm_links,public.pm_tickets from public,anon,authenticated;
grant select on public.pm_cases,public.pm_versions,public.pm_links,public.pm_tickets to authenticated;
create policy pm_case_owner on public.pm_cases for select to authenticated using(owner_id=auth.uid() and workspace=public.pm_workspace());
create policy pm_version_owner on public.pm_versions for select to authenticated using(exists(select 1 from public.pm_cases c where c.id=case_id));
create policy pm_link_member on public.pm_links for select to authenticated using(workspace=public.pm_workspace() and auth.uid() in(a,b));
create policy pm_ticket_member on public.pm_tickets for select to authenticated using(auth.uid() in(sender,recipient) and exists(select 1 from public.pm_links l where l.id=link_id));

-- Một lượt đặt chỗ bền trong PostgreSQL chặn gửi trùng và giữ ngân sách trước khi gọi model.
create table public.pm_jobs (
  owner_id uuid not null, send_key uuid not null, fingerprint text not null, state text not null,
  started timestamptz not null default now(), lease uuid not null default gen_random_uuid(), primary key(owner_id,send_key)
);
create table public.pm_usage (bucket text not null, window_start bigint not null, hits integer not null, primary key(bucket,window_start));
alter table public.pm_jobs enable row level security;
alter table public.pm_usage enable row level security;
revoke all on public.pm_jobs,public.pm_usage from public,anon,authenticated;
create function public.pm_write_limit(actor uuid,kind text,cap integer) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare n integer; tick bigint:=floor(extract(epoch from now())/60)*60;
begin
 insert into pm_usage values(kind||':'||actor::text,tick,1) on conflict(bucket,window_start) do update set hits=pm_usage.hits+1 returning hits into n;
 if n>cap then raise exception using errcode='P0429',message='Bạn thao tác quá nhanh. Thử lại sau một phút.'; end if;
 delete from pm_usage where window_start<extract(epoch from now()-interval '2 days');
end $$;
revoke all on function public.pm_write_limit(uuid,text,integer) from public,anon,authenticated;
-- Next.js xác minh access token với Supabase trước khi gọi RPC service-only này.
create function public.pm_reserve(p_owner uuid,p_key uuid,p_hash text,p_ip text,p_daily integer) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare job pm_jobs; id_saved uuid; n integer; tick bigint; b record;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_owner::text||p_key::text,0));
  select * into job from pm_jobs where owner_id=p_owner and send_key=p_key;
  if found and job.fingerprint<>p_hash then return '{"error":"conflict"}'; end if;
  select id into id_saved from pm_cases where owner_id=p_owner and send_key=p_key;
  if found then
    if job.state is distinct from 'done' then return '{"error":"conflict"}'; end if;
    return jsonb_build_object('id',id_saved);
  end if;
  if job.state='running' and job.started>now()-interval '2 minutes' then return '{"error":"busy"}'; end if;
  for b in select * from (values ('all',86400,p_daily),('ip:'||p_ip,60,10),('user:'||p_owner::text,60,4)) x(bucket,seconds,cap) loop
    tick:=floor(extract(epoch from now())/b.seconds)*b.seconds;
    insert into pm_usage values(b.bucket,tick,1) on conflict(bucket,window_start) do update set hits=pm_usage.hits+1 returning hits into n;
    -- Để trình duyệt biết còn bao nhiêu giây trước khi cửa sổ quota hiện tại kết thúc.
    if n>b.cap then raise exception using errcode='P0429',message='Đã đạt giới hạn lượt phân tích.',detail=(tick+b.seconds-floor(extract(epoch from now()))::bigint)::text; end if;
  end loop;
  delete from pm_usage where window_start<extract(epoch from now()-interval '2 days');
  insert into pm_jobs(owner_id,send_key,fingerprint,state) values(p_owner,p_key,p_hash,'running')
    on conflict(owner_id,send_key) do update set state='running',started=now(),lease=gen_random_uuid() returning * into job;
  return jsonb_build_object('lease',job.lease);
end $$;
create function public.pm_finish(p_owner uuid,p_ws uuid,p_key uuid,p_lease uuid,p_source text,p_analysis jsonb) returns uuid
language plpgsql security definer set search_path=public,pg_temp as $$
declare row_id uuid; fields jsonb;
begin
  update pm_jobs set state=case when p_analysis is null then 'failed' else 'done' end
    where owner_id=p_owner and send_key=p_key and lease=p_lease and state='running';
  if not found then raise exception 'Lượt xử lý đã thay đổi.'; end if;
  if p_analysis is null then return null; end if;
  fields:=jsonb_build_object('actor',p_analysis->'actor','action',p_analysis->'action','amount',p_analysis->'amount','bank',p_analysis->'bank','account',p_analysis->'account');
  insert into pm_cases(owner_id,workspace,source,analysis,details,send_key) values(p_owner,p_ws,p_source,p_analysis,fields,p_key) returning id into row_id;
  insert into pm_versions values(row_id,1,fields);
  return row_id;
end $$;
revoke all on function public.pm_reserve(uuid,uuid,text,text,integer),public.pm_finish(uuid,uuid,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.pm_reserve(uuid,uuid,text,text,integer),public.pm_finish(uuid,uuid,uuid,uuid,text,jsonb) to service_role;

-- Mọi thao tác lấy người thực hiện từ JWT, đọc/khóa hồ sơ đúng chủ trước khi ghi.
create function public.pm_case_action(op text,p jsonb) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare me uuid:=auth.uid(); ws uuid:=public.pm_workspace(); c pm_cases; t pm_tickets; l pm_links;
 fields jsonb; selected jsonb; key_id uuid; peer uuid;
begin
  if me is null then raise exception 'Cần đăng nhập.'; end if;
  if op<>'inbox' then perform public.pm_write_limit(me,'case',45); end if;
  if op='draft' then
    if length(trim(coalesce(p->>'source',''))) not between 1 and 8000 then raise exception 'Nội dung chưa hợp lệ.'; end if;
    key_id:=(p->>'key')::uuid;
    insert into pm_cases(owner_id,workspace,source,send_key) values(me,ws,p->>'source',key_id)
      on conflict(owner_id,send_key) do nothing;
    select * into strict c from pm_cases where owner_id=me and send_key=key_id;
    if c.source<>p->>'source' or c.analysis is not null then raise exception 'Mã gửi đã dùng cho tin khác.'; end if;
    insert into pm_versions values(c.id,1,c.details) on conflict do nothing;
    return to_jsonb(c);
  elsif op in ('edit','share','delete') then
    select * into strict c from pm_cases where id=(p->>'id')::uuid and owner_id=me and workspace=ws for update;
    if c.version is distinct from (p->>'version')::int then raise exception using errcode='P0409',message='Hồ sơ đã đổi. Hãy tải lại.'; end if;
    if op='delete' then delete from pm_cases where id=c.id; return '{"deleted":true}'; end if;
    if op='edit' then
      fields:=p->'details';
      if fields is null or jsonb_typeof(fields)<>'object' or (fields-array['actor','action','amount','bank','account'])<>'{}'
        or exists(select from jsonb_each(fields) e where length(e.value::text)>502 or jsonb_typeof(e.value) not in ('string','number','null')) then raise exception 'Chi tiết chưa hợp lệ.'; end if;
      if coalesce(fields->>'amount','0') !~ '^[0-9]{1,15}$' then raise exception 'Số tiền phải là số nguyên không âm.'; end if;
      fields:=c.details||fields;
      if c.details<>fields then
        update pm_cases set details=fields,version=version+1 where id=c.id returning * into c;
        insert into pm_versions values(c.id,c.version,fields);
      end if;
      return to_jsonb(c);
    end if;
    select * into strict l from pm_links where id=(p->>'link')::uuid and workspace=ws and active and me in(a,b) for share;
    peer:=case when l.a=me then l.b else l.a end;
    select jsonb_object_agg(k,c.details->k) into selected from jsonb_array_elements_text(p->'fields') k
      where k in('actor','action','amount','bank','account');
    if selected is null then raise exception 'Chọn ít nhất một chi tiết.'; end if;
    insert into pm_tickets(case_id,link_id,sender,recipient,version,snapshot,send_key,claimed)
      values(c.id,l.id,me,peer,c.version,selected,(p->>'key')::uuid,coalesce((p->>'claimed')::boolean,true)) on conflict(sender,send_key) do nothing;
    select * into strict t from pm_tickets where sender=me and send_key=(p->>'key')::uuid;
    if (t.case_id,t.link_id,t.version,t.snapshot,t.claimed) is distinct from (c.id,l.id,c.version,selected,coalesce((p->>'claimed')::boolean,true)) then raise exception 'Mã gửi đã dùng cho phiếu khác.'; end if;
    return to_jsonb(t);
  elsif op in ('respond','revoke') then
    select c0.* into strict c from pm_cases c0 join pm_tickets t0 on c0.id=t0.case_id
      where t0.id=(p->>'id')::uuid and me in(t0.sender,t0.recipient) and c0.workspace=ws for update of c0;
    select * into strict t from pm_tickets where id=(p->>'id')::uuid for update;
    if op='revoke' and t.sender=me then update pm_tickets set revoked=true where id=t.id; return '{"revoked":true}'; end if;
    if op<>'respond' or t.recipient<>me then raise exception 'Sai vai phản hồi.'; end if;
    if t.revoked or c.version<>t.version or now()>=t.expires then raise exception using errcode='P0409',message='Phiếu đã hết hiệu lực.'; end if;
    if coalesce(p->>'outcome','') not in('DENIED','UNCLEAR','MISMATCH','MATCHED','ADVICE_ONLY') or
      (not t.claimed and p->>'outcome' not in('ADVICE_ONLY','UNCLEAR')) or (t.claimed and p->>'outcome'='ADVICE_ONLY') then raise exception 'Phản hồi chưa đúng vai.'; end if;
    if length(coalesce(p->>'note',''))>500 or length(coalesce(p->>'method',''))>500 then raise exception 'Ghi chú tối đa 500 ký tự.'; end if;
    if p->>'outcome'='MATCHED' and (length(trim(coalesce(p->>'method','')))=0 or length(trim(coalesce(p->>'note','')))=0 or
      not (coalesce(p->'checks','[]') ?& array['action','amount','bank','account']) or exists(select from unnest(array['action','amount','bank','account']) k where nullif(t.snapshot->>k,'') is null)) then raise exception 'Cần đủ bốn chi tiết, cách đối chiếu và ghi chú.'; end if;
    if t.outcome is not null and (t.outcome,t.method,t.note) is distinct from (p->>'outcome',p->>'method',p->>'note') then raise exception 'Phiếu đã có phản hồi.'; end if;
    update pm_tickets set outcome=p->>'outcome',answered=coalesce(answered,now()),method=p->>'method',note=p->>'note' where id=t.id returning * into t;
    return to_jsonb(t);
  elsif op='inbox' then
    return coalesce((select jsonb_agg(to_jsonb(t0)||jsonb_build_object('current_version',c0.version,'validity',
      case when t0.revoked then 'REVOKED' when c0.version<>t0.version then 'SUPERSEDED' when now()>=t0.expires then 'EXPIRED' when t0.outcome is not null then 'RESPONDED' else 'PENDING' end) order by t0.created_at desc)
      from pm_tickets t0 join pm_cases c0 on c0.id=t0.case_id where c0.workspace=ws and me in(t0.sender,t0.recipient)),'[]');
  end if;
  raise exception 'Thao tác chưa được hỗ trợ.';
end $$;
revoke all on function public.pm_case_action(text,jsonb) from public,anon;
grant execute on function public.pm_case_action(text,jsonb) to authenticated;
commit;
