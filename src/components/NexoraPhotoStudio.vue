<template>
 <q-card dark class="photo-studio nexora-comic mobile-first-photo">
  <header><div><small>NEXORA / PHOTO STUDIO</small><h2 class="nx-display-small">Editor de fotografías</h2></div><div class="photo-actions"><q-btn outline color="deep-orange" icon="dashboard" aria-label="Collages y comparador" label="Collages y comparador" no-caps :disable="busy" @click="multiPhotoOpen=true"/><q-btn outline color="deep-orange" icon="video_library" aria-label="Multi Video" label="Multi Video" no-caps :disable="busy" @click="multiVideoOpen=true"/><q-btn flat round icon="close" aria-label="Cerrar editor de fotos" :disable="busy" @click="close"/></div></header>
  <q-dialog v-model="multiVideoOpen" persistent maximized><NexoraMultiVideoStudio v-if="multiVideoOpen" @close="multiVideoOpen=false"/></q-dialog>
  <q-dialog v-model="multiPhotoOpen" persistent maximized><NexoraMultiPhotoStudio v-if="multiPhotoOpen" @close="multiPhotoOpen=false"/></q-dialog>
  <q-banner v-if="error" dense class="bg-negative text-white">{{error}}</q-banner>
  <div class="photo-work">
   <main><div class="photo-monitor" :class="{transparent:(settings.keyEnabled||settings.mask.length)&&!original}"><canvas v-show="hasImage" ref="canvas" aria-label="Vista previa de fotografía" @pointerdown="photoPointerDown" @pointermove="photoPointerMove" @pointerup="photoPointerEnd" @pointercancel="photoPointerEnd" @lostpointercapture="photoPointerEnd"/><div v-if="!hasImage" class="photo-empty"><q-icon name="photo" size="54px"/><h3>Una nueva mirada</h3><p>Importa una fotografía para empezar.</p></div></div>
    <div v-if="hasImage" class="photo-actions"><q-btn-toggle dark unelevated no-caps v-model="original" :options="[{label:'Original',value:true},{label:'Editado',value:false}]" toggle-color="deep-orange"/><q-btn-toggle dark unelevated no-caps v-model="photoPreview" :options="[{label:'Ligera',value:'light'},{label:'Alta',value:'balanced'}]" toggle-color="deep-orange"/><span>{{dimensions.width}} × {{dimensions.height}} px de salida</span></div>
    <p v-if="fileName" class="photo-note">{{fileName}} · El original se conserva intacto.</p>
   </main>
   <aside><nav v-if="hasImage" class="photo-mobile-tabs" aria-label="Herramientas de fotografía"><button v-for="tab in photoTabs" :key="tab.id" type="button" :class="{active:photoTab===tab.id}" :aria-pressed="photoTab===tab.id" @click="photoTab=tab.id"><q-icon :name="tab.icon" size="22px"/>{{tab.label}}</button></nav><q-file dark outlined dense :model-value="null" accept=".jpg,.jpeg,.png,.webp" :max-file-size="15728640" label="Importar foto" :disable="busy" @update:model-value="load" @rejected="error='Elige JPG, PNG o WebP de hasta 15 MiB.'"/>
    <template v-if="hasImage">
     <div class="photo-tool-group" :class="{'photo-tool-active':photoTab==='frame'}"><h3>Encuadre y formato</h3><q-select dark dense outlined v-model="settings.format" :options="photoFormats" emit-value map-options label="Proporción" :disable="busy"/><p v-if="settings.format.startsWith('id-')" class="photo-note">Tamaño en píxeles calculado para 300 ppp. Indica la medida física al imprimir; el archivo no fija los ppp de la impresora.</p>
     <div class="photo-actions"><q-btn outline dense color="deep-orange" icon="rotate_left" aria-label="Girar a la izquierda" :disable="busy" @click="rotate(-90)"/><q-btn outline dense color="deep-orange" icon="rotate_right" aria-label="Girar a la derecha" :disable="busy" @click="rotate(90)"/><q-btn outline dense color="deep-orange" icon="flip" label="Reflejar" no-caps :disable="busy" @click="settings.mirror=!settings.mirror"/></div>
     </div><div class="photo-tool-group" :class="{'photo-tool-active':photoTab==='color'}"><h3>Estilos</h3><NexoraFilterLibrary :options="photoLooks" scope="photo" :selected="settings.look" :disabled="busy" @select="v=>{settings.look=v;original=false}"><template #default="{options,choose}"><div class="photo-looks"><button v-for="p in options" :key="p.value" type="button" :disabled="busy" :class="{chosen:settings.look===p.value}" :aria-pressed="settings.look===p.value" @click="choose(p.value)">{{p.label}}</button></div></template></NexoraFilterLibrary>
     <q-expansion-item icon="color_lens" label="Color Lab · LUT 3D" class="photo-finish">
       <p class="photo-note">Importa un perfil de color .cube 3D (2–65 muestras por eje). Se procesa en tu navegador y no modifica el original.</p>
       <q-file dark outlined dense :model-value="null" accept=".cube" :max-file-size="maxLutTextLength" label="Importar LUT .cube" :disable="busy" @update:model-value="loadLut" @rejected="error='Selecciona un LUT .cube de hasta 16 MiB.'"/>
       <template v-if="activeLut"><p class="photo-note" role="status">{{activeLut.title||lutName}} · {{activeLut.size}}³</p><div class="photo-slider"><label>Intensidad LUT <span>{{lutIntensity}}%</span></label><q-slider dark color="deep-orange" v-model="lutIntensity" :min="0" :max="100" :step="1" aria-label="Intensidad LUT" :disable="busy"/></div><q-btn flat icon="close" label="Retirar LUT" no-caps :disable="busy" @click="clearLut"/><p class="photo-note">El LUT se conserva en el proyecto JSON y en el respaldo completo. La recuperación automática sigue desactivada mientras uses un LUT. Conserva el original y descarga la foto final antes de salir.</p></template>
     </q-expansion-item>
     <div class="photo-slider"><label>Intensidad del filtro <span>{{settings.filterIntensity}}%</span></label><q-slider dark color="deep-orange" v-model="settings.filterIntensity" :min="0" :max="100" :step="1" aria-label="Intensidad del filtro" :disable="busy||settings.look==='natural'" @update:model-value="original=false"/></div>
     <div v-for="control in sliders" :key="control.key" class="photo-slider"><label>{{control.label}} <span>{{settings[control.key]}}</span></label><q-slider dark color="deep-orange" v-model="settings[control.key]" :min="control.min" :max="control.max" :step="control.step" :disable="busy"/></div>
     </div><div class="photo-tool-group" :class="{'photo-tool-active':photoTab==='retouch'}"><q-expansion-item icon="auto_fix_high" label="Retoque y eliminación de fondo" class="photo-finish">
       <p class="photo-note">Elimina un fondo uniforme por color, sin enviar la fotografía a internet. Los objetos de color similar también pueden volverse transparentes.</p>
       <q-toggle dark v-model="settings.keyEnabled" label="Eliminar fondo por color" :disable="busy"/>
       <div v-if="settings.keyEnabled" class="photo-actions"><label>Color de fondo <input type="color" v-model="settings.keyColor" :disabled="busy"/></label><q-btn outline color="deep-orange" icon="colorize" :label="sampling?'Toca el fondo':'Tomar color de la foto'" no-caps :disable="busy" @click="startSample"/><q-btn v-if="sampling" flat label="Cancelar" no-caps @click="cancelSample"/></div>
       <p v-if="sampling" role="status" class="photo-note">Selecciona un punto del fondo con los filtros actuales, antes de aplicar el retoque y la transparencia.</p>
       <template v-if="settings.keyEnabled"><div class="photo-slider"><label>Tolerancia <span>{{settings.keyTolerance}}%</span></label><q-slider dark color="deep-orange" v-model="settings.keyTolerance" :min="0" :max="100" :step="1" :disable="busy" aria-label="Tolerancia del color de fondo"/></div><div class="photo-slider"><label>Suavizar bordes <span>{{settings.keyFeather}}%</span></label><q-slider dark color="deep-orange" v-model="settings.keyFeather" :min="0" :max="100" :step="1" :disable="busy" aria-label="Suavidad de bordes"/></div><p class="photo-note">PNG y WebP conservan transparencia. JPG rellena el fondo de blanco.</p></template>
       <div v-for="control in finishSliders" :key="control.key" class="photo-slider"><label>{{control.label}} <span>{{settings[control.key]}}</span></label><q-slider dark color="deep-orange" v-model="settings[control.key]" :min="-100" :max="100" :step="1" :disable="busy" :aria-label="control.label"/></div>
       <div class="mask-tools"><h3>Pincel de máscara</h3><q-btn-toggle dark unelevated no-caps v-model="brushMode" :options="[{label:'Normal',value:'off'},{label:'Borrar',value:'erase'},{label:'Restaurar',value:'restore'}]" toggle-color="deep-orange" :disable="busy||sampling"/><p class="photo-note">Pinta sobre la vista editada. La máscara queda fija al encuadre; termina el recorte y la rotación primero.</p><q-slider v-if="brushMode!=='off'" dark color="deep-orange" v-model="brushSize" :min=".01" :max=".3" :step=".01" aria-label="Tamaño del pincel" :disable="busy"/><div class="photo-actions"><q-btn flat icon="undo" label="Deshacer trazo" no-caps :disable="busy||!settings.mask.length" @click="settings.mask=settings.mask.slice(0,-1)"/><q-btn flat label="Quitar máscara" no-caps :disable="busy||!settings.mask.length" @click="settings.mask=[]"/></div><p class="photo-note">{{settings.mask.length}} / {{maskStrokeLimit}} trazos.</p></div>
       <h3>Fondo de la composición</h3><div class="photo-actions"><q-btn outline label="Transparente" no-caps :disable="busy" @click="setBackground('transparent')"/><q-btn outline label="Blanco" no-caps :disable="busy" @click="setBackground('#ffffff')"/><q-btn outline label="Rojo" no-caps :disable="busy" @click="setBackground('#d41122')"/><q-btn outline label="Azul" no-caps :disable="busy" @click="setBackground('#1455d9')"/><label>Otro <input type="color" :value="settings.backgroundColor==='transparent'?'#ffffff':settings.backgroundColor" :disabled="busy" @input="setBackground($event.target.value)"/></label></div>
       <q-file dark dense outlined :model-value="null" accept=".jpg,.jpeg,.png,.webp" :max-file-size="15728640" label="Imagen de fondo local" :disable="busy" @update:model-value="loadBackground" @rejected="error='Fondo no admitido o demasiado grande.'"/>
       <p v-if="backgroundName" class="photo-note">{{backgroundName}} · Solo para esta sesión. Descarga el resultado. Retira la imagen de fondo antes de guardar un proyecto editable.</p><q-btn v-if="backgroundName" flat label="Retirar imagen de fondo" no-caps :disable="busy" @click="clearBackground"/>
       <h3>Restauración tonal</h3><q-btn outline color="deep-orange" icon="auto_fix_high" label="Mejorar foto antigua (tonos)" no-caps :disable="busy" @click="restoreTones"/><p class="photo-note">Ajusta contraste, sombras y color. No reconstruye partes dañadas ni elimina rayones automáticamente.</p>
       <q-btn flat color="grey-4" icon="restart_alt" label="Restablecer retoque" no-caps :disable="busy" @click="resetFinish"/>
     </q-expansion-item>
     </div><div class="photo-tool-group" :class="{'photo-tool-active':photoTab==='effects'}"><NexoraVisualEffects v-model="settings.visualEffects" photo :disabled="busy"/>
     <q-expansion-item icon="collections" label="Stickers y capas" class="photo-stickers"><p class="photo-note">Añade hasta {{photoStickerLimit}} gráficos al resultado. Arrástralos sobre la fotografía o ajusta sus controles. Se mantienen independientes de los filtros y del encuadre.</p><q-select dark dense outlined v-model="stickerCategory" :options="stickerCategories" emit-value map-options label="Categoría" :disable="busy"/><q-input dark dense outlined clearable v-model="stickerQuery" label="Buscar sticker" :disable="busy"/><div class="photo-actions"><label>Color de gráficos <input type="color" v-model="stickerColor" :disabled="busy"/></label><span>Los stickers del pack tienen color fijo.</span></div><p v-if="stickerWarning" class="photo-note">Favoritos disponibles solo en esta sesión.</p><div class="photo-sticker-grid"><div v-for="a in visibleStickers" :key="a.id" class="photo-favorite-card"><button type="button" :disabled="busy||stickers.length>=photoStickerLimit" :aria-label="'Añadir '+a.label" @click="addSticker(a.id)"><img v-if="stickerPreviews[a.id]" :src="stickerPreviews[a.id]" alt=""/><span>{{a.label}}</span></button><q-btn flat dense round size="sm" :icon="stickerFavorites.includes(a.id)?'star':'star_border'" :color="stickerFavorites.includes(a.id)?'deep-orange':'grey-4'" :aria-label="(stickerFavorites.includes(a.id)?'Quitar de favoritos ':'Guardar favorito ')+a.id" :aria-pressed="stickerFavorites.includes(a.id)" :disable="busy" @click="toggleStickerFavorite(a.id)"/></div></div><p v-if="!visibleStickers.length" class="photo-note">No se encontraron gráficos.</p><h3>Capas · {{stickers.length}} / {{photoStickerLimit}}</h3><div class="photo-layer-list"><button v-for="s in stickers" :key="s.id" type="button" :class="{chosen:s.id===selectedStickerId}" :aria-pressed="s.id===selectedStickerId" :disabled="busy" @click="selectedStickerId=s.id">{{stickerName(s.assetId)}}</button></div><template v-if="selectedSticker"><div v-for="control in stickerControls" :key="control.key" class="photo-slider"><label>{{control.label}} <span>{{selectedSticker[control.key]}}</span></label><q-slider dark color="deep-orange" v-model="selectedSticker[control.key]" :min="control.min" :max="control.max" :step="control.step" :aria-label="control.label" :disable="busy"/></div><div class="photo-actions"><q-btn flat dense icon="arrow_upward" label="Adelantar" no-caps :disable="busy||selectedStickerIndex===stickers.length-1" @click="reorderSticker(1)"/><q-btn flat dense icon="arrow_downward" label="Enviar atrás" no-caps :disable="busy||selectedStickerIndex===0" @click="reorderSticker(-1)"/><q-btn flat dense icon="content_copy" label="Duplicar" no-caps :disable="busy||stickers.length>=photoStickerLimit" @click="duplicateSticker"/><q-btn flat dense color="negative" icon="delete_outline" label="Eliminar" no-caps :disable="busy" @click="removeSticker"/></div></template></q-expansion-item>
     </div><div class="photo-tool-group" :class="{'photo-tool-active':photoTab==='save'}"><q-expansion-item icon="history" label="Recuperación automática" v-if="recoveryKey"><p class="photo-note">Guarda un proyecto local por cuenta en este navegador. No guarda los archivos originales. Vuelve a abrir la misma foto para recuperar sus ajustes. No incluye imágenes de fondo externas.</p><q-toggle dark v-model="autoSave" label="Guardar automáticamente" :disable="busy||!!backgroundName||!!activeLut"/><div class="photo-actions"><q-btn outline color="deep-orange" label="Recuperar sesión" no-caps :disable="busy" @click="restoreAuto"/><q-btn flat label="Borrar copia local" no-caps :disable="busy" @click="deleteAuto"/></div><p v-if="autoStatus" role="status" class="photo-note">{{autoStatus}}</p></q-expansion-item><q-expansion-item icon="folder_copy" label="Respaldo editable"><p class="photo-note">El respaldo completo conserva la fotografía original, la exportación final y el proyecto con sus ajustes, stickers y LUT. Se guarda en tu equipo; no se sube a Viti.</p><q-btn unelevated color="deep-orange" icon="folder_copy" label="Crear respaldo completo" no-caps :disable="busy||!sourceFile||!folderBackupSupported" @click="createPhotoBackup"/><q-btn outline color="deep-orange" icon="folder_open" label="Restaurar carpeta de respaldo" no-caps :disable="busy||!folderBackupSupported" @click="restorePhotoFolder"/><p v-if="!folderBackupSupported" class="photo-note">La copia de carpetas requiere Chrome o Edge de escritorio en una conexión segura. También puedes guardar el proyecto JSON y descargar la foto por separado.</p><q-separator dark/><q-btn outline color="deep-orange" icon="save" label="Guardar proyecto JSON" no-caps :disable="busy" @click="savePhotoProject"/><q-file dark dense outlined :model-value="null" accept=".json,application/json" :max-file-size="photoProjectLimit" label="Recuperar proyecto JSON" :disable="busy" @update:model-value="restorePhotoProject" @rejected="error='Proyecto demasiado grande o no admitido.'"/></q-expansion-item>
     <q-btn flat color="grey-4" icon="restart_alt" label="Restablecer ajustes" no-caps :disable="busy" @click="resetPhoto"/>
     <q-btn unelevated color="deep-orange" icon="download" label="Descargar JPG" no-caps :disable="busy" @click="download('image/jpeg')"/><q-btn outline color="deep-orange" icon="download" label="Descargar PNG" no-caps :disable="busy" @click="download('image/png')"/><q-btn outline color="deep-orange" icon="download" label="Descargar WebP" no-caps :disable="busy" @click="download('image/webp')"/>
     </div>
    </template>
    <p class="photo-note">Hasta 24 megapíxeles de entrada y 4096 px por lado de salida. Todo se procesa en tu navegador. Descarga la foto final antes de cerrar; no se publica automáticamente.</p><p v-if="status" role="status" class="photo-note">{{status}}</p>
   </aside>
  </div>
 </q-card>
</template>
<script setup>
import {ref,shallowRef,computed,watch,onMounted,onBeforeUnmount,nextTick} from 'vue'
import {parseCubeLut,maxLutTextLength} from '../services/nexoraCubeLut'
import {photoSettings,photoFormats,photoLooks,photoOutputSize,drawPhoto} from '../services/nexoraPhoto'
import {cleanPhotoFinish} from '../services/nexoraPhotoFinish'
import {maskStrokeLimit,maskPointLimit,cleanPhotoMask} from '../services/nexoraPhotoMask'
import {photoRecoveryKey,encodePhotoRecovery,recoverPhotoProject} from '../services/nexoraPhotoRecovery'
import NexoraFilterLibrary from './NexoraFilterLibrary.vue'
import NexoraVisualEffects from './NexoraVisualEffects.vue'
import NexoraMultiPhotoStudio from './NexoraMultiPhotoStudio.vue'
import NexoraMultiVideoStudio from './NexoraMultiVideoStudio.vue'
import {allGraphicAssets,graphicCategories,graphicPreview,graphicExportCanvas} from '../services/nexoraGraphics'
import {photoStickerLimit,cleanPhotoStickers,movePhotoSticker,photoStickerHitTest} from '../services/nexoraPhotoStickers'
import {useStickerFavorites,browseStickers} from '../services/nexoraStickerFavorites'
import {photoSourceIdentity,cleanPhotoBackup,serializePhotoBackup,readPhotoBackup,matchesPhotoSource,photoProjectLimit,savePhotoBackupFolder,readPhotoBackupFolder} from '../services/nexoraPhotoBackup'
const emit=defineEmits(['close'])
const photoTab=ref('frame')
const photoTabs=[{id:'frame',label:'Formato',icon:'crop'},{id:'color',label:'Color',icon:'palette'},{id:'retouch',label:'Retoque',icon:'auto_fix_high'},{id:'effects',label:'Efectos',icon:'layers'},{id:'save',label:'Guardar',icon:'download'}]
const props=defineProps({userId:[String,Number]})
const multiPhotoOpen=ref(false),multiVideoOpen=ref(false)
const folderBackupSupported=typeof window!=='undefined'&&'showDirectoryPicker' in window
const canvas=ref(null),settings=ref(photoSettings()),original=ref(false),busy=ref(false),error=ref(''),status=ref(''),fileName=ref(''),sourceSize=ref(null)
let image=null,sourceFile=null,disposed=false,downloaded=false,dragStickerId='',dragOffset={x:0,y:0}
const {favorites:stickerFavorites,storageWarning:stickerWarning,toggle:toggleStickerFavorite}=useStickerFavorites()
const stickers=ref([]),selectedStickerId=ref(''),stickerCategory=ref('all'),stickerQuery=ref(''),stickerColor=ref('#ff681e')
const stickerImages=new Map()
const stickerCategories=[{label:'Favoritos',value:'favorites'},...graphicCategories.map(c=>({label:c.label,value:c.id}))]
const visibleStickers=computed(()=>browseStickers(stickerCategory.value,stickerQuery.value,stickerFavorites.value))
const stickerPreviews=computed(()=>Object.fromEntries(visibleStickers.value.map(a=>{try{return [a.id,graphicPreview(a.id,stickerColor.value)]}catch{return [a.id,'']}})))
const selectedStickerIndex=computed(()=>stickers.value.findIndex(s=>s.id===selectedStickerId.value))
const selectedSticker=computed(()=>stickers.value[selectedStickerIndex.value])
const stickerControls=[{label:'Posición X',key:'x',min:0,max:1,step:.01},{label:'Posición Y',key:'y',min:0,max:1,step:.01},{label:'Tamaño',key:'size',min:.03,max:1.5,step:.01},{label:'Rotación',key:'rotation',min:-180,max:180,step:1},{label:'Opacidad',key:'opacity',min:0,max:1,step:.01}]
const stickerName=id=>allGraphicAssets.find(a=>a.id===id)?.label||'Sticker'
function clearStickers(){stickers.value=[];selectedStickerId.value='';stickerImages.clear()}
function resetPhoto(){pauseAuto();clearLut();sampling.value=false;brushMode.value='off';clearBackground();settings.value=photoSettings();clearStickers()}
async function addSticker(assetId){
 if(!image||busy.value||stickers.value.length>=photoStickerLimit)return
 busy.value=true;error.value=''
 try{const color=stickerColor.value,bitmap=await graphicExportCanvas(assetId,color);if(disposed)return;const id='photo-sticker-'+crypto.randomUUID(),[layer]=cleanPhotoStickers([{id,assetId,color}]);if(!layer)throw Error('Sticker inválido.');stickerImages.set(id,bitmap);stickers.value=[...stickers.value,layer];selectedStickerId.value=id}catch(e){if(!disposed)error.value=e.message||'No se pudo añadir el sticker.'}finally{busy.value=false}
}
function duplicateSticker(){const s=selectedSticker.value;if(!s||busy.value||stickers.value.length>=photoStickerLimit)return;const img=stickerImages.get(s.id);if(!img)return;const id='photo-sticker-'+crypto.randomUUID();const [copy]=cleanPhotoStickers([{...s,id,x:Math.min(1,s.x+.03),y:Math.min(1,s.y+.03)}]);stickerImages.set(id,img);stickers.value=[...stickers.value,copy];selectedStickerId.value=id}
function removeSticker(){if(busy.value||!selectedSticker.value)return;const id=selectedStickerId.value;stickerImages.delete(id);stickers.value=stickers.value.filter(s=>s.id!==id);selectedStickerId.value=stickers.value.at(-1)?.id||''}
function reorderSticker(delta){if(!busy.value)stickers.value=movePhotoSticker(stickers.value,selectedStickerId.value,delta)}
const activeLut=shallowRef(null),lutText=shallowRef(''),lutName=ref(''),lutIntensity=ref(100)
const colorLab=computed(()=>activeLut.value?{lut:activeLut.value,intensity:lutIntensity.value/100}:null)
function clearLut(){activeLut.value=null;lutText.value='';lutName.value='';lutIntensity.value=100}
function buildPhotoProject(source){return {format:activeLut.value?'nexora-photo-project-v2':'nexora-photo-project-v1',source,settings:settings.value,stickers:stickers.value,...(activeLut.value?{colorLab:{name:lutName.value,text:lutText.value,intensity:lutIntensity.value}}:{})}}
async function loadLut(file){
 if(!file||busy.value||!image)return
 busy.value=true;error.value=''
 try{
  if(!/\.cube$/i.test(file.name)||file.name.length>255||!file.size||file.size>maxLutTextLength)throw Error('Selecciona un archivo .cube de hasta 16 MiB.')
  const text=await file.text(),lut=parseCubeLut(text)
  if(disposed)return
  pauseAuto();activeLut.value=lut;lutText.value=text;lutName.value=file.name;lutIntensity.value=100
  autoStatus.value='Guardado automático pausado: filtro LUT local.'
  original.value=false;downloaded=false;requestRender()
 }catch(e){if(!disposed)error.value=e.message||'No se pudo importar el LUT.'}finally{busy.value=false}
}
const sampling=ref(false),brushMode=ref('off'),brushSize=ref(.08),backgroundName=ref('')
let backgroundImage=null,brushPointer=null
function clearBackground(){backgroundImage?.close();backgroundImage=null;backgroundName.value='';downloaded=false;requestRender()}
function setBackground(color){clearBackground();settings.value.backgroundColor=color}
async function loadBackground(file){
 if(!file||busy.value)return
 busy.value=true;let bitmap
 try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15728640)throw Error('Imagen de fondo inválida.');bitmap=await createImageBitmap(file);if(disposed)return;photoOutputSize(bitmap.width,bitmap.height);clearBackground();backgroundImage=bitmap;bitmap=null;backgroundName.value=file.name;original.value=false;downloaded=false;requestRender()}catch(e){if(!disposed)error.value=e.message||'No se pudo abrir el fondo.'}finally{bitmap?.close();busy.value=false}
}
function restoreTones(){Object.assign(settings.value,{contrast:1.12,saturation:.85,brightness:1.04,warmth:-10,shadows:25,highlights:-15})}
function beginBrush(event){
 if(brushPointer!==null||busy.value||original.value||settings.value.mask.length>=maskStrokeLimit)return
 const p=canvasPoint(event);if(!p||p.x<0||p.x>1||p.y<0||p.y>1)return
 if(settings.value.mask.reduce((n,s)=>n+s.points.length,0)>=maskPointLimit){error.value='Límite de trazos. Deshaz un trazo para continuar.';return}
 brushPointer=event.pointerId;event.currentTarget.setPointerCapture?.(event.pointerId)
 settings.value.mask=cleanPhotoMask([...settings.value.mask,{mode:brushMode.value,size:brushSize.value,points:[[p.x,p.y]]}]);event.preventDefault()
}
function photoPointerMove(event){
 if(brushPointer!==event.pointerId){moveStickerDrag(event);return}
 if(busy.value||original.value)return
 const p=canvasPoint(event),stroke=settings.value.mask.at(-1);if(!p||!stroke)return
 if(settings.value.mask.reduce((n,s)=>n+s.points.length,0)>=maskPointLimit)return
 const last=stroke.points.at(-1);if(Math.hypot(p.x-last[0],p.y-last[1])<.006)return
 settings.value.mask=cleanPhotoMask([...settings.value.mask.slice(0,-1),{...stroke,points:[...stroke.points,[p.x,p.y]]}])
}
function photoPointerEnd(event){if(brushPointer===event.pointerId){brushPointer=null;if(event.currentTarget.hasPointerCapture?.(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId)}else endStickerDrag(event)}

const finishSliders=[{label:'Temperatura',key:'warmth'},{label:'Sombras',key:'shadows'},{label:'Altas luces',key:'highlights'}]
function startSample(){sampling.value=true;original.value=true;nextTick(requestRender)}
function cancelSample(){sampling.value=false;original.value=false;nextTick(requestRender)}
function resetFinish(){sampling.value=false;brushMode.value='off';clearBackground();Object.assign(settings.value,cleanPhotoFinish());original.value=false}
function photoPointerDown(event){
 if(!sampling.value){if(brushMode.value!=='off')beginBrush(event);else startStickerDrag(event);return}
 if(busy.value)return
 const point=canvasPoint(event),c=canvas.value
 if(!point||point.x<0||point.x>=1||point.y<0||point.y>=1||!c)return
 try{const pixel=c.getContext('2d').getImageData(Math.floor(point.x*c.width),Math.floor(point.y*c.height),1,1).data;settings.value.keyColor='#'+[pixel[0],pixel[1],pixel[2]].map(v=>v.toString(16).padStart(2,'0')).join('');settings.value.keyEnabled=true;cancelSample()}catch{error.value='No se pudo tomar el color.';cancelSample()}
 event.preventDefault()
}
const hasImage=computed(()=>!!sourceSize.value)
const dimensions=computed(()=>sourceSize.value?photoOutputSize(sourceSize.value.width,sourceSize.value.height,settings.value):{width:0,height:0})
const sliders=[{label:'Zoom',key:'zoom',min:1,max:3,step:.05},{label:'Horizontal',key:'panX',min:-1,max:1,step:.05},{label:'Vertical',key:'panY',min:-1,max:1,step:.05},{label:'Brillo',key:'brightness',min:.5,max:1.5,step:.05},{label:'Contraste',key:'contrast',min:.5,max:1.5,step:.05},{label:'Saturación',key:'saturation',min:0,max:2,step:.05},{label:'Tono',key:'hue',min:-180,max:180,step:5}]
let renderFrame=null
const photoPreview=ref((navigator.deviceMemory||8)<=4?'light':'balanced')
function requestRender(){if(disposed||renderFrame!==null)return;renderFrame=requestAnimationFrame(()=>{renderFrame=null;render()})}
function render(){
 if(disposed||!image||!canvas.value)return
 const s=sampling.value?{...settings.value,keyEnabled:false,mask:[],backgroundColor:'transparent',warmth:0,shadows:0,highlights:0,visualEffects:[]}:original.value?photoSettings():settings.value,d=photoOutputSize(image.width,image.height,s,photoPreview.value==='light'?480:960),c=canvas.value
 c.width=d.width;c.height=d.height;try{drawPhoto(c.getContext('2d'),image,s,original.value&&!sampling.value,sampling.value?[]:stickers.value,stickerImages,sampling.value?null:backgroundImage,sampling.value?null:colorLab.value)}catch(e){error.value=e.message||'No se pudo mostrar la fotografía.'}
}
function canvasPoint(e){const c=canvas.value;if(!c)return null;const r=c.getBoundingClientRect(),scale=Math.min(r.width/c.width,r.height/c.height);if(!scale)return null;const left=r.left+(r.width-c.width*scale)/2,top=r.top+(r.height-c.height*scale)/2;return {x:(e.clientX-left)/(c.width*scale),y:(e.clientY-top)/(c.height*scale)}}
function startStickerDrag(e){if(busy.value||original.value||!stickers.value.length)return;const p=canvasPoint(e);if(!p)return;const id=photoStickerHitTest(stickers.value,stickerImages,canvas.value.width,canvas.value.height,p.x,p.y);if(!id)return;const s=stickers.value.find(x=>x.id===id);selectedStickerId.value=id;dragStickerId=id;dragOffset={x:p.x-s.x,y:p.y-s.y};e.currentTarget.setPointerCapture?.(e.pointerId);e.preventDefault()}
function moveStickerDrag(e){if(!dragStickerId||busy.value||original.value)return;const p=canvasPoint(e);if(!p)return;stickers.value=stickers.value.map(s=>s.id===dragStickerId?{...s,x:Math.max(0,Math.min(1,p.x-dragOffset.x)),y:Math.max(0,Math.min(1,p.y-dragOffset.y))}:s)}
function endStickerDrag(e){if(dragStickerId){dragStickerId='';try{e.currentTarget.releasePointerCapture?.(e.pointerId)}catch{}}}
function rotate(delta){settings.value.rotation=(settings.value.rotation+delta+360)%360}
function confirmLeave(){return !image||window.confirm(downloaded?'¿Verificaste que tu fotografía final o respaldo se guardó correctamente?':'La fotografía editada todavía no se ha descargado ni respaldado. ¿Continuar sin guardar?')}
async function load(file,skipConfirm=false){
 if(!file||busy.value||(!skipConfirm&&!confirmLeave()))return false
 busy.value=true;error.value='';let bitmap
 try{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<=0||file.size>15728640)throw Error('Imagen no admitida.')
  bitmap=await createImageBitmap(file);if(disposed)return false
  photoOutputSize(bitmap.width,bitmap.height);image?.close();image=bitmap;bitmap=null
  sourceSize.value={width:image.width,height:image.height};fileName.value=file.name;sourceFile=file
  resetPhoto();original.value=false;downloaded=false;status.value='';await nextTick();render()
  return true
 }catch(e){if(!disposed)error.value=e.message||'No se pudo abrir la fotografía.';return false}
 finally{bitmap?.close();busy.value=false}
}
function download(type){
 if(!image||busy.value)return
 busy.value=true;error.value=''
 try{const d=dimensions.value,c=document.createElement('canvas');c.width=d.width;c.height=d.height;const ctx=c.getContext('2d');drawPhoto(ctx,image,settings.value,false,stickers.value,stickerImages,backgroundImage,colorLab.value);if(type==='image/jpeg'){ctx.save();ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.restore()}
 c.toBlob(blob=>{busy.value=false;if(disposed)return;if(!blob||blob.type!==type){error.value='No se pudo generar la imagen.';return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='nexora-foto.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[type]);a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);downloaded=true;status.value='Descarga solicitada. Comprueba el archivo en tu equipo.'},type,.94)}catch(e){busy.value=false;error.value=e.message||'No se pudo exportar.'}
}
async function renderPhotoBlob(type='image/png'){
 if(!image)throw Error('No hay una fotografía abierta.')
 const d=dimensions.value,c=document.createElement('canvas');c.width=d.width;c.height=d.height
 const ctx=c.getContext('2d');if(!ctx)throw Error('No se pudo preparar la exportación.')
 drawPhoto(ctx,image,settings.value,false,stickers.value,stickerImages,backgroundImage,colorLab.value)
 if(type==='image/jpeg'){ctx.save();ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.restore()}
 return await new Promise((resolve,reject)=>c.toBlob(blob=>blob&&blob.type===type?resolve(blob):reject(Error('No se pudo generar la imagen del respaldo.')),type,.94))
}
async function createPhotoBackup(){
 if(!sourceFile||!image||busy.value||!folderBackupSupported)return
 if(backgroundImage){error.value='Retira la imagen de fondo local antes de guardar un respaldo editable.';return}
 busy.value=true;error.value=''
 try{
  const source=await photoSourceIdentity(sourceFile)
  const project=cleanPhotoBackup(buildPhotoProject(source))
  const output=await renderPhotoBlob('image/png')
  if(disposed)return
  const parent=await window.showDirectoryPicker({mode:'readwrite'})
  const folderName='nexora-foto-respaldo-'+new Date().toISOString().replace(/[:.]/g,'-')
  const folder=await parent.getDirectoryHandle(folderName,{create:true})
  await savePhotoBackupFolder(folder,sourceFile,project,output)
  downloaded=true;status.value='Respaldo completo guardado en '+folderName+'. Comprueba original, exportación y proyecto.json.'
 }catch(e){
  if(!disposed){if(e.name==='AbortError')status.value='Selección de carpeta cancelada.';else error.value=e.message||'No se pudo crear el respaldo completo.'}
 }finally{busy.value=false}
}
async function applyPhotoProject(project){
 const restoredLut=project.colorLab?parseCubeLut(project.colorLab.text):null
 const prepared=new Map()
 for(const layer of project.stickers){
  const bitmap=await graphicExportCanvas(layer.assetId,layer.color)
  if(disposed){bitmap?.close?.();return false}
  prepared.set(layer.id,bitmap)
 }
 if(disposed)return false
 clearLut();clearBackground();clearStickers();for(const [id,bitmap] of prepared)stickerImages.set(id,bitmap)
 if(restoredLut){pauseAuto();activeLut.value=restoredLut;lutText.value=project.colorLab.text;lutName.value=project.colorLab.name;lutIntensity.value=project.colorLab.intensity;autoStatus.value='Guardado automático pausado: filtro LUT local.'}
 settings.value=project.settings;stickers.value=project.stickers;selectedStickerId.value=project.stickers.at(-1)?.id||''
 await nextTick();return true
}
async function restorePhotoFolder(){
 if(busy.value||!folderBackupSupported)return
 busy.value=true;error.value=''
 try{
  const folder=await window.showDirectoryPicker({mode:'read'})
  const bundle=await readPhotoBackupFolder(folder)
  if(disposed)return
  if(!confirmLeave())return
  busy.value=false
  const loaded=await load(bundle.sourceFile,true)
  if(!loaded||disposed)return
  busy.value=true
  if(!await applyPhotoProject(bundle.project))return
  downloaded=true;status.value='Respaldo recuperado. La exportación final original permanece en la carpeta exportacion.'
 }catch(e){
  if(!disposed){if(e.name==='AbortError')status.value='Selección de carpeta cancelada.';else error.value=e.message||'No se pudo restaurar la carpeta de respaldo.'}
 }finally{busy.value=false}
}
async function savePhotoProject(){
 if(!sourceFile||busy.value)return
 if(backgroundImage){error.value='Retira la imagen de fondo local antes de guardar un proyecto editable.';return}
 busy.value=true;error.value=''
 try{const source=await photoSourceIdentity(sourceFile);if(disposed)return;const text=serializePhotoBackup(buildPhotoProject(source)),url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='nexora-foto-proyecto.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);status.value='Proyecto JSON descargado: conserva el original y verifica la copia.'}catch(e){if(!disposed)error.value=e.message||'No se pudo guardar el proyecto.'}finally{busy.value=false}
}
async function restorePhotoProject(file){
 if(!file||!sourceFile||busy.value)return
 busy.value=true;error.value=''
 try{
  if(file.size>photoProjectLimit)throw Error('Proyecto demasiado grande.')
  const project=readPhotoBackup(await file.text()),identity=await photoSourceIdentity(sourceFile)
  if(!matchesPhotoSource(project.source,identity))throw Error('La fotografía abierta no coincide con el original de este proyecto.')
  if(disposed||!window.confirm('¿Restaurar los ajustes, stickers y LUT guardados? Se sustituirán los ajustes actuales; el original se conserva.'))return
  await applyPhotoProject(project)
  status.value='Proyecto recuperado. Descarga o respalda el resultado al finalizar.'
 }catch(e){if(!disposed)error.value=e.message||'No se pudo recuperar el proyecto.'}finally{busy.value=false}
}
const recoveryKey=computed(()=>photoRecoveryKey(props.userId)),autoSave=ref(false),autoStatus=ref('')
let autoTimer=null,autoIdentity=null,autoEpoch=0
function pauseAuto(){++autoEpoch;clearTimeout(autoTimer);autoTimer=null;autoSave.value=false;autoIdentity=null}
async function beginAuto(){
 if(!autoSave.value||!sourceFile||!recoveryKey.value||backgroundImage||activeLut.value)return
 const epoch=++autoEpoch,file=sourceFile
 try{
  const identity=await photoSourceIdentity(file)
  if(disposed||epoch!==autoEpoch||file!==sourceFile||!autoSave.value)return
  autoIdentity=identity
  const old=localStorage.getItem(recoveryKey.value)
  if(old&&!recoverPhotoProject(old,identity)&&!window.confirm('Existe una copia de otra fotografía. ¿Reemplazarla?')){pauseAuto();return}
  if(old&&recoverPhotoProject(old,identity)&&!window.confirm('Existe una copia de esta fotografía. ¿Reemplazarla por los ajustes actuales? Si quieres recuperar la copia, cancela y pulsa Recuperar sesión.')){pauseAuto();return}
  scheduleAuto()
 }catch(e){autoStatus.value=e.message||'No se pudo iniciar la recuperación.';pauseAuto()}
}
function writeAuto(){
 if(!autoSave.value||!autoIdentity||!recoveryKey.value||!sourceFile||backgroundImage||activeLut.value||disposed||busy.value)return
 try{localStorage.setItem(recoveryKey.value,encodePhotoRecovery({format:'nexora-photo-project-v1',source:autoIdentity,settings:settings.value,stickers:stickers.value}));autoStatus.value='Copia local guardada · '+new Date().toLocaleTimeString()}catch(e){autoStatus.value=e.message||'No se pudo guardar la copia local.';pauseAuto()}
}
function scheduleAuto(){clearTimeout(autoTimer);if(autoSave.value&&autoIdentity&&!backgroundImage&&!activeLut.value)autoTimer=setTimeout(writeAuto,1000)}
async function restoreAuto(){
 if(!sourceFile||!recoveryKey.value||busy.value)return
 pauseAuto();busy.value=true
 try{const project=recoverPhotoProject(localStorage.getItem(recoveryKey.value),await photoSourceIdentity(sourceFile));if(!project){autoStatus.value='No hay una copia para esta fotografía exacta.';return}if(disposed||!window.confirm('¿Recuperar los ajustes locales guardados?'))return;await applyPhotoProject(project);autoStatus.value='Proyecto recuperado. Descarga el resultado o vuelve a activar el guardado.'}catch(e){autoStatus.value=e.message||'No se pudo recuperar la copia.'}finally{busy.value=false}
}
function deleteAuto(){if(!recoveryKey.value||!window.confirm('¿Eliminar solo la copia local de recuperación?'))return;pauseAuto();try{localStorage.removeItem(recoveryKey.value);autoStatus.value='Copia local eliminada.'}catch{autoStatus.value='No se pudo eliminar la copia.'}}
watch(autoSave,v=>{if(v)beginAuto();else{++autoEpoch;clearTimeout(autoTimer);autoIdentity=null}})
watch(backgroundName,v=>{if(v){pauseAuto();autoStatus.value='Guardado automático pausado: imagen de fondo externa.'}})
watch(()=>props.userId,()=>{pauseAuto();autoStatus.value=''})
watch([settings,stickers],scheduleAuto,{deep:true})
watch(busy,v=>{if(!v)scheduleAuto()})
function close(){if(!busy.value&&confirmLeave()){writeAuto();emit('close')}}
function beforeLeave(e){writeAuto();if(image&&!downloaded){e.preventDefault();e.returnValue=''}}
watch(settings,()=>{sampling.value=false;downloaded=false;original.value=false;status.value='';nextTick(requestRender)},{deep:true})
watch(stickers,()=>{downloaded=false;original.value=false;status.value='';nextTick(requestRender)},{deep:true})
watch([activeLut,lutIntensity],()=>{downloaded=false;original.value=false;status.value='';nextTick(requestRender)})
watch(photoPreview,requestRender)
watch(original,v=>{if(!v)sampling.value=false;nextTick(requestRender)})
onMounted(()=>window.addEventListener('beforeunload',beforeLeave))
onBeforeUnmount(()=>{writeAuto();pauseAuto();disposed=true;window.removeEventListener('beforeunload',beforeLeave);image?.close();backgroundImage?.close();if(renderFrame!==null)cancelAnimationFrame(renderFrame);sourceFile=null;stickerImages.clear()})
</script>
<style scoped>
.photo-studio{width:100%;min-height:100%;background:#17181f;color:white;padding:16px}.photo-studio header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}.photo-studio header small{color:#ffab83;letter-spacing:.12em;font-size:10px}.photo-studio h2{margin:4px 0;font-size:23px;line-height:1.2}.photo-work{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px}.photo-work main{display:grid;align-content:start;gap:10px;min-width:0}.photo-monitor{min-height:260px;background:#0a0b0e;border:1px solid #ffffff18;border-radius:12px;display:grid;place-items:center;padding:10px}.photo-monitor canvas{max-width:100%;max-height:68vh;object-fit:contain;touch-action:none;cursor:crosshair}.photo-empty{text-align:center;color:#c5c4cd;padding:20px}.photo-empty h3,.photo-work h3{font-size:15px;margin:8px 0}.photo-work aside{display:grid;gap:9px;align-content:start;max-height:80vh;overflow:auto;padding:4px}.photo-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.photo-actions span,.photo-note{color:#c8c7d0;font-size:12px;line-height:1.5;overflow-wrap:anywhere}.photo-looks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.photo-looks button{padding:9px 4px;background:#272832;color:#eee;border:1px solid #ffffff24;border-radius:7px;cursor:pointer}.photo-looks button.chosen{border-color:#ff985c;color:#ffb38b}.photo-slider label{display:flex;justify-content:space-between;font-size:12px}.photo-note{margin:4px 0}@media(max-width:700px){.photo-work{grid-template-columns:1fr}.photo-monitor{min-height:160px}.photo-monitor canvas{max-height:38vh}.photo-work aside{max-height:none;overflow:visible}.photo-studio{padding:12px}}
.photo-stickers{border:1px solid #ffffff24;border-radius:8px;padding:4px}.photo-sticker-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;max-height:270px;overflow:auto;margin:8px 0}.photo-sticker-grid button,.photo-layer-list button{background:#272832;border:1px solid #ffffff24;border-radius:6px;color:#eee;cursor:pointer;padding:5px;font-size:11px;overflow-wrap:anywhere}.photo-sticker-grid button:disabled,.photo-layer-list button:disabled{opacity:.5;cursor:default}.photo-sticker-grid img{width:100%;height:46px;object-fit:contain;display:block}.photo-layer-list{display:grid;gap:4px;margin:6px 0}.photo-layer-list button.chosen{border-color:#ff985c;color:#ffb38b}
.photo-favorite-card{display:grid;align-content:start;min-width:0}.photo-favorite-card>button{width:100%}

/* Touch-first photo controls; retain the existing canvas and export pipeline. */
.photo-studio{background:#131418;padding:18px}.photo-studio header{border-bottom:1px solid #ffffff16;padding:4px 0 14px;flex-wrap:wrap}.photo-studio h2{font-size:clamp(21px,2.6vw,28px);letter-spacing:-.035em}.photo-work{gap:18px;grid-template-columns:minmax(0,1fr) minmax(280px,340px)}.photo-work aside{background:#1d1e24;border:1px solid #ffffff16;border-radius:12px;padding:14px;min-width:0;scrollbar-width:thin}.photo-monitor{border-radius:14px;min-width:0}.photo-actions .q-btn,.photo-looks button{min-height:44px}.photo-studio .photo-slider{padding:6px 2px}.photo-studio .photo-sticker-grid button,.photo-studio .photo-layer-list button{min-height:44px}.photo-studio button:focus-visible{outline:2px solid #ffb187;outline-offset:2px}
@media(max-width:700px){.photo-studio{padding:12px 10px calc(18px + env(safe-area-inset-bottom,0px))}.photo-work{grid-template-columns:minmax(0,1fr);gap:12px}.photo-studio header>div:first-child{flex:1}.photo-studio header .photo-actions{width:100%;gap:6px}.photo-studio header .photo-actions .q-btn:not(.q-btn--round){flex:1;font-size:11px}.photo-work aside{padding:12px;overflow:visible;max-height:none}.photo-monitor{min-height:170px}.photo-monitor canvas{max-height:44dvh}.photo-studio .photo-actions{gap:6px}.photo-studio .photo-actions span{font-size:11px}}
.photo-monitor.transparent{background:repeating-conic-gradient(#31323a 0 25%,#494a53 0 50%) 50% / 20px 20px}.photo-finish{border:1px solid #ffffff20;border-radius:10px;padding:5px}.photo-finish .photo-slider{margin:8px 0}.photo-finish input[type=color]{width:42px;height:38px;vertical-align:middle;border:1px solid #ffffff30;border-radius:6px;background:#202127}
.mask-tools{display:grid;gap:8px;margin:14px 0;padding:10px;border:1px solid #ffffff20;border-radius:8px}.mask-tools .q-btn{min-height:40px}

.photo-mobile-tabs{display:none}.photo-tool-group{display:grid;gap:9px;min-width:0}
@media(max-width:760px){
 .mobile-first-photo{height:100dvh;max-height:100dvh;display:flex;flex-direction:column;overflow:hidden!important;padding:calc(7px + env(safe-area-inset-top,0px)) 8px calc(8px + env(safe-area-inset-bottom,0px))}
 .mobile-first-photo header{flex-shrink:0;margin:0 0 6px;padding:0 2px 7px;gap:4px;flex-wrap:nowrap}.mobile-first-photo header>div:first-child{min-width:0}.mobile-first-photo header h2{font-size:16px}.mobile-first-photo header small{font-size:9px}.mobile-first-photo header .photo-actions{width:auto;flex-wrap:nowrap;gap:2px}.mobile-first-photo header .photo-actions .q-btn{min-width:36px;min-height:44px;padding:4px}.mobile-first-photo header .photo-actions .q-btn:not(.q-btn--round) :deep(.block){display:none}
 .mobile-first-photo .photo-work{display:flex;flex-direction:column;flex:1;min-height:0;gap:6px;overflow:hidden}
 .mobile-first-photo .photo-work main{flex-shrink:0;max-height:47dvh;gap:4px;overflow:auto}.mobile-first-photo .photo-monitor{min-height:100px;padding:4px}.mobile-first-photo .photo-monitor canvas{max-height:30dvh}.mobile-first-photo .photo-work main>.photo-actions{gap:4px}.mobile-first-photo .photo-work main>.photo-note{font-size:10px;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 .mobile-first-photo .photo-work aside{flex:1;min-height:0;max-height:none;overflow:auto;padding:8px 9px 14px;gap:8px}
 .photo-mobile-tabs{position:sticky;top:-8px;z-index:4;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;background:#1d1e24;padding:5px 0;border-bottom:1px solid #ffffff20}.photo-mobile-tabs button{min-width:0;min-height:48px;display:grid;justify-items:center;align-content:center;gap:4px;background:#282b33;color:#ddd;border:1px solid transparent;border-radius:8px;font:inherit;font-size:10px;cursor:pointer}.photo-mobile-tabs button.active{background:#16d3d616;color:#16d3d6;border-color:#16d3d655}
 .photo-tool-group:not(.photo-tool-active){display:none}.mobile-first-photo .photo-tool-group .q-btn{min-height:44px}.mobile-first-photo .photo-tool-group .q-field,.mobile-first-photo .photo-tool-group>*{min-width:0;max-width:100%}
 .mobile-first-photo .photo-looks{max-height:210px;overflow:auto}
}
@media(max-width:760px) and (max-height:550px){.mobile-first-photo .photo-monitor canvas{max-height:20dvh}.mobile-first-photo .photo-work main{max-height:38dvh}.mobile-first-photo header h2{font-size:14px}}
</style>
