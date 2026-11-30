<template>
 <section class="filter-library" aria-label="Biblioteca de filtros">
  <q-input dark dense outlined clearable v-model="query" label="Buscar filtro o categoría" :disable="disabled"/>
  <div class="filter-library-categories">
   <q-btn v-for="c in categories" :key="c.value" dense no-caps :outline="category!==c.value" :color="category===c.value?'deep-orange':'grey-4'" :label="c.label" :aria-pressed="category===c.value" :disable="disabled" @click="category=c.value"/>
  </div>
  <div class="filter-library-actions">
   <q-btn flat dense no-caps :icon="favorite?'star':'star_border'" :color="favorite?'deep-orange':'grey-4'" :label="favorite?'Quitar de favoritos':'Guardar filtro favorito'" :aria-pressed="favorite" :disable="disabled||!selectedKey" @click="toggleFavorite"/>
   <small>{{visible.length}} de {{options.length}} estilos</small>
  </div>
  <p v-if="!visible.length" class="filter-library-note" role="status">{{category==='favorites'?'Guarda un filtro para encontrarlo aquí.':category==='recent'?'Los filtros que elijas aparecerán aquí.':'No hay filtros que coincidan.'}}</p>
  <slot :options="visible" :choose="choose"/>
  <p class="filter-library-note">{{storageWarning?'No se pudieron guardar las preferencias en este navegador. Los cambios siguen disponibles durante esta sesión.':'Favoritos y recientes se guardan solo en este navegador.'}}</p>
 </section>
</template>
<script setup>
import {ref,computed,onMounted,onBeforeUnmount} from 'vue'
import {filterLibraryKey,filterCategories,libraryFilterKey,cleanFilterLibrary,readFilterLibrary,updateFilterLibrary,browseFilterLibrary} from '../services/nexoraFilterLibrary'
const props=defineProps({options:{type:Array,required:true},scope:{type:String,required:true},selected:{type:String,default:''},disabled:Boolean})
const emit=defineEmits(['select'])
const query=ref(''),category=ref('all'),prefs=ref(cleanFilterLibrary()),storageWarning=ref(false)
const categories=computed(()=>filterCategories.filter(c=>['all','favorites','recent'].includes(c.value)||browseFilterLibrary(props.options,props.scope,prefs.value,c.value).length))
const selectedKey=computed(()=>libraryFilterKey(props.scope,props.selected))
const favorite=computed(()=>prefs.value.favorites.includes(selectedKey.value))
const visible=computed(()=>browseFilterLibrary(props.options,props.scope,prefs.value,category.value,query.value))
function refresh(){
 try{prefs.value=readFilterLibrary(localStorage.getItem(filterLibraryKey));storageWarning.value=false}catch{storageWarning.value=true}
}
function sync(e){if(!e.key||e.key===filterLibraryKey)refresh()}
function mutate(value,action){
 if(!libraryFilterKey(props.scope,value))return
 // Read the latest persisted state before writing so sibling editors retain preferences.
 if(!storageWarning.value)refresh()
 prefs.value=updateFilterLibrary(prefs.value,props.scope,value,action)
 try{localStorage.setItem(filterLibraryKey,JSON.stringify(prefs.value));storageWarning.value=false;window.dispatchEvent(new Event('nexora-filter-library-change'))}catch{storageWarning.value=true}
}
function toggleFavorite(){if(!props.disabled&&selectedKey.value)mutate(props.selected,'favorite')}
function choose(value){if(props.disabled||!libraryFilterKey(props.scope,value))return;emit('select',value);mutate(value,'recent')}
onMounted(()=>{refresh();window.addEventListener('storage',sync);window.addEventListener('nexora-filter-library-change',refresh)})
onBeforeUnmount(()=>{window.removeEventListener('storage',sync);window.removeEventListener('nexora-filter-library-change',refresh)})
</script>
<style scoped>
.filter-library{display:grid;gap:8px;min-width:0}
.filter-library-categories{display:flex;gap:5px;flex-wrap:wrap}
.filter-library-categories :deep(.q-btn){font-size:11px;padding:4px 7px}
.filter-library-actions{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
.filter-library-actions small,.filter-library-note{font-size:11px;color:#b7b7c1;margin:0}
</style>
