<template>
  <div class="security-notifications">
    <div class="head"><div><h3>Notificaciones de seguridad</h3><small>Últimos 30 días · hasta 50 eventos · cada minuto en seguridad; cada 3 minutos en otras secciones</small></div><div class="actions"><q-btn flat color="deep-orange" icon="refresh" label="Actualizar" no-caps :loading="loading" @click="load"/><q-btn flat color="grey-4" label="Marcar como leídas" no-caps :disable="!events.length||!unread" @click="markRead"/></div></div>
    <q-banner v-if="error" rounded class="bg-negative text-white">{{error}}</q-banner>
    <p v-else-if="!events.length&&!loading" class="muted">No hay notificaciones registradas.</p>
    <div v-for="event in events" :key="event.id" class="event">
      <q-icon :name="event.severity==='warning'?'warning_amber':'notifications'" :color="event.severity==='warning'?'orange':'deep-orange'" size="23px"/>
      <div><strong>{{event.description||event.action}}</strong><small>{{event.target?'Cuenta: '+event.target:''}}{{event.actor?' · Responsable: '+event.actor:''}} · {{date(event.created_at)}}</small><small v-if="event.ip">IP: {{event.ip}}</small></div>
      <q-badge v-if="event.id>seen" color="deep-orange">Nueva</q-badge>
    </div>
    <p class="muted">Los avisos son internos y se actualizan mientras el estudio está abierto. Un navegador nuevo puede deberse a la eliminación de sus datos locales. No implica por sí solo un acceso malicioso.</p>
    <div v-if="active" class="web-sessions">
      <div class="head"><div><h3>Sesiones web por cuenta</h3><small>Hasta 100 cuentas con sesiones vigentes</small></div><q-btn flat color="deep-orange" icon="refresh" label="Actualizar" no-caps :loading="webLoading" @click="loadWeb"/></div>
      <q-banner v-if="webError" rounded class="bg-negative text-white">{{webError}}</q-banner>
      <p v-else-if="webAvailable===false" class="muted">La revocación web no está disponible: el servidor debe utilizar sesiones en base de datos.</p>
      <p v-else-if="webAvailable&&!webRows.length&&!webLoading" class="muted">No se encontraron sesiones web vigentes.</p>
      <article v-for="row in webRows" :key="row.user_id" class="event"><q-icon name="language" size="25px" color="deep-orange"/><div><strong>{{row.name||row.username}}</strong><small>{{row.username}} · {{row.role}} · {{row.total}} sesiones · último uso {{date(row.last_activity)}}</small><small v-if="row.preserves_current">La sesión actual se conservará.</small></div><q-btn flat color="negative" label="Cerrar sesiones" no-caps @click="choose(row)"/></article>
    </div>
    <q-dialog v-model="dialog" persistent><q-card dark class="confirm"><q-card-section><h3>Revocar sesiones web</h3><p>Se cerrarán las sesiones web de {{target?.username}} excepto la sesión actual, si corresponde. Confirma ambos datos de seguridad.</p></q-card-section><q-form @submit="revoke"><q-card-section class="fields"><q-input dark outlined type="password" autocomplete="current-password" v-model="password" label="Contraseña actual" :disable="working" :rules="[v=>!!v||'Campo requerido']"/><q-input dark outlined type="password" autocomplete="off" v-model="secret" label="Código administrativo" :disable="working" :rules="[v=>!!v||'Campo requerido']"/><p v-if="actionError" role="alert" class="text-negative">{{actionError}}</p></q-card-section><q-card-actions align="right"><q-btn flat label="Cancelar" :disable="working" @click="cancel"/><q-btn color="negative" label="Revocar" type="submit" :loading="working" :disable="working||!password||!secret"/></q-card-actions></q-form></q-card></q-dialog>
    <p v-if="notice" role="status" class="text-positive">{{notice}}</p>
  </div>
</template>
<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { api, initCsrf } from '../boot/axios'
const props = defineProps({ userId: { type: [Number, String], required: true }, active: Boolean })
const emit = defineEmits(['unread'])
const events=ref([]), seen=ref(0), loading=ref(false), error=ref('')
const webRows=ref([]), webAvailable=ref(null), webLoading=ref(false), webError=ref('')
const dialog=ref(false), target=ref(null), password=ref(''), secret=ref(''), working=ref(false), actionError=ref(''), notice=ref('')
const key=computed(()=> 'nexora-security-read-v1:'+props.userId)
const unread=computed(()=>events.value.filter(e=>e.id>seen.value).length)
let timer, disposed=false
function date(value){ if(!value)return 'No disponible'; const d=new Date(value);return Number.isNaN(d.getTime())?'No disponible':d.toLocaleString('es-BO') }
function readSeen(){try{seen.value=Math.max(0,Number(localStorage.getItem(key.value))||0)}catch{seen.value=0}}
function markRead(){seen.value=Math.max(seen.value,...events.value.map(e=>e.id));try{localStorage.setItem(key.value,String(seen.value))}catch{/* browser storage unavailable */}}
watch(unread, v=>emit('unread',v),{immediate:true})
async function load(){
  if(loading.value||disposed)return
  loading.value=true;error.value=''
  try{const {data}=await api.get('/sensaciones/studio/security/notifications');if(!disposed)events.value=Array.isArray(data.data)?data.data:[]}
  catch(e){if(!disposed)error.value=e.response?.data?.message||'No se pudieron consultar las notificaciones.'}
  finally{loading.value=false}
}
async function loadWeb(){
  if(webLoading.value||disposed)return
  webLoading.value=true;webError.value=''
  try{const {data}=await api.get('/sensaciones/studio/security/web-sessions');if(!disposed){webAvailable.value=data.available===true;webRows.value=Array.isArray(data.data)?data.data:[]}}
  catch(e){if(!disposed){webRows.value=[];webAvailable.value=null;webError.value=e.response?.data?.message||'No se pudieron consultar las sesiones web.'}}
  finally{webLoading.value=false}
}
function choose(row){target.value=row;password.value='';secret.value='';actionError.value='';notice.value='';dialog.value=true}
function cancel(){if(working.value)return;dialog.value=false;target.value=null;password.value='';secret.value='';actionError.value=''}
async function revoke(){
  if(!target.value||working.value||!password.value||!secret.value)return
  working.value=true;actionError.value=''
  try{await initCsrf();const {data}=await api.post('/sensaciones/studio/security/web-sessions/'+target.value.user_id+'/revoke',{current_password:password.value,codigo_secreto:secret.value});notice.value=data.message;dialog.value=false;target.value=null;await Promise.all([load(),loadWeb()])}
  catch(e){actionError.value=e.response?.data?.message||'No se pudieron revocar las sesiones.'}
  finally{password.value='';secret.value='';working.value=false}
}
function schedule(){clearTimeout(timer);if(disposed||document.hidden)return;timer=setTimeout(async()=>{await load();schedule()},props.active?60000:180000)}
function visibilityChanged(){if(document.hidden){clearTimeout(timer);return}load();schedule()}
watch(()=>props.active, active=>{if(active){load();loadWeb()}schedule()})
onMounted(()=>{readSeen();load();if(props.active)loadWeb();document.addEventListener('visibilitychange',visibilityChanged);schedule()})
onBeforeUnmount(()=>{disposed=true;clearTimeout(timer);document.removeEventListener('visibilitychange',visibilityChanged);password.value='';secret.value=''})
</script>
<style scoped>
.security-notifications{margin:18px 0;padding:16px;border:1px solid #ffffff20;border-radius:10px;background:#17181e}.head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}.head h3,.confirm h3{margin:0;font-size:16px}.head small,.event small,.muted{color:#b7b7c1;font-size:12px}.actions{display:flex;gap:4px;flex-wrap:wrap}.event{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #ffffff18}.event>div{flex:1;min-width:0;overflow-wrap:anywhere}.event strong,.event small{display:block}.event strong{font-size:13px}.web-sessions{margin-top:22px}.confirm{width:min(95vw,500px)}.fields{display:grid;gap:8px}.muted{margin:12px 0 0}@media(max-width:500px){.event{flex-wrap:wrap}.event>div{min-width:150px}}
</style>
