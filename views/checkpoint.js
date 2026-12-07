// Only non-sensitive navigation context. Never use this for authorization.
export function readCheckpoint(key,storage){
 try{const raw=(storage??globalThis.localStorage).getItem(key);const value=JSON.parse(raw);return value&&typeof value.projectId==='string'&&typeof value.section==='string'?value:null}catch{return null}
}
export function writeCheckpoint(key,value,storage){
 try{if(!value||typeof value.projectId!=='string'||typeof value.section!=='string')return false;(storage??globalThis.localStorage).setItem(key,JSON.stringify({projectId:value.projectId,section:value.section}));return true}catch{return false}
}
