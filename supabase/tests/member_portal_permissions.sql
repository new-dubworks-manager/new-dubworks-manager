-- Synthetic identity and permission tests; never persist fixtures.
do $test$
declare u uuid:=gen_random_uuid(); other_user uuid:=gen_random_uuid(); m uuid; p uuid; r_open uuid; r_closed uuid; ch uuid; other_member uuid;
begin
 begin
 insert into auth.users(id,email,aud,role,email_confirmed_at) values(u,u::text||'@example.invalid','authenticated','authenticated',now()),(other_user,other_user::text||'@example.invalid','authenticated','authenticated',now());
 insert into public.members(auth_user_id,display_name) values(other_user,'TEST OTHER') returning id into other_member;
 insert into public.projects(name) values('TEST PROJECT') returning id into p;
 insert into public.characters(project_id,name) values(p,'TEST CHARACTER') returning id into ch;
 insert into public.selection_rounds(project_id,title,status,deadline) values(p,'TEST OPEN','open',now()+interval '1 day') returning id into r_open;
 insert into public.selection_rounds(project_id,title,status,deadline) values(p,'TEST CLOSED','closed',now()+interval '1 day') returning id into r_closed;
 insert into public.selection_slots(project_id,round_id,character_id) values(p,r_open,ch),(p,r_closed,ch);
 insert into public.portal_vacancies(project_id,round_id,character_id,project_title,character_name) values(p,r_open,ch,'TEST PROJECT','TEST CHARACTER'),(p,r_closed,ch,'TEST PROJECT','TEST CHARACTER');
 perform set_config('request.jwt.claims',json_build_object('sub',u,'role','authenticated','is_anonymous',false)::text,true);
 execute 'set local role authenticated';
 insert into public.members(auth_user_id,display_name,declared_role) values(u,'TEST SELF','director') returning id into m;
 if (select count(*) from public.members where id=other_member)<>0 then raise exception 'Other profile leaked'; end if;
 if (select count(*) from public.module_permissions where member_id=m)<>0 then raise exception 'Self elevation'; end if;
 if (select count(*) from public.projects where id=p)<>0 then raise exception 'Private project leaked'; end if;
 if (select count(*) from public.portal_vacancies where round_id=r_open)<>1 then raise exception 'Open vacancy not visible'; end if;
 if (select count(*) from public.portal_vacancies where round_id=r_closed)<>0 then raise exception 'Closed vacancy leaked'; end if;
 begin
 insert into public.module_permissions(member_id,module,action,scope) values(m,'settings','manage_permissions','all');
 raise exception 'Self grant accepted'; exception when insufficient_privilege then null; end;
 begin
 update public.members set community_status='inactive' where id=m;
 raise exception 'Self status update accepted'; exception when insufficient_privilege then null; end;
 update public.members set stage_name='TEST ARTIST' where id=m;
 if (select stage_name from public.members where id=m) is distinct from 'TEST ARTIST' then raise exception 'Self edit failed'; end if;
 execute 'reset role';
 raise exception using errcode='P9999',message='Rollback fixtures';
 exception when sqlstate 'P9999' then null;
 end;
end $test$;
select 'Self registration, own profile, no escalation, private project, open/closed vacancy, self edit and restricted writes passed' as result;