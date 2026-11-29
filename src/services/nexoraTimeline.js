// Local timeline thumbnail planning; original media never leaves the browser.
export function timelineFrames(clips,duration){
 if(!Array.isArray(clips)||clips.length>12||!Number.isFinite(duration)||duration<=0)return []
 return clips.map(c=>{
  if(!c||!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<0||c.end>duration+.02||c.end-c.start<.49)return []
  const end=Math.min(c.end,duration),length=end-c.start
  const fractions=length>=8?[.18,.5,.82]:length>=3?[.25,.75]:[.5]
  return fractions.map(f=>Math.max(0,Math.min(duration-.01,Math.round((c.start+length*f)*100)/100)))
 })
}
function waitMedia(video,event,signal,action){
 return new Promise((resolve,reject)=>{
  let timer
  const cleanup=()=>{clearTimeout(timer);video.removeEventListener(event,ok);video.removeEventListener('error',fail);signal?.removeEventListener('abort',abort)}
  const finish=(fn,value)=>{cleanup();fn(value)}
  const ok=()=>finish(resolve),fail=()=>finish(reject,new Error('No se pudo leer el video.')),abort=()=>finish(reject,new Error('Vista previa cancelada.'))
  if(signal?.aborted){abort();return}
  video.addEventListener(event,ok,{once:true});video.addEventListener('error',fail,{once:true});signal?.addEventListener('abort',abort,{once:true})
  timer=setTimeout(fail,5000)
  try{action()}catch(e){finish(reject,e)}
 })
}
export async function captureTimelineFrames(file,times,{signal,onFrame=()=>{}}={}){
 if(!file||!Array.isArray(times)||times.length>36||times.some(t=>!Number.isFinite(t)||t<0))throw new Error('Miniaturas inválidas.')
 if(signal?.aborted)return
 const video=document.createElement('video'),url=URL.createObjectURL(file)
 video.muted=true;video.playsInline=true;video.preload='auto'
 try{
  await waitMedia(video,'loadeddata',signal,()=>{video.src=url;video.load()})
  const canvas=document.createElement('canvas');canvas.width=112;canvas.height=64
  const ctx=canvas.getContext('2d');if(!ctx||!video.videoWidth||!video.videoHeight)throw new Error('Vista previa no disponible.')
  for(const time of [...new Set(times)]){
   if(signal?.aborted)return
   const target=Math.min(Math.max(0,video.duration-.01),time)
   if(Math.abs(video.currentTime-target)>.005)await waitMedia(video,'seeked',signal,()=>{video.currentTime=target})
   if(signal?.aborted)return
   const scale=Math.min(canvas.width/video.videoWidth,canvas.height/video.videoHeight)
   const w=video.videoWidth*scale,h=video.videoHeight*scale
   ctx.fillStyle='#111216';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(video,(canvas.width-w)/2,(canvas.height-h)/2,w,h)
   onFrame(time,canvas.toDataURL('image/jpeg',.65))
  }
 }finally{video.pause();video.removeAttribute('src');video.load();URL.revokeObjectURL(url)}
}

// Edit an existing queued fragment, never the original media or the draft selection.
export function editTimelineFragment(clips,index,operation,value,duration){
 if(!Array.isArray(clips)||!Number.isInteger(index)||!clips[index]||!Number.isFinite(duration)||duration<.5)throw new Error('Selecciona un fragmento válido.')
 const clip=clips[index],next=clips.map(c=>({...c}))
 if(operation==='range'){
  if(!value||typeof value.start!=='number'||typeof value.end!=='number'||!Number.isFinite(value.start)||!Number.isFinite(value.end))throw new Error('Tiempo inválido.')
  next[index]={...clip,start:Math.round(value.start*100)/100,end:Math.min(duration,Math.round(value.end*100)/100)}
 }else if(operation==='start'||operation==='end'){
  if(typeof value!=='number'||!Number.isFinite(value))throw new Error('Tiempo inválido.')
  const time=Math.round(value*100)/100
  next[index]={...clip,[operation]:time}
 }else if(operation==='split'){
  if(typeof value!=='number'||!Number.isFinite(value)||clips.length>=12)throw new Error('No se puede dividir este fragmento.')
  const time=Math.round(value*100)/100
  next.splice(index,1,{...clip,end:time},{...clip,start:time})
 }else if(operation==='duplicate'){
  if(clips.length>=12)throw new Error('Máximo 12 fragmentos.')
  next.splice(index+1,0,{...clip})
 }else if(operation==='remove'){
  if(clips.length<=1)throw new Error('Conserva al menos un fragmento.')
  next.splice(index,1)
 }else throw new Error('Acción desconocida.')
 if(next.some(c=>!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<0||c.end>duration||c.end-c.start<.5-1e-8))throw new Error('Cada fragmento debe durar al menos 0,5 segundos y estar dentro del video.')
 if(next.reduce((sum,c)=>sum+c.end-c.start,0)>300+1e-8)throw new Error('La secuencia no puede superar 300 segundos de origen.')
 return {clips:next,index:operation==='duplicate'?index+1:Math.min(index,next.length-1)}
}
