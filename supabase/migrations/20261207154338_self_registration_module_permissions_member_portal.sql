
-- Self-registration and module-based authorization. Roles declared by members are descriptive only.
alter table public.members add column declared_role text not null default 'community'
 check(declared_role in ('community','voice_actor','editor','leader','admin','moderator','recruiter','marketing','events','finance','director')),
 add column stage_name text check(stage_name is null or length(stage_name)<=100),
 add constraint member_display_name_size check(length(display_name)<=120);
grant insert(auth_user_id,display_name,declared_role,stage_name),update(display_name,declared_role,stage_name) on public.members to authenticated;
create policy self_register_member on public.members for insert to authenticated with check (
 auth_user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and community_status='active'
);
create policy self_edit_member on public.members for update to authenticated using (
 auth_user_id=(select auth.uid()) and community_status='active'
) with check(auth_user_id=(select auth.uid()) and community_status='active');
create table public.module_permissions (
 member_id uuid not null references public.members(id),
 module text not null check(module in ('projects','selections','cast','episodes','deliveries','files','members','calendar','commercial','finance','reports','settings')),
 action text not null check(action in ('view','create','edit','delete','approve','manage_permissions')),
 scope text not null check(scope in ('all','linked')),
 granted_by uuid references public.members(id),
 granted_at timestamptz not null default now(),
 primary key(member_id,module,action),
 check(action <> 'manage_permissions' or (module='settings' and scope='all'))
);
alter table public.module_permissions enable row level security;
revoke all on public.module_permissions from public,anon,authenticated;
grant select on public.module_permissions to authenticated;
grant all on public.module_permissions to service_role;
create policy own_module_permissions on public.module_permissions for select to authenticated using (
 exists(select 1 from public.members m where m.id=member_id and m.auth_user_id=(select auth.uid()) and m.community_status='active')
);
-- Project roles no longer grant global administrative access.
drop policy catalog_project_access on public.projects;
create policy catalog_project_access on public.projects for select to authenticated using (
 exists(select 1 from public.project_members pm where pm.project_id=projects.id and pm.ended_at is null)
 or exists(select 1 from public.module_permissions mp where mp.module='projects' and mp.action='view' and mp.scope='all')
);
revoke select on public.member_global_roles from authenticated;
drop policy own_global_roles on public.member_global_roles;
comment on table public.member_global_roles is 'Retired for authorization; module_permissions is the only source of administrative grants.';
-- Read only published vacancy snapshots; never expose unpublished project folders to applicants.
grant select(id,project_id,status,deadline) on public.selection_rounds to authenticated;
create policy member_open_rounds on public.selection_rounds for select to authenticated using(
 status='open' and (deadline is null or deadline>now()) and exists(select 1 from public.members m where m.auth_user_id=(select auth.uid()) and m.community_status='active')
);
create table public.portal_vacancies (
 project_id uuid not null, round_id uuid not null, character_id uuid not null,
 project_title text not null check(length(trim(project_title)) between 1 and 200),
 character_name text not null check(length(trim(character_name)) between 1 and 200),
 instructions text not null default '',
 published_at timestamptz not null default now(),
 primary key(project_id,round_id,character_id),
 foreign key(project_id,round_id,character_id) references public.selection_slots(project_id,round_id,character_id)
);
alter table public.portal_vacancies enable row level security;
revoke all on public.portal_vacancies from public,anon,authenticated;
grant select on public.portal_vacancies to authenticated;
grant all on public.portal_vacancies to service_role;
create policy open_published_vacancies on public.portal_vacancies for select to authenticated using (
 exists(select 1 from public.selection_rounds r where r.id=portal_vacancies.round_id and r.project_id=portal_vacancies.project_id and r.status='open' and (r.deadline is null or r.deadline>now()))
);
-- Native tests use the existing audition entity; Drive imports remain optional.
alter table public.auditions alter column audio_drive_id drop not null,
 add column audio_storage_path text,
 add constraint audition_has_audio check ((audio_drive_id is not null and audio_storage_path is null) or (audio_drive_id is null and audio_storage_path is not null));
create unique index unique_native_audition on public.auditions(round_id,character_id,candidate_id) where audio_storage_path is not null;
grant select on public.auditions,public.audition_reviews to authenticated;
create policy own_auditions on public.auditions for select to authenticated using (
 exists(select 1 from public.members m where m.id=candidate_id and m.auth_user_id=(select auth.uid()) and m.community_status='active')
);
create policy own_audition_reviews on public.audition_reviews for select to authenticated using (
 exists(select 1 from public.auditions a where a.id=audition_id)
);
-- Native submission writes stay server-only until private file upload and authorization are implemented.
