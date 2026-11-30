import {ref,onMounted,onBeforeUnmount} from 'vue'
import {allGraphicAssets,findGraphicAssets} from './nexoraGraphics.js'
export const stickerPreferenceKey='nexora:sticker-library:v1'
const known=new Set(allGraphicAssets.map(a=>a.id))
export function cleanStickerFavorites(raw){return Array.isArray(raw)?[...new Set(raw.filter(id=>typeof id==='string'&&known.has(id)))].slice(0,known.size):[]}
export function browseStickers(category,query,favorites){const all=findGraphicAssets(category==='favorites'?'all':category,query);return category==='favorites'?all.filter(a=>favorites.includes(a.id)):all}
export function useStickerFavorites(){
 const favorites=ref([]),storageWarning=ref(false)
 function refresh(){try{favorites.value=cleanStickerFavorites(JSON.parse(localStorage.getItem(stickerPreferenceKey)||'[]'));storageWarning.value=false}catch{storageWarning.value=true}}
 function sync(e){if(!e.key||e.key===stickerPreferenceKey)refresh()}
 function toggle(id){
  if(!known.has(id))return
  if(!storageWarning.value)refresh()
  favorites.value=favorites.value.includes(id)?favorites.value.filter(x=>x!==id):[...favorites.value,id]
  try{localStorage.setItem(stickerPreferenceKey,JSON.stringify(favorites.value));storageWarning.value=false;window.dispatchEvent(new Event('nexora-sticker-favorites-change'))}catch{storageWarning.value=true}
 }
 onMounted(()=>{refresh();window.addEventListener('storage',sync);window.addEventListener('nexora-sticker-favorites-change',refresh)})
 onBeforeUnmount(()=>{window.removeEventListener('storage',sync);window.removeEventListener('nexora-sticker-favorites-change',refresh)})
 return {favorites,storageWarning,toggle}
}
