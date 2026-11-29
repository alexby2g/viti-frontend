<template>
<div v-if="available" class="invite">
  <h3>Acceso privado del creador</h3><p>Emite una invitación de un solo uso después de verificar la identidad del autor. Generar otra invitación revoca todas las anteriores y la sesión activa.</p>
  <q-checkbox dark v-model="authorization" label="He verificado al autor y tengo autorización para darle acceso." :disable="busy"/>
  <div class="invite-actions"><q-btn color="deep-orange" outline label="Generar invitación" no-caps :disable="busy||!authorization" :loading="busy" @click="grant"/><q-btn flat color="orange-4" label="Revocar acceso" no-caps :disable="busy" @click="revoke"/></div>
  <div v-if="code" class="secret"><p>Comparte este código únicamente con el autor por un canal privado. Vence en 24 horas y no se volverá a mostrar al salir de esta pantalla.</p><q-input dark outlined readonly type="text" :model-value="code" label="Código de un solo uso" autocomplete="off"/><q-btn flat icon="content_copy" label="Copiar código" no-caps @click="copy"/><q-btn flat label="Ocultar código" no-caps @click="code=''"/></div>
  <p v-if="message" role="status">{{message}}</p>
</div>
</template>
<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue'
import {api,initCsrf} from '../boot/axios'
const props=defineProps({profileId:{type:Number,required:true}})
const available=ref(false),authorization=ref(false),busy=ref(false),code=ref(''),message=ref('')
let disposed=false
const path=()=>'/sensaciones/studio/community/creators/'+props.profileId+'/access'
async function check(){try{const {data}=await api.get('/sensaciones/creator-access/availability');if(!disposed)available.value=data?.available===true}catch{/* Función opcional */}}
async function grant(){
  if(busy.value||!authorization.value||!window.confirm('¿Crear una invitación y revocar las anteriores para este autor?'))return
  busy.value=true;message.value='';code.value=''
  try{await initCsrf();const {data}=await api.post(path(),{authorization:true});if(!disposed){if(typeof data?.code!=='string'||!/^[a-f0-9]{64}$/.test(data.code))throw new Error('Sin confirmación');code.value=data.code;message.value='Invitación generada.'}}
  catch{if(!disposed)message.value='No se confirmó la invitación. Si se perdió el código, emite otro para revocarlo.'}
  finally{busy.value=false;authorization.value=false}
}
async function revoke(){
  if(busy.value||!window.confirm('¿Revocar la invitación y el acceso activo de este creador?'))return
  busy.value=true;code.value='';message.value=''
  try{await initCsrf();await api.delete(path());message.value='Acceso revocado.'}
  catch{message.value='No se confirmó la revocación. Comprueba la conexión y repite la operación.'}
  finally{busy.value=false;authorization.value=false}
}
async function copy(){if(!code.value)return;try{await navigator.clipboard.writeText(code.value);message.value='Código copiado. Compártelo solo en privado.'}catch{message.value='Selecciona el código para copiarlo manualmente.'}}
onMounted(check)
onBeforeUnmount(()=>{disposed=true;code.value=''})
</script>
<style scoped>
.invite,.secret{display:grid;gap:10px;padding:14px;border:1px solid #ffffff20;border-radius:10px}.invite h3,.invite p{margin:0}.invite p{font-size:13px;color:#bbb;overflow-wrap:anywhere}.invite-actions{display:flex;gap:8px;flex-wrap:wrap}
</style>
