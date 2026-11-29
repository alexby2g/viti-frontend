export const deliveryStatus={draft:'Borrador privado',ready:'Disponible para revisar',approved:'Aprobada',revision:'Corrección solicitada',withdrawn:'Retirada'}
export const deliveryCap=20971520
export const deliveryLimit=value=>Number.isSafeInteger(value)&&value>0?Math.min(deliveryCap,value):deliveryCap
export function deliveryFileError(file,maxBytes){
 if(!file||!Number.isSafeInteger(file.size)||file.size<1||file.size>deliveryLimit(maxBytes))return 'Selecciona un archivo de hasta '+(deliveryLimit(maxBytes)/1048576)+' MiB.'
 if(!/\.(jpg|jpeg|png|webp|mp4|webm|mp3|wav|pdf)$/i.test(file.name))return 'Formato no admitido.'
 return ''
}
export function deliveryDownloadName(file){const ext=String(file?.name||'').split('.').at(-1).toLowerCase();return 'nexora-entrega-'+Number(file?.id)+'.'+(/^(jpg|jpeg|png|webp|mp4|webm|mp3|wav|pdf)$/.test(ext)?ext:'bin')}

const previewTypes=['image/jpeg','image/png','image/webp','video/mp4','video/webm']
export function deliveryPreviewType(item){
 return previewTypes.includes(item?.mime)&&Number.isSafeInteger(item?.bytes)&&item.bytes>0&&item.bytes<=deliveryCap?item.mime:null
}
// Never trust an arbitrary Content-Type returned by a network response.
// These checks are format gates, not malware scanning.
export function deliveryPreviewSignature(mime,bytes){
 if(!(bytes instanceof Uint8Array))return false
 const match=(offset,values)=>bytes.length>=offset+values.length&&values.every((v,i)=>bytes[offset+i]===v)
 if(mime==='image/jpeg')return match(0,[255,216,255])
 if(mime==='image/png')return match(0,[137,80,78,71,13,10,26,10])
 if(mime==='image/webp')return match(0,[82,73,70,70])&&match(8,[87,69,66,80])
 if(mime==='video/mp4')return match(4,[102,116,121,112])
 if(mime==='video/webm')return match(0,[26,69,223,163])
 return false
}

export function deliverySummary(files){
 const counts={draft:0,ready:0,approved:0,revision:0,withdrawn:0}
 for(const item of Array.isArray(files)?files:[])if(Object.hasOwn(counts,item?.status))counts[item.status]++
 return counts
}
export function deliveryActionAllowed(item,action,admin){
 if(!item||!Number.isSafeInteger(Number(item.id))||Number(item.id)<=0)return false
 if(admin)return action==='ready'?item.status==='draft':action==='withdrawn'&&['draft','ready','approved','revision'].includes(item.status)
 return ['approved','revision'].includes(action)&&item.status==='ready'
}
