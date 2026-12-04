import {safeMediaLink} from './nexoraMediaFinder.js'
const limit=200
function key(userId){const id=String(userId??'');return /^[1-9]\d{0,18}$/.test(id)?'nexora:media-finder:favorites:v1:'+id:null}
function clean(raw){
 if(!raw||!['commons','openverse'].includes(raw.provider)||!['string','number'].includes(typeof raw.id)||!raw.title||typeof raw.title!=='string'||typeof raw.license!=='string')return null
 try{
  const page=new URL(safeMediaLink(raw.page,raw.provider==='commons'?'commons.wikimedia.org':undefined))
  // Do not retain remote media URLs, signed query strings or fragments.
  page.search='';page.hash=''
  const id=String(raw.id).slice(0,100)
  if(!id||!page.pathname)return null
  return {key:raw.provider+':'+id,provider:raw.provider,id,title:raw.title.slice(0,180),license:raw.license.slice(0,80),page:page.href}
 }catch{return null}
}
export function readMediaFavorites(storage,userId){
 const k=key(userId)
 if(!k)return []
 try{const raw=JSON.parse(storage.getItem(k)||'[]');if(!Array.isArray(raw))return [];const seen=new Set();return raw.map(clean).filter(v=>v&&!seen.has(v.key)&&seen.add(v.key)).slice(0,limit)}catch{return []}
}
export function toggleMediaFavorite(storage,userId,raw){
 const k=key(userId),item=clean(raw)
 if(!k||!item)return false
 try{const current=readMediaFavorites(storage,userId),next=current.some(f=>f.key===item.key)?current.filter(f=>f.key!==item.key):[item,...current].slice(0,limit);storage.setItem(k,JSON.stringify(next));return true}catch{return false}
}
