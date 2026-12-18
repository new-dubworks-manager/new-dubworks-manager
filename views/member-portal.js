// Single authenticated application. Views share identity, session, navigation and database.
import {readCheckpoint} from './checkpoint.js';
import {icon} from './mobile-icons.js';
import {createDraftStore} from './drafts.js';
import {renderProjectSelections} from './project-selections.js';
import {createAvatarPreference} from './avatar.js';
import {createMemberMobileShell} from './member-mobile.js';
import {renderLegacyReview} from './legacy-project-review.js';
import {renderOperationalHome} from './operational-home.js';
import {renderMembersDirectory} from './members-directory.js';
export async function mountMemberPortal(client,member,user){
 const el=(tag,content,cls)=>{const n=document.createElement(tag);if(content!==undefined)n.textContent=content;if(cls)n.className=cls;return n};
 const root=document.body;root.className='member-portal';root.replaceChildren();
 const isMobile=matchMedia('(max-width: 767px)').matches;
 function desktopShell(){
 const logout=el('button',undefined,'sidebar-logout');logout.type='button';logout.innerHTML=icon('logout')+'<span>Sair</span>';
 const shell=el('div',undefined,'portal-shell'),nav=el('nav',undefined,'portal-nav'),main=el('main',undefined,'portal-main');
 const sideBrand=el('div',undefined,'portal-side-brand'),brandImage=el('img');brandImage.src='/assets/dubworks_logo_official.png';brandImage.alt='DubWorks';brandImage.className='nav-brand-image';sideBrand.append(brandImage);
 const primary=el('div',undefined,'portal-nav-primary'),foot=el('div',undefined,'portal-nav-footer');nav.append(sideBrand,primary,foot);foot.append(logout);shell.append(nav,main);root.append(shell);
 const icons={'Início':'home','Projetos':'projects','Membros':'members','Perfil':'profile','Configurações':'settings'};
 return {main,nav,logout,clearSections(){nav.querySelectorAll('button[data-section]').forEach(b=>b.remove())},addSection(s,navigate){const b=el('button');b.type='button';b.dataset.section=s;b.innerHTML=icon(icons[s])+'<span></span>';b.lastElementChild.textContent=s;b.onclick=()=>navigate(s);if(s==='Configurações')foot.insertBefore(b,logout);else primary.append(b)},activate(s){for(const b of nav.querySelectorAll('button[data-section]')){const current=b.dataset.section===s;b.classList.toggle('active',current);if(current)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}window.scrollTo(0,0)}};
 }

 const {main,nav,logout,clearSections,addSection,activate}=isMobile?createMemberMobileShell(root,el):desktopShell();
 const {data:access,error:accessError}=await client.from('module_permissions').select('module,action,scope').eq('member_id',member.id);
 const has=(module,action)=>!accessError&&Array.isArray(access)&&access.some(x=>x.module===module&&x.action===action&&x.scope==='all');
 const canMembers=has('members','view'),canReview=has('projects','view');
 const sections=['Início','Projetos','Membros','Perfil','Configurações'];
 const drafts=createDraftStore(member.id);
 function configureNavigation(){nav.setAttribute('aria-label','Navegação principal');clearSections();nav.style.setProperty('--nav-count',String(sections.length));for(const s of sections)addSection(s,navigate)}
 let generation=0;const storageKey='dubworks:member:'+member.id+':last-project:v1';const initials=String(member.stage_name||member.display_name||'Membro').trim().split(/\s+/).slice(0,2).map(w=>w[0]?.toUpperCase()).join('')||'M';
 const memberAvatar=createAvatarPreference('dubworks:member:'+member.id+':avatar:v1',initials,user.user_metadata?.avatar_url||user.user_metadata?.picture);
 const status=(message)=>el('p',message,'portal-muted');
 const heading=(title,sub)=>{main.append(el('h1',title));if(sub)main.append(status(sub))};
 const card=()=>el('article',undefined,'portal-card');
 const row=(label,content)=>{const item=el('div',undefined,'portal-row');item.append(el('span',label),el('strong',content));return item};
 let lastSection='Início',lastProject=null,lastTab='Visão geral',lastDraft=null;
 const fail=()=>{main.append(status('Não foi possível carregar os dados. Tente novamente.'));const retry=el('button','Tentar novamente','portal-outline');retry.onclick=()=>navigate(lastSection,lastProject,lastTab,lastDraft);main.append(retry)};
 const roleLabels={community:'Membro da comunidade',voice_actor:'Dublador',editor:'Editor',leader:'Líder',admin:'Administrativo',moderator:'Moderador',recruiter:'RR',marketing:'Marketing',events:'Eventos',finance:'Financeiro',director:'Diretoria'};
 const moduleLabels={projects:'Projetos',selections:'Seleções',cast:'Elenco',episodes:'Episódios',deliveries:'Entregas',files:'Arquivos',members:'Membros',calendar:'Calendário',commercial:'Comercial',finance:'Financeiro',reports:'Relatórios',settings:'Configurações'};
 logout.onclick=async()=>{logout.disabled=true;const {error}=await client.auth.signOut();if(error){logout.disabled=false;alert('Não foi possível sair. Tente novamente.');return;}location.replace('/')};
 const action=(label,fn,cls='portal-primary')=>{const b=el('button',label,cls);b.onclick=fn;return b};
 const cover=()=>{const d=el('div',undefined,'profile-cover');const img=el('img');img.src='/assets/dubworks_banner_email.jpg';img.alt='DubWorks';d.append(img);return d};
 const displayRole=(role)=>roleLabels[role]||role;
 const stateLabels={planning:'Planejamento',selection:'Em seleção',production:'Em produção',editing:'Em edição',completed:'Finalizado',archived:'Arquivado'};
 async function linkedProjects(){const {data:links,error}=await client.from('project_members').select('project_id,role').eq('member_id',member.id).is('ended_at',null);if(error)throw error;const ids=[...new Set(links.map(x=>x.project_id))];if(!ids.length)return [];const {data,error:pe}=await client.from('projects').select('id,name,status').in('id',ids);if(pe)throw pe;return data.map(p=>({...p,roles:links.filter(x=>x.project_id===p.id).map(x=>displayRole(x.role))}))}
 function projectCard(p){const c=card();c.classList.add('linked-project');c.append(el('span',stateLabels[p.status]||p.status,'portal-tag'),el('h2',p.name),status(p.roles.join(' · ')),action('Abrir projeto →',()=>navigate('Projetos',p.id),'portal-outline'));return c}
 async function navigate(section,projectId=null,projectTab='Visão geral',draftKey=null,reviewKey=null,reviewFilter=null){
  if(!sections.includes(section))section='Início';lastSection=section;lastProject=projectId;lastTab=projectTab;lastDraft=draftKey;const gen=++generation;main.replaceChildren();activate(section);
  try{
   if(section==='Membros'){await renderMembersDirectory({client,main,active:()=>gen===generation,back:()=>navigate('Início'),canManage:canMembers,canEdit:has('settings','manage_permissions'),actorId:member.id,availableGrants:access||[]});return;}
   if(section==='Projetos'){await renderLegacyReview({client,main,active:()=>gen===generation,back:()=>navigate('Início'),memberId:member.id,initialProjectId:projectId,initialTab:projectTab,canReview,drafts,initialDraftKey:draftKey,initialReviewKey:reviewKey,initialReviewFilter:reviewFilter,showSelections:opts=>renderProjectSelections({client,member,user,drafts,canApprove:has('selections','approve'),...opts})});return;}
   if(section==='Início'){
    const welcome=el('section',undefined,'welcome-banner'),copy=el('div',undefined,'welcome-copy'),img=el('div',undefined,'welcome-person');img.append(memberAvatar.avatar('welcome-avatar'));copy.append(el('span','DUBWORKS MANAGER','eyebrow'),el('h1','Bem-vindo de volta, '+(member.stage_name||member.display_name)+'!'),el('p','Acompanhe seus projetos e as novidades da DubWorks.'),action('Ver projetos →',()=>navigate('Projetos'),'welcome-action'));welcome.append(copy,img);main.append(welcome);
    if(canReview){welcome.classList.add('operational-welcome');const central=el('div',undefined,'operational-central');main.append(central);void renderOperationalHome({client,host:central,active:()=>gen===generation,navigate,canApproveSelections:has('selections','approve')});}
    if(accessError)main.append(status('Não foi possível carregar suas permissões. Recarregue a página para tentar novamente.'));
    const overview=el('div',undefined,'portal-overview'),resume=card(),stats=el('div',undefined,'portal-stats');resume.classList.add('resume-panel');resume.append(el('span','CONTINUE DE ONDE PAROU','eyebrow'),el('h2','Retome suas atividades'),status('Carregando…'));overview.append(resume,stats);main.append(overview);
    const last=readCheckpoint('dubworks:member:'+member.id+':management:last:v1')||readCheckpoint(storageKey);
    const requests=[client.from('projects').select('id',{count:'exact',head:true}),client.from('auditions').select('id',{count:'exact',head:true}).eq('candidate_id',member.id),client.from('portal_vacancies').select('character_id',{count:'exact',head:true}),last?.projectId?client.from('projects').select('id,name,status').eq('id',last.projectId).maybeSingle():Promise.resolve(null),canReview?client.from('projects').select('id',{count:'exact',head:true}).eq('status','production'):Promise.resolve(null),client.rpc(canMembers?'list_members_admin':'list_community_members').select('id',{count:'exact',head:true})];
    const results=await Promise.allSettled(requests);if(gen!==generation)return;const value=i=>results[i].status==='fulfilled'&&!results[i].value?.error?results[i].value:null;const project=value(3)?.data;
    resume.replaceChildren(el('span','CONTINUE DE ONDE PAROU','eyebrow'),el('h2','Retome suas atividades'));
    const pending=drafts.list().filter(d=>d.kind==='audition'||(d.kind==='form'&&canReview));
    const resumeDraft=d=>navigate('Projetos',d.kind==='audition'?null:d.projectId,d.kind==='audition'?'Seleções e testes':d.tab,d.key);
    if(pending.length){const title=el('strong',pending.length+' processo(s) em andamento','resume-name');resume.append(title);const items=el('div',undefined,'resume-drafts');let showAll=false;const draw=()=>{items.replaceChildren();for(const d of pending.slice(0,showAll?pending.length:3)){const entry=el('div',undefined,'resume-draft');entry.append(el('strong',d.title),status((d.subtitle?d.subtitle+' · ':'')+(d.kind==='audition'?(d.fileName?'Áudio salvo • não enviado':'Falta selecionar áudio'):'Rascunho não salvo no projeto')),action('Continuar →',()=>resumeDraft(d)),action('Descartar',async()=>{if(!confirm('Descartar este rascunho?'))return;drafts.remove(d.key);if(d.kind==='audition')await drafts.deleteFile(d.key).catch(()=>{});navigate('Início')},'portal-outline'));items.append(entry)}if(pending.length>3)items.append(action(showAll?'Mostrar menos':'Ver todos os rascunhos',()=>{showAll=!showAll;draw()},'portal-outline'))};draw();resume.append(items)}
    else if(project){resume.append(el('strong',project.name,'resume-name'),status(last.section),action('Continuar projeto →',()=>navigate('Projetos',project.id,last.section)));const quick=el('div',undefined,'quick-project-links home-project-links');for(const [label,tab] of [['Episódios','Episódios'],['Elenco','Elenco'],['Testes','Seleções e testes'],...(canReview?[['Entregas','Entregas']]:[])])quick.append(action(label,()=>navigate('Projetos',project.id,tab),'portal-outline'));resume.append(quick)}
    else resume.append(status('Nenhum processo pendente. Abra um projeto ou inicie um teste para retomar por aqui.'),action('Projetos →',()=>navigate('Projetos'),'portal-outline'));
    const indicators=[['Projetos',value(0)?.count,'Projetos'],['Meus testes',value(1)?.count,'Projetos','Seleções e testes'],['Vagas abertas',value(2)?.count,'Projetos','Seleções e testes'],['Membros',value(5)?.count??value(5)?.data?.length,'Membros'],...(canReview?[['Em produção',value(4)?.count,'Projetos']]:[])];
    for(const [label,n,section,tab] of indicators){const box=el('button',undefined,'portal-stat');box.append(el('span',label),el('strong',String(n??'—')));box.onclick=()=>navigate(section,null,tab||'Visão geral');stats.append(box)}return;
   }
   if(section==='Configurações'){
    heading('Configurações','Gerencie sua conta e segurança.');
    const account=card();account.append(el('h2','Minha conta'),row('Nome',member.display_name),row('E-mail',user.email||'Não informado'),action('Ver meu perfil →',()=>navigate('Perfil'),'portal-outline'));main.append(account);
    if(user.email){const change=card();change.append(el('h2','Senha de acesso'),status('Defina ou altere sua senha para entrar sem link.'));const f=el('form',undefined,'onboard-choice');const p=el('input');p.type='password';p.minLength=8;p.required=true;p.autocomplete='new-password';p.placeholder='Nova senha (mínimo 8 caracteres)';p.setAttribute('aria-label','Nova senha');const c=el('input');c.type='password';c.minLength=8;c.required=true;c.autocomplete='new-password';c.placeholder='Confirme a senha';c.setAttribute('aria-label','Confirme a senha');const b=el('button','Salvar senha','portal-primary');b.type='submit';const feedback=status('');feedback.setAttribute('aria-live','polite');f.append(p,c,b,feedback);f.onsubmit=async e=>{e.preventDefault();if(p.value!==c.value){feedback.textContent='As senhas não coincidem.';return;}b.disabled=true;try{const {error}=await client.auth.updateUser({password:p.value});if(error)throw error;p.value='';c.value='';feedback.textContent='Senha salva.'}catch{feedback.textContent='Não foi possível salvar a senha. Use a recuperação de senha na tela de login.'}finally{b.disabled=false}};change.append(f);main.append(change)}
    if(isMobile){const session=card();session.append(el('h2','Sessão'),status('Encerre sua sessão neste dispositivo.'),logout);main.append(session)}
    return;
   }
   if(section==='Perfil'){
    heading('Meu perfil','Informações e participação na comunidade.');const profile=el('div',undefined,'member-profile');profile.append(cover());const layout=el('div',undefined,'profile-layout'),identity=card(),details=el('div',undefined,'profile-details');identity.classList.add('profile-identity');identity.append(memberAvatar.avatar('profile-avatar'),el('h2',member.stage_name||member.display_name),status(displayRole(member.declared_role)||'Membro'),el('span','Membro ativo','portal-tag'));identity.append(memberAvatar.picker(()=>navigate('Perfil')));layout.append(identity,details);profile.append(layout);main.append(profile);
    const info=card();info.append(el('h2','Sobre mim'),row('Nome completo',member.display_name),row('Nome artístico',member.stage_name||'Não informado'),row('Função informada',displayRole(member.declared_role)||'Membro'));if(user.email)info.append(row('E-mail',user.email));details.append(info);
    const projectsBox=card(),permissions=card();projectsBox.append(el('h2','Projetos vinculados'),status('Carregando…'));permissions.append(el('h2','Gerenciamento'),status('Carregando permissões…'));details.append(projectsBox,permissions);
    const result=await Promise.allSettled([linkedProjects(),client.from('module_permissions').select('module,action,scope').eq('member_id',member.id),client.from('auditions').select('id',{count:'exact',head:true})]);if(gen!==generation)return;
    const ps=result[0].status==='fulfilled'?result[0].value:null;const grants=result[1].status==='fulfilled'&&!result[1].value.error?result[1].value.data:null;const tc=result[2].status==='fulfilled'&&!result[2].value.error?result[2].value.count??0:'—';const counts=el('div',undefined,'profile-stats');for(const [n,label] of [[ps?.length??'—','Projetos'],[tc,'Testes']]){const d=el('div');d.append(el('b',String(n)),el('span',label));counts.append(d)}identity.append(counts,action('Meus projetos →',()=>navigate('Projetos'),'portal-outline'));
    projectsBox.replaceChildren(el('h2','Projetos vinculados'));if(!ps?.length)projectsBox.append(status(ps===null?'Não foi possível carregar os projetos.':'Sem projetos vinculados.'));else for(const p of ps)projectsBox.append(projectCard(p));
    permissions.replaceChildren(el('h2','Gerenciamento'));if(grants===null)permissions.append(status('Não foi possível consultar as permissões.'));else if(!grants.length)permissions.append(status('Acesso ao portal do membro. Nenhum módulo administrativo liberado.'));else {permissions.append(status('Módulos autorizados para sua conta:'));for(const p of grants)permissions.append(row(moduleLabels[p.module]||p.module,p.action+' · '+(p.scope==='all'?'Todos':'Vinculados')))}return;}

  }catch{if(gen===generation)fail()}
 }
 configureNavigation();
 await navigate('Início');
}
