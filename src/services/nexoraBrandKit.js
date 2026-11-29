// Local creator brand profiles. No server data or public branding changes.
export const brandKitKey='nexora:brand-kits:v1'
export const brandKitLimit=8
export const brandLogoLimit=131072
const hex=(v,fallback)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:fallback
const text=(v,max)=>typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,max):''
export function brandDraft(){return {id:'',name:'',primary:'#ff681e',background:'#17171e',ink:'#ffffff',opening:'',closing:'',credit:'',logo:''}}
export function cleanBrandKit(raw){
 if(!raw||typeof raw.id!=='string'||!/^[-a-zA-Z0-9]{1,80}$/.test(raw.id)||!text(raw.name,40))throw new Error('Escribe el nombre de la marca.')
 const logo=raw.logo||''
 if(typeof logo!=='string'||logo.length>Math.ceil(brandLogoLimit/3)*4+22||(logo&&!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(logo)))throw new Error('Logotipo no válido o superior a 128 KiB.')
 return {id:raw.id,name:text(raw.name,40),primary:hex(raw.primary,'#ff681e'),background:hex(raw.background,'#17171e'),ink:hex(raw.ink,'#ffffff'),opening:text(raw.opening,80),closing:text(raw.closing,80),credit:text(raw.credit,100),logo}
}
export function cleanBrandKits(raw){
 if(!Array.isArray(raw))return []
 const seen=new Set(),out=[]
 for(const entry of raw.slice(0,brandKitLimit)){try{const kit=cleanBrandKit(entry);if(!seen.has(kit.id)){seen.add(kit.id);out.push(kit)}}catch{/* ignore invalid stored entries */}}
 return out
}
export function brandThumbnailSettings(kit){const k=cleanBrandKit(kit);return {brand:k.name,bg:k.background,accent:k.primary,ink:k.ink}}
export function brandTextLayers(kit,kind,duration,makeId){
 const k=cleanBrandKit(kit)
 if(!Number.isFinite(duration)||duration<.5||duration>300||typeof makeId!=='function'||!['intro','outro','label','credits'].includes(kind))throw new Error('Selecciona un video y una duración válida.')
 const end=kind==='intro'?Math.min(4,duration*.45):kind==='label'?Math.min(5,duration):duration
 const start=kind==='outro'||kind==='credits'?Math.max(0,end-Math.min(4,duration*.4)):0
 const common={type:'text',x:.5,rotation:0,opacity:1,start,end,enter:'fade',exit:'fade',animationSeconds:.35,keyframes:[],font:'sans-serif',background:false,bold:true,outline:true}
 const rows=kind==='intro'?[{text:k.opening||k.name,y:.45,size:.065,color:k.primary},{text:k.name,y:.57,size:.035,color:k.ink}]:kind==='outro'?[{text:k.closing||k.name,y:.5,size:.065,color:k.primary}]:kind==='label'?[{text:k.name,y:.78,size:.05,color:k.primary},{text:k.credit,y:.86,size:.032,color:k.ink}]:[{text:'CRÉDITOS',y:.42,size:.055,color:k.primary},{text:k.credit||k.name,y:.55,size:.04,color:k.ink}]
 return rows.filter(r=>r.text).map(r=>({...common,...r,id:makeId(),name:'Marca · '+kind}))
}
export function brandLogoFile(kit){
 const k=cleanBrandKit(kit);if(!k.logo)return null
 const bytes=Uint8Array.from(atob(k.logo.split(',')[1]),c=>c.charCodeAt(0))
 if(bytes.length>brandLogoLimit||bytes.length<8||![137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))throw new Error('Logotipo PNG inválido.')
 return new File([bytes],'nexora-marca-'+k.id+'.png',{type:'image/png'})
}
export async function prepareBrandLogo(file){
 if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size<=0||file.size>1048576)throw new Error('Selecciona un logotipo PNG, JPG o WebP de hasta 1 MiB.')
 const bitmap=await createImageBitmap(file)
 try{
  if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>4000000)throw new Error('Logotipo superior a 4 megapíxeles.')
  const canvas=document.createElement('canvas')
  for(const max of [512,384,256,192,128]){
   const scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height))
   canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
   if(blob&&blob.size<=brandLogoLimit)return canvas.toDataURL('image/png')
  }
  throw new Error('El logotipo no se pudo reducir a 128 KiB.')
 }finally{bitmap.close()}
}
