import assert from 'node:assert/strict'
import {browseVisualEffects,cleanVisualEffectFavorites} from '../src/services/nexoraEffectFavorites.js'
import {photoBackupFileName,cleanPhotoBackup} from '../src/services/nexoraPhotoBackup.js'
import {photoSettings} from '../src/services/nexoraPhoto.js'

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
assert.throws(()=>photoBackupFileName('../fuera.png'),'No se deben aceptar rutas en nombres de archivo')
assert.throws(()=>photoBackupFileName('CON.txt'),'No se deben aceptar nombres reservados de Windows')

const project=cleanPhotoBackup({
 format:'nexora-photo-project-v1',
 source:{name:'foto.png',size:1024,type:'image/png',sha256:'a'.repeat(64)},
 settings:photoSettings(),
 stickers:[],
})
assert.equal(project.source.name,'foto.png')
assert.equal(project.format,'nexora-photo-project-v1')
console.log('Nexora media tools smoke: PASS')
