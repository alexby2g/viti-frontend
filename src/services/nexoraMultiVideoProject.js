// Portable metadata only; original videos are never embedded or uploaded.
import {multiPhotoTemplates,cleanMultiPhotoSettings} from './nexoraMultiPhoto.js'
import {multiVideoMaxBytes,multiVideoMaxSeconds} from './nexoraMultiVideo.js'
import {cleanPhotoStickers} from './nexoraPhotoStickers.js'
import {cleanVisualEffects,videoQuality} from './sensacionesProject.js'
export const multiVideoDraftKey='nexora:multi-video-draft:v1'
export const multiVideoProjectLimit=65536
export const multiVideoDurations=Object.freeze([5,10,15,30,60,90,120])
const types=['video/mp4','video/webm']
const hashes=new WeakMap()
function cleanSource(s){
 if(!s||typeof s.name!=='string'||s.name.length>255||!Number.isInteger(s.size)||s.size<1||s.size>multiVideoMaxBytes||!types.includes(s.type)||typeof s.sha256!=='string'||!(/^[a-f0-9]{64}$/.test(s.sha256)))throw Error('Referencia de video inválida.')
 return {name:s.name,size:s.size,type:s.type,sha256:s.sha256}
}
export function cleanMultiVideoProject(raw){
 const t=multiPhotoTemplates.find(p=>p.id===raw?.settings?.template)
 if(raw?.format!=='nexora-multi-video-v1'||!t||!Number.isFinite(raw.requested)||raw.requested<1||raw.requested>multiVideoMaxSeconds||!Array.isArray(raw.sources)||raw.sources.length!==t.count||!Array.isArray(raw.audioGains)||raw.audioGains.length!==t.count||(raw.stickers!==undefined&&!Array.isArray(raw.stickers))||(raw.visualEffects!==undefined&&!Array.isArray(raw.visualEffects)))throw Error('Proyecto multivideo inválido.')
 const stickers=cleanPhotoStickers(raw.stickers||[]),visualEffects=cleanVisualEffects(raw.visualEffects||[])
 if(stickers.length!==(raw.stickers||[]).length||visualEffects.length!==(raw.visualEffects||[]).length)throw Error('El proyecto contiene stickers o efectos inválidos.')
 return {format:'nexora-multi-video-v1',sources:raw.sources.map(cleanSource),settings:cleanMultiPhotoSettings(raw.settings),requested:raw.requested,quality:raw.quality===2160?720:videoQuality(raw.quality),audioGains:raw.audioGains.map(v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0),stickers,visualEffects}
}
export function readMultiVideoProject(text){
 if(typeof text!=='string'||text.length>multiVideoProjectLimit)throw Error('Proyecto demasiado grande.')
 return cleanMultiVideoProject(JSON.parse(text))
}
export async function multiVideoSourceIdentity(file){
 if(!file||typeof file.name!=='string'||file.name.length>255||!Number.isInteger(file.size)||file.size<1||file.size>multiVideoMaxBytes||!types.includes(file.type))throw Error('Original de video inválido.')
 if(!globalThis.crypto?.subtle)throw Error('La verificación del original requiere HTTPS o localhost.')
 if(hashes.has(file))return hashes.get(file)
 const job=(async()=>{const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());return cleanSource({name:file.name,size:file.size,type:file.type,sha256:[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('')})})()
 hashes.set(file,job)
 try{return await job}catch(e){hashes.delete(file);throw e}
}
export async function makeMultiVideoProject(files,settings,requested,audioGains,stickers=[],visualEffects=[],quality=720){
 const sources=[]
 for(const file of files)sources.push(await multiVideoSourceIdentity(file))
 return cleanMultiVideoProject({format:'nexora-multi-video-v1',sources,settings,requested,audioGains,stickers,visualEffects,quality})
}
export async function verifyMultiVideoSources(raw,files){
 const project=cleanMultiVideoProject(raw)
 if(files.length!==project.sources.length)throw Error('Abre todos los videos originales.')
 for(let i=0;i<files.length;i++){
  const actual=await multiVideoSourceIdentity(files[i]),expected=project.sources[i]
  if(actual.size!==expected.size||actual.type!==expected.type||actual.sha256!==expected.sha256)throw Error('El video '+(i+1)+' no coincide con el original del proyecto.')
 }
 return project
}
export function swapVideoSlots(list,a,b){
 if(!Array.isArray(list)||!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=list.length||b>=list.length||a===b)return list.slice()
 const copy=list.slice();[copy[a],copy[b]]=[copy[b],copy[a]];return copy
}
