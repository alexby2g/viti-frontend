import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('Nexora public pages retain legacy URL contracts and admin route guards',()=>{
  const router=read('src/router/index.js')
  for(const path of ['/sensaciones/portafolio','/sensaciones/fotografias','/sensaciones/servicios','/sensaciones/comunidad','/sensaciones/antes-despues','/sensaciones/studio','/sensaciones/studio/marca','/sensaciones/studio/colecciones'])assert.ok(router.includes("'"+path+"'"),path)
  assert.match(router,/name:'sensaciones-studio'[^}]+meta:\{requiresAuth:true,superAdminOnly:true,adminOnly:true\}/)
  assert.match(router,/to\.meta\.superAdminOnly\s*&&\s*auth\.user\?\.rol\s*!==\s*'superadmin'/)
  assert.match(router,/offlinePreview && !to\.meta\.sensacionesPublic/)
  const legacy=read('src/router/routes.js')
  for(const path of ['panel','usuarios','empresas','trabajos','mi-cuenta'])assert.ok(legacy.includes("'"+path+"'"),path)
})
test('all Nexora components are connected to the studio or community',()=>{
  const studio=read('src/pages/SensacionesStudioPage.vue')
  const community=read('src/components/SensacionesCommunity.vue')
  const admin=read('src/components/NexoraCreatorAdmin.vue')
  for(const [parent,name] of [[studio,'NexoraBatchUpload'],[studio,'NexoraCommunityModeration'],[studio,'NexoraCreatorAdmin'],[studio,'NexoraControlCenter'],[community,'NexoraCreatorDirectory'],[community,'NexoraCreatorAccess'],[admin,'NexoraCreatorInvitation']]){
    assert.ok(parent.includes('<'+name),name)
    assert.ok(existsSync(new URL('../src/components/'+name+'.vue',import.meta.url)),name)
  }
})
test('new logo assets are present and no default slogan is rendered',()=>{
  const logo=read('public/nexora-logo.svg')
  assert.match(logo,/<title>Nexora Studio<\/title>/)
  assert.doesNotMatch(logo,/Creatividad sin límites/i)
  assert.match(read('src/pages/LoginPage.vue'),/Bienvenido a Nexora Studio/)
  assert.match(read('src/services/nexoraBrand.js'),/NEXORA_HEADLINE=NEXORA_NAME/)
})

test('client portal includes private project material and professional navigation',()=>{
  const portal=read('src/pages/NexoraCustomerPage.vue');const admin=read('src/components/NexoraCustomerAdmin.vue');const header=read('src/components/SensacionesPublicHeader.vue');assert.match(portal,/<h1>Portal de clientes<\/h1>/);assert.ok(portal.includes('<NexoraCustomerAttachments'));assert.ok(admin.includes('<NexoraCustomerAttachments'));assert.match(header,/label="Portal de clientes"/);assert.ok(existsSync(new URL('../src/components/NexoraCustomerAttachments.vue',import.meta.url)))
})

test('first client dashboard opens the request form only once and guides material submission',()=>{const portal=read('src/pages/NexoraCustomerPage.vue');assert.match(portal,/if\(initialDashboard\)\{initialDashboard=false;if\(page\.value===1&&!threads\.value\.length&&canRequest\.value\)newThread\.value=true\}/);assert.ok(portal.includes('PASO 1 DE 2'));assert.ok(portal.includes('Material del proyecto'));assert.ok(portal.includes('await open(data.id)'))})

test('customer attachment picker honors the backend size limit and transfer timeout',()=>{const page=read('src/pages/NexoraCustomerPage.vue'),picker=read('src/components/NexoraCustomerAttachments.vue'),service=read('src/services/nexoraCustomers.js');assert.ok(page.includes(':max-bytes="attachmentMaxBytes"'));assert.ok(page.includes('attachmentMaxBytes.value=data.attachment_max_bytes'));assert.ok(picker.includes(':max-file-size="fileLimit"'));assert.ok(picker.includes('timeout:600000'));assert.ok(service.includes('Math.min(value,104857600)'))})
