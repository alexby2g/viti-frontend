<template>
<q-card dark class="thumb-studio"><header><div><small>NEXORA / CREATOR TOOLS</small><h2>Thumbnail Studio</h2></div><q-btn flat round icon="close" aria-label="Cerrar miniaturas" @click="$emit('close')"/></header>
<q-banner v-if="error" dense class="bg-negative text-white">{{error}}</q-banner>
<div class="thumb-work"><aside>
<h3>Plantillas profesionales</h3><div class="thumb-grid"><button v-for="p in thumbnailPresets" :key="p.id" :class="{chosen:settings.preset===p.id}" :style="{borderColor:p.accent}" @click="choose(p)"><span :style="{background:p.bg,color:p.accent}">{{p.name}}</span></button></div>
<q-select dark dense outlined v-model="settings.format" :options="thumbnailSizes" emit-value map-options label="Formato"/>
<q-input dark dense outlined v-model="settings.title" maxlength="100" label="Título"/><q-input dark dense outlined v-model="settings.subtitle" maxlength="70" label="Subtítulo"/><q-input dark dense outlined v-model="settings.brand" maxlength="40" label="Canal o marca"/>
<q-select dark dense outlined v-model="settings.layout" :options="layouts" emit-value map-options label="Composición"/>
<div class="colors"><label>Fondo<input type="color" v-model="settings.bg"/></label><label>Acento<input type="color" v-model="settings.accent"/></label><label>Texto<input type="color" v-model="settings.ink"/></label></div>
<q-file dark dense outlined :model-value="null" accept=".jpg,.jpeg,.png,.webp" :max-file-size="15728640" label="Importar imagen de fondo" :disable="loading" @update:model-value="f=>loadImage(f,'background')" @rejected="error='Imagen no admitida o superior a 15 MiB.'"/>
<q-btn flat dense color="deep-orange" no-caps label="Usar fotograma del video" :disable="!frame||loading" @click="useFrame"/><q-btn flat dense no-caps label="Quitar fondo" :disable="loading" @click="removeImage('background')"/>
<q-file dark dense outlined :model-value="null" accept=".jpg,.jpeg,.png,.webp" :max-file-size="15728640" label="Logotipo opcional" :disable="loading" @update:model-value="f=>loadImage(f,'logo')" @rejected="error='Logotipo no admitido.'"/><q-btn flat dense no-caps label="Quitar logo" @click="removeImage('logo')" :disable="loading"/>
<div v-for="control in sliders" :key="control.key"><label>{{control.label}}</label><q-slider dark color="deep-orange" v-model="settings[control.key]" :min="control.min" :max="control.max" :step="control.step"/></div>
</aside><main><canvas ref="canvas" aria-label="Vista previa de miniatura"/><p>{{dimensions.width}} × {{dimensions.height}} px · Procesamiento local</p><div class="thumb-actions"><q-btn unelevated color="deep-orange" icon="download" no-caps label="Descargar PNG" :disable="loading||exporting" @click="download('image/png')"/><q-btn outline color="deep-orange" icon="download" no-caps label="Descargar JPG" :disable="loading||exporting" @click="download('image/jpeg')"/></div><p>El diseño utiliza archivos propios y no se publica automáticamente. Elige una imagen y ajusta el encuadre para evitar texto sobre detalles importantes.</p></main></div>
</q-card></template>
<script setup>
import {ref,computed,watch,onMounted,onBeforeUnmount,nextTick} from 'vue'
import {thumbnailPresets,thumbnailSizes,thumbnailSettings,drawThumbnail} from '../services/nexoraThumbnail'
const props=defineProps({frame:Object})
defineEmits(['close'])
const settings=ref(thumbnailSettings()),canvas=ref(null),error=ref(''),loading=ref(false),exporting=ref(false)
let background=null,logo=null,disposed=false
const dimensions=computed(()=>thumbnailSizes.find(s=>s.value===settings.value.format)||thumbnailSizes[0])
const layouts=[{label:'Izquierda',value:'left'},{label:'Centro',value:'center'},{label:'Inferior',value:'bottom'}]
const sliders=[{label:'Tamaño del título',key:'size',min:42,max:150,step:2},{label:'Oscurecer fondo',key:'shade',min:0,max:1,step:.05},{label:'Zoom',key:'zoom',min:1,max:2,step:.05},{label:'Encuadre horizontal',key:'panX',min:-1,max:1,step:.05},{label:'Encuadre vertical',key:'panY',min:-1,max:1,step:.05}]
function render(){if(disposed||!canvas.value)return;try{const c=canvas.value,d=dimensions.value;c.width=d.width;c.height=d.height;drawThumbnail(c.getContext('2d',{alpha:false}),settings.value,background,logo)}catch(e){error.value=e.message||'No se pudo dibujar.'}}
function choose(p){settings.value=thumbnailSettings({preset:p.id,format:settings.value.format,brand:settings.value.brand});error.value=''}
function removeImage(kind){if(kind==='logo'){logo?.close?.();logo=null}else{background?.close?.();background=null}render()}
function useFrame(){if(!props.frame||loading.value)return;background?.close?.();background=props.frame;render()}
async function loadImage(file,kind){if(!file||loading.value)return;loading.value=true;let bitmap
 try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<=0||file.size>15728640)throw Error('Imagen no admitida.');bitmap=await createImageBitmap(file);if(disposed)return;if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>24000000)throw Error('Máximo 24 megapíxeles.');removeImage(kind);if(kind==='logo')logo=bitmap;else background=bitmap;bitmap=null;error.value='';render()}catch(e){if(!disposed)error.value=e.message||'No se pudo abrir la imagen.'}finally{bitmap?.close();loading.value=false}}
function download(type){if(!canvas.value||loading.value||exporting.value)return;exporting.value=true;render();try{canvas.value.toBlob(blob=>{exporting.value=false;if(disposed)return;if(!blob||blob.type!==type){error.value='No se pudo crear la imagen solicitada.';return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='nexora-miniatura.'+(type==='image/png'?'png':'jpg');a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)},type,.92)}catch(e){exporting.value=false;error.value=e.message}}
watch(settings,()=>nextTick(render),{deep:true})
onMounted(()=>{if(props.frame)background=props.frame;render()})
onBeforeUnmount(()=>{disposed=true;background?.close?.();logo?.close?.()})
</script>
<style scoped>
.thumb-studio{width:min(1080px,96vw);max-width:96vw!important;background:#17171e;color:#fff;padding:16px;border:1px solid #ffffff20}.thumb-studio header{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}.thumb-studio h2{font-size:24px;margin:0;line-height:1.2}.thumb-studio small{font-size:10px;letter-spacing:.12em;color:#ff985c}.thumb-studio h3{font-size:15px;margin:0}.thumb-work{display:grid;grid-template-columns:300px minmax(0,1fr);gap:16px}.thumb-work aside{display:grid;gap:9px;max-height:70vh;overflow:auto;padding-right:6px}.thumb-work main{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;min-width:0}.thumb-work canvas{max-width:100%;max-height:58vh;object-fit:contain;border-radius:6px;box-shadow:0 8px 24px #0008}.thumb-work p{font-size:12px;color:#bbb;margin:0}.thumb-grid{display:grid;grid-template-columns:1fr 1fr;gap:5px}.thumb-grid button{background:transparent;border:1px solid;border-radius:6px;cursor:pointer;padding:2px;opacity:.65}.thumb-grid button.chosen{opacity:1;box-shadow:0 0 0 1px #ff985c}.thumb-grid span{display:block;padding:8px;font-size:12px;font-weight:700}.colors,.thumb-actions{display:flex;gap:9px;flex-wrap:wrap}.colors label{display:grid;font-size:11px;gap:3px}.colors input{width:48px;height:28px;border:0;padding:0;background:transparent}@media(max-width:700px){.thumb-work{grid-template-columns:1fr}.thumb-work aside{max-height:40vh}.thumb-work canvas{max-height:35vh}}
</style>