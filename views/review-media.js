// Convert supported media links into an inline preview without changing sharing permissions.
export function mediaSource(raw){
 if(typeof raw!=='string'||!raw.trim())return null;
 let u;try{u=new URL(raw.trim())}catch{return null}
 if(u.protocol!=='https:'||u.username||u.password)return null;
 const host=u.hostname.toLowerCase();
 if(host==='drive.google.com'||host==='docs.google.com'){
  const id=u.pathname.match(/\/file\/d\/([A-Za-z0-9_-]+)/)?.[1]||u.searchParams.get('id');
  if(id&&/^[A-Za-z0-9_-]{5,}$/.test(id)){const preview=new URL('https://drive.google.com/file/d/'+id+'/preview');const rk=u.searchParams.get('resourcekey');if(rk&&/^[A-Za-z0-9_-]+$/.test(rk))preview.searchParams.set('resourcekey',rk);return {type:'iframe',preview:preview.href,original:u.href}}
 }
 if(/\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(u.pathname))return {type:'audio',preview:u.href,original:u.href};
 if(/\.(mp4|webm|mov|m4v)$/i.test(u.pathname))return {type:'video',preview:u.href,original:u.href};
 return {type:'link',original:u.href};
}
const el=(tag,value,cls)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n};
export function mediaPlayer(raw){
 const c=el('section',undefined,'review-media-panel');c.append(el('h3','Pré-visualização do envio'));const media=mediaSource(raw),area=el('div',undefined,'review-media-area');c.append(area);
 if(!media){area.append(el('p','Nenhum arquivo vinculado a este envio.','portal-muted'));c.append(el('p','Confira o formulário de origem antes de avaliar.','legacy-warning'));return c}
 if(media.type==='iframe'){const f=el('iframe');f.title='Player do envio no Google Drive';f.src=media.preview;f.allow='autoplay; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';area.append(f);c.append(el('p','Se o Drive solicitar acesso, utilize a conta autorizada ou abra o arquivo original.','portal-muted'))}
 else if(media.type==='audio'||media.type==='video'){const m=el(media.type);m.controls=true;m.preload='metadata';m.src=media.preview;if(media.type==='video')m.playsInline=true;m.addEventListener('error',()=>{if(area.isConnected)area.append(el('p','Não foi possível reproduzir aqui. Abra o arquivo original.','legacy-warning'))},{once:true});area.append(m)}
 else area.append(el('p','Este formato de link não oferece prévia interna.','portal-muted'));
 const a=el('a','Abrir arquivo original ↗','review-original-link');a.href=media.original;a.target='_blank';a.rel='noopener noreferrer';c.append(a);return c;
}