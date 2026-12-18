// Presentation of the existing authoritative records; does not create or infer links.
export function latestReview(events, key) {
 return events.filter(e=>String(e.source_key)===String(key)).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))||String(b.id).localeCompare(String(a.id)))[0];
}
export function reviewState(item,events) {
 return String(latestReview(events,item.source_key)?.decision||item.payload?.status||'pendente').toLowerCase();
}
export function weeklyStatus(entry, {episodeKnown,otherScope=false}={}) {
 const valid=entry.matches.filter(d=>d.file&&!d.conflict);
 if(valid.length){
  const latest=[...valid].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.key).localeCompare(String(a.key)))[0];
  const state=String(latest.state||'').toLowerCase();
  if(state==='aprovado')return {key:'approved',label:'Aprovado',delivery:latest};
  if(state==='regravacao'||state==='reprovado')return {key:'revision',label:state==='regravacao'?'Regravação':'Reprovado',delivery:latest};
  return {key:'received',label:'Recebido · avaliar',delivery:latest};
 }
 if(entry.possible.length||entry.matches.some(d=>d.conflict)||otherScope)
  return {key:'uncertain',label:'Vínculo a confirmar'};
 if(entry.matches.length)return {key:'missing',label:'Envio sem arquivo'};
 return {key:'missing',label:episodeKnown?'Sem entrega vinculada':'Sem envio registrado'};
}
export function buildWeeklyRows(tracking,episodes) {
 const groups=[...tracking.byEpisode.flatMap(e=>e.weeks.map(w=>({w,episode:episodes.find(x=>x.id===e.id)}))),...tracking.unassigned.map(w=>({w,episode:null}))];
 const normalize=s=>String(s??'').normalize('NFKC').trim().toLocaleLowerCase('pt-BR');
 const rows=[];
 for(const {w,episode} of groups)for(const x of w.expected){
  const otherScope=!episode&&tracking.byEpisode.some(e=>e.weeks.some(g=>g.week===w.week&&g.received.some(d=>normalize(d.name)===normalize(x.name)&&d.file)));
  const result=weeklyStatus(x,{episodeKnown:!!episode,otherScope});
  rows.push({...result,episodeId:episode?.id||null,episodeNumber:episode?.number??null,episodeTitle:episode?.title||null,week:w.week,name:x.name,actors:x.actors,actualActor:result.delivery?.actor||null,deadline:w.native?.deadline||w.source?.prazo_em||null});
 }
 return {rows, undefinedWeeks:groups.filter(g=>!g.w.expected.length).length};
}
