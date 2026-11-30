// Quick montage sticker editing uses the same portable image layers as Video Lab.
import {cleanLayers,updateClipLook,clipOutputDuration,layerLimit,imageLayerLimit} from './sensacionesProject.js'
import {allGraphicAssets} from './nexoraGraphics.js'
export function canAddMontageSticker(clip){
 const layers=clip?.look?.layers||[]
 return !!clip&&layers.length<layerLimit&&layers.filter(l=>l.type==='image').length<imageLayerLimit
}
export function addMontageSticker(clips,clipId,{id,assetId,data}){
 const clip=clips.find(c=>c.id===clipId),asset=allGraphicAssets.find(a=>a.id===assetId)
 if(!clip||!asset||!canAddMontageSticker(clip))throw Error('No se puede añadir otro sticker al clip.')
 const layers=cleanLayers([...(clip.look?.layers||[]),{id,type:'image',name:asset.label,data,x:.5,y:.5,size:.3,rotation:0,opacity:1,start:0,end:Math.min(300,clipOutputDuration(clip))}])
 return updateClipLook(clips,clipId,{...clip.look,layers})
}
export function editMontageSticker(clips,clipId,id,patch){
 const clip=clips.find(c=>c.id===clipId),layers=clip?.look?.layers||[],layer=layers.find(l=>l.id===id&&l.type==='image')
 if(!layer)throw Error('Sticker no disponible.')
 // Existing keyframes override static transforms; do not silently discard them.
 if(layer.keyframes?.length)throw Error('Edita los fotogramas clave en Video Lab.')
 const safe={}
 for(const k of ['x','y','size','rotation','opacity','start','end','enter','exit','animationSeconds'])if(Object.hasOwn(patch,k))safe[k]=patch[k]
 if(Object.hasOwn(safe,'start')||Object.hasOwn(safe,'end')){
  const start=safe.start??layer.start,end=safe.end??layer.end,limit=Math.min(300,clipOutputDuration(clip))
  if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end>limit+.001||end<=start)throw Error('Intervalo del sticker inválido.')
 }
 return updateClipLook(clips,clipId,{...clip.look,layers:cleanLayers(layers.map(l=>l.id===id?{...l,...safe}:l))})
}
export function removeMontageSticker(clips,clipId,id){
 const clip=clips.find(c=>c.id===clipId),layers=clip?.look?.layers||[]
 if(!layers.some(l=>l.id===id&&l.type==='image'))throw Error('Sticker no disponible.')
 return updateClipLook(clips,clipId,{...clip.look,layers:layers.filter(l=>l.id!==id)})
}
export function reorderMontageSticker(clips,clipId,id,delta){
 const clip=clips.find(c=>c.id===clipId),layers=[...(clip?.look?.layers||[])],index=layers.findIndex(l=>l.id===id&&l.type==='image')
 if(index<0||![-1,1].includes(delta)||index+delta<0||index+delta>=layers.length)return clips
 const [layer]=layers.splice(index,1);layers.splice(index+delta,0,layer)
 return updateClipLook(clips,clipId,{...clip.look,layers})
}
