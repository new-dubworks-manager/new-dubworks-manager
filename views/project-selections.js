// Vagas e testes são processos dentro de Projetos, nunca módulos independentes.
const el=(tag,value,cls)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n};
const button=(label,fn,cls='portal-outline')=>{const b=el('button',label,cls);b.type='button';b.onclick=fn;return b};
const card=title=>{const c=el('article',undefined,'portal-card workspace-card');if(title)c.append(el('h2',title));return c};
const status=t=>el('p',t,'portal-muted');
const keyOf=v=>'audition:'+v.round_id+':'+v.character_id;
const mimeByExt={mp3:'audio/mpeg',wav:'audio/wav',m4a:'audio/mp4',aac:'audio/aac',ogg:'audio/ogg',webm:'audio/webm',flac:'audio/flac'};
const allowed=new Set([...Object.values(mimeByExt),'audio/mp3','audio/x-wav','audio/wave','audio/x-m4a','audio/x-flac']);
async function checked(q){const {data,error}=await q;if(error)throw error;return data}
export async function renderProjectSelections({client,member,user,host,active,drafts,projectId=null,resumeKey=null,canApprove=false}){
 const root=el('section',undefined,'project-selections');host.append(root);const live=()=>active()&&root.isConnected;let revision=0;
 async function load(){
  const n=++revision;root.replaceChildren(status('Carregando seleções e testes…'));
  try{
   let vq=client.from('portal_vacancies').select('project_id,round_id,character_id,project_title,character_name,instructions,published_at').order('published_at',{ascending:false}),tq=client.from('auditions').select('id,project_id,round_id,character_id,candidate_id,received_at,audio_storage_path,audition_reviews(decision,notes)').eq('candidate_id',member.id).order('received_at',{ascending:false});
   if(projectId){vq=vq.eq('project_id',projectId);tq=tq.eq('project_id',projectId)}
   const [vacancies,tests]=await Promise.all([checked(vq),checked(tq)]);if(!live()||n!==revision)return;
   root.replaceChildren();root.append(el('h2','Vagas abertas'));if(!vacancies.length)root.append(status('Nenhuma vaga publicada no momento.'));
   const saved=drafts.list().filter(d=>d.kind==='audition'&&(!projectId||d.projectId===projectId));
   for(const v of vacancies){const c=card(v.character_name);c.append(status(v.project_title),el('p',v.instructions||'Orientações ainda não informadas.'),button(drafts.get(keyOf(v))?'Continuar teste →':'Iniciar teste →',()=>open(v),'portal-primary'));root.append(c)}
   for(const d of saved.filter(d=>!vacancies.some(v=>keyOf(v)===d.key))){const c=card(d.title);c.append(status('A vaga não está mais disponível. O rascunho continua neste aparelho.'),button('Descartar rascunho',async()=>{if(confirm('Descartar este rascunho?')){drafts.remove(d.key);await drafts.deleteFile(d.key).catch(()=>{});load()}}));root.append(c)}
   const mine=card('Meus testes');const decisions={approved:'Aprovado',rejected:'Reprovado',shortlisted:'Em análise'};if(!tests.length)mine.append(status('Você ainda não enviou testes.'));
   for(const t of tests){const v=vacancies.find(v=>v.round_id===t.round_id&&v.character_id===t.character_id),r=Array.isArray(t.audition_reviews)?t.audition_reviews[0]:t.audition_reviews;const c=card(v?v.project_title+' · '+v.character_name:'Teste '+t.id.slice(0,8));c.append(status(new Date(t.received_at).toLocaleString('pt-BR')),el('strong',decisions[r?.decision]||'Aguardando avaliação'));if(r?.notes)c.append(el('p',r.notes));mine.append(c)}root.append(mine);
   if(canApprove){let q=client.from('auditions').select('id,project_id,round_id,character_id,received_at,audio_storage_path').order('received_at',{ascending:false});if(projectId)q=q.eq('project_id',projectId);const data=await checked(q);if(!live()||n!==revision)return;const c=card('Testes recebidos');if(!data.length)c.append(status('Nenhum teste recebido pelo novo sistema.'));for(const t of data){const v=vacancies.find(v=>v.round_id===t.round_id&&v.character_id===t.character_id),item=card(v?v.project_title+' · '+v.character_name:'Teste '+t.id.slice(0,8));item.append(status(new Date(t.received_at).toLocaleString('pt-BR')));if(t.audio_storage_path)item.append(button('Ouvir áudio',async()=>{try{const {data,error}=await client.storage.from('dubworks-auditions').createSignedUrl(t.audio_storage_path,120);if(error)throw error;if(!item.isConnected)return;const a=el('audio');a.controls=true;a.src=data.signedUrl;item.append(a)}catch{item.append(status('Não foi possível abrir o áudio.'))}}));c.append(item)}root.append(c)}
   const next=resumeKey&&vacancies.find(v=>keyOf(v)===resumeKey);resumeKey=null;if(next&&live())await open(next);
  }catch{if(live()&&n===revision)root.replaceChildren(status('Não foi possível consultar seleções e testes.'),button('Tentar novamente',load))}
 }
 async function open(v){
  const n=++revision,key=keyOf(v);let d=drafts.get(key)||{key,kind:'audition',title:'Enviar teste · '+v.character_name,subtitle:v.project_title,projectId:v.project_id,roundId:v.round_id,characterId:v.character_id,submissionId:crypto.randomUUID(),fileName:null};
  let file=null,reading=false,sending=false;root.replaceChildren(button('← Seleções e testes',load),el('h2',d.title),status(v.project_title),el('p',v.instructions||'Siga as orientações da seleção.'));
  const c=card('Áudio do teste'),label=el('label','Selecione o áudio'),input=el('input');input.type='file';input.accept='audio/*,.mp3,.wav,.m4a,.aac,.ogg,.webm,.flac';label.append(input);
  const feedback=status('Rascunho iniciado. Nenhum áudio foi enviado.'),name=status('Nenhum arquivo selecionado'),send=button('Enviar teste',submit,'portal-primary'),discard=button('Descartar rascunho',async()=>{if(sending||reading||!confirm('Descartar este rascunho?'))return;drafts.remove(key);await drafts.deleteFile(key).catch(()=>{});if(live())load()});
  const sync=()=>{send.disabled=sending||reading||!file;input.disabled=sending||reading;discard.disabled=sending||reading};send.disabled=true;c.append(label,name,feedback,send,discard);root.append(c);const saved=drafts.save(d);if(!saved)feedback.textContent='O navegador não permitiu salvar o rascunho.';
  reading=true;sync();try{file=await drafts.getFile(key)||null;if(file&&file.name!==d.fileName)file=null;if(file)name.textContent=file.name+' · '+(file.size/1048576).toFixed(1)+' MB';else if(d.fileName)feedback.textContent='O arquivo local não está disponível. Selecione novamente.'}catch{feedback.textContent='Não foi possível recuperar o áudio local.'}finally{reading=false;sync()}
  input.onchange=async()=>{const f=input.files?.[0];if(!f)return;const mime=allowed.has(f.type)?f.type:mimeByExt[f.name.split('.').pop()?.toLowerCase()];if(!mime||f.size===0||f.size>26214400){feedback.textContent='Escolha um áudio válido de até 25 MB.';return}reading=true;sync();try{const candidate=new File([f],f.name,{type:mime});await drafts.putFile(key,candidate);file=candidate;d={...d,submissionId:crypto.randomUUID(),fileName:candidate.name};const ok=drafts.save(d);name.textContent=file.name+' · '+(file.size/1048576).toFixed(1)+' MB';feedback.textContent=ok?'Áudio salvo como rascunho neste aparelho. Ainda não enviado.':'Áudio disponível nesta sessão, mas o rascunho não pôde ser registrado.'}catch{feedback.textContent='Não foi possível guardar o arquivo neste aparelho. Selecione novamente.'}finally{reading=false;input.value='';sync()}};
  async function submit(){if(!file||sending||reading)return;sending=true;sync();feedback.textContent='Enviando áudio…';const path=user.id+'/'+v.round_id+'/'+v.character_id+'/'+d.submissionId;try{
   const {error:uploadError}=await client.storage.from('dubworks-auditions').upload(path,file,{contentType:file.type,upsert:false});
   // A retry may encounter an already uploaded object. Server validates ownership and slot before committing.
   if(uploadError&&!/already exists|duplicate|409/i.test(uploadError.message||String(uploadError.statusCode||'')))throw uploadError;
   feedback.textContent='Registrando candidatura…';await checked(client.rpc('submit_native_audition',{p_project:v.project_id,p_round:v.round_id,p_character:v.character_id,p_id:d.submissionId,p_path:path}));drafts.remove(key);await drafts.deleteFile(key).catch(()=>{});if(live()&&n===revision){root.replaceChildren(el('h2','Teste enviado!'),status('A candidatura foi registrada com sucesso.'),button('Voltar às seleções e testes',load,'portal-primary'))}
  }catch{if(live()&&n===revision)feedback.textContent='Não foi possível concluir o envio. O rascunho permanece salvo. Verifique a conexão e tente novamente.'}finally{sending=false;sync()}}
 }
 await load();
}
