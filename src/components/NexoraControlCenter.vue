<template>
<section class="control">
  <div class="control-head"><div><h2>Control Center</h2><p>Diagnóstico de módulos, registros de almacenamiento y cuotas de colaboradores.</p></div><q-btn outline color="deep-orange" icon="refresh" label="Actualizar" no-caps :disable="loading" @click="load"/></div>
  <q-banner v-if="error" class="bg-grey-9" role="alert">{{error}}</q-banner><q-spinner v-if="loading" color="deep-orange" size="30px"/>
  <template v-if="data">
    <p class="note">Información de la base de datos. No representa una medición física del almacenamiento R2. Este panel no elimina archivos ni modifica configuraciones.</p>
    <div class="metrics"><article><small>Archivos de colaboradores</small><strong>{{data.usage?.files??'—'}}</strong><span>{{formatMiB(data.usage?.bytes)}} registrados</span></article><article><small>En revisión</small><strong>{{data.usage?.pending??'—'}}</strong><span>{{formatMiB(data.usage?.rejected_bytes)}} rechazados</span></article><article><small>Reservas activas</small><strong>{{data.temporary?.active??'—'}}</strong><span>{{formatMiB(data.temporary?.reserved_bytes)}} reservados</span></article><article><small>Reservas vencidas</small><strong>{{data.temporary?.expired??'—'}}</strong><span>{{formatMiB(data.temporary?.expired_declared_bytes)}} declarados</span></article></div>
    <div class="control-block"><h3>Estado técnico</h3><div class="check"><span>Base de datos</span><strong>{{data.database_available?'Consultada':'No disponible'}}</strong></div><div class="check"><span>Almacenamiento</span><strong>{{data.storage?.driver||'No disponible'}}</strong></div><div class="check"><span>Configuración S3/R2</span><strong>{{data.storage?.configured?'Configurada':'No configurada'}}</strong></div><div class="check"><span>Conexión al bucket</span><strong>{{data.storage?.connection_verified?'Verificada':'No verificada'}}</strong></div><div class="check"><span>Espacio físico</span><strong>{{data.storage?.physical_usage_verified?'Verificado':'No verificado'}}</strong></div>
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
import {ref,onMounted,onBeforeUnmount} from 'vue'
import {api} from '../boot/axios'
import {formatMiB,quotaFraction} from '../services/nexoraControl'
const data=ref(null),error=ref(''),loading=ref(false),query=ref(''),page=ref(1),last=ref(1)
const flagLabels={enabled:'Portafolio oficial',community_enabled:'Comunidad',community_assets_enabled:'Material autorizado',creator_profiles_enabled:'Perfiles',creator_access_enabled:'Acceso privado',creator_uploads_enabled:'Cargas de creadores',creator_cloud_enabled:'Cloud Media Pro'}
let disposed=false,revision=0
const fraction=p=>quotaFraction(p.bytes,p.reserved_bytes,data.value?.limits?.bytes)
const percent=p=>fraction(p)===null?'No disponible':Math.round(fraction(p)*100)+'% de cuota'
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
</style>
