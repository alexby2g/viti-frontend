// Local production planning metadata, scoped to the signed-in administrator.
export const workspaceLimit=30
export const workspaceAssetLimit=40
export const workspaceStages=[{label:'Planificación',value:'planning'},{label:'En producción',value:'production'},{label:'En revisión',value:'review'},{label:'Listo para entregar',value:'ready'},{label:'Entregado',value:'delivered'},{label:'Archivado',value:'archived'}]
export const workspaceAssetRoles=[{label:'Original',value:'original'},{label:'Recurso de edición',value:'resource'},{label:'Proyecto JSON',value:'project'},{label:'Versión final',value:'final'}]
export function workspaceRequestId(value){
 const id=typeof value==='string'&&/^\d{1,16}$/.test(value)?Number(value):value
 return Number.isSafeInteger(id)&&id>0?id:null
}
export function workspaceAssetKind(name){
 const ext=String(name).toLowerCase().split('.').at(-1)
 if(['jpg','jpeg','png','webp','gif','heic','tiff','tif'].includes(ext))return 'photo'
 if(['mp4','webm','mov','mkv','avi','m4v'].includes(ext))return 'video'
 if(['wav','mp3','aac','m4a','ogg','flac'].includes(ext))return 'audio'
 if(ext==='json')return 'project'
 return 'document'
}
export function cleanWorkspaceAsset(raw){
 if(!raw||typeof raw.id!=='string'||!/^[-a-zA-Z0-9]{1,80}$/.test(raw.id)||typeof raw.name!=='string'||!raw.name.trim())throw Error('Referencia de archivo inválida.')
 const name=raw.name.trim().split(/[\\/]/).at(-1).slice(0,180)
 if(!name||!Number.isSafeInteger(raw.bytes)||raw.bytes<0)throw Error('Referencia de archivo inválida.')
 return {id:raw.id,name,bytes:raw.bytes,kind:workspaceAssetKind(name),role:workspaceAssetRoles.some(r=>r.value===raw.role)?raw.role:'original'}
}
export function cleanWorkspaceAssets(raw){
 if(!Array.isArray(raw))return []
 const seen=new Set(),out=[]
 for(const item of raw.slice(0,workspaceAssetLimit)){try{const a=cleanWorkspaceAsset(item);if(!seen.has(a.id)){seen.add(a.id);out.push(a)}}catch{}}
 return out
}
export function workspaceAssetSummary(assets){
 const result={photo:0,video:0,audio:0,project:0,document:0,bytes:0}
 for(const a of cleanWorkspaceAssets(assets)){result[a.kind]++;result.bytes+=a.bytes}
 return result
}
export function workspaceRequestPlan(plans,request){
 const id=workspaceRequestId(request?.id)
 if(!id)throw Error('Solicitud inválida.')
 return cleanWorkspacePlans(plans).find(p=>p.requestId===id)||null
}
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
 {id:'photo',label:'Photo Studio',description:'Recorta y ajusta fotografías propias',icon:'photo_camera'},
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
 return {id:raw.id,title,category,requestId:workspaceRequestId(raw.requestId),customerRef:workspaceRequestId(raw.customerRef),group:typeof raw.group==='string'?raw.group.trim().slice(0,60):'',stage:workspaceStages.some(s=>s.value===raw.stage)?raw.stage:'planning',assets:cleanWorkspaceAssets(raw.assets),notes:typeof raw.notes==='string'?raw.notes.trim().slice(0,600):'',steps:workspaceSteps.filter(s=>Array.isArray(raw.steps)&&raw.steps.includes(s.id)).map(s=>s.id),updatedAt:Number.isFinite(raw.updatedAt)&&raw.updatedAt>=0?raw.updatedAt:0}
}
export function cleanWorkspacePlans(raw){
 if(!Array.isArray(raw))return []
 const seen=new Set(),out=[]
 for(const row of raw.slice(0,workspaceLimit)){try{const p=cleanWorkspacePlan(row);if(!seen.has(p.id)){seen.add(p.id);out.push(p)}}catch{}}
 return out.sort((a,b)=>b.updatedAt-a.updatedAt)
}
export function workspaceProgress(plan){const p=cleanWorkspacePlan(plan);return {done:p.steps.length,total:workspaceSteps.length,percent:Math.round(p.steps.length/workspaceSteps.length*100),complete:p.steps.length===workspaceSteps.length}}
export function workspaceNextTool(plan){const p=cleanWorkspacePlan(plan),next=workspaceSteps.find(s=>!p.steps.includes(s.id))?.id;return next==='idea'||next==='materials'?'media':next==='edit'?'templates':next==='audio'?'audio':next==='cover'?'thumbnail':next==='review'?'project':'media'}

export function creativeHomeTools(query=''){
 const labels={media:'Editar video',montage:'Montaje múltiple',templates:'Plantillas de video',audio:'Música y voz',text:'Textos y subtítulos',color:'Filtros y efectos',layers:'Stickers y capas',photo:'Editar fotografía',thumbnail:'Miniaturas y portadas',brand:'Identidad visual',project:'Recuperar proyecto'}
 const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const q=normalize(query)
 return workspaceTools.map(t=>({...t,label:labels[t.id]||t.label})).filter(t=>normalize(t.label+' '+t.description+' '+t.id).includes(q)).sort((a,b)=>Number(normalize(b.label).includes(q))-Number(normalize(a.label).includes(q)))
}
export function recentCreativePlans(raw){return cleanWorkspacePlans(raw).slice(0,4)}
