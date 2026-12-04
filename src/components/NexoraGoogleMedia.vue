<template>
 <section class="google-media">
  <header><q-icon name="smart_display" size="32px" color="red"/><div><h3>YouTube · Google</h3><p>Busca videos públicos mediante YouTube Data API y reprodúcelos con el reproductor oficial.</p></div></header>
  <q-expansion-item v-model="settings" icon="settings" label="Configurar acceso a Google" :caption="keyReady?'Clave configurada para esta sesión':'Se requiere una clave de API para buscar dentro de Nexora'">
   <div class="google-config">
    <p>Usa una clave de navegador restringida a YouTube Data API v3 y a tu dominio. No uses contraseñas ni credenciales de cuentas de servicio.</p>
    <q-input v-model="key" dark outlined type="password" autocomplete="off" label="Clave de YouTube Data API" :disable="busy"/>
    <div class="google-actions"><a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener noreferrer">Activar YouTube Data API v3</a><a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer">Crear o restringir clave</a><q-btn flat no-caps label="Quitar clave" :disable="busy" @click="clearKey"/></div>
    <p>Restricción HTTP recomendada: {{origin}}/*. La clave solo permanece en memoria mientras este módulo esté abierto. Google aplica sus propias cuotas.</p>
   </div>
  </q-expansion-item>
  <form class="google-search" @submit.prevent="search(true)"><q-input v-model="query" dark outlined label="Artista, canción, video o tema" maxlength="200" :disable="busy"/><q-btn type="submit" unelevated color="deep-orange" icon="search" label="Buscar en YouTube" no-caps :disable="busy||!keyReady||!query.trim()"/></form>
  <div class="google-actions">
   <a :href="googleMediaSearch(query,'videos')" target="_blank" rel="noopener noreferrer">Google Videos</a>
   <a :href="googleMediaSearch(query,'images')" target="_blank" rel="noopener noreferrer">Google Imágenes</a>
   <a :href="youtubeSearchLink" target="_blank" rel="noopener noreferrer">Abrir búsqueda en YouTube</a>
  </div>
  <p>Google y YouTube reciben tus consultas y solicitudes de reproducción. Consulta la <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">política de privacidad de Google</a> y los <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">términos de YouTube</a>.</p>
  <form class="google-search" @submit.prevent="openLink"><q-input v-model="link" dark outlined label="Pega un enlace de YouTube para reproducir" :disable="busy"/><q-btn outline color="deep-orange" no-caps icon="play_arrow" label="Reproducir" type="submit" :disable="busy||!youtubeId(link)"/></form>
  <div v-if="selected" class="google-player"><div class="google-actions"><strong>{{selected.title}}</strong><q-btn flat dense round icon="close" aria-label="Cerrar reproductor" @click="selected=null"/></div><iframe :src="youtubeEmbed(selected.id)" :title="selected.title" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen/><a :href="youtubeWatch(selected.id)" target="_blank" rel="noopener noreferrer">Ver en YouTube</a></div>
  <div v-if="busy" class="google-actions"><q-linear-progress indeterminate class="col" color="deep-orange"/><q-btn flat no-caps label="Cancelar búsqueda" @click="cancel"/></div>
  <p v-if="error" role="alert" class="google-error">{{error}}</p>
  <p v-if="searched&&!items.length&&!busy&&!error">No se encontraron videos reproducibles para esta búsqueda.</p>
  <div class="google-results">
   <article v-for="item in items" :key="item.id">
    <button type="button" class="google-thumb" :aria-label="'Reproducir '+item.title" @click="selected=item"><img :src="item.thumbnail" alt="" loading="lazy" referrerpolicy="no-referrer"/><span v-if="mediaTime(item.duration)">{{mediaTime(item.duration)}}</span></button>
    <div><strong>{{item.title}}</strong><p>{{item.channel}} · YouTube</p><div class="google-actions"><q-btn dense unelevated color="deep-orange" no-caps icon="play_arrow" label="Reproducir" @click="selected=item"/><a :href="youtubeWatch(item.id)" target="_blank" rel="noopener noreferrer">Ver en YouTube</a></div></div>
   </article>
  </div>
  <q-btn v-if="next" flat no-caps color="deep-orange" label="Más videos" :disable="busy||!keyReady" @click="search(false)"/>
  <p>Los videos de YouTube se reproducen con el reproductor oficial. Para descargar o convertir a MP4/MP3, usa las fuentes abiertas, archivos propios o enlaces de descarga autorizados en las otras pestañas de Media Finder.</p>
 </section>
</template>
<script setup>
import {ref,computed,onBeforeUnmount} from 'vue'
import {youtubeId,youtubeWatch,youtubeEmbed,youtubeKeyValid,searchYouTube,googleMediaSearch} from '../services/nexoraYouTube.js'
import {mediaTime} from '../services/nexoraMediaFinder.js'
const key=ref(''),settings=ref(true),query=ref(''),link=ref(''),items=ref([]),next=ref(null),selected=ref(null),busy=ref(false),searched=ref(false),error=ref('')
const keyReady=computed(()=>youtubeKeyValid(key.value)),origin=window.location.origin
const youtubeSearchLink=computed(()=>'https://www.youtube.com/results?'+new URLSearchParams({search_query:query.value.trim()}))
let controller=null,lastQuery='',disposed=false
function cancel(){controller?.abort()}
function clearKey(){key.value='';items.value=[];next.value=null;searched.value=false;error.value='';settings.value=true}
function openLink(){const id=youtubeId(link.value);if(id)selected.value={id,title:'Video de YouTube'}}
async function search(reset){
 if(busy.value||!keyReady.value||disposed)return
 if(reset){lastQuery=query.value.trim();items.value=[];next.value=null;searched.value=false;selected.value=null}
 if(!lastQuery||!reset&&!next.value)return
 busy.value=true;error.value='';controller=new AbortController()
 try{
  const result=await searchYouTube(lastQuery,key.value,{pageToken:reset?null:next.value,signal:controller.signal})
  if(disposed||controller.signal.aborted)return
  const seen=new Set(items.value.map(i=>i.id));items.value=[...items.value,...result.items.filter(i=>!seen.has(i.id)&&seen.add(i.id))];next.value=result.next;searched.value=true;settings.value=false
 }catch(e){if(!disposed)error.value=controller.signal.aborted?'Búsqueda cancelada.':e.message}
 finally{controller=null;if(!disposed)busy.value=false}
}
onBeforeUnmount(()=>{disposed=true;controller?.abort();key.value='';items.value=[];selected.value=null})
</script>
<style scoped>
.google-media{display:grid;gap:12px;min-width:0}.google-media header{display:flex;gap:12px;align-items:center}.google-media h3{font-size:20px;margin:0}.google-media p{font-size:13px;color:#c7c7cf;overflow-wrap:anywhere}.google-media a{color:#16d3d6}.google-config{display:grid;gap:8px;padding:10px}.google-actions{display:flex;flex-wrap:wrap;gap:12px;align-items:center}.google-search{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}.google-results{display:grid;gap:12px}.google-results article{display:grid;grid-template-columns:minmax(150px,260px) minmax(0,1fr);gap:14px;padding:12px;border:1px solid #41434a;border-radius:10px}.google-results strong{overflow-wrap:anywhere}.google-thumb{border:0;border-radius:10px;overflow:hidden;aspect-ratio:16/9;position:relative;background:#111;cursor:pointer}.google-thumb img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.google-thumb span{position:absolute;bottom:5px;right:5px;background:#111e;color:white;padding:3px 5px;border-radius:3px}.google-player iframe{width:100%;aspect-ratio:16/9;border:0;min-height:200px}.google-error{color:#ff9e9e!important}@media(max-width:600px){.google-search,.google-results article{grid-template-columns:1fr}}
</style>
