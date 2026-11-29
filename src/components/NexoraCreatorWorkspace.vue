<template>
<section class="creator-hub">
<div class="hub-head"><div><small>NEXORA / CREATOR WORKSPACE</small><h2>Centro de creación</h2><p>Elige una herramienta o planifica tu siguiente producción.</p></div><q-btn outline color="deep-orange" no-caps icon="edit_note" label="Borradores de publicación" :disable="disabled" @click="$emit('drafts')"/></div>
<div class="hub-tools"><button v-for="tool in workspaceTools" :key="tool.id" :disabled="disabled" @click="$emit('open',tool.id)"><q-icon :name="tool.icon" size="26px"/><strong>{{tool.label}}</strong><span>{{tool.description}}</span></button></div>
<div class="plan-head"><div><h2>Mis producciones</h2><p>Planificación local · {{plans.length}} de {{workspaceLimit}} · {{completed}} completadas</p></div><q-btn flat color="deep-orange" no-caps icon="add" label="Nueva producción" :disable="disabled||!storageKey||plans.length>=workspaceLimit" @click="newPlan"/></div>
<p class="hub-note">Esta lista guarda títulos, notas y tareas manuales. No guarda videos ni ediciones automáticamente; conserva los originales y descarga el proyecto JSON desde Video Lab. Los borradores publicados en el estudio son independientes. Evita incluir datos privados de clientes en las notas.</p>
<q-banner v-if="!storageKey" dense class="bg-grey-9 text-white">Inicia sesión con una cuenta identificada para guardar planes locales.</q-banner>
<div v-if="status" class="hub-note" role="status">{{status}}</div>
<div v-if="storageKey" class="planner"><aside>
<q-input dark dense outlined clearable v-model="query" label="Buscar producción"/>
<p v-if="!filtered.length" class="hub-note">No hay producciones en esta vista.</p>
<button v-for="plan in filtered" :key="plan.id" :class="{'chosen':draft.id===plan.id}" :disabled="disabled" @click="choose(plan)"><strong>{{plan.title}}</strong><small>{{categoryLabel(plan.category)}} · {{workspaceProgress(plan).percent}}%</small><q-linear-progress color="deep-orange" :value="workspaceProgress(plan).percent/100"/></button>
</aside><div class="plan-form"><q-input dark dense outlined v-model="draft.title" maxlength="100" label="Nombre de producción" :disable="disabled"/><q-select dark dense outlined v-model="draft.category" :options="workspaceCategories" emit-value map-options label="Tipo de contenido" :disable="disabled"/><q-input dark dense outlined v-model="draft.notes" maxlength="600" type="textarea" label="Idea o notas" :disable="disabled"/>
<div class="task-progress"><strong>{{draft.steps.length}} de {{workspaceSteps.length}} etapas</strong><q-linear-progress color="deep-orange" :value="draft.steps.length/workspaceSteps.length"/></div>
<q-checkbox v-for="step in workspaceSteps" :key="step.id" dark dense v-model="draft.steps" :val="step.id" :label="step.label" :disable="disabled"/>
<div class="plan-actions"><q-btn unelevated color="deep-orange" no-caps icon="save" label="Guardar plan" :disable="disabled||!draft.title.trim()" @click="save"/><q-btn outline color="deep-orange" no-caps label="Abrir siguiente herramienta" :disable="disabled||!saved" @click="$emit('open',workspaceNextTool(saved))"/><q-btn v-if="saved" flat color="negative" no-caps label="Eliminar plan" :disable="disabled" @click="remove"/></div>
<p class="hub-note">Marca cada etapa manualmente cuando la completes. El progreso no verifica entregas ni publicaciones.</p></div></div>
</section>
</template>
<script setup>
import {ref,computed,watch} from 'vue'
import {workspaceLimit,workspaceCategories,workspaceSteps,workspaceTools,workspaceKey,cleanWorkspacePlan,cleanWorkspacePlans,workspaceProgress,workspaceNextTool} from '../services/nexoraWorkspace'
const props=defineProps({userId:[String,Number],disabled:Boolean})
defineEmits(['open','drafts'])
const storageKey=computed(()=>workspaceKey(props.userId)),plans=ref([]),query=ref(''),status=ref('')
const blank=()=>({id:'',title:'',category:'video',notes:'',steps:[],updatedAt:0})
const draft=ref(blank())
const saved=computed(()=>plans.value.find(p=>p.id===draft.value.id))
const filtered=computed(()=>{const q=(query.value||'').trim().toLowerCase();return plans.value.filter(p=>(p.title+' '+p.notes).toLowerCase().includes(q))})
const completed=computed(()=>plans.value.filter(p=>workspaceProgress(p).complete).length)
const categoryLabel=id=>workspaceCategories.find(c=>c.value===id)?.label||'Video general'
watch(storageKey,key=>{plans.value=[];draft.value=blank();query.value='';status.value='';if(key)try{plans.value=cleanWorkspacePlans(JSON.parse(localStorage.getItem(key)||'[]'))}catch{status.value='No se pudo leer la planificación local.'}},{immediate:true})
function choose(p){draft.value={...p,steps:[...p.steps]};status.value=''}
function newPlan(){draft.value=blank();status.value=''}
function persist(next){if(!storageKey.value)throw Error('Cuenta no identificada.');const cleaned=cleanWorkspacePlans(next);localStorage.setItem(storageKey.value,JSON.stringify(cleaned));plans.value=cleaned}
function save(){if(props.disabled)return;try{if(!saved.value&&plans.value.length>=workspaceLimit)throw Error('Máximo 30 planes.');const plan=cleanWorkspacePlan({...draft.value,id:draft.value.id||crypto.randomUUID(),updatedAt:Date.now()});persist(saved.value?plans.value.map(p=>p.id===plan.id?plan:p):[plan,...plans.value]);choose(plan);status.value='Plan guardado en este navegador.'}catch(e){status.value=e.message||'No se pudo guardar.'}}
function remove(){if(props.disabled||!saved.value||!window.confirm('¿Eliminar este plan local? No se borrará ningún archivo ni publicación.'))return;try{persist(plans.value.filter(p=>p.id!==saved.value.id));newPlan();status.value='Plan eliminado.'}catch(e){status.value=e.message}}
</script>
<style scoped>
.creator-hub{display:grid;gap:18px}.hub-head,.plan-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.hub-head small{font-size:10px;letter-spacing:.12em;color:#ff985c}.hub-head h2,.plan-head h2{margin:4px 0;font-size:22px}.hub-head p,.plan-head p,.hub-note{margin:0;color:#bdbdc3;font-size:12px}.hub-tools{display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:10px}.hub-tools button,.planner aside button{display:grid;gap:7px;text-align:left;color:#fff;background:#1e1e26;border:1px solid #ffffff18;padding:14px;border-radius:8px;cursor:pointer;overflow-wrap:anywhere}.hub-tools button:hover,.planner aside button.chosen{border-color:#ff985c}.hub-tools .q-icon{color:#ff985c}.hub-tools span,.planner small{font-size:11px;color:#bbb}.planner{display:grid;grid-template-columns:minmax(165px,1fr) minmax(0,2fr);gap:14px}.planner aside,.plan-form{display:grid;gap:9px;align-content:start;background:#1a1a21;border:1px solid #ffffff13;border-radius:9px;padding:12px}.planner aside{max-height:520px;overflow:auto}.task-progress{display:grid;gap:8px;padding:8px 0}.plan-actions{display:flex;flex-wrap:wrap;gap:8px}.hub-tools button:disabled,.planner button:disabled{opacity:.5;cursor:default}@media(max-width:650px){.planner{grid-template-columns:1fr}.planner aside{max-height:220px}}
</style>