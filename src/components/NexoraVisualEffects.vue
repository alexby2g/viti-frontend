<template>
 <section class="visual-effects">
  <h4>Texturas y efectos</h4>
  <p class="ve-note">Hasta tres capas de efectos independientes. {{photo?'Texturas estáticas sobre la foto.':'Efectos Canvas adaptados del pack, con movimiento suave.'}}</p>
  <p v-if="!photo" class="ve-note">Nuevas máscaras: papel rasgado y revelación por franjas. Reproduce desde el inicio del recorte para ver el movimiento; ajusta la intensidad. El resultado se incluye al exportar.</p>
  <q-btn-toggle v-model="category" dense unelevated no-caps toggle-color="deep-orange" color="grey-9" text-color="grey-4" :options="[{label:'Todos',value:'all'},{label:'Favoritos',value:'favorites'}]" :disable="disabled" aria-label="Filtrar texturas y efectos"/>
  <p v-if="storageWarning" class="ve-note">No se pudieron guardar los favoritos en este navegador; siguen disponibles durante esta sesión.</p>
  <q-select dark dense outlined :model-value="null" :options="available" emit-value map-options label="Añadir textura o efecto" :disable="disabled||modelValue.length>=3||!available.length" @update:model-value="add">
   <template #option="scope">
    <q-item v-bind="scope.itemProps">
     <q-item-section><q-item-label>{{scope.opt.label}}</q-item-label></q-item-section>
     <q-item-section side>
      <q-btn flat dense round size="sm" :icon="favorites.includes(scope.opt.value)?'star':'star_border'" :color="favorites.includes(scope.opt.value)?'deep-orange':'grey-4'" :aria-label="(favorites.includes(scope.opt.value)?'Quitar de favoritos ':'Guardar favorito ')+scope.opt.label" :aria-pressed="favorites.includes(scope.opt.value)" @click.stop="toggle(scope.opt.value)"/>
     </q-item-section>
    </q-item>
   </template>
  </q-select>
  <p v-if="category==='favorites'&&!available.length" class="ve-note">No tienes favoritos disponibles en este editor. Pulsa la estrella de una textura o efecto para guardarlo.</p>
  <p v-else-if="category==='all'&&!available.length" class="ve-note">Ya añadiste todos los efectos disponibles.</p>
  <div v-for="e in modelValue" :key="e.id" class="ve-item">
   <div class="ve-head">
    <strong>{{catalog.find(x=>x.id===e.id)?.label}}</strong>
    <div class="ve-actions">
     <q-btn flat dense round size="sm" :icon="favorites.includes(e.id)?'star':'star_border'" :color="favorites.includes(e.id)?'deep-orange':'grey-4'" :aria-label="(favorites.includes(e.id)?'Quitar de favoritos ':'Guardar favorito ')+e.id" :aria-pressed="favorites.includes(e.id)" :disable="disabled" @click="toggle(e.id)"/>
     <q-btn flat dense round icon="delete_outline" :aria-label="'Quitar '+e.id" :disable="disabled" @click="remove(e.id)"/>
    </div>
   </div>
   <label>Intensidad · {{Math.round(e.amount*100)}}%</label>
   <q-slider dark color="deep-orange" :model-value="e.amount" :min="0" :max="1" :step=".01" :aria-label="'Intensidad '+e.id" :disable="disabled" @change="v=>change(e.id,v)"/>
  </div>
  <q-btn v-if="modelValue.length" flat dense no-caps label="Quitar todos" :disable="disabled" @click="$emit('update:modelValue',[])"/>
 </section>
</template>
<script setup>
import {computed,ref} from 'vue'
import {visualEffectCatalog,cleanVisualEffects} from '../services/sensacionesProject'
import {browseVisualEffects,useVisualEffectFavorites} from '../services/nexoraEffectFavorites'
const props=defineProps({modelValue:{type:Array,default:()=>[]},photo:Boolean,disabled:Boolean})
const emit=defineEmits(['update:modelValue'])
const catalog=visualEffectCatalog
const category=ref('all')
const {favorites,storageWarning,toggle}=useVisualEffectFavorites()
const available=computed(()=>browseVisualEffects(category.value,props.photo,favorites.value)
 .filter(effect=>!props.modelValue.some(item=>item.id===effect.id))
 .map(effect=>({label:effect.label,value:effect.id})))
function add(id){const effect=catalog.find(item=>item.id===id);if(effect&&!props.disabled)emit('update:modelValue',cleanVisualEffects([...props.modelValue,{id,amount:effect.amount}]))}
function change(id,amount){if(!props.disabled)emit('update:modelValue',cleanVisualEffects(props.modelValue.map(effect=>effect.id===id?{...effect,amount}:effect)))}
function remove(id){if(!props.disabled)emit('update:modelValue',props.modelValue.filter(effect=>effect.id!==id))}
</script>
<style scoped>
.visual-effects{display:grid;gap:8px;border:1px solid #ffffff20;border-radius:8px;padding:9px;margin:8px 0}
.visual-effects h4{margin:0;font-size:14px}
.ve-note,.ve-item label{font-size:11px;color:#c8c7d0;margin:0}
.ve-item{padding:6px;background:#252630;border-radius:6px}
.ve-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px}
.ve-actions{display:flex;align-items:center;flex-shrink:0}
</style>
