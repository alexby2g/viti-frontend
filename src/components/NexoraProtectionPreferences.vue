<template>
  <section class="protection-panel">
    <header><div><h3>Dispositivos y preferencias de seguridad</h3><p>Reconoce tus dispositivos y elige los avisos que quieres recibir.</p></div><q-btn flat icon="refresh" color="deep-orange" label="Actualizar" no-caps :loading="loading" :disable="busy||dirty" @click="load"/></header>
    <p v-if="error" role="alert" class="text-negative">{{error}}</p>
    <template v-if="data">
      <h4>Dispositivos observados de tu cuenta</h4>
      <p>Reconocer un dispositivo es una referencia administrativa. No desactiva ninguna comprobación de contraseña ni de 2FA. Máximo 20 dispositivos.</p>
      <div v-if="!data.devices.length" class="empty">No hay dispositivos registrados aún.</div>
      <div v-for="device in data.devices" :key="device.id" class="device"><q-icon :name="device.channel==='native'?'devices':'language'" size="24px"/><div><strong>{{device.channel==='native'?'Aplicación nativa':'Navegador'}} #{{device.id}}</strong><small>Primer acceso observado: {{date(device.first_seen)}}</small></div><q-checkbox dark :model-value="trusted.includes(device.id)" :disable="busy||(!trusted.includes(device.id)&&trusted.length>=20)" label="Reconocido" @update:model-value="v=>toggle(device.id,v)"/></div>
      <h4>Resumen diario por correo</h4>
      <p>Solo se enviará al correo de tu cuenta, si el proveedor está configurado. El resumen reúne los eventos del día anterior; no contiene contraseñas, IP ni claves.</p>
      <q-banner v-if="!data.email_available" rounded class="bg-grey-9">Correo o proveedor no disponible. Los avisos internos siguen funcionando.</q-banner>
      <div class="options"><q-checkbox dark v-model="email.devices" :disable="busy||(!data.email_available&&!email.devices)" label="Nuevos dispositivos de mi cuenta"/><q-checkbox dark v-model="email.permissions" :disable="busy||(!data.email_available&&!email.permissions)" label="Cambios de seguridad y permisos de mi cuenta"/><q-checkbox dark v-model="email.failures" :disable="busy||(!data.email_available&&!email.failures)" label="Alertas generales de intentos repetidos"/></div>
      <small v-if="data.last_digest_date">Último día procesado: {{data.last_digest_date}}</small>
      <div class="actions"><q-btn flat label="Descartar cambios" no-caps :disable="!dirty||busy" @click="reset"/><q-btn color="deep-orange" icon="save" label="Guardar preferencias" no-caps :disable="!dirty||busy" @click="open"/></div>
      <q-dialog v-model="confirm" persistent><q-card dark class="confirm-card"><q-card-section><h3>Confirmar cambios de seguridad</h3></q-card-section><q-form @submit="save"><q-card-section class="fields"><q-input dark outlined type="password" autocomplete="current-password" v-model="password" label="Contraseña actual" :disable="busy" :rules="[v=>!!v||'Requerido']"/><q-input dark outlined type="password" autocomplete="off" v-model="adminCode" label="Código administrativo" :disable="busy" :rules="[v=>!!v||'Requerido']"/><q-input v-if="data.two_factor_required" dark outlined v-model="factorCode" autocomplete="one-time-code" label="Código 2FA o de recuperación" :disable="busy" :rules="[v=>!!v||'Requerido']"/><p v-if="actionError" role="alert" class="text-negative">{{actionError}}</p></q-card-section><q-card-actions align="right"><q-btn flat label="Cancelar" :disable="busy" @click="close"/><q-btn color="deep-orange" label="Confirmar" type="submit" :loading="busy"/></q-card-actions></q-form></q-card></q-dialog>
    </template>
    <p v-if="notice" role="status" class="text-positive">{{notice}}</p>
  </section>
</template>
<script setup>
import {ref,computed,watch,onBeforeUnmount} from 'vue'
import {api,initCsrf} from '../boot/axios'
const props=defineProps({active:Boolean})
const data=ref(null),loading=ref(false),busy=ref(false),error=ref(''),notice=ref('')
const trusted=ref([]),email=ref({devices:false,permissions:false,failures:false})
const confirm=ref(false),password=ref(''),adminCode=ref(''),factorCode=ref(''),actionError=ref('')
let disposed=false
function date(value){const d=new Date(value);return value&&!Number.isNaN(d.getTime())?d.toLocaleString('es-BO'):'No disponible'}
function reset(){if(!data.value)return;trusted.value=data.value.devices.filter(d=>d.trusted).map(d=>d.id);email.value={...data.value.email}}
const dirty=computed(()=>!!data.value&&(JSON.stringify([...trusted.value].sort((a,b)=>a-b))!==JSON.stringify(data.value.devices.filter(d=>d.trusted).map(d=>d.id).sort((a,b)=>a-b))||JSON.stringify(email.value)!==JSON.stringify(data.value.email)))
function toggle(id,value){trusted.value=value?[...trusted.value,id]:trusted.value.filter(x=>x!==id)}
async function load(){if(loading.value||busy.value||dirty.value||disposed)return;loading.value=true;error.value='';try{const result=await api.get('/sensaciones/studio/protection');if(!disposed){data.value=result.data;reset()}}catch(e){if(!disposed)error.value=e.response?.data?.message||'No se pudieron consultar las preferencias.'}finally{loading.value=false}}
function clear(){password.value='';adminCode.value='';factorCode.value='';actionError.value=''}
function open(){clear();notice.value='';confirm.value=true}
function close(){if(busy.value)return;confirm.value=false;clear()}
async function save(){if(busy.value||!data.value)return;busy.value=true;actionError.value='';try{await initCsrf();const result=await api.put('/sensaciones/studio/protection',{trusted_events:trusted.value,email_devices:email.value.devices,email_permissions:email.value.permissions,email_failures:email.value.failures,current_password:password.value,codigo_secreto:adminCode.value,two_factor_code:factorCode.value||null});if(!disposed){data.value=result.data;reset();confirm.value=false;notice.value='Preferencias guardadas.'}}catch(e){if(!disposed)actionError.value=e.response?.data?.message||'No se pudieron guardar las preferencias.'}finally{clearCredentials();busy.value=false}}
function clearCredentials(){password.value='';adminCode.value='';factorCode.value=''}
watch(()=>props.active,v=>{if(v)load()},{immediate:true})
onBeforeUnmount(()=>{disposed=true;clear()})
</script>
<style scoped>
.protection-panel{padding:16px;margin:18px 0;border:1px solid #ffffff20;border-radius:12px;background:#17181e}header,.actions,.device{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}h3,h4{margin:12px 0 6px;font-size:16px}p,small,.empty{font-size:12px;color:#b7b7c1;line-height:1.6}.device{border-top:1px solid #ffffff18;padding:10px 0;justify-content:flex-start}.device>div{flex:1;min-width:130px}.device small{display:block}.options,.fields{display:grid;gap:8px}.actions{justify-content:flex-end;margin-top:12px}.confirm-card{width:min(95vw,500px)}
</style>
