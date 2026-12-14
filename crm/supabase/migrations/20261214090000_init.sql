-- Ladang Sehat CRM
-- Skema multi-organisasi, pemicu pendaftaran, dan row level security.
-- Jalankan sekali di SQL Editor Supabase.

create extension if not exists pgcrypto;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  full_name text not null,
  email text not null,
  role text not null default 'sales' check (role in ('admin', 'sales', 'support')),
  created_at timestamptz not null default now()
);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  color text not null default '#2F6F4E',
  created_at timestamptz not null default now(),
  unique (organization_id, name)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  phone text,
  email text,
  whatsapp_number text,
  owner_id uuid references public.profiles (id) on delete set null,
  source text not null default 'lainnya' check (source in ('whatsapp', 'instagram', 'website', 'referensi', 'kunjungan', 'komunitas', 'lainnya')),
  stage text not null default 'pengunjung' check (stage in ('pengunjung', 'prospek', 'pembeli')),
  city text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customer_tags (
  customer_id uuid not null references public.customers (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (customer_id, tag_id)
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  type text not null check (type in ('dibuat', 'catatan', 'perubahan_tahap', 'deal', 'tiket', 'pesan', 'tindak_lanjut')),
  title text not null,
  body text,
  created_at timestamptz not null default now()
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  channel text not null default 'in_app' check (channel in ('in_app', 'whatsapp', 'instagram', 'email')),
  status text not null default 'terbuka' check (status in ('terbuka', 'menunggu', 'selesai')),
  assignee_id uuid references public.profiles (id) on delete set null,
  subject text,
  last_message_preview text,
  last_message_at timestamptz not null default now(),
  last_sender_type text not null default 'system' check (last_sender_type in ('customer', 'agent', 'system')),
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_type text not null check (sender_type in ('customer', 'agent', 'system')),
  sender_id uuid references public.profiles (id) on delete set null,
  body text not null,
  is_internal_note boolean not null default false,
  channel text not null default 'in_app' check (channel in ('in_app', 'whatsapp', 'instagram', 'email')),
  created_at timestamptz not null default now()
);

comment on column public.messages.channel is
  'Kanal asal pesan. in_app untuk aplikasi. whatsapp, instagram, dan email disiapkan untuk integrasi berikutnya dan belum dikirim ke penyedia.';

create table public.pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  position integer not null,
  color text not null default '#2F6F4E',
  is_won boolean not null default false,
  is_lost boolean not null default false,
  created_at timestamptz not null default now(),
  unique (organization_id, position),
  check (not (is_won and is_lost))
);

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  title text not null,
  value_idr bigint not null default 0 check (value_idr >= 0),
  stage_id uuid not null references public.pipeline_stages (id) on delete restrict,
  owner_id uuid references public.profiles (id) on delete set null,
  expected_close_date date,
  notes text,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'baru' check (status in ('baru', 'diproses', 'selesai')),
  priority text not null default 'sedang' check (priority in ('rendah', 'sedang', 'tinggi')),
  assignee_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  deal_id uuid references public.deals (id) on delete set null,
  assignee_id uuid references public.profiles (id) on delete set null,
  title text not null,
  notes text,
  due_at timestamptz not null,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.sales_goals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  period_month date not null,
  target_idr bigint not null check (target_idr >= 0),
  created_at timestamptz not null default now(),
  unique (organization_id, period_month)
);

create index profiles_org_idx on public.profiles (organization_id);
create index customers_org_stage_idx on public.customers (organization_id, stage);
create index deals_org_stage_idx on public.deals (organization_id, stage_id);
create index messages_conversation_idx on public.messages (conversation_id, created_at);
create index follow_ups_org_due_idx on public.follow_ups (organization_id, due_at);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger customers_updated_at before update on public.customers
for each row execute function public.set_updated_at();
create trigger deals_updated_at before update on public.deals
for each row execute function public.set_updated_at();
create trigger tickets_updated_at before update on public.tickets
for each row execute function public.set_updated_at();

create or replace function public.current_org_id()
returns uuid language sql stable security definer set search_path = public as $$
  select organization_id from public.profiles where id = auth.uid()
$$;

create or replace function public.current_user_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.same_org_customer(customer uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.customers c where c.id = customer and c.organization_id = public.current_org_id())
$$;

create or replace function public.same_org_stage(stage uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.pipeline_stages s where s.id = stage and s.organization_id = public.current_org_id())
$$;

create or replace function public.same_org_profile(profile uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select profile is null or exists (select 1 from public.profiles p where p.id = profile and p.organization_id = public.current_org_id())
$$;

create or replace function public.same_org_conversation(conversation uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.conversations c where c.id = conversation and c.organization_id = public.current_org_id())
$$;

create or replace function public.same_org_deal(deal uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select deal is null or exists (select 1 from public.deals d where d.id = deal and d.organization_id = public.current_org_id())
$$;

create or replace function public.generate_invite_code()
returns text language plpgsql set search_path = public as $$
declare alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; result text := ''; i int;
begin
  for i in 1..8 loop result := result || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1); end loop;
  return result;
end; $$;

create or replace function public.seed_org_defaults(org uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.pipeline_stages (organization_id, name, position, color, is_won, is_lost) values
    (org, 'Baru', 0, '#8AA392', false, false),
    (org, 'Terhubung', 1, '#3D7A8C', false, false),
    (org, 'Negosiasi', 2, '#C45C22', false, false),
    (org, 'Menunggu Pembayaran', 3, '#C4A35A', false, false),
    (org, 'Menang', 4, '#2F6F4E', true, false),
    (org, 'Kalah', 5, '#8C6A6A', false, true);
  insert into public.tags (organization_id, name, color) values
    (org, 'Grosir', '#1B3A2F'), (org, 'Langganan', '#2F6F4E'), (org, 'Jamu', '#C45C22'), (org, 'Prioritas', '#9F2D2D'), (org, 'Komunitas', '#1D4E89');
  insert into public.sales_goals (organization_id, period_month, target_idr)
  values (org, date_trunc('month', (now() at time zone 'Asia/Jakarta'))::date, 20000000);
end; $$;

create or replace function public.protect_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.organization_id is distinct from old.organization_id then raise exception 'Organisasi tidak dapat diubah'; end if;
  if new.email is distinct from old.email then raise exception 'Email tidak dapat diubah dari aplikasi'; end if;
  if new.role is distinct from old.role and public.current_user_role() is distinct from 'admin' then
    raise exception 'Hanya admin yang dapat mengubah peran';
  end if;
  return new;
end; $$;

create trigger profiles_protect before update on public.profiles
for each row execute function public.protect_profile();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare org_id uuid; invite text; requested_role text; new_role text; org_name text;
begin
  invite := nullif(trim(coalesce(new.raw_user_meta_data->>'invite_code', '')), '');
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'sales');
  if invite is not null then
    select id into org_id from public.organizations where invite_code = invite;
    if org_id is null then raise exception 'Kode undangan tidak valid'; end if;
    new_role := case when requested_role = 'support' then 'support' else 'sales' end;
  else
    org_name := nullif(trim(coalesce(new.raw_user_meta_data->>'organization_name', '')), '');
    if org_name is null then raise exception 'Nama organisasi wajib diisi'; end if;
    insert into public.organizations (name, invite_code) values (org_name, public.generate_invite_code()) returning id into org_id;
    new_role := 'admin';
    perform public.seed_org_defaults(org_id);
  end if;
  insert into public.profiles (id, organization_id, full_name, email, role)
  values (new.id, org_id, coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)), new.email, new_role);
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke all on function public.seed_org_defaults(uuid) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.generate_invite_code() from public, anon, authenticated;
revoke all on function public.protect_profile() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.tags enable row level security;
alter table public.customers enable row level security;
alter table public.customer_tags enable row level security;
alter table public.activities enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.pipeline_stages enable row level security;
alter table public.deals enable row level security;
alter table public.tickets enable row level security;
alter table public.follow_ups enable row level security;
alter table public.sales_goals enable row level security;

create policy organizations_select on public.organizations for select to authenticated using (id = public.current_org_id());
create policy organizations_update on public.organizations for update to authenticated using (id = public.current_org_id() and public.current_user_role() = 'admin') with check (id = public.current_org_id() and public.current_user_role() = 'admin');
create policy profiles_select on public.profiles for select to authenticated using (organization_id = public.current_org_id());
create policy profiles_update on public.profiles for update to authenticated using (organization_id = public.current_org_id() and (id = auth.uid() or public.current_user_role() = 'admin')) with check (organization_id = public.current_org_id());
create policy tags_select on public.tags for select to authenticated using (organization_id = public.current_org_id());
create policy tags_insert on public.tags for insert to authenticated with check (organization_id = public.current_org_id());
create policy tags_delete on public.tags for delete to authenticated using (organization_id = public.current_org_id() and public.current_user_role() = 'admin');
create policy customers_select on public.customers for select to authenticated using (organization_id = public.current_org_id());
create policy customers_insert on public.customers for insert to authenticated with check (organization_id = public.current_org_id() and public.same_org_profile(owner_id));
create policy customers_update on public.customers for update to authenticated using (organization_id = public.current_org_id()) with check (organization_id = public.current_org_id() and public.same_org_profile(owner_id));
create policy customers_delete on public.customers for delete to authenticated using (organization_id = public.current_org_id() and public.current_user_role() = 'admin');
create policy customer_tags_all on public.customer_tags for all to authenticated
  using (exists (select 1 from public.customers c where c.id = customer_id and c.organization_id = public.current_org_id()) and exists (select 1 from public.tags t where t.id = tag_id and t.organization_id = public.current_org_id()))
  with check (exists (select 1 from public.customers c where c.id = customer_id and c.organization_id = public.current_org_id()) and exists (select 1 from public.tags t where t.id = tag_id and t.organization_id = public.current_org_id()));
create policy activities_select on public.activities for select to authenticated using (organization_id = public.current_org_id());
create policy activities_insert on public.activities for insert to authenticated with check (organization_id = public.current_org_id() and actor_id = auth.uid() and public.same_org_customer(customer_id));
create policy conversations_select on public.conversations for select to authenticated using (organization_id = public.current_org_id());
create policy conversations_insert on public.conversations for insert to authenticated with check (organization_id = public.current_org_id() and public.same_org_customer(customer_id) and public.same_org_profile(assignee_id));
create policy conversations_update on public.conversations for update to authenticated using (organization_id = public.current_org_id()) with check (organization_id = public.current_org_id() and public.same_org_customer(customer_id) and public.same_org_profile(assignee_id));
create policy messages_select on public.messages for select to authenticated using (organization_id = public.current_org_id());
create policy messages_insert on public.messages for insert to authenticated with check (
  organization_id = public.current_org_id() and public.same_org_conversation(conversation_id)
  and ((sender_type = 'agent' and sender_id = auth.uid()) or (sender_type = 'customer' and sender_id is null and is_internal_note = false))
);
create policy stages_select on public.pipeline_stages for select to authenticated using (organization_id = public.current_org_id());
create policy stages_write on public.pipeline_stages for all to authenticated using (organization_id = public.current_org_id() and public.current_user_role() = 'admin') with check (organization_id = public.current_org_id() and public.current_user_role() = 'admin');
create policy deals_select on public.deals for select to authenticated using (organization_id = public.current_org_id());
create policy deals_insert on public.deals for insert to authenticated with check (organization_id = public.current_org_id() and public.current_user_role() in ('admin', 'sales') and public.same_org_customer(customer_id) and public.same_org_stage(stage_id) and public.same_org_profile(owner_id));
create policy deals_update on public.deals for update to authenticated using (organization_id = public.current_org_id() and public.current_user_role() in ('admin', 'sales')) with check (organization_id = public.current_org_id() and public.current_user_role() in ('admin', 'sales') and public.same_org_customer(customer_id) and public.same_org_stage(stage_id) and public.same_org_profile(owner_id));
create policy deals_delete on public.deals for delete to authenticated using (organization_id = public.current_org_id() and public.current_user_role() in ('admin', 'sales'));
create policy tickets_select on public.tickets for select to authenticated using (organization_id = public.current_org_id());
create policy tickets_insert on public.tickets for insert to authenticated with check (organization_id = public.current_org_id() and public.same_org_customer(customer_id) and public.same_org_profile(assignee_id));
create policy tickets_update on public.tickets for update to authenticated using (organization_id = public.current_org_id()) with check (organization_id = public.current_org_id() and public.same_org_customer(customer_id) and public.same_org_profile(assignee_id));
create policy tickets_delete on public.tickets for delete to authenticated using (organization_id = public.current_org_id() and public.current_user_role() = 'admin');
create policy follow_ups_select on public.follow_ups for select to authenticated using (organization_id = public.current_org_id());
create policy follow_ups_insert on public.follow_ups for insert to authenticated with check (organization_id = public.current_org_id() and public.same_org_customer(customer_id) and public.same_org_deal(deal_id) and public.same_org_profile(assignee_id));
create policy follow_ups_update on public.follow_ups for update to authenticated using (organization_id = public.current_org_id()) with check (organization_id = public.current_org_id() and public.same_org_customer(customer_id) and public.same_org_deal(deal_id) and public.same_org_profile(assignee_id));
create policy goals_select on public.sales_goals for select to authenticated using (organization_id = public.current_org_id());
create policy goals_insert on public.sales_goals for insert to authenticated with check (organization_id = public.current_org_id() and public.current_user_role() = 'admin');
create policy goals_update on public.sales_goals for update to authenticated using (organization_id = public.current_org_id() and public.current_user_role() = 'admin') with check (organization_id = public.current_org_id() and public.current_user_role() = 'admin');

grant usage on schema public to anon, authenticated;
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
