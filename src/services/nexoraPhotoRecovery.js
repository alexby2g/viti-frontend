import {cleanPhotoBackup,readPhotoBackup,matchesPhotoSource,photoBackupLimit} from './nexoraPhotoBackup.js'
export function photoRecoveryKey(userId){
 const id=String(userId??'')
 return /^[-a-zA-Z0-9]{1,80}$/.test(id)?'nexora:photo-recovery:v1:'+id:null
}
export function encodePhotoRecovery(project){
 const text=JSON.stringify(cleanPhotoBackup(project))
 if(text.length>photoBackupLimit)throw Error('Proyecto demasiado grande para guardar automáticamente.')
 return text
}
export function recoverPhotoProject(text,identity){
 if(!text)return null
 const project=readPhotoBackup(text)
 return matchesPhotoSource(project.source,identity)?project:null
}
