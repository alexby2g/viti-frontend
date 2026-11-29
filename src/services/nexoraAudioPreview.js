// Approximate live audition on the edited output clock, without changing exports.
export function previewOutputTime(clips,sourceTime,speed,hint=null){
 if(!Array.isArray(clips)||!Number.isFinite(sourceTime)||!Number.isFinite(speed)||speed<=0)return null
 const inside=c=>c&&sourceTime>=c.start&&sourceTime<c.end
 const index=Number.isInteger(hint)&&inside(clips[hint])?hint:clips.findIndex(inside)
 if(index<0)return null
 const offset=clips.slice(0,index).reduce((sum,c)=>sum+c.end-c.start,0)
 return (offset+sourceTime-clips[index].start)/speed
}
export function previewTrackPosition(time,duration,loop=false){
 if(!Number.isFinite(time)||time<0||!Number.isFinite(duration)||duration<=0)return null
 return loop?time%duration:time<duration?time:null
}
export function createPreviewTrack(blob,onError=()=>{}){
 const media=document.createElement('audio'),url=URL.createObjectURL(blob)
 let wanted=false,pending=false,blocked=false,disposed=false
 media.preload='auto';media.volume=0;media.src=url
 function pause(){wanted=false;media.pause();media.volume=0}
 function fail(){if(disposed||blocked)return;blocked=true;pause();onError()}
 function sync(time,volume,loop=false){
  if(disposed||blocked)return
  if(time===null||media.error){pause();if(media.error)fail();return}
  if(media.readyState<2){pause();return}
  const target=previewTrackPosition(time,media.duration,loop)
  if(target===null){pause();return}
  wanted=true
  try{
   if(!media.seeking&&Math.abs(media.currentTime-target)>.16){media.currentTime=target}
   if(media.seeking){media.volume=0;return}
   media.volume=Math.max(0,Math.min(1,volume))
   if(media.paused&&!pending){
    pending=true
    Promise.resolve(media.play()).then(()=>{if(disposed||!wanted)media.pause()}).catch(e=>{if(wanted&&e?.name!=='AbortError')fail()}).finally(()=>{pending=false})
   }
  }catch{fail()}
 }
 return {sync,pause,retry(){blocked=false},dispose(){if(disposed)return;disposed=true;pause();media.removeAttribute('src');media.load();URL.revokeObjectURL(url)}}
}
