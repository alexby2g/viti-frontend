<template>
 <q-card dark class="photo-studio">
  <header><div><small>NEXORA / PHOTO STUDIO</small><h2>Editor de fotografías</h2></div><q-btn flat round icon="close" aria-label="Cerrar editor de fotos" :disable="busy" @click="close"/></header>
  <q-banner v-if="error" dense class="bg-negative text-white">{{error}}</q-banner>
  <div class="photo-work">
   <main><div class="photo-monitor"><canvas v-show="hasImage" ref="canvas" aria-label="Vista previa de fotografía"/><div v-if="!hasImage" class="photo-empty"><q-icon name="photo" size="54px"/><h3>Una nueva mirada</h3><p>Importa una fotografía para empezar.</p></div></div>
    <div v-if="hasImage" class="photo-actions"><q-btn-toggle dark unelevated no-caps v-model="original" :options="[{label:'Original',value:true},{label:'Editado',value:false}]" toggle-color="deep-orange"/><span>{{dimensions.width}} × {{dimensions.height}} px de salida</span></div>
    <p v-if="fileName" class="photo-note">{{fileName}} · El original se conserva intacto.</p>
   </main>
   <aside><q-file dark outlined dense :model-value="null" accept=".jpg,.jpeg,.png,.webp" :max-file-size="15728640" label="Importar foto" :disable="busy" @update:model-value="load" @rejected="error='Elige JPG, PNG o WebP de hasta 15 MiB.'"/>
    <template v-if="hasImage">
     <h3>Encuadre y formato</h3><q-select dark dense outlined v-model="settings.format" :options="photoFormats" emit-value map-options label="Proporción" :disable="busy"/>
     <div class="photo-actions"><q-btn outline dense color="deep-orange" icon="rotate_left" aria-label="Girar a la izquierda" :disable="busy" @click="rotate(-90)"/><q-btn outline dense color="deep-orange" icon="rotate_right" aria-label="Girar a la derecha" :disable="busy" @click="rotate(90)"/><q-btn outline dense color="deep-orange" icon="flip" label="Reflejar" no-caps :disable="busy" @click="settings.mirror=!settings.mirror"/></div>
     <h3>Estilos</h3><q-input dark dense outlined clearable v-model="filterQuery" label="Buscar filtro o categoría" :disable="busy"/><p v-if="!visiblePhotoLooks.length" class="photo-note">No hay filtros que coincidan.</p><div class="photo-looks"><button v-for="p in visiblePhotoLooks" :key="p.value" type="button" :disabled="busy" :class="{chosen:settings.look===p.value}" :aria-pressed="settings.look===p.value" @click="settings.look=p.value">{{p.label}}</button></div>
     <div class="photo-slider"><label>Intensidad del filtro <span>{{settings.filterIntensity}}%</span></label><q-slider dark color="deep-orange" v-model="settings.filterIntensity" :min="0" :max="100" :step="1" aria-label="Intensidad del filtro" :disable="busy||settings.look==='natural'" @update:model-value="original=false"/></div>
     <div v-for="control in sliders" :key="control.key" class="photo-slider"><label>{{control.label}} <span>{{settings[control.key]}}</span></label><q-slider dark color="deep-orange" v-model="settings[control.key]" :min="control.min" :max="control.max" :step="control.step" :disable="busy"/></div>
     <q-btn flat color="grey-4" icon="restart_alt" label="Restablecer ajustes" no-caps :disable="busy" @click="settings=photoSettings()"/>
     <q-btn unelevated color="deep-orange" icon="download" label="Descargar JPG" no-caps :disable="busy" @click="download('image/jpeg')"/><q-btn outline color="deep-orange" icon="download" label="Descargar PNG" no-caps :disable="busy" @click="download('image/png')"/>
    </template>
    <p class="photo-note">Hasta 24 megapíxeles de entrada y 4096 px por lado de salida. Todo se procesa en tu navegador. Descarga la foto final antes de cerrar; no se publica automáticamente.</p><p v-if="status" role="status" class="photo-note">{{status}}</p>
   </aside>
  </div>
 </q-card>
</template>
<script setup>
import {ref,computed,watch,onMounted,onBeforeUnmount,nextTick} from 'vue'
import {photoSettings,photoFormats,photoLooks,photoOutputSize,drawPhoto} from '../services/nexoraPhoto'
import {findCreativeFilters} from '../services/sensacionesProject'
const filterQuery=ref(''),visiblePhotoLooks=computed(()=>findCreativeFilters(photoLooks,filterQuery.value))
const emit=defineEmits(['close'])
const canvas=ref(null),settings=ref(photoSettings()),original=ref(false),busy=ref(false),error=ref(''),status=ref(''),fileName=ref(''),sourceSize=ref(null)
let image=null,disposed=false,downloaded=false
const hasImage=computed(()=>!!sourceSize.value)
const dimensions=computed(()=>sourceSize.value?photoOutputSize(sourceSize.value.width,sourceSize.value.height,settings.value):{width:0,height:0})
const sliders=[{label:'Zoom',key:'zoom',min:1,max:3,step:.05},{label:'Horizontal',key:'panX',min:-1,max:1,step:.05},{label:'Vertical',key:'panY',min:-1,max:1,step:.05},{label:'Brillo',key:'brightness',min:.5,max:1.5,step:.05},{label:'Contraste',key:'contrast',min:.5,max:1.5,step:.05},{label:'Saturación',key:'saturation',min:0,max:2,step:.05},{label:'Tono',key:'hue',min:-180,max:180,step:5}]
function render(){
 if(disposed||!image||!canvas.value)return
 const s=original.value?photoSettings():settings.value,d=photoOutputSize(image.width,image.height,s,960),c=canvas.value
 c.width=d.width;c.height=d.height;drawPhoto(c.getContext('2d'),image,s)
}
function rotate(delta){settings.value.rotation=(settings.value.rotation+delta+360)%360}
function confirmLeave(){return !image||window.confirm(downloaded?'¿Verificaste que tu fotografía se descargó correctamente?':'La fotografía editada todavía no se ha descargado. ¿Continuar sin guardar?')}
async function load(file){
 if(!file||busy.value||!confirmLeave())return
 busy.value=true;error.value='';let bitmap
 try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<=0||file.size>15728640)throw Error('Imagen no admitida.');bitmap=await createImageBitmap(file);if(disposed)return;photoOutputSize(bitmap.width,bitmap.height);image?.close();image=bitmap;bitmap=null;sourceSize.value={width:image.width,height:image.height};fileName.value=file.name;settings.value=photoSettings();original.value=false;downloaded=false;status.value='';await nextTick();render()}catch(e){if(!disposed)error.value=e.message||'No se pudo abrir la fotografía.'}finally{bitmap?.close();busy.value=false}
}
function download(type){
 if(!image||busy.value)return
 busy.value=true;error.value=''
 try{const d=dimensions.value,c=document.createElement('canvas');c.width=d.width;c.height=d.height;const ctx=c.getContext('2d');drawPhoto(ctx,image,settings.value);if(type==='image/jpeg'){ctx.save();ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.restore()}
 c.toBlob(blob=>{busy.value=false;if(disposed)return;if(!blob||blob.type!==type){error.value='No se pudo generar la imagen.';return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='nexora-foto.'+(type==='image/jpeg'?'jpg':'png');a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);downloaded=true;status.value='Descarga solicitada. Comprueba el archivo en tu equipo.'},type,.94)}catch(e){busy.value=false;error.value=e.message||'No se pudo exportar.'}
}
function close(){if(!busy.value&&confirmLeave())emit('close')}
function beforeLeave(e){if(image){e.preventDefault();e.returnValue=''}}
watch(settings,()=>{downloaded=false;original.value=false;status.value='';nextTick(render)},{deep:true})
watch(original,()=>nextTick(render))
onMounted(()=>window.addEventListener('beforeunload',beforeLeave))
onBeforeUnmount(()=>{disposed=true;window.removeEventListener('beforeunload',beforeLeave);image?.close()})
</script>
<style scoped>
.photo-studio{width:100%;min-height:100%;background:#17181f;color:white;padding:16px}.photo-studio header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}.photo-studio header small{color:#ffab83;letter-spacing:.12em;font-size:10px}.photo-studio h2{margin:4px 0;font-size:23px;line-height:1.2}.photo-work{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px}.photo-work main{display:grid;align-content:start;gap:10px;min-width:0}.photo-monitor{min-height:260px;background:#0a0b0e;border:1px solid #ffffff18;border-radius:12px;display:grid;place-items:center;padding:10px}.photo-monitor canvas{max-width:100%;max-height:68vh;object-fit:contain}.photo-empty{text-align:center;color:#c5c4cd;padding:20px}.photo-empty h3,.photo-work h3{font-size:15px;margin:8px 0}.photo-work aside{display:grid;gap:9px;align-content:start;max-height:80vh;overflow:auto;padding:4px}.photo-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.photo-actions span,.photo-note{color:#c8c7d0;font-size:12px;line-height:1.5;overflow-wrap:anywhere}.photo-looks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.photo-looks button{padding:9px 4px;background:#272832;color:#eee;border:1px solid #ffffff24;border-radius:7px;cursor:pointer}.photo-looks button.chosen{border-color:#ff985c;color:#ffb38b}.photo-slider label{display:flex;justify-content:space-between;font-size:12px}.photo-note{margin:4px 0}@media(max-width:700px){.photo-work{grid-template-columns:1fr}.photo-monitor{min-height:160px}.photo-monitor canvas{max-height:38vh}.photo-work aside{max-height:none;overflow:visible}.photo-studio{padding:12px}}
</style>
