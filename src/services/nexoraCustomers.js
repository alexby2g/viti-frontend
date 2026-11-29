import {api,initCsrf} from '../boot/axios'
const root='/sensaciones/customers'
let token=''
export const customerToken=()=>token
export function setCustomerToken(value){token=typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)?value:''}
export async function customerRequest(method,path,data,params,options={}){
  if(method!=='get')await initCsrf()
  return api.request({method,url:root+path,data,params,...options,headers:token?{'X-Nexora-Customer-Token':token}:undefined})
}
export const kinds=[{label:'Fotografía',value:'photo'},{label:'Video',value:'video'},{label:'Diseño',value:'design'},{label:'Otro',value:'other'}]
export const statuses={pending:'Pendiente de aprobación',approved:'Aprobado',suspended:'Suspendido',open:'Abierta',closed:'Cerrada'}
export const kindLabel=value=>kinds.find(k=>k.value===value)?.label||value

export function customerFileLimit(value){return Number.isSafeInteger(value)&&value>=3145728?Math.min(value,104857600):3145728}
export function customerFileError(file,serverLimit){
  const limit=customerFileLimit(serverLimit)
  if(!file||!Number.isSafeInteger(file.size)||file.size<1||file.size>limit)return 'Selecciona un archivo de hasta '+(limit/1048576)+' MiB.'
  if(!/\.(jpe?g|png|webp|mp4|webm|mov|mp3|m4a|wav|ogg|aac|pdf)$/i.test(file.name))return 'Formato no admitido.'
  return ''
}
