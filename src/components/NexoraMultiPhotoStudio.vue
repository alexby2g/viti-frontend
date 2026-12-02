<template>
 <q-card dark class="multi-photo">
  <header><div><small>NEXORA / COMPOSICIONES</small><h2>Plantillas de varias fotografías</h2></div><q-btn flat round icon="close" aria-label="Cerrar composiciones" :disable="busy" @click="close"/></header>
  <q-banner v-if="error" dense class="bg-negative text-white">{{error}}</q-banner>
  <div class="multi-work">
   <main><canvas ref="canvas" aria-label="Vista previa de composición"/><p>Vista previa · {{size.width}} × {{size.height}} px de salida</p></main>
   <aside>
    <q-select dark outlined dense :model-value="settings.template" :options="templates" option-label="label" option-value="id" emit-value map-options label="Plantilla" :disable="busy" @update:model-value="switchTemplate"/>
    <p>Usa de dos a cuatro fotografías locales. Hasta 15 MiB por archivo y 48 megapíxeles decodificados en conjunto.</p>
    <div v-for="(_,i) in settings.slots" :key="i" class="multi-slot">
     <q-file dark outlined dense :model-value="null" accept=".jpg,.jpeg,.png,.webp" :max-file-size="15728640" :label="settings.template==='before-after'?(i===0?'Foto anterior':'Foto posterior'):'Foto '+(i+1)" :disable="busy" @update:model-value="file=>load(i,file)" @rejected="error='Archivo no admitido o demasiado grande.'"/>
     <div v-if="names[i]" class="multi-file"><span>{{names[i]}}</span><q-btn flat dense round icon="delete_outline" :aria-label="'Quitar foto '+(i+1)" :disable="busy" @click="remove(i)"/></div>
     <template v-if="names[i]"><div v-for="control in controls" :key="control.key"><label>{{control.label}} · {{settings.slots[i][control.key]}}</label><q-slider dark color="deep-orange" v-model="settings.slots[i][control.key]" :min="control.min" :max="control.max" :step=".05" :disable="busy" :aria-label="control.label+' de foto '+(i+1)"/></div></template>
    </div>
    <q-input v-if="settings.template==='polaroid-stack'" dark outlined dense v-model="settings.caption" maxlength="60" label="Texto de recuerdo" :disable="busy"/>
    <template v-if="settings.template==='before-after'"><q-input dark dense outlined v-model="settings.before" maxlength="60" label="Etiqueta anterior" :disable="busy"/><q-input dark dense outlined v-model="settings.after" maxlength="60" label="Etiqueta posterior" :disable="busy"/><label>División · {{Math.round(settings.split*100)}}%</label><q-slider dark color="deep-orange" v-model="settings.split" :min=".2" :max=".8" :step=".01" :disable="busy" aria-label="División antes y después"/></template>
    <template v-else><label>Intensidad de estilo · {{settings.strength}}%</label><q-slider dark color="deep-orange" v-model="settings.strength" :min="0" :max="100" :step="1" :disable="busy"/></template>
    <q-select dark dense outlined v-model="resolution" :options="[1080,2048,4096]" label="Lado mayor (px)" :disable="busy"/>
    <q-toggle dark v-model="useGpu" label="WebGL experimental (viñeta)" :disable="busy"/><p>Motor de vista previa: {{gpuStatus}}. Canvas si WebGL no está disponible.</p>
    <q-expansion-item icon="folder_copy" label="Respaldo completo"><p>Guarda las fotografías originales, la composición exportada y todos los ajustes. El respaldo permanece en tu equipo; no se sube a Viti.</p><q-btn unelevated color="deep-orange" icon="folder_copy" label="Crear respaldo completo" no-caps :disable="busy||!ready||!folderBackupSupported" @click="createFullBackup"/><q-btn outline color="deep-orange" icon="folder_open" label="Restaurar carpeta de respaldo" no-caps :disable="busy||!folderBackupSupported" @click="restoreMultiPhotoFolder"/><p v-if="!folderBackupSupported">La copia de carpetas requiere Chrome o Edge de escritorio en una conexión segura. También puedes guardar el JSON y conservar los originales por separado.</p></q-expansion-item>
    <q-btn outline color="deep-orange" icon="save" label="Guardar composición JSON" no-caps :disable="busy||!ready" @click="saveProject"/><q-file dark dense outlined :model-value="null" accept=".json,application/json" :max-file-size="multiPhotoBackupLimit" label="Restaurar composición JSON" :disable="busy||!ready" @update:model-value="restoreProject"/><p>Para recuperar el JSON, selecciona la plantilla y carga las mismas fotos en su orden original.</p>
    <q-btn color="deep-orange" unelevated icon="download" label="Descargar PNG" no-caps :disable="busy||!ready" @click="download('image/png')"/>
    <q-btn outline color="deep-orange" icon="download" label="Descargar JPG" no-caps :disable="busy||!ready" @click="download('image/jpeg')"/>
    <p>Conserva los originales. Guarda el JSON con los originales y descarga el resultado antes de cerrar. No se sube ningún medio.</p><p v-if="status" role="status">{{status}}</p>
   </aside>
  </div>
 </q-card>
</template>
<script setup>
import {ref,computed,watch,onMounted,onBeforeUnmount,nextTick} from 'vue'
import {multiPhotoTemplates,cleanMultiPhotoSettings,multiPhotoSize,drawMultiPhoto} from '../services/nexoraMultiPhoto'
import {makeMultiPhotoBackup,readMultiPhotoBackup,verifyMultiPhotoSources,multiPhotoBackupLimit,saveMultiPhotoBackupFolder,readMultiPhotoBackupFolder} from '../services/nexoraMultiPhotoBackup'
import {releaseGpuVignette} from '../services/nexoraGpuVignette'
const emit=defineEmits(['close'])
const templates=multiPhotoTemplates,canvas=ref(null),settings=ref(cleanMultiPhotoSettings()),resolution=ref(2048),names=ref([]),busy=ref(false),error=ref(''),status=ref('')
const folderBackupSupported=typeof window!=='undefined'&&'showDirectoryPicker' in window
const images=[null,null,null,null],sourceFiles=[null,null,null,null]
const useGpu=ref(false),gpuStatus=ref('Canvas')
let disposed=false,downloaded=false
const size=computed(()=>multiPhotoSize(settings.value.template,resolution.value))
const ready=computed(()=>Array.from({length:settings.value.slots.length},(_,i)=>!!names.value[i]).every(Boolean))
const controls=[{key:'zoom',label:'Zoom',min:1,max:3},{key:'x',label:'Horizontal',min:-1,max:1},{key:'y',label:'Vertical',min:-1,max:1}]
function render(){
 if(disposed||!canvas.value)return
 try{const d=multiPhotoSize(settings.value.template,960),c=canvas.value;c.width=d.width;c.height=d.height;gpuStatus.value=drawMultiPhoto(c.getContext('2d'),images,settings.value,true,{gpu:useGpu.value}).renderer}catch(e){error.value=e.message||'No se pudo renderizar.'}
}
function release(i){images[i]?.close();images[i]=null;sourceFiles[i]=null;names.value[i]=''}
function switchTemplate(id){if(busy.value||id===settings.value.template)return;const next=cleanMultiPhotoSettings({template:id});for(let i=next.slots.length;i<images.length;i++)release(i);settings.value=next}
async function load(i,file){
 if(!file||busy.value||i>=settings.value.slots.length)return
 busy.value=true;error.value='';let image
 try{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<=0||file.size>15728640)throw Error('Fotografía inválida.')
  image=await createImageBitmap(file)
  if(disposed)return
  const pixels=image.width*image.height,other=images.reduce((sum,v,j)=>sum+(j!==i&&v?v.width*v.height:0),0)
  if(pixels>24000000||pixels+other>48000000)throw Error('Supera el límite de 24 MP por foto o 48 MP en conjunto.')
  release(i);images[i]=image;sourceFiles[i]=file;image=null;names.value[i]=file.name;settings.value.slots[i]={zoom:1,x:0,y:0};downloaded=false;status.value='';await nextTick();render()
 }catch(e){if(!disposed)error.value=e.message||'No se pudo abrir la foto.'}finally{image?.close();busy.value=false}
}
function remove(i){if(busy.value)return;release(i);downloaded=false;status.value='';render()}
async function renderCompositionBlob(type='image/png'){
 if(!ready.value)throw Error('Completa todas las fotografías antes de exportar.')
 const c=document.createElement('canvas'),d=size.value;c.width=d.width;c.height=d.height
 const ctx=c.getContext('2d');if(!ctx)throw Error('No se pudo preparar la composición.')
 try{drawMultiPhoto(ctx,images,settings.value,false,{gpu:useGpu.value})}finally{releaseGpuVignette(ctx)}
 return await new Promise((resolve,reject)=>c.toBlob(blob=>blob&&blob.type===type?resolve(blob):reject(Error('No se pudo generar la composición.')),type,.94))
}
async function createFullBackup(){
 if(busy.value||!ready.value||!folderBackupSupported)return
 busy.value=true;error.value=''
 try{
  const files=sourceFiles.slice(0,settings.value.slots.length)
  const project=await makeMultiPhotoBackup(files,settings.value,resolution.value)
  const output=await renderCompositionBlob('image/png')
  if(disposed)return
  const parent=await window.showDirectoryPicker({mode:'readwrite'})
  const folderName='nexora-composicion-respaldo-'+new Date().toISOString().replace(/[:.]/g,'-')
  const folder=await parent.getDirectoryHandle(folderName,{create:true})
  await saveMultiPhotoBackupFolder(folder,files,project,output)
  downloaded=true;status.value='Respaldo completo guardado en '+folderName+'. Comprueba originales, exportación y proyecto.json.'
 }catch(e){
  if(!disposed){if(e.name==='AbortError')status.value='Selección de carpeta cancelada.';else error.value=e.message||'No se pudo crear el respaldo completo.'}
 }finally{busy.value=false}
}
async function restoreMultiPhotoFolder(){
 if(busy.value||!folderBackupSupported)return
 busy.value=true;error.value=''
 const prepared=[]
 try{
  const folder=await window.showDirectoryPicker({mode:'read'})
  const bundle=await readMultiPhotoBackupFolder(folder)
  if(disposed)return
  if(images.some(Boolean)&&!window.confirm(downloaded?'¿Verificaste que tu copia o respaldo actual está guardado? ¿Reemplazarlo?':'La composición actual no está respaldada. ¿Reemplazarla?'))return
  let totalPixels=0
  for(const file of bundle.files){
   const image=await createImageBitmap(file)
   if(disposed){image.close();return}
   const pixels=image.width*image.height
   if(pixels>24000000||totalPixels+pixels>48000000){image.close();throw Error('El respaldo supera el límite de 24 MP por foto o 48 MP en conjunto.')}
   totalPixels+=pixels;prepared.push(image)
  }
  if(disposed)return
  for(let i=0;i<images.length;i++)release(i)
  names.value=[]
  settings.value=bundle.project.settings
  resolution.value=bundle.project.resolution
  for(let i=0;i<prepared.length;i++){
   images[i]=prepared[i];sourceFiles[i]=bundle.files[i];names.value[i]=bundle.files[i].name
  }
  await nextTick();render()
  downloaded=true;status.value='Composición recuperada. La exportación final respaldada permanece en la carpeta exportacion.'
 }catch(e){
  if(!disposed){if(e.name==='AbortError')status.value='Selección de carpeta cancelada.';else error.value=e.message||'No se pudo restaurar la carpeta de respaldo.'}
 }finally{
  for(const image of prepared)if(!images.includes(image))image.close()
  busy.value=false
 }
}
function download(type){
 if(busy.value||!ready.value)return
 busy.value=true;error.value=''
 try{const c=document.createElement('canvas'),d=size.value;c.width=d.width;c.height=d.height;const ctx=c.getContext('2d');try{drawMultiPhoto(ctx,images,settings.value,false,{gpu:useGpu.value})}finally{releaseGpuVignette(ctx)}c.toBlob(blob=>{busy.value=false;if(disposed)return;if(!blob||blob.type!==type){error.value='No se pudo generar el archivo.';return}const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='nexora-'+settings.value.template+(type==='image/png'?'.png':'.jpg');a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);downloaded=true;status.value='Descarga solicitada. Verifica el archivo en tu equipo.'},type,.94)}catch(e){busy.value=false;error.value=e.message||'No se pudo exportar.'}
}
async function saveProject(){
 if(busy.value||!ready.value)return;busy.value=true;error.value=''
 try{const p=await makeMultiPhotoBackup(sourceFiles.slice(0,settings.value.slots.length),settings.value,resolution.value);if(disposed)return;const u=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='nexora-composicion.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);status.value='JSON descargado. Conserva los originales.'}catch(e){if(!disposed)error.value=e.message}finally{busy.value=false}
}
async function restoreProject(file){
 if(!file||busy.value||!ready.value)return;busy.value=true;error.value=''
 try{if(file.size>multiPhotoBackupLimit)throw Error('Proyecto demasiado grande.');const p=readMultiPhotoBackup(await file.text());if(p.settings.template!==settings.value.template)throw Error('Selecciona primero la plantilla guardada.');await verifyMultiPhotoSources(p,sourceFiles.slice(0,settings.value.slots.length));if(disposed||!window.confirm('¿Recuperar encuadres, estilos y textos guardados?'))return;settings.value=p.settings;resolution.value=p.resolution;await nextTick();status.value='Composición recuperada.'}catch(e){if(!disposed)error.value=e.message}finally{busy.value=false}
}
function confirmLeave(){return !images.some(Boolean)||window.confirm(downloaded?'¿Verificaste que la composición o su respaldo está guardado?':'La composición no se ha descargado ni respaldado. ¿Cerrar sin guardarla?')}
function close(){if(busy.value||!confirmLeave())return;emit('close')}
function beforeLeave(e){if(images.some(Boolean)&&!downloaded){e.preventDefault();e.returnValue=''}}
watch([settings,resolution,useGpu],()=>{downloaded=false;status.value='';nextTick(render)},{deep:true})
onMounted(()=>{window.addEventListener('beforeunload',beforeLeave);render()})
onBeforeUnmount(()=>{disposed=true;window.removeEventListener('beforeunload',beforeLeave);if(canvas.value)releaseGpuVignette(canvas.value.getContext('2d'));images.forEach((_,i)=>release(i))})
</script>
<style scoped>
.multi-photo{width:min(1080px,95vw);max-width:95vw;background:#17181f;color:#fff;padding:16px}.multi-photo header{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px}.multi-photo header small{color:#ffab83;letter-spacing:.12em;font-size:10px}.multi-photo h2{font-size:21px;margin:4px 0}.multi-work{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:16px}.multi-work main{min-width:0;display:grid;place-items:center;align-content:start;background:#0b0c11;border-radius:10px;padding:12px}.multi-work canvas{max-width:100%;max-height:66vh;object-fit:contain}.multi-work aside{display:grid;align-content:start;gap:8px;max-height:72vh;overflow:auto}.multi-work p,.multi-work label{font-size:12px;color:#c8c7d0;margin:4px 0}.multi-slot{border:1px solid #ffffff24;padding:7px;border-radius:8px}.multi-file{display:flex;align-items:center;justify-content:space-between;font-size:11px;overflow-wrap:anywhere}.multi-file span{min-width:0}@media(max-width:700px){.multi-work{grid-template-columns:1fr}.multi-work aside{max-height:none;overflow:visible}.multi-work canvas{max-height:40vh}}
</style>
