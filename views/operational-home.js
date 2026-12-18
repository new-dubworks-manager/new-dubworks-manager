import {reviewState} from './operational-status.js';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(label,click,cls='portal-outline')=>{const b=el('button',label,cls);b.type='button';b.onclick=click;return b};
const states={planning:'Planejamento',selection:'Em seleção',production:'Em produção',editing:'Em edição',completed:'Finalizado',archived:'Arquivado'};
async function all(query){const rows=[];for(let start=0;;start+=200){const {data,error}=await query().range(start,start+199);if(error||!Array.isArray(data))throw error||Error('Dados indisponíveis');rows.push(...data);if(data.length<200)return rows}}
export async function renderOperationalHome({client,host,active,navigate,canApproveSelections}){
 const root=el('section',undefined,'portal-card operational-home');host.append(root);
 const header=el('div',undefined,'operational-heading');header.append(el('h2','Central de produção'),button('Todos os projetos →',()=>navigate('Projetos')));root.append(header);
 const loading=el('p','Carregando atividades reais…','portal-muted');root.append(loading);
 const live=()=>active()&&root.isConnected;
 try{
  const projects=await all(()=>client.from('projects').select('id,name,status').order('id'));
  if(!live())return;
  const items=projects.filter(p=>!['completed','archived'].includes(p.status));
  const ids=new Set(projects.filter(p=>p.status!=='archived').map(p=>p.id));
  const query=async(type)=>{
   const records=(await all(()=>client.from('legacy_project_items').select('project_id,source_table,source_key,payload').eq('source_table',type).order('source_key'))).filter(x=>ids.has(x.project_id));
   const events=[];for(let i=0;i<records.length;i+=100){const keys=records.slice(i,i+100).map(x=>x.source_key);events.push(...await all(()=>client.from('legacy_review_events').select('source_key,decision,created_at,id').eq('source_table',type).in('source_key',keys).order('id')))}
   return records.filter(x=>reviewState(x,events)==='pendente');
  };
  const [deliveries,tests]=await Promise.allSettled([query('entregas_producao'),query('selecao_avaliacoes')]);
  if(!live())return;loading.remove();
  const buckets=[{label:'Entregas importadas a avaliar',tab:'Entregas',result:deliveries},{label:'Testes importados a avaliar',tab:'Seleções e testes',result:tests}];
  const summary=el('div',undefined,'operational-metrics');
  for(const p of [{label:'Em produção',count:items.filter(p=>p.status==='production').length},{label:'Em seleção',count:items.filter(p=>p.status==='selection').length},...buckets.map(b=>({label:b.label,count:b.result.status==='fulfilled'?b.result.value.length:null}))]){
   const tile=el('div',undefined,'operational-metric');tile.append(el('span',p.label,'portal-muted'),el('strong',p.count===null?'—':String(p.count)));summary.append(tile);
  }
  root.append(summary);
  const queue=el('div',undefined,'operational-queue');
  for(const b of buckets){
   const section=el('section');section.append(el('h3',b.label));
   if(b.result.status!=='fulfilled')section.append(el('p','Consulta indisponível; a quantidade não pôde ser verificada.','legacy-warning'));
   else if(!b.result.value.length)section.append(el('p','Nenhum registro importado pendente de avaliação.','portal-muted'));
   else {
    const counts=new Map();for(const x of b.result.value)counts.set(x.project_id,(counts.get(x.project_id)||0)+1);
    for(const [id,count] of [...counts].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0])))){const p=projects.find(x=>x.id===id);if(!p)continue;const row=button('',()=>navigate('Projetos',id,b.tab,null,null,'pendente'),'operational-line');row.append(el('strong',p.name),el('span',count+' a avaliar','operational-pill'),el('span','›'));section.append(row)}
   }
   queue.append(section)
  }
  root.append(queue);
  if(canApproveSelections)root.append(button('Ver testes recebidos pelo sistema →',()=>navigate('Projetos',null,'Seleções e testes')));
  const heading=el('div',undefined,'operational-heading');heading.append(el('h3','Projetos em andamento'));root.append(heading);
  const toolbar=el('div',undefined,'operational-filters'),search=el('input'),filter=el('select');search.type='search';search.placeholder='Buscar projeto';search.setAttribute('aria-label','Buscar projeto na central');filter.setAttribute('aria-label','Situação do projeto');
  for(const [key,label] of [['all','Todas as situações'],...Object.entries(states).filter(([k])=>!['completed','archived'].includes(k))]){const o=el('option',label);o.value=key;filter.append(o)}
  toolbar.append(search,filter);root.append(toolbar);const list=el('div',undefined,'operational-projects');root.append(list);
  const draw=()=>{list.replaceChildren();const visible=items.filter(p=>(filter.value==='all'||filter.value===p.status)&&p.name.toLocaleLowerCase('pt-BR').includes(search.value.trim().toLocaleLowerCase('pt-BR'))).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));for(const p of visible){const row=el('article',undefined,'operational-project-row'),name=button('',()=>navigate('Projetos',p.id),'operational-project-name');name.append(el('strong',p.name),el('span',states[p.status]||p.status,'portal-muted'));const links=el('div',undefined,'operational-project-actions');for(const [label,tab] of [['Entregas','Entregas'],['Elenco','Elenco'],['Episódios','Episódios'],['Testes','Seleções e testes'],['Arquivos','Arquivos']])links.append(button(label,()=>navigate('Projetos',p.id,tab)));row.append(name,links);list.append(row)}if(!visible.length)list.append(el('p','Nenhum projeto encontrado.','portal-muted'))};
  search.oninput=draw;filter.onchange=draw;draw();
 }catch{if(live())loading.textContent='Não foi possível carregar a central. Reabra o Início para tentar novamente.'}
}
