// Local metadata only: no media bytes, remote download URLs, tokens or file handles.
const limit=100
const kinds=['original','mp3','mp4','disk']
const states=['requested','saved','review']
function text(value,max){return typeof value==='string'?value.slice(0,max):''}
export function mediaHistoryKey(userId){
 const id=String(userId??'')
 return /^[1-9]\d{0,18}$/.test(id)?'nexora:media-finder:history:v1:'+id:null
}
function cleanEntry(raw){
 if(!raw||!kinds.includes(raw.kind)||!states.includes(raw.state)||!Number.isSafeInteger(raw.bytes)||raw.bytes<0||!Number.isSafeInteger(raw.at)||raw.at<=0||!raw.name||typeof raw.name!=='string')return null
 return {name:text(raw.name,180),kind:raw.kind,state:raw.state,bytes:raw.bytes,at:raw.at,detail:text(raw.detail,100)}
}
export function cleanMediaHistory(raw){return Array.isArray(raw)?raw.map(cleanEntry).filter(Boolean).slice(0,limit):[]}
export function readMediaHistory(storage,userId){
 const key=mediaHistoryKey(userId)
 if(!key)return []
 try{return cleanMediaHistory(JSON.parse(storage.getItem(key)||'[]'))}catch{return []}
}
export function addMediaHistory(storage,userId,entry){
 const key=mediaHistoryKey(userId),safe=cleanEntry(entry)
 if(!key||!safe)return false
 try{storage.setItem(key,JSON.stringify([safe,...readMediaHistory(storage,userId)].slice(0,limit)));return true}catch{return false}
}
export function clearMediaHistory(storage,userId){
 const key=mediaHistoryKey(userId)
 if(!key)return false
 try{storage.removeItem(key);return true}catch{return false}
}
