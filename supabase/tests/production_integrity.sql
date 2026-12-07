-- Synthetic integration tests: roll back all fixtures.
do $test$
declare p uuid; p2 uuid; s uuid; e1 uuid; e2 uuid; w1 uuid; w2 uuid; w3 uuid; ch uuid; m uuid; asg uuid; src uuid; resp uuid; d1 uuid;
begin
 begin
 insert into public.projects(name) values('TEST ONLY') returning id into p;
 insert into public.projects(name) values('TEST OTHER') returning id into p2;
 insert into public.seasons(project_id,number) values(p,1) returning id into s;
 insert into public.episodes(project_id,season_id,number) values(p,s,1) returning id into e1;
 insert into public.episodes(project_id,season_id,number) values(p,s,2) returning id into e2;
 insert into public.weeks(project_id,episode_id,number,end_seconds) values(p,e1,1,300) returning id into w1;
 insert into public.weeks(project_id,episode_id,number,end_seconds) values(p,e2,1,300) returning id into w2;
 insert into public.weeks(project_id,episode_id,number,start_seconds,end_seconds) values(p,e1,2,300,600) returning id into w3;
 begin
 insert into public.weeks(project_id,episode_id,number,end_seconds) values(p2,e1,9,200);
 raise exception 'Cross-project week accepted'; exception when foreign_key_violation then null; end;
 begin
 insert into public.weeks(project_id,episode_id,number,end_seconds) values(p,e1,1,200);
 raise exception 'Duplicate week accepted'; exception when unique_violation then null; end;
 insert into public.characters(project_id,name) values(p,'TEST CHARACTER') returning id into ch;
 insert into public.members(display_name) values('TEST MEMBER') returning id into m;
 insert into public.project_members(project_id,member_id,role) values(p,m,'voice_actor');
 insert into public.cast_assignments(project_id,character_id,member_id,episode_id,manual_reason) values(p,ch,m,e1,'TEST') returning id into asg;
 insert into public.week_characters(project_id,week_id,character_id) values(p,w1,ch),(p,w2,ch),(p,w3,ch);
 begin
 insert into public.week_cast(project_id,week_id,character_id,assignment_id) values(p,w2,ch,asg);
 raise exception 'Cross-episode assignment accepted'; exception when check_violation then null; end;
 begin
 insert into public.deliveries(project_id,week_id,character_id,assignment_id,audio_drive_id) values(p,w1,ch,asg,'test');
 raise exception 'Unscheduled delivery accepted'; exception when foreign_key_violation then null; end;
 insert into public.week_cast(project_id,week_id,character_id,assignment_id) values(p,w1,ch,asg),(p,w3,ch,asg);
 begin
 insert into public.integration_sources(project_id,kind,external_id) values(p,'delivery_form','test-no-episode');
 raise exception 'Form without episode accepted'; exception when check_violation then null; end;
 insert into public.integration_sources(project_id,episode_id,kind,external_id) values(p,e1,'delivery_form','test-form') returning id into src;
 insert into public.inbound_responses(project_id,source_id,response_key) values(p,src,'test-response') returning id into resp;
 begin
 insert into public.inbound_responses(project_id,source_id,response_key) values(p,src,'test-response');
 raise exception 'Duplicate response accepted'; exception when unique_violation then null; end;
 insert into public.deliveries(project_id,week_id,character_id,assignment_id,inbound_response_id,audio_drive_id) values(p,w1,ch,asg,resp,'test-file-1') returning id into d1;
 insert into public.deliveries(project_id,week_id,character_id,assignment_id,inbound_response_id,audio_drive_id) values(p,w3,ch,asg,resp,'test-file-2');
 begin
 insert into public.deliveries(project_id,week_id,character_id,assignment_id,inbound_response_id,audio_drive_id) values(p,w1,ch,asg,resp,'test-file-duplicate');
 raise exception 'Duplicate response per week accepted'; exception when unique_violation then null; end;
 begin
 insert into public.delivery_reviews(delivery_id,reviewer_id,decision) values(d1,m,'revision_requested');
 raise exception 'Revision without comment accepted'; exception when check_violation then null; end;
 insert into public.delivery_reviews(delivery_id,reviewer_id,decision,notes) values(d1,m,'revision_requested','TEST');
 update public.delivery_reviews set decision='approved' where delivery_id=d1;
 if (select count(*) from public.delivery_review_history where delivery_id=d1) <> 2 then raise exception 'Review history failed'; end if;
 if has_table_privilege('anon','public.projects','SELECT') or has_table_privilege('authenticated','public.deliveries','INSERT') or has_table_privilege('authenticated','public.member_global_roles','UPDATE') then raise exception 'Unexpected client privileges'; end if;
 raise exception using errcode='P9999', message='Rollback all fixtures';
 exception when sqlstate 'P9999' then null;
 end;
end $test$;
select '10 integrity assertions passed; multiweek insertion accepted; fixtures rolled back' as result;