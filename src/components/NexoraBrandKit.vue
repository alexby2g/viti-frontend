<template>
<q-card dark class="brand-kit"><header><div><small>NEXORA / CREATOR TOOLS</small><h2>Brand Kit</h2></div><q-btn flat round icon="close" aria-label="Cerrar identidad visual" :disable="busy" @click="$emit('close')"/></header>
<p>Identidades visuales locales · {{kits.length}} / {{brandKitLimit}}. No modifican la marca pública de Nexora.</p>
<div class="brand-grid"><aside><q-btn outline color="deep-orange" icon="add" label="Nueva identidad" no-caps :disable="busy||kits.length>=brandKitLimit" @click="newDraft"/><button v-for="k in kits" :key="k.id" class="brand-item" :class="{chosen:draft.id===k.id}" :disabled="busy" @click="choose(k)"><span :style="{background:k.primary}"></span>{{k.name}}</button></aside>
<section><div class="brand-preview" :style="{background:draft.background,color:draft.ink}"><img v-if="draft.logo" :src="draft.logo" alt="Logotipo de marca"/><strong :style="{color:draft.primary}">{{draft.name||'Tu marca'}}</strong><small>{{draft.opening||'Identidad visual'}}</small></div>
<q-input dark dense outlined v-model="draft.name" maxlength="40" label="Canal o empresa" :disable="busy"/>
<div class="palette"><label>Principal<input type="color" v-model="draft.primary" :disabled="busy"/></label><label>Fondo<input type="color" v-model="draft.background" :disabled="busy"/></label><label>Texto<input type="color" v-model="draft.ink" :disabled="busy"/></label></div>
<q-input dark dense outlined v-model="draft.opening" maxlength="80" label="Texto de apertura" :disable="busy"/><q-input dark dense outlined v-model="draft.closing" maxlength="80" label="Texto de cierre" :disable="busy"/><q-input dark dense outlined v-model="draft.credit" maxlength="100" label="Autor, cargo o créditos" :disable="busy"/>
<q-file dark outlined dense :model-value="null" label="Logotipo (hasta 1 MiB)" accept=".png,.jpg,.jpeg,.webp" :max-file-size="1048576" :disable="busy" @update:model-value="loadLogo" @rejected="status='Logotipo no admitido.'"/><q-btn v-if="draft.logo" flat dense no-caps label="Quitar logotipo" :disable="busy" @click="draft.logo=''"/>
<div class="brand-actions"><q-btn unelevated color="deep-orange" icon="save" label="Guardar identidad" no-caps :disable="busy||!draft.name.trim()" @click="save"/><q-btn outline color="deep-orange" label="Activar identidad guardada" no-caps :disable="busy||!saved" @click="activate"/><q-btn v-if="saved" flat color="negative" label="Eliminar" no-caps :disable="busy" @click="remove"/></div>
<p v-if="status" role="status">{{status}}</p><p>Se guarda solo en este navegador. Los logos se reducen a PNG de hasta 128 KiB. Si limpias los datos del sitio, perderás las identidades.</p></section></div>
</q-card>
</template>
<script setup>
import {ref,computed,onMounted,onBeforeUnmount} from 'vue'
import {brandKitKey,brandKitLimit,brandDraft,cleanBrandKit,cleanBrandKits,prepareBrandLogo} from '../services/nexoraBrandKit'
const props=defineProps({activeId:String})
const emit=defineEmits(['close','activate','remove'])
const kits=ref([]),draft=ref(brandDraft()),status=ref(''),busy=ref(false)
let disposed=false
const saved=computed(()=>kits.value.find(k=>k.id===draft.value.id))
onMounted(()=>{try{kits.value=cleanBrandKits(JSON.parse(localStorage.getItem(brandKitKey)||'[]'));const active=kits.value.find(k=>k.id===props.activeId);if(active)choose(active)}catch{status.value='No se pudo leer el almacenamiento local.'}})
function choose(k){draft.value={...k};status.value=''}
function newDraft(){draft.value=brandDraft();status.value=''}
function persist(list){localStorage.setItem(brandKitKey,JSON.stringify(list));kits.value=list}
function save(){if(busy.value)return;try{if(!saved.value&&kits.value.length>=brandKitLimit)throw new Error('Máximo 8 identidades.');const k=cleanBrandKit({...draft.value,id:draft.value.id||crypto.randomUUID()});persist(saved.value?kits.value.map(x=>x.id===k.id?k:x):[...kits.value,k]);choose(k);status.value='Identidad guardada.'}catch(e){status.value=e.message||'No se pudo guardar.'}}
function activate(){if(busy.value||!saved.value)return;emit('activate',{...saved.value});emit('close')}
function remove(){if(busy.value||!saved.value||!window.confirm('¿Eliminar esta identidad local? Las ediciones ya aplicadas se conservan.'))return;try{const id=saved.value.id;persist(kits.value.filter(k=>k.id!==id));emit('remove',id);newDraft();status.value='Identidad eliminada.'}catch(e){status.value=e.message}}
async function loadLogo(file){if(!file||busy.value)return;busy.value=true;try{const data=await prepareBrandLogo(file);if(!disposed){draft.value.logo=data;status.value='Logotipo preparado.'}}catch(e){if(!disposed)status.value=e.message}finally{busy.value=false}}
onBeforeUnmount(()=>{disposed=true})
</script>
<style scoped>
.brand-kit{width:min(760px,94vw);max-width:94vw!important;padding:18px;background:#17171e;color:#fff}.brand-kit header{display:flex;align-items:center;justify-content:space-between}.brand-kit h2{font-size:25px;margin:0}.brand-kit small{color:#ff985c}.brand-kit p{font-size:12px;color:#bbb}.brand-grid{display:grid;grid-template-columns:185px minmax(0,1fr);gap:14px}.brand-grid aside,.brand-grid section{display:grid;gap:9px;align-content:start}.brand-item{background:#25252d;color:#fff;border:1px solid #ffffff20;border-radius:5px;text-align:left;display:flex;align-items:center;gap:8px;padding:8px;overflow-wrap:anywhere;cursor:pointer}.brand-item.chosen{border-color:#ff985c}.brand-item span{width:16px;height:16px;border-radius:4px;flex:none}.brand-preview{min-height:105px;border-radius:8px;display:grid;justify-items:center;align-content:center;gap:6px;padding:12px;overflow-wrap:anywhere;text-align:center}.brand-preview img{max-width:100px;max-height:45px;object-fit:contain}.brand-preview strong{font-size:22px}.palette,.brand-actions{display:flex;flex-wrap:wrap;gap:8px}.palette label{display:grid;gap:3px;font-size:11px}.palette input{width:48px;height:30px;border:0;background:transparent}@media(max-width:600px){.brand-grid{grid-template-columns:1fr}.brand-grid aside{max-height:125px;overflow:auto}}
</style>