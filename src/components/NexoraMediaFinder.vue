<template>
 <div class="finder">
  <header><q-icon name="travel_explore" size="32px"/><div><h2>Media Finder</h2><p>Encuentra recursos autorizados, descarga archivos e impórtalos a Nexora.</p></div></header>
  <q-btn-toggle v-model="mode" :disable="busy" no-caps unelevated toggle-color="deep-orange" color="grey-9" :options="[{label:'Buscar',value:'search'},{label:'YouTube / Google',value:'google'},{label:'Enlace',value:'link'},{label:'Mi equipo',value:'local'},{label:'Historial',value:'history'},{label:'Favoritos',value:'favorites'},{label:'Por lotes',value:'batch'}]"/>
  <section v-if="mode==='search'">
   <q-select v-model="provider" dark outlined dense emit-value map-options label="Fuente de búsqueda" :options="[{label:'Todas las fuentes · video y audio',value:'all'},{label:'Wikimedia Commons · video y audio',value:'commons'},{label:'Openverse · música y sonidos',value:'openverse'}]" :disable="busy" @update:model-value="resetSearch"/>
   <form class="finder-search" @submit.prevent="search(true)"><q-input v-model="query" dark outlined dense label="Escribe el nombre de un artista, video, canción o tema" :disable="busy" maxlength="200"/><q-select v-if="provider==='commons'" v-model="kind" dark dense outlined emit-value map-options :options="[{label:'Videos',value:'video'},{label:'Audio',value:'audio'}]" :disable="busy"/><q-btn type="submit" unelevated no-caps color="deep-orange" icon="search" label="Buscar" :disable="busy||!query.trim()"/></form>
   <div class="finder-actions finder-search-options">
    <q-select dark dense outlined v-model="quality" label="Calidad MP4" emit-value map-options :options="qualityOptions" :disable="busy"/>
    <q-select dark dense outlined v-model="audioRate" label="Calidad MP3" emit-value map-options :options="[128,192,256,320].map(n=>({label:n+' kbps',value:n}))" :disable="busy"/>
    <a v-if="query.trim()" :href="youtubeSearch" target="_blank" rel="noopener noreferrer">Ver más videos en YouTube ↗</a>
   </div>
   <p>Busca en catálogos abiertos. Los botones descargan o convierten archivos disponibles; no extraen videos de YouTube. Revisa la licencia de cada recurso.</p>
   <p v-if="catalogWarnings.length" role="status">{{catalogWarnings.join(' · ')}}</p>
   <div class="finder-results finder-visual-results">
    <article v-for="item in items" :key="item.provider+':'+item.id" class="finder-result">
     <button class="finder-thumb" type="button" :disabled="busy" :aria-label="'Previsualizar '+item.title" @click="previewResult(item)">
      <img v-if="item.thumbnail&&!brokenThumbs[item.provider+':'+item.id]" :src="item.thumbnail" alt="" loading="lazy" referrerpolicy="no-referrer" @error="brokenThumbs[item.provider+':'+item.id]=true"/>
      <q-icon v-else :name="item.mime.startsWith('video/')?'movie':'music_note'" size="42px"/>
      <span class="finder-thumb-play"><q-icon name="play_arrow" size="22px"/></span><span v-if="mediaTime(item.duration)" class="finder-duration">{{mediaTime(item.duration)}}</span>
     </button>
     <div class="finder-result-body">
      <strong>{{item.title}}</strong>
      <p>{{item.creator|| (item.provider==='commons'?'Wikimedia Commons':'Openverse')}} · {{item.license}}<span v-if="item.size>0"> · {{bytes(item.size)}}</span></p>
      <p>{{item.mime.startsWith('video/')?'Video':'Audio'}} · {{item.provider==='commons'?'Wikimedia Commons':'Openverse'}}</p>
      <div class="finder-actions">
       <q-btn v-for="format in mediaResultFormats(item,mp4Supported)" :key="format" unelevated dense no-caps color="deep-orange" icon="download" :label="'Descargar '+format.toUpperCase()" :disable="busy" @click="downloadResult(item,format)"/>
       <q-btn flat dense no-caps icon="play_arrow" label="Vista previa" :disable="busy" @click="previewResult(item)"/>
       <q-btn flat round dense color="deep-orange" :icon="isFavorite(item)?'star':'star_border'" :aria-label="isFavorite(item)?'Retirar favorito':'Guardar favorito'" @click="favorite(item)"/>
      </div>
      <div class="finder-actions"><a :href="item.page" target="_blank" rel="noopener noreferrer">Fuente y licencia</a><a :href="item.url" target="_blank" rel="noopener noreferrer" download>Archivo original</a><q-btn v-if="diskSupported&&diskName(item.url)" dense flat no-caps label="Guardar original a disco" :disable="busy" @click="saveDirect(item.url)"/></div>
     </div>
    </article>
   </div>
   <p v-if="searched&&!items.length&&!busy">No hay resultados con las licencias y formatos compatibles. Prueba otro término.</p>
   <q-btn v-if="next!==null" flat no-caps color="deep-orange" label="Más resultados" :disable="busy" @click="search(false)"/>
  </section>
  <NexoraGoogleMedia v-else-if="mode==='google'"/>
  <section v-else-if="mode==='link'">
   <q-input v-model="link" dark outlined label="Enlace HTTPS directo al archivo" :disable="busy"/>
   <q-checkbox dark v-model="authorized" label="Tengo permiso para descargar y utilizar este archivo" :disable="busy"/>
   <div class="finder-actions"><q-btn unelevated no-caps color="deep-orange" icon="download" label="Preparar archivo" :disable="busy||!authorized||!link.trim()" @click="importLink(link)"/><a v-if="directUrl&&authorized" :href="directUrl" target="_blank" rel="noopener noreferrer" download>Abrir archivo en origen</a><q-btn v-if="diskSupported&&directUrl&&diskName(directUrl)" outline no-caps icon="save" label="Guardar directo a disco" :disable="busy||!authorized" @click="saveDirect(directUrl)"/></div>
   <p>El proveedor debe permitir acceso directo. Si el navegador bloquea la importación, descarga desde el proveedor y utiliza Mi equipo. No se evaden restricciones de acceso.</p>
  </section>
  <section v-else-if="mode==='local'"><q-file dark outlined :model-value="null" label="Selecciona video o audio propio" accept="video/*,audio/*,.ogg,.ogv,.mp3,.mp4,.webm,.wav,.m4a,.flac" :disable="busy" @update:model-value="setFile"/></section>
  <section v-else-if="mode==='history'">
   <div class="finder-actions"><strong>Historial local de descargas</strong><q-btn flat dense no-caps color="grey-4" icon="delete_outline" label="Limpiar historial" :disable="!history.length" @click="clearHistory"/></div>
   <p>Se conservan hasta 100 registros recientes de esta cuenta en este navegador, sin guardar los archivos ni sus enlaces. Borrar el historial no elimina archivos descargados.</p>
   <p v-if="!history.length">Todavía no hay descargas registradas.</p>
   <div class="finder-results"><article v-for="(entry,index) in history" :key="entry.at+'-'+index"><q-icon :name="entry.kind==='mp3'?'music_note':'download'" size="24px"/><div><strong>{{entry.name}}</strong><p>{{entry.kind.toUpperCase()}} · {{bytes(entry.bytes)}} · {{new Date(entry.at).toLocaleString()}}</p><p>{{historyLabels[entry.state]}} {{entry.detail}}</p></div></article></div>
  </section>
  <section v-else-if="mode==='favorites'">
   <strong>Recursos favoritos</strong><p>Se conservan hasta 200 referencias a las páginas originales y sus licencias. No se guardan archivos ni enlaces temporales de descarga.</p>
   <p v-if="!favorites.length">Marca la estrella de un resultado para guardarlo aquí.</p>
   <div class="finder-results"><article v-for="item in favorites" :key="item.key"><q-icon name="star" color="deep-orange" size="24px"/><div><strong>{{item.title}}</strong><p>{{item.license}} · {{item.provider==='commons'?'Wikimedia Commons':'Openverse'}}</p><div class="finder-actions"><a :href="item.page" target="_blank" rel="noopener noreferrer">Abrir fuente</a><q-btn flat dense no-caps label="Retirar favorito" @click="favorite(item)"/></div></div></article></div>
  </section>
  <section v-else-if="mode==='batch'">
   <strong>Cola de conversiones locales</strong>
   <p>Selecciona hasta 12 archivos propios o autorizados. Los trabajos se realizan uno a uno y se guardan en una carpeta de tu equipo; los originales se conservan.</p>
   <q-file dark outlined multiple v-model="batchFiles" label="Archivos del lote" accept="video/*,audio/*,.ogg,.ogv,.mp3,.mp4,.webm,.wav,.m4a,.flac" :max-files="mediaBatchLimit" :disable="busy"/>
   <div class="finder-actions"><q-select dark outlined dense v-model="batchFormat" :options="['mp3','mp4']" label="Formato de salida" :disable="busy"/><q-select v-if="batchFormat==='mp3'" dark outlined dense v-model="audioRate" label="Calidad MP3" emit-value map-options :options="[128,192,256,320].map(n=>({label:n+' kbps',value:n}))" :disable="busy"/><q-select v-else dark outlined dense v-model="quality" label="Resolución MP4" emit-value map-options :options="qualityOptions" :disable="busy"/>
   <q-btn unelevated color="deep-orange" icon="folder_open" no-caps label="Elegir carpeta y convertir lote" :disable="busy||!batchFiles?.length||!batchSupported||(batchFormat==='mp4'&&!mp4Supported)" @click="startBatch"/></div>
   <p v-if="!batchSupported">El guardado por lotes requiere un navegador compatible con el acceso a carpetas, como Chrome o Edge de escritorio.</p>
   <p v-if="batchJobs.length">{{batchJobs.filter(j=>['saved','review','failed','cancelled'].includes(j.status)).length}} / {{batchJobs.length}} trabajos finalizados.</p>
   <div class="finder-results"><article v-for="job in batchJobs" :key="job.id"><q-icon name="task" size="24px"/><div><strong>{{job.name}}</strong><p>{{batchLabels[job.status]}} · {{bytes(job.size)}}</p><q-linear-progress v-if="job.status==='running'" color="deep-orange" :value="job.progress"/><p v-if="job.output">{{job.output}}</p><p v-if="job.error" class="finder-error">{{job.error}}</p></div></article></div>
  </section>
  <div v-if="busy" class="finder-actions"><q-linear-progress class="finder-progress" color="deep-orange" :value="progress" :indeterminate="indeterminate"/><q-btn flat no-caps label="Cancelar" @click="cancel"/></div>
  <p v-if="status" role="status">{{status}}</p><p v-if="error" role="alert" class="finder-error">{{error}}</p>
  <section v-if="file" class="finder-file">
   <strong>{{file.name}}</strong><p>{{bytes(file.size)}} · {{file.type}}</p>
   <video v-if="file.type.startsWith('video/')" :src="previewUrl" controls playsinline preload="metadata" @loadedmetadata="duration=$event.target.duration"/>
   <audio v-else :src="previewUrl" controls preload="metadata" @loadedmetadata="duration=$event.target.duration"/>
   <div class="finder-actions"><q-btn unelevated color="deep-orange" no-caps icon="download" :label="'Descargar '+(mediaFormat(file.type)||'original').toUpperCase()" :disable="busy" @click="download(file)"/><q-btn outline color="deep-orange" no-caps icon="content_cut" label="Enviar a Video Lab" :disable="busy||!editorCompatible" @click="$emit('edit',file)"/></div>
   <div v-if="file.type.startsWith('video/')" class="finder-actions"><q-select dark dense outlined v-model="quality" label="Resolución MP4" emit-value map-options :options="qualityOptions" :disable="busy"/><q-btn outline color="deep-orange" no-caps label="Convertir y descargar MP4" :disable="busy||!mp4Supported||!Number.isFinite(duration)||duration<.5||duration>300" @click="convertMp4"/><q-btn v-if="diskSupported" outline color="deep-orange" no-caps icon="save" label="MP4 directo a disco" :disable="busy||!mp4Supported||!Number.isFinite(duration)||duration<.5||duration>longExportLimit" @click="convertLongMp4"/></div>
   <p v-if="file.type.startsWith('video/')">Conversión MP4 local de hasta 5 minutos en memoria o 30 minutos directo a disco en navegadores compatibles. Se conserva el original.</p>
   <div class="finder-actions"><q-select dark dense outlined v-model="audioRate" label="Calidad MP3" emit-value map-options :options="[128,192,256,320].map(n=>({label:n+' kbps',value:n}))" :disable="busy"/><q-btn outline color="deep-orange" no-caps icon="music_note" label="Extraer y descargar MP3" :disable="busy||!mp3Eligible" @click="convertMp3"/></div>
   <p>MP3 local: hasta 128 MiB y 20 minutos, audio mono o estéreo decodificable. No se sube al servidor. <a href="/nexora-media-licenses.txt" target="_blank" rel="noopener noreferrer">Licencia del codificador</a>.</p>
   <p v-if="diskSupported">Los enlaces directos compatibles se pueden guardar sin cargar el archivo entero en memoria. La capacidad depende de tu disco y del proveedor.</p>
  </section>
  <q-btn flat no-caps color="grey-4" icon="collections" label="Buscar en mi biblioteca Nexora" :disable="busy" @click="$emit('library')"/>
 </div>
</template>
<script setup>
import {ref,computed,onBeforeUnmount} from 'vue'
import NexoraGoogleMedia from './NexoraGoogleMedia.vue'
import {commonsQuery,parseCommonsResults,safeMediaLink,fetchMediaFile,mediaFormat,mediaLocalLimit,mediaFilename,openverseQuery,parseOpenverseResults,directMediaName,streamMediaToDisk,mediaTime,mediaResultFormats} from '../services/nexoraMediaFinder.js'
import {renderTrim} from '../services/sensacionesTrim.js'
import {createLongChunkSink,verifyLongFile,inspectLongVideo,longExportLimit} from '../services/nexoraLongExport.js'
import {encodeMp3,mp3InputLimit,mp3DurationLimit} from '../services/nexoraMp3.js'
import {readMediaHistory,addMediaHistory,clearMediaHistory} from '../services/nexoraMediaHistory.js'
import {readMediaFavorites,toggleMediaFavorite} from '../services/nexoraMediaFavorites.js'
import {makeMediaBatch,runMediaBatch,probeMediaDuration,mediaBatchLimit} from '../services/nexoraMediaBatch.js'
const props=defineProps({userId:[String,Number]})
function historyStorage(){try{return window.localStorage}catch{return null}}
const history=ref(readMediaHistory(historyStorage(),props.userId)),favorites=ref(readMediaFavorites(historyStorage(),props.userId))
function favorite(item){if(!toggleMediaFavorite(historyStorage(),props.userId,{...item,provider:item.provider||lastProvider})){error.value='No se pudo guardar el favorito en este navegador.';return}favorites.value=readMediaFavorites(historyStorage(),props.userId)}
function isFavorite(item){return favorites.value.some(f=>f.key===(item.provider||lastProvider)+':'+String(item.id))}
const historyLabels={requested:'Descarga solicitada al navegador.',saved:'Guardado confirmado.',review:'Guardado; revisar reproducción.'}
function recordHistory(name,kind,bytes,state,detail=''){addMediaHistory(historyStorage(),props.userId,{name,kind,bytes,state,detail,at:Date.now()});history.value=readMediaHistory(historyStorage(),props.userId)}
function clearHistory(){if(window.confirm('¿Limpiar el historial local de esta cuenta?')){clearMediaHistory(historyStorage(),props.userId);history.value=readMediaHistory(historyStorage(),props.userId)}}
defineEmits(['edit','library'])
const brokenThumbs=ref({}),catalogWarnings=ref([]),provider=ref('all'),audioRate=ref(192),mode=ref('search'),query=ref(''),kind=ref('video'),items=ref([]),next=ref(null),searched=ref(false),link=ref(''),authorized=ref(false)
const busy=ref(false),progress=ref(0),indeterminate=ref(true),status=ref(''),error=ref(''),file=ref(null),previewUrl=ref(''),duration=ref(0),quality=ref(720)
const qualityOptions=[{label:'360p',value:360},{label:'480p',value:480},{label:'720p HD',value:720},{label:'1080p Full HD',value:1080}]
const mp4Supported=typeof MediaRecorder!=='undefined'&&MediaRecorder.isTypeSupported('video/mp4')
const editorCompatible=computed(()=>['video/mp4','video/webm'].includes(file.value?.type)&&file.value.size<=mediaLocalLimit)
const diskSupported=typeof window.showSaveFilePicker==='function'
const batchSupported=typeof window.showDirectoryPicker==='function'
const batchFiles=ref([]),batchJobs=ref([]),batchFormat=ref('mp3')
const batchLabels={pending:'En espera',running:'Procesando',saved:'Guardado',review:'Guardado; revisar reproducción',failed:'Falló',cancelled:'Cancelado'}
const mp3Eligible=computed(()=>!!file.value&&file.value.size<=mp3InputLimit&&Number.isFinite(duration.value)&&duration.value>0&&duration.value<=mp3DurationLimit)
function diskName(url){try{return directMediaName(url)}catch{return null}}
function resetSearch(){items.value=[];next.value=null;searched.value=false;brokenThumbs.value={};catalogWarnings.value=[]}
const youtubeSearch=computed(()=>'https://www.youtube.com/results?'+new URLSearchParams({search_query:query.value.trim()}))
const directUrl=computed(()=>{try{return safeMediaLink(link.value)}catch{return null}})
let controller=null,disposed=false,lastQuery='',lastKind='',lastProvider='commons'
function cancel(){controller?.abort()}
function bytes(value){return Number.isFinite(value)?(value/1048576).toFixed(1)+' MiB':'Tamaño desconocido'}
function setFile(f){
 if(!f||disposed)return
 if(!mediaFormat(f.type)){error.value='Formato multimedia no compatible.';return}
 if(previewUrl.value)URL.revokeObjectURL(previewUrl.value)
 file.value=f;duration.value=0;previewUrl.value=URL.createObjectURL(f);error.value=''
}
function download(f,kind='original',detail=''){const url=URL.createObjectURL(f),a=document.createElement('a');a.href=url;a.download=mediaFilename(f.name);a.click();recordHistory(a.download,kind,f.size,'requested',detail);setTimeout(()=>URL.revokeObjectURL(url),30000)}
async function run(task){
 if(busy.value||disposed)return
 controller=new AbortController();busy.value=true;error.value='';status.value='';progress.value=0;indeterminate.value=true
 try{await task(controller.signal)}catch(e){if(!disposed){status.value='';error.value=controller.signal.aborted?'Operación cancelada.':(e.message||'No se pudo completar la operación.')}}
 finally{controller=null;if(!disposed)busy.value=false}
}
function search(reset){return run(async signal=>{
 if(reset){lastQuery=query.value;lastKind=kind.value;lastProvider=provider.value;resetSearch()}
 const providers=lastProvider==='all'?['commons','openverse']:[lastProvider]
 const cursors=reset?Object.fromEntries(providers.map(p=>[p,p==='commons'?0:1])):next.value
 const active=providers.filter(p=>cursors?.[p]!=null)
 const results=await Promise.allSettled(active.map(async p=>{
  const response=await fetch(p==='openverse'?openverseQuery(lastQuery,cursors[p]):commonsQuery(lastQuery,lastProvider==='all'?'video':lastKind,cursors[p]),{signal,credentials:'omit',referrerPolicy:'no-referrer'})
  if(!response.ok)throw Error('HTTP '+response.status)
  const raw=await response.json(),page=p==='openverse'?parseOpenverseResults(raw):parseCommonsResults(raw,lastProvider==='all'?'video':lastKind)
  return {provider:p,page}
 }))
 if(disposed||signal.aborted)return
 const ids=new Set(items.value.map(x=>x.provider+':'+x.id)),newItems=[],newCursors={},warnings=[]
 for(let i=0;i<results.length;i++){
  const result=results[i],p=active[i]
  if(result.status==='rejected'){warnings.push((p==='commons'?'Wikimedia Commons':'Openverse')+': no respondió');continue}
  const {page}=result.value;newCursors[p]=page.next
  for(const item of page.items){const id=p+':'+item.id;if(!ids.has(id)){ids.add(id);newItems.push({...item,provider:p})}}
 }
 catalogWarnings.value=warnings
 items.value=[...items.value,...newItems];next.value=Object.values(newCursors).some(n=>n!==null)?newCursors:null;searched.value=true;status.value=items.value.length+' resultados disponibles'
 if(active.length&&warnings.length===active.length)throw Error('Las fuentes no respondieron. Comprueba tu conexión e intenta nuevamente.')
})}
function previewResult(item){return importLink(item.url,item.title)}
function downloadResult(item,format){return run(async signal=>{
 if(!mediaResultFormats(item,mp4Supported).includes(format))throw Error('Formato no disponible.')
 status.value='Obteniendo '+item.title+'…'
 const source=await fetchMediaFile(item.url,{signal,name:item.title,onProgress:({received,total})=>{indeterminate.value=!total;progress.value=total?Math.min(1,received/total):0;status.value='Recibido: '+bytes(received)}})
 if(disposed||signal.aborted)return
 if(mediaFormat(source.type)===format){download(source,format,'Original');status.value='Descarga solicitada al navegador.';return}
 const seconds=await probeMediaDuration(source,{signal})
 if(signal.aborted||disposed)return
 indeterminate.value=false;progress.value=0;status.value='Convirtiendo a '+format.toUpperCase()+'…'
 let output
 if(format==='mp3')output=await encodeMp3(source,{duration:seconds,bitrate:audioRate.value,signal,onProgress:p=>{progress.value=p}})
 else{
  if(!source.type.startsWith('video/')||seconds<.5||seconds>300)throw Error('MP4 directo desde resultados: hasta 5 minutos. Usa Vista previa o Mi equipo para convertir videos de hasta 30 minutos a disco.')
  const result=await renderTrim({source,start:0,end:seconds,maxHeight:quality.value,outputFormat:'mp4',signal,onProgress:p=>{progress.value=p}})
  if(result.type!=='video/mp4'||!result.size)throw Error('El codificador no generó MP4.')
  output=new File([result],mediaFilename(source.name).replace(/\\.[^.]+$/,'')+'.mp4',{type:'video/mp4'})
 }
 if(!disposed&&!signal.aborted){download(output,format,format==='mp3'?audioRate.value+' kbps':quality.value+'p');status.value=format.toUpperCase()+' generado. Revisa tu descarga.'}
})}
function importLink(url,name){return run(async signal=>{
 status.value='Descargando archivo al navegador…'
 const f=await fetchMediaFile(url,{signal,name,onProgress:({received,total})=>{indeterminate.value=!total;progress.value=total?received/total:0;status.value='Recibido: '+bytes(received)}})
 if(!disposed&&!signal.aborted){setFile(f);status.value='Archivo preparado localmente.'}
})}
function saveDirect(url){return run(async signal=>{
 const name=directMediaName(url);if(!name||!diskSupported)throw Error('Guardado directo no disponible.')
 const handle=await window.showSaveFilePicker({suggestedName:name})
 status.value='Guardando archivo directamente en tu equipo…'
 const received=await streamMediaToDisk(url,handle,{signal,onProgress:({received,total})=>{indeterminate.value=!total;progress.value=total?received/total:0;status.value='Guardado: '+bytes(received)}})
 if(!disposed){status.value='Archivo guardado: '+bytes(received);recordHistory(name,'disk',received,'saved')}
})}
function startBatch(){return run(async signal=>{
 const format=batchFormat.value,rate=audioRate.value,height=quality.value
 if(!batchSupported||format==='mp4'&&!mp4Supported)throw Error('Conversión por lotes no disponible en este navegador.')
 const jobs=makeMediaBatch(batchFiles.value,format),batchId=crypto.randomUUID()
 const directory=await window.showDirectoryPicker({mode:'readwrite'})
 if(signal.aborted)return
 batchJobs.value=jobs.map(({file,...job})=>job);batchFiles.value=[]
 const check=()=>{if(signal.aborted)throw new DOMException('Cancelado','AbortError')}
 indeterminate.value=false;status.value='Procesando lote local…'
 await runMediaBatch(jobs,{format,signal,batchId,onChange:job=>{
  if(disposed)return
  const {file,...view}=job;batchJobs.value[job.id-1]=view
  progress.value=jobs.reduce((sum,j)=>sum+(['saved','review','failed','cancelled'].includes(j.status)?1:j.progress),0)/jobs.length
 },process:async(input,name,{onProgress})=>{
  check()
  if(format==='mp3'&&input.size>mp3InputLimit)throw Error('MP3: el archivo supera 128 MiB.')
  if(format==='mp4'&&input.size>mediaLocalLimit)throw Error('MP4: el archivo supera 2 GiB.')
  const seconds=await probeMediaDuration(input,{signal})
  if(format==='mp4'&&(seconds<.5||seconds>longExportLimit))throw Error('MP4: máximo 30 minutos por archivo.')
  check()
  const audio=format==='mp3'?await encodeMp3(input,{duration:seconds,bitrate:rate,signal,onProgress}):null
  check()
  try{await directory.getFileHandle(name);throw Error('El destino ya existe. No se sobrescribirá.')}catch(e){if(e.name!=='NotFoundError')throw e}
  const handle=await directory.getFileHandle(name,{create:true}),writer=await handle.createWritable()
  let total,review=false
  try{
   if(audio){await writer.write(audio);total=audio.size}
   else{
    const sink=createLongChunkSink(writer,{signal}),result=await renderTrim({source:input,start:0,end:seconds,maxHeight:height,outputFormat:'mp4',diskSink:sink,signal,onProgress})
    if(result.type!=='video/mp4')throw Error('Salida no compatible.')
    total=result.bytes
   }
   check();await writer.close()
  }catch(e){try{await writer.abort()}catch{/* already closed */}throw e}
  const saved=await verifyLongFile(handle,total)
  if(!audio){try{review=(await inspectLongVideo(saved,seconds,{signal})).status!=='metadata-ok'}catch{review=true}}
  if(!disposed)recordHistory(name,format,total,review?'review':'saved',format==='mp3'?rate+' kbps':height+'p')
  return {bytes:total,review}
 }})
 if(!disposed){batchJobs.value=jobs.map(({file,...job})=>job);status.value=signal.aborted?'Lote cancelado. Los archivos ya guardados se conservan.':'Lote finalizado. Revisa el estado de cada archivo.'}
})}
function convertMp3(){return run(async signal=>{
 const original=file.value;indeterminate.value=false;status.value='Extrayendo audio y codificando MP3…'
 const result=await encodeMp3(original,{duration:duration.value,bitrate:audioRate.value,signal,onProgress:p=>{progress.value=p}})
 if(!disposed&&!signal.aborted){download(result,'mp3',audioRate.value+' kbps');status.value='MP3 generado · '+bytes(result.size)+'. Revisa tu descarga.'}
})}
function convertLongMp4(){return run(async signal=>{
 const original=file.value,seconds=duration.value
 if(!original||!diskSupported||!mp4Supported||!Number.isFinite(seconds)||seconds<.5||seconds>longExportLimit)throw Error('MP4 directo a disco no disponible.')
 const name=mediaFilename(original.name).replace(/\.[^.]+$/,'')+'-'+quality.value+'p.mp4'
 const handle=await window.showSaveFilePicker({suggestedName:name,types:[{description:'Video MP4',accept:{'video/mp4':['.mp4']}}]})
 const writer=await handle.createWritable(),sink=createLongChunkSink(writer,{signal})
 try{
  indeterminate.value=false;status.value='Convirtiendo MP4 directo a disco. Mantén la pestaña visible.'
  const result=await renderTrim({source:original,start:0,end:seconds,maxHeight:quality.value,outputFormat:'mp4',diskSink:sink,signal,onProgress:p=>{progress.value=p}})
  if(result.type!=='video/mp4')throw Error('El codificador no generó MP4.')
  if(signal.aborted)throw new DOMException('Cancelado','AbortError')
  await writer.close()
  const saved=await verifyLongFile(handle,result.bytes),inspection=await inspectLongVideo(saved,seconds,{signal})
  if(!disposed)recordHistory(name,'mp4',result.bytes,inspection.status==='metadata-ok'?'saved':'review',quality.value+'p')
  if(!disposed)status.value=inspection.status==='metadata-ok'?'MP4 guardado; tamaño, primer fotograma y duración comprobados: '+bytes(result.bytes):'Archivo guardado, pero reproducción o duración no verificadas. Revisa el video antes de usarlo.'
 }catch(e){try{await writer.abort()}catch{/* writer may be closed */}throw e}
})}
function convertMp4(){return run(async signal=>{
 const original=file.value
 if(!mp4Supported||!original||!Number.isFinite(duration.value))throw Error('MP4 no disponible en este navegador.')
 indeterminate.value=false;status.value='Convirtiendo video localmente. Mantén esta pestaña visible.'
 const result=await renderTrim({source:original,start:0,end:duration.value,maxHeight:quality.value,outputFormat:'mp4',signal,onProgress:p=>{progress.value=p}})
 if(result.type!=='video/mp4'||!result.size)throw Error('El codificador no generó MP4.')
 if(!disposed&&!signal.aborted){const f=new File([result],mediaFilename(original.name).replace(/\.[^.]+$/,'')+'.mp4',{type:'video/mp4'});download(f,'mp4',quality.value+'p');status.value='MP4 generado. Revisa tu descarga.'}
})}
onBeforeUnmount(()=>{disposed=true;controller?.abort();if(previewUrl.value)URL.revokeObjectURL(previewUrl.value)})
</script>
<style scoped>
.finder :deep(.q-btn-toggle){flex-wrap:wrap}.finder{display:grid;gap:18px;min-width:0}.finder header{display:flex;align-items:center;gap:12px}.finder h2{font-size:24px;margin:0}.finder p{color:#c7c7cf;font-size:13px;margin:8px 0;overflow-wrap:anywhere}.finder section{display:grid;gap:12px;padding:16px;background:#191b20;border:1px solid #41434a;border-radius:10px;min-width:0}.finder-search{display:grid;grid-template-columns:minmax(0,1fr) 130px auto;gap:8px}.finder-results{display:grid;gap:8px}.finder-results article{display:flex;align-items:flex-start;gap:10px;border:1px solid #41434a;border-radius:8px;padding:12px;min-width:0}.finder-results article>div{min-width:0}.finder strong{overflow-wrap:anywhere}.finder-actions{display:flex;align-items:center;flex-wrap:wrap;gap:10px}.finder a{color:#16d3d6;text-decoration:underline}.finder-progress{flex:1;min-width:100px}.finder-error{color:#ff9e9e!important}.finder-file video,.finder-file audio{width:100%;max-width:720px}.finder-file video{max-height:360px;background:black}.finder-file .q-select{min-width:150px}@media(max-width:600px){.finder-search{grid-template-columns:1fr}.finder section{padding:10px}}
.finder-search-options .q-select{min-width:150px}.finder-result{display:grid!important;grid-template-columns:minmax(160px,260px) minmax(0,1fr);gap:16px!important}.finder-thumb{position:relative;display:grid;place-items:center;aspect-ratio:16/9;min-width:0;background:#0b0c0e;color:#16d3d6;border:0;border-radius:10px;overflow:hidden;cursor:pointer}.finder-thumb img{position:absolute;width:100%;height:100%;object-fit:cover}.finder-thumb-play{position:absolute;left:10px;bottom:10px;background:#111c;color:white;border-radius:100%;padding:5px}.finder-duration{position:absolute;right:6px;bottom:6px;background:#111d;color:white;border-radius:4px;padding:2px 6px;font-size:12px}.finder-result-body{min-width:0}.finder-result-body strong{font-size:16px}.finder-result-body .finder-actions{margin-top:9px}@media(max-width:600px){.finder-result{grid-template-columns:minmax(0,1fr)}.finder-thumb{width:100%}}
</style>
