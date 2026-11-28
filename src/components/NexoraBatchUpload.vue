<template>
  <section class="batch">
    <div class="batch-head"><div><h3>Carga por lotes</h3><p>Selecciona hasta {{BATCH_LIMIT}} fotografías o videos. Cada archivo se guarda de forma independiente como borrador.</p></div><q-icon name="collections" color="deep-orange" size="30px"/></div>
    <q-file dark outlined multiple clearable v-model="selection" accept=".jpg,.jpeg,.png,.webp,.mp4,.webm" :max-files="BATCH_LIMIT" label="Seleccionar archivos del lote" :disable="disabled||running||rows.length>0" @rejected="message='No se admitió la selección. Comprueba los formatos y la cantidad.'"/>
    <div v-if="rows.length" class="batch-list">
      <div class="batch-row" v-for="row in rows" :key="row.key">
        <q-icon :name="row.file.type.startsWith('video/')?'movie':'image'" color="deep-orange" size="22px"/>
        <div class="batch-data"><q-input dark outlined dense v-model="row.title" label="Título" maxlength="150" :disable="running||row.status!=='pending'"/><small>{{row.file.name}} · {{(row.file.size/1048576).toFixed(2)}} MiB</small><small :class="{'batch-error':row.status==='invalid'||row.status==='uncertain'}">{{labels[row.status]}}<template v-if="row.detail"> · {{row.detail}}</template></small><q-linear-progress v-if="row.status==='uploading'" :value="row.progress||0" :indeterminate="row.progress===null" color="deep-orange"/></div>
        <q-btn v-if="row.status==='pending'||row.status==='invalid'" flat round dense icon="close" aria-label="Quitar archivo" :disable="running" @click="remove(row.key)"/>
      </div>
    </div>
    <p v-if="message" role="status" aria-live="polite">{{message}}</p>
    <div class="batch-actions" v-if="rows.length">
      <q-btn unelevated color="deep-orange" icon="cloud_upload" label="Guardar lote como borradores" no-caps :loading="running&&!creating" :disable="disabled||running||!pendingCount" @click="start"/>
      <q-btn v-if="running&&!creating" outline color="grey-4" label="Detener después del archivo actual" no-caps :disable="stopRequested" @click="stopRequested=true"/>
      <q-btn flat color="grey-4" label="Limpiar lote" no-caps :disable="running||disabled" @click="clear"/>
    </div>
    <p v-if="rows.length">{{savedCount}} guardados · {{pendingCount}} pendientes · {{rows.length}} archivos seleccionados</p>
    <div v-if="savedCount" class="batch-collection">
      <h4>Organizar borradores guardados</h4><p>Crea un álbum si todos son fotografías, o un proyecto si contiene videos. Los archivos y la colección permanecerán privados.</p>
      <q-input dark outlined dense v-model="collectionTitle" label="Nombre de álbum o proyecto" maxlength="150" :disable="running||collectionAttempted"/>
      <q-btn outline color="deep-orange" icon="create_new_folder" label="Crear colección en borrador" no-caps :loading="creating" :disable="disabled||running||collectionAttempted||!collectionTitle.trim()" @click="createCollection"/>
      <small v-if="collectionAttempted&&!collectionCreated">Si la respuesta no llegó, revisa Álbumes y proyectos antes de crear otra colección.</small>
    </div>
  </section>
</template>
<script setup>
import {ref,computed,watch,onBeforeUnmount} from 'vue'
import {onBeforeRouteLeave} from 'vue-router'
import axios from 'axios'
import {api,initCsrf} from '../boot/axios'
import {capturePoster} from '../services/sensacionesPoster'
import {BATCH_LIMIT,batchFileTitle,batchCollectionPayload,validateUpload,uploadFraction,requiresDirectUpload} from '../services/sensacionesUpload'
const props=defineProps({overview:Object,disabled:Boolean})
const emit=defineEmits(['busy','saved'])
const selection=ref(null),rows=ref([]),running=ref(false),creating=ref(false),stopRequested=ref(false),message=ref(''),collectionTitle=ref(''),collectionAttempted=ref(false),collectionCreated=ref(false)
let serial=0,disposed=false
const labels={pending:'Pendiente',invalid:'No admitido',uploading:'En proceso',saved:'Borrador guardado',uncertain:'Revisar biblioteca antes de reintentar'}
const savedCount=computed(()=>rows.value.filter(r=>r.status==='saved').length)
const pendingCount=computed(()=>rows.value.filter(r=>r.status==='pending').length)
watch(selection,files=>{
  if(running.value||rows.value.length||!Array.isArray(files)||!files.length)return
  rows.value=files.slice(0,BATCH_LIMIT).map(file=>{const detail=validateUpload(file,props.overview);return {key:++serial,file,title:batchFileTitle(file.name),status:detail?'invalid':'pending',detail,progress:null,mediaId:null}})
  selection.value=null;message.value=''
})
function remove(key){if(!running.value)rows.value=rows.value.filter(row=>row.key!==key)}
function clear(){
  if(running.value)return
  if(rows.value.some(r=>r.status==='pending'||r.status==='uncertain')&&!window.confirm('¿Limpiar la lista local? Los borradores ya guardados no se eliminan.'))return
  rows.value=[];selection.value=null;message.value='';collectionTitle.value='';collectionAttempted.value=false;collectionCreated.value=false
}
function beforeUnload(event){if(!running.value)return;event.preventDefault();event.returnValue=''}
function setRunning(value){running.value=value;emit('busy',value);if(value)window.addEventListener('beforeunload',beforeUnload);else window.removeEventListener('beforeunload',beforeUnload)}
onBeforeRouteLeave(()=>!running.value)
onBeforeUnmount(()=>{disposed=true;stopRequested.value=true;window.removeEventListener('beforeunload',beforeUnload)})
async function send(row){
  const file=row.file,title=row.title.trim()
  let id
  row.detail='Transfiriendo'
  const report=event=>{row.progress=uploadFraction(event);if(row.progress===1)row.detail='Verificando y guardando'}
  if(requiresDirectUpload(file)){
    const {data}=await api.post('/sensaciones/studio/uploads',{title,description:'',mime:file.type,bytes:file.size})
    await axios.put(data.url,file,{headers:data.headers,withCredentials:false,withXSRFToken:false,timeout:0,onUploadProgress:report})
    row.detail='Verificando y guardando'
    id=(await api.post('/sensaciones/studio/uploads/'+data.id+'/finish')).data.id
  }else{
    const form=new FormData();form.append('title',title);form.append('description','');form.append('file',file)
    id=(await api.post('/sensaciones/studio/media',form,{onUploadProgress:report})).data.id
  }
  const mediaId=Number(id)
  if(!Number.isSafeInteger(mediaId)||mediaId<=0)throw new Error('No se recibió el identificador del borrador.')
  row.mediaId=mediaId;row.status='saved';row.progress=1;row.detail=''
  if(file.type.startsWith('video/')){
    try{row.detail='Generando portada';const poster=await capturePoster(file);const form=new FormData();form.append('poster',poster);await api.post('/sensaciones/studio/media/'+mediaId+'/poster',form);row.detail=''}
    catch{row.detail='Portada pendiente; puedes añadirla en Biblioteca.'}
  }
}
async function start(){
  if(props.disabled||running.value||!pendingCount.value)return
  message.value='';stopRequested.value=false;setRunning(true)
  try{
    await initCsrf()
    for(const row of rows.value){
      if(stopRequested.value||disposed)break
      if(row.status!=='pending')continue
      const issue=validateUpload(row.file,props.overview)
      if(issue){row.status='invalid';row.detail=issue;continue}
      if(!row.title.trim()){row.detail='Escribe un título antes de guardar.';continue}
      row.status='uploading';row.progress=null
      try{await send(row)}catch{row.status='uncertain';row.detail='La respuesta de carga no se confirmó. No se repetirá automáticamente.';stopRequested.value=true;break}
    }
    message.value=stopRequested.value?'Lote detenido. Revisa los resultados antes de continuar.':'Lote procesado. Revisa los borradores y archivos pendientes.'
  }catch{message.value='No se pudo iniciar la sesión de carga. No se procesaron nuevos archivos.'}
  finally{if(!disposed){emit('saved');setRunning(false)}}
}
async function createCollection(){
  if(props.disabled||running.value||collectionAttempted.value)return
  const payload=batchCollectionPayload(rows.value,collectionTitle.value)
  if(!payload)return
  creating.value=true;setRunning(true);message.value=''
  try{await initCsrf();collectionAttempted.value=true;const {data}=await api.post('/sensaciones/studio/collections',payload);if(!data?.id)throw new Error('Sin confirmación');collectionCreated.value=true;message.value='Colección en borrador creada. Revísala desde Álbumes y proyectos.';emit('saved')}
  catch{message.value='No se confirmó la creación de la colección. Revisa Álbumes y proyectos.'}
  finally{if(!disposed){creating.value=false;setRunning(false)}}
}
</script>
<style scoped>
.batch{display:grid;gap:14px;margin-top:26px;padding:18px;background:#141419;border:1px solid #ffffff18;border-radius:12px}.batch-head{display:flex;justify-content:space-between;gap:12px;align-items:start}.batch h3,.batch h4,.batch p{margin:0}.batch h3{font-size:19px}.batch h4{font-size:16px}.batch p,.batch small{color:#c3c3cb;font-size:12px;line-height:1.5;overflow-wrap:anywhere}.batch-list{display:grid;gap:8px;max-height:480px;overflow:auto}.batch-row{display:flex;gap:10px;align-items:start;background:#202027;padding:10px;border-radius:8px}.batch-data{display:grid;gap:5px;min-width:0;flex:1}.batch-error{color:#ffb28b!important}.batch-actions{display:flex;flex-wrap:wrap;gap:8px}.batch-collection{display:grid;gap:10px;padding-top:15px;border-top:1px solid #ffffff20}
</style>
