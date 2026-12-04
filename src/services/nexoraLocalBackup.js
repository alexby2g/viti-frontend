// Folder backup: keep files as Blob/File objects; never encode media into JSON.
const roles=['original','musica','narracion','logotipo','segundo-video','exportacion']
export function backupFileName(name){
 if(typeof name!=='string'||!name||name.length>240||/[<>:"/\\|?*]/.test(name)||Array.from(name).some(ch=>ch.charCodeAt(0)<32)||/[. ]$/.test(name)||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)||name==='.'||name==='..')throw new Error('Nombre de archivo no compatible con carpetas de respaldo. Renombra el archivo original y vuelve a abrirlo.')
 return name
}
export function localBackupPlan(project,files,stale=false){
 if(!project||!['sensaciones-video-lab-v1','sensaciones-video-lab-v2'].includes(project.format)||!project.source||!files?.original||files.original.name!==project.source.name||files.original.size!==project.source.size)throw new Error('El original no coincide con el proyecto.')
 const entries=[]
 for(const role of roles){
  const file=files[role];if(!file)continue
  if(!Number.isFinite(file.size)||file.size<=0)throw new Error('Archivo vacío o inválido: '+role)
  entries.push({role,name:backupFileName(file.name),file,bytes:file.size})
 }
 const missing=[]
 for(const [key,role] of [['music','musica'],['voice','narracion'],['logo','logotipo'],['secondary','segundo-video']]){
  if(project.attachments?.[key]&&!files[role])missing.push(role)
 }
 return {entries,missing,bytes:entries.reduce((sum,e)=>sum+e.bytes,0),stale:!!stale}
}
async function writeFile(folder,name,data,signal){
 if(signal?.aborted)throw new Error('Respaldo cancelado.')
 const handle=await folder.getFileHandle(name,{create:true}),writer=await handle.createWritable()
 try{if(signal?.aborted)throw new Error('Respaldo cancelado.');await writer.write(data);if(signal?.aborted)throw new Error('Respaldo cancelado.');await writer.close()}
 catch(e){try{await writer.abort()}catch{/* writer already closed */}throw e}
}
export async function saveLocalBackup(folder,project,plan,{signal,onSaved=()=>{}}={}){
 for(const entry of plan.entries){
  if(signal?.aborted)throw new Error('Respaldo cancelado.')
  const directory=await folder.getDirectoryHandle(entry.role,{create:true})
  await writeFile(directory,entry.name,entry.file,signal)
  onSaved(entry.role+'/'+entry.name)
 }
 await writeFile(folder,'proyecto.json',new Blob([JSON.stringify(project,null,2)],{type:'application/json'}),signal);onSaved('proyecto.json')
 const instructions=['NEXORA STUDIO - RESPALDO LOCAL','', '1. Abre Nexora Video Lab. Importa el archivo de la carpeta original.','2. En Proyecto, abre proyecto.json.','3. Vuelve a adjuntar manualmente los archivos de música, narración, logotipo y segundo video, si corresponde.','4. La carpeta exportacion contiene la última copia generada, si estaba disponible. No se genera una exportación nueva al hacer este respaldo.',plan.stale?'ATENCIÓN: la exportación incluida corresponde a una versión anterior de la edición.':'',plan.missing.length?'Archivos pendientes de adjuntar: '+plan.missing.join(', '):'','Los segmentos exportados por separado y los montajes múltiples no se incluyen en este respaldo.','Conserva otra copia en un disco diferente si el trabajo es importante.'].filter(Boolean).join('\n')
 await writeFile(folder,'LEEME.txt',new Blob([instructions],{type:'text/plain;charset=utf-8'}),signal);onSaved('LEEME.txt')
}

const mediaRules={original:{max:2147483648,types:['video/mp4','video/webm']},musica:{max:20971520,types:['audio/mpeg','audio/wav','audio/x-wav','audio/mp4','audio/ogg','audio/webm','audio/aac','audio/x-m4a','video/webm']},narracion:{max:20971520,types:['audio/mpeg','audio/wav','audio/x-wav','audio/mp4','audio/ogg','audio/webm','audio/aac','audio/x-m4a','video/webm']},logotipo:{max:1048576,types:['image/png','image/jpeg','image/webp']},'segundo-video':{max:2147483648,types:['video/mp4','video/webm']}}
async function readRole(folder,role,name){
 backupFileName(name)
 const dir=await folder.getDirectoryHandle(role),handle=await dir.getFileHandle(name),file=await handle.getFile()
 const rule=mediaRules[role]
 if(file.name!==name||!Number.isFinite(file.size)||file.size<=0||file.size>rule.max||!rule.types.includes(file.type))throw new Error('Archivo incompatible o demasiado grande: '+role)
 return file
}
export async function readLocalBackup(folder,validate,{signal}={}){
 if(signal?.aborted)throw new Error('Restauración cancelada.')
 const handle=await folder.getFileHandle('proyecto.json'),json=await handle.getFile()
 if(!json.size||json.size>12*1024*1024)throw new Error('Proyecto de respaldo inválido o demasiado grande.')
 const project=JSON.parse(await json.text())
 const settings=validate(project)
 const original=await readRole(folder,'original',project.source.name)
 if(original.size!==project.source.size)throw new Error('El tamaño del original no coincide con el respaldo.')
 const files={original},missing=[]
 for(const [key,role] of [['music','musica'],['voice','narracion'],['logo','logotipo'],['secondary','segundo-video']]){
  if(signal?.aborted)throw new Error('Restauración cancelada.')
  const name=project.attachments?.[key];if(!name)continue
  try{files[role]=await readRole(folder,role,name)}catch{missing.push(role)}
 }
 return {project,settings,files,missing}
}

const montageKey=c=>JSON.stringify([c.name,c.size,c.type,c.duration])
function montageReferences(project){
 if(project?.format!=='sensaciones-montage-v1'||!Array.isArray(project.clips)||!project.clips.length||project.clips.length>12)throw new Error('Proyecto de montaje inválido.')
 const refs=new Map()
 for(const c of project.clips){
  backupFileName(c.name)
  const photo=['image/png','image/jpeg','image/webp'].includes(c.type)
  if(!photo&&!['video/mp4','video/webm'].includes(c.type)||!Number.isFinite(c.size)||c.size<=0||c.size>(photo?15728640:2147483648)||!Number.isFinite(c.duration)||c.duration<=0)throw new Error('Referencia multimedia inválida.')
  const key=montageKey(c)
  if(!refs.has(key))refs.set(key,{name:c.name,size:c.size,type:c.type,duration:c.duration,folder:'medio-'+String(refs.size+1).padStart(2,'0')})
 }
 return [...refs.values()]
}
export function montageBackupPlan(project,clips,soundtrack,output,stale=false){
 const refs=montageReferences(project)
 const entries=refs.map(ref=>{
  const matches=clips.filter(c=>montageKey({name:c.file.name,size:c.file.size,type:c.file.type,duration:c.duration})===montageKey(ref))
  if(!matches.length||new Set(matches.map(c=>c.file)).size!==1)throw new Error('Original faltante o referencias ambiguas: '+ref.name)
  return {role:ref.folder,name:ref.name,file:matches[0].file}
 })
 const attachment=project.settings?.soundtrack?.attachment
 if(attachment&&soundtrack&&soundtrack.name===attachment.name&&soundtrack.size===attachment.size)entries.push({role:'banda-sonora',name:backupFileName(soundtrack.name),file:soundtrack})
 if(output)entries.push({role:'exportacion',name:backupFileName(output.name),file:output})
 return {entries,missingSoundtrack:!!attachment&&!entries.some(e=>e.role==='banda-sonora'),stale:!!stale,bytes:entries.reduce((n,e)=>n+e.file.size,0)}
}
export async function saveMontageBackup(folder,project,plan,{signal,onSaved=()=>{}}={}){
 for(const entry of plan.entries){
  if(signal?.aborted)throw new Error('Respaldo cancelado.')
  const dir=await folder.getDirectoryHandle(entry.role,{create:true})
  await writeFile(dir,entry.name,entry.file,signal);onSaved(entry.role+'/'+entry.name)
 }
 await writeFile(folder,'LEEME.txt',new Blob(['NEXORA - MONTAJE LOCAL\nAbre Montaje múltiple > Restaurar carpeta. Los medios se recuperan desde las subcarpetas.\n'+(plan.missingSoundtrack?'Falta la banda sonora original.\n':'')+(plan.stale?'La última exportación corresponde a una edición anterior.\n':'')+'No se incluyen medios de biblioteca que no formen parte de la secuencia. Conserva otra copia en un disco diferente.'],{type:'text/plain'}),signal);onSaved('LEEME.txt')
 // Project is the completion marker, written only after media and instructions.
 await writeFile(folder,'montaje.json',new Blob([JSON.stringify(project)],{type:'application/json'}),signal);onSaved('montaje.json')
}
export async function readMontageBackup(folder,{signal}={}){
 if(signal?.aborted)throw new Error('Restauración cancelada.')
 const json=await (await folder.getFileHandle('montaje.json')).getFile()
 if(!json.size||json.size>16*1024*1024)throw new Error('Proyecto demasiado grande o vacío.')
 const project=JSON.parse(await json.text()),refs=montageReferences(project),files=[]
 for(const ref of refs){
  if(signal?.aborted)throw new Error('Restauración cancelada.')
  const dir=await folder.getDirectoryHandle(ref.folder),file=await (await dir.getFileHandle(ref.name)).getFile()
  if(file.name!==ref.name||file.size!==ref.size||file.type!==ref.type)throw new Error('El medio no coincide: '+ref.name)
  files.push(file)
 }
 const a=project.settings?.soundtrack?.attachment
 let soundtrack=null
 if(a){try{backupFileName(a.name);const dir=await folder.getDirectoryHandle('banda-sonora');const f=await (await dir.getFileHandle(a.name)).getFile();if(f.name===a.name&&f.size===a.size&&f.size>0&&f.size<=20971520&&mediaRules.musica.types.includes(f.type))soundtrack=f}catch{/* recover sequence without optional audio */}}
 if(signal?.aborted)throw new Error('Restauración cancelada.')
 return {project,files,soundtrack,missingSoundtrack:!!a&&!soundtrack}
}
