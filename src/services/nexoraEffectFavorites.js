import {ref,onMounted,onBeforeUnmount} from 'vue'
import {visualEffectCatalog} from './sensacionesProject.js'

export const visualEffectFavoriteKey='nexora:visual-effect-favorites:v1'
const known=new Set(visualEffectCatalog.map(effect=>effect.id))

export function cleanVisualEffectFavorites(raw){
 return Array.isArray(raw)
  ? [...new Set(raw.filter(id=>typeof id==='string'&&known.has(id)))].slice(0,known.size)
  : []
}

export function browseVisualEffects(category='all',photo=false,favorites=[]){
 const saved=new Set(cleanVisualEffectFavorites(favorites))
 return visualEffectCatalog.filter(effect=>
  (!photo||effect.texture)&&(category!=='favorites'||saved.has(effect.id))
 )
}

export function useVisualEffectFavorites(){
 const favorites=ref([]),storageWarning=ref(false)
 function refresh(){
  try{
   favorites.value=cleanVisualEffectFavorites(JSON.parse(localStorage.getItem(visualEffectFavoriteKey)||'[]'))
   storageWarning.value=false
  }catch{storageWarning.value=true}
 }
 function sync(event){
  if(!event.key||event.key===visualEffectFavoriteKey)refresh()
 }
 function toggle(id){
  if(!known.has(id))return
  if(!storageWarning.value)refresh()
  favorites.value=favorites.value.includes(id)
   ? favorites.value.filter(value=>value!==id)
   : [...favorites.value,id]
  try{
   localStorage.setItem(visualEffectFavoriteKey,JSON.stringify(favorites.value))
   storageWarning.value=false
   window.dispatchEvent(new Event('nexora-visual-effect-favorites-change'))
  }catch{storageWarning.value=true}
 }
 onMounted(()=>{
  refresh()
  window.addEventListener('storage',sync)
  window.addEventListener('nexora-visual-effect-favorites-change',refresh)
 })
 onBeforeUnmount(()=>{
  window.removeEventListener('storage',sync)
  window.removeEventListener('nexora-visual-effect-favorites-change',refresh)
 })
 return {favorites,storageWarning,toggle}
}
