create table public.members (
 id uuid primary key default gen_random_uuid(),
 auth_user_id uuid unique references auth.users(id) on delete set null,
 display_name text not null check (length(trim(display_name))>0),
 community_status text not null default 'active' check (community_status in ('active','inactive','left')),
 created_at timestamptz not null default now()
);
create table public.projects (
 id uuid primary key default gen_random_uuid(),
 name text not null check (length(trim(name))>0),
 description text, cover_url text, drive_folder_id text unique,
 status text not null default 'planning' check(status in ('planning','selection','production','editing','completed','archived')),
 created_at timestamptz not null default now()
);
create table public.project_members (
 project_id uuid not null references public.projects(id),
 member_id uuid not null references public.members(id),
 role text not null check(role in ('voice_actor','leader','editor','reviewer','coordinator')),
 joined_at timestamptz not null default now(),
 ended_at timestamptz,
 primary key(project_id,member_id,role),
 check(ended_at is null or ended_at>=joined_at)
);
create table public.characters (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.projects(id),
 name text not null, image_url text, test_material_drive_id text,
 unique(project_id,id)
);
create table public.selection_rounds (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.projects(id),
 title text not null, form_id text unique,
 status text not null default 'draft' check(status in ('draft','open','closed')),
 deadline timestamptz, unique(project_id,id)
);
create table public.selection_slots (
 project_id uuid not null,
 round_id uuid not null,
 character_id uuid not null,
 primary key(project_id,round_id,character_id),
 foreign key(project_id,round_id) references public.selection_rounds(project_id,id),
 foreign key(project_id,character_id) references public.characters(project_id,id)
);
create table public.auditions (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null, round_id uuid not null, character_id uuid not null,
 candidate_id uuid not null references public.members(id),
 external_response_id text unique, audio_drive_id text not null,
 received_at timestamptz not null default now(),
 foreign key(project_id,round_id,character_id) references public.selection_slots(project_id,round_id,character_id),
 unique(project_id,character_id,candidate_id,id)
);
create table public.audition_reviews (
 audition_id uuid primary key references public.auditions(id),
 reviewer_id uuid not null references public.members(id),
 decision text not null check(decision in ('approved','rejected','shortlisted')),
 notes text, reviewed_at timestamptz not null default now()
);
create table public.cast_assignments (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null, character_id uuid not null, member_id uuid not null,
 audition_id uuid,
 member_role text generated always as ('voice_actor'::text) stored,
 started_at timestamptz not null default now(), ended_at timestamptz,
 foreign key(project_id,character_id) references public.characters(project_id,id),
 foreign key(project_id,member_id,member_role) references public.project_members(project_id,member_id,role),
 foreign key(project_id,character_id,member_id,audition_id) references public.auditions(project_id,character_id,candidate_id,id),
 unique(project_id,character_id,id),
 check(ended_at is null or ended_at>=started_at)
);
create unique index one_active_cast_per_character on public.cast_assignments(character_id) where ended_at is null;
create table public.seasons (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id),
 number integer not null check(number>0), unique(project_id,number), unique(project_id,id)
);
create table public.episodes (
 id uuid primary key default gen_random_uuid(), project_id uuid not null, season_id uuid not null,
 number integer not null check(number>0), title text, drive_folder_id text unique,
 status text not null default 'planning' check(status in ('planning','production','editing','review','completed','archived')),
 foreign key(project_id,season_id) references public.seasons(project_id,id),
 unique(season_id,number), unique(project_id,id)
);
create table public.weeks (
 id uuid primary key default gen_random_uuid(), project_id uuid not null, episode_id uuid not null,
 number integer not null check(number>0), start_seconds integer not null default 0 check(start_seconds>=0),
 end_seconds integer not null, deadline timestamptz, reference_drive_id text,
 foreign key(project_id,episode_id) references public.episodes(project_id,id),
 unique(episode_id,number), unique(project_id,id), check(end_seconds>start_seconds)
);
create table public.week_characters (
 project_id uuid not null, week_id uuid not null, character_id uuid not null,
 primary key(project_id,week_id,character_id),
 foreign key(project_id,week_id) references public.weeks(project_id,id),
 foreign key(project_id,character_id) references public.characters(project_id,id)
);
create table public.deliveries (
 id uuid primary key default gen_random_uuid(), project_id uuid not null, week_id uuid not null, character_id uuid not null,
 assignment_id uuid not null, external_response_id text unique, audio_drive_id text not null,
 received_at timestamptz not null default now(),
 foreign key(project_id,week_id,character_id) references public.week_characters(project_id,week_id,character_id),
 foreign key(project_id,character_id,assignment_id) references public.cast_assignments(project_id,character_id,id)
);
create table public.delivery_reviews (
 delivery_id uuid primary key references public.deliveries(id),
 reviewer_id uuid not null references public.members(id),
 decision text not null check(decision in ('approved','revision_requested','rejected')),
 notes text, reviewed_at timestamptz not null default now()
);
create table public.integration_sources (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id),
 kind text not null check(kind in ('drive','selection_form','delivery_form')),
 external_id text not null, last_synced_at timestamptz,
 unique(kind,external_id)
);
create table public.sync_runs (
 id uuid primary key default gen_random_uuid(), source_id uuid not null references public.integration_sources(id),
 started_at timestamptz not null default now(), finished_at timestamptz,
 status text not null default 'running' check(status in ('running','success','failed')),
 imported_count integer not null default 0 check(imported_count>=0), error_summary text
);
create table public.audit_events (
 id uuid primary key default gen_random_uuid(), actor_id uuid references public.members(id),
 entity_type text not null, entity_id uuid not null, action text not null,
 occurred_at timestamptz not null default now(), details jsonb not null default '{}'::jsonb
);
alter table public.members enable row level security; revoke all on public.members from anon, authenticated;
alter table public.projects enable row level security; revoke all on public.projects from anon, authenticated;
alter table public.project_members enable row level security; revoke all on public.project_members from anon, authenticated;
alter table public.characters enable row level security; revoke all on public.characters from anon, authenticated;
alter table public.selection_rounds enable row level security; revoke all on public.selection_rounds from anon, authenticated;
alter table public.selection_slots enable row level security; revoke all on public.selection_slots from anon, authenticated;
alter table public.auditions enable row level security; revoke all on public.auditions from anon, authenticated;
alter table public.audition_reviews enable row level security; revoke all on public.audition_reviews from anon, authenticated;
alter table public.cast_assignments enable row level security; revoke all on public.cast_assignments from anon, authenticated;
alter table public.seasons enable row level security; revoke all on public.seasons from anon, authenticated;
alter table public.episodes enable row level security; revoke all on public.episodes from anon, authenticated;
alter table public.weeks enable row level security; revoke all on public.weeks from anon, authenticated;
alter table public.week_characters enable row level security; revoke all on public.week_characters from anon, authenticated;
alter table public.deliveries enable row level security; revoke all on public.deliveries from anon, authenticated;
alter table public.delivery_reviews enable row level security; revoke all on public.delivery_reviews from anon, authenticated;
alter table public.integration_sources enable row level security; revoke all on public.integration_sources from anon, authenticated;
alter table public.sync_runs enable row level security; revoke all on public.sync_runs from anon, authenticated;
alter table public.audit_events enable row level security; revoke all on public.audit_events from anon, authenticated;
create index project_members_member_idx on public.project_members(member_id);
create index deliveries_week_idx on public.deliveries(project_id,week_id,character_id);
create index auditions_round_idx on public.auditions(project_id,round_id,character_id);
