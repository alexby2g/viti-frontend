// Preview settings are independent of the full-resolution export.
export const previewModes=[
 {label:'Ligera',value:'light',maxSide:480,fps:20},
 {label:'Equilibrada',value:'balanced',maxSide:720,fps:25},
 {label:'Alta',value:'high',maxSide:960,fps:30}
]
export function previewProfile(mode){return previewModes.find(p=>p.value===mode)||previewModes[1]}
export function previewDimensions(width,height,mode){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error('Dimensiones de vista previa inválidas.')
 const scale=Math.min(1,previewProfile(mode).maxSide/Math.max(width,height))
 return [Math.max(2,Math.round(width*scale)),Math.max(2,Math.round(height*scale))]
}
export function previewFrameDue(now,last,mode){
 return Number.isFinite(now)&&(!Number.isFinite(last)||now<last||now-last>=1000/previewProfile(mode).fps-.5)
}
// Only schedule when playing. Explicit paused edits still draw through the existing watchers.
export function createPreviewLoop({active,draw,mode,request,cancel}){
 let frame=null,last=-Infinity,disposed=false
 function stop(){if(frame!==null)cancel(frame);frame=null;last=-Infinity}
 function tick(now){frame=null;if(disposed||!active()){stop();return}if(previewFrameDue(now,last,mode())){last=now;draw()}sync()}
 function sync(){if(disposed||!active()){stop();return}if(frame===null)frame=request(tick)}
 return {sync,stop,dispose(){disposed=true;stop()}}
}
