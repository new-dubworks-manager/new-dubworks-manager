// Personal, local drafts. Never store passwords, access tokens or authentication data.
export function createDraftStore(memberId){
 const prefix='dubworks:drafts:'+memberId+':v1:',index=prefix+'index';
 function read(){try{const x=JSON.parse(localStorage.getItem(index)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}}
 function list(){return Object.values(read()).filter(d=>d&&typeof d.key==='string'&&typeof d.updatedAt==='number').sort((a,b)=>b.updatedAt-a.updatedAt)}
 function get(key){return list().find(d=>d.key===key)||null}
 function save(item){try{const data=read();data[item.key]={...item,updatedAt:Date.now()};localStorage.setItem(index,JSON.stringify(data));return true}catch{return false}}
 function remove(key){try{const data=read();delete data[key];localStorage.setItem(index,JSON.stringify(data));return true}catch{return false}}
 function db(){return new Promise((resolve,reject)=>{const request=indexedDB.open('dubworks-local-drafts',1);request.onupgradeneeded=()=>request.result.createObjectStore('audio');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}
 async function fileOp(key,op,value){const database=await db();try{return await new Promise((resolve,reject)=>{const tx=database.transaction('audio',op==='get'?'readonly':'readwrite'),store=tx.objectStore('audio'),req=op==='get'?store.get(prefix+key):op==='put'?store.put(value,prefix+key):store.delete(prefix+key);tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{database.close()}}
 return {list,get,save,remove,putFile:(key,file)=>fileOp(key,'put',file),getFile:key=>fileOp(key,'get'),deleteFile:key=>fileOp(key,'delete')};
}
