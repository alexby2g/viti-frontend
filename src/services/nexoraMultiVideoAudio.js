// Local track mixer: bounded gains, detached export elements, no microphone.
export function multiVideoGains(raw,count){
 const n=Number.isInteger(count)?Math.max(0,Math.min(4,count)):0
 const values=Array.from({length:n},(_,i)=>typeof raw?.[i]==='number'&&Number.isFinite(raw[i])?Math.max(0,Math.min(1,raw[i])):0)
 const divisor=Math.max(1,values.reduce((a,b)=>a+b,0))
 return values.map(v=>v/divisor)
}
export function multiVideoSyncRate(actual,target){
 if(!Number.isFinite(actual)||!Number.isFinite(target))return 1
 const drift=target-actual
 return Math.abs(drift)<.06?1:Math.max(.95,Math.min(1.05,1+drift*.25))
}
export function syncMultiVideo(videos){
 const master=videos[0];if(!master||!Number.isFinite(master.currentTime))return
 for(const v of videos.slice(1))if(!v.paused&&!v.seeking&&!v.ended)v.playbackRate=multiVideoSyncRate(v.currentTime,master.currentTime)
}
function loadClone(original,signal){
 const v=document.createElement('video')
 v.playsInline=true;v.preload='auto';v.muted=true
 return new Promise((resolve,reject)=>{
  let timer
  const dispose=()=>{v.pause();v.removeAttribute('src');v.load()}
  const finish=e=>{clearTimeout(timer);v.onloadeddata=null;v.onerror=null;signal?.removeEventListener('abort',abort);if(e){dispose();reject(e)}else resolve(v)}
  const abort=()=>finish(new DOMException('Cancelado','AbortError'))
  if(signal?.aborted){abort();return}
  v.onloadeddata=()=>finish();v.onerror=()=>finish(Error('No se pudo preparar audio del video.'));signal?.addEventListener('abort',abort,{once:true})
  timer=setTimeout(()=>finish(Error('No se pudo preparar la pista a tiempo.')),10000)
  v.src=original.currentSrc||original.src
 })
}
export async function createMultiVideoMixer(originals,gains,signal){
 const Ctx=globalThis.AudioContext||globalThis.webkitAudioContext
 if(!Ctx)throw Error('Web Audio no está disponible. Exporta sin audio.')
 const ctx=new Ctx(),videos=[],nodes=[]
 let dest,closed=false,resumeTimer
 const close=async()=>{if(closed)return;closed=true;clearTimeout(resumeTimer);videos.forEach(v=>{v.pause();v.removeAttribute('src');v.load()});nodes.forEach(n=>n.disconnect());dest?.stream.getTracks().forEach(t=>t.stop());if(ctx.state!=='closed')await ctx.close().catch(()=>{})}
 try{
  await Promise.race([ctx.resume(),new Promise((_,reject)=>resumeTimer=setTimeout(()=>reject(Error('No se pudo activar el motor de audio.')),5000))]);clearTimeout(resumeTimer)
  if(ctx.state!=='running')throw Error('No se pudo activar el motor de audio.')
  dest=ctx.createMediaStreamDestination()
  for(let i=0;i<originals.length;i++){
   const v=await loadClone(originals[i],signal);videos.push(v)
   const source=ctx.createMediaElementSource(v),gain=ctx.createGain();nodes.push(source,gain)
   gain.gain.value=gains[i];source.connect(gain);gain.connect(dest)
   // Route solely to the recording destination, not the speakers.
   v.muted=false;v.volume=1
  }
  return {videos,tracks:dest.stream.getAudioTracks(),close}
 }catch(e){await close();throw e}
}
