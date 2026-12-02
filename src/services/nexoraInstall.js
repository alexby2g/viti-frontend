import { ref, shallowRef } from 'vue'
const promptEvent=shallowRef(null)
const installed=ref(false)
const supported=ref(false)
let started=false
export function initNexoraInstall(){
 if(started||typeof window==='undefined')return
 started=true
 const media=window.matchMedia('(display-mode: standalone)')
 const sync=()=>{installed.value=media.matches||navigator.standalone===true}
 sync()
 media.addEventListener?.('change',sync)
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();promptEvent.value=event;supported.value=true})
 window.addEventListener('appinstalled',()=>{installed.value=true;promptEvent.value=null})
}
export function useNexoraInstall(){
 async function install(){
  const event=promptEvent.value
  if(!event)return false
  promptEvent.value=null
  try{await event.prompt();const choice=await event.userChoice;return choice?.outcome==='accepted'}catch{return false}
 }
 return {promptEvent,installed,supported,install}
}
