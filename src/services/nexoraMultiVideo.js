// Short simultaneous video composition with optional local audio. Separate from long export.
import {drawMultiPhoto,multiPhotoTemplates,multiPhotoSize} from './nexoraMultiPhoto.js'
import {multiVideoGains,createMultiVideoMixer,syncMultiVideo} from './nexoraMultiVideoAudio.js'
import {drawVisualEffects,videoBitrate,videoQuality} from './sensacionesProject.js'
import {drawPhotoStickers} from './nexoraPhotoStickers.js'
export const multiVideoMaxSeconds=120
export const multiVideoMaxBytes=100*1024*1024
export function multiVideoDuration(durations,requested=10){
 if(!Array.isArray(durations)||durations.length<2||durations.length>4||durations.some(d=>!Number.isFinite(d)||d<1)||!Number.isFinite(requested)||requested<1)throw Error('Duraciones de video inválidas.')
 return Math.min(multiVideoMaxSeconds,requested,...durations)
}
function multiVideoMimes(audio=false){
 if(typeof MediaRecorder==='undefined')return []
 const choices=audio?['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/mp4']:['video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm','video/mp4'];return choices.filter(m=>MediaRecorder.isTypeSupported(m))
}
export function multiVideoMime(audio=false){return multiVideoMimes(audio)[0]||''}
export function seekMultiVideo(video,time=0,signal){
 return new Promise((resolve,reject)=>{
  if(signal?.aborted){reject(new DOMException('Cancelado','AbortError'));return}
  let timer
  const cleanup=()=>{clearTimeout(timer);video.removeEventListener('seeked',done);video.removeEventListener('error',fail);signal?.removeEventListener('abort',abort)}
  const done=()=>{cleanup();resolve()}
  const fail=()=>{cleanup();reject(Error('No se pudo preparar un clip.'))}
  const abort=()=>{cleanup();reject(new DOMException('Cancelado','AbortError'))}
  if(Math.abs(video.currentTime-time)<.005&&!video.seeking&&video.readyState>=2){resolve();return}
  video.addEventListener('seeked',done,{once:true});video.addEventListener('error',fail,{once:true});signal?.addEventListener('abort',abort,{once:true})
  timer=setTimeout(fail,10000);try{video.currentTime=time}catch{fail()}
 })
}
export async function recordMultiVideo(options){
 const audio=multiVideoGains(options.audioGains||[],options.videos.length).some(v=>v>0),mimes=multiVideoMimes(audio)
 if(!mimes.length)throw Error('Este navegador no permite grabar composiciones.')
 for(let i=0;i<Math.min(2,mimes.length);i++){
  try{return await recordMultiVideoAttempt(options,mimes[i])}catch(e){
   if(options.signal?.aborted||document.hidden||e.code!=='NEXORA_EMPTY_RECORDING'||i+1>=Math.min(2,mimes.length))throw e
  }
 }
}
async function recordMultiVideoAttempt({canvas,videos,settings,duration,quality=720,audioGains=[],visualEffects=[],stickers=[],stickerImages=new Map(),signal,onProgress=()=>{}},mime){
 const template=multiPhotoTemplates.find(t=>t.id===settings?.template)
 if(!template||videos.length!==template.count||videos.some(v=>!v?.videoWidth||!v.videoHeight))throw Error('Completa todos los clips.')
 const gains=multiVideoGains(audioGains,videos.length),withAudio=gains.some(v=>v>0)
 if(!canvas?.captureStream||!mime)throw Error('Este navegador no permite grabar composiciones.')
 const d=multiVideoDuration(videos.map(v=>v.duration),duration),ctx=canvas.getContext('2d',{alpha:false})
 if(!ctx)throw Error('Canvas no disponible.')
 if(signal?.aborted)throw new DOMException('Cancelado','AbortError')
 let stream,recorder,mixer,frame=0,timeout=0,playTimer=0,primeTimer=0,primeTimeout=0,stopping=false,failure=null,totalBytes=0
 const chunks=[]
 const stop=err=>{if(err&&!failure)failure=err;if(stopping)return;stopping=true;cancelAnimationFrame(frame);clearTimeout(timeout);clearInterval(primeTimer);videos.forEach(v=>v.pause());if(recorder?.state==='recording')recorder.stop()}
 const abort=()=>stop(new DOMException('Cancelado','AbortError'))
 const hidden=()=>{if(document.hidden)stop(Error('Mantén la pestaña visible durante la exportación.'))}
 try{
  videos.forEach(v=>{v.pause();v.muted=true;v.playbackRate=1})
  if(withAudio){mixer=await createMultiVideoMixer(videos,gains,signal);videos=mixer.videos}
  videos.forEach(v=>{v.pause();v.playbackRate=1})
  await Promise.all(videos.map(v=>seekMultiVideo(v,0,signal)))
  if(signal?.aborted)throw new DOMException('Cancelado','AbortError')
  drawMultiPhoto(ctx,videos,settings,false,{time:0,animated:true});drawVisualEffects(ctx,visualEffects,0,false);drawPhotoStickers(ctx,stickers,stickerImages)
  stream=canvas.captureStream(30);for(const track of mixer?.tracks||[])stream.addTrack(track);recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:videoBitrate(quality),...(withAudio?{audioBitsPerSecond:128000}:{})})
  const result=new Promise((resolve,reject)=>{
   recorder.ondataavailable=e=>{if(e.data?.size){totalBytes+=e.data.size;if(totalBytes>multiVideoMaxBytes){stop(Error('Exportación superior al límite de memoria.'));return}chunks.push(e.data)}}
   recorder.onerror=()=>{stop(Error('No se pudo grabar el video.'));reject(failure)}
   recorder.onstop=()=>{if(failure){reject(failure);return}const blob=new Blob(chunks,{type:recorder.mimeType||'video/webm'});blob.size?resolve(blob):reject(Object.assign(Error('Grabación vacía.'),{code:'NEXORA_EMPTY_RECORDING'}))}
  })
  // Install a rejection handler before starting any asynchronous playback.
  result.catch(()=>{})
  // Prime the encoder with the initial composite before advancing any source.
  const paintInitial=()=>{if(stopping)return;try{
   drawMultiPhoto(ctx,videos,settings,false,{time:0,animated:true});drawVisualEffects(ctx,visualEffects,0,false);drawPhotoStickers(ctx,stickers,stickerImages)
   stream.getVideoTracks()[0]?.requestFrame?.()
  }catch(e){stop(e)}}
  signal?.addEventListener('abort',abort,{once:true});document.addEventListener('visibilitychange',hidden)
  try{
   // The audio source must play before some browsers emit the recorder start event.
   // Prime the picture, but never block source playback on that event.
   const started=new Promise(resolve=>{recorder.addEventListener('start',resolve,{once:true});primeTimeout=setTimeout(resolve,120)})
   recorder.start(250);paintInitial();if(!stopping)primeTimer=setInterval(paintInitial,50)
   if(!withAudio)await Promise.race([started,result.then(()=>{throw Error('Grabación finalizada antes de iniciar.')})])
  }catch(e){if(recorder.state==='inactive')throw e;stop(e);return await result}
  finally{clearInterval(primeTimer);clearTimeout(primeTimeout)}
  if(stopping)return await result
  timeout=setTimeout(()=>stop(Error('La grabación superó el tiempo permitido.')),Math.ceil(d*1000)+15000)
  try{await Promise.race([Promise.all(videos.map(v=>v.play())),new Promise((_,reject)=>playTimer=setTimeout(()=>reject(Error('No se pudo iniciar la reproducción.')),8000))])}catch(e){stop(e);return await result}
  if(signal?.aborted||document.hidden){stop(new DOMException('Cancelado','AbortError'));return await result}
  clearTimeout(playTimer)
  const start=performance.now();let lastFrame=-Infinity
  const tick=()=>{
   if(stopping)return
   try{
    const now=performance.now(),elapsed=(now-start)/1000
    if(elapsed<d&&now-lastFrame<1000/30-2){frame=requestAnimationFrame(tick);return}
    lastFrame=now
    if(videos.some(v=>v.error)){stop(Error('Un video dejó de estar disponible.'));return}
    syncMultiVideo(videos);drawMultiPhoto(ctx,videos,settings,false,{time:Math.min(d,elapsed),animated:true});drawVisualEffects(ctx,visualEffects,elapsed,false);drawPhotoStickers(ctx,stickers,stickerImages)
    stream.getVideoTracks()[0]?.requestFrame?.()
    onProgress(Math.min(1,elapsed/d))
    if(elapsed>=d){stop();return}
    frame=requestAnimationFrame(tick)
   }catch(e){stop(e)}
  }
  tick()
  return await result
 }finally{cancelAnimationFrame(frame);clearTimeout(timeout);clearTimeout(playTimer);clearInterval(primeTimer);clearTimeout(primeTimeout);signal?.removeEventListener('abort',abort);document.removeEventListener('visibilitychange',hidden);videos.forEach(v=>{v.pause();v.playbackRate=1});if(recorder?.state==='recording')recorder.stop();stream?.getTracks().forEach(t=>t.stop());await mixer?.close()}
}
export function multiVideoSize(template,quality=720){const height=quality===2160?720:videoQuality(quality),d=multiPhotoSize(template,height);return {width:Math.round(d.width/2)*2,height}}
