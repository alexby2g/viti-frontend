import {photoSourceIdentity,matchesPhotoSource,photoBackupFileName} from './nexoraPhotoBackup.js'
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
const maxBackupImageBytes=100*1024*1024
const imageTypes=['image/jpeg','image/png','image/webp']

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

export async function saveMultiPhotoBackupFolder(folder,files,rawProject,outputBlob,{signal,onSaved=()=>{}}={}){
 const project=cleanMultiPhotoBackup(rawProject)
 await verifyMultiPhotoSources(project,files)
 if(!outputBlob||!imageTypes.includes(outputBlob.type)||!Number.isFinite(outputBlob.size)||outputBlob.size<=0||outputBlob.size>maxBackupImageBytes)throw Error('La exportación de la composición no es válida o supera 100 MiB.')
 const originals=await folder.getDirectoryHandle('originales',{create:true})
 for(let i=0;i<project.sources.length;i++){
  const source=project.sources[i],file=files[i],name=photoBackupFileName(source.name)
  const directory=await originals.getDirectoryHandle('foto-'+String(i+1).padStart(2,'0'),{create:true})
  await writeBackupFile(directory,name,file,signal);onSaved('originales/foto-'+String(i+1).padStart(2,'0')+'/'+name)
 }
 const exportacion=await folder.getDirectoryHandle('exportacion',{create:true})
 const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[outputBlob.type]
 const outputName='composicion-editada.'+extension
 await writeBackupFile(exportacion,outputName,outputBlob,signal);onSaved('exportacion/'+outputName)
 const readme=[
  'NEXORA - RESPALDO COMPLETO DE COMPOSICION','',
  'Contenido:','- originales/: fotografías originales, separadas y numeradas en el orden del proyecto.',
  '- exportacion/: composición final generada al crear el respaldo.',
  '- proyecto.json: plantilla, encuadres, textos, efectos y huellas SHA-256 de los originales.',
  '',
  'Para recuperar: abre Collages y comparador, pulsa "Restaurar carpeta de respaldo" y selecciona esta carpeta.',
  'El respaldo es local. No se suben fotografías a Viti ni a la nube.',
  'Conserva una segunda copia en otro disco si el trabajo es importante.',
 ].join('\n')
 await writeBackupFile(folder,'LEEME.txt',new Blob([readme],{type:'text/plain;charset=utf-8'}),signal);onSaved('LEEME.txt')
 // The project manifest is the completion marker and is written last.
 await writeBackupFile(folder,'proyecto.json',new Blob([JSON.stringify(project,null,2)],{type:'application/json'}),signal);onSaved('proyecto.json')
 return {photos:project.sources.length,outputName}
}

export async function readMultiPhotoBackupFolder(folder,{signal}={}){
 if(signal?.aborted)throw Error('Restauración cancelada.')
 const manifest=await (await folder.getFileHandle('proyecto.json')).getFile()
 if(!manifest.size||manifest.size>multiPhotoBackupLimit)throw Error('El proyecto del respaldo está vacío o supera el límite.')
 const project=readMultiPhotoBackup(await manifest.text())
 const originals=await folder.getDirectoryHandle('originales')
 const files=[]
 for(let i=0;i<project.sources.length;i++){
  if(signal?.aborted)throw Error('Restauración cancelada.')
  const source=project.sources[i],name=photoBackupFileName(source.name)
  const directory=await originals.getDirectoryHandle('foto-'+String(i+1).padStart(2,'0'))
  const file=await (await directory.getFileHandle(name)).getFile()
  if(!matchesPhotoSource(source,await photoSourceIdentity(file)))throw Error('La foto '+(i+1)+' no coincide con el respaldo.')
  files.push(file)
 }
 const exportacion=await folder.getDirectoryHandle('exportacion')
 let editedFile=null
 for(const name of ['composicion-editada.png','composicion-editada.jpg','composicion-editada.webp']){
  try{
   const candidate=await (await exportacion.getFileHandle(name)).getFile()
   if(imageTypes.includes(candidate.type)&&candidate.size>0&&candidate.size<=maxBackupImageBytes){editedFile=candidate;break}
  }catch{/* try the other supported export extension */}
 }
 if(!editedFile)throw Error('No encontramos una exportación válida en el respaldo.')
 return {project,files,editedFile}
}

