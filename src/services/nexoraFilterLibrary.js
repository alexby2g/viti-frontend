// Local filter preferences contain only validated catalog identifiers, never media.
import {creativeFilters,findCreativeFilters} from './sensacionesProject.js'
import {photoLooks} from './nexoraPhoto.js'
export const filterLibraryKey='nexora:filter-library:v1'
export const recentFilterLimit=12
export const filterCategories=[
 {label:'Todos',value:'all'},{label:'Favoritos',value:'favorites'},{label:'Recientes',value:'recent'},
 {label:'Natural',value:'natural'},{label:'Vintage',value:'vintage'},{label:'Analógico',value:'analog'},
 {label:'Cine',value:'cine'},{label:'Neón',value:'neon'},{label:'Blanco y negro',value:'bn'},
 {label:'Retratos',value:'portrait'},{label:'Moderno',value:'moderno'},{label:'Gaming',value:'gaming'},
 {label:'Redes sociales',value:'social'},{label:'Glitch',value:'glitch'}, {label:'Película',value:'pelicula'},{label:'Tendencias',value:'tendencias'},{label:'Temáticos',value:'tematicos'}
]
const extraCategories={
 normal:['natural'],natural:['natural'],cinema:['cine'],warm:['portrait'],mono:['bn'],vivid:['moderno'],
 vintage:['vintage','analog'],vhs:['vintage','analog','glitch'],glitch:['glitch','gaming'],
 vignette:['cine'],lightleak:['cine','analog'],dream:['portrait'],super8:['vintage','analog'],
 disposable:['vintage','analog'],camcorder:['vintage','analog'],filmmono:['bn','analog'],
 filmwarm:['vintage','analog'],instant:['vintage','analog'],
 'pack-vhs-1987':['analog'],'pack-super-8':['analog'],'pack-kodachrome':['analog'],
 'pack-film-faded':['analog'],'pack-polaroid':['analog'],'pack-fifties':['analog'],
 'pack-dreamy-pastel':['portrait'],'pack-airy':['portrait'],'pack-gingham':['portrait'],
 'pack-cyberpunk':['gaming'],'pack-glitch-rgb':['gaming'],'pack-neon-glow':['gaming'],
 'pack-synthwave':['gaming'],'pack-promo-pop':['social']
}
export function libraryFilterKey(scope,value){
 if(scope!=='photo'&&scope!=='video')return null
 const catalog=scope==='photo'?photoLooks:creativeFilters
 if(!catalog.some(p=>p.value===value))return null
 // Shared pack recipes have the same key; older photo and video looks can differ.
 return value.startsWith('pack-')?value:scope+':'+value
}
const knownKeys=new Set([...creativeFilters.map(p=>libraryFilterKey('video',p.value)),...photoLooks.map(p=>libraryFilterKey('photo',p.value))])
function validList(raw,limit){
 if(!Array.isArray(raw))return []
 return [...new Set(raw.filter(k=>typeof k==='string'&&knownKeys.has(k)))].slice(0,limit)
}
export function cleanFilterLibrary(raw){
 return {favorites:validList(raw?.favorites,knownKeys.size),recent:validList(raw?.recent,recentFilterLimit)}
}
export function readFilterLibrary(text){
 if(typeof text!=='string'||text.length>16000)return cleanFilterLibrary()
 try{return cleanFilterLibrary(JSON.parse(text))}catch{return cleanFilterLibrary()}
}
export function updateFilterLibrary(raw,scope,value,action){
 const next=cleanFilterLibrary(raw),key=libraryFilterKey(scope,value)
 if(!key)return next
 if(action==='favorite')next.favorites=next.favorites.includes(key)?next.favorites.filter(k=>k!==key):[key,...next.favorites]
 if(action==='recent')next.recent=[key,...next.recent.filter(k=>k!==key)].slice(0,recentFilterLimit)
 return next
}
export function browseFilterLibrary(options,scope,raw,category='all',query=''){
 const prefs=cleanFilterLibrary(raw)
 const decorated=options.map(p=>({...p,categories:[...new Set([...(p.categories||[]),...(extraCategories[p.value]||[])])]}))
 const visible=findCreativeFilters(decorated,query)
 if(category==='favorites'||category==='recent'){
  const order=prefs[category],byKey=new Map(visible.map(p=>[libraryFilterKey(scope,p.value),p]))
  return order.map(k=>byKey.get(k)).filter(Boolean)
 }
 return category==='all'?visible:visible.filter(p=>p.categories.includes(category))
}
