<template>
<q-expansion-item dense expand-separator icon="library_music" label="Biblioteca de sonidos · 8 efectos" class="sound-library">
 <p class="sound-note">Efectos originales sintetizados en tu navegador. Escucha o descarga el WAV; también puedes usarlo como pista adicional.</p>
 <div v-for="asset in soundAssets" :key="asset.id" class="sound-row"><div><strong>{{asset.label}}</strong><small>{{asset.duration}} s</small></div><q-btn flat round dense icon="play_arrow" color="deep-orange" :disable="disabled" :aria-label="'Escuchar '+asset.label" @click="preview(asset)"/><q-btn flat round dense icon="download" :disable="disabled" :aria-label="'Descargar '+asset.label" @click="download(asset)"/><q-btn flat round dense icon="add" color="deep-orange" :disable="disabled" :aria-label="'Usar '+asset.label" @click="use(asset)"/></div>
 <audio v-if="previewUrl" ref="player" :src="previewUrl" controls preload="auto" style="width:100%"/>
 <p v-if="message" role="status" class="sound-note">{{message}}</p>
</q-expansion-item>
</template>
<script setup>
import {ref,nextTick,watch,onBeforeUnmount} from 'vue'
import {soundAssets,soundAssetWav} from '../services/nexoraAssets'
const props=defineProps({disabled:Boolean})
const emit=defineEmits(['use'])
const previewUrl=ref(''),player=ref(null),message=ref('')
let rev=0,disposed=false
function stop(){++rev;player.value?.pause();if(previewUrl.value)URL.revokeObjectURL(previewUrl.value);previewUrl.value=''}
function file(asset){return new File([soundAssetWav(asset.id)],'nexora-'+asset.id+'.wav',{type:'audio/wav'})}
async function preview(asset){if(props.disabled)return;stop();const request=rev;try{previewUrl.value=URL.createObjectURL(file(asset));await nextTick();if(disposed||request!==rev)return;await player.value?.play();message.value=asset.label}catch(e){if(!disposed&&request===rev)message.value='No se pudo reproducir. Puedes descargar el WAV.'}}
function download(asset){if(props.disabled)return;try{const f=file(asset),u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}catch(e){message.value=e.message}}
function use(asset){if(props.disabled)return;try{stop();emit('use',file(asset))}catch(e){message.value=e.message}}
watch(()=>props.disabled,v=>{if(v)stop()})
onBeforeUnmount(()=>{disposed=true;stop()})
</script>
<style scoped>
.sound-library{border:1px solid #ff780044;border-radius:8px;padding:4px;background:#202027}.sound-note{font-size:11px;color:#c0c0c7;margin:8px}.sound-row{display:flex;align-items:center;gap:2px;padding:6px;border-top:1px solid #ffffff12}.sound-row>div{flex:1;min-width:0;display:grid;gap:2px}.sound-row strong{font-size:12px}.sound-row small{color:#aaa;font-size:10px}
</style>