import {ref,onMounted,onBeforeUnmount} from 'vue'
import {soundAssets} from './nexoraAssets.js'
export const soundFavoriteKey='nexora:sound-favorites:v1'
const known=new Set(soundAssets.map(a=>a.id))
const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
export function cleanSoundFavorites(raw){return Array.isArray(raw)?[...new Set(raw.filter(id=>typeof id==='string'&&known.has(id)))].slice(0,known.size):[]}
export function browseSoundAssets(category='all',query='',favorites=[]){
 const q=normalize(query)
 return soundAssets.filter(a=>{
  const categoryMatch=category==='all'||(category==='favorites'?favorites.includes(a.id):(a.kind||'effect')===category)
  return categoryMatch&&normalize(a.label+' '+a.id).includes(q)
 })
}
export function useSoundFavorites(){
 const favorites=ref([]),storageWarning=ref(false)
 function refresh(){try{favorites.value=cleanSoundFavorites(JSON.parse(localStorage.getItem(soundFavoriteKey)||'[]'));storageWarning.value=false}catch{storageWarning.value=true}}
 function sync(e){if(!e.key||e.key===soundFavoriteKey)refresh()}
 function toggle(id){
  if(!known.has(id))return
  if(!storageWarning.value)refresh()
  favorites.value=favorites.value.includes(id)?favorites.value.filter(x=>x!==id):[...favorites.value,id]
  try{localStorage.setItem(soundFavoriteKey,JSON.stringify(favorites.value));storageWarning.value=false;window.dispatchEvent(new Event('nexora-sound-favorites-change'))}catch{storageWarning.value=true}
 }
 onMounted(()=>{refresh();window.addEventListener('storage',sync);window.addEventListener('nexora-sound-favorites-change',refresh)})
 onBeforeUnmount(()=>{window.removeEventListener('storage',sync);window.removeEventListener('nexora-sound-favorites-change',refresh)})
 return {favorites,storageWarning,toggle}
}
