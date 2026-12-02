import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {browseVisualEffects,cleanVisualEffectFavorites} from '../src/services/nexoraEffectFavorites.js'
import {photoBackupFileName,cleanPhotoBackup,photoSourceIdentity,matchesPhotoSource,savePhotoBackupFolder,readPhotoBackupFolder} from '../src/services/nexoraPhotoBackup.js'
import {photoSettings} from '../src/services/nexoraPhoto.js'
import {cleanMultiPhotoSettings} from '../src/services/nexoraMultiPhoto.js'
import {makeMultiPhotoBackup,saveMultiPhotoBackupFolder,readMultiPhotoBackupFolder} from '../src/services/nexoraMultiPhotoBackup.js'

const clean=cleanVisualEffectFavorites(['grain','grain','unknown',7,'paper'])
assert.deepEqual(clean,['grain','paper'],'Los favoritos deben ser válidos y únicos')
assert.deepEqual(cleanVisualEffectFavorites(null),[],'Una lista inválida debe convertirse en una lista vacía')

const photoEffects=browseVisualEffects('all',true,[])
assert.ok(photoEffects.length>0,'Debe haber texturas para fotografía')
assert.ok(photoEffects.every(effect=>effect.texture),'El editor de fotos solo debe mostrar texturas estáticas')
const favorites=browseVisualEffects('favorites',false,['grain','vhs','unknown'])
assert.deepEqual(favorites.map(effect=>effect.id),['grain','vhs'],'El filtro de favoritos debe respetar el catálogo')
const photoFavorites=browseVisualEffects('favorites',true,['grain','vhs','paper'])
assert.deepEqual(photoFavorites.map(effect=>effect.id),['grain','paper'],'Los favoritos de foto deben excluir efectos no estáticos')

assert.equal(photoBackupFileName('foto-original.png'),'foto-original.png')
assert.throws(()=>photoBackupFileName('../fuera.png'),/Nombre de archivo/)
assert.throws(()=>photoBackupFileName('CON.txt'),/Nombre de archivo/)

const project=cleanPhotoBackup({
 format:'nexora-photo-project-v1',
 source:{name:'foto.png',size:1024,type:'image/png',sha256:'a'.repeat(64)},
 settings:photoSettings(),
 stickers:[],
})
assert.equal(project.source.name,'foto.png')
assert.equal(project.format,'nexora-photo-project-v1')

class MemoryFileHandle{
 constructor(name){this.name=name;this.data=null}
 async createWritable(){
  let pending=null
  return {write:async data=>{pending=data},close:async()=>{this.data=pending},abort:async()=>{pending=null}}
 }
 async getFile(){
  if(!this.data)throw Error('Archivo inexistente: '+this.name)
  return new File([this.data],this.name,{type:this.data.type||''})
 }
}
class MemoryDirectory{
 constructor(){this.files=new Map();this.directories=new Map()}
 async getFileHandle(name,{create=false}={}){
  if(!this.files.has(name)){if(!create)throw Error('Archivo inexistente: '+name);this.files.set(name,new MemoryFileHandle(name))}
  return this.files.get(name)
 }
 async getDirectoryHandle(name,{create=false}={}){
  if(!this.directories.has(name)){if(!create)throw Error('Carpeta inexistente: '+name);this.directories.set(name,new MemoryDirectory())}
  return this.directories.get(name)
 }
}
const original=new File([new Uint8Array([1,2,3,4])],'foto-original.png',{type:'image/png'})
const identity=await photoSourceIdentity(original)
const verifiedProject=cleanPhotoBackup({
 format:'nexora-photo-project-v1',
 source:identity,
 settings:photoSettings({look:'cinema'}),
 stickers:[],
})
const output=new Blob([new Uint8Array([9,8,7])],{type:'image/png'})
const folder=new MemoryDirectory()
const saved=await savePhotoBackupFolder(folder,original,verifiedProject,output)
const restored=await readPhotoBackupFolder(folder)
assert.equal(saved.outputName,'foto-editada.png')
assert.ok(matchesPhotoSource(verifiedProject.source,await photoSourceIdentity(restored.sourceFile)),'La restauración debe verificar el original por SHA-256')
assert.equal(restored.editedFile.type,'image/png')
assert.equal(restored.editedFile.size,3)


const multiFiles=[
 new File([new Uint8Array([1,3,5,7])],'foto-antes.png',{type:'image/png'}),
 new File([new Uint8Array([2,4,6,8])],'foto-despues.png',{type:'image/png'}),
]
const multiSettings=cleanMultiPhotoSettings({template:'before-after',before:'ANTES',after:'DESPUES',split:.55})
const multiProject=await makeMultiPhotoBackup(multiFiles,multiSettings,2048)
const multiFolder=new MemoryDirectory()
const multiOutput=new Blob([new Uint8Array([1,2,3,4])],{type:'image/png'})
const multiSaved=await saveMultiPhotoBackupFolder(multiFolder,multiFiles,multiProject,multiOutput)
const multiRestored=await readMultiPhotoBackupFolder(multiFolder)
assert.equal(multiSaved.photos,2)
assert.deepEqual(multiRestored.files.map(file=>file.name),['foto-antes.png','foto-despues.png'])
assert.equal(multiRestored.project.settings.split,.55)
assert.equal(multiRestored.editedFile.size,4)


const studioPage=await readFile(new URL('../src/pages/SensacionesStudioPage.vue',import.meta.url),'utf8')
assert.match(studioPage,/label="Eliminar"/,'La biblioteca debe ofrecer eliminación por elemento')
assert.match(studioPage,/type="password"/,'La confirmación debe pedir contraseña')
assert.match(studioPage,/autocomplete="current-password"/,'El campo debe usar la contraseña actual')
assert.match(studioPage,/current_password:deletePassword\.value/,'La contraseña debe enviarse al endpoint protegido')
assert.match(studioPage,/api\.delete\('\/sensaciones\/studio\/media\//,'La biblioteca debe llamar al endpoint DELETE')
assert.match(studioPage,/deletePassword\.value='';deleteBusy\.value=false/,'La contraseña debe limpiarse al terminar')
assert.match(studioPage,/Papelera de reciclaje/,'El estudio debe mostrar la papelera de reciclaje')
assert.match(studioPage,/api\.get\('\/sensaciones\/studio\/trash'/,'La papelera debe consultar los elementos eliminados')
assert.match(studioPage,/api\.post\('\/sensaciones\/studio\/trash\/'\+item\.id\+'\/restore'/,'La papelera debe permitir restaurar contenido')
assert.match(studioPage,/api\.delete\('\/sensaciones\/studio\/trash'/,'Vaciar la papelera debe usar el endpoint protegido')
assert.match(studioPage,/current_password:emptyTrashPassword\.value/,'Vaciar la papelera debe exigir la contraseña actual')
assert.match(studioPage,/durante 7 días/,'La interfaz debe explicar el plazo de recuperación')
assert.match(studioPage,/item\.deleted_by_name/,'La papelera debe identificar quién eliminó cada contenido')
assert.match(studioPage,/Historial de actividad/,'El estudio debe ofrecer el historial de actividad')
assert.match(studioPage,/studio\/activity/,'El historial debe consultar el endpoint protegido')
assert.match(studioPage,/activityItems/,'El historial debe mostrar las operaciones registradas')
assert.match(studioPage,/activityAction/,'El historial debe permitir filtrar por tipo de actividad')
assert.match(studioPage,/activityFrom/,'El historial debe permitir filtrar por fecha')
assert.match(studioPage,/Centro de seguridad/,'Nexora debe mostrar el centro de seguridad')
assert.match(studioPage,/api\.get/,'El centro de seguridad debe consultar el resumen privado')
assert.match(studioPage,/studio\/security\/sessions/,'El centro de seguridad debe consultar las sesiones de dispositivos')
assert.match(studioPage,/current_password:securityRevokePassword/,'La revocación debe volver a confirmar la contraseña')
assert.match(studioPage,/Exportar para Excel/,'El centro de seguridad debe ofrecer exportación compatible con Excel')
assert.match(studioPage,/printSecurityReport/,'El centro de seguridad debe permitir imprimir o guardar como PDF')
assert.match(studioPage,/securityOverview\.summary/,'El panel debe mostrar indicadores de seguridad')
assert.match(studioPage,/securityOverview.admin_alerts/,'El panel debe destacar cambios administrativos importantes')

const securityNotifications=await readFile(new URL('../src/components/NexoraSecurityNotifications.vue',import.meta.url),'utf8')
assert.ok(studioPage.includes('NexoraSecurityNotifications'),'La bandeja debe estar integrada en Nexora')
assert.ok(studioPage.includes('securityUnread'),'El menú debe mostrar avisos pendientes')
assert.ok(securityNotifications.includes('/sensaciones/studio/security/notifications'),'La bandeja debe leer eventos privados')
assert.ok(securityNotifications.includes('/sensaciones/studio/security/web-sessions'),'La bandeja debe consultar sesiones web')
assert.ok(securityNotifications.includes('current_password:password.value,codigo_secreto:secret.value'),'La revocación web debe requerir ambas confirmaciones')
assert.ok(securityNotifications.includes("password.value='';secret.value='';working.value=false"),'Las credenciales deben limpiarse después de cada intento')

const twoFactor=await readFile(new URL('../src/components/NexoraTwoFactor.vue',import.meta.url),'utf8')
const loginPage=await readFile(new URL('../src/pages/LoginPage.vue',import.meta.url),'utf8')
assert.ok(studioPage.includes('NexoraTwoFactor'),'El estudio debe integrar 2FA')
assert.ok(twoFactor.includes('enrollment_available'),'La activación debe respetar la disponibilidad del servidor')
assert.ok(twoFactor.includes('recovery_codes'),'El usuario debe recibir los códigos de recuperación')
assert.ok(loginPage.includes('requires_two_factor')&&loginPage.includes('form.two_factor_code'),'El login debe resolver el desafío 2FA')

const protectionPrefs=await readFile(new URL('../src/components/NexoraProtectionPreferences.vue',import.meta.url),'utf8')
const backupCenter=await readFile(new URL('../src/components/NexoraBackupCenter.vue',import.meta.url),'utf8')
const videoWorkspace=await readFile(new URL('../src/components/SensacionesVideoEditor.vue',import.meta.url),'utf8')
assert.ok(studioPage.includes('NexoraProtectionPreferences')&&studioPage.includes('NexoraBackupCenter'),'Integración de preferencias y respaldos')
assert.ok(protectionPrefs.includes('two_factor_code:factorCode.value')&&protectionPrefs.includes('codigo_secreto:adminCode.value'),'Confirmación de cambios de seguridad')
assert.ok(backupCenter.includes('/sensaciones/studio/backups')&&backupCenter.includes('No se permite restaurar'),'Consulta de respaldos sin restauración directa')
assert.ok(securityNotifications.includes('props.active?60000:180000')&&securityNotifications.includes('visibilitychange'),'Sondeo adaptativo de avisos')
assert.ok(videoWorkspace.includes('Activar atajos de edición')&&videoWorkspace.includes('e.shiftKey?5:1'),'Atajos de reproducción y navegación')
assert.ok(studioPage.includes("String(activitySearch.value??'').trim()")&&studioPage.includes("String(securitySessionSearch.value??'').trim()"),'Filtros admiten valores nulos')

console.log('Nexora media tools smoke: PASS')
