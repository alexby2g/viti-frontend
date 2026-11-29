export const deliveryStatus={draft:'Borrador privado',ready:'Disponible para revisar',approved:'Aprobada',revision:'Corrección solicitada',withdrawn:'Retirada'}
export const deliveryCap=20971520
export const deliveryLimit=value=>Number.isSafeInteger(value)&&value>0?Math.min(deliveryCap,value):deliveryCap
export function deliveryFileError(file,maxBytes){
 if(!file||!Number.isSafeInteger(file.size)||file.size<1||file.size>deliveryLimit(maxBytes))return 'Selecciona un archivo de hasta '+(deliveryLimit(maxBytes)/1048576)+' MiB.'
 if(!/\.(jpg|jpeg|png|webp|mp4|webm|mp3|wav|pdf)$/i.test(file.name))return 'Formato no admitido.'
 return ''
}
export function deliveryDownloadName(file){const ext=String(file?.name||'').split('.').at(-1).toLowerCase();return 'nexora-entrega-'+Number(file?.id)+'.'+(/^(jpg|jpeg|png|webp|mp4|webm|mp3|wav|pdf)$/.test(ext)?ext:'bin')}
