// Bounded, local photo stickers. Geometry is relative to the final photo canvas.
import {allGraphicAssets} from './nexoraGraphics.js'
export const photoStickerLimit=8
const assets=new Set(allGraphicAssets.map(a=>a.id))
const bound=(v,min,max,fallback)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback
export function cleanPhotoStickers(raw){
 if(!Array.isArray(raw))return []
 const seen=new Set(),out=[]
 for(const s of raw.slice(0,photoStickerLimit)){
  if(!s||typeof s.id!=='string'||!/^[-a-zA-Z0-9]{1,80}$/.test(s.id)||seen.has(s.id)||!assets.has(s.assetId))continue
  seen.add(s.id)
  out.push({id:s.id,assetId:s.assetId,color:typeof s.color==='string'&&/^#[a-f0-9]{6}$/i.test(s.color)?s.color:'#ff681e',x:bound(s.x,0,1,.5),y:bound(s.y,0,1,.5),size:bound(s.size,.03,1.5,.3),rotation:bound(s.rotation,-180,180,0),opacity:bound(s.opacity,0,1,1)})
 }
 return out
}
export function photoStickerGeometry(sticker,image,width,height){
 const scale=Math.min(width,height)*sticker.size/Math.max(image.width,image.height)
 return {x:width*sticker.x,y:height*sticker.y,width:image.width*scale,height:image.height*scale}
}
export function drawPhotoStickers(ctx,raw,images){
 const stickers=cleanPhotoStickers(raw)
 if(!stickers.length)return
 const w=ctx.canvas.width,h=ctx.canvas.height
 for(const s of stickers){
  const img=images?.get(s.id)
  if(!img||!Number.isFinite(img.width)||!Number.isFinite(img.height)||img.width<=0||img.height<=0)throw Error('Falta preparar un sticker de la fotografía.')
  const g=photoStickerGeometry(s,img,w,h)
  ctx.save()
  try{
   ctx.filter='none';ctx.globalCompositeOperation='source-over';ctx.globalAlpha=s.opacity
   ctx.translate(g.x,g.y);ctx.rotate(s.rotation*Math.PI/180)
   ctx.drawImage(img,-g.width/2,-g.height/2,g.width,g.height)
  }finally{ctx.restore()}
 }
}
export function movePhotoSticker(raw,id,delta){
 const list=cleanPhotoStickers(raw),index=list.findIndex(s=>s.id===id)
 if(index<0||![-1,1].includes(delta)||index+delta<0||index+delta>=list.length)return list
 const [item]=list.splice(index,1);list.splice(index+delta,0,item);return list
}

export function photoStickerHitTest(raw,images,width,height,x,y){
 if(![width,height,x,y].every(Number.isFinite)||width<=0||height<=0)return null
 const stickers=cleanPhotoStickers(raw)
 for(let i=stickers.length-1;i>=0;i--){
  const s=stickers[i],img=images?.get(s.id)
  if(!img||!Number.isFinite(img.width)||!Number.isFinite(img.height)||img.width<=0||img.height<=0)continue
  const g=photoStickerGeometry(s,img,width,height),dx=x*width-g.x,dy=y*height-g.y,angle=s.rotation*Math.PI/180
  const localX=dx*Math.cos(angle)+dy*Math.sin(angle),localY=-dx*Math.sin(angle)+dy*Math.cos(angle)
  if(Math.abs(localX)<=g.width/2&&Math.abs(localY)<=g.height/2)return s.id
 }
 return null
}
