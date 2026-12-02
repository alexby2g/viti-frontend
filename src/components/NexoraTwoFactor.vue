<template>
  <section class="two-factor">
    <div class="heading"><div><h3>Autenticación de dos factores</h3><p>Google Authenticator, Microsoft Authenticator u otra aplicación TOTP.</p></div><q-badge v-if="status" :color="status.enabled?'positive':'grey-7'">{{status.enabled?'Activa':'No activa'}}</q-badge></div>
    <p v-if="error" class="text-negative" role="alert">{{error}}</p>
    <q-spinner v-if="loading" color="deep-orange"/>
    <template v-else-if="status">
      <p v-if="!status.enabled&&!status.enrollment_available">La activación se habilitará después de verificar la compatibilidad de los clientes nativos. Tu acceso actual no cambia.</p>
      <p v-else-if="!status.enabled">Antes de activar, asegúrate de poder ingresar desde todos tus dispositivos. Las aplicaciones antiguas que no admitan TOTP no podrán iniciar sesión con esta cuenta.</p>
      <p v-else>Los nuevos inicios de sesión requieren un código de la aplicación o un código de recuperación. Las sesiones ya iniciadas no se cierran automáticamente.</p>
      <div class="actions">
        <q-btn v-if="!status.enabled&&status.enrollment_available" color="deep-orange" icon="shield" label="Configurar 2FA" no-caps @click="open('start')"/>
        <q-btn v-if="status.enabled" outline color="deep-orange" label="Renovar códigos de recuperación" no-caps @click="open('regenerate')"/>
        <q-btn v-if="status.enabled" flat color="negative" label="Desactivar 2FA" no-caps @click="open('disable')"/>
        <q-btn flat color="grey-4" icon="refresh" label="Actualizar" no-caps @click="load"/>
      </div>
    </template>
    <q-dialog v-model="dialog" persistent>
      <q-card dark class="factor-dialog">
        <q-card-section><h3>{{mode==='start'?'Configurar autenticador':mode==='confirm'?'Verificar autenticador':mode==='regenerate'?'Renovar recuperación':mode==='disable'?'Desactivar protección':'Códigos de recuperación'}}</h3></q-card-section>
        <q-card-section v-if="mode==='codes'">
          <p>Guarda estos ocho códigos en un lugar seguro y privado. Cada código sirve una sola vez. No se mostrarán otra vez al cerrar esta ventana.</p>
          <div class="codes"><code v-for="code in codes" :key="code">{{code}}</code></div>
          <q-checkbox v-model="saved" label="He guardado los códigos en un lugar seguro"/>
        </q-card-section>
        <q-form v-else @submit="submit">
          <q-card-section class="fields">
            <template v-if="mode==='confirm'">
              <p>Abre tu aplicación de autenticación, añade una cuenta manualmente llamada Nexora Studio, elige tipo basado en tiempo e introduce esta clave. No la compartas. Caduca en 10 minutos.</p>
              <code class="secret">{{secret}}</code>
              <p>Luego introduce el código de seis dígitos que genera la aplicación.</p>
            </template>
            <q-input dark outlined type="password" v-model="password" autocomplete="current-password" label="Contraseña actual" :rules="[v=>!!v||'Requerido']"/>
            <q-input dark outlined type="password" v-model="adminCode" autocomplete="off" label="Código administrativo" :rules="[v=>!!v||'Requerido']"/>
            <q-input v-if="mode!=='start'" dark outlined v-model="factorCode" autocomplete="one-time-code" :label="mode==='confirm'?'Código de seis dígitos':'Código de autenticación o recuperación'" maxlength="32" :rules="[v=>!!v||'Requerido']"/>
            <p v-if="actionError" class="text-negative" role="alert">{{actionError}}</p>
          </q-card-section>
          <q-card-actions align="right"><q-btn flat label="Cancelar" :disable="busy" @click="close"/><q-btn :color="mode==='disable'?'negative':'deep-orange'" label="Confirmar" type="submit" :loading="busy" :disable="busy"/></q-card-actions>
        </q-form>
        <q-card-actions v-if="mode==='codes'" align="right"><q-btn color="deep-orange" label="Finalizar" :disable="!saved" @click="close"/></q-card-actions>
      </q-card>
    </q-dialog>
  </section>
</template>
<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { api, initCsrf } from '../boot/axios'
const props=defineProps({active:Boolean})
const status=ref(null),loading=ref(false),error=ref('')
const dialog=ref(false),mode=ref('start'),busy=ref(false),actionError=ref('')
const password=ref(''),adminCode=ref(''),factorCode=ref(''),secret=ref(''),codes=ref([]),saved=ref(false)
let disposed=false
async function load(){
  if(loading.value||disposed)return
  loading.value=true;error.value=''
  try{const {data}=await api.get('/sensaciones/studio/security/two-factor');if(!disposed)status.value=data}
  catch(e){if(!disposed)error.value=e.response?.data?.message||'No se pudo consultar la protección de la cuenta.'}
  finally{loading.value=false}
}
function clear(){password.value='';adminCode.value='';factorCode.value='';secret.value='';codes.value=[];saved.value=false;actionError.value=''}
function open(next){clear();mode.value=next;dialog.value=true}
function close(){if(busy.value)return;clear();dialog.value=false;load()}
async function submit(){
  if(busy.value)return
  busy.value=true;actionError.value=''
  try{
    await initCsrf()
    const {data}=await api.post('/sensaciones/studio/security/two-factor/'+mode.value,{current_password:password.value,codigo_secreto:adminCode.value,two_factor_code:factorCode.value||null})
    if(disposed)return
    if(mode.value==='start'){secret.value=data.secret;mode.value='confirm'}
    else if(Array.isArray(data.recovery_codes)){secret.value='';codes.value=data.recovery_codes;mode.value='codes';saved.value=false;await load()}
    else{dialog.value=false;clear();await load()}
  }catch(e){if(!disposed)actionError.value=e.response?.data?.message||'No se pudo completar la operación.'}
  finally{password.value='';adminCode.value='';factorCode.value='';busy.value=false}
}
watch(()=>props.active,v=>{if(v)load()},{immediate:true})
onBeforeUnmount(()=>{disposed=true;clear()})
</script>
<style scoped>
.two-factor{padding:16px;margin:18px 0;border:1px solid #ffffff20;border-radius:12px;background:#17181e}.heading,.actions{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.heading h3,.factor-dialog h3{font-size:17px;margin:0}.heading p,.two-factor>p,.factor-dialog p{font-size:13px;color:#c2c2cd;margin:8px 0;line-height:1.5}.actions{justify-content:flex-start}.factor-dialog{width:min(95vw,540px)}.fields{display:grid;gap:12px}.secret{display:block;padding:12px;background:#28282e;overflow-wrap:anywhere;user-select:all}.codes{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:15px 0}.codes code{padding:9px;background:#28282e;overflow-wrap:anywhere;user-select:all}@media(max-width:500px){.codes{grid-template-columns:1fr}}
</style>
