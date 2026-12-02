-- Kho ảnh chỉ cho server ghi. Người xem cần vẫn là chủ hồ sơ tham chiếu tới tệp.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('pm-sources','pm-sources',false,1800000,array['image/jpeg','image/png'])
on conflict(id) do nothing;
create policy pm_read_case_image on storage.objects for select to authenticated using(
 bucket_id='pm-sources' and exists(select from public.pm_cases c where c.owner_id=auth.uid()
   and c.workspace=public.pm_workspace() and c.analysis->>'storagePath'=name)
);
