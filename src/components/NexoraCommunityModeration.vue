<template>
<section class="moderation">
  <div class="mod-head"><div><h2>Nexora Community</h2><p>Revisa las fichas de los colaboradores sin mezclarlas con el portafolio oficial.</p></div><q-btn flat color="deep-orange" icon="refresh" label="Actualizar" no-caps :disable="loading||busy" @click="load"/></div>
  <p v-if="message" role="status">{{message}}</p>
  <q-banner v-if="unavailable" class="bg-grey-9 text-white">Comunidad no disponible. Activa el módulo únicamente en un entorno de pruebas después de aplicar su migración.</q-banner>
  <template v-else>
    <q-select dark outlined dense v-model="status" :options="filters" emit-value map-options label="Estado" :disable="busy" @update:model-value="page=1;load()"/>
    <q-spinner v-if="loading" color="deep-orange" size="30px"/>
    <p v-else-if="!items.length">No hay propuestas en este estado.</p>
    <article v-for="item in items" :key="item.id" class="mod-item">
      <div class="mod-head"><div><small>{{labels[item.status]}} · {{kinds[item.kind]}}</small><h3>{{item.title}}</h3><strong>{{item.author}}</strong></div></div>
      <p>{{item.description}}</p><p class="private-contact">Correo privado: {{item.contact_email}}</p>
      <div class="mod-actions"><q-btn v-if="item.status!=='approved'" color="positive" outline label="Aprobar ficha" no-caps :disable="busy||loading" @click="review(item,'approved')"/><q-btn v-if="item.status!=='rejected'" color="orange-4" outline :label="item.status==='approved'?'Retirar ficha':'Rechazar'" no-caps :disable="busy||loading" @click="review(item,'rejected')"/></div>
    </article>
    <q-pagination v-if="last>1" v-model="page" :max="last" color="deep-orange" :disable="busy" @update:model-value="load"/>
  </template>
</section>
</template>
<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue'
import {api,initCsrf} from '../boot/axios'
const props=defineProps({active:Boolean})
const status=ref('pending'),page=ref(1),last=ref(1),items=ref([]),loading=ref(false),busy=ref(false),message=ref(''),unavailable=ref(false)
const labels={pending:'Pendiente',approved:'Aprobada',rejected:'Rechazada'}
const kinds={photo:'Fotografía',video:'Video',design:'Diseño'}
const filters=[{label:'Pendientes',value:'pending'},{label:'Aprobadas',value:'approved'},{label:'Rechazadas',value:'rejected'},{label:'Todas',value:''}]
let revision=0,disposed=false
async function load(){
  if(!props.active||disposed)return
  const current=++revision;loading.value=true;unavailable.value=false
  try{
    const {data}=await api.get('/sensaciones/studio/community',{params:{status:status.value||undefined,page:page.value}})
    if(disposed||current!==revision)return
    if(!Array.isArray(data?.data))throw new Error('Respuesta inválida')
    items.value=data.data;last.value=Math.max(1,Number(data.last_page)||1)
    if(page.value>last.value){page.value=last.value;return await load()}
  }catch(e){if(!disposed&&current===revision){items.value=[];unavailable.value=e.response?.status===404;if(!unavailable.value)message.value='No se pudo consultar la comunidad.'}}
  finally{if(!disposed&&current===revision)loading.value=false}
}
async function review(item,target){
  if(busy.value||loading.value||!props.active)return
  const question=target==='approved'?'¿Publicar esta ficha con el nombre artístico, título y descripción? Verifica que no incluya datos privados.':'¿Rechazar o retirar esta ficha de la comunidad pública?'
  if(!window.confirm(question))return
  busy.value=true;message.value=''
  try{await initCsrf();await api.patch('/sensaciones/studio/community/'+item.id,{status:target,expected_status:item.status});message.value=target==='approved'?'Ficha aprobada.':'Ficha retirada o rechazada.'}
  catch{message.value='No se confirmó el cambio. Revisa el estado actualizado antes de repetirlo.'}
  finally{await load();busy.value=false}
}
onMounted(load)
onBeforeUnmount(()=>{disposed=true;++revision})
</script>
<style scoped>
.moderation{display:grid;gap:16px}.mod-head{display:flex;justify-content:space-between;align-items:start;gap:10px;flex-wrap:wrap}.mod-item{display:grid;gap:9px;background:#141419;padding:16px;border:1px solid #ffffff20;border-radius:10px}.mod-item h3{font-size:19px;margin:5px 0;overflow-wrap:anywhere}.mod-item strong,.mod-item p{overflow-wrap:anywhere}.mod-item p,.mod-head p{margin:0;color:#b8b8bd}.mod-item small{color:#ffb28b}.mod-actions{display:flex;gap:8px;flex-wrap:wrap}.private-contact{font-size:12px}
</style>
