<template>
<section class="deliveries"><header><div><span>NEXORA / DELIVERY CENTER</span><h3>{{admin?'Entregas privadas':'Mis entregas'}}</h3></div><q-icon name="inventory_2" size="27px" color="deep-orange"/></header>
<p>{{admin?'Prepara borradores y autoriza cada entrega. Solo el cliente aprobado podrá consultar las versiones liberadas.':'Revisa las versiones que el estudio ha preparado para ti. Puedes descargarlas, aprobarlas o solicitar correcciones.'}}</p>
<q-banner v-if="notice" dense class="bg-grey-9" role="status">{{notice}}</q-banner>
<div v-if="admin&&canUpload" class="delivery-form"><q-input dark outlined dense v-model="title" label="Título de la versión" maxlength="120" :disable="blocked||uncertain" @update:model-value="resetRetry"/><q-file dark dense outlined v-model="file" label="Archivo de entrega" accept=".jpg,.jpeg,.png,.webp,.mp4,.webm,.mp3,.wav,.pdf" :max-file-size="limit" :disable="blocked||uncertain" @update:model-value="resetRetry" @rejected="notice='Archivo no admitido o demasiado grande.'"/><q-checkbox dark v-model="rights" label="Confirmo que este archivo corresponde a este cliente y está autorizado para su entrega." :disable="blocked||uncertain"/><q-btn color="deep-orange" icon="upload" no-caps label="Guardar borrador privado" :disable="blocked||uncertain||!file||!title.trim()||!rights" @click="upload"/><q-linear-progress v-if="uploading" color="deep-orange" :value="progress"/><small>Hasta {{limit/1048576}} MiB por archivo; 10 entregas y 100 MiB por cliente, incluyendo retiradas. El servidor también controla el límite global del módulo.</small></div>
<div class="gallery-bar"><q-select dark dense outlined v-model="kindFilter" :options="kindFilters" emit-value map-options label="Tipo de archivo" :disable="blocked"/><q-select dark dense outlined v-model="statusFilter" :options="statusFilters" emit-value map-options label="Estado" :disable="blocked"/><small>{{visibleFiles.length}} / {{files.length}} entregas</small></div>
<p v-if="!visibleFiles.length">{{files.length?'No hay resultados para estos filtros.':'Aún no hay entregas disponibles.'}}</p>
<div class="delivery-grid"><article v-for="item in visibleFiles" :key="item.id" class="delivery"><div class="delivery-title"><q-icon :name="item.mime?.startsWith('image/')?'image':item.mime?.startsWith('video/')?'movie':'description'" size="25px" color="deep-orange"/><div><strong>{{item.title}}</strong><small>{{item.name}} · {{size(item.bytes)}}</small></div></div><span class="delivery-status">{{deliveryStatus[item.status]||item.status}}</span><p v-if="item.feedback" class="feedback">Comentario: {{item.feedback}}</p><div class="actions"><q-btn v-if="deliveryPreviewType(item)" outline dense color="deep-orange" icon="visibility" label="Ver archivo" no-caps :disable="blocked" @click="openPreview(item)"/><q-btn flat dense color="deep-orange" icon="download" label="Descargar" no-caps :disable="blocked" @click="download(item)"/><q-btn v-if="admin&&item.status==='draft'" outline dense color="deep-orange" label="Liberar al cliente" no-caps :disable="blocked||uncertain" @click="change(item,'ready')"/><q-btn v-if="admin&&item.status!=='withdrawn'" flat dense color="orange-4" label="Retirar acceso" no-caps :disable="blocked||uncertain" @click="change(item,'withdrawn')"/><q-btn v-if="!admin&&item.status==='ready'" outline dense color="positive" label="Aprobar" no-caps :disable="blocked||uncertain" @click="review(item,'approved')"/><q-btn v-if="!admin&&item.status==='ready'" flat dense color="deep-orange" label="Solicitar corrección" no-caps :disable="blocked||uncertain" @click="beginFeedback(item)"/></div><div v-if="!admin&&feedbackId===item.id&&item.status==='ready'" class="delivery-form"><q-input dark outlined type="textarea" v-model="feedback" maxlength="1000" label="Describe la corrección" :disable="blocked||uncertain"/><q-btn color="deep-orange" no-caps label="Enviar corrección" :disable="blocked||uncertain||!feedback.trim()" @click="review(item,'revision')"/></div></article></div>
<q-dialog :model-value="!!previewUrl" @update:model-value="v=>{if(!v)closePreview()}"><q-card dark class="delivery-preview"><q-card-section class="preview-head"><div><strong>{{previewItem?.title}}</strong><small>{{previewItem?.name}}</small></div><q-btn flat round icon="close" aria-label="Cerrar vista privada" @click="closePreview"/></q-card-section><img v-if="previewMime.startsWith('image/')" :src="previewUrl" alt="Vista de entrega privada" @error="previewError"/><video v-else :src="previewUrl" controls playsinline preload="metadata" @error="previewError"/><q-card-section><small>Vista local de un archivo descargado con autorización. Sin enlaces públicos.</small></q-card-section></q-card></q-dialog>
<q-btn v-if="uncertain" flat color="orange-4" label="Revisar lista y habilitar acciones" no-caps :disable="blocked" @click="acknowledge"/>
<small>Las entregas se descargan como archivos privados. Retirar acceso no elimina copias ya descargadas. Para una corrección se prepara una nueva versión.</small>
</section>
</template>
<script setup>
import {ref,computed,watch,onBeforeUnmount} from 'vue'
import {api,initCsrf} from '../boot/axios'
import {customerRequest} from '../services/nexoraCustomers'
import {deliveryStatus,deliveryLimit,deliveryFileError,deliveryDownloadName,deliveryPreviewType,deliveryPreviewSignature} from '../services/nexoraDeliveries'
const props=defineProps({admin:Boolean,threadId:[Number,String],files:{type:Array,default:()=>[]},maxBytes:Number,canUpload:Boolean,externalBusy:Boolean})
const emit=defineEmits(['busy','changed'])
const busy=ref(false),uploading=ref(false),progress=ref(0),notice=ref(''),uncertain=ref(false),title=ref(''),file=ref(null),rights=ref(false),feedbackId=ref(null),feedback=ref('')
const blocked=computed(()=>busy.value||props.externalBusy),limit=computed(()=>deliveryLimit(props.maxBytes))
const kindFilter=ref(''),statusFilter=ref('')
const kindFilters=[{label:'Todos los archivos',value:''},{label:'Fotos',value:'image'},{label:'Videos',value:'video'},{label:'Audios',value:'audio'},{label:'Documentos',value:'document'}]
const statusFilters=computed(()=>[{label:'Todos los estados',value:''},...Object.entries(deliveryStatus).filter(([value])=>props.admin||['ready','approved','revision'].includes(value)).map(([value,label])=>({label,value}))])
const visibleFiles=computed(()=>props.files.filter(item=>{const kind=['image','video','audio'].find(k=>item.mime?.startsWith(k+'/'))||'document';return (!kindFilter.value||kind===kindFilter.value)&&(!statusFilter.value||item.status===statusFilter.value)}))
const previewUrl=ref(''),previewItem=ref(null),previewMime=ref('')
let previewController=null,previewRevision=0
function closePreview(){++previewRevision;previewController?.abort();previewController=null;if(previewUrl.value)URL.revokeObjectURL(previewUrl.value);previewUrl.value='';previewItem.value=null;previewMime.value=''}
function previewError(){closePreview();notice.value='El navegador no pudo mostrar el archivo. Puedes descargarlo.'}
watch(()=>props.files,files=>{if(previewItem.value&&!files.some(x=>x.id===previewItem.value.id&&(props.admin||['ready','approved','revision'].includes(x.status))))closePreview()},{deep:true})
async function openPreview(item){
 const mime=deliveryPreviewType(item);if(!mime||!start())return
 closePreview();const rev=previewRevision;previewController=new AbortController()
 try{
  const options={responseType:'blob',timeout:600000,signal:previewController.signal}
  const result=props.admin?await api.get('/sensaciones/studio/customer-deliveries/'+item.id+'/file',options):await customerRequest('get','/deliveries/'+item.id+'/file',undefined,undefined,options)
  if(disposed||rev!==previewRevision)return
  const raw=result.data
  if(!(raw instanceof Blob)||raw.size!==item.bytes||raw.size>limit.value||!deliveryPreviewSignature(mime,new Uint8Array(await raw.slice(0,16).arrayBuffer())))throw Error('Formato o tamaño de vista previa no válido.')
  const blob=new Blob([raw],{type:mime})
  if(mime.startsWith('image/')){const bitmap=await createImageBitmap(blob);try{if(bitmap.width*bitmap.height>24000000)throw Error('Imagen demasiado grande para previsualizar. Descarga el archivo.')}finally{bitmap.close()}}
  if(disposed||rev!==previewRevision||!props.files.some(x=>x.id===item.id&&(props.admin||['ready','approved','revision'].includes(x.status))))return
  previewItem.value=item;previewMime.value=mime;previewUrl.value=URL.createObjectURL(blob)
 }catch(e){if(!disposed&&rev===previewRevision)notice.value=e.message||'No se pudo abrir la vista privada.'}finally{if(rev===previewRevision)previewController=null;finish()}
}
let requestId='',disposed=false
const size=n=>(Number(n)/1048576).toFixed(2)+' MiB'
function resetRetry(){requestId=''}
function start(){if(blocked.value||disposed)return false;busy.value=true;emit('busy',true);notice.value='';return true}
function finish(){busy.value=false;uploading.value=false;if(!disposed)emit('busy',false)}
function failed(e){if(disposed)return;notice.value=e.response?.data?.message||'No se confirmó la operación. Actualiza y revisa la lista.';if(!e.response||e.response.status>=500){uncertain.value=true;emit('changed')}}
async function upload(){
 if(!props.admin||!props.canUpload||uncertain.value||!rights.value||!title.value.trim()||blocked.value)return
 const invalid=deliveryFileError(file.value,limit.value);if(invalid){notice.value=invalid;return}if(!start())return
 uploading.value=true;progress.value=0
 try{requestId=requestId||crypto.randomUUID();const data=new FormData();data.append('file',file.value);data.append('title',title.value.trim());data.append('request_id',requestId);data.append('rights','1');await initCsrf();await api.post('/sensaciones/studio/customer-inbox/'+props.threadId+'/deliveries',data,{timeout:600000,onUploadProgress:e=>{if(e.total>0)progress.value=Math.min(1,e.loaded/e.total)}});if(disposed)return;file.value=null;title.value='';rights.value=false;requestId='';notice.value='Borrador guardado. Libéralo cuando esté listo.';emit('changed')}catch(e){failed(e)}finally{finish()}
}
async function change(item,status){if(!props.admin||uncertain.value||blocked.value||!window.confirm(status==='ready'?'¿Autorizar esta versión para el cliente de esta solicitud?':'¿Retirar el acceso a esta entrega? Las copias descargadas no se pueden recuperar.'))return;if(!start())return;try{await initCsrf();await api.patch('/sensaciones/studio/customer-deliveries/'+item.id,{status,expected_status:item.status});if(!disposed){notice.value='Estado actualizado.';emit('changed')}}catch(e){failed(e)}finally{finish()}}
function beginFeedback(item){feedbackId.value=item.id;feedback.value=''}
async function review(item,status){if(props.admin||uncertain.value||blocked.value||item.status!=='ready'||(status==='revision'&&!feedback.value.trim())||!window.confirm(status==='approved'?'¿Confirmar aprobación de esta versión?':'¿Enviar esta solicitud de corrección?'))return;if(!start())return;try{await customerRequest('patch','/deliveries/'+item.id+'/review',{status,feedback:status==='revision'?feedback.value.trim():null});if(!disposed){feedbackId.value=null;feedback.value='';notice.value='Revisión registrada.';emit('changed')}}catch(e){failed(e)}finally{finish()}}
async function download(item){if(!start())return;try{const result=props.admin?await api.get('/sensaciones/studio/customer-deliveries/'+item.id+'/file',{responseType:'blob',timeout:600000}):await customerRequest('get','/deliveries/'+item.id+'/file',undefined,undefined,{responseType:'blob',timeout:600000});if(disposed)return;const blob=new Blob([result.data],{type:'application/octet-stream'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=deliveryDownloadName(item);a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){notice.value='No se pudo descargar. Comprueba el acceso y actualiza.'}finally{finish()}}
function acknowledge(){if(blocked.value)return;emit('changed');if(window.confirm('¿Revisaste el estado de las entregas antes de continuar?'))uncertain.value=false}
onBeforeUnmount(()=>{disposed=true;closePreview();emit('busy',false)})
</script>
<style scoped>
.deliveries{display:grid;gap:10px;border:1px solid #ff780055;background:#202027;border-radius:10px;padding:12px}.deliveries header,.delivery-title,.actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.deliveries header{justify-content:space-between}.deliveries header span{font-size:10px;letter-spacing:.12em;color:#ff985c}.deliveries h3,.deliveries p{margin:0}.deliveries p,.deliveries small{font-size:12px;color:#bdbdc3;overflow-wrap:anywhere}.delivery-form,.delivery{display:grid;gap:8px;padding:10px;background:#1a1a21;border-radius:8px;border:1px solid #ffffff18}.delivery-title>div{flex:1;min-width:0;display:grid;overflow-wrap:anywhere}.delivery-status{color:#ffb082;font-size:12px}.feedback{white-space:pre-wrap}
.gallery-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.gallery-bar .q-select{flex:1;min-width:130px}.delivery-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:9px}.delivery-preview{width:min(850px,94vw);max-width:94vw!important;background:#16161d;color:#fff}.preview-head{display:flex;justify-content:space-between;align-items:center;gap:10px}.preview-head>div{display:grid;overflow-wrap:anywhere;min-width:0}.delivery-preview img,.delivery-preview video{display:block;width:100%;max-height:70vh;object-fit:contain;background:#08080b}.delivery-preview small{color:#bbb}
</style>