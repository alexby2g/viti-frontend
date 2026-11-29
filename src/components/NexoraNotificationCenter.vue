<template>
<section class="nexora-alerts"><header><div><small>NEXORA / NOTIFICATION CENTER</small><h3>Centro de avisos</h3></div><q-btn flat dense icon="refresh" label="Actualizar avisos" no-caps :disable="disabled||loading" @click="load"/></header>
<p v-if="error" role="status">{{error}}</p>
<template v-if="data"><div class="alert-grid"><button v-for="item in cards" :key="item.key" :disabled="disabled||!data.groups[item.key]" :class="{selected:selected===item.key}" @click="select(item.key)"><q-icon :name="item.icon" color="deep-orange" size="21px"/><strong>{{data.groups[item.key]?.total??'—'}}</strong><span>{{item.label}}</span></button></div>
<div v-if="group" class="alert-list"><div class="alert-bar"><strong>{{cards.find(c=>c.key===selected)?.label}}</strong><q-btn v-if="selected==='pending_accounts'" flat dense color="deep-orange" label="Revisar cuentas" no-caps :disable="disabled" @click="$emit('accounts')"/></div><p v-if="!group.total">Sin elementos en esta categoría.</p><button v-for="item in group.items" :key="item.delivery_id?'d-'+item.delivery_id:'t-'+item.thread_id" class="alert-row" :disabled="disabled" @click="$emit('thread',item.thread_id)"><div><strong>{{item.subject}}</strong><small v-if="item.title">{{item.title}} · Entrega #{{item.delivery_id}}</small><small>{{date(item.event_at)}}</small></div><q-icon name="chevron_right" color="deep-orange"/></button><small v-if="selected!=='pending_accounts'&&group.total>group.items.length">Se muestran los {{group.items.length}} más recientes de {{group.total}}. Consulta la bandeja para ver el resto.</small></div>
<p>Actualizado: {{date(data.checked_at)}}. Los avisos reflejan estados y el último mensaje de cada solicitud abierta; no son mensajes sin leer ni notificaciones en tiempo real.</p></template>
<q-spinner v-if="loading" color="deep-orange" size="20px"/>
</section>
</template>
<script setup>
import {ref,computed,onMounted,onBeforeUnmount,watch} from 'vue'
import {api} from '../boot/axios'
import {customerRequest} from '../services/nexoraCustomers'
const props=defineProps({admin:Boolean,disabled:Boolean,refreshKey:{type:Number,default:0}})
defineEmits(['thread','accounts'])
const cards=computed(()=>props.admin?[{key:'pending_accounts',label:'Accesos por aprobar',icon:'person_add'},{key:'awaiting_reply',label:'Por responder',icon:'chat_bubble_outline'},{key:'revisions',label:'Correcciones',icon:'edit_note'},{key:'approved',label:'Entregas aprobadas',icon:'task_alt'}]:[{key:'studio_replies',label:'Última respuesta del estudio',icon:'chat_bubble_outline'},{key:'reviews_due',label:'Entregas por revisar',icon:'inventory_2'}])
const data=ref(null),error=ref(''),loading=ref(false),selected=ref('')
const group=computed(()=>data.value?.groups?.[selected.value])
let disposed=false,revision=0,queued=false
const date=v=>{if(!v)return '';const s=String(v),d=new Date(s.includes('T')?s:s.replace(' ','T')+'Z');return Number.isFinite(d.getTime())?d.toLocaleString('es-BO'):''}
function select(key){selected.value=selected.value===key?'':key}
async function load(){if(disposed)return;if(loading.value){queued=true;return}const rev=++revision;loading.value=true;error.value='';try{const response=props.admin?await api.get('/sensaciones/studio/customer-notifications'):await customerRequest('get','/notifications');if(disposed||rev!==revision)return;const d=response.data;if(!d?.groups||typeof d.checked_at!=='string'||cards.value.some(c=>d.groups[c.key]!==null&&(!Number.isSafeInteger(d.groups[c.key]?.total)||!Array.isArray(d.groups[c.key]?.items))))throw Error('Respuesta inválida');data.value=d}catch(e){if(!disposed&&rev===revision){data.value=null;error.value=e.response?.status===404?'Los avisos todavía no están disponibles en el servidor.':'No se pudieron actualizar los avisos.'}}finally{if(!disposed&&rev===revision){loading.value=false;if(queued){queued=false;load()}}}}
watch(()=>props.refreshKey,load)
onMounted(load)
onBeforeUnmount(()=>{disposed=true;++revision;data.value=null})
</script>
<style scoped>
.nexora-alerts{display:grid;gap:10px;padding:12px;border:1px solid #ff780044;border-radius:9px;background:#1b1b22;color:#fff}.nexora-alerts header,.alert-bar,.alert-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.nexora-alerts h3{font-size:20px;line-height:1.2;margin:3px 0}.nexora-alerts small,.nexora-alerts p{font-size:11px;color:#babac3;margin:0;overflow-wrap:anywhere}.nexora-alerts header small{color:#ff985c;letter-spacing:.1em}.alert-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:6px}.alert-grid button,.alert-row{background:#23232b;border:1px solid #ffffff18;border-radius:7px;color:#fff;cursor:pointer;text-align:left;padding:9px}.alert-grid button{display:grid;gap:5px}.alert-grid strong{font-size:22px;line-height:1}.alert-grid span{font-size:11px}.alert-grid button.selected{border-color:#ff985c}.alert-list{display:grid;gap:7px}.alert-row>div{min-width:0;flex:1;display:grid;gap:4px;overflow-wrap:anywhere}.alert-row strong{font-size:13px}.nexora-alerts button:disabled{opacity:.55;cursor:default}
</style>