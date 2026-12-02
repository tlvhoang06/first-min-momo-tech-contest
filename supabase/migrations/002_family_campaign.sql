begin;
-- Mỗi khách có workspace riêng. Mã mời chỉ đưa thành viên mới vào sau khi hai bên đối chiếu.
create table public.pm_members(person uuid primary key references auth.users on delete cascade, workspace uuid not null);
create table public.pm_invites(id uuid primary key default gen_random_uuid(), owner_id uuid not null, workspace uuid not null,
  guest uuid, confirmed boolean not null default false, expires timestamptz not null default now()+interval '30 minutes');
alter table public.pm_members enable row level security;
alter table public.pm_invites enable row level security;
revoke all on public.pm_members,public.pm_invites from public,anon,authenticated;
create or replace function public.pm_workspace() returns uuid language sql stable security definer set search_path='' as $$
 select coalesce((select m.workspace from public.pm_members m where m.person=auth.uid()),
 nullif(auth.jwt()->'app_metadata'->>'pm_workspace','')::uuid,auth.uid())
$$;
-- Người gửi tạo mã, người nhận nhập mã từ một kênh đã biết, người gửi xác nhận người đã nhận mã.
create function public.pm_pair(op text,p jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare me uuid:=auth.uid(); ws uuid:=public.pm_workspace(); inv pm_invites;
begin
 if me is null then raise exception 'Cần một phiên đăng nhập.'; end if;
 if op='list' then return coalesce((select jsonb_agg(to_jsonb(i) order by expires desc) from pm_invites i where i.owner_id=me and i.workspace=ws and expires>now() and not confirmed),'[]'); end if;
 perform public.pm_write_limit(me,'pair',12);
 if op='unlink' then
  update pm_links set active=false where id=(p->>'id')::uuid and workspace=ws and me in(a,b);
  if not found then raise exception 'Liên kết không khả dụng.'; end if;
  update pm_tickets set revoked=true where link_id=(p->>'id')::uuid; return '{"revoked":true}';
 end if;
 if op='invite' then
  perform pg_advisory_xact_lock(hashtextextended(me::text,0));
  select * into inv from pm_invites where owner_id=me and workspace=ws and expires>now() and not confirmed limit 1;
  if not found then insert into pm_invites(owner_id,workspace) values(me,ws) returning * into inv; end if;
  return to_jsonb(inv);
 end if;
 select * into strict inv from pm_invites where id=(p->>'code')::uuid and expires>now() and not confirmed for update;
 if op='accept' and me<>inv.owner_id and (inv.guest is null or inv.guest=me) then
  update pm_invites set guest=me where id=inv.id; return '{"accepted":true}';
 end if;
 if op='confirm' and inv.owner_id=me and inv.workspace=ws and inv.guest is not null then
  perform pg_advisory_xact_lock(hashtextextended(inv.guest::text,0));
  if exists(select from pm_cases where owner_id=inv.guest and workspace<>ws)
   or exists(select from pm_links where inv.guest in(a,b) and workspace<>ws)
   or exists(select from pm_members where person=inv.guest and workspace<>ws)
   or exists(select from auth.users where id=inv.guest and raw_app_meta_data ? 'pm_workspace'
             and raw_app_meta_data->>'pm_workspace'<>ws::text) then raise exception 'Dùng phiên mới để tham gia không gian này.'; end if;
  insert into pm_members values(inv.guest,ws) on conflict do nothing;
  insert into pm_links(workspace,a,b) values(ws,least(me,inv.guest),greatest(me,inv.guest)) on conflict(workspace,a,b) do update set active=true;
  update pm_invites set confirmed=true where id=inv.id; return '{"linked":true}';
 end if;
 raise exception 'Mã mời hoặc người xác nhận không phù hợp.';
end $$;
revoke all on function public.pm_pair(text,jsonb) from public,anon;
grant execute on function public.pm_pair(text,jsonb) to authenticated;

-- Báo cáo là bản chia sẻ riêng. Chỉ dùng một dấu hiệu đã được AI gắn với trích dẫn thật trong nguồn.
create table public.pm_reports(id uuid primary key default gen_random_uuid(), case_id uuid not null unique references public.pm_cases on delete cascade,
  owner_id uuid not null, workspace uuid not null, mechanism text not null, quote text not null, created_at timestamptz default now());
create table public.pm_alerts(workspace uuid not null,mechanism text not null,status text not null default 'REVIEW',
  revision integer not null default 1, primary key(workspace,mechanism));
alter table public.pm_reports enable row level security;
alter table public.pm_alerts enable row level security;
revoke all on public.pm_reports,public.pm_alerts from public,anon,authenticated;
create function public.pm_review_sources() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare ws uuid; m text; n integer;
begin
 if tg_op='DELETE' then ws:=old.workspace; m:=old.mechanism; else ws:=new.workspace; m:=new.mechanism; end if;
 perform pg_advisory_xact_lock(hashtextextended(ws::text||m,0));
 select count(distinct owner_id) into n from pm_reports where workspace=ws and mechanism=m;
 if n>=2 then insert into pm_alerts values(ws,m,'REVIEW',1) on conflict do nothing;
 else update pm_alerts set status='REVIEW',revision=revision+1 where workspace=ws and mechanism=m and status='ACTIVE'; end if;
 return null;
end $$;
create trigger pm_source_change after insert or delete on public.pm_reports for each row execute function public.pm_review_sources();
create function public.pm_campaign(op text,p jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare me uuid:=auth.uid(); ws uuid:=public.pm_workspace(); c pm_cases; m text; targets integer;
begin
 if me is null then raise exception 'Cần đăng nhập.'; end if;
 if op not in ('match','review') then perform public.pm_write_limit(me,'community',20); end if;
 if op in ('report','withdraw','match') then
  select * into strict c from pm_cases where id=(p->>'id')::uuid and owner_id=me and workspace=ws for update;
  m:=c.analysis->>'mechanism';
  if op='match' then return jsonb_build_object('active',exists(select from pm_alerts where workspace=ws and mechanism=m and status='ACTIVE'),
    'reported',exists(select from pm_reports where case_id=c.id)); end if;
  if op='withdraw' then delete from pm_reports where case_id=c.id; return '{"reported":false}'; end if;
  if p->'consent' is distinct from 'true'::jsonb or coalesce(m,'NONE')='NONE' or length(coalesce(c.analysis->'evidence'->0->>'quote',''))=0 then raise exception 'Cần đồng ý và có nguồn phân tích phù hợp.'; end if;
  insert into pm_reports(case_id,owner_id,workspace,mechanism,quote) values(c.id,me,ws,m,c.analysis->'evidence'->0->>'quote') on conflict(case_id) do nothing;
  return '{"reported":true}';
 end if;
 if (auth.jwt()->'app_metadata'->>'pm_ops') is distinct from 'true' then raise exception using errcode='42501',message='Chỉ người vận hành được duyệt.'; end if;
 if op='review' then return coalesce((select jsonb_agg(to_jsonb(a)||jsonb_build_object('sources',(select jsonb_agg(jsonb_build_object('quote',r.quote,'id',r.id)) from pm_reports r where r.workspace=ws and r.mechanism=a.mechanism))) from pm_alerts a where a.workspace=ws),'[]'); end if;
 if op not in ('publish','retract') then raise exception 'Thao tác không hợp lệ.'; end if;
 m:=p->>'mechanism';
 perform pg_advisory_xact_lock(hashtextextended(ws::text||m,0));
 select count(distinct owner_id) into targets from pm_reports where workspace=ws and mechanism=m;
 if op='publish' and targets<2 then raise exception 'Cần hai nguồn độc lập.'; end if;
 update pm_alerts set status=case when op='publish' then 'ACTIVE' else 'REVOKED' end,revision=revision+1 where workspace=ws and mechanism=m and revision=(p->>'revision')::int;
 if not found then raise exception using errcode='P0409',message='Bản xét duyệt đã đổi.'; end if;
 return '{"saved":true}';
end $$;
revoke all on function public.pm_campaign(text,jsonb) from public,anon;
grant execute on function public.pm_campaign(text,jsonb) to authenticated;
commit;
