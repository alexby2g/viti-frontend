// Multi-photo adaptations of the pack's declarative slots. No CSS or scripts executed.
import {packColorFilter,scaleFilterRecipe,drawVisualEffects} from './sensacionesProject.js'
import {tryGpuVignette} from './nexoraGpuVignette.js'
export const multiPhotoTemplates=Object.freeze([
 {id:'polaroid-stack',label:'Polaroid Stack',aspect:'9:16',count:2,filter:'pack-vintage-76',effects:[{id:'grain',amount:.25},{id:'vignette',amount:.3}]},
 {id:'collage-4',label:'Collage 4',aspect:'1:1',count:4,filter:'pack-clean',effects:[{id:'grain',amount:.18}]},
 {id:'before-after',label:'Antes / Después',aspect:'1:1',count:2,filter:'normal',effects:[]}
].map(t=>Object.freeze({...t,effects:Object.freeze(t.effects.map(Object.freeze))})))
const bound=(v,min,max,d)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):d
export function cleanMultiPhotoSettings(raw={}){
 const template=multiPhotoTemplates.find(t=>t.id===raw.template)||multiPhotoTemplates[0]
 const text=(v,d)=>typeof v==='string'?v.trim().slice(0,60):d
 return {template:template.id,caption:text(raw.caption,'verano ‘76'),before:text(raw.before,'ANTES'),after:text(raw.after,'DESPUÉS'),split:bound(raw.split,.2,.8,.5),strength:bound(raw.strength,0,100,100),slots:Array.from({length:template.count},(_,i)=>{const s=raw.slots?.[i]||{};return {zoom:bound(s.zoom,1,3,1),x:bound(s.x,-1,1,0),y:bound(s.y,-1,1,0)}})}
}
export function multiPhotoSize(id,maxSide=2048){
 if(!Number.isInteger(maxSide)||maxSide<128||maxSide>4096)throw Error('Resolución no admitida.')
 const t=multiPhotoTemplates.find(t=>t.id===id)
 if(!t)throw Error('Plantilla desconocida.')
 return {width:t.aspect==='9:16'?Math.round(maxSide*9/16):maxSide,height:maxSide}
}
export function multiPhotoRects(raw={}){
 const s=cleanMultiPhotoSettings(raw)
 if(s.template==='polaroid-stack')return [{index:1,x:.34,y:.30,w:.52,h:.34,rotation:4,frame:'polaroid'},{index:0,x:.14,y:.08,w:.58,h:.38,rotation:-6,frame:'polaroid'}]
 if(s.template==='collage-4')return [0,1,2,3].map(index=>({index,x:index%2?.51:.03,y:index>1?.51:.03,w:.46,h:.46,rotation:0,frame:'rounded'}))
 return [{index:0,x:0,y:0,w:s.split,h:1,rotation:0,frame:'none'},{index:1,x:s.split,y:0,w:1-s.split,h:1,rotation:0,frame:'none'}]
}
export function multiPhotoCover(iw,ih,w,h,slot={}){
 if(![iw,ih,w,h].every(v=>Number.isFinite(v)&&v>0))throw Error('Dimensiones no válidas.')
 const scale=Math.max(w/iw,h/ih)*bound(slot.zoom,1,3,1),dw=iw*scale,dh=ih*scale
 return {x:(w-dw)/2+bound(slot.x,-1,1,0)*(dw-w)/2,y:(h-dh)/2+bound(slot.y,-1,1,0)*(dh-h)/2,width:dw,height:dh}
}
function rounded(ctx,x,y,w,h,r){
 ctx.beginPath()
 if(typeof ctx.roundRect==='function')ctx.roundRect(x,y,w,h,r)
 else ctx.rect(x,y,w,h)
}
export function drawMultiPhoto(ctx,images,raw={},placeholder=false,options={}){
 const s=cleanMultiPhotoSettings(raw),t=multiPhotoTemplates.find(t=>t.id===s.template),w=ctx.canvas.width,h=ctx.canvas.height,b=Math.min(w,h)
 let renderer='Canvas'
 if(!placeholder&&(!Array.isArray(images)||images.length<t.count||Array.from({length:t.count},(_,i)=>images[i]).some(i=>!i)))throw Error('Completa todas las fotografías antes de exportar.')
 ctx.save()
 try{
  ctx.globalAlpha=1;ctx.filter='none';ctx.globalCompositeOperation='source-over'
  ctx.fillStyle=s.template==='polaroid-stack'?'#e9deca':'#f3f1ec';ctx.fillRect(0,0,w,h)
  for(const r of multiPhotoRects(s)){
   const rw=r.w*w,rh=r.h*h,im=images?.[r.index],border=r.frame==='polaroid'?b*.018:0,bottom=r.frame==='polaroid'?b*.09:0
   const x=-rw/2+border,y=-rh/2+border,iw=rw-border*2,ih=rh-border-bottom
   ctx.save()
   try{
    ctx.translate((r.x+r.w/2)*w,(r.y+r.h/2)*h);ctx.rotate(r.rotation*Math.PI/180)
    if(r.frame==='polaroid'){ctx.shadowColor='#0005';ctx.shadowBlur=b*.025;ctx.shadowOffsetY=b*.015;ctx.fillStyle='#fdfaf2';ctx.fillRect(-rw/2,-rh/2,rw,rh);ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.shadowColor='transparent'}
    rounded(ctx,x,y,iw,ih,r.frame==='rounded'?b*.026:0);ctx.clip()
    if(im){const g=multiPhotoCover(im.videoWidth||im.width,im.videoHeight||im.height,iw,ih,s.slots[r.index]);ctx.filter='brightness(1)'+scaleFilterRecipe(packColorFilter(t.filter),s.strength);ctx.drawImage(im,x+g.x,y+g.y,g.width,g.height);ctx.filter='none'}
    else{ctx.fillStyle='#34343c';ctx.fillRect(x,y,iw,ih);ctx.font='600 '+Math.round(b*.035)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ddd';ctx.fillText('Foto '+(r.index+1),x+iw/2,y+ih/2,iw*.8)}
   }finally{ctx.restore()}
  }
  if(s.template==='polaroid-stack'){
   ctx.save();ctx.translate(w*.39,h*.075);ctx.rotate(-8*Math.PI/180);ctx.fillStyle='rgba(240,235,215,.85)';ctx.fillRect(-w*.11,-h*.025,w*.22,h*.05);ctx.restore()
   ctx.fillStyle='#5b4636';ctx.font='italic '+Math.round(b*.075)+'px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s.caption,w*.38,h*.77,w*.72)
  }
  if(s.template==='before-after'){
   ctx.fillStyle='#fff';ctx.fillRect(w*s.split-b*.005,0,b*.01,h)
   ctx.font='600 '+Math.round(b*.035)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
   for(const [label,x,span] of [[s.before,s.split/2,s.split],[s.after,(1+s.split)/2,1-s.split]]){
    if(!label)continue
    ctx.fillStyle='#0009';ctx.fillRect((x-span*.43)*w,h*.035,span*.86*w,b*.065);ctx.fillStyle='#fff';ctx.fillText(label,x*w,h*.035+b*.0325,span*.8*w)
   }
  }
  for(const effect of t.effects){const e={...effect,amount:effect.amount*s.strength/100};if(options.gpu&&e.id==='vignette'&&tryGpuVignette(ctx,e.amount))renderer='WebGL + Canvas';else drawVisualEffects(ctx,[e],options.time||0,!options.animated)}
 }finally{ctx.restore()}
 return {renderer}
}
