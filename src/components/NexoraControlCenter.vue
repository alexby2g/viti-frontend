<template>
<section class="control">
  <div class="control-head"><div><h2>Cloud Manager · Control Center</h2><p>Diagnóstico de módulos, almacenamiento registrado y cuotas.</p></div><q-btn outline color="deep-orange" icon="refresh" label="Actualizar" no-caps :disable="loading" @click="load"/></div>
  <q-banner v-if="error" class="bg-grey-9" role="alert">{{error}}</q-banner><q-spinner v-if="loading" color="deep-orange" size="30px"/>
  <template v-if="data">
    <p class="note">Información de la base de datos. No representa una medición física del almacenamiento R2. Este panel no elimina archivos ni modifica configuraciones.</p>
    <div class="metrics"><article><small>Archivos de colaboradores</small><strong>{{data.usage?.files??'—'}}</strong><span>{{formatMiB(data.usage?.bytes)}} registrados</span></article><article><small>En revisión</small><strong>{{data.usage?.pending??'—'}}</strong><span>{{formatMiB(data.usage?.rejected_bytes)}} rechazados</span></article><article><small>Reservas activas</small><strong>{{data.temporary?.active??'—'}}</strong><span>{{formatMiB(data.temporary?.reserved_bytes)}} reservados</span></article><article><small>Reservas vencidas</small><strong>{{data.temporary?.expired??'—'}}</strong><span>{{formatMiB(data.temporary?.expired_declared_bytes)}} declarados</span></article></div>
    <div v-if="data.cloud_usage" class="control-block"><h3>Inventario de almacenamiento Nexora</h3><p>Registros de la base de datos por módulo. No equivalen al consumo total de R2.</p><div v-for="(usage,key) in data.cloud_usage" :key="key" class="check"><span>{{cloudLabels[key]||key}}</span><strong v-if="usage">{{usage.files}} archivos · {{formatMiB(usage.bytes)}}</strong><small v-else>No disponible</small></div><template v-if="data.cloud_usage.deliveries"><p>Entregas: {{formatMiB(data.cloud_usage.deliveries.limit_bytes)}} y {{data.cloud_usage.deliveries.limit_files}} archivos como límite del módulo, incluidas retiradas.</p><q-linear-progress :value="Math.min(1,Math.max(0,data.cloud_usage.deliveries.bytes/data.cloud_usage.deliveries.limit_bytes))" color="deep-orange" rounded size="8px"/><p>{{data.cloud_usage.deliveries.withdrawn_files}} retiradas · {{formatMiB(data.cloud_usage.deliveries.withdrawn_bytes)}} conservados.</p></template></div>
    <div class="control-block"><h3>Auditoría privada de entregas</h3><p>Consulta bajo demanda de hasta 101 objetos en el prefijo aislado de entregas. No descarga ni elimina archivos; la consulta utiliza operaciones de listado de R2.</p><q-btn outline color="deep-orange" icon="fact_check" no-caps label="Verificar almacenamiento privado" :loading="auditBusy" :disable="loading||auditBusy||!data.tables?.nexora_customer_deliveries||!data.storage?.configured" @click="auditDeliveries"/><p v-if="auditError" role="alert">{{auditError}}</p><template v-if="audit"><div class="check"><span>Conexión de listado</span><strong>{{audit.connection_verified?'Verificada':'No verificada'}}</strong></div><div class="check"><span>Objetos consultados</span><strong>{{audit.objects_seen}} · {{formatMiB(audit.bytes_seen)}}</strong></div><div class="check"><span>Candidatos sin registro</span><strong>{{audit.unregistered_candidates}}</strong></div><div class="check"><span>Referencias posiblemente ausentes</span><strong>{{audit.missing_candidates??'Consulta incompleta'}}</strong></div><div class="check"><span>Tamaños diferentes</span><strong>{{audit.size_mismatches}}</strong></div><div class="check"><span>Referencias inválidas</span><strong>{{audit.invalid_registered_references}}</strong></div><p>{{audit.complete?'Listado completo del prefijo en ese momento.':'Listado parcial; no concluyas que faltan archivos.'}} Los resultados son candidatos para revisión, no autorización de borrado. Consulta: {{new Date(audit.checked_at).toLocaleString()}}.</p></template><p>El consumo mensual de la cuenta, la ausencia de acceso público y los permisos de escritura no se verifican con este listado. Compruébalos en <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">Cloudflare R2</a> antes de activar entregas.</p></div>
    <div class="control-block"><h3>Estado técnico</h3><div class="check"><span>Base de datos</span><strong>{{data.database_available?'Consultada':'No disponible'}}</strong></div><div class="check"><span>Almacenamiento</span><strong>{{data.storage?.driver||'No disponible'}}</strong></div><div class="check"><span>Configuración S3/R2</span><strong>{{data.storage?.configured?'Configurada':'No configurada'}}</strong></div><div class="check"><span>Conexión al bucket</span><strong>{{data.storage?.connection_verified?'Verificada':'No verificada'}}</strong></div><div class="check"><span>Módulo audiovisual</span><strong>{{data.storage?.module_enabled?'Activo':'Desactivado'}}</strong></div><div class="check"><span>Tablas audiovisuales</span><strong>{{data.storage?.schema_ready?'Listas':'Pendientes'}}</strong></div><div class="check"><span>Variable SENSACIONES_DIRECT_UPLOADS</span><strong>{{data.storage?.direct_uploads_configured?'Activada':'Desactivada'}}</strong></div><div class="check"><span>Cargas directas</span><strong>{{data.storage?.direct_uploads_enabled?'Habilitadas':'Deshabilitadas'}}</strong></div><div class="check"><span>Límite de video</span><strong>{{formatMiB(data.storage?.max_video_bytes)}}</strong></div><div class="check"><span>Límite de foto</span><strong>{{formatMiB(data.storage?.max_photo_bytes)}}</strong></div><div class="check"><span>Espacio físico</span><strong>{{data.storage?.physical_usage_verified?'Verificado':'No verificado'}}</strong></div>
      <div class="storage-probe"><h4>Configuración del bucket privado</h4><div class="check"><span>Controlador</span><strong>{{storageConfig.driver_is_s3?'S3 / R2':'Local / pendiente'}}</strong></div><div class="check"><span>Access Key</span><strong>{{storageConfig.access_key_present?'Configurada':'Falta'}}</strong></div><div class="check"><span>Secret Key</span><strong>{{storageConfig.secret_key_present?'Configurada':'Falta'}}</strong></div><div class="check"><span>Endpoint</span><strong>{{storageConfig.endpoint_host||'Falta'}}</strong></div><div class="check"><span>Región</span><strong>{{storageConfig.region||'Falta'}}</strong></div><div class="check"><span>Bucket privado</span><strong>{{storageConfig.bucket||'Falta'}}</strong></div><div v-if="!data.storage?.configured" class="note"><p>Variables pendientes en Render: {{missingStorageSettings.join(', ')||'revisa el controlador, bucket y credenciales'}}.</p><p>Para cargas grandes también se necesitan SENSACIONES_ENABLED=true y SENSACIONES_DIRECT_UPLOADS=true. No compartas los valores secretos por el chat.</p><p>No cambies el disco compartido de Viti sin verificar dónde están sus archivos actuales.</p></div><p v-if="!data.storage?.direct_uploads_enabled" class="note">Las cargas grandes todavía no están habilitadas. Deben estar activos el módulo audiovisual, sus tablas, el bucket privado y SENSACIONES_DIRECT_UPLOADS=true.</p><h4>Prueba de conexión R2</h4><p>Escribe, lee y elimina un archivo temporal de diagnóstico en los buckets configurados. No modifica fotografías, videos, documentos ni respaldos.</p><q-btn outline color="deep-orange" icon="verified_user" no-caps label="Probar lectura y escritura" :loading="storageProbeBusy" :disable="loading||storageProbeBusy||!data.storage?.configured" @click="probeStorage"/><p v-if="storageProbeError" role="alert" class="probe-error">{{storageProbeError}}</p><template v-if="storageProbe"><div class="check"><span>Bucket privado</span><strong>{{storageProbe.privateOk?'Lectura y escritura correctas':'No verificado'}}</strong></div><div class="check"><span>Driver privado</span><strong>{{storageProbe.privateDriver}}</strong></div><div class="check"><span>Bucket</span><strong>{{storageProbe.privateBucket||'No identificado'}}</strong></div><p>{{storageProbe.privateMessage}}</p><p v-if="storageProbe.privateDiagnostic" class="probe-error">{{storageProbe.privateDiagnostic}}</p><div class="check"><span>Bucket público</span><strong>{{storageProbe.publicOk?'Lectura y escritura correctas':'No verificado'}}</strong></div><p>{{storageProbe.allOk?'Los dos buckets respondieron a la prueba.':'Revisa el resultado de cada bucket antes de habilitar cargas grandes.'}}</p></template></div>
      <q-expansion-item dark icon="settings" label="Módulos y tablas"><div v-for="(enabled,key) in data.flags" :key="key" class="check"><span>{{flagLabels[key]||key}}</span><small>{{enabled?'Activado':'Desactivado'}}</small></div><div v-for="(present,key) in data.tables" :key="key" class="check"><small>{{key}}</small><small>{{present?'Presente':'Pendiente'}}</small></div></q-expansion-item>
    </div>
    <div class="control-block"><h3>Cuotas de creadores</h3><p>Cuota del piloto: {{data.limits?.files??'—'}} archivos y {{formatMiB(data.limits?.bytes)}} por perfil, incluidas reservas activas.</p><q-form class="search" @submit="page=1;load()"><q-input dark outlined dense v-model="query" maxlength="80" label="Buscar creador"/><q-btn color="deep-orange" label="Buscar" no-caps type="submit" :disable="loading"/></q-form>
      <p v-if="!data.profiles">Información no disponible. Comprueba las migraciones.</p><p v-else-if="!data.profiles.data.length">No hay perfiles para mostrar.</p>
      <article v-for="profile in data.profiles?.data||[]" :key="profile.id" class="profile"><strong>{{profile.name}}</strong><small>{{profile.files}} archivos + {{profile.reserved_files}} reservas</small><q-linear-progress v-if="fraction(profile)!==null" :value="Math.min(1,fraction(profile))" :color="fraction(profile)>=1?'orange-4':'deep-orange'" rounded size="6px"/><small>{{formatMiB(profile.bytes)}} usados + {{formatMiB(profile.reserved_bytes)}} reservados · {{percent(profile)}}</small></article>
      <q-pagination v-if="last>1" v-model="page" :max="last" color="deep-orange" :disable="loading" @update:model-value="load"/>
    </div>
    <div class="control-block"><h3>Archivos temporales</h3><p>Las reservas vencidas son candidatas a limpieza, no archivos confirmados. Antes de borrar objetos, verifica el prefijo de entrada aislado y la política de caducidad del bucket. No se programó limpieza automática.</p></div>
  </template>
</section>
</template>
<script setup>
import {ref,computed,onMounted,onBeforeUnmount} from 'vue'
import {api} from '../boot/axios'
import {formatMiB,quotaFraction} from '../services/nexoraControl'
import {normalizeStorageProbe} from '../services/nexoraStorageDiagnostics'
const data=ref(null),error=ref(''),loading=ref(false),query=ref(''),page=ref(1),last=ref(1)
const audit=ref(null),auditBusy=ref(false),auditError=ref('')
const storageProbe=ref(null),storageProbeBusy=ref(false),storageProbeError=ref('')
const storageConfig=computed(()=>data.value?.storage?.configuration||{})
const missingStorageSettings=computed(()=>{
 const c=storageConfig.value
 const missing=[]
 if(!c.driver_is_s3)missing.push('PRIVATE_FILESYSTEM_DRIVER=s3')
 if(!c.access_key_present)missing.push('AWS_ACCESS_KEY_ID')
 if(!c.secret_key_present)missing.push('AWS_SECRET_ACCESS_KEY')
 if(!c.endpoint_present)missing.push('AWS_ENDPOINT')
 if(!c.bucket)missing.push('AWS_PRIVATE_BUCKET')
 return missing
})
const cloudLabels={materials:'Materiales de clientes',deliveries:'Entregas privadas',creator_uploads:'Archivos de colaboradores'}
const flagLabels={customer_inbox_enabled:'Portal de clientes',customer_attachments_enabled:'Materiales de clientes',customer_deliveries_enabled:'Delivery Center',enabled:'Portafolio oficial',community_enabled:'Comunidad',community_assets_enabled:'Material autorizado',creator_profiles_enabled:'Perfiles',creator_access_enabled:'Acceso privado',creator_uploads_enabled:'Cargas de creadores',creator_cloud_enabled:'Cloud Media Pro'}
let disposed=false,revision=0
const fraction=p=>quotaFraction(p.bytes,p.reserved_bytes,data.value?.limits?.bytes)
const percent=p=>fraction(p)===null?'No disponible':Math.round(fraction(p)*100)+'% de cuota'
async function probeStorage(){
 if(disposed||storageProbeBusy.value||loading.value||!data.value?.storage?.configured)return
 storageProbeBusy.value=true;storageProbe.value=null;storageProbeError.value=''
 try{
  const {data:response}=await api.get('/almacenamiento/estado',{timeout:25000})
  if(disposed)return
  const result=normalizeStorageProbe(response)
  if(!result)throw new Error('La respuesta de diagnóstico no es válida.')
  storageProbe.value=result
  data.value={...data.value,storage:{...data.value.storage,connection_verified:result.privateOk}}
 }catch(e){
  if(!disposed)storageProbeError.value=e.response?.status===403?'Se necesita una sesión de superadministrador para probar R2.':'No se pudo verificar R2. Revisa credenciales, permisos y conexión del bucket.'
 }finally{if(!disposed)storageProbeBusy.value=false}
}
async function auditDeliveries(){if(disposed||auditBusy.value||loading.value)return;auditBusy.value=true;audit.value=null;auditError.value='';try{const {data:result}=await api.get('/sensaciones/studio/cloud-manager/delivery-audit',{timeout:25000});if(disposed)return;if(result?.connection_verified!==true||result.scope!=='delivery_prefix')throw Error('Resultado inválido.');audit.value=result}catch(e){if(!disposed)auditError.value=e.response?.status===404?'La auditoría aún no está disponible en el servidor.':'No se pudo verificar el prefijo privado. Revisa los permisos de listado y la configuración.'}finally{if(!disposed)auditBusy.value=false}}
async function load(){
  if(disposed)return
  const request=++revision;loading.value=true;error.value=''
  try{
    const {data:result}=await api.get('/sensaciones/studio/control-center',{params:{q:query.value||undefined,page:page.value}})
    if(disposed||request!==revision)return
    if(typeof result?.database_available!=='boolean'||!result.flags||!result.storage)throw new Error('Respuesta inválida')
    data.value=result;last.value=Math.max(1,Number(result.profiles?.last_page)||1)
    if(page.value>last.value){page.value=last.value;return await load()}
  }catch(e){if(!disposed&&request===revision){data.value=null;error.value=e.response?.status===404?'El centro de control aún no está disponible en este backend.':'No se pudo consultar el centro de control.'}}
  finally{if(!disposed&&request===revision)loading.value=false}
}
onMounted(load)
onBeforeUnmount(()=>{disposed=true;++revision})
</script>
<style scoped>
.control{display:grid;gap:16px}.control-head,.check,.search{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.control h2,.control h3,.control p{margin:0}.control p,.control small,.metrics span{color:#b8b8c0;font-size:13px;overflow-wrap:anywhere}.note,.control-block,.metrics article{background:#18181e;border:1px solid #ffffff18;border-radius:10px;padding:16px}.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px}.metrics article,.control-block,.profile{display:grid;gap:9px}.metrics strong{font-size:26px;color:#f5f4f2}.check{padding:8px 0;border-bottom:1px solid #ffffff12}.profile{padding:12px;border:1px solid #ffffff18;border-radius:8px}.search .q-input{flex:1;min-width:140px}
.storage-probe{display:grid;gap:8px;margin-top:12px;padding:12px;border:1px solid #ff985c55;border-radius:9px;background:#ff681e0a}.storage-probe h4{margin:0;font-size:16px}.storage-probe p{font-size:12px}.probe-error{color:#ff9b9b!important}.control-block a{color:#ffb082}.control h2{font-size:25px;line-height:1.25;font-weight:650}.control h3{font-size:20px;line-height:1.3;font-weight:600}
</style>
