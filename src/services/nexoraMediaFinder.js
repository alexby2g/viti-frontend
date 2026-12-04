// Public source discovery runs in the browser, never as a server-side URL proxy.
export function safeMediaLink(raw,host){
 const url=new URL(String(raw).trim())
 if(url.protocol!=='https:'||url.username||url.password||url.port||url.hostname==='localhost'||url.hostname.endsWith('.local')||url.hostname.endsWith('.localhost')||/^\d|^\[/.test(url.hostname)||!url.hostname.includes('.')||(host&&url.hostname!==host))throw Error('Utiliza un enlace HTTPS público compatible.')
 return url.href
}
export function commonsQuery(query,kind='video',offset=0){
 const q=String(query).trim()
 if(!q||q.length>200||!['video','audio'].includes(kind)||!Number.isSafeInteger(offset)||offset<0)throw Error('Búsqueda inválida.')
 const params=new URLSearchParams({action:'query',generator:'search',gsrnamespace:'6',gsrsearch:'filetype:'+kind+' '+q,gsrlimit:'20',gsroffset:String(offset),prop:'imageinfo',iiprop:'url|mime|size|extmetadata',iiurlwidth:'320',iiextmetadatafilter:'LicenseShortName|LicenseUrl',format:'json',formatversion:'2',origin:'*'})
 return 'https://commons.wikimedia.org/w/api.php?'+params
}
export function parseCommonsResults(raw,kind){
 if(raw?.error)throw Error('La fuente rechazó la búsqueda. Intenta nuevamente.')
 const items=[]
 for(const p of raw?.query?.pages||[]){
  const f=p.imageinfo?.[0],license=f?.extmetadata?.LicenseShortName?.value||''
  if(!f||typeof f.mime!=='string'||!(f.mime.startsWith(kind+'/')||kind==='audio'&&f.mime==='application/ogg')||!Number.isSafeInteger(p.pageid)||!(/^(?:CC0(?: 1\.0)?|CC BY(?:-SA)? [1-4]\.0|Public domain|PDM(?: 1\.0)?)$/i.test(license)))continue
  try{items.push({id:p.pageid,title:String(p.title||'Archivo multimedia').replace(/^File:/,''),url:safeMediaLink(f.url,'upload.wikimedia.org'),page:safeMediaLink(f.descriptionurl,'commons.wikimedia.org'),mime:f.mime,size:f.size,license,thumbnail:mediaThumbnail(f.thumburl,'upload.wikimedia.org'),duration:mediaSeconds(f.duration)})}catch{/* omit unsupported records */}
 }
 const next=raw?.continue?.gsroffset
 return {items,next:Number.isSafeInteger(next)&&next>=0?next:null}
}
export function mediaFilename(name){return Array.from(String(name||'multimedia'),c=>c.charCodeAt(0)<32||'\\/:*?"<>|'.includes(c)?'_':c).join('').slice(0,180)||'multimedia'}
export function mediaFormat(mime){
 return {'video/mp4':'mp4','audio/mpeg':'mp3','video/webm':'webm','audio/webm':'webm','audio/ogg':'ogg','video/ogg':'ogv','application/ogg':'ogg','audio/wav':'wav','audio/x-wav':'wav','audio/flac':'flac','audio/mp4':'m4a'}[String(mime).split(';')[0].toLowerCase()]||null
}
export const mediaLocalLimit=2*1024*1024*1024
export async function fetchMediaFile(raw,{signal,onProgress=()=>{},name}={}){
 const url=safeMediaLink(raw)
 const response=await fetchAuthorizedMedia(url,signal)
 if(!response.ok)throw Error('El proveedor respondió HTTP '+response.status+'. Abre la fuente para comprobar si permite descargar.')
 const mime=(response.headers.get('content-type')||'').split(';')[0].toLowerCase(),ext=mediaFormat(mime)
 if(!ext)throw Error('El enlace no devuelve un archivo multimedia compatible.')
 const total=Number(response.headers.get('content-length'))||0
 if(total>mediaLocalLimit)throw Error('Para archivos de más de 2 GiB utiliza la descarga original del proveedor.')
 const reader=response.body?.getReader();if(!reader)throw Error('Este navegador no permite la importación por streaming.')
 let received=0;const chunks=[]
 try{while(true){const {done,value}=await reader.read();if(done)break;received+=value.byteLength;if(received>mediaLocalLimit){await reader.cancel();throw Error('El archivo supera la capacidad de importación local (2 GiB).')}chunks.push(value);onProgress({received,total})}}finally{reader.releaseLock()}
 if(!received)throw Error('Archivo vacío.')
 const stem=mediaFilename(name||decodeURIComponent(new URL(url).pathname.split('/').pop()||'multimedia')).replace(/\.[a-z0-9]{1,8}$/i,'')
 return new File(chunks,[stem,ext].join('.'),{type:mime})
}

export function openverseQuery(query,page=1){
 const q=String(query).trim()
 if(!q||q.length>200||!Number.isSafeInteger(page)||page<1)throw Error('Búsqueda inválida.')
 return 'https://api.openverse.org/v1/audio/?'+new URLSearchParams({q,license:'cc0,pdm,by,by-sa',page_size:'20',page:String(page)})
}
export function parseOpenverseResults(raw){
 if(!Array.isArray(raw?.results))throw Error('La fuente no respondió correctamente.')
 const items=[]
 for(const f of raw.results){
  if(f.mature||typeof f.id!=='string'||!['cc0','pdm','by','by-sa'].includes(f.license))continue
  try{items.push({id:f.id,title:String(f.title||'Audio'),creator:String(f.creator||''),url:safeMediaLink(f.url),page:safeMediaLink(f.foreign_landing_url),mime:openverseMime(f.filetype),size:f.filesize,license:f.license.toUpperCase()+' '+(f.license_version||''),thumbnail:mediaThumbnail(f.thumbnail,'api.openverse.org'),duration:mediaSeconds(typeof f.duration==='number'?f.duration/1000:null)})}catch{/* skip unsupported URLs */}
 }
 return {items,next:Number.isSafeInteger(raw.page)&&raw.page<raw.page_count?raw.page+1:null}
}

export function directMediaName(raw){
 const url=new URL(safeMediaLink(raw))
 const name=mediaFilename(decodeURIComponent(url.pathname.split('/').pop()||''))
 return /\.(mp4|mp3|webm|ogg|ogv|wav|m4a|flac)$/i.test(name)?name:null
}
export async function streamMediaToDisk(raw,handle,{signal,onProgress=()=>{}}={}){
 const url=safeMediaLink(raw),name=directMediaName(url)
 if(!name||!handle?.createWritable)throw Error('Selecciona un archivo multimedia directo con extensión compatible.')
 const response=await fetchAuthorizedMedia(url,signal)
 if(!response.ok||!response.body)throw Error('No se pudo abrir el archivo remoto.')
 const ext=mediaFormat(response.headers.get('content-type'))
 if(!ext||!name.toLowerCase().endsWith('.'+ext))throw Error('El formato recibido no coincide con el archivo solicitado.')
 const total=Number(response.headers.get('content-length'))||0
 let received=0
 const writable=await handle.createWritable()
 try{
  await response.body.pipeThrough(new TransformStream({transform(chunk,controller){received+=chunk.byteLength;onProgress({received,total});controller.enqueue(chunk)},flush(){if(!received)throw Error('El archivo está vacío.')}})).pipeTo(writable,{signal})
 }catch(e){try{await writable.abort()}catch{/* pipeTo may already have aborted */}throw e}
 return received
}

export function mediaThumbnail(raw,host){try{return typeof raw==='string'&&raw?safeMediaLink(raw,host):null}catch{return null}}
export function mediaSeconds(value){return Number.isFinite(value)&&value>0?value:null}
function openverseMime(type){return {mp3:'audio/mpeg',ogg:'audio/ogg',oga:'audio/ogg',wav:'audio/wav',flac:'audio/flac',m4a:'audio/mp4',webm:'audio/webm'}[String(type).toLowerCase()]||'audio/unknown'}
export function mediaTime(seconds){
 if(!Number.isFinite(seconds)||seconds<=0)return ''
 const n=Math.floor(seconds),m=Math.floor(n/60),h=Math.floor(m/60)
 return (h?h+':'+String(m%60).padStart(2,'0'):m)+':'+String(n%60).padStart(2,'0')
}
export function mediaResultFormats(item,mp4Supported){
 const video=typeof item?.mime==='string'&&item.mime.startsWith('video/')
 const audio=typeof item?.mime==='string'&&(item.mime.startsWith('audio/')||item.mime==='application/ogg')
 const result=[]
 if(video&&(item.mime==='video/mp4'||mp4Supported))result.push('mp4')
 if(video||audio)result.push('mp3')
 return result
}
async function fetchAuthorizedMedia(url,signal){
 try{
  // Follow normal HTTPS provider redirects using the browser's CORS enforcement;
  // never forward credentials and never proxy through the backend.
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'follow',signal})
  if(response.url)safeMediaLink(response.url)
  return response
 }catch(e){
  if(signal?.aborted)throw e
  throw Error('No se pudo acceder al archivo. Puede estar bloqueado por el proveedor, por CORS o por una conexión interrumpida. Usa Archivo original o Fuente y licencia; si permite descargar, impórtalo desde Mi equipo.')
 }
}
