<template>
<section class="material-panel">
  <div class="material-head"><q-icon name="folder_open" color="deep-orange-4" size="25px"/><div><h4>Material del proyecto</h4><p>{{admin?'Archivos privados recibidos del cliente. Descarga únicamente material que hayas verificado.':'Comparte el contenido original de tu producción. Solo tú y el estudio tienen acceso.'}}</p></div><span class="material-count">{{files.length}} archivos</span></div>
  <div v-if="canUpload&&!admin" class="material-upload">
    <q-file v-model="selected" dark outlined multiple append clearable :max-file-size="fileLimit" :max-files="5" accept=".jpg,.jpeg,.png,.webp,.mp4,.webm,.mov,.mp3,.m4a,.wav,.ogg,.aac,.pdf" label="Seleccionar fotos, videos, audios o PDF" :disable="locked||externalBusy||queue.length>0" @rejected="rejected" @update:model-value="notice=''"><template #prepend><q-icon name="attach_file"/></template></q-file>
    <p>JPG, PNG, WebP, MP4, MOV, WebM, MP3, M4A, WAV, OGG, AAC y PDF · {{fileLimit/1048576}} MiB por archivo. Hasta 5 archivos por envío.</p>
    <q-checkbox v-model="rights" dark label="Tengo autorización para compartir este material con Nexora Studio." :disable="locked||externalBusy"/>
    <q-btn color="deep-orange" unelevated no-caps icon="cloud_upload" :label="queue.length?'Reintentar archivos pendientes':'Enviar material'" :loading="locked" :disable="externalBusy||locked||!rights||(!selected?.length&&!queue.length)" @click="upload"/>
    <div v-if="locked"><q-linear-progress color="deep-orange" :value="progress??0" :indeterminate="progress===null"/><small>{{progress===null?'Guardando archivo…':Math.round(progress*100)+'% del archivo actual'}}</small></div>
    <p v-if="queue.length&&!locked">{{queue.length}} archivo(s) pendiente(s). Los reintentos usan la misma referencia para evitar duplicados.</p>
    <q-btn v-if="queue.length&&!locked" flat no-caps label="Descartar cola local" :disable="externalBusy" @click="discard"/>
  </div>
  <p v-if="notice" role="status">{{notice}}</p>
  <p v-if="!files.length">Aún no hay material adjunto.</p>
  <article v-for="file in files" :key="file.id" class="material-row"><q-icon :name="file.mime?.startsWith('image/')?'image':file.mime?.startsWith('video/')?'movie':file.mime?.startsWith('audio/')?'audio_file':'description'" size="25px" color="deep-orange-4"/><div><strong>{{file.name}}</strong><small>{{size(file.bytes)}} · Privado</small></div><q-btn flat round icon="download" aria-label="Descargar archivo" :disable="locked||externalBusy||downloading" @click="download(file)"/></article>
</section>
</template>
<script setup>
import {ref,computed,onBeforeUnmount} from 'vue'
import {api} from '../boot/axios'
import {customerRequest,customerFileError,customerFileLimit} from '../services/nexoraCustomers'
import {uploadFraction} from '../services/sensacionesUpload'
const props=defineProps({threadId:{type:Number,required:true},files:{type:Array,default:()=>[]},canUpload:Boolean,admin:Boolean,externalBusy:Boolean,maxBytes:Number})
const emit=defineEmits(['busy','changed'])
const selected=ref([]),rights=ref(false),locked=ref(false),downloading=ref(false),notice=ref(''),progress=ref(null),queue=ref([])
const fileLimit=computed(()=>customerFileLimit(props.maxBytes))
function rejected(items){const first=items?.[0];notice.value=first?.failedPropValidation==='max-files'?'Puedes seleccionar hasta 5 archivos por envío.':first?.failedPropValidation==='max-file-size'?'El archivo '+(first.file?.name||'seleccionado')+' supera '+(fileLimit.value/1048576)+' MiB.':'Revisa el formato del archivo seleccionado.'}
let disposed=false
const size=bytes=>((Number(bytes)||0)/1048576).toFixed(2)+' MiB'
function discard(){if(window.confirm('¿Descartar los archivos pendientes de esta cola? Los archivos guardados no se eliminan.')){queue.value=[];selected.value=[];emit('changed')}}
async function upload(){
  if(locked.value||props.externalBusy||!props.canUpload||!rights.value)return
  if(!queue.value.length){
    const list=Array.isArray(selected.value)?selected.value:[]
    const issue=list.map(file=>customerFileError(file,fileLimit.value)).find(Boolean)
    if(issue){notice.value=issue;return}
    if(!globalThis.crypto?.randomUUID){notice.value='La carga requiere una conexión segura.';return}
    queue.value=list.map(file=>({file,requestId:globalThis.crypto.randomUUID()}))
  }
  if(!queue.value.length)return
  locked.value=true;emit('busy',true);notice.value=''
  try{
    while(queue.value.length&&!disposed){
      const {file,requestId}=queue.value[0],body=new FormData()
      body.append('file',file);body.append('request_id',requestId);body.append('rights','1');progress.value=0
      const {data}=await customerRequest('post','/threads/'+props.threadId+'/attachments',body,undefined,{timeout:600000,onUploadProgress:event=>{progress.value=uploadFraction(event)}})
      if(!data?.id)throw Error('Sin confirmación')
      queue.value.shift()
      if(!disposed)emit('changed')
    }
    if(!disposed){selected.value=[];rights.value=false;notice.value='Material recibido.'}
  }catch(e){if(!disposed){notice.value=e.response?.status===404?'El almacenamiento de adjuntos no está disponible.':e.response?.status===413?'El servidor rechazó el tamaño del archivo. Actualiza la página y verifica el límite.':e.response?.status===422?'Archivo no admitido por el servidor. Revisa el tamaño y formato.':e.response?.status===409?'La solicitud está cerrada o alcanzó su cuota.':'No se confirmó toda la carga. Reintenta la cola pendiente o actualiza el material.';emit('changed')}}
  finally{locked.value=false;progress.value=null;if(!disposed)emit('busy',false)}
}
async function download(file){
  if(downloading.value||locked.value||!Number.isSafeInteger(Number(file.id)))return
  downloading.value=true;notice.value=''
  try{const result=props.admin?await api.get('/sensaciones/studio/customer-attachments/'+file.id+'/file',{responseType:'blob',timeout:600000}):await customerRequest('get','/attachments/'+file.id+'/file',undefined,undefined,{responseType:'blob',timeout:600000})
    if(disposed)return
    const url=URL.createObjectURL(new Blob([result.data],{type:'application/octet-stream'}))
    const link=document.createElement('a');link.href=url;link.download='nexora-archivo-'+Number(file.id)+'.'+(String(file.name||'').match(/\.(jpe?g|png|webp|mp4|webm|mov|mp3|m4a|wav|ogg|aac|pdf)$/i)?.[1]||'bin');document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
  }catch{if(!disposed)notice.value='No se pudo descargar el archivo. Comprueba tu acceso y vuelve a intentar.'}
  finally{downloading.value=false}
}
onBeforeUnmount(()=>{disposed=true;emit('busy',false)})
</script>
<style scoped>
.material-panel{display:grid;gap:12px;border:1px solid #ffffff16;border-radius:10px;padding:14px;background:#15151b}.material-head,.material-row{display:flex;align-items:center;gap:10px}.material-head>div,.material-row>div{flex:1;min-width:0}.material-head h4{font-size:15px;line-height:1.4;font-weight:650;margin:0}.material-panel p,.material-panel small,.material-count{font-size:12px;color:#b9b9c1;line-height:1.5;margin:0}.material-upload{display:grid;gap:9px;padding:12px;border:1px dashed #ff780055;border-radius:8px}.material-row{border:1px solid #ffffff16;border-radius:7px;padding:8px}.material-row strong{font-size:13px;overflow-wrap:anywhere;display:block}.material-row small{display:block}
</style>
