import {photoSettings} from './nexoraPhoto.js'
import {cleanPhotoStickers} from './nexoraPhotoStickers.js'
export const photoBackupLimit=65536
const types=['image/jpeg','image/png','image/webp']
export async function photoSourceIdentity(file){
 if(!file||!types.includes(file.type)||!Number.isInteger(file.size)||file.size<=0||file.size>15728640||typeof file.name!=='string'||file.name.length>255)throw Error('Archivo original de foto inválido.')
 if(!globalThis.crypto?.subtle)throw Error('El respaldo verificado requiere un contexto seguro (HTTPS o localhost).')
 const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
 return {name:file.name,size:file.size,type:file.type,sha256:[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('')}
}
export function cleanPhotoBackup(raw){
 const s=raw?.source
 if(raw?.format!=='nexora-photo-project-v1'||!s||typeof s.name!=='string'||s.name.length>255||!Number.isInteger(s.size)||s.size<=0||s.size>15728640||!types.includes(s.type)||!(/^[a-f0-9]{64}$/.test(s.sha256))||!raw.settings||typeof raw.settings!=='object'||Array.isArray(raw.settings)||!Array.isArray(raw.stickers))throw Error('Proyecto fotográfico inválido.')
 const stickers=cleanPhotoStickers(raw.stickers)
 if(stickers.length!==raw.stickers.length)throw Error('El proyecto contiene stickers inválidos o excede el límite.')
 return {format:'nexora-photo-project-v1',source:{name:s.name,size:s.size,type:s.type,sha256:s.sha256},settings:photoSettings(raw.settings),stickers}
}
export function readPhotoBackup(text){if(typeof text!=='string'||text.length>photoBackupLimit)throw Error('Proyecto fotográfico demasiado grande.');return cleanPhotoBackup(JSON.parse(text))}
export function matchesPhotoSource(a,b){return !!a&&!!b&&a.size===b.size&&a.type===b.type&&a.sha256===b.sha256}
