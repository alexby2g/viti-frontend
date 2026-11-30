import {photoSourceIdentity,matchesPhotoSource} from './nexoraPhotoBackup.js'
import {multiPhotoTemplates,cleanMultiPhotoSettings} from './nexoraMultiPhoto.js'
export const multiPhotoBackupLimit=65536
export function cleanMultiPhotoBackup(raw){
 const template=multiPhotoTemplates.find(t=>t.id===raw?.settings?.template)
 if(raw?.format!=='nexora-multi-photo-v1'||!template||![1080,2048,4096].includes(raw.resolution)||!Array.isArray(raw.sources)||raw.sources.length!==template.count)throw Error('Proyecto de composición inválido.')
 const sources=raw.sources.map(s=>{
  if(!s||typeof s.name!=='string'||s.name.length>255||!Number.isInteger(s.size)||s.size<=0||s.size>15728640||!['image/jpeg','image/png','image/webp'].includes(s.type)||typeof s.sha256!=='string'||!(/^[a-f0-9]{64}$/.test(s.sha256)))throw Error('Referencia de fotografía inválida.')
  return {name:s.name,size:s.size,type:s.type,sha256:s.sha256}
 })
 return {format:'nexora-multi-photo-v1',sources,resolution:raw.resolution,settings:cleanMultiPhotoSettings(raw.settings)}
}
export function readMultiPhotoBackup(text){
 if(typeof text!=='string'||text.length>multiPhotoBackupLimit)throw Error('Proyecto demasiado grande.')
 return cleanMultiPhotoBackup(JSON.parse(text))
}
export async function makeMultiPhotoBackup(files,settings,resolution){
 const sources=[]
 for(const file of files)sources.push(await photoSourceIdentity(file))
 return cleanMultiPhotoBackup({format:'nexora-multi-photo-v1',sources,settings,resolution})
}
export async function verifyMultiPhotoSources(project,files){
 const p=cleanMultiPhotoBackup(project)
 if(files.length!==p.sources.length)throw Error('Abre todos los originales en el orden del proyecto.')
 for(let i=0;i<files.length;i++)if(!matchesPhotoSource(p.sources[i],await photoSourceIdentity(files[i])))throw Error('La foto '+(i+1)+' no coincide con el original guardado.')
 return p
}
