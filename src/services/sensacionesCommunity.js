// Proposal preparation only. This module never uploads or publishes media.
export const communityKinds=[{label:'Fotografía',value:'photo'},{label:'Video',value:'video'},{label:'Diseño o edición',value:'design'}]
const clean=(value,max)=>typeof value==='string'?value.trim().slice(0,max):''
export function validateProposal(raw={}){
 const author=clean(raw.author,80),title=clean(raw.title,120),description=clean(raw.description,600),kind=communityKinds.find(k=>k.value===raw.kind)
 if(!author)return 'Escribe tu nombre artístico o nombre de autor.'
 if(!title)return 'Escribe el título del trabajo.'
 if(!kind)return 'Selecciona el tipo de producción.'
 if(!description)return 'Describe brevemente tu trabajo.'
 if(raw.rights!==true)return 'Confirma que tienes los derechos y autorizaciones necesarios.'
 if(raw.review!==true)return 'Confirma que comprendes que el estudio revisará la propuesta antes de publicar.'
 return ''
}
export function proposalMessage(raw){
 const error=validateProposal(raw);if(error)throw new Error(error)
 const kind=communityKinds.find(k=>k.value===raw.kind)
 return ['Hola, Nexora Studio. Quiero presentar una propuesta para la Comunidad Creativa.','Autor: '+clean(raw.author,80),'Trabajo: '+clean(raw.title,120),'Tipo: '+kind.label,'Descripción: '+clean(raw.description,600),'Confirmo que cuento con los derechos y autorizaciones necesarios. Comprendo que el estudio debe revisar y autorizar la publicación.','¿Cómo puedo enviar mi material para revisión?'].join('\n\n')
}
export function communityWhatsApp(number,raw){
 const phone=typeof number==='string'||typeof number==='number'?String(number):''
 if(!/^\d{7,15}$/.test(phone))return null
 return 'https://wa.me/'+phone+'?text='+encodeURIComponent(proposalMessage(raw))
}

export function communityAssetUrl(asset,apiBase='/api/v1'){
  if(!asset||!['photo','video'].includes(asset.kind)||!Number.isSafeInteger(Number(asset.id))||Number(asset.id)<=0)return undefined
  const expected='/api/v1/sensaciones/community/assets/'+Number(asset.id)+'/file'
  if(asset.url!==expected)return undefined
  return String(apiBase).replace(/\/api\/v1\/?$/,'')+expected
}

export function creatorUploadLimit(kind,cloud){
  if(cloud?.enabled!==true)return 3145728
  const limit=kind==='video'?cloud.video_bytes:cloud.photo_bytes
  return Number.isSafeInteger(limit)&&limit>=3145728?Math.min(limit,kind==='video'?104857600:15728640):3145728
}
export function creatorUploadError(file,kind,cloud){
  if(!file)return 'Selecciona un archivo.'
  const limit=creatorUploadLimit(kind,cloud)
  if(!Number.isSafeInteger(file.size)||file.size<=0||file.size>limit)return 'El archivo debe tener entre 1 byte y '+(limit/1048576)+' MiB.'
  const photo=['image/jpeg','image/png','image/webp'].includes(file.type),video=['video/mp4','video/webm'].includes(file.type)
  if(!photo&&!video)return 'Formato no admitido.'
  if((kind==='photo'||kind==='design')&&photo||kind==='video'&&video)return ''
  return 'El archivo no coincide con el tipo de propuesta.'
}

export function creatorCloudReservation(raw,file,now=Date.now()){
  if(!raw||!file||typeof raw.id!=='string'||! /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(raw.id))return null
  const expires=Date.parse(raw.expires_at)
  if(!Number.isFinite(expires)||expires<=now)return null
  if(!Number.isSafeInteger(file.size)||file.size<=3145728||typeof file.type!=='string')return null
  return {id:raw.id,expires,mime:file.type,bytes:file.size}
}
export function creatorCloudRetryError(reservation,file,now=Date.now()){
  if(!reservation)return ''
  if(reservation.expires<=now)return 'La reserva venció. Cierra el diálogo y vuelve a abrirlo para iniciar una nueva carga.'
  if(!file||file.size!==reservation.bytes||file.type!==reservation.mime)return 'Selecciona el mismo archivo (tamaño y formato de la reserva).'
  return ''
}
