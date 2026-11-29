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
      <div class="mod-head"><div><small> #{{item.id}} · {{labels[item.status]}} · {{kinds[item.kind]}}</small><h3>{{item.title}}</h3><strong>{{item.author}}</strong></div></div>
      <p>{{item.description}}</p><p class="private-contact">Correo privado: {{item.contact_email}}</p>
      <div v-if="creatorUploadsEnabled&&item.creator_upload" class="asset-panel">
        <p><strong>Archivo enviado por el creador</strong> · {{uploadLabels[item.creator_upload.status]}} · {{(item.creator_upload.bytes/1048576).toFixed(2)}} MiB</p>
        <template v-if="item.creator_upload.status==='pending'"><q-btn flat color="grey-3" icon="download" label="Descargar para revisión" no-caps :href="reviewUrl(item.creator_upload.id)" target="_blank" rel="noopener noreferrer"/><q-btn v-if="item.status!=='rejected'&&!item.asset" outline color="positive" label="Aceptar archivo privado" no-caps :disable="busy||loading" @click="reviewUpload(item,'accepted')"/><q-btn outline color="orange-4" label="Rechazar archivo" no-caps :disable="busy||loading" @click="reviewUpload(item,'rejected')"/></template>
      </div>
      <div v-if="assetsEnabled" class="asset-panel">
        <template v-if="item.asset"><p><strong>Material adjunto</strong> · {{item.asset.visible&&item.status==='approved'?'Visible al público':'Privado'}}</p><q-btn v-if="assetUrl(item.asset)" flat color="grey-3" icon="open_in_new" label="Revisar archivo" no-caps :href="assetUrl(item.asset)" target="_blank" rel="noopener noreferrer"/><q-btn v-if="item.asset.visible||item.status==='approved'" outline color="deep-orange" :label="item.asset.visible?'Ocultar archivo':'Autorizar archivo público'" no-caps :disable="busy||loading" @click="changeAsset(item)"/></template>
        <template v-else-if="item.status!=='rejected'&&item.creator_upload?.status!=='pending'"><q-btn outline color="grey-4" icon="attach_file" label="Adjuntar material autorizado" no-caps :disable="busy||loading" @click="openAttachment(item)"/></template>
      </div>
      <div class="mod-actions"><q-btn v-if="item.status!=='approved'" color="positive" outline label="Aprobar ficha" no-caps :disable="busy||loading" @click="review(item,'approved')"/><q-btn v-if="item.status!=='rejected'" color="orange-4" outline :label="item.status==='approved'?'Retirar ficha':'Rechazar'" no-caps :disable="busy||loading" @click="review(item,'rejected')"/></div>
    </article>
    <q-pagination v-if="last>1" v-model="page" :max="last" color="deep-orange" :disable="busy" @update:model-value="load"/>
  </template>
  <q-dialog v-model="attachDialog" :persistent="busy"><q-card dark class="attach-card"><q-card-section><h3>Material del colaborador</h3><p>{{target?.title}} · {{target?.author}}</p><p>Hasta 3 MiB. El archivo se guardará de forma privada, separado del portafolio oficial.</p></q-card-section><q-card-section class="attach-fields"><q-file dark outlined clearable v-model="attachment" :disable="busy" accept=".jpg,.jpeg,.png,.webp,.mp4,.webm" :max-file-size="3145728" label="Seleccionar archivo" @rejected="attachmentError='Archivo no admitido o superior a 3 MiB.'"/><q-checkbox dark v-model="rights" :disable="busy" label="Confirmo que el estudio cuenta con autorización documentada del autor para almacenar y publicar este archivo."/><p v-if="attachmentError" role="alert">{{attachmentError}}</p></q-card-section><q-card-actions align="right"><q-btn flat label="Cerrar" :disable="busy" v-close-popup/><q-btn color="deep-orange" label="Guardar privado" :loading="busy" :disable="busy||!attachment||!rights||attempted" @click="attach"/></q-card-actions></q-card></q-dialog>
</section>
</template>
<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue'
import {api,initCsrf} from '../boot/axios'
import {communityAssetUrl} from '../services/sensacionesCommunity'
const props=defineProps({active:Boolean})
const status=ref('pending'),page=ref(1),last=ref(1),items=ref([]),loading=ref(false),busy=ref(false),message=ref(''),unavailable=ref(false)
const labels={pending:'Pendiente',approved:'Aprobada',rejected:'Rechazada'}
const kinds={photo:'Fotografía',video:'Video',design:'Diseño'}
const filters=[{label:'Pendientes',value:'pending'},{label:'Aprobadas',value:'approved'},{label:'Rechazadas',value:'rejected'},{label:'Todas',value:''}]
const creatorUploadsEnabled=ref(false)
const uploadLabels={pending:'Pendiente',accepted:'Aceptado en privado',rejected:'Rechazado'}
const reviewUrl=id=>String(api.defaults.baseURL||'/api/v1').replace(/\/$/,'')+'/sensaciones/studio/community/creator-uploads/'+Number(id)+'/file'
const assetsEnabled=ref(false),attachDialog=ref(false),target=ref(null),attachment=ref(null),rights=ref(false),attachmentError=ref(''),attempted=ref(false)
const assetUrl=asset=>communityAssetUrl(asset,api.defaults.baseURL)
let revision=0,disposed=false
function openAttachment(item){target.value=item;attachment.value=null;rights.value=false;attachmentError.value='';attempted.value=false;attachDialog.value=true}
async function attach(){
  if(busy.value||!target.value||!attachment.value||!rights.value||attempted.value)return
  const id=target.value.id,form=new FormData();form.append('file',attachment.value);form.append('rights','1')
  busy.value=true;attachmentError.value=''
  try{
    await initCsrf()
    attempted.value=true
    await api.post('/sensaciones/studio/community/'+id+'/asset',form)
    attachDialog.value=false;message.value='Archivo guardado en privado. Revisa y autoriza su visibilidad por separado.'
  }catch(e){
    if(e.response?.status===422){attempted.value=false;attachmentError.value='Revisa el formato y el tamaño del archivo.'}
    else attachmentError.value='No se confirmó la carga. Cierra y revisa la ficha antes de intentar otra vez.'
  }finally{await load();busy.value=false}
}
async function changeAsset(item){
  if(busy.value||loading.value||!item.asset)return
  const visible=!item.asset.visible
  if(!window.confirm(visible?'¿Mostrar este archivo al público con el nombre de su autor? Confirma que tienes permiso.':'¿Retirar el archivo de la comunidad pública?'))return
  busy.value=true;message.value=''
  try{await initCsrf();await api.patch('/sensaciones/studio/community/assets/'+item.asset.id,{visible});message.value=visible?'Archivo autorizado.':'Archivo retirado de la comunidad.'}
  catch{message.value='No se confirmó el cambio. Revisa el estado actualizado.'}
  finally{await load();busy.value=false}
}
async function reviewUpload(item,status){
  if(busy.value||loading.value||item.creator_upload?.status!=='pending')return
  const question=status==='accepted'?'¿Confirmas que revisaste el archivo y tienes autorización documentada del autor? Se guardará en privado.':'¿Rechazar este archivo? Permanecerá privado.'
  if(!window.confirm(question))return
  busy.value=true;message.value=''
  try{await initCsrf();await api.patch('/sensaciones/studio/community/creator-uploads/'+item.creator_upload.id,{status,rights:status==='accepted'});message.value=status==='accepted'?'Archivo aceptado. Falta autorizar su visibilidad.':'Archivo rechazado.'}
  catch{message.value='No se confirmó la revisión. Actualiza la lista.'}
  finally{await load();busy.value=false}
}
async function load(){
  if(!props.active||disposed)return
  const current=++revision;loading.value=true;unavailable.value=false
  try{
    const {data}=await api.get('/sensaciones/studio/community',{params:{status:status.value||undefined,page:page.value}})
    if(disposed||current!==revision)return
    if(!Array.isArray(data?.data))throw new Error('Respuesta inválida')
    creatorUploadsEnabled.value=data.creator_uploads_enabled===true;assetsEnabled.value=data.assets_enabled===true;items.value=data.data;last.value=Math.max(1,Number(data.last_page)||1)
    if(page.value>last.value){page.value=last.value;return await load()}
  }catch(e){if(!disposed&&current===revision){creatorUploadsEnabled.value=false;assetsEnabled.value=false;items.value=[];unavailable.value=e.response?.status===404;if(!unavailable.value)message.value='No se pudo consultar la comunidad.'}}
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
.asset-panel{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px;border:1px solid #ffffff18;border-radius:8px}.asset-panel p{flex-basis:100%}.attach-card{width:min(500px,94vw)}.attach-fields{display:grid;gap:12px}
</style>
