// Output-frame coordinates. Strokes are editable, bounded and replayable.
export const maskStrokeLimit=60
export const maskPointLimit=1200
const clamp=v=>Math.round(Math.max(0,Math.min(1,v))*10000)/10000
export function cleanPhotoMask(raw){
 if(!Array.isArray(raw))return []
 let remaining=maskPointLimit
 const result=[]
 for(const stroke of raw.slice(0,maskStrokeLimit)){
  if(!remaining)break
  if(!['erase','restore'].includes(stroke?.mode)||!Number.isFinite(stroke.size)||!Array.isArray(stroke.points))continue
  const points=stroke.points.filter(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)).slice(0,remaining).map(p=>p.map(clamp))
  if(!points.length)continue
  remaining-=points.length
  result.push({mode:stroke.mode,size:Math.max(.01,Math.min(.3,stroke.size)),points})
 }
 return result
}
export function photoMaskPixels(width,height,strokes){
 const max=768,scale=Math.min(1,max/Math.max(width,height))
 const canvas=document.createElement('canvas')
 canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale))
 const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d')
 for(const stroke of cleanPhotoMask(strokes)){
  ctx.strokeStyle=ctx.fillStyle=stroke.mode==='restore'?'#fff':'#000'
  ctx.lineWidth=stroke.size*Math.min(w,h);ctx.lineCap='round';ctx.lineJoin='round'
  ctx.beginPath();const [x,y]=stroke.points[0];ctx.moveTo(x*w,y*h)
  for(const [px,py] of stroke.points.slice(1))ctx.lineTo(px*w,py*h)
  if(stroke.points.length===1){ctx.arc(x*w,y*h,ctx.lineWidth/2,0,Math.PI*2);ctx.fill()}else ctx.stroke()
 }
 return {width:w,height:h,data:ctx.getImageData(0,0,w,h).data}
}
export function maskedAlpha(original,keyed,maskValue,maskOpacity){
 const alpha=maskOpacity/255
 return Math.round(keyed*(1-alpha)+original*(maskValue/255)*alpha)
}
