export const norm=s=>String(s??'').normalize('NFKC').trim().toLocaleLowerCase('pt-BR');
export function weekNumber(v){const m=String(v??'').trim().match(/^(?:semana\s*)?0*(\d+)$/i);return m&&Number(m[1])>0?Number(m[1]):null}
export function episodeTracking({episodes,weeks,characters,links,legacyEpisodes,cuts,rosters,projectWeeks,projectRoster,cast,deliveries,events,episodeLinks=[]}){
 const id=v=>v==null||v===''?null:String(v),num=weekNumber,byChar=new Map(characters.map(c=>[c.id,c.name]));
 const castNames=name=>[...new Set(cast.filter(x=>norm(x.payload.personagem)===norm(name)&&(x.payload.ativo===true||String(x.payload.ativo).toLowerCase()==='true')).map(x=>x.payload.dublador).filter(Boolean))];
 const epMap=new Map();
 for(const old of legacyEpisodes){const x=old.payload;const matches=episodes.filter(e=>e.drive_folder_id&&x.pasta_drive_id===e.drive_folder_id);const exact=matches.length?matches:episodes.filter(e=>Number(e.number)===Number(x.numero)&&norm(e.title)===norm(x.titulo)&&norm(e.title));if(exact.length===1)epMap.set(id(x.id??old.source_key),exact[0].id)}
 const cutMap=new Map(cuts.map(c=>[id(c.payload.id??c.source_key),{ep:epMap.get(id(c.payload.episodio_id)),week:num(c.payload.semana),oldEp:id(c.payload.episodio_id)}]));
 const confirmedLinks=new Map(episodeLinks.map(x=>[x.source_table+'|'+x.source_key,x]));const latest=new Map();for(const e of events){const k=String(e.source_key),old=latest.get(k);if(!old||String(e.created_at)>String(old.created_at)||String(e.created_at)===String(old.created_at)&&String(e.id)>String(old.id))latest.set(k,e)}
 const received=deliveries.map(d=>{const x=d.payload,cut=cutMap.get(id(x.episodio_corte_id)),explicit=epMap.get(id(x.episodio_id)),week=num(x.semana),hasCut=id(x.episodio_corte_id)!==null,hasEp=id(x.episodio_id)!==null;const bad=(hasCut&&(!cut||!cut.ep||!cut.week))||(hasEp&&!explicit)||(cut&&explicit&&cut.ep!==explicit)||(cut&&week&&cut.week!==week);const manual=confirmedLinks.get('entregas_producao|'+d.source_key);const assigned=!bad&&!hasEp&&!hasCut&&manual&&manual.week_number===week&&episodes.some(e=>e.id===manual.episode_id)?manual.episode_id:null;return {key:String(d.source_key),name:x.personagem||'Personagem não informado',actor:x.dublador||'Dublador não informado',week:bad?week:(cut?.week||week),ep:bad?null:(cut?.ep||explicit||assigned||null),manual:Boolean(assigned),conflict:Boolean(bad),state:latest.get(String(d.source_key))?.decision||x.status||'pendente',file:Boolean(x.video_url),date:x.data_envio||x.criado_em||null}});
 const groups=new Map(),projectGroups=new Map();
 function ensure(ep,week){if(!week)return null;const k=ep+'|'+week;if(!groups.has(k))groups.set(k,{ep,week,expected:new Map(),received:[],native:null,source:null});return groups.get(k)}
 function projectGroup(week){const k=week??'unknown';if(!projectGroups.has(k))projectGroups.set(k,{week,expected:new Map(),received:[],source:null});return projectGroups.get(k)}
 function expect(group,name,actor){if(!group||typeof name!=='string'||!norm(name))return;const k=norm(name);if(!group.expected.has(k))group.expected.set(k,{name,actors:new Set()});const entry=group.expected.get(k);for(const a of actor?[actor]:castNames(name))entry.actors.add(a)}
 for(const w of weeks){const g=ensure(w.episode_id,num(w.number));if(!g)continue;g.native=w;for(const l of links.filter(x=>x.week_id===w.id))expect(g,byChar.get(l.character_id))}
 for(const c of cuts){const x=c.payload,ep=epMap.get(id(x.episodio_id));if(ep){const g=ensure(ep,num(x.semana));if(g)g.source=x}}
 for(const old of rosters){const x=old.payload,ep=epMap.get(id(x.episodio_id));if(!ep)continue;let names=x.personagens;try{if(typeof names==='string')names=JSON.parse(names)}catch{names=[]}const g=ensure(ep,num(x.semana));if(Array.isArray(names))for(const name of names)expect(g,name)}
 const autoWeeks=new Map(),importedEpisodes=new Set(epMap.values());
 // A project-level roster is a duplicate only when the entire roster matches a single episode week.
 // Infer legacy delivery location only if the project had one imported episode and no competing active episode.
 const uniqueEpisode=importedEpisodes.size===1&&episodes.filter(e=>e.status!=='planning').every(e=>importedEpisodes.has(e.id))?[...importedEpisodes][0]:null;
 for(const w of projectWeeks){const x=w.payload,week=num(x.semana),sourceKey=String(w.source_key),roster=projectRoster.filter(a=>id(a.payload.projeto_semana_id)===id(x.id??w.source_key)),keys=new Set(roster.map(a=>norm(a.payload.personagem_snapshot)).filter(Boolean));const manual=confirmedLinks.get('projeto_semanas|'+sourceKey);
  const candidates=[...groups.values()].filter(g=>g.week===week&&keys.size>0&&g.expected.size===keys.size&&[...keys].every(k=>g.expected.has(k)));
  const auto=uniqueEpisode&&candidates.length===1&&candidates[0].ep===uniqueEpisode?uniqueEpisode:null;
  const ep=manual?.week_number===week&&episodes.some(e=>e.id===manual.episode_id)?manual.episode_id:auto;
  const g=ep?ensure(ep,week):projectGroup(week);if(!g)continue;g.source=g.source||x;g.projectWeekKey=sourceKey;g.inferred=Boolean(auto&&!manual);if(auto&&!manual)autoWeeks.set(week,auto);else if(manual)g.manual=true;
  for(const item of roster){const name=item.payload.personagem_snapshot;expect(g,name,castNames(name).length?null:item.payload.dublador_snapshot)}
 }
 for(const d of received){if(!d.ep&&!d.conflict&&autoWeeks.has(d.week)){d.ep=autoWeeks.get(d.week);d.inferred=true}}

 for(const d of received){if(d.ep&&d.week)ensure(d.ep,d.week).received.push(d);else projectGroup(d.week).received.push(d)}
 const finish=(g,projectOnly=false)=>{const candidates=projectOnly?[]:received.filter(d=>!d.ep&&d.week===g.week);const expected=[...g.expected.values()].map(x=>{const matches=g.received.filter(d=>norm(d.name)===norm(x.name));const possible=candidates.filter(d=>norm(d.name)===norm(x.name));const withFile=matches.filter(d=>d.file&&!d.conflict);return {name:x.name,actors:[...x.actors],matches,possible,status:projectOnly?(withFile.length?'Recebido na semana':matches.length?'Envio sem arquivo':'Sem envio registrado'):withFile.length?'Recebido':matches.length?'Envio sem arquivo':possible.length?'Vínculo a confirmar':'Sem entrega vinculada'}});
 return {...g,expected,received:g.received,possible:candidates,confirmed:expected.filter(x=>x.status==='Recebido'||x.status==='Recebido na semana').length}};
 return {byEpisode:episodes.map(e=>({id:e.id,weeks:[...groups.values()].filter(g=>g.ep===e.id).sort((a,b)=>a.week-b.week).map(g=>finish(g))})),unassigned:[...projectGroups.values()].sort((a,b)=>(a.week??9999)-(b.week??9999)).map(g=>finish(g,true))};
}
