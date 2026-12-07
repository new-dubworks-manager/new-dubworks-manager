import {icon,iconButton} from './mobile-icons.js';
const map={'Início':['home','Início'],'Seleções':['selections','Vagas'],'Meus testes':['tests','Testes'],'Projetos':['projects','Projetos'],'Membros':['members','Membros'],'Perfil':['profile','Perfil']};
export function createMemberMobileShell(root,el){
 root.classList.add('member-mobile');
 const header=el('header',undefined,'portal-header member-mobile-top');
 const logo=el('img');logo.src='/assets/dubworks_logo_official.png';logo.alt='DubWorks';logo.className='nav-brand-image';
 const title=el('div',undefined,'mobile-top-title'),name=el('strong','Início'),subtitle=el('small','DubWorks Manager');title.append(name,subtitle);
 const logout=iconButton('Sair da conta','logout');const modeSwitch=el('button','', 'portal-outline view-switch');modeSwitch.type='button';modeSwitch.hidden=true;header.append(logo,title,modeSwitch,logout);root.append(header);
 const shell=el('div',undefined,'portal-shell'),main=el('main',undefined,'portal-main'),nav=el('nav',undefined,'portal-nav');nav.setAttribute('aria-label','Navegação do membro');shell.append(main,nav);root.append(shell);
 function addSection(s,navigate){const b=el('button');b.type='button';b.dataset.section=s;b.setAttribute('aria-label',s);b.innerHTML=icon(map[s][0]);b.append(el('span',map[s][1]));b.onclick=()=>navigate(s);nav.append(b)}
 function activate(s){name.textContent=s;for(const b of nav.querySelectorAll('button')){const active=b.dataset.section===s;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}window.scrollTo(0,0)}
 return {main,nav,logout,modeSwitch,addSection,activate,clearSections(){nav.replaceChildren()},setView(mode){subtitle.textContent=mode==='admin'?'Visão administrativa':'Visão de membro';nav.setAttribute('aria-label',mode==='admin'?'Navegação administrativa':'Navegação do membro')}};
}
