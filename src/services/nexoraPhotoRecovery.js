import {cleanPhotoBackup,readPhotoBackup,matchesPhotoSource,photoBackupLimit} from './nexoraPhotoBackup.js'
export function photoRecoveryKey(userId){
 const id=String(userId??'')
 return /^[-a-zA-Z0-9]{1,80}$/.test(id)?'nexora:photo-recovery:v1:'+id:null
}
export function encodePhotoRecovery(project){
 const clean=cleanPhotoBackup(project)
 if(clean.format!=='nexora-photo-project-v1')throw Error('La recuperación automática no admite LUT; guarda un proyecto editable.')
 const text=JSON.stringify(clean)
 if(text.length>photoBackupLimit)throw Error('Proyecto demasiado grande para guardar automáticamente.')
 return text
}
export function recoverPhotoProject(text,identity){
 if(!text)return null
 if(typeof text!=='string'||text.length>photoBackupLimit)throw Error('Copia local demasiado grande.')
 const project=readPhotoBackup(text)
 if(project.format!=='nexora-photo-project-v1')throw Error('Copia local con LUT no admitida.')
 return matchesPhotoSource(project.source,identity)?project:null
}
