// Photo preference stays on the current device. No private photo is sent to a server.
export function createAvatarPreference(key,initials,providerPhoto){
 let photo=null;
 try{const value=localStorage.getItem(key);if(value&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value))photo=value}catch{}
 if(!photo&&typeof providerPhoto==='string'){try{const url=new URL(providerPhoto);if(url.protocol==='https:'&&(url.hostname==='googleusercontent.com'||url.hostname.endsWith('.googleusercontent.com')))photo=url.href}catch{}}
 function avatar(className='profile-avatar'){
  const node=document.createElement('div');node.className=className;node.setAttribute('role','img');node.setAttribute('aria-label','Foto de perfil');
  if(!photo){node.textContent=initials;return node}
  const img=document.createElement('img');img.alt='';img.referrerPolicy='no-referrer';img.onload=()=>{node.replaceChildren(img)};img.onerror=()=>{node.textContent=initials};node.textContent=initials;img.src=photo;return node;
 }
 async function select(file){
  if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error('Escolha JPG, PNG ou WebP de até 8 MB.');
  const bitmap=await createImageBitmap(file);let data;try{const canvas=document.createElement('canvas');const side=Math.min(bitmap.width,bitmap.height);canvas.width=512;canvas.height=512;const ctx=canvas.getContext('2d');ctx.fillStyle='#103d78';ctx.fillRect(0,0,512,512);ctx.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,512,512);data=canvas.toDataURL('image/jpeg',.85);}finally{bitmap.close()}
  photo=data;try{localStorage.setItem(key,data);return true}catch{return false}
 }
 function picker(onChange){
  const wrap=document.createElement('div');wrap.className='avatar-picker';
  const label=document.createElement('label');label.className='avatar-pick-label';label.textContent='Alterar foto';
  const input=document.createElement('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';input.setAttribute('aria-label','Alterar foto de perfil');label.append(input);wrap.append(label);
  const hint=document.createElement('small');hint.textContent='Foto salva neste dispositivo.';hint.setAttribute('aria-live','polite');wrap.append(hint);
  input.onchange=async()=>{if(!input.files?.[0])return;input.disabled=true;try{const saved=await select(input.files[0]);onChange();if(!saved)alert('A foto está disponível nesta sessão, mas o navegador não permitiu salvá-la.');}catch(e){hint.textContent=e.message||'Não foi possível carregar a foto.'}finally{input.disabled=false}};
  return wrap;
 }
 return {avatar,picker};
}
