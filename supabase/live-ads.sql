-- Run once after schema.sql. This deployment serves one workspace.
create or replace function public.site_workspace() returns uuid
language sql stable security definer set search_path = ''
as $$ select (select id from public.workspaces) $$;

create or replace function public.live_ads()
returns table(slot text, network text, code text)
language sql stable security definer set search_path = ''
as $$
  select p.location, v.network_name, coalesce(v.link_url, v.code)
  from public.ad_placements p join public.ad_slot_versions v
    on v.placement_id = p.id and v.workspace_id = p.workspace_id
  where p.workspace_id = public.site_workspace() and p.is_enabled
    and v.status = 'active' and v.valid_from <= now()
    and (v.valid_to is null or v.valid_to > now())
    and p.location ~ '^(home|article)_(top|inline|side|footer)$'
$$;

create or replace function public.set_site_ad(slot text, provider text, content text)
returns void language plpgsql security invoker set search_path = ''
as $$
declare
  workspace uuid := public.site_workspace();
  placement uuid;
  direct boolean := content ~* '^https://';
begin
  if workspace is null or not coalesce(public.is_workspace_member(workspace), false) then
    raise exception 'Workspace membership required';
  end if;
  if slot is null or slot !~ '^(home|article)_(top|inline|side|footer)$' then
    raise exception 'Invalid placement';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(slot));
  select id into placement from public.ad_placements
    where workspace_id = workspace and location = slot limit 1;
  if placement is null then
    insert into public.ad_placements(workspace_id, name, location)
      values(workspace, slot, slot) returning id into placement;
  end if;
  update public.ad_placements set is_enabled = (provider is not null) where id = placement;
  update public.ad_slot_versions set status = 'inactive', valid_to = now()
    where placement_id = placement and status = 'active';
  if provider is not null then
    insert into public.ad_slot_versions(workspace_id, placement_id, network_name,
      ad_type, link_url, code, created_by)
    values(workspace, placement, provider, case when direct then 'link' else 'embed' end,
      case when direct then content end, case when not direct then content end, auth.uid());
  end if;
end $$;
revoke execute on function public.set_site_ad(text,text,text) from public, anon;
grant execute on function public.set_site_ad(text,text,text) to authenticated;
grant execute on function public.live_ads() to anon, authenticated;
