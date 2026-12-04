import {photoSettings} from './nexoraPhoto.js'
import {cleanPhotoStickers} from './nexoraPhotoStickers.js'
import {backupFileName} from './nexoraLocalBackup.js'
import {parseCubeLut,maxLutTextLength} from './nexoraCubeLut.js'

export const photoBackupLimit=65536
export const photoProjectLimit=32*1024*1024
const types=['image/jpeg','image/png','image/webp']
const maxBackupImageBytes=100*1024*1024

export function photoBackupFileName(name){return backupFileName(name)}

export async function photoSourceIdentity(file){
 if(!file||!types.includes(file.type)||!Number.isInteger(file.size)||file.size<=0||file.size>15728640||typeof file.name!=='string'||file.name.length>255)throw Error('Archivo original de foto inválido.')
 if(!globalThis.crypto?.subtle)throw Error('El respaldo verificado requiere un contexto seguro (HTTPS o localhost).')
 const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
 return {name:file.name,size:file.size,type:file.type,sha256:[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('')}
}
export function cleanPhotoBackup(raw){
 const s=raw?.source
 if(!['nexora-photo-project-v1','nexora-photo-project-v2'].includes(raw?.format)||!s||typeof s.name!=='string'||s.name.length>255||!Number.isInteger(s.size)||s.size<=0||s.size>15728640||!types.includes(s.type)||!(/^[a-f0-9]{64}$/.test(s.sha256))||!raw.settings||typeof raw.settings!=='object'||Array.isArray(raw.settings)||!Array.isArray(raw.stickers))throw Error('Proyecto fotográfico inválido.')
 const stickers=cleanPhotoStickers(raw.stickers)
 if(stickers.length!==raw.stickers.length)throw Error('El proyecto contiene stickers inválidos o excede el límite.')
 const project={format:raw.format,source:{name:s.name,size:s.size,type:s.type,sha256:s.sha256},settings:photoSettings(raw.settings),stickers}
 if(raw.format==='nexora-photo-project-v1'){
  if(raw.colorLab!=null)throw Error('El formato anterior no admite LUT.')
  return project
 }
 const lut=raw.colorLab
 if(!lut||typeof lut.name!=='string'||lut.name.length<1||lut.name.length>255||!/\.cube$/i.test(lut.name)||typeof lut.text!=='string'||!lut.text.length||lut.text.length>maxLutTextLength||!Number.isInteger(lut.intensity)||lut.intensity<0||lut.intensity>100)throw Error('Filtro LUT del proyecto inválido.')
 parseCubeLut(lut.text)
 project.colorLab={name:lut.name,text:lut.text,intensity:lut.intensity}
 return project
}
export function serializePhotoBackup(raw){
 const project=cleanPhotoBackup(raw),text=JSON.stringify(project)
 const limit=project.format==='nexora-photo-project-v2'?photoProjectLimit:photoBackupLimit
 if(new TextEncoder().encode(text).byteLength>limit)throw Error('Proyecto fotográfico demasiado grande.')
 return text
}
export function readPhotoBackup(text){
 if(typeof text!=='string'||text.length>photoProjectLimit)throw Error('Proyecto fotográfico demasiado grande.')
 const raw=JSON.parse(text),limit=raw?.format==='nexora-photo-project-v2'?photoProjectLimit:photoBackupLimit
 if(new TextEncoder().encode(text).byteLength>limit)throw Error('Proyecto fotográfico demasiado grande.')
 return cleanPhotoBackup(raw)
}
export function matchesPhotoSource(a,b){return !!a&&!!b&&a.size===b.size&&a.type===b.type&&a.sha256===b.sha256}

async function writeBackupFile(folder,name,data,signal){
 if(signal?.aborted)throw Error('Respaldo cancelado.')
 const handle=await folder.getFileHandle(name,{create:true}),writer=await handle.createWritable()
 try{
  if(signal?.aborted)throw Error('Respaldo cancelado.')
  await writer.write(data)
  if(signal?.aborted)throw Error('Respaldo cancelado.')
  await writer.close()
 }catch(error){
  try{await writer.abort()}catch{/* writer may already be closed */}
  throw error
 }
}

export async function savePhotoBackupFolder(folder,sourceFile,rawProject,outputBlob,{signal,onSaved=()=>{}}={}){
 const project=cleanPhotoBackup(rawProject),manifestText=serializePhotoBackup(project)
 const identity=await photoSourceIdentity(sourceFile)
 if(!matchesPhotoSource(project.source,identity))throw Error('La fotografía original no coincide con el proyecto.')
 photoBackupFileName(project.source.name)
 if(!outputBlob||!types.includes(outputBlob.type)||!Number.isFinite(outputBlob.size)||outputBlob.size<=0||outputBlob.size>maxBackupImageBytes)throw Error('La exportación fotográfica no es válida o supera 100 MiB.')
 const original=await folder.getDirectoryHandle('original',{create:true})
 const exportacion=await folder.getDirectoryHandle('exportacion',{create:true})
 const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[outputBlob.type]
 const outputName='foto-editada.'+extension
 await writeBackupFile(original,project.source.name,sourceFile,signal);onSaved('original/'+project.source.name)
 await writeBackupFile(exportacion,outputName,outputBlob,signal);onSaved('exportacion/'+outputName)
 const readme=[
  'NEXORA PHOTO STUDIO - RESPALDO COMPLETO','',
  'Contenido:','- original/: fotografía original sin modificar.',
  '- exportacion/: imagen final generada al crear el respaldo.',
  '- proyecto.json: encuadre, ajustes, stickers, LUT (si se utilizó) y referencias verificadas.',
  '',
  'Para recuperar la edición: abre Nexora Photo Studio, elige "Restaurar carpeta" y selecciona esta carpeta.',
  'El respaldo es local y no se sube a Viti ni a la nube.',
  'Conserva una segunda copia en otro disco si el trabajo es importante.',
 ].join('\n')
 await writeBackupFile(folder,'LEEME.txt',new Blob([readme],{type:'text/plain;charset=utf-8'}),signal);onSaved('LEEME.txt')
 // The manifest is written last so an interrupted backup cannot appear complete.
 await writeBackupFile(folder,'proyecto.json',new Blob([manifestText],{type:'application/json'}),signal);onSaved('proyecto.json')
 return {originalName:project.source.name,outputName}
}

export async function readPhotoBackupFolder(folder,{signal}={}){
 if(signal?.aborted)throw Error('Restauración cancelada.')
 const manifest=await (await folder.getFileHandle('proyecto.json')).getFile()
 if(!manifest.size||manifest.size>photoProjectLimit)throw Error('El proyecto del respaldo está vacío o supera el límite.')
 const project=readPhotoBackup(await manifest.text())
 photoBackupFileName(project.source.name)
 const originalFolder=await folder.getDirectoryHandle('original')
 const sourceFile=await (await originalFolder.getFileHandle(project.source.name)).getFile()
 const identity=await photoSourceIdentity(sourceFile)
 if(!matchesPhotoSource(project.source,identity))throw Error('La fotografía original no coincide con el respaldo.')
 if(signal?.aborted)throw Error('Restauración cancelada.')
 const exportFolder=await folder.getDirectoryHandle('exportacion')
 let editedFile=null
 for(const name of ['foto-editada.png','foto-editada.jpg','foto-editada.webp']){
  try{
   const candidate=await (await exportFolder.getFileHandle(name)).getFile()
   if(types.includes(candidate.type)&&candidate.size>0&&candidate.size<=maxBackupImageBytes){editedFile=candidate;break}
  }catch{/* try the other supported export extension */}
 }
 if(!editedFile)throw Error('No encontramos una exportación fotográfica válida en el respaldo.')
 return {project,sourceFile,editedFile}
}
