export function splitProjectNotes(value){
 const raw=String(value??''),blocks=[],parsed={};
 const human=raw.replace(/\[\[([A-Z][A-Z0-9_]*)\]\]([\s\S]*?)(?:\[\[\/\1\]\]|$)/g,(full,key,body)=>{
  blocks.push(full);try{let data;try{data=JSON.parse(body.trim())}catch{data=JSON.parse(body.trim().replace(/\\n/g,'\n').replace(/\\"/g,'"'))}if(data&&typeof data==='object'&&!Array.isArray(data))parsed[key]=data}catch{}return '';
 }).trim();
 return {human,blocks,parsed};
}
export function mergeProjectNotes(notes,previous){return [String(notes??'').trim(),...splitProjectNotes(previous).blocks].filter(Boolean).join('\n')||null}
const linkGroups={
 'Pastas do projeto':{pasta:'Pasta principal',drive_pasta_link:'Pasta principal',projeto:'Pasta de produção',videos:'Vídeos de referência',drive_videos_link:'Vídeos de referência',cortes:'Cortes',drive_cortes_link:'Cortes',cortesProjeto:'Cortes do projeto',finalizados:'Episódios finalizados',drive_final_link:'Episódios finalizados',entregasProjeto:'Entregas do projeto',video_editor_link:'Vídeo para edição',video_base_url:'Vídeo de referência',trilha_url:'Trilha de áudio'},
 'Seleções e testes':{selecao:'Pasta de seleção',falasTeste:'Falas para teste',respostasSelecao:'Respostas da seleção',formSelecao:'Formulário de seleção',form_selecao_link:'Formulário de seleção',planilhaSelecao:'Planilha de seleção',planilha_selecao_link:'Planilha de seleção'},
 'Entregas':{formEntregas:'Formulário de entregas',form_entregas_link:'Formulário de entregas',form_entregas_url:'Formulário de entregas',planilhaEntregas:'Planilha de entregas',planilha_entregas_link:'Planilha de entregas',planilha_entregas_url:'Planilha de entregas',Advertencia:'Advertências'}
};
export function projectLinks(current,original={},records=[]){
 const result=[],seen=new Set();
 const labels=new Map(Object.entries(linkGroups).flatMap(([group,keys])=>Object.entries(keys).map(([k,label])=>[k,{group,label}])));
 function append(key,value,context=''){if(typeof value!=='string'||!value.trim())return;
 // Check URL using a narrow HTTPS pattern and validate with URL on the browser before rendering.
 if(!/^https:\/\/[^\/\s?#@]+(?:[\/?#]|$)/i.test(value.trim())||/\s/.test(value))return;
 const meta=labels.get(key);if(!meta&&!/(?:link|url|pasta|form|planilha)/i.test(key))return;if(/capa|image|avatar/i.test(key))return;
 const label=(meta?.label||key.replaceAll('_',' '))+(context?' · '+context:'');const group=context?'Materiais por episódio e corte':meta?.group||'Outros materiais';const signature=group+'|'+label+'|'+value;if(seen.has(signature))return;seen.add(signature);result.push({group,label,url:value.trim()});
 }
 function from(obj,context=''){for(const [k,v] of Object.entries(obj||{}))append(k,v,context);for(const [k,v] of Object.entries(splitProjectNotes(obj?.observacoes??obj?.description).parsed.DRIVE_LINKS||{}))append(k,v,context)}
 from(current);from(original);if(current?.drive_folder_id&&/^[\w-]+$/.test(current.drive_folder_id))append('pasta','https://drive.google.com/drive/folders/'+current.drive_folder_id);
 for(const item of records){const x=item.payload||{};const context=item.source_table==='projeto_episodios'?'EP '+(x.numero??x.titulo??''):item.source_table==='episodio_cortes'?'Semana '+(x.semana??''):'';from(x,context)}
 return result;
}