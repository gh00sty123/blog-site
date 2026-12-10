-- Scene Pulse serverless foundation
create extension if not exists "pgcrypto";

create type public.member_role as enum ('owner', 'partner', 'editor');
create type public.article_status as enum ('draft', 'published', 'scheduled', 'archived');
create type public.revenue_status as enum ('recorded', 'pending', 'paid');

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  tagline text,
  created_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid references public.workspaces(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role public.member_role not null default 'editor',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  slug text not null,
  unique (workspace_id, slug)
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  slug text not null,
  excerpt text,
  body text not null default '',
  featured_image_url text,
  image_alt text,
  seo_title text,
  seo_description text,
  focus_keyword text,
  status public.article_status not null default 'draft',
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (workspace_id, slug)
);

create table public.ad_networks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  ad_type text not null,
  code text,
  link_url text,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.ad_placements (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  ad_network_id uuid references public.ad_networks(id) on delete cascade,
  name text not null,
  location text not null,
  is_enabled boolean not null default true
);

create table public.revenue_entries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  network_name text not null,
  placement text,
  entry_date date not null default current_date,
  gross_amount numeric(12, 2) not null default 0,
  expense_amount numeric(12, 2) not null default 0,
  currency text not null default 'USD',
  status public.revenue_status not null default 'recorded',
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

-- Immutable ad configuration history. Never overwrite an ad version;
-- deactivate it and create a new version when a slot changes.
create table public.ad_slot_versions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  placement_id uuid not null references public.ad_placements(id) on delete restrict,
  network_name text not null,
  ad_type text not null,
  code text,
  link_url text,
  status text not null default 'active' check (status in ('active', 'inactive', 'scheduled')),
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  change_reason text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.ad_impression_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  slot_version_id uuid not null references public.ad_slot_versions(id) on delete restrict,
  page_path text not null,
  article_id uuid references public.articles(id) on delete set null,
  session_id text,
  country_code text,
  device_type text,
  consent_given boolean not null default false,
  occurred_at timestamptz not null default now()
);

create or replace function public.is_workspace_member(target_workspace uuid)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = target_workspace and user_id = auth.uid()
  );
$$;

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.categories enable row level security;
alter table public.articles enable row level security;
alter table public.ad_networks enable row level security;
alter table public.ad_placements enable row level security;
alter table public.revenue_entries enable row level security;
alter table public.audit_log enable row level security;
alter table public.ad_slot_versions enable row level security;
alter table public.ad_impression_events enable row level security;

create policy "members can view workspace" on public.workspaces for select using (public.is_workspace_member(id));
create policy "members can view articles" on public.articles for select using (public.is_workspace_member(workspace_id));
create policy "members can manage articles" on public.articles for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy "members can manage categories" on public.categories for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy "members can manage ads" on public.ad_networks for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy "members can manage placements" on public.ad_placements for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy "members can manage revenue" on public.revenue_entries for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy "members can view audit log" on public.audit_log for select using (public.is_workspace_member(workspace_id));
create policy "members can view ad slot history" on public.ad_slot_versions for select using (public.is_workspace_member(workspace_id));
create policy "members can manage ad slot versions" on public.ad_slot_versions for insert with check (public.is_workspace_member(workspace_id));
create policy "members can deactivate ad slot versions" on public.ad_slot_versions for update using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy "members can view impression events" on public.ad_impression_events for select using (public.is_workspace_member(workspace_id));
create policy "members can record impression events" on public.ad_impression_events for insert with check (public.is_workspace_member(workspace_id));
