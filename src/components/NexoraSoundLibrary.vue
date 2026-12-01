<template>
<q-expansion-item dense expand-separator icon="library_music"  :label="'Biblioteca gratuita · '+soundAssets.length+' recursos'" default-opened class="sound-library">
 <p class="sound-note">Sonidos y bases musicales originales, creados en tu navegador. Escucha, descarga en WAV, añade efectos en el punto actual o usa una base musical. No necesitas una suscripción.</p>
 <div class="sound-filters"><q-btn v-for="tab in tabs" :key="tab.value" dense no-caps :outline="category!==tab.value" :color="category===tab.value?'deep-orange':'grey-4'" :label="tab.label" :aria-pressed="category===tab.value" @click="category=tab.value"/></div><q-input dark dense outlined v-model="query" clearable placeholder="Buscar sonido o música" aria-label="Buscar recursos de audio"><template #prepend><q-icon name="search"/></template></q-input><p v-if="!visibleAssets.length" class="sound-note">{{category==='favorites'?'Todavía no tienes favoritos. Pulsa la estrella de un sonido para guardarlo aquí.':'No encontramos ese sonido. Prueba otra palabra.'}}</p><div v-for="asset in visibleAssets" :key="asset.id" class="sound-row"><div><strong>{{asset.label}}</strong><small>{{asset.kind==='music'?'Base musical · ':'Efecto · '}}{{asset.duration}} s</small></div><q-btn flat round dense :icon="favorites.includes(asset.id)?'star':'star_border'" :color="favorites.includes(asset.id)?'deep-orange':'grey-4'" :aria-label="(favorites.includes(asset.id)?'Quitar de favoritos ':'Guardar favorito ')+asset.label" :aria-pressed="favorites.includes(asset.id)" :disable="disabled" @click="toggleFavorite(asset.id)"/><q-btn flat round dense icon="play_arrow" color="deep-orange" :disable="disabled" :aria-label="'Escuchar '+asset.label" @click="preview(asset)"/><q-btn flat round dense icon="download" :disable="disabled" :aria-label="'Descargar '+asset.label" @click="download(asset)"/><q-btn flat round dense icon="add" color="deep-orange" :disable="disabled" :aria-label="'Usar '+asset.label" @click="use(asset)"/></div>
 <audio v-if="previewUrl" ref="player" :src="previewUrl" controls preload="auto" style="width:100%"/>
 <p v-if="storageWarning" class="sound-note">No se pudieron guardar los favoritos en este navegador; siguen disponibles durante esta sesión.</p><p v-else class="sound-note">Tus sonidos favoritos se conservan en este navegador.</p><p v-if="message" role="status" class="sound-note">{{message}}</p>
</q-expansion-item>
</template>
<script setup>
import {ref,computed,nextTick,watch,onBeforeUnmount} from 'vue'
import {soundAssets,soundAssetWav} from '../services/nexoraAssets'
import {useSoundFavorites} from '../services/nexoraSoundFavorites'
const props=defineProps({disabled:Boolean})
const emit=defineEmits(['use','audition'])
const previewUrl=ref(''),player=ref(null),message=ref('')
const category=ref('all'),query=ref('')
const {favorites,storageWarning,toggle:toggleFavorite}=useSoundFavorites()
const tabs=[{value:'all',label:'Todos'},{value:'effect',label:'Efectos'},{value:'music',label:'Música'},{value:'favorites',label:'Favoritos'}]
const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const visibleAssets=computed(()=>soundAssets.filter(a=>(category.value==='all'||category.value==='favorites'?category.value!=='favorites'||favorites.value.includes(a.id):(a.kind||'effect')===category.value)&&normalize(a.label+' '+a.id).includes(normalize(query.value))))
let rev=0,disposed=false
function stop(){++rev;player.value?.pause();if(previewUrl.value)URL.revokeObjectURL(previewUrl.value);previewUrl.value=''}
defineExpose({stop})
function file(asset){return new File([soundAssetWav(asset.id)],'nexora-'+asset.id+'.wav',{type:'audio/wav'})}
async function preview(asset){if(props.disabled)return;emit('audition');stop();const request=rev;try{previewUrl.value=URL.createObjectURL(file(asset));await nextTick();if(disposed||request!==rev)return;await player.value?.play();message.value=asset.label}catch(e){if(!disposed&&request===rev)message.value='No se pudo reproducir. Puedes descargar el WAV.'}}
function download(asset){if(props.disabled)return;try{const f=file(asset),u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}catch(e){message.value=e.message}}
function use(asset){if(props.disabled)return;try{stop();emit('use',file(asset),asset.kind||'effect',asset.id)}catch(e){message.value=e.message}}
watch(()=>props.disabled,v=>{if(v)stop()})
onBeforeUnmount(()=>{disposed=true;stop()})
</script>
<style scoped>
.sound-library{border:1px solid #ff780044;border-radius:8px;padding:4px;background:#202027}.sound-note{font-size:11px;color:#c0c0c7;margin:8px}.sound-row{display:flex;align-items:center;gap:2px;padding:6px;border-top:1px solid #ffffff12}.sound-row>div{flex:1;min-width:0;display:grid;gap:2px}.sound-row strong{font-size:12px}.sound-row small{color:#aaa;font-size:10px}
.sound-filters{display:flex;gap:5px;flex-wrap:wrap;margin:8px 0}.sound-library :deep(.q-field){margin:6px 0 10px}.sound-row{padding:9px 4px;min-height:48px}.sound-row strong{font-weight:600;line-height:1.3}.sound-row small{font-variant-numeric:tabular-nums}.sound-note{line-height:1.5}.sound-library{border-color:#ffffff24;background:#24252c}</style>