// Playback renditions are independent of export presets.
export const playbackHeights=Object.freeze([360,480,720,1080])
export function playbackQualities(raw){
 return playbackHeights.filter(h=>Array.isArray(raw)&&raw.includes(h))
}
export function playbackSource(original,quality,available){
 if(quality==='original')return original
 if(!playbackQualities(available).includes(quality))throw Error('Calidad no disponible.')
 const url=new URL(original,globalThis.location?.href||'https://nexora.invalid')
 if(!['http:','https:'].includes(url.protocol)||!/^\/api\/v1\/sensaciones\/media\/\d+\/file$/.test(url.pathname)||url.search||url.hash)throw Error('Origen multimedia inválido.')
 return original+'?quality='+quality
}
export function playbackQualityLabel(height){
 return height===720?'720p HD':height===1080?'1080p Full HD':height===2160?'2160p 4K':Number.isInteger(height)&&height>0?height+'p':'Original'
}
export function capturePlaybackState(video){
 return {time:Number.isFinite(video.currentTime)?video.currentTime:0,playing:!video.paused&&!video.ended,volume:video.volume,muted:video.muted,rate:video.playbackRate}
}
export function restorePlaybackState(video,state){
 video.volume=state.volume;video.muted=state.muted;video.playbackRate=state.rate
 if(Number.isFinite(video.duration)&&video.duration>0)video.currentTime=Math.max(0,Math.min(state.time,video.duration-.001))
}
export function loadPlaybackSource(video,src,signal){
 return new Promise((resolve,reject)=>{
  if(signal?.aborted){reject(new DOMException('Cancelado','AbortError'));return}
  let timer
  const cleanup=()=>{clearTimeout(timer);video.removeEventListener('loadedmetadata',ready);video.removeEventListener('error',fail);signal?.removeEventListener('abort',abort)}
  const ready=()=>{cleanup();resolve()}
  const fail=()=>{cleanup();reject(Error('No se pudo cargar la calidad seleccionada.'))}
  const abort=()=>{cleanup();reject(new DOMException('Cancelado','AbortError'))}
  video.addEventListener('loadedmetadata',ready,{once:true});video.addEventListener('error',fail,{once:true});signal?.addEventListener('abort',abort,{once:true})
  timer=setTimeout(fail,15000)
  try{video.pause();video.src=src;video.load()}catch{fail()}
 })
}
