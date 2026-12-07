-- New DubWorks only. No legacy data or secrets.
create table public.member_global_roles (
 member_id uuid not null references public.members(id),
 role text not null check(role in ('director','admin','moderator','recruiter','marketing','events','finance')),
 primary key(member_id,role)
);
alter table public.member_global_roles enable row level security;
-- Explicit scope for emergency selections and replacement casting.
alter table public.selection_rounds add column kind text not null default 'normal' check(kind in ('normal','emergency')),
 add column episode_id uuid, add column reason text,
 add constraint selection_episode_scope foreign key(project_id,episode_id) references public.episodes(project_id,id),
 add constraint emergency_reason_required check(kind <> 'emergency' or length(trim(coalesce(reason,''))) > 0);
alter table public.cast_assignments add column episode_id uuid, add column manual_reason text,
 add constraint cast_episode_scope foreign key(project_id,episode_id) references public.episodes(project_id,id),
 add constraint cast_manual_reason check(audition_id is not null or length(trim(coalesce(manual_reason,''))) > 0),
 alter column member_role set not null;
alter table public.cast_assignments add constraint cast_voice_role check(member_role='voice_actor');
-- Separate permanent and episode-specific casting. Historical assignments remain.
drop index public.one_active_cast_per_character;
create unique index active_project_cast on public.cast_assignments(character_id) where ended_at is null and episode_id is null;
create unique index active_episode_cast on public.cast_assignments(character_id,episode_id) where ended_at is null and episode_id is not null;
create table public.week_cast (
 project_id uuid not null, week_id uuid not null, character_id uuid not null, assignment_id uuid not null,
 assigned_at timestamptz not null default now(),
 primary key(project_id,week_id,character_id,assignment_id),
 foreign key(project_id,week_id,character_id) references public.week_characters(project_id,week_id,character_id),
 foreign key(project_id,character_id,assignment_id) references public.cast_assignments(project_id,character_id,id)
);
alter table public.week_cast enable row level security;
-- An accepted audition must exist, unless an explicit manual assignment is recorded.
create function public.dw_validate_cast() returns trigger language plpgsql set search_path='' as $$
begin
 if not exists(select 1 from public.project_members m where m.project_id=new.project_id and m.member_id=new.member_id and m.role='voice_actor' and m.ended_at is null) then
  raise exception 'Active voice actor membership required' using errcode='23514';
 end if;
 if new.audition_id is not null and not exists(select 1 from public.audition_reviews r where r.audition_id=new.audition_id and r.decision='approved') then
  raise exception 'Approved audition required' using errcode='23514';
 end if;
 return new;
end $$;
create trigger dw_validate_cast before insert on public.cast_assignments for each row execute function public.dw_validate_cast();
create function public.dw_validate_week_cast() returns trigger language plpgsql set search_path='' as $$
begin
 if not exists(select 1 from public.cast_assignments a join public.weeks w on w.project_id=a.project_id and w.id=new.week_id where a.id=new.assignment_id and a.project_id=new.project_id and a.character_id=new.character_id and (a.episode_id is null or a.episode_id=w.episode_id) and a.ended_at is null) then
  raise exception 'Assignment does not belong to this episode or is inactive' using errcode='23514';
 end if;
 return new;
end $$;
create trigger dw_validate_week_cast before insert or update on public.week_cast for each row execute function public.dw_validate_week_cast();
alter table public.deliveries add constraint delivery_scheduled_assignment foreign key(project_id,week_id,character_id,assignment_id) references public.week_cast(project_id,week_id,character_id,assignment_id);
-- Dedicated response per source, then one delivery per scheduled character/week.
alter table public.integration_sources add column episode_id uuid,
 add constraint source_episode_scope foreign key(project_id,episode_id) references public.episodes(project_id,id),
 add constraint delivery_form_requires_episode check(kind <> 'delivery_form' or episode_id is not null),
 add constraint source_project_key unique(project_id,id);
create unique index one_delivery_form_per_episode on public.integration_sources(episode_id) where kind='delivery_form';
create table public.inbound_responses (
 id uuid primary key default gen_random_uuid(), project_id uuid not null, source_id uuid not null,
 response_key text not null check(length(trim(response_key))>0), payload jsonb not null default '{}'::jsonb,
 status text not null default 'pending' check(status in ('pending','processing','imported','needs_review','failed')),
 attempts integer not null default 0 check(attempts>=0), last_error text, received_at timestamptz not null default now(),
 unique(source_id,response_key), unique(project_id,id),
 foreign key(project_id,source_id) references public.integration_sources(project_id,id)
);
alter table public.inbound_responses enable row level security;
alter table public.deliveries add column inbound_response_id uuid,
 add constraint delivery_response_scope foreign key(project_id,inbound_response_id) references public.inbound_responses(project_id,id),
 add constraint one_response_per_week_character unique(inbound_response_id,week_id,character_id);
create function public.dw_validate_delivery_source() returns trigger language plpgsql set search_path='' as $$
begin
 if new.inbound_response_id is not null and not exists(
 select 1 from public.inbound_responses r join public.integration_sources s on s.id=r.source_id and s.project_id=r.project_id
 join public.weeks w on w.project_id=r.project_id and w.id=new.week_id
 where r.id=new.inbound_response_id and r.project_id=new.project_id and s.kind='delivery_form' and s.episode_id=w.episode_id
 ) then raise exception 'Response source is not the delivery form of this episode' using errcode='23514'; end if;
 return new;
end $$;
create trigger dw_validate_delivery_source before insert or update on public.deliveries for each row execute function public.dw_validate_delivery_source();
create table public.delivery_files (
 delivery_id uuid not null references public.deliveries(id), drive_file_id text not null check(length(trim(drive_file_id))>0),
 primary key(delivery_id,drive_file_id)
);
alter table public.delivery_files enable row level security;
create table public.delivery_review_history (
 id uuid primary key default gen_random_uuid(), delivery_id uuid not null references public.deliveries(id),
 reviewer_id uuid not null references public.members(id),
 decision text not null check(decision in ('approved','revision_requested','rejected')),
 notes text, reviewed_at timestamptz not null default now(),
 check(decision <> 'revision_requested' or length(trim(coalesce(notes,'')))>0)
);
alter table public.delivery_review_history enable row level security;
alter table public.delivery_reviews add constraint revision_comment_required check(decision <> 'revision_requested' or length(trim(coalesce(notes,'')))>0);
create function public.dw_log_delivery_review() returns trigger language plpgsql set search_path='' as $$
begin
 insert into public.delivery_review_history(delivery_id,reviewer_id,decision,notes,reviewed_at) values(new.delivery_id,new.reviewer_id,new.decision,new.notes,new.reviewed_at);
 return new;
end $$;
create trigger dw_log_delivery_review after insert or update on public.delivery_reviews for each row execute function public.dw_log_delivery_review();
-- Deny all client writes until authenticated service operations are implemented.
-- Only catalog data is readable with a real membership; sensitive data remains server-only.
do $$ declare t record; begin
 for t in select tablename from pg_tables where schemaname='public' loop
 execute format('revoke all on table public.%I from anon, authenticated, public',t.tablename);
 execute format('grant all on table public.%I to service_role',t.tablename);
 end loop;
end $$;
grant select on public.members,public.member_global_roles,public.project_members,public.projects,public.seasons,public.episodes,public.weeks,public.characters to authenticated;
create policy own_member on public.members for select to authenticated using(auth_user_id=(select auth.uid()));
create policy own_global_roles on public.member_global_roles for select to authenticated using(exists(select 1 from public.members m where m.id=member_id and m.auth_user_id=(select auth.uid()) and m.community_status='active'));
create policy own_project_memberships on public.project_members for select to authenticated using(exists(select 1 from public.members m where m.id=member_id and m.auth_user_id=(select auth.uid()) and m.community_status='active'));
create policy catalog_project_access on public.projects for select to authenticated using(
 exists(select 1 from public.project_members pm where pm.project_id=id and pm.ended_at is null)
 or exists(select 1 from public.member_global_roles r where r.role in ('director','admin'))
);
create policy catalog_season_access on public.seasons for select to authenticated using(exists(select 1 from public.projects p where p.id=project_id));
create policy catalog_episode_access on public.episodes for select to authenticated using(exists(select 1 from public.projects p where p.id=project_id));
create policy catalog_week_access on public.weeks for select to authenticated using(exists(select 1 from public.projects p where p.id=project_id));
create policy catalog_character_access on public.characters for select to authenticated using(exists(select 1 from public.projects p where p.id=project_id));
revoke execute on function public.dw_validate_cast(),public.dw_validate_week_cast(),public.dw_validate_delivery_source(),public.dw_log_delivery_review() from public,anon,authenticated;
