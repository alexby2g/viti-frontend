// Local non-destructive photo editing, shared preview/export geometry.
import {packColorFilters,cleanFilterIntensity,scaleFilterRecipe,cleanVisualEffects,drawVisualEffects} from './sensacionesProject.js'
import {drawPhotoStickers} from './nexoraPhotoStickers.js'
import {cleanPhotoFinish,applyPhotoFinish} from './nexoraPhotoFinish.js'
import {applyCubeLut} from './nexoraCubeLut.js'
export const printPhotoSizes={'id-3x3':[354,354],'id-4x4':[472,472],'id-35x45':[413,531],'id-4x6':[472,709]}
export const photoFormats=[{label:'Original',value:'original'},{label:'Cuadrado 1:1',value:'square'},{label:'Vertical 4:5',value:'portrait'},{label:'Historia 9:16',value:'story'},{label:'Horizontal 16:9',value:'wide'},{label:'Carnet 3 × 3 cm · 300 ppp',value:'id-3x3'},{label:'Carnet 4 × 4 cm · 300 ppp',value:'id-4x4'},{label:'Carnet 3,5 × 4,5 cm · 300 ppp',value:'id-35x45'},{label:'Foto 4 × 6 cm · 300 ppp',value:'id-4x6'}]
export const photoLooks=[{label:'Natural',value:'natural',filter:''},{label:'Cine',value:'cinema',filter:' contrast(1.15) saturate(.82)'},{label:'Vintage',value:'vintage',filter:' sepia(.38) saturate(.82) contrast(.95)'},{label:'Blanco y negro',value:'mono',filter:' grayscale(1)'},{label:'Retrato cálido',value:'warm',filter:' sepia(.16) saturate(1.12)'},{label:'Color intenso',value:'vivid',filter:' saturate(1.35) contrast(1.1)'},...packColorFilters]
const bound=(v,min,max,d)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):d
export function photoSettings(raw={}){
 return {...cleanPhotoFinish(raw),format:photoFormats.some(p=>p.value===raw.format)?raw.format:'original',look:photoLooks.some(p=>p.value===raw.look)?raw.look:'natural',filterIntensity:cleanFilterIntensity(raw.filterIntensity),visualEffects:cleanVisualEffects(raw.visualEffects),rotation:[0,90,180,270].includes(raw.rotation)?raw.rotation:0,mirror:raw.mirror===true,zoom:bound(raw.zoom,1,3,1),panX:bound(raw.panX,-1,1,0),panY:bound(raw.panY,-1,1,0),brightness:bound(raw.brightness,.5,1.5,1),contrast:bound(raw.contrast,.5,1.5,1),saturation:bound(raw.saturation,0,2,1),hue:bound(raw.hue,-180,180,0)}
}
export function photoOutputSize(width,height,raw={},maxSide=4096){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||width*height>24000000||!Number.isFinite(maxSide)||maxSide<1||maxSide>4096)throw Error('Dimensiones de imagen no válidas.')
 const s=photoSettings(raw),turned=s.rotation===90||s.rotation===270
 const print=printPhotoSizes[s.format]
 if(print){const scale=Math.min(1,maxSide/Math.max(...print));return {width:Math.max(1,Math.round(print[0]*scale)),height:Math.max(1,Math.round(print[1]*scale))}}
 const w=turned?height:width,h=turned?width:height,ratio={square:1,portrait:4/5,story:9/16,wide:16/9}[s.format]||w/h
 const cw=Math.min(w,h*ratio),ch=cw/ratio,scale=Math.min(1,maxSide/Math.max(cw,ch))
 return {width:Math.max(1,Math.round(cw*scale)),height:Math.max(1,Math.round(ch*scale))}
}
export function photoGeometry(width,height,outWidth,outHeight,raw={}){
 const s=photoSettings(raw),turned=s.rotation===90||s.rotation===270,rw=turned?height:width,rh=turned?width:height
 const scale=Math.max(outWidth/rw,outHeight/rh)*s.zoom
 return {scale,x:outWidth/2+s.panX*Math.max(0,rw*scale-outWidth)/2,y:outHeight/2+s.panY*Math.max(0,rh*scale-outHeight)/2}
}
export function drawPhoto(ctx,image,raw={},original=false,stickers=[],stickerImages=null,backgroundImage=null,colorLab=null){
 const s=original?photoSettings():photoSettings(raw),w=ctx.canvas.width,h=ctx.canvas.height,g=photoGeometry(image.width,image.height,w,h,s)
 ctx.save();try{ctx.clearRect(0,0,w,h);ctx.translate(g.x,g.y);ctx.rotate(s.rotation*Math.PI/180);ctx.scale(s.mirror?-1:1,1);ctx.filter='brightness('+s.brightness+') contrast('+s.contrast+') saturate('+s.saturation+') hue-rotate('+s.hue+'deg)'+scaleFilterRecipe(photoLooks.find(p=>p.value===s.look).filter,s.filterIntensity);ctx.drawImage(image,-image.width*g.scale/2,-image.height*g.scale/2,image.width*g.scale,image.height*g.scale)}finally{ctx.restore()}
 if(!original){applyPhotoFinish(ctx,s);
 if(colorLab?.lut&&Number.isFinite(colorLab.intensity)&&colorLab.intensity>0){const frame=ctx.getImageData(0,0,w,h);applyCubeLut(frame.data,colorLab.lut,colorLab.intensity);ctx.putImageData(frame,0,0)}
 drawVisualEffects(ctx,s.visualEffects,0,true);
 if(backgroundImage||s.backgroundColor!=='transparent'){ctx.save();try{ctx.globalCompositeOperation='destination-over';if(backgroundImage){const scale=Math.max(w/backgroundImage.width,h/backgroundImage.height);ctx.drawImage(backgroundImage,(w-backgroundImage.width*scale)/2,(h-backgroundImage.height*scale)/2,backgroundImage.width*scale,backgroundImage.height*scale)}if(s.backgroundColor!=='transparent'){ctx.fillStyle=s.backgroundColor;ctx.fillRect(0,0,w,h)}}finally{ctx.restore()}}
 drawPhotoStickers(ctx,stickers,stickerImages)}
}
