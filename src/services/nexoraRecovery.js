// Bounded local project snapshots; never stores source media or credentials.
export const recoveryLimit=5
export const recoveryCharLimit=1200000
export function recoveryKey(userId){
 const id=String(userId??'')
 return /^[-a-zA-Z0-9]{1,80}$/.test(id)?'nexora:recovery:v1:'+id:null
}
export function sameRecoverySource(a,b){return !!a&&!!b&&a.name===b.name&&a.size===b.size&&Number.isFinite(a.duration)&&Number.isFinite(b.duration)&&Math.abs(a.duration-b.duration)<=.1}
export function cleanRecoveryEntry(raw,validate){
 if(!raw||typeof raw.id!=='string'||!/^[-a-zA-Z0-9]{1,80}$/.test(raw.id)||!Number.isFinite(raw.savedAt)||raw.savedAt<0||!['auto','version'].includes(raw.kind)||typeof validate!=='function')throw Error('Versión inválida.')
 const p=raw.project
 if(p?.format!=='sensaciones-video-lab-v1'||p.colorLab!=null)throw Error('Guarda los proyectos con LUT en un JSON editable, no en recuperación automática.')
 const s=validate(p),a=p.attachments||{}
 if(typeof p.source.name!=='string'||!p.source.name||p.source.name.length>255)throw Error('Nombre de origen inválido.')
 const attachment=v=>typeof v==='string'?v.slice(0,255):null
 return {id:raw.id,kind:raw.kind,savedAt:raw.savedAt,label:typeof raw.label==='string'?raw.label.trim().slice(0,80):'',project:{format:'sensaciones-video-lab-v1',source:{name:p.source.name,size:p.source.size,duration:p.source.duration},settings:s,attachments:{music:attachment(a.music),voice:attachment(a.voice),logo:attachment(a.logo),secondary:attachment(a.secondary)}}}
}
export function readRecoveryEntries(text,validate){
 if(!text)return []
 if(typeof text!=='string'||text.length>recoveryCharLimit)throw Error('El almacenamiento de recuperación supera el límite.')
 const list=JSON.parse(text)
 if(!Array.isArray(list)||list.length>recoveryLimit)throw Error('Historial local inválido.')
 const seen=new Set()
 return list.map(entry=>{const v=cleanRecoveryEntry(entry,validate);if(seen.has(v.id))throw Error('Versión duplicada.');seen.add(v.id);return v})
}
export function storeRecoveryEntry(entries,entry,validate){
 const next=cleanRecoveryEntry(entry,validate)
 // Replace only the automatic snapshot of the same original. Never evict a manual version.
 const rest=entries.filter(v=>v.id!==next.id&&!(next.kind==='auto'&&v.kind==='auto'&&sameRecoverySource(v.project.source,next.project.source)))
 const result=[next,...rest]
 if(result.length>recoveryLimit)throw Error('Máximo cinco sesiones o versiones. Descarga o elimina una versión antes de guardar otra.')
 const text=JSON.stringify(result)
 if(text.length>recoveryCharLimit)throw Error('El historial supera el límite local. Descarga el proyecto JSON o elimina una versión.')
 return {entries:result,text}
}
