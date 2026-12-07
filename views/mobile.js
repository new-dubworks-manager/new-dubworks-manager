import {icon} from './mobile-icons.js';
const glyphs={Home:'home',Projetos:'projects',Membros:'members',Comercial:'commercial',Financeiro:'finance',Relatórios:'reports',Configurações:'settings'};
const primary=['Home','Projetos','Membros','Comercial'];
let current='Home';
window.mountView=()=>{
 document.body.classList.add('mobile','manager-mobile');
 document.body.innerHTML='<div class="mobile-top"><div class="brand"><img src="/assets/dubworks_logo_official.png" alt="DubWorks" class="nav-brand-image"></div><div class="mobile-top-title"><strong id="mobile-page-title">Home</strong><small>Gerenciamento · prévia</small></div><button type="button" id="mobileSearch" class="mobile-icon-button" aria-label="Buscar projetos">'+icon('search')+'</button><button type="button" id="bell" class="mobile-icon-button" aria-label="Notificações">'+icon('bell')+'</button></div><main><header id="mobile-search-bar" hidden><input id="search" placeholder="Buscar projetos…" aria-label="Buscar projetos" autocomplete="off"><button type="button" id="mobileSearchClose" class="mobile-icon-button" aria-label="Fechar busca">'+icon('close')+'</button></header><section id="view"></section></main><nav id="nav" class="bottom-nav" aria-label="Navegação principal"></nav><dialog id="more" class="mobile-sheet" aria-labelledby="more-title"><div class="sheet-heading"><h2 id="more-title">Mais módulos</h2><form method="dialog"><button class="mobile-icon-button" aria-label="Fechar menu">'+icon('close')+'</button></form></div><div id="extra"></div></dialog>';
 const bar=document.getElementById('mobile-search-bar'),search=document.getElementById('search');
 document.getElementById('mobileSearch').onclick=()=>{bar.hidden=false;search.focus()};
 document.getElementById('mobileSearchClose').onclick=()=>{bar.hidden=true;search.blur();document.getElementById('mobileSearch').focus()};
 const sheet=document.getElementById('more');sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.close()});
};
window.renderNavigation=(pages,unused,page)=>{
 const previous=current;current=page;
 document.getElementById('mobile-page-title').textContent=page;
 document.getElementById('nav').innerHTML=primary.filter(p=>pages.includes(p)).map(p=>'<button type="button" data-page="'+p+'" '+(p===page?'class="active" aria-current="page"':'')+'>'+icon(glyphs[p])+'<span>'+p+'</span></button>').join('')+'<button type="button" id="moreButton" aria-haspopup="dialog" '+(!primary.includes(page)?'class="active"':'')+'>'+icon('more')+'<span>Mais</span></button>';
 document.getElementById('extra').innerHTML=pages.filter(p=>!primary.includes(p)).map(p=>'<button type="button" data-page="'+p+'" '+(p===page?'aria-current="page"':'')+'>'+icon(glyphs[p])+'<span>'+p+'</span><span aria-hidden="true">›</span></button>').join('');
 if(previous!==page&&page!=='Projetos')document.getElementById('mobile-search-bar').hidden=true;
};
document.addEventListener('click',e=>{const sheet=document.getElementById('more');if(!sheet)return;if(e.target.closest('#moreButton'))sheet.showModal();else if(e.target.closest('#more [data-page]'))sheet.close()});
