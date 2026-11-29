<template>
<section class="community">
  <div class="community-intro"><span class="eyebrow">ESPACIO INDEPENDIENTE</span><h2>Comparte tu talento.</h2><p>Un espacio gratuito para presentar propuestas de fotografía, video y diseño. El portafolio oficial del estudio permanece separado.</p></div>
  <div class="community-steps"><article v-for="(step,i) in steps" :key="step.title"><span>0{{i+1}}</span><q-icon :name="step.icon" size="26px"/><h3>{{step.title}}</h3><p>{{step.text}}</p></article></div>
  <div class="community-layout"><section class="proposal"><h2>Prepara tu propuesta</h2><p>{{enabled?'Envía una descripción de tu trabajo para revisión. Los archivos se coordinan posteriormente.':'Completa los datos y revisa el mensaje antes de enviarlo. No se suben archivos ni se registra información en el servidor.'}}</p>
    <q-form class="proposal-form" @submit="enabled?sendProposal():prepare()">
      <q-input dark outlined v-model="form.author" label="Nombre artístico o autor" maxlength="80" required/>
      <q-input dark outlined v-model="form.title" label="Título del trabajo" maxlength="120" required/>
      <q-select dark outlined v-model="form.kind" :options="communityKinds" emit-value map-options label="Tipo de producción"/>
      <q-input dark outlined v-model="form.description" label="Descripción del trabajo" type="textarea" maxlength="600" counter required/>
      <q-checkbox dark v-model="form.rights" label="Cuento con los derechos de autor y permisos de las personas que aparecen en mi trabajo."/>
      <q-checkbox dark v-model="form.review" label="Entiendo que la propuesta no se publica automáticamente y requiere autorización del estudio."/>
      <template v-if="enabled"><q-input dark outlined v-model="email" label="Correo de contacto privado" type="email" maxlength="254" required :disable="sending||submitted"/><q-checkbox dark v-model="consent" :disable="sending||submitted" label="Autorizo guardar mi propuesta y publicar mi nombre artístico, título y descripción solo tras revisión. Mi correo será privado para contacto del estudio."/></template><p v-if="receipt" role="status">{{receipt}}</p>
      <p v-if="error" class="error" role="alert">{{error}}</p>
      <q-btn color="deep-orange" unelevated no-caps icon="description" :label="enabled?'Enviar a revisión':'Preparar mensaje'" :loading="sending" :disable="sending||submitted||uncertain" type="submit"/>
    </q-form>
    <div v-if="draft" class="draft" aria-live="polite"><h3>Mensaje preparado</h3><textarea :value="draft" readonly rows="8" aria-label="Mensaje de propuesta"/><div class="actions"><q-btn outline color="grey-4" icon="content_copy" label="Copiar" no-caps @click="copyDraft"/><q-btn v-if="contact" color="positive" icon="chat" label="Abrir WhatsApp" no-caps :href="contact" target="_blank" rel="noopener noreferrer"/></div><p v-if="copyStatus" role="status">{{copyStatus}}</p><p>{{contact?'WhatsApp se abrirá con el mensaje. Tú decides si lo envías.':'El estudio aún no tiene WhatsApp disponible en este entorno. Puedes copiar tu propuesta.'}}</p></div>
  </section><aside class="guidelines"><span class="eyebrow">PARTICIPACIÓN RESPONSABLE</span><h2>Antes de compartir</h2><p>Presenta únicamente material propio o autorizado. Evita compartir información privada en tu descripción.</p><p>La revisión, entrega de archivos y eventual publicación se coordinan manualmente con el estudio. Preparar o enviar un mensaje no significa que tu trabajo esté aprobado.</p><div class="status"><q-icon name="info_outline" size="24px"/><span><strong>{{enabled?'Comunidad en revisión':'Primera etapa'}}</strong><small>{{enabled?assetsEnabled?'Se muestran fichas y material autorizado por el administrador. La entrega de archivos se coordina con el estudio.':'Solo se muestran propuestas de texto autorizadas. La carga directa de archivos todavía no está habilitada.':'El catálogo de colaboradores y la carga directa de archivos aún no están habilitados.'}}</small></span></div><router-link to="/">Ver portafolio oficial →</router-link></aside></div>
  <NexoraCreatorAccess v-if="enabled" :offline="offline"/>
  <NexoraCreatorDirectory v-if="enabled" :offline="offline"/>
  <section v-if="enabled" class="proposal"><h2>Propuestas de la comunidad</h2><p>Trabajos presentados por sus autores. La aprobación corresponde a la publicación de la ficha, no a una verificación de identidad o derechos.</p><p v-if="!entries.length">No hay propuestas aprobadas para mostrar.</p><article v-for="entry in entries" :key="entry.id" class="community-entry"><span class="eyebrow">{{communityKinds.find(k=>k.value===entry.kind)?.label}}</span><h3>{{entry.title}}</h3><strong>{{entry.author}}</strong><p>{{entry.description}}</p><div v-if="entry.asset&&assetUrl(entry.asset)" class="creator-media"><img v-if="entry.asset.kind==='photo'" :src="assetUrl(entry.asset)" :alt="entry.title+' · '+entry.author" loading="lazy"/><video v-else :src="assetUrl(entry.asset)" controls playsinline preload="none" :aria-label="entry.title+' · '+entry.author"/><small>Autor: {{entry.author}}</small></div></article><q-pagination v-if="last>1" v-model="page" :max="last" color="deep-orange" @update:model-value="loadDirectory"/></section>
</section>
</template>
<script setup>
import {ref,computed,watch,onMounted,onBeforeUnmount} from 'vue'
import {api,initCsrf} from '../boot/axios'
import NexoraCreatorDirectory from './NexoraCreatorDirectory.vue'
import NexoraCreatorAccess from './NexoraCreatorAccess.vue'
import {communityKinds,validateProposal,proposalMessage,communityWhatsApp,communityAssetUrl} from '../services/sensacionesCommunity'
const props=defineProps({whatsapp:{type:[String,Number],default:''},offline:Boolean})
const steps=[{title:'Prepara tu trabajo',icon:'photo_library',text:'Elige una producción propia o autorizada.'},{title:'Envía una propuesta',icon:'forum',text:'Contacta al estudio y coordina la entrega.'},{title:'Revisión del estudio',icon:'verified_user',text:'La publicación requiere autorización previa.'}]
const form=ref({author:'',title:'',kind:'photo',description:'',rights:false,review:false}),draft=ref(''),error=ref(''),copyStatus=ref('')
const assetsEnabled=ref(false)
const assetUrl=asset=>communityAssetUrl(asset,api.defaults.baseURL)
const enabled=ref(false),entries=ref([]),page=ref(1),last=ref(1),email=ref(''),consent=ref(false),sending=ref(false),submitted=ref(false),uncertain=ref(false),receipt=ref('')
let revision=0,disposed=false
async function loadDirectory(){
  if(props.offline)return
  const current=++revision
  try{
    const {data}=await api.get('/sensaciones/community',{params:{page:page.value}})
    if(disposed||current!==revision)return
    if(!Array.isArray(data?.data))throw new Error('Respuesta inválida')
    enabled.value=true;assetsEnabled.value=data.assets_enabled===true;entries.value=data.data;last.value=Math.max(1,Number(data.last_page)||1)
  }catch{if(!disposed&&current===revision){enabled.value=false;assetsEnabled.value=false;entries.value=[]}}
}
async function sendProposal(){
  if(!enabled.value||props.offline||sending.value||submitted.value||uncertain.value)return
  error.value=validateProposal(form.value)
  if(!error.value&&!email.value.trim())error.value='Escribe un correo de contacto.'
  if(!error.value&&!consent.value)error.value='Confirma tu autorización.'
  if(error.value)return
  sending.value=true
  try{
    await initCsrf()
    try{
      const {data}=await api.post('/sensaciones/community/proposals',{...form.value,contact_email:email.value.trim(),consent:consent.value})
      if(data?.status!=='pending')throw new Error('Sin confirmación')
      submitted.value=true;receipt.value='Propuesta recibida. Se revisará antes de aparecer en la comunidad.';email.value=''
    }catch(e){
      if(e.response?.status===422){error.value='Revisa los datos, el correo y las autorizaciones.'}
      else if(e.response?.status===429){error.value='Demasiadas solicitudes. Intenta más tarde.'}
      else{uncertain.value=true;receipt.value='No se confirmó la recepción. No reenvíes la propuesta automáticamente; consulta con el estudio.'}
    }
  }catch{error.value='No se pudo iniciar el envío. Comprueba la conexión.'}
  finally{sending.value=false}
}
onMounted(loadDirectory)
onBeforeUnmount(()=>{disposed=true;++revision})
const contact=computed(()=>draft.value&&!props.offline?communityWhatsApp(props.whatsapp,form.value):null)
watch(form,()=>{draft.value='';error.value='';copyStatus.value=''},{deep:true,flush:'sync'})
function prepare(){error.value=validateProposal(form.value);if(!error.value)draft.value=proposalMessage(form.value)}
async function copyDraft(){if(!draft.value)return;try{await navigator.clipboard.writeText(draft.value);copyStatus.value='Mensaje copiado.'}catch{copyStatus.value='Selecciona el texto del mensaje y cópialo manualmente.'}}
</script>
<style scoped>
.community{color:#f5f4f2;display:grid;gap:22px;margin:24px 0}.community-intro,.proposal,.guidelines{background:#1b1b22;border:1px solid #ffffff18;border-radius:14px;padding:clamp(18px,3vw,32px)}.community-intro{background:linear-gradient(120deg,#29232a,#18181e)}.eyebrow{font-size:10px;color:#ffb28b;letter-spacing:.14em;font-weight:800}.community h2{font-size:clamp(22px,3vw,33px);line-height:1.15;margin:10px 0}.community p{color:#bbb;line-height:1.65;font-size:14px;margin:8px 0;overflow-wrap:anywhere}.community-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.community-steps article{position:relative;display:grid;gap:8px;background:#1b1b22;border:1px solid #ffffff18;border-radius:10px;padding:17px;min-width:0}.community-steps article>span{position:absolute;top:15px;right:15px;color:#999;font-size:11px}.community-steps .q-icon{color:#ff985c}.community-steps h3{font-size:16px;line-height:1.3;margin:4px 0}.community-steps p{font-size:12px;margin:0}.community-layout{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(230px,1fr);align-items:start;gap:16px}.proposal-form{display:grid;gap:12px;margin-top:17px}.proposal .error{color:#ffb28b}.guidelines a{color:#ffb28b;font-size:13px}.status{display:flex;gap:12px;align-items:flex-start;padding:13px;background:#2a252a;border-radius:8px;margin:20px 0;color:#ffb28b}.status small{display:block;color:#ccc;margin-top:5px;line-height:1.5}.draft{margin-top:20px;padding:14px;background:#131318;border-radius:9px;display:grid;gap:12px}.draft h3{font-size:16px;margin:0}.draft textarea{width:100%;resize:vertical;background:#202027;color:#eee;border:1px solid #ffffff25;border-radius:6px;padding:10px;font:inherit;line-height:1.5}.actions{display:flex;flex-wrap:wrap;gap:8px}@media(max-width:760px){.community-layout{grid-template-columns:1fr}.community-steps{gap:6px}.community-steps article{padding:10px}.community-steps h3{font-size:13px}.community-steps p{font-size:11px}}@media(max-width:400px){.community-steps{grid-template-columns:1fr}}
.community-entry{margin-top:14px;padding:16px;border:1px solid #ffffff18;border-radius:10px;background:#141419}.community-entry h3{font-size:19px;margin:7px 0;overflow-wrap:anywhere}.community-entry strong{font-size:13px;color:#ffb28b;overflow-wrap:anywhere}
.creator-media{display:grid;gap:6px;margin-top:12px;background:#08080a;border-radius:8px;overflow:hidden}.creator-media img,.creator-media video{width:100%;max-height:420px;object-fit:contain;display:block}.creator-media small{color:#ddd;padding:9px 12px}
</style>
