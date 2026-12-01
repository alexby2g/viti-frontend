import {ref,onMounted,onBeforeUnmount} from 'vue'
import {productionPresets,findProductionPresets} from './sensacionesProject.js'
export const productionFavoriteKey='nexora:production-favorites:v1'
const known=new Set(productionPresets.map(p=>p.id))
export function cleanProductionFavorites(raw){return Array.isArray(raw)?[...new Set(raw.filter(id=>typeof id==='string'&&known.has(id)))].slice(0,known.size):[]}
export function browseProductionPresets(category='all',query='',favorites=[]){
 const list=findProductionPresets(category==='favorites'?'all':category,query)
 return category==='favorites'?list.filter(p=>favorites.includes(p.id)):list
}
export function useProductionFavorites(){
 const favorites=ref([]),storageWarning=ref(false)
 function refresh(){try{favorites.value=cleanProductionFavorites(JSON.parse(localStorage.getItem(productionFavoriteKey)||'[]'));storageWarning.value=false}catch{storageWarning.value=true}}
 function sync(e){if(!e.key||e.key===productionFavoriteKey)refresh()}
 function toggle(id){
  if(!known.has(id))return
  if(!storageWarning.value)refresh()
  favorites.value=favorites.value.includes(id)?favorites.value.filter(x=>x!==id):[...favorites.value,id]
  try{localStorage.setItem(productionFavoriteKey,JSON.stringify(favorites.value));storageWarning.value=false;window.dispatchEvent(new Event('nexora-production-favorites-change'))}catch{storageWarning.value=true}
 }
 onMounted(()=>{refresh();window.addEventListener('storage',sync);window.addEventListener('nexora-production-favorites-change',refresh)})
 onBeforeUnmount(()=>{window.removeEventListener('storage',sync);window.removeEventListener('nexora-production-favorites-change',refresh)})
 return {favorites,storageWarning,toggle}
}
