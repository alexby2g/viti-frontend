// Local production planning metadata, scoped to the signed-in administrator.
export const workspaceLimit=30
export const workspaceCategories=[{label:'Video general',value:'video'},{label:'Gaming',value:'gaming'},{label:'Vlog',value:'vlog'},{label:'Historia / documental',value:'story'},{label:'Educación',value:'learning'},{label:'Publicidad',value:'business'},{label:'Eventos',value:'events'}]
export const workspaceSteps=[{id:'idea',label:'Definir idea y guion'},{id:'materials',label:'Reunir archivos originales'},{id:'edit',label:'Editar y montar'},{id:'audio',label:'Revisar audio y subtítulos'},{id:'cover',label:'Preparar miniatura'},{id:'review',label:'Revisar exportación'},{id:'delivery',label:'Entregar o publicar'}]
export const workspaceTools=[
 {id:'media',label:'Video Lab',description:'Recorta y edita un video',icon:'content_cut'},
 {id:'montage',label:'Smart Montage',description:'Combina fotos, videos y música',icon:'video_library'},
 {id:'templates',label:'AutoEdit Pro',description:'Plantillas de producción',icon:'dashboard_customize'},
 {id:'audio',label:'Audio Intelligence',description:'Voz, sonidos y análisis',icon:'graphic_eq'},
 {id:'text',label:'Auto Captions',description:'Subtítulos y textos editables',icon:'subtitles'},
 {id:'color',label:'FX Pro',description:'Filtros, encuadre y color',icon:'auto_fix_high'},
 {id:'layers',label:'Asset Library',description:'Stickers, capas y créditos',icon:'layers'},
 {id:'thumbnail',label:'Thumbnail Studio',description:'Miniaturas PNG y JPG',icon:'image'},
 {id:'brand',label:'Creator Brand Kit',description:'Identidades de producción',icon:'palette'},
 {id:'project',label:'Recuperar proyecto',description:'Abre un original y su JSON',icon:'folder_open'}
]
export function workspaceKey(userId){
 const id=String(userId??'')
 return /^[-a-zA-Z0-9]{1,80}$/.test(id)?'nexora:workspace:v1:'+id:null
}
export function workspaceTool(id){return workspaceTools.some(t=>t.id===id)?id:'media'}
export function cleanWorkspacePlan(raw){
 const title=typeof raw?.title==='string'?raw.title.trim().slice(0,100):''
 if(!raw||typeof raw.id!=='string'||!/^[-a-zA-Z0-9]{1,80}$/.test(raw.id)||!title)throw new Error('Escribe un título para la producción.')
 const category=workspaceCategories.some(c=>c.value===raw.category)?raw.category:'video'
 return {id:raw.id,title,category,notes:typeof raw.notes==='string'?raw.notes.trim().slice(0,600):'',steps:workspaceSteps.filter(s=>Array.isArray(raw.steps)&&raw.steps.includes(s.id)).map(s=>s.id),updatedAt:Number.isFinite(raw.updatedAt)&&raw.updatedAt>=0?raw.updatedAt:0}
}
export function cleanWorkspacePlans(raw){
 if(!Array.isArray(raw))return []
 const seen=new Set(),out=[]
 for(const row of raw.slice(0,workspaceLimit)){try{const p=cleanWorkspacePlan(row);if(!seen.has(p.id)){seen.add(p.id);out.push(p)}}catch{}}
 return out.sort((a,b)=>b.updatedAt-a.updatedAt)
}
export function workspaceProgress(plan){const p=cleanWorkspacePlan(plan);return {done:p.steps.length,total:workspaceSteps.length,percent:Math.round(p.steps.length/workspaceSteps.length*100),complete:p.steps.length===workspaceSteps.length}}
export function workspaceNextTool(plan){const p=cleanWorkspacePlan(plan),next=workspaceSteps.find(s=>!p.steps.includes(s.id))?.id;return next==='idea'||next==='materials'?'media':next==='edit'?'templates':next==='audio'?'audio':next==='cover'?'thumbnail':next==='review'?'project':'media'}
