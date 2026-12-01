<template>
 <q-card dark class="video-composition">
  <header><div><small>NEXORA / MULTI VIDEO</small><h2>Composición simultánea de videos</h2></div><q-btn flat round icon="close" aria-label="Cerrar composición de videos" :disable="busy" @click="close"/></header>
  <q-banner v-if="error" dense class="bg-negative text-white">{{error}}</q-banner>
  <div class="vc-work"><main><canvas ref="canvas" aria-label="Vista previa de videos simultáneos"/><p>Salida experimental de 720 px de alto, con mezcla de audio opcional. La grabación es local y en tiempo real.</p><q-linear-progress v-if="busy&&exporting" :value="progress" color="deep-orange"/></main>
  <aside><q-select dark outlined dense :model-value="settings.template" :options="templates" option-label="label" option-value="id" emit-value map-options label="Composición" :disable="busy||playing" @update:model-value="switchTemplate"/>
   <p>Hasta 4 videos MP4/WebM, 100 MiB por clip y 1920 × 1080 píxeles de área equivalente por clip. Se usa el inicio de cada video. Hasta 120 segundos; se conserva el límite de 100 MiB para la salida. Arrastra el encabezado de una pista sobre otra para intercambiarlas.</p>
   <div v-for="(_,i) in settings.slots" :key="i" class="vc-slot" @dragover.prevent @drop.prevent="dropSlot(i)"><div class="vc-order"><span :draggable="!busy&&!playing&&!!names[i]" @dragstart="e=>startDrag(e,i)" @dragend="dragFrom=-1">Pista {{i+1}}</span><div><q-btn flat dense round icon="arrow_upward" :aria-label="'Subir pista '+(i+1)" :disable="busy||playing||i===0||!names[i]||!names[i-1]" @click="swapSlots(i,i-1)"/><q-btn flat dense round icon="arrow_downward" :aria-label="'Bajar pista '+(i+1)" :disable="busy||playing||i===settings.slots.length-1||!names[i]||!names[i+1]" @click="swapSlots(i,i+1)"/></div></div><q-file dark outlined dense :model-value="null" accept=".mp4,.webm" :max-file-size="multiVideoMaxBytes" :label="'Video '+(i+1)" :disable="busy||playing" @update:model-value="file=>load(i,file)"/><div v-if="names[i]" class="vc-file"><span>{{names[i]}}</span><q-btn flat dense round icon="delete_outline" :aria-label="'Quitar video '+(i+1)" :disable="busy||playing" @click="remove(i)"/></div><template v-if="names[i]"><div v-for="control in controls" :key="control.key"><label>{{control.label}}</label><q-slider dark color="deep-orange" v-model="settings.slots[i][control.key]" :min="control.min" :max="control.max" :step=".05" :disable="busy||playing" :aria-label="control.label+' de video '+(i+1)"/></div><label>Volumen del clip · {{Math.round(audioGains[i]*100)}}%</label><q-slider dark color="deep-orange" v-model="audioGains[i]" :min="0" :max="1" :step=".05" :disable="busy||playing" :aria-label="'Volumen del video '+(i+1)"/><q-btn flat dense no-caps icon="volume_off" label="Silenciar pista" :disable="busy||playing||!audioGains[i]" @click="audioGains[i]=0"/></template></div>
   <p>Los videos comienzan silenciados. Ajusta el volumen de cada pista para activar la mezcla. Si varias pistas suenan, el nivel total se normaliza.</p><q-btn flat dense no-caps label="Silenciar todos" icon="volume_off" :disable="busy||playing" @click="audioGains=[0,0,0,0]"/>
   <template v-if="settings.template==='before-after'"><q-input dark dense outlined v-model="settings.before" maxlength="60" label="Etiqueta izquierda" :disable="busy||playing"/><q-input dark dense outlined v-model="settings.after" maxlength="60" label="Etiqueta derecha" :disable="busy||playing"/><q-slider dark color="deep-orange" v-model="settings.split" :min=".2" :max=".8" :step=".01" :disable="busy||playing" aria-label="División"/></template>
   <q-input v-if="settings.template==='polaroid-stack'" dark dense outlined v-model="settings.caption" maxlength="60" label="Texto" :disable="busy||playing"/>
   <template v-if="settings.template!=='before-after'"><label>Intensidad de estilo · {{settings.strength}}%</label><q-slider dark color="deep-orange" v-model="settings.strength" :min="0" :max="100" :step="1" :disable="busy||playing"/></template>
   <q-select dark dense outlined v-model="requested" :options="multiVideoDurations" label="Duración máxima (s)" :disable="busy||playing"/><p v-if="ready">Duración prevista: {{duration.toFixed(1)}} s (no supera el clip más corto).</p>
   <q-expansion-item icon="folder_copy" label="Respaldo y recuperación"><p>El proyecto JSON conserva encuadres, audio, duración y referencias de los originales. No incluye videos.</p><q-btn outline color="deep-orange" icon="save" label="Descargar proyecto JSON" no-caps :disable="busy||playing||!ready" @click="saveProject"/><q-file dark dense outlined :model-value="null" accept=".json,application/json" :max-file-size="multiVideoProjectLimit" label="Restaurar JSON" :disable="busy||playing||!ready" @update:model-value="restoreProjectFile"/><q-toggle dark v-model="autoSave" label="Guardar borrador local automáticamente" :disable="busy||playing" @update:model-value="setAutoSave"/><q-btn v-if="draftAvailable" flat dense no-caps icon="restore" label="Recuperar borrador local" :disable="busy||playing||!ready" @click="restoreDraft"/><p>Abre la plantilla y los originales en el orden guardado antes de restaurar. El borrador se guarda en este navegador, no en el servidor.</p><p v-if="projectStatus" role="status">{{projectStatus}}</p></q-expansion-item>
   <q-btn outline color="deep-orange" :icon="playing?'stop':'play_arrow'" :label="playing?'Detener':'Reproducir vista previa'" no-caps :disable="busy||!ready" @click="playing?pause():play()"/>
   <q-btn unelevated color="deep-orange" icon="movie" label="Exportar composición" no-caps :disable="busy||playing||!ready||!supported" @click="exportVideo"/><q-btn v-if="exporting" flat color="negative" label="Cancelar" no-caps @click="controller?.abort()"/>
   <q-btn v-if="result" outline color="deep-orange" icon="download" label="Descargar video" no-caps :disable="busy||playing" @click="download"/><video v-if="resultUrl" :src="resultUrl" controls playsinline class="vc-result"/>
   <p v-if="!supported">Este navegador no admite MediaRecorder o captura Canvas.</p><p v-if="status" role="status">{{status}}</p><p>Audio por pista con nivel total limitado; sincronización aproximada, no exacta por fotograma. Revisa y descarga el resultado antes de cerrar. No se suben los archivos.</p>
  </aside></div>
 </q-card>
</template>
<script setup>
import {ref,computed,watch,onMounted,onBeforeUnmount,nextTick} from 'vue'
import {multiPhotoTemplates,cleanMultiPhotoSettings,drawMultiPhoto} from '../services/nexoraMultiPhoto'
import {multiVideoMaxBytes,multiVideoSize,multiVideoDuration,multiVideoMime,seekMultiVideo,recordMultiVideo} from '../services/nexoraMultiVideo'
import {multiVideoGains,syncMultiVideo} from '../services/nexoraMultiVideoAudio'
import {multiVideoDraftKey,multiVideoProjectLimit,multiVideoDurations,makeMultiVideoProject,readMultiVideoProject,verifyMultiVideoSources,swapVideoSlots} from '../services/nexoraMultiVideoProject'
const emit=defineEmits(['close']),templates=multiPhotoTemplates
const canvas=ref(null),settings=ref(cleanMultiPhotoSettings({template:'before-after'})),names=ref([]),requested=ref(10),busy=ref(false),playing=ref(false),exporting=ref(false),progress=ref(0),error=ref(''),status=ref(''),result=ref(null),resultUrl=ref('')
const audioGains=ref([0,0,0,0]),autoSave=ref(false),draftAvailable=ref(false),projectStatus=ref('')
const sourceFiles=[null,null,null,null]
let draftTimer=0,draftRevision=0,dragFrom=-1
const videos=[null,null,null,null],urls=['','','',''],durations=ref([])
const supported=typeof HTMLCanvasElement!=='undefined'&&!!HTMLCanvasElement.prototype.captureStream&&!!multiVideoMime()
const ready=computed(()=>settings.value.slots.every((_,i)=>!!names.value[i]))
const duration=computed(()=>ready.value?multiVideoDuration(durations.value.slice(0,settings.value.slots.length),requested.value):0)
const controls=[{key:'zoom',label:'Zoom',min:1,max:3},{key:'x',label:'Horizontal',min:-1,max:1},{key:'y',label:'Vertical',min:-1,max:1}]
let disposed=false,frame=0,controller=null,downloaded=false,playRevision=0
function activeVideos(){return videos.slice(0,settings.value.slots.length)}
function render(t=0){if(disposed||!canvas.value)return;const c=canvas.value,d=multiVideoSize(settings.value.template);if(c.width!==d.width||c.height!==d.height){c.width=d.width;c.height=d.height}drawMultiPhoto(c.getContext('2d',{alpha:false}),videos.map(v=>v?.readyState>=2?v:null),settings.value,true,{time:t,animated:playing.value})}
function discard(){if(resultUrl.value)URL.revokeObjectURL(resultUrl.value);resultUrl.value='';result.value=null;downloaded=false;status.value=''}
function release(i){const v=videos[i];if(v){v.pause();v.removeAttribute('src');v.load()}if(urls[i])URL.revokeObjectURL(urls[i]);videos[i]=null;urls[i]='';sourceFiles[i]=null;names.value[i]='';durations.value[i]=0;audioGains.value[i]=0}
function startDrag(e,i){if(busy.value||playing.value||!names.value[i]){e.preventDefault();return}dragFrom=i;e.dataTransfer?.setData('text/plain','nexora-slot');if(e.dataTransfer)e.dataTransfer.effectAllowed='move'}
function dropSlot(i){const from=dragFrom;dragFrom=-1;if(from>=0)swapSlots(from,i)}
function swapSlots(a,b){
 if(busy.value||playing.value||a===b||!names.value[a]||!names.value[b])return
 for(const arr of [videos,urls,sourceFiles]){[arr[a],arr[b]]=[arr[b],arr[a]]}
 names.value=swapVideoSlots(names.value,a,b);durations.value=swapVideoSlots(durations.value,a,b);audioGains.value=swapVideoSlots(audioGains.value,a,b);settings.value.slots=swapVideoSlots(settings.value.slots,a,b)
 discard();render()
}
function snapshotProject(){
 const s=cleanMultiPhotoSettings(settings.value),n=s.slots.length
 return {files:sourceFiles.slice(0,n),settings:s,requested:requested.value,audio:audioGains.value.slice(0,n)}
}
function buildProject(s){return makeMultiVideoProject(s.files,s.settings,s.requested,s.audio)}
function scheduleDraft(){
 clearTimeout(draftTimer);const revision=++draftRevision
 if(!autoSave.value||!ready.value||disposed||busy.value||playing.value)return
 draftTimer=setTimeout(async()=>{
  try{const project=await buildProject(snapshotProject());if(disposed||revision!==draftRevision||!autoSave.value||busy.value||playing.value)return;localStorage.setItem(multiVideoDraftKey,JSON.stringify(project));draftAvailable.value=true;projectStatus.value='Borrador local guardado. Conserva los originales.'}
  catch(e){if(!disposed&&revision===draftRevision)projectStatus.value=e.message||'No se pudo guardar el borrador.'}
 },800)
}
function setAutoSave(enabled){
 if(enabled&&draftAvailable.value&&!window.confirm('El guardado automático puede reemplazar el borrador anterior. ¿Activarlo?')){autoSave.value=false;return}
 autoSave.value=enabled;scheduleDraft()
}
async function saveProject(){
 if(busy.value||playing.value||!ready.value)return;busy.value=true;error.value=''
 try{const project=await buildProject(snapshotProject());if(disposed)return;const u=URL.createObjectURL(new Blob([JSON.stringify(project,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='nexora-multi-video-proyecto.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);projectStatus.value='Proyecto JSON descargado. Conserva los videos originales.'}catch(e){if(!disposed)error.value=e.message}finally{busy.value=false}
}
async function restoreProject(text){
 const p=readMultiVideoProject(text)
 if(p.settings.template!==settings.value.template)throw Error('Selecciona primero la plantilla guardada.')
 await verifyMultiVideoSources(p,snapshotProject().files)
 if(disposed||!window.confirm('¿Restaurar encuadres, volumen y duración guardados?'))return
 settings.value=p.settings;requested.value=p.requested;audioGains.value=[...p.audioGains,...Array(4-p.audioGains.length).fill(0)];await nextTick();projectStatus.value='Proyecto recuperado.'
}
async function restoreProjectFile(file){
 if(!file||busy.value||playing.value||!ready.value)return;busy.value=true;error.value=''
 try{if(file.size>multiVideoProjectLimit)throw Error('Proyecto demasiado grande.');await restoreProject(await file.text())}catch(e){if(!disposed)error.value=e.message}finally{busy.value=false}
}
async function restoreDraft(){
 if(busy.value||playing.value||!ready.value)return;busy.value=true;error.value=''
 try{await restoreProject(localStorage.getItem(multiVideoDraftKey)||'')}catch(e){if(!disposed)error.value=e.message||'No se pudo recuperar el borrador.'}finally{busy.value=false}
}
function pause(){++playRevision;playing.value=false;cancelAnimationFrame(frame);videos.forEach(v=>{if(v){v.pause();v.playbackRate=1;v.muted=true}})}
function switchTemplate(id){if(busy.value||playing.value||id===settings.value.template)return;const next=cleanMultiPhotoSettings({template:id});for(let i=next.slots.length;i<4;i++)release(i);settings.value=next;discard()}
function remove(i){if(busy.value||playing.value)return;release(i);discard();render()}
async function load(i,file){
 if(!file||busy.value||playing.value||i>=settings.value.slots.length)return
 busy.value=true;error.value='';let v,u=''
 try{
  if(!['video/mp4','video/webm'].includes(file.type)||file.size<=0||file.size>multiVideoMaxBytes)throw Error('Video inválido.')
  v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';u=URL.createObjectURL(file)
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>finish(Error('No se pudo cargar el video.')),12000);const finish=e=>{clearTimeout(timer);v.onloadeddata=null;v.onerror=null;e?reject(e):resolve()};v.onloadeddata=()=>finish();v.onerror=()=>finish(Error('Formato de video no admitido.'));v.src=u})
  if(disposed)return
  if(!Number.isFinite(v.duration)||v.duration<1||!v.videoWidth||!v.videoHeight||v.videoWidth*v.videoHeight>1920*1080)throw Error('Se necesita un video de al menos 1 segundo y hasta 2,07 MP por fotograma.')
  release(i);videos[i]=v;urls[i]=u;sourceFiles[i]=file;v=null;u='';names.value[i]=file.name;durations.value[i]=videos[i].duration;settings.value.slots[i]={zoom:1,x:0,y:0};discard();await nextTick();render()
 }catch(e){if(!disposed)error.value=e.message}finally{if(v){v.pause();v.removeAttribute('src');v.load()}if(u)URL.revokeObjectURL(u);busy.value=false}
}
async function play(){
 if(busy.value||playing.value||!ready.value)return
 const rev=++playRevision;playing.value=true;error.value=''
 try{const vs=activeVideos(),gains=multiVideoGains(audioGains.value,vs.length);vs.forEach((v,i)=>{v.volume=gains[i];v.muted=!gains[i];v.playbackRate=1});await Promise.all(vs.map(v=>seekMultiVideo(v,0)));if(disposed||rev!==playRevision)return;await Promise.all(vs.map(v=>v.play()));if(disposed||rev!==playRevision){vs.forEach(v=>v.pause());return}const start=performance.now(),tick=()=>{if(!playing.value||rev!==playRevision)return;const t=(performance.now()-start)/1000;try{syncMultiVideo(vs);render(t);if(t>=duration.value){pause();return}frame=requestAnimationFrame(tick)}catch(e){error.value=e.message;pause()}};tick()}catch(e){if(rev===playRevision){error.value=e.message;pause()}}
}
async function exportVideo(){
 if(busy.value||playing.value||!ready.value||!supported)return
 busy.value=true;exporting.value=true;progress.value=0;error.value='';controller=new AbortController()
 try{const c=document.createElement('canvas'),d=multiVideoSize(settings.value.template);c.width=d.width;c.height=d.height;const blob=await recordMultiVideo({canvas:c,videos:activeVideos(),settings:settings.value,duration:duration.value,audioGains:audioGains.value,signal:controller.signal,onProgress:v=>progress.value=v});if(disposed)return;discard();result.value=blob;resultUrl.value=URL.createObjectURL(blob);status.value='Video generado. Revísalo y descárgalo.'}catch(e){if(!disposed)error.value=e.name==='AbortError'?'Exportación cancelada.':e.message}finally{controller=null;exporting.value=false;busy.value=false;if(!disposed)render()}
}
function download(){if(!result.value)return;const a=document.createElement('a');a.href=resultUrl.value;a.download='nexora-multi-video.'+(result.value.type.startsWith('video/mp4')?'mp4':'webm');a.click();downloaded=true;status.value='Descarga solicitada. Verifica el archivo.'}
function close(){if(busy.value)return;if(videos.some(Boolean)&&!window.confirm(downloaded?'¿Verificaste la descarga?':'¿Cerrar esta composición sin guardar los cambios?'))return;pause();emit('close')}
function beforeLeave(e){if(videos.some(Boolean)){e.preventDefault();e.returnValue=''}}
function hidden(){if(document.hidden&&playing.value)pause()}
watch([settings,requested,audioGains,names],()=>{discard();nextTick(()=>render());scheduleDraft()},{deep:true})
watch([busy,playing],()=>scheduleDraft())
onMounted(()=>{try{draftAvailable.value=!!localStorage.getItem(multiVideoDraftKey)}catch{projectStatus.value='Almacenamiento local no disponible.'}render();window.addEventListener('beforeunload',beforeLeave);document.addEventListener('visibilitychange',hidden)})
onBeforeUnmount(()=>{disposed=true;++draftRevision;clearTimeout(draftTimer);pause();controller?.abort();window.removeEventListener('beforeunload',beforeLeave);document.removeEventListener('visibilitychange',hidden);videos.forEach((_,i)=>release(i));discard()})
</script>
<style scoped>
.video-composition{width:min(1080px,95vw);max-width:95vw;background:#17181f;color:#fff;padding:16px}.video-composition header{display:flex;justify-content:space-between;align-items:center;gap:10px}.video-composition header small{color:#ffab83;letter-spacing:.12em;font-size:10px}.video-composition h2{font-size:21px;margin:4px 0}.vc-work{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:16px}.vc-work main{display:grid;place-items:center;align-content:start;min-width:0;background:#0b0c11;border-radius:10px;padding:10px}.vc-work canvas{max-width:100%;max-height:65vh;object-fit:contain}.vc-work aside{display:grid;gap:8px;max-height:75vh;overflow:auto;align-content:start}.vc-work p,.vc-work label{font-size:12px;color:#c8c7d0;margin:4px 0}.vc-slot{border:1px solid #ffffff24;border-radius:8px;padding:8px}.vc-file{display:flex;align-items:center;justify-content:space-between;overflow-wrap:anywhere;font-size:11px}.vc-result{width:100%;max-height:180px}@media(max-width:700px){.vc-work{grid-template-columns:1fr}.vc-work aside{max-height:none;overflow:visible}.vc-work canvas{max-height:38vh}}
.vc-order{display:flex;align-items:center;justify-content:space-between;font-size:12px;margin-bottom:4px}.vc-order span[draggable=true]{cursor:grab}
</style>
