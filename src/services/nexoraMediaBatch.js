import {mediaFilename,mediaFormat} from './nexoraMediaFinder.js'
export const mediaBatchLimit=12
export const mediaBatchFormats=['mp3','mp4']
export function makeMediaBatch(files,format){
 if(!mediaBatchFormats.includes(format)||!Array.isArray(files)||!files.length||files.length>mediaBatchLimit)throw Error('Selecciona entre 1 y 12 archivos por lote.')
 return files.map((file,i)=>({id:i+1,name:mediaFilename(file?.name),size:file?.size||0,file,status:'pending',progress:0,error:'',output:''}))
}
export function mediaBatchOutputName(name,format,index,batchId){
 if(!mediaBatchFormats.includes(format)||!Number.isSafeInteger(index)||index<1||!/^[a-f0-9-]{36}$/.test(batchId))throw Error('Nombre de destino inválido.')
 const stem=mediaFilename(name).replace(/\.[^.]+$/,'').slice(0,100)||'multimedia'
 return stem+'-'+String(index).padStart(2,'0')+'-'+batchId+'.'+format
}
export function probeMediaDuration(file,{signal,timeout=15000}={}){
 return new Promise((resolve,reject)=>{
  if(signal?.aborted){reject(new DOMException('Cancelado','AbortError'));return}
  const media=document.createElement(file.type.startsWith('video/')?'video':'audio'),url=URL.createObjectURL(file)
  let timer,done=false
  function finish(err){if(done)return;done=true;const seconds=media.duration;clearTimeout(timer);signal?.removeEventListener('abort',abort);media.removeAttribute('src');media.load();URL.revokeObjectURL(url);err?reject(err):Number.isFinite(seconds)&&seconds>0?resolve(seconds):reject(Error('Duración no disponible.'))}
  const abort=()=>finish(new DOMException('Cancelado','AbortError'))
  media.preload='metadata';media.onloadedmetadata=()=>finish();media.onerror=()=>finish(Error('Archivo no decodificable.'))
  signal?.addEventListener('abort',abort,{once:true});timer=setTimeout(()=>finish(Error('No se pudo leer la duración.')),timeout)
  media.src=url
 })
}
// Strict serial scheduling prevents simultaneous heavy video/audio decoding.
export async function runMediaBatch(jobs,{format,signal,process,onChange=()=>{},batchId}){
 if(!mediaBatchFormats.includes(format)||!Array.isArray(jobs)||jobs.length>mediaBatchLimit||typeof process!=='function')throw Error('Lote inválido.')
 for(const job of jobs){
  if(job.status!=='pending')continue
  if(signal?.aborted){job.status='cancelled';onChange(job);continue}
  job.status='running';onChange(job)
  try{
   if(!mediaFormat(job.file?.type)||!job.file.size||(format==='mp4'&&!job.file.type.startsWith('video/')))throw Error('Formato de origen no compatible.')
   const name=mediaBatchOutputName(job.name,format,job.id,batchId)
   const result=await process(job.file,name,{signal,onProgress:value=>{job.progress=Math.max(0,Math.min(1,Number(value)||0));onChange(job)}})
   if(!result||!Number.isSafeInteger(result.bytes)||result.bytes<=0)throw Error('Archivo de salida no verificado.')
   job.progress=1;job.output=name;job.bytes=result.bytes;job.status=result.review?'review':'saved'
  }catch(e){job.status=signal?.aborted?'cancelled':'failed';job.error=String(e.message||'No se pudo convertir.').slice(0,250)}
  finally{job.file=null;onChange(job)}
 }
 // Release all inputs, including jobs cancelled before starting.
 for(const job of jobs){if(job.status==='cancelled')job.file=null}
 return jobs
}
