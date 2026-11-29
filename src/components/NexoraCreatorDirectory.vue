<template>
<section v-if="available" class="creator-directory">
  <h2>Creadores de Nexora</h2><p>Descubre los perfiles y trabajos autorizados de nuestra comunidad.</p>
  <q-form class="directory-filter" @submit="page=1;load()"><q-input dark outlined dense v-model="query" label="Buscar creador" maxlength="80" clearable/><q-select dark outlined dense v-model="specialty" :options="options" emit-value map-options label="Especialidad"/><q-btn unelevated color="deep-orange" type="submit" label="Buscar" no-caps/></q-form>
  <p v-if="error" role="alert">{{error}}</p><q-spinner v-if="loading" color="deep-orange" size="32px"/><p v-else-if="!profiles.length&&!error">No hay perfiles para mostrar.</p>
  <div class="creator-grid"><button v-for="profile in profiles" :key="profile.id" class="creator-card" @click="open(profile)"><div class="cover"><img v-if="url(profile.cover)" :src="url(profile.cover)" alt="" loading="lazy"/><q-icon v-else name="palette" size="36px"/></div><div class="identity"><q-avatar size="52px" color="grey-9"><img v-if="url(profile.avatar)" :src="url(profile.avatar)" alt=""/><q-icon v-else name="person"/></q-avatar><div><strong>{{profile.name}}</strong><small>{{labels[profile.specialty]}}</small></div></div><p>{{profile.bio}}</p><span>Ver portafolio <q-icon name="arrow_forward"/></span></button></div>
  <q-pagination v-if="last>1" v-model="page" :max="last" color="deep-orange" @update:model-value="load"/>
  <q-dialog v-model="dialog" maximized><q-card dark class="profile-detail"><q-card-section class="detail-head"><div><h2>{{detail?.profile?.name||'Portafolio del creador'}}</h2><p>{{labels[detail?.profile?.specialty]}}</p></div><q-btn flat round icon="close" aria-label="Cerrar perfil" v-close-popup/></q-card-section><q-card-section><img v-if="url(detail?.profile?.cover)" class="detail-cover" :src="url(detail.profile.cover)" alt="Portada del perfil"/><p>{{detail?.profile?.bio}}</p><p v-if="detailError" role="alert">{{detailError}}</p><q-spinner v-if="detailLoading" color="deep-orange" size="32px"/><template v-else><h3>Trabajos autorizados</h3><p v-if="detail&&!detail.works?.data?.length">Este perfil no tiene trabajos visibles.</p><div class="creator-grid"><article v-for="work in detail?.works?.data||[]" :key="work.id" class="work"><img v-if="work.asset?.kind==='photo'&&url(work.asset)" :src="url(work.asset)" :alt="work.title" loading="lazy"/><video v-else-if="work.asset?.kind==='video'&&url(work.asset)" :src="url(work.asset)" controls playsinline preload="none" :aria-label="work.title"/><h3>{{work.title}}</h3><small>Autor: {{work.author}}</small><p>{{work.description}}</p></article></div><q-pagination v-if="detailLast>1" v-model="detailPage" :max="detailLast" color="deep-orange" @update:model-value="loadDetail"/></template></q-card-section></q-card></q-dialog>
</section>
</template>
<script setup>
import {ref,onMounted,onBeforeUnmount,watch} from 'vue'
import {api} from '../boot/axios'
import {communityAssetUrl} from '../services/sensacionesCommunity'
const props=defineProps({offline:Boolean})
const labels={photo:'Fotografía',video:'Video',design:'Diseño',mixed:'Multidisciplinario'}
const options=[{label:'Todas',value:''},...Object.entries(labels).map(([value,label])=>({value,label}))]
const available=ref(false),profiles=ref([]),query=ref(''),specialty=ref(''),page=ref(1),last=ref(1),loading=ref(false),error=ref('')
const dialog=ref(false),selected=ref(null),detail=ref(null),detailPage=ref(1),detailLast=ref(1),detailLoading=ref(false),detailError=ref('')
let disposed=false,revision=0,detailRevision=0
const url=asset=>communityAssetUrl(asset,api.defaults.baseURL)
async function load(){
  if(props.offline||disposed)return
  const request=++revision;loading.value=true;error.value=''
  try{const {data}=await api.get('/sensaciones/community/creators',{params:{q:query.value||undefined,specialty:specialty.value||undefined,page:page.value}})
    if(disposed||request!==revision)return
    if(!Array.isArray(data?.data))throw new Error('Respuesta inválida')
    available.value=true;profiles.value=data.data;last.value=Math.max(1,Number(data.last_page)||1)
  }catch(e){if(!disposed&&request===revision){profiles.value=[];if(e.response?.status===404)available.value=false;else error.value='No se pudo consultar el directorio.'}}
  finally{if(!disposed&&request===revision)loading.value=false}
}
function open(profile){selected.value=profile.id;detail.value=null;detailPage.value=1;dialog.value=true;loadDetail()}
async function loadDetail(){
  if(!selected.value||disposed||!dialog.value)return
  const request=++detailRevision;detailLoading.value=true;detailError.value='';detail.value=null
  try{const {data}=await api.get('/sensaciones/community/creators/'+selected.value,{params:{page:detailPage.value}})
    if(disposed||request!==detailRevision||!dialog.value)return
    if(!data?.profile||!Array.isArray(data?.works?.data))throw new Error('Respuesta inválida')
    detail.value=data;detailLast.value=Math.max(1,Number(data.works.last_page)||1)
  }catch{if(!disposed&&request===detailRevision)detailError.value='El perfil ya no está disponible o no pudo cargarse.'}
  finally{if(!disposed&&request===detailRevision)detailLoading.value=false}
}
watch(dialog,open=>{if(!open){++detailRevision;detail.value=null;selected.value=null}})
onMounted(load)
onBeforeUnmount(()=>{disposed=true;++revision;++detailRevision})
</script>
<style scoped>
.creator-directory{display:grid;gap:12px;padding:clamp(16px,3vw,26px);border:1px solid #ffffff18;background:#1b1b22;color:#f5f4f2;border-radius:14px}.creator-directory h2,.creator-directory p{margin:0}.creator-directory p,.work p{color:#bbb;overflow-wrap:anywhere}.directory-filter{display:flex;gap:8px;flex-wrap:wrap}.directory-filter>*{flex:1 1 140px}.creator-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:12px}.creator-card{background:#141419;border:1px solid #ffffff20;border-radius:10px;color:#f5f4f2;text-align:left;padding:0 0 14px;overflow:hidden;cursor:pointer;font:inherit}.creator-card:focus-visible{outline:2px solid #ff7800}.cover{height:112px;display:grid;place-items:center;background:linear-gradient(120deg,#33292b,#24242a);color:#ff985c}.cover img{width:100%;height:112px;object-fit:cover}.identity{display:flex;align-items:center;gap:10px;padding:12px 12px 0;overflow-wrap:anywhere}.identity small{display:block;color:#ffb28b}.creator-card p,.creator-card>span{display:block;padding:8px 12px}.creator-card>span{color:#ff985c;font-size:13px}.detail-head{display:flex;justify-content:space-between;gap:12px;align-items:center}.detail-cover{width:100%;max-height:240px;object-fit:cover;border-radius:8px}.profile-detail{width:100%;max-width:900px;margin:auto}.work{background:#17171e;padding:12px;border-radius:8px;overflow-wrap:anywhere}.work img,.work video{display:block;width:100%;max-height:300px;object-fit:contain;background:#08080a}.work h3{font-size:17px}.work small{color:#ffb28b}
</style>