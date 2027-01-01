-- Run once in Supabase SQL Editor (not automatically by GitHub Pages).
create table if not exists public.materials (
 id uuid primary key default gen_random_uuid(),
 type text not null, subject text not null, grade text not null,
 system text, title text not null, description text, url text not null,
 created_at timestamptz default now()
);
alter table public.materials enable row level security;
grant select, insert, update, delete on public.materials to authenticated;
drop policy if exists geox_read on public.materials;
create policy geox_read on public.materials for select to authenticated using (true);
drop policy if exists geox_teacher on public.materials;
create policy geox_teacher on public.materials for all to authenticated
using (lower(auth.jwt()->>'email') = 'mhmdbdr741979@gmail.com')
with check (lower(auth.jwt()->>'email') = 'mhmdbdr741979@gmail.com');
insert into storage.buckets (id,name,public,file_size_limit)
values ('geox-materials','geox-materials',true,104857600)
on conflict (id) do update set public=true, file_size_limit=104857600;
drop policy if exists geox_storage_insert on storage.objects;
create policy geox_storage_insert on storage.objects for insert to authenticated
with check (bucket_id='geox-materials' and lower(auth.jwt()->>'email')='mhmdbdr741979@gmail.com' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists geox_storage_delete on storage.objects;
create policy geox_storage_delete on storage.objects for delete to authenticated
using (bucket_id='geox-materials' and lower(auth.jwt()->>'email')='mhmdbdr741979@gmail.com' and (storage.foldername(name))[1]=auth.uid()::text);
