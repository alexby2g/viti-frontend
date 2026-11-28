<template>
<section class="community">
  <div class="community-intro"><span class="eyebrow">ESPACIO INDEPENDIENTE</span><h2>Comparte tu talento.</h2><p>Un espacio gratuito para presentar propuestas de fotografía, video y diseño. El portafolio oficial del estudio permanece separado.</p></div>
  <div class="community-steps"><article v-for="(step,i) in steps" :key="step.title"><span>0{{i+1}}</span><q-icon :name="step.icon" size="26px"/><h3>{{step.title}}</h3><p>{{step.text}}</p></article></div>
  <div class="community-layout"><section class="proposal"><h2>Prepara tu propuesta</h2><p>Completa los datos y revisa el mensaje antes de enviarlo. No se suben archivos ni se registra información en el servidor.</p>
    <q-form class="proposal-form" @submit="prepare">
      <q-input dark outlined v-model="form.author" label="Nombre artístico o autor" maxlength="80" required/>
      <q-input dark outlined v-model="form.title" label="Título del trabajo" maxlength="120" required/>
      <q-select dark outlined v-model="form.kind" :options="communityKinds" emit-value map-options label="Tipo de producción"/>
      <q-input dark outlined v-model="form.description" label="Descripción del trabajo" type="textarea" maxlength="600" counter required/>
      <q-checkbox dark v-model="form.rights" label="Cuento con los derechos de autor y permisos de las personas que aparecen en mi trabajo."/>
      <q-checkbox dark v-model="form.review" label="Entiendo que la propuesta no se publica automáticamente y requiere autorización del estudio."/>
      <p v-if="error" class="error" role="alert">{{error}}</p>
      <q-btn color="deep-orange" unelevated no-caps icon="description" label="Preparar mensaje" type="submit"/>
    </q-form>
    <div v-if="draft" class="draft" aria-live="polite"><h3>Mensaje preparado</h3><textarea :value="draft" readonly rows="8" aria-label="Mensaje de propuesta"/><div class="actions"><q-btn outline color="grey-4" icon="content_copy" label="Copiar" no-caps @click="copyDraft"/><q-btn v-if="contact" color="positive" icon="chat" label="Abrir WhatsApp" no-caps :href="contact" target="_blank" rel="noopener noreferrer"/></div><p v-if="copyStatus" role="status">{{copyStatus}}</p><p>{{contact?'WhatsApp se abrirá con el mensaje. Tú decides si lo envías.':'El estudio aún no tiene WhatsApp disponible en este entorno. Puedes copiar tu propuesta.'}}</p></div>
  </section><aside class="guidelines"><span class="eyebrow">PARTICIPACIÓN RESPONSABLE</span><h2>Antes de compartir</h2><p>Presenta únicamente material propio o autorizado. Evita compartir información privada en tu descripción.</p><p>La revisión, entrega de archivos y eventual publicación se coordinan manualmente con el estudio. Preparar o enviar un mensaje no significa que tu trabajo esté aprobado.</p><div class="status"><q-icon name="info_outline" size="24px"/><span><strong>Primera etapa</strong><small>El catálogo de colaboradores y la carga directa de archivos aún no están habilitados.</small></span></div><router-link to="/">Ver portafolio oficial →</router-link></aside></div>
</section>
</template>
<script setup>
import {ref,computed,watch} from 'vue'
import {communityKinds,validateProposal,proposalMessage,communityWhatsApp} from '../services/sensacionesCommunity'
const props=defineProps({whatsapp:{type:[String,Number],default:''},offline:Boolean})
const steps=[{title:'Prepara tu trabajo',icon:'photo_library',text:'Elige una producción propia o autorizada.'},{title:'Envía una propuesta',icon:'forum',text:'Contacta al estudio y coordina la entrega.'},{title:'Revisión del estudio',icon:'verified_user',text:'La publicación requiere autorización previa.'}]
const form=ref({author:'',title:'',kind:'photo',description:'',rights:false,review:false}),draft=ref(''),error=ref(''),copyStatus=ref('')
const contact=computed(()=>draft.value&&!props.offline?communityWhatsApp(props.whatsapp,form.value):null)
watch(form,()=>{draft.value='';error.value='';copyStatus.value=''},{deep:true,flush:'sync'})
function prepare(){error.value=validateProposal(form.value);if(!error.value)draft.value=proposalMessage(form.value)}
async function copyDraft(){if(!draft.value)return;try{await navigator.clipboard.writeText(draft.value);copyStatus.value='Mensaje copiado.'}catch{copyStatus.value='Selecciona el texto del mensaje y cópialo manualmente.'}}
</script>
<style scoped>
.community{color:#f5f4f2;display:grid;gap:22px;margin:24px 0}.community-intro,.proposal,.guidelines{background:#1b1b22;border:1px solid #ffffff18;border-radius:14px;padding:clamp(18px,3vw,32px)}.community-intro{background:linear-gradient(120deg,#29232a,#18181e)}.eyebrow{font-size:10px;color:#ffb28b;letter-spacing:.14em;font-weight:800}.community h2{font-size:clamp(22px,3vw,33px);line-height:1.15;margin:10px 0}.community p{color:#bbb;line-height:1.65;font-size:14px;margin:8px 0;overflow-wrap:anywhere}.community-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.community-steps article{position:relative;display:grid;gap:8px;background:#1b1b22;border:1px solid #ffffff18;border-radius:10px;padding:17px;min-width:0}.community-steps article>span{position:absolute;top:15px;right:15px;color:#999;font-size:11px}.community-steps .q-icon{color:#ff985c}.community-steps h3{font-size:16px;line-height:1.3;margin:4px 0}.community-steps p{font-size:12px;margin:0}.community-layout{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(230px,1fr);align-items:start;gap:16px}.proposal-form{display:grid;gap:12px;margin-top:17px}.proposal .error{color:#ffb28b}.guidelines a{color:#ffb28b;font-size:13px}.status{display:flex;gap:12px;align-items:flex-start;padding:13px;background:#2a252a;border-radius:8px;margin:20px 0;color:#ffb28b}.status small{display:block;color:#ccc;margin-top:5px;line-height:1.5}.draft{margin-top:20px;padding:14px;background:#131318;border-radius:9px;display:grid;gap:12px}.draft h3{font-size:16px;margin:0}.draft textarea{width:100%;resize:vertical;background:#202027;color:#eee;border:1px solid #ffffff25;border-radius:6px;padding:10px;font:inherit;line-height:1.5}.actions{display:flex;flex-wrap:wrap;gap:8px}@media(max-width:760px){.community-layout{grid-template-columns:1fr}.community-steps{gap:6px}.community-steps article{padding:10px}.community-steps h3{font-size:13px}.community-steps p{font-size:11px}}@media(max-width:400px){.community-steps{grid-template-columns:1fr}}
</style>
