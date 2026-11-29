<template>
<section v-if="available" class="access">
  <div class="access-head"><div><h2>Acceso de creadores</h2><p>Espacio privado para colaboradores invitados por Nexora Studio.</p></div><q-icon name="lock_outline" size="28px" color="deep-orange"/></div>
  <p v-if="message" role="status">{{message}}</p>
  <q-form v-if="!token" class="access-form" @submit="exchange"><p>Solicita una invitación al estudio. El código es personal, de un solo uso y vence a las 24 horas.</p><q-input dark outlined type="password" v-model="code" label="Código privado de invitación" maxlength="64" autocomplete="off" :disable="busy"/><q-btn unelevated color="deep-orange" label="Entrar a mi espacio" type="submit" no-caps :loading="busy" :disable="busy||!validSecret(code)"/></q-form>
  <template v-else>
    <div class="access-head"><div><h3>{{dashboard?.profile?.name||'Mi espacio'}}</h3><p>Sesión temporal. Si cierras o recargas la página necesitarás otra invitación.</p></div><q-btn outline color="grey-4" label="Cerrar acceso" no-caps :disable="busy" @click="logout"/></div>
    <q-btn flat color="deep-orange" icon="refresh" label="Actualizar mis trabajos" no-caps :disable="busy||loading" @click="load"/>
    <q-spinner v-if="loading" color="deep-orange" size="28px"/>
    <div v-if="dashboard" class="work-list"><h3>Mis trabajos y propuestas</h3><p v-if="!dashboard.proposals.data.length">Todavía no hay trabajos vinculados a tu perfil.</p><article v-for="item in dashboard.proposals.data" :key="item.id" class="work"><strong>{{item.title}}</strong><small>{{labels[item.status]||item.status}} · {{communityKinds.find(k=>k.value===item.kind)?.label}}</small><p>{{item.description}}</p><small v-if="item.upload">Archivo: {{uploadLabels[item.upload.status]||item.upload.status}}</small><q-btn v-if="dashboard.uploads_enabled&&item.can_upload" outline color="deep-orange" icon="cloud_upload" label="Adjuntar archivo privado" no-caps :disable="busy||loading" @click="openUpload(item)"/></article><q-pagination v-if="last>1" v-model="page" :max="last" color="deep-orange" :disable="loading||busy" @update:model-value="load"/></div>
    <q-form class="access-form" @submit="submit"><h3>Presentar una nueva producción</h3><p>Envía la ficha para revisión. Si está habilitada la carga, adjunta tu archivo desde Mis trabajos. El administrador autoriza y vincula los trabajos a tu portafolio.</p><q-input dark outlined v-model="form.title" label="Título" maxlength="120" required :disable="busy||uncertain"/><q-select dark outlined v-model="form.kind" :options="communityKinds" emit-value map-options label="Tipo de producción" :disable="busy||uncertain"/><q-input dark outlined v-model="form.description" type="textarea" label="Descripción" maxlength="600" required :disable="busy||uncertain"/><q-checkbox dark v-model="form.rights" label="Tengo los derechos y permisos necesarios." :disable="busy||uncertain"/><q-checkbox dark v-model="form.review" label="Acepto la revisión antes de publicar." :disable="busy||uncertain"/><q-checkbox dark v-model="form.consent" label="Autorizo guardar y publicar esta ficha solo tras revisión." :disable="busy||uncertain"/><q-btn unelevated color="deep-orange" label="Enviar a revisión" no-caps type="submit" :loading="busy" :disable="busy||uncertain||!form.title.trim()||!form.description.trim()||!form.rights||!form.review||!form.consent"/><p v-if="uncertain">Revisa la lista y consulta al estudio antes de repetir un envío no confirmado.</p><q-btn v-if="uncertain" flat color="grey-4" label="He revisado la lista; habilitar otro envío" no-caps :disable="busy" @click="acknowledge"/></q-form>
  <q-dialog v-model="uploadDialog" :persistent="busy"><q-card dark class="upload-card"><q-card-section><h3>Adjuntar material privado</h3><p>{{uploadTarget?.title}}</p><p>Un archivo de hasta {{uploadMax/1048576}} MiB. Se guarda para revisión, no se publica automáticamente.</p></q-card-section><q-card-section class="upload-fields"><q-file dark outlined clearable v-model="uploadFile" accept=".jpg,.jpeg,.png,.webp,.mp4,.webm" :max-file-size="uploadMax" label="Seleccionar archivo" :disable="busy||uploadUncertain" @rejected="uploadMessage='Archivo no admitido o superior al límite.'"/><q-checkbox dark v-model="uploadRights" label="Autorizo almacenar este archivo y revisar su publicación; tengo los derechos y permisos necesarios." :disable="busy||uploadUncertain"/><p v-if="uploadMessage" role="status">{{uploadMessage}}</p><q-linear-progress v-if="busy" color="deep-orange" :value="uploadProgress||0" :indeterminate="uploadProgress===null||uploadProgress===1"/><small v-if="busy">{{uploadProgress===null?uploadStage:uploadProgress===1?'Guardando en privado…':Math.round(uploadProgress*100)+'%'}}</small><p v-if="cloudTicket&&!busy">Reserva de nube activa. Puedes confirmar sin volver a seleccionar el archivo, o seleccionar el mismo archivo y reintentar la transferencia completa.</p></q-card-section><q-card-actions align="right"><q-btn flat label="Cerrar" :disable="busy" v-close-popup/><q-btn v-if="cloudTicket" flat color="grey-4" label="Confirmar transferencia" no-caps :disable="busy||!uploadRights" @click="confirmCloud"/><q-btn color="deep-orange" :label="cloudTicket?'Reintentar transferencia':'Enviar archivo'" no-caps :loading="busy" :disable="busy||uploadUncertain||!uploadFile||!uploadRights" @click="sendUpload"/></q-card-actions></q-card></q-dialog>
  </template>
</section>
</template>
<script setup>
import {ref,computed,onMounted,onBeforeUnmount} from 'vue'
import axios from 'axios'
import {api,initCsrf} from '../boot/axios'
import {communityKinds,creatorUploadError,creatorUploadLimit,creatorCloudReservation,creatorCloudRetryError} from '../services/sensacionesCommunity'
import {uploadFraction} from '../services/sensacionesUpload'
const props=defineProps({offline:Boolean})
const root='/sensaciones/creator-access'
const validSecret=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value.trim())
const available=ref(false),code=ref(''),token=ref(''),dashboard=ref(null),busy=ref(false),loading=ref(false),message=ref(''),uncertain=ref(false),page=ref(1),last=ref(1)
const uploadDialog=ref(false),uploadTarget=ref(null),uploadFile=ref(null),uploadRights=ref(false),uploadMessage=ref(''),uploadProgress=ref(null),uploadUncertain=ref(false)
const cloudTicket=ref(null),uploadStage=ref('Preparando…')
// Only small reservation metadata in memory; no file, token or signed URL is persisted.
const cloudReservations=new Map()
const uploadMax=computed(()=>creatorUploadLimit(uploadTarget.value?.kind,dashboard.value?.cloud))
const uploadLabels={pending:'En revisión',accepted:'Aceptado para publicación posterior',rejected:'Rechazado'}
const labels={pending:'Pendiente de revisión',approved:'Aprobado',rejected:'Rechazado'}
const blank=()=>({title:'',kind:'photo',description:'',rights:false,review:false,consent:false})
const form=ref(blank())
let disposed=false,revision=0
const headers=()=>({'X-Nexora-Creator-Token':token.value})
function reset(){cloudReservations.clear();cloudTicket.value=null;uploadDialog.value=false;uploadTarget.value=null;uploadFile.value=null;uploadRights.value=false;uploadUncertain.value=false;++revision;token.value='';code.value='';dashboard.value=null;form.value=blank();uncertain.value=false;loading.value=false;page.value=1;last.value=1}
function expired(e){if(e.response?.status===401){reset();message.value='El acceso venció o fue revocado. Solicita una nueva invitación.';return true}return false}
async function check(){if(props.offline)return;try{const {data}=await api.get(root+'/availability');if(!disposed)available.value=data?.available===true}catch{/* Módulo opcional */}}
async function load(){
  if(!token.value||disposed)return
  const request=++revision;loading.value=true
  try{const {data}=await api.get(root+'/dashboard',{headers:headers(),params:{page:page.value}});if(disposed||request!==revision)return;if(!data?.profile||!Array.isArray(data?.proposals?.data))throw new Error('Respuesta inválida');dashboard.value=data;for(const item of data.proposals.data){if(item.upload)cloudReservations.delete(item.id)};last.value=Math.max(1,Number(data.proposals.last_page)||1)}
  catch(e){if(!disposed&&request===revision&&!expired(e)){dashboard.value=null;message.value='No se pudieron consultar tus trabajos.'}}
  finally{if(!disposed&&request===revision)loading.value=false}
}
async function exchange(){
  if(busy.value||token.value||!validSecret(code.value))return
  busy.value=true;message.value=''
  try{await initCsrf();const {data}=await api.post(root+'/exchange',{code:code.value.trim()});if(!validSecret(data?.token))throw new Error('Sin confirmación');if(disposed){try{await api.post(root+'/logout',{}, {headers:{'X-Nexora-Creator-Token':data.token}})}catch{/* La sesión vence automáticamente. */}return}token.value=data.token;code.value='';await load()}
  catch{code.value='';message.value='No se confirmó el acceso. Comprueba el código o solicita una invitación nueva.'}
  finally{busy.value=false}
}
async function submit(){
  if(busy.value||!token.value||uncertain.value||!form.value.title.trim()||!form.value.description.trim()||!form.value.rights||!form.value.review||!form.value.consent)return
  busy.value=true;message.value=''
  try{await initCsrf();try{const {data}=await api.post(root+'/proposals',{...form.value},{headers:headers()});if(data?.status!=='pending'||!data?.id)throw new Error('Sin confirmación');form.value=blank();message.value='Propuesta recibida. Está pendiente de revisión.';page.value=1;await load()}catch(e){if(!expired(e)){if(e.response?.status===422||e.response?.status===429){message.value='Revisa los campos y los límites de envío.'}else{uncertain.value=true;message.value='No se confirmó el envío. Revisa tus trabajos antes de repetir.';await load()}}}}
  catch{message.value='No se pudo iniciar el envío.'}
  finally{busy.value=false}
}
function openUpload(item){
  if(busy.value||!dashboard.value?.uploads_enabled||!item.can_upload)return
  const saved=cloudReservations.get(item.id)
  if(saved&&saved.expires<=Date.now())cloudReservations.delete(item.id)
  cloudTicket.value=cloudReservations.get(item.id)||null;uploadTarget.value=item;uploadFile.value=null;uploadRights.value=false;uploadUncertain.value=false;uploadMessage.value='';uploadProgress.value=null;uploadDialog.value=true
}
async function completeUpload(data){
  if(!data?.id||!['pending','accepted','rejected'].includes(data.status))throw new Error('Sin confirmación')
  if(uploadTarget.value)cloudReservations.delete(uploadTarget.value.id)
  cloudTicket.value=null;uploadDialog.value=false;uploadFile.value=null;message.value='Archivo recibido. Consulta su estado de revisión.';await load()
}
async function finishCloud(){
  uploadStage.value='Verificando archivo en la nube…';uploadProgress.value=null
  if(disposed||!token.value||!cloudTicket.value)throw new Error('Acceso cerrado')
  const {data}=await api.post(root+'/cloud/'+cloudTicket.value.id+'/finish',{},{headers:headers()})
  await completeUpload(data)
}
async function confirmCloud(){
  if(busy.value||!token.value||!cloudTicket.value||!uploadRights.value)return
  busy.value=true;uploadMessage.value='';uploadProgress.value=null
  try{await initCsrf();await finishCloud()}
  catch(e){if(!expired(e)){uploadMessage.value=e.response?.status===422?'La transferencia aún no está completa o el archivo no es válido. Reintenta el envío completo.':e.response?.status===409?'La reserva venció o la propuesta cambió. Cierra y actualiza tus trabajos.':'No se confirmó el guardado. Puedes verificar nuevamente.'}}
  finally{busy.value=false}
}
async function sendUpload(){
  if(busy.value||!token.value||!uploadTarget.value||!uploadRights.value||uploadUncertain.value)return
  const selected=uploadFile.value,issue=creatorUploadError(selected,uploadTarget.value.kind,dashboard.value?.cloud)
  if(issue){uploadMessage.value=issue;return}
  const retryIssue=creatorCloudRetryError(cloudTicket.value,selected)
  if(retryIssue){uploadMessage.value=retryIssue;return}
  const id=uploadTarget.value.id,body=new FormData();body.append('file',selected);body.append('rights','1')
  busy.value=true;uploadMessage.value='';uploadProgress.value=null;uploadStage.value='Preparando carga…'
  try{
    await initCsrf()
    try{
      if(selected.size>3145728){
        // Always obtain an authorized reservation from our API; never send creator credentials to R2.
        const {data}=await api.post(root+'/proposals/'+id+'/cloud',{mime:selected.type,bytes:selected.size,rights:true},{headers:headers()})
        if(typeof data?.url!=='string'||!/^https:\/\//i.test(data.url)||typeof data?.id!=='string'||!/^[a-f0-9-]{36}$/i.test(data.id)||!data.headers)throw new Error('Reserva inválida')
        const reservation=creatorCloudReservation(data,selected)
        if(!reservation||disposed||!token.value)throw new Error('Reserva inválida o acceso cerrado')
        cloudReservations.set(id,reservation);cloudTicket.value=reservation
        uploadStage.value='Transfiriendo a la nube…'
        await axios.put(data.url,selected,{headers:data.headers,withCredentials:false,withXSRFToken:false,timeout:0,onUploadProgress:event=>{uploadProgress.value=uploadFraction(event)}})
        if(!disposed&&token.value)await finishCloud()
      }else{
        uploadStage.value='Transfiriendo…'
        const {data}=await api.post(root+'/proposals/'+id+'/upload',body,{headers:headers(),onUploadProgress:event=>{uploadProgress.value=uploadFraction(event)}})
        await completeUpload(data)
      }
    }catch(e){
      if(!expired(e)){
        if(cloudTicket.value){uploadMessage.value='La carga o confirmación no terminó. Puedes confirmar la transferencia o reintentar el archivo completo.'}
        else if(e.response?.status===422||e.response?.status===429||e.response?.status===409){uploadMessage.value='Revisa el archivo, la reserva, los permisos o la cuota.'}
        else{uploadUncertain.value=true;uploadMessage.value='No se confirmó la carga. Cierra y revisa el estado de la propuesta antes de intentar nuevamente.';await load()}
      }
    }
  }catch{uploadMessage.value='No se pudo iniciar la carga.'}
  finally{busy.value=false}
}
function acknowledge(){if(window.confirm('¿Confirmas que revisaste la lista y quieres habilitar otro envío?'))uncertain.value=false}
async function logout(){
  if(busy.value)return
  busy.value=true
  try{await initCsrf();await api.post(root+'/logout',{},{headers:headers()});message.value='Acceso cerrado.'}
  catch{message.value='Se cerró el acceso local. Si necesitas revocar la sesión del servidor, contacta al estudio.'}
  finally{reset();busy.value=false}
}
onMounted(check)
onBeforeUnmount(()=>{disposed=true;reset()})
</script>
<style scoped>
.access{display:grid;gap:14px;background:#1b1b22;border:1px solid #ffffff18;border-radius:14px;padding:clamp(16px,3vw,26px);color:#f5f4f2}.access-head{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}.access h2,.access h3,.access p{margin:0}.access p,.work small{font-size:13px;color:#bbb;overflow-wrap:anywhere}.access-form,.work-list{display:grid;gap:12px;padding:15px;background:#141419;border-radius:10px}.work{display:grid;gap:6px;border:1px solid #ffffff20;border-radius:8px;padding:12px;overflow-wrap:anywhere}.work small{color:#ffb28b}
.upload-card{width:min(500px,94vw)}.upload-fields{display:grid;gap:12px}.upload-card h3{margin:0 0 8px}
</style>
