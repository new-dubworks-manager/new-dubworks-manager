import {supabaseUrl,publishableKey} from './config.js';
import {mountMemberPortal} from '../views/member-portal.js';
const root=document.body;
root.className='auth-page';
root.innerHTML='<main class="auth-layout"><section class="auth-identity" aria-label="DubWorks"><img src="/assets/dubworks_banner_email.jpg" class="auth-brand-banner" alt="DubWorks"><div class="auth-tag">ESTÚDIO DE DUBLAGEM</div><h1>O seu próximo<br>projeto começa aqui.</h1><p>Produção, comunidade e gestão em um só lugar.</p><div class="auth-art" aria-hidden="true"><svg viewBox="0 0 200 80" fill="none" stroke="currentColor" stroke-width="2"><path d="M0 40H20L25 26L31 55L38 12L46 70L55 22L63 48L70 40H90L96 8L104 72L114 18L122 60L130 35L138 44L148 40H200"/></svg></div></section><section class="auth-main"><div class="auth-card"><div class="auth-mobile-brand"><img src="/assets/dubworks_banner_email.jpg" class="auth-brand-banner" alt="DubWorks"></div><p class="auth-kicker">ACESSO AO MANAGER</p><h2 id="auth-title">Entrar</h2><p class="auth-intro">Entre ou crie sua conta com um método verificado.</p><div id="auth-flow"><button id="google" class="auth-btn auth-google" type="button" disabled><span class="google-g">G</span> Continuar com Google</button><div class="auth-separator"><span>ou</span></div><div class="auth-tabs" role="group" aria-label="Método de acesso"><button type="button" id="email-tab" aria-pressed="true">E-mail</button><button type="button" id="sms-tab" aria-pressed="false">SMS</button></div><form id="auth-form"><label id="identity-label" for="identity">Seu e-mail</label><input id="identity" type="email" autocomplete="email" placeholder="voce@exemplo.com" required><div id="otp-area" hidden><label for="otp">Código de verificação</label><input id="otp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" pattern="[0-9]{6,10}" placeholder="000000"><button id="change" class="auth-link" type="button">Alterar número</button></div><button class="auth-btn auth-primary" id="submit" type="submit" disabled>Enviar link de acesso</button></form></div><p id="auth-message" role="status" aria-live="polite">Verificando disponibilidade dos métodos de acesso…</p><button id="logout" class="auth-btn auth-secondary" type="button" hidden>Sair da conta</button><div class="auth-footer">Cadastro aberto à comunidade. Módulos internos exigem permissão.<br><a href="/?demo=1">Explorar demonstração do sistema</a></div></div></section></main>';
const $=id=>document.getElementById(id);let client=null,method='email',sentPhone=null,busy=false,ready=false,cap={email:false,phone:false,google:false};
const msg=(s,error=false)=>{if(!$('auth-message'))return;$('auth-message').textContent=s;$('auth-message').classList.toggle('error',error)};
function controls(){if(!$('google'))return;$('google').disabled=busy||!ready||!cap.google;$('submit').disabled=busy||!ready||!(method==='email'?cap.email:cap.phone);$('email-tab').disabled=busy;$('sms-tab').disabled=busy;}
function switchMethod(next){method=next;sentPhone=null;$('otp-area').hidden=true;$('otp').required=false;$('otp').value='';$('identity').readOnly=false;$('identity').value='';$('identity').type=next==='email'?'email':'tel';$('identity').autocomplete=next==='email'?'email':'tel';$('identity').placeholder=next==='email'?'voce@exemplo.com':'+55 11 99999-9999';$('identity-label').textContent=next==='email'?'Seu e-mail':'Seu celular com DDI';$('email-tab').setAttribute('aria-pressed',String(next==='email'));$('sms-tab').setAttribute('aria-pressed',String(next==='sms'));$('submit').textContent=next==='email'?'Enviar link de acesso':'Enviar código por SMS';controls();msg(ready&&!(next==='email'?cap.email:cap.phone)?'Este método ainda precisa ser habilitado no Supabase.':'');}
$('email-tab').onclick=()=>switchMethod('email');$('sms-tab').onclick=()=>switchMethod('sms');$('change').onclick=()=>switchMethod('sms');
const redirectTo=location.origin+'/';
async function confirmAccess(){
 const {data:{user},error}=await client.auth.getUser();if(error||!user){msg('Não foi possível confirmar a sessão. Entre novamente.',true);return false;}
 const fields='id,display_name,stage_name,declared_role,community_status';
 const {data:member,error:profileError}=await client.from('members').select(fields).eq('auth_user_id',user.id).maybeSingle();
 $('auth-flow').hidden=true;$('logout').hidden=false;
 if(profileError){$('auth-title').textContent='Acesso indisponível';msg('Não foi possível consultar o perfil. Tente novamente mais tarde.',true);return false;}
 if(member){if(member.community_status!=='active'){$('auth-title').textContent='Acesso suspenso';msg('Seu perfil não está ativo. Fale com a direção.',true);return false;}await mountMemberPortal(client,member,user);return true;}
 const {data:claim,error:claimError}=await client.rpc('claim_legacy_member');
 if(claimError){$('auth-title').textContent='Acesso indisponível';msg('Não foi possível verificar seu cadastro anterior. Tente novamente ou fale com a direção.',true);return false;}
 if(claim==='linked'||claim==='already_linked'){const {data:profile,error}=await client.from('members').select(fields).eq('auth_user_id',user.id).single();if(error||profile?.community_status!=='active'){msg('Não foi possível acessar o perfil. Fale com a direção.',true);return false;}await mountMemberPortal(client,profile,user);return true;}
 if(claim==='review_required'||claim==='unauthenticated'){ $('auth-title').textContent='Cadastro precisa de conferência';document.querySelector('.auth-intro').textContent='A direção precisa confirmar seu vínculo antes de liberar o acesso.';msg('Não crie outro cadastro. Entre em contato com a direção.',true);return false;}
 if(!['no_verified_phone','not_found'].includes(claim)){msg('Não foi possível verificar seu vínculo.',true);return false;}
 $('auth-title').textContent='Já faz parte da DubWorks?';
 const intro=document.querySelector('.auth-intro');intro.textContent='Os membros antigos já possuem cadastro. Somente quem é novo precisa preencher o formulário.';
 const form=document.createElement('form');form.id='onboard';form.hidden=true;form.innerHTML='<label for="real-name">Nome completo</label><input id="real-name" maxlength="120" required autocomplete="name"><label for="stage-name">Nome artístico (opcional)</label><input id="stage-name" maxlength="100"><label for="declared-role">Qual é sua função?</label><select id="declared-role"><option value="community">Membro da comunidade</option><option value="voice_actor">Dublador</option><option value="editor">Editor</option></select><button class="auth-btn auth-primary" type="submit">Concluir cadastro</button>';
 document.getElementById('onboard')?.remove();document.getElementById('onboard-choice')?.remove();
 const choice=document.createElement('div');choice.id='onboard-choice';choice.className='onboard-choice';
 const existing=document.createElement('button');existing.type='button';existing.className='auth-btn auth-secondary';existing.textContent='Já sou membro';
 const fresh=document.createElement('button');fresh.type='button';fresh.className='auth-btn auth-primary';fresh.textContent='Sou novo na DubWorks';
 choice.append(existing,fresh);$('auth-flow').after(choice,form);
 existing.onclick=()=>{form.hidden=true;$('auth-title').textContent='Recuperar meu cadastro';msg(claim==='no_verified_phone'?'Saia desta conta e entre por SMS com o número cadastrado na DubWorks. Se o número mudou ou o SMS não estiver disponível, fale com a direção.':'Não localizamos seu número na base antiga. Fale com a direção para recuperar o cadastro.',false)};
 fresh.onclick=()=>{form.hidden=false;choice.hidden=true;$('auth-title').textContent='Cadastro de novo membro';intro.textContent='Preencha os dados para entrar na comunidade.';msg('Identidade verificada. Informe seu perfil.');$('real-name').focus()};
 msg('Escolha a opção que corresponde à sua situação.');
 form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('button');if(button.disabled)return;const name=$('real-name').value.trim();if(!name){msg('Informe seu nome.',true);return;}button.disabled=true;try{const {error}=await client.from('members').insert({auth_user_id:user.id,display_name:name,stage_name:$('stage-name').value.trim()||null,declared_role:$('declared-role').value});if(error&&error.code!=='23505')throw error;const {data:profile,error:checkError}=await client.from('members').select(fields).eq('auth_user_id',user.id).single();if(checkError||profile.community_status!=='active')throw Error('profile');await mountMemberPortal(client,profile,user);}catch{msg('Não foi possível concluir o cadastro. Tente novamente.',true);button.disabled=false;}};
 return false;
}
async function handleError(error){const code=error?.code||'';if(code==='over_email_send_rate_limit'||code==='over_request_rate_limit'||error?.status===429){msg('Muitas tentativas. Aguarde antes de tentar novamente.',true);return;}if(/provider_disabled|sms_send_failed|email_provider_disabled/.test(code)){msg('Este método ainda não está disponível. Confira a configuração do provedor.',true);return;}msg('Não foi possível concluir o acesso. Confira os dados ou fale com a direção.',true);}
$('auth-form').onsubmit=async e=>{e.preventDefault();if(busy||!ready||!(method==='email'?cap.email:cap.phone))return;busy=true;controls();try{if(method==='email'){const email=$('identity').value.trim();const {error}=await client.auth.signInWithOtp({email,options:{shouldCreateUser:true,emailRedirectTo:redirectTo}});if(error)throw error;msg('Confira o link enviado ao seu e-mail. Abra no mesmo navegador para entrar ou concluir o cadastro.');}else if(sentPhone){const {error}=await client.auth.verifyOtp({phone:sentPhone,token:$('otp').value.trim(),type:'sms'});if(error)throw error;await confirmAccess();}else{const phone=$('identity').value.trim().replace(/[\s()-]/g,'');if(!/^\+[1-9]\d{7,14}$/.test(phone)){msg('Informe o número com DDI, por exemplo +5511999999999.',true);return;}const {error}=await client.auth.signInWithOtp({phone,options:{shouldCreateUser:true,channel:'sms'}});if(error)throw error;sentPhone=phone;$('identity').readOnly=true;$('otp-area').hidden=false;$('otp').required=true;$('submit').textContent='Confirmar código';$('otp').focus();msg('Código solicitado. Confira o SMS recebido.');}}catch(error){await handleError(error)}finally{busy=false;controls()}};
$('google').onclick=async()=>{if(busy||!ready||!cap.google)return;busy=true;controls();try{const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo}});if(error)throw error;}catch(error){await handleError(error);busy=false;controls()}};
$('logout').onclick=async()=>{try{const {error}=await client.auth.signOut();if(error)throw error;location.replace('/');}catch{msg('Não foi possível encerrar a sessão. Tente novamente.',true)}};
// Explicitly process the callback so an exchange error cannot be hidden by the login screen.
const params=new URLSearchParams(location.search),fragment=new URLSearchParams(location.hash.slice(1));
const code=params.get('code'),tokenHash=fragment.get('token_hash')||params.get('token_hash');
const callbackError=params.get('error')||params.get('error_code')||fragment.get('error')||fragment.get('error_code');
const isCallback=Boolean(code||tokenHash||callbackError);
function callbackScreen(title,description,buttonLabel,handler){
 $('auth-flow').hidden=true;$('auth-title').textContent=title;
 document.querySelector('.auth-intro').textContent=description;
 const button=document.createElement('button');button.type='button';button.className='auth-btn auth-primary';button.textContent=buttonLabel;
 $('auth-flow').after(button);
 button.onclick=async()=>{if(button.disabled)return;button.disabled=true;try{await handler(button)}catch{button.disabled=false;msg('Não foi possível concluir a solicitação. Tente novamente.',true)}};
}
function cleanCallback(){history.replaceState(null,'',location.pathname);}
function callbackFailed(error){
 cleanCallback();const reason=error?.code||'';
 const description=/verifier|flow_state|pkce/i.test(reason+' '+(error?.message||''))?'O link foi aberto em outro navegador ou a solicitação original não está mais disponível. Solicite um novo link no navegador que pretende usar.':'O link pode ter expirado, já ter sido utilizado ou a sessão não foi criada. Solicite um novo link de acesso.';
 callbackScreen('Não foi possível entrar',description,'Voltar ao login',()=>location.replace('/'));msg('Sua confirmação de e-mail pode já estar registrada; não é necessário criar outra conta.',true);
}
async function verifiedScreen(){
 const {data:{user},error}=await client.auth.getUser();
 if(error||!user)throw error||Error('no verified user');
 if(user.email&&!user.email_confirmed_at)throw Error('email not verified');
 cleanCallback();
 root.classList.add('auth-verified');
 const identity=document.querySelector('.auth-identity');
 identity.innerHTML='<img class="verified-banner" src="/assets/dubworks_banner_email.jpg" alt="DubWorks"><h1>O seu próximo projeto começa aqui.</h1><p>Produção, comunidade e gestão em um só lugar.</p>';
 document.querySelector('.auth-mobile-brand').innerHTML='<img class="verified-banner" src="/assets/dubworks_banner_email.jpg" alt="DubWorks">';
 const check=document.createElement('div');check.className='verified-check';check.setAttribute('aria-hidden','true');check.innerHTML='<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="28" stroke="currentColor" stroke-width="3"/><path d="m20 32 8 8 17-17" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 $('auth-title').before(check);
 callbackScreen(user.email?'E-mail confirmado!':'Identidade confirmada!','Sua identidade foi verificada com sucesso. Agora você já pode continuar para a DubWorks e completar seu cadastro ou acessar o seu portal.','Continuar para a DubWorks',async button=>{button.disabled=true;try{await confirmAccess();check.remove();button.remove();root.classList.remove('auth-verified');if($('logout'))$('logout').textContent='Sair da conta';}catch{button.disabled=false;msg('Não foi possível carregar o perfil. Tente novamente.',true);}});
 $('logout').hidden=false;$('logout').textContent='Voltar ao login';msg('Confirmação concluída com segurança');
 document.querySelector('.auth-footer').textContent='Cadastro aberto à comunidade. Módulos internos exigem permissão.';
}
try{
 const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2.105.4?bundle');
 client=createClient(supabaseUrl,publishableKey,{auth:{flowType:'pkce',detectSessionInUrl:false,persistSession:true,autoRefreshToken:true}});
 if(isCallback){
  if(callbackError){callbackFailed({code:callbackError});}
  else if(tokenHash){
   cleanCallback();
   callbackScreen('Confirmar e-mail','Clique abaixo para confirmar seu endereço e entrar na DubWorks.','Confirmar meu e-mail',async button=>{
    const {error}=await client.auth.verifyOtp({token_hash:tokenHash,type:'email'});
    button.remove();if(error){callbackFailed(error);return;}await verifiedScreen();
   });msg('Este link de confirmação só pode ser usado uma vez.');
  }else{
   const {error}=await client.auth.exchangeCodeForSession(code);
   if(error){callbackFailed(error);}else{await verifiedScreen();}
  }
 }else{
  const {data:{session},error}=await client.auth.getSession();
  if(error)throw error;
  if(session){await confirmAccess();}else{
   const response=await fetch(supabaseUrl+'/auth/v1/settings',{headers:{apikey:publishableKey},cache:'no-store'});
   if(!response.ok)throw Error('settings');
   const settings=await response.json();
   cap={email:settings.external?.email===true,phone:settings.external?.phone===true,google:settings.external?.google===true};
   ready=true;controls();msg(cap.email?'Use seu e-mail para entrar ou criar uma conta.':'Métodos de acesso ainda em configuração.');
  }
 }
}catch(error){if(isCallback&&$('auth-flow')){callbackFailed(error)}else if($('auth-flow')&&!$('auth-flow').hidden){msg('Não foi possível verificar a autenticação agora. A demonstração continua disponível.',true);}controls();}
