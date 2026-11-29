import {api,initCsrf} from '../boot/axios'
const root='/sensaciones/customers'
let token=''
export const customerToken=()=>token
export function setCustomerToken(value){token=typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)?value:''}
export async function customerRequest(method,path,data,params){
  if(method!=='get')await initCsrf()
  return api.request({method,url:root+path,data,params,headers:token?{'X-Nexora-Customer-Token':token}:undefined})
}
export const kinds=[{label:'Fotografía',value:'photo'},{label:'Video',value:'video'},{label:'Diseño',value:'design'},{label:'Otro',value:'other'}]
export const statuses={pending:'Pendiente de aprobación',approved:'Aprobado',suspended:'Suspendido',open:'Abierta',closed:'Cerrada'}
export const kindLabel=value=>kinds.find(k=>k.value===value)?.label||value
