<template>
 <section class="visual-effects"><h4>Texturas y efectos</h4><p class="ve-note">Hasta tres capas de efectos independientes. {{photo?'Texturas estáticas sobre la foto.':'Efectos Canvas adaptados del pack, con movimiento suave.'}}</p>
 <q-select dark dense outlined :model-value="null" :options="available" emit-value map-options label="Añadir textura o efecto" :disable="disabled||modelValue.length>=3" @update:model-value="add"/>
 <div v-for="e in modelValue" :key="e.id" class="ve-item"><div class="ve-head"><strong>{{catalog.find(x=>x.id===e.id)?.label}}</strong><q-btn flat dense round icon="delete_outline" :aria-label="'Quitar '+e.id" :disable="disabled" @click="remove(e.id)"/></div><label>Intensidad · {{Math.round(e.amount*100)}}%</label><q-slider dark color="deep-orange" :model-value="e.amount" :min="0" :max="1" :step=".01" :aria-label="'Intensidad '+e.id" :disable="disabled" @change="v=>change(e.id,v)"/></div>
 <q-btn v-if="modelValue.length" flat dense no-caps label="Quitar todos" :disable="disabled" @click="$emit('update:modelValue',[])"/>
 </section>
</template>
<script setup>
import {computed} from 'vue'
import {visualEffectCatalog,cleanVisualEffects} from '../services/sensacionesProject'
const props=defineProps({modelValue:{type:Array,default:()=>[]},photo:Boolean,disabled:Boolean})
const emit=defineEmits(['update:modelValue'])
const catalog=visualEffectCatalog
const available=computed(()=>catalog.filter(e=>(!props.photo||e.texture)&&!props.modelValue.some(x=>x.id===e.id)).map(e=>({label:e.label,value:e.id})))
function add(id){const e=catalog.find(x=>x.id===id);if(e&&!props.disabled)emit('update:modelValue',cleanVisualEffects([...props.modelValue,{id,amount:e.amount}]))}
function change(id,amount){if(!props.disabled)emit('update:modelValue',cleanVisualEffects(props.modelValue.map(e=>e.id===id?{...e,amount}:e)))}
function remove(id){if(!props.disabled)emit('update:modelValue',props.modelValue.filter(e=>e.id!==id))}
</script>
<style scoped>
.visual-effects{display:grid;gap:8px;border:1px solid #ffffff20;border-radius:8px;padding:9px;margin:8px 0}.visual-effects h4{margin:0;font-size:14px}.ve-note,.ve-item label{font-size:11px;color:#c8c7d0;margin:0}.ve-item{padding:6px;background:#252630;border-radius:6px}.ve-head{display:flex;align-items:center;justify-content:space-between;font-size:12px}
</style>
