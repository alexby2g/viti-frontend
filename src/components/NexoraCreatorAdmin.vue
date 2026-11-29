<template>
<section class="creator-admin">
  <div class="head"><div><h2>Perfiles de creadores</h2><p>Asocia trabajos aprobados de un mismo autor con su autorización documentada.</p></div><q-btn flat color="deep-orange" icon="refresh" label="Actualizar" no-caps :disable="busy" @click="load"/></div>
  <q-banner v-if="unavailable" class="bg-grey-9">El módulo de perfiles aún no está habilitado en este entorno.</q-banner>
  <template v-else>
    <p v-if="message" role="status">{{message}}</p>
    <q-form class="search" @submit="page=1;load()"><q-input dark outlined dense v-model="query" label="Buscar perfiles" maxlength="80"/><q-btn color="deep-orange" label="Buscar" no-caps type="submit" :disable="busy"/><q-btn outline color="grey-4" label="Nuevo perfil" no-caps :disable="busy" @click="newProfile"/></q-form>
    <div class="profile-list"><button v-for="profile in profiles" :key="profile.id" :disabled="busy" @click="select(profile.id)"><strong>{{profile.name}}</strong><small>#{{profile.id}} · {{labels[profile.specialty]}} · {{profile.published?'Público':'Borrador'}}</small></button></div><q-pagination v-if="last>1" v-model="page" :max="last" color="deep-orange" :disable="busy" @update:model-value="load"/>
    <q-form v-if="editing" class="edit-form" @submit="save"><h3>{{id?'Editar perfil #'+id:'Crear perfil en borrador'}}</h3>
      <q-input v-if="!id" dark outlined v-model="proposalId" type="number" min="1" step="1" label="ID de propuesta aprobada" :disable="busy" required hint="Consulta el número en el panel de moderación."/>
      <q-input dark outlined v-model="form.name" label="Nombre artístico autorizado" maxlength="80" required :disable="busy"/>
      <q-select dark outlined v-model="form.specialty" :options="options" emit-value map-options label="Especialidad" :disable="busy"/>
      <q-input dark outlined v-model="form.bio" label="Biografía pública" type="textarea" maxlength="800" :disable="busy"/>
      <template v-if="id"><q-select dark outlined v-model="form.avatar_asset_id" :options="imageOptions" emit-value map-options clearable label="Imagen de perfil (obra autorizada)" :disable="busy"/><q-select dark outlined v-model="form.cover_asset_id" :options="imageOptions" emit-value map-options clearable label="Portada (obra autorizada)" :disable="busy"/><q-toggle dark v-model="form.published" label="Perfil público" :disable="busy"/></template>
      <q-checkbox dark v-model="authorization" label="Confirmo que el autor autorizó este perfil, sus datos públicos y los cambios indicados." :disable="busy"/>
      <q-btn color="deep-orange" label="Guardar perfil" type="submit" no-caps :loading="busy" :disable="busy||!authorization||!form.name.trim()"/>
      <div v-if="id" class="works"><h3>Trabajos vinculados</h3><div v-for="work in works" :key="work.id" class="work-row"><div><strong>{{work.title}}</strong><small>#{{work.id}} · {{work.author}} · {{work.status}}</small></div><q-btn v-if="work.id!==anchor" flat dense color="orange-4" label="Desvincular" no-caps :disable="busy" @click="unlink(work)"/></div>
        <q-input dark outlined dense v-model="linkId" type="number" min="1" step="1" label="ID de otra propuesta aprobada" :disable="busy"/><q-checkbox dark v-model="linkAuthorization" label="Confirmo que es el mismo autor y que autorizó la vinculación." :disable="busy"/><q-btn outline color="deep-orange" label="Vincular trabajo" no-caps :disable="busy||!linkAuthorization||!validId(linkId)" @click="link"/></div>
    </q-form>
    <NexoraCreatorInvitation v-if="id" :key="id" :profile-id="id"/>
  </template>
</section>
</template>
<script setup>
import {ref,computed,onMounted,onBeforeUnmount} from 'vue'
import {api,initCsrf} from '../boot/axios'
import NexoraCreatorInvitation from './NexoraCreatorInvitation.vue'
const root='/sensaciones/studio/community/creators'
const labels={photo:'Fotografía',video:'Video',design:'Diseño',mixed:'Multidisciplinario'}
const options=Object.entries(labels).map(([value,label])=>({value,label}))
const profiles=ref([]),query=ref(''),page=ref(1),last=ref(1),busy=ref(false),unavailable=ref(false),message=ref(''),editing=ref(false),id=ref(null),anchor=ref(null),proposalId=ref(''),linkId=ref(''),authorization=ref(false),linkAuthorization=ref(false),works=ref([]),images=ref([])
const blank=()=>({name:'',specialty:'mixed',bio:'',published:false,avatar_asset_id:null,cover_asset_id:null})
const form=ref(blank())
const imageOptions=computed(()=>images.value.map(image=>({label:image.title,value:Number(image.id)})))
const validId=value=>Number.isSafeInteger(Number(value))&&Number(value)>0
let disposed=false,revision=0
function newProfile(){if(busy.value)return;++revision;id.value=null;anchor.value=null;proposalId.value='';linkId.value='';authorization.value=false;linkAuthorization.value=false;form.value=blank();works.value=[];images.value=[];editing.value=true;message.value=''}
async function load(){
  if(disposed)return
  try{const {data}=await api.get(root,{params:{q:query.value||undefined,page:page.value}});if(disposed)return;if(!Array.isArray(data?.data))throw new Error('Respuesta inválida');profiles.value=data.data;last.value=Math.max(1,Number(data.last_page)||1);unavailable.value=false}
  catch(e){if(!disposed){profiles.value=[];unavailable.value=e.response?.status===404;if(!unavailable.value)message.value='No se pudieron cargar los perfiles.'}}
}
async function select(profileId){
  const request=++revision
  try{const {data}=await api.get(root+'/'+profileId);if(disposed||request!==revision)return;const p=data.profile;if(!p)throw new Error('Respuesta inválida');id.value=Number(p.id);anchor.value=Number(p.anchor_proposal_id);form.value={name:p.name,specialty:p.specialty,bio:p.bio||'',published:!!p.published,avatar_asset_id:p.avatar_asset_id==null?null:Number(p.avatar_asset_id),cover_asset_id:p.cover_asset_id==null?null:Number(p.cover_asset_id)};works.value=data.works||[];images.value=data.images||[];authorization.value=false;linkAuthorization.value=false;linkId.value='';editing.value=true}
  catch{if(!disposed&&request===revision)message.value='No se pudo abrir el perfil.'}
}
async function save(){
  if(busy.value||!authorization.value||!form.value.name.trim()||(!id.value&&!validId(proposalId.value)))return
  busy.value=true;message.value=''
  try{await initCsrf();const payload={...form.value,authorization:true};const {data}=id.value?await api.put(root+'/'+id.value,payload):await api.post(root,{...payload,proposal_id:Number(proposalId.value)});if(!data?.id)throw new Error('Sin confirmación');message.value='Perfil guardado.';await load();await select(data.id)}
  catch(e){message.value=e.response?.status===422?'Revisa los datos, permisos y propuestas seleccionadas.':'No se confirmó el guardado. Actualiza la lista antes de repetir.';authorization.value=false}
  finally{busy.value=false}
}
async function link(){
  if(busy.value||!id.value||!validId(linkId.value)||!linkAuthorization.value)return
  busy.value=true;message.value=''
  try{await initCsrf();await api.post(root+'/'+id.value+'/works',{proposal_id:Number(linkId.value),authorization:true});message.value='Trabajo vinculado.';await select(id.value)}
  catch(e){message.value=e.response?.status===422?'La propuesta debe estar aprobada y corresponder al mismo contacto.':'No se confirmó la vinculación. Actualiza el perfil.';linkAuthorization.value=false}
  finally{busy.value=false}
}
async function unlink(work){
  if(busy.value||!id.value||!window.confirm('¿Quitar este trabajo del perfil? No se eliminará la propuesta ni su archivo.'))return
  busy.value=true;message.value=''
  try{await initCsrf();await api.delete(root+'/'+id.value+'/works/'+work.id);message.value='Trabajo desvinculado.';await select(id.value)}
  catch{message.value='No se confirmó el cambio. Actualiza el perfil.'}
  finally{busy.value=false}
}
onMounted(load)
onBeforeUnmount(()=>{disposed=true;++revision})
</script>
<style scoped>
.creator-admin{display:grid;gap:14px}.head,.search,.work-row{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}.head p{color:#bbb}.search>*{flex:1 1 140px}.profile-list{display:grid;gap:8px}.profile-list button,.work-row{background:#141419;border:1px solid #ffffff20;border-radius:8px;padding:12px;color:#f5f4f2;text-align:left;font:inherit}.profile-list button{cursor:pointer}.profile-list small,.work-row small{display:block;color:#bbb;overflow-wrap:anywhere}.edit-form,.works{display:grid;gap:12px;padding:14px;border:1px solid #ffffff20;border-radius:10px}.works{margin-top:12px}.edit-form h3,.works h3{margin:0;font-size:18px}
</style>