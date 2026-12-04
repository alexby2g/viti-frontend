import {mediaFilename} from './nexoraMediaFinder.js'
export const mp3InputLimit=128*1024*1024
export const mp3DurationLimit=1200
export async function encodeMp3(file,{duration,bitrate=192,signal,onProgress=()=>{}}={}){
 if(!file||file.size<=0||file.size>mp3InputLimit||!Number.isFinite(duration)||duration<=0||duration>mp3DurationLimit||![128,192,256,320].includes(bitrate))throw Error('MP3 local: máximo 128 MiB y 20 minutos por conversión.')
 const Audio=globalThis.AudioContext||globalThis.webkitAudioContext
 if(!Audio||typeof Worker==='undefined')throw Error('Este navegador no admite la conversión local.')
 const check=()=>{if(signal?.aborted)throw new DOMException('Cancelado','AbortError')}
 check();const context=new Audio({sampleRate:44100})
 let decoded
 try{const bytes=await file.arrayBuffer();check();decoded=await context.decodeAudioData(bytes)}finally{await context.close()}
 check()
 if(!decoded.length||decoded.duration>mp3DurationLimit||decoded.numberOfChannels<1||decoded.numberOfChannels>2)throw Error('Audio fuera del límite de duración o canales (mono/estéreo).')
 const left=decoded.getChannelData(0).slice(),right=decoded.numberOfChannels===2?decoded.getChannelData(1).slice():null,sampleRate=decoded.sampleRate
 decoded=null
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./nexoraMp3Worker.js',import.meta.url),{type:'module'})
  let timer
  const finish=(err,blob)=>{clearTimeout(timer);worker.terminate();signal?.removeEventListener('abort',abort);err?reject(err):resolve(new File([blob],mediaFilename(file.name).replace(/\.[^.]+$/,'')+'.mp3',{type:'audio/mpeg'}))}
  const abort=()=>finish(new DOMException('Cancelado','AbortError'))
  if(signal?.aborted){abort();return}
  signal?.addEventListener('abort',abort,{once:true})
  timer=setTimeout(()=>finish(Error('Tiempo de conversión agotado. Prueba un archivo más pequeño.')),600000)
  worker.onerror=()=>finish(Error('No se pudo iniciar el codificador MP3.'))
  worker.onmessage=({data})=>{if(data.error)finish(Error(data.error));else if(data.blob instanceof Blob&&data.blob.size)finish(null,data.blob);else if(Number.isFinite(data.progress))onProgress(data.progress)}
  try{worker.postMessage({left,right,sampleRate,bitrate},right?[left.buffer,right.buffer]:[left.buffer])}catch(e){finish(e)}
 })
}
