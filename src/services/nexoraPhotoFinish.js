import {cleanPhotoMask,photoMaskPixels,maskedAlpha} from './nexoraPhotoMask.js'
// Non-destructive local finishing. Color-key is for a fairly uniform backdrop, not AI segmentation.
const bound=(value,min,max,fallback)=>Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback
const color=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value.toLowerCase():'#00ff00'
export function cleanPhotoFinish(raw={}){
 return {mask:cleanPhotoMask(raw.mask),backgroundColor:raw.backgroundColor==='transparent'||!raw.backgroundColor?'transparent':color(raw.backgroundColor),keyEnabled:raw.keyEnabled===true,keyColor:color(raw.keyColor),keyTolerance:bound(raw.keyTolerance,0,100,24),keyFeather:bound(raw.keyFeather,0,100,12),warmth:bound(raw.warmth,-100,100,0),shadows:bound(raw.shadows,-100,100,0),highlights:bound(raw.highlights,-100,100,0)}
}
const clamp=v=>Math.min(255,Math.max(0,v))
export function finishPhotoPixels(pixels,raw={},mask=null,width=0,height=0){
 const s=cleanPhotoFinish(raw)
 const key=Number.parseInt(s.keyColor.slice(1),16),kr=(key>>16)&255,kg=(key>>8)&255,kb=key&255
 const tolerance=s.keyTolerance*441.673/100,feather=s.keyFeather*441.673/100
 for(let i=0;i<pixels.length;i+=4){
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
  const originalAlpha=pixels[i+3]
  if(originalAlpha===0)continue
  if(s.keyEnabled){
   const distance=Math.sqrt((r-kr)**2+(g-kg)**2+(b-kb)**2)
   const factor=distance<=tolerance?0:feather>0?Math.min(1,(distance-tolerance)/feather):1
   pixels[i+3]=Math.round(pixels[i+3]*factor)
  }
  if(mask&&width&&height){
   const p=i/4,x=p%width,y=Math.floor(p/width),j=(Math.min(mask.height-1,Math.floor(y*mask.height/height))*mask.width+Math.min(mask.width-1,Math.floor(x*mask.width/width)))*4
   pixels[i+3]=maskedAlpha(originalAlpha,pixels[i+3],mask.data[j],mask.data[j+3])
  }
  if(s.warmth||s.shadows||s.highlights){
   const l=(r*.2126+g*.7152+b*.0722)/255
   const delta=55*(s.shadows/100*(1-l)**2+s.highlights/100*l**2)
   const temperature=s.warmth*.38
   pixels[i]=clamp(r+delta+temperature)
   pixels[i+1]=clamp(g+delta)
   pixels[i+2]=clamp(b+delta-temperature)
  }
 }
 return pixels
}
export function applyPhotoFinish(ctx,raw={}){
 const s=cleanPhotoFinish(raw)
 if(!s.keyEnabled&&!s.warmth&&!s.shadows&&!s.highlights&&!s.mask.length)return
 const frame=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height)
 const mask=s.mask.length?photoMaskPixels(ctx.canvas.width,ctx.canvas.height,s.mask):null
 finishPhotoPixels(frame.data,s,mask,ctx.canvas.width,ctx.canvas.height)
 ctx.putImageData(frame,0,0)
}
