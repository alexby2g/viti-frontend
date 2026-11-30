// Independent local video files; this does not concatenate MP4/WebM containers.
export const longExportLimit=1800
export const longPartChoices=[60,180,300]
export function longExportPlan(start,end,duration,speed=1,partSeconds=180){
 if(![start,end,duration,speed,partSeconds].every(Number.isFinite)||start<0||end>duration||end<=start||![.5,.75,1,1.25,1.5,2].includes(speed)||!longPartChoices.includes(partSeconds))throw new Error('Selecciona un intervalo y tamaño de parte válidos.')
 const length=end-start,total=length/speed
 if(length<.5||total<.5||total>longExportLimit)throw new Error('Selecciona entre 0,5 segundos y 30 minutos de salida.')
 // Respect both source and output limits in the existing renderer.
 const cap=Math.min(299.99,partSeconds*speed,299.99*speed)
 const count=Math.ceil(length/cap),parts=[]
 for(let i=0;i<count;i++){
  const a=start+length*i/count,b=i===count-1?end:start+length*(i+1)/count
  if(b-a<.5||(b-a)/speed<.5)throw new Error('No se puede dividir el intervalo de forma segura.')
  parts.push({index:i+1,start:a,end:b,outputDuration:(b-a)/speed})
 }
 return {total,parts}
}
export function longPartName(index,mime){
 if(!Number.isInteger(index)||index<1||index>100||!['video/mp4','video/webm'].includes(mime))throw new Error('Parte de exportación inválida.')
 return 'parte-'+String(index).padStart(3,'0')+(mime==='video/mp4'?'.mp4':'.webm')
}
export async function writeLongPart(directory,file,index,signal){
 if(signal?.aborted)throw new Error('Exportación cancelada.')
 const name=longPartName(index,file.type),handle=await directory.getFileHandle(name,{create:true}),writer=await handle.createWritable()
 try{if(signal?.aborted)throw new Error('Exportación cancelada.');await writer.write(file);if(signal?.aborted)throw new Error('Exportación cancelada.');await writer.close();return name}
 catch(e){try{await writer.abort()}catch{/* The writer may already be closed. */}throw e}
}

export const longSingleMaxBytes=2*1024*1024*1024
export const longQueueMaxBytes=32*1024*1024
export function longSingleRange(start,end,duration,speed=1){
 if(![start,end,duration,speed].every(Number.isFinite)||start<0||end>duration+.02||end-start<.5||![.5,.75,1,1.25,1.5,2].includes(speed))throw Error('Selecciona un intervalo válido.')
 const limit=Math.min(duration,end),total=(limit-start)/speed
 if(total<.5||total>longExportLimit)throw Error('Selecciona entre 0,5 segundos y 30 minutos de salida.')
 return {start,end:limit,total}
}
// A single MediaRecorder session emits consecutive container bytes.
// A bounded queue serializes disk writes, never combines independent recordings.
export function createLongChunkSink(writer,{maxBytes=longSingleMaxBytes,maxPending=longQueueMaxBytes,signal}={}){
 if(!writer||typeof writer.write!=='function')throw Error('No hay archivo de destino.')
 let chain=Promise.resolve(),pending=0,bytes=0,failure=null,sealed=false
 function check(){if(signal?.aborted)throw Error('Exportación cancelada.');if(failure)throw failure}
 function enqueue(blob){
  check()
  if(sealed||!blob||!Number.isFinite(blob.size)||blob.size<=0)throw Error('Bloque de video inválido.')
  if(bytes+blob.size>maxBytes)throw Error('La exportación supera 2 GiB. Reduce resolución o duración.')
  if(pending+blob.size>maxPending)throw Error('El disco no escribe lo suficientemente rápido. Prueba otro destino o exporta por partes.')
  bytes+=blob.size;pending+=blob.size
  const task=chain.then(async()=>{check();await writer.write(blob);check()}).finally(()=>{pending-=blob.size})
  chain=task.catch(e=>{failure??=e})
  return task
 }
 async function finish(){sealed=true;await chain;check();if(!bytes)throw Error('La exportación está vacía.');return bytes}
 return {enqueue,finish,get bytes(){return bytes}}
}

export async function verifyLongFile(handle,expectedBytes){
 if(!Number.isSafeInteger(expectedBytes)||expectedBytes<=0)throw Error('Tamaño de exportación no válido.')
 const file=await handle.getFile()
 if(file.size!==expectedBytes)throw Error('El tamaño del archivo guardado no coincide. Conserva el original y repite la exportación.')
 return file
}
export function inspectLongVideo(file,expectedDuration,{signal,timeout=12000}={}){
 return new Promise((resolve,reject)=>{
  if(signal?.aborted){reject(Error('Verificación cancelada.'));return}
  const video=document.createElement('video'),url=URL.createObjectURL(file)
  let timer,finished=false
  const finish=(error,result)=>{
   if(finished)return;finished=true;clearTimeout(timer)
   video.removeEventListener('loadeddata',loaded);video.removeEventListener('error',failed);signal?.removeEventListener('abort',abort)
   video.removeAttribute('src');video.load();URL.revokeObjectURL(url)
   if(error)reject(error);else resolve(result)
  }
  const abort=()=>finish(Error('Verificación cancelada.'))
  const failed=()=>finish(null,{status:'unverified',reason:'El navegador no pudo abrir el video guardado.'})
  const loaded=()=>{
   const duration=Number.isFinite(video.duration)&&video.duration>0?video.duration:null
   if(!video.videoWidth||!video.videoHeight){failed();return}
   const mismatch=duration!==null&&Math.abs(duration-expectedDuration)>Math.max(1.5,expectedDuration*.03)
   finish(null,{status:mismatch?'duration-mismatch':duration===null?'duration-unknown':'metadata-ok',duration,width:video.videoWidth,height:video.videoHeight})
  }
  video.preload='auto';video.muted=true;video.playsInline=true
  video.addEventListener('loadeddata',loaded,{once:true});video.addEventListener('error',failed,{once:true});signal?.addEventListener('abort',abort,{once:true})
  timer=setTimeout(()=>finish(null,{status:'unverified',reason:'No se pudo comprobar el primer fotograma a tiempo.'}),timeout)
  try{video.src=url}catch{failed()}
 })
}
export async function writeLongReceipt(directory,entries,{mode,total,signal}={}){
 if(signal?.aborted)throw Error('Exportación cancelada.')
 if(!['single','parts'].includes(mode)||!Number.isFinite(total)||total<.5||total>longExportLimit||!Array.isArray(entries)||!entries.length||entries.length>100||entries.some(e=>!/^((parte-\d{3})|nexora-video)\.(mp4|webm)$/.test(e.name)||!Number.isSafeInteger(e.bytes)||e.bytes<=0))throw Error('Registro de exportación inválido.')
 const receipt={format:'nexora-export-v1',mode,expectedSeconds:total,completedAt:new Date().toISOString(),files:entries.map(e=>({name:e.name,bytes:e.bytes,expectedSeconds:e.expectedSeconds,inspection:e.inspection})),note:'Tamaño comprobado tras guardar. La comprobación del primer fotograma y duración no garantiza la reproducción completa ni el audio.'}
 const handle=await directory.getFileHandle('exportacion.json',{create:true}),writer=await handle.createWritable()
 try{await writer.write(new Blob([JSON.stringify(receipt,null,2)],{type:'application/json'}));if(signal?.aborted)throw Error('Exportación cancelada.');await writer.close();return 'exportacion.json'}catch(e){try{await writer.abort()}catch{/* already closed */}throw e}
}

export function validateLongCreative(settings){
 const {segments,montage,secondaryFile,soundCues=[],options={},voiceFile,voiceOffset=0,total}=settings
 if(segments?.length||montage||secondaryFile||options.effects?.pip?.enabled||soundCues.length)throw Error('La exportación creativa larga todavía no admite secuencias, segundo video ni efectos de sonido temporizados.')
 if(!Number.isFinite(total)||total<.5||total>longExportLimit)throw Error('Duración creativa inválida.')
 if(voiceFile&&(!Number.isFinite(voiceOffset)||voiceOffset<0||voiceOffset>=total))throw Error('La narración queda fuera de la duración final.')
 if(options.cues?.some(c=>c.end>total+.02))throw Error('Hay subtítulos fuera de la duración final.')
 if(options.layers?.some(l=>l.end>total+.02))throw Error('Hay capas fuera de la duración final.')
 return true
}
