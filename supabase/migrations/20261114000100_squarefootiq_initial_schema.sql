-- SquareFootIQ initial user-owned data schema.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.house_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_name text not null default 'SquareFootIQ Project',
  project_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.architectural_design_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null unique references public.house_projects(id) on delete cascade,
  design_input jsonb not null default '{}'::jsonb,
  generated_image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.construction_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null unique references public.house_projects(id) on delete cascade,
  currency text not null default 'INR',
  estimated_total numeric(16, 2) not null default 0,
  budget_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.house_price_prediction_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  input_data jsonb not null default '{}'::jsonb,
  predicted_price_usd numeric(16, 2) not null,
  displayed_price numeric(16, 2) not null,
  currency text not null default 'USD',
  model_name text not null default 'GradientBoostingRegressor',
  created_at timestamptz not null default now()
);

create index if not exists house_projects_user_updated_idx
  on public.house_projects (user_id, updated_at desc);
create index if not exists house_price_history_user_created_idx
  on public.house_price_prediction_history (user_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
drop trigger if exists house_projects_set_updated_at on public.house_projects;
create trigger house_projects_set_updated_at before update on public.house_projects
for each row execute function public.set_updated_at();
drop trigger if exists architectural_design_records_set_updated_at on public.architectural_design_records;
create trigger architectural_design_records_set_updated_at before update on public.architectural_design_records
for each row execute function public.set_updated_at();
drop trigger if exists construction_budgets_set_updated_at on public.construction_budgets;
create trigger construction_budgets_set_updated_at before update on public.construction_budgets
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, '')
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.house_projects enable row level security;
alter table public.architectural_design_records enable row level security;
alter table public.construction_budgets enable row level security;
alter table public.house_price_prediction_history enable row level security;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Users manage their own house projects" on public.house_projects;
create policy "Users manage their own house projects" on public.house_projects
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users manage their own architectural designs" on public.architectural_design_records;
create policy "Users manage their own architectural designs" on public.architectural_design_records
  for all to authenticated using (
    (select auth.uid()) = user_id and exists (
      select 1 from public.house_projects p
      where p.id = architectural_design_records.project_id and p.user_id = (select auth.uid())
    )
  )
  with check (
    (select auth.uid()) = user_id and exists (
      select 1 from public.house_projects p
      where p.id = architectural_design_records.project_id and p.user_id = (select auth.uid())
    )
  );
drop policy if exists "Users manage their own construction budgets" on public.construction_budgets;
create policy "Users manage their own construction budgets" on public.construction_budgets
  for all to authenticated using (
    (select auth.uid()) = user_id and exists (
      select 1 from public.house_projects p
      where p.id = construction_budgets.project_id and p.user_id = (select auth.uid())
    )
  )
  with check (
    (select auth.uid()) = user_id and exists (
      select 1 from public.house_projects p
      where p.id = construction_budgets.project_id and p.user_id = (select auth.uid())
    )
  );
drop policy if exists "Users manage their own price history" on public.house_price_prediction_history;
create policy "Users manage their own price history" on public.house_price_prediction_history
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.house_projects to authenticated;
grant select, insert, update, delete on public.architectural_design_records to authenticated;
grant select, insert, update, delete on public.construction_budgets to authenticated;
grant select, insert, update, delete on public.house_price_prediction_history to authenticated;
