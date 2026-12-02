<template>
  <section class="backup-panel">
    <header><div><h3>Centro de respaldos y recuperación</h3><p>Estado de las copias de base de datos registradas por Viti.</p></div><q-btn flat color="deep-orange" icon="refresh" label="Actualizar" no-caps :loading="loading" @click="load"/></header>
    <p v-if="error" role="alert" class="text-negative">{{error}}</p>
    <template v-if="data">
      <div class="stats"><div><small>Copias verificadas</small><strong>{{data.verified_count}}</strong></div><div><small>Última verificación</small><strong>{{date(data.last_verified_at)}}</strong></div><div><small>Vigencia de 48 horas</small><strong>{{data.fresh?'Vigente':'Revisar'}}</strong></div></div>
      <q-banner v-if="!data.fresh" class="bg-grey-9" rounded>Comprueba el último respaldo en el centro de salud de Viti. El registro no confirma una copia reciente.</q-banner>
      <div v-for="row in data.data" :key="row.id" class="entry"><q-icon name="storage" size="24px"/><div><strong>Copia #{{row.id}} · {{row.status==='verified'?'Verificada':row.status==='failed'?'Fallida':'En curso'}}</strong><small>{{date(row.started_at)}} · {{size(row.size_bytes)}} · {{row.source==='scheduled'?'Programada':'Manual'}}</small><small v-if="row.checksum_sha256">SHA-256: {{row.checksum_sha256}}</small></div></div>
      <h4>Recuperación segura</h4><p>Los respaldos de PostgreSQL incluyen datos de Viti y Nexora, no los videos o imágenes de R2. La restauración debe hacerse primero en una base aislada y verificar el resultado antes de cualquier intervención real. No se permite restaurar ni eliminar copias desde aquí.</p>
      <p>Para archivos multimedia, utiliza la papelera de reciclaje y los respaldos locales de los editores. Guarda también el archivo original y el resultado exportado.</p>
    </template>
  </section>
</template>
<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue'
import {api} from '../boot/axios'
const data=ref(null),loading=ref(false),error=ref('')
let disposed=false
function date(value){const d=new Date(value);return value&&!Number.isNaN(d.getTime())?d.toLocaleString('es-BO'):'Sin registro'}
function size(value){return Number.isFinite(Number(value))&&value!==null?(Number(value)/1048576).toFixed(2)+' MiB':'No disponible'}
async function load(){if(disposed||loading.value)return;loading.value=true;error.value='';try{const r=await api.get('/sensaciones/studio/backups');if(!disposed)data.value=r.data}catch(e){if(!disposed)error.value=e.response?.data?.message||'No se pudo consultar el estado de respaldos.'}finally{loading.value=false}}
onMounted(load)
onBeforeUnmount(()=>{disposed=true})
</script>
<style scoped>
.backup-panel{padding:18px;margin:18px 0;border:1px solid #ffffff20;border-radius:12px;background:#17181e}header,.entry{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}h3,h4{margin:10px 0;font-size:16px}p,small{font-size:12px;color:#b7b7c1;line-height:1.6}.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin:14px 0}.stats>div{padding:12px;background:#25252c;border-radius:8px}.stats strong,.stats small,.entry small{display:block}.entry{padding:12px 0;border-top:1px solid #ffffff18;justify-content:flex-start}.entry>div{flex:1;min-width:0;overflow-wrap:anywhere}
</style>
