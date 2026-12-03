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
  const portal=read('src/pages/NexoraCustomerPage.vue');const admin=read('src/components/NexoraCustomerAdmin.vue');const header=read('src/components/SensacionesPublicHeader.vue');assert.match(portal,/<h1(?:\s[^>]*)?>Portal de clientes<\/h1>/);assert.ok(portal.includes('<NexoraCustomerAttachments'));assert.ok(admin.includes('<NexoraCustomerAttachments'));assert.match(header,/label="Portal de clientes"/);assert.ok(existsSync(new URL('../src/components/NexoraCustomerAttachments.vue',import.meta.url)))
})

test('first client dashboard opens the request form only once and guides material submission',()=>{const portal=read('src/pages/NexoraCustomerPage.vue');assert.match(portal,/if\(initialDashboard\)\{initialDashboard=false;if\(page\.value===1&&!threads\.value\.length&&canRequest\.value\)newThread\.value=true\}/);assert.ok(portal.includes('PASO 1 DE 2'));assert.ok(portal.includes('Material del proyecto'));assert.ok(portal.includes('await open(data.id)'))})

test('customer attachment picker honors the backend size limit and transfer timeout',()=>{const page=read('src/pages/NexoraCustomerPage.vue'),picker=read('src/components/NexoraCustomerAttachments.vue'),service=read('src/services/nexoraCustomers.js');assert.ok(page.includes(':max-bytes="attachmentMaxBytes"'));assert.ok(page.includes('attachmentMaxBytes.value=data.attachment_max_bytes'));assert.ok(picker.includes(':max-file-size="fileLimit"'));assert.ok(picker.includes('timeout:600000'));assert.ok(service.includes('Math.min(value,104857600)'))})


test('Nexora install manifest is same-origin and preserves public start and private route guards',()=>{
  const manifest=JSON.parse(read('public/nexora.webmanifest'))
  assert.equal(manifest.name,'Nexora Studio')
  assert.equal(manifest.start_url,'/')
  assert.equal(manifest.display,'standalone')
  for(const icon of manifest.icons)assert.ok(existsSync(new URL('../public'+icon.src,import.meta.url)))
  assert.ok(read('index.html').includes('href="/nexora.webmanifest"'))
  assert.ok(read('src/boot/offline.js').includes('initNexoraInstall()'))
  assert.ok(read('src/pages/SensacionesStudioPage.vue').includes('<NexoraInstallButton'))
  assert.ok(read('src/components/SensacionesPublicHeader.vue').includes('<NexoraInstallButton'))
})
test('Nexora service worker excludes API, private media and signed requests from cache',async()=>{
  const {runInNewContext}=await import('node:vm')
  const handlers={}
  runInNewContext(read('public/sw.js'),{self:{location:{origin:'https://example.test'},addEventListener:(name,fn)=>{handlers[name]=fn}},URL})
  const intercepted=(path,options={})=>{
    let result=false
    handlers.fetch({request:{method:options.method||'GET',url:'https://example.test'+path,mode:options.mode||'cors',headers:{has:()=>!!options.authorization}},respondWith:promise=>{result=true;promise.catch(()=>{})}})
    return result
  }
  for(const path of ['/api/v1/auth/me','/storage/private/video.mp4','/sanctum/csrf-cookie','/uploads/private.jpg','/assets/video.mp4','/assets/chunk.js?token=abc'])assert.equal(intercepted(path),false,path)
  assert.equal(intercepted('/assets/chunk.js',{authorization:true}),false)
  assert.equal(intercepted('/assets/chunk.js',{method:'POST'}),false)
  assert.equal(intercepted('/api/v1/auth/me',{mode:'navigate'}),false)
  assert.equal(intercepted('/assets/chunk.js'),true)
  assert.ok(read('public/sw.js').includes("cache.match('/nexora-offline.html')"))
})
test('timeline offers touch scrubbing and accessible keyboard positioning without bypassing export guard',()=>{
  const editor=read('src/components/SensacionesVideoEditor.vue')
  for(const token of ['startTimelineScrub','moveTimelineScrub','endTimelineScrub','stepTimeline','role="slider"','touch-action:pan-y','working.value||voiceActive.value'])assert.ok(editor.includes(token),token)
})

test('Nexora comic identity uses vector lettering and isolates the creative palette',async()=>{
 const {NEXORA_PALETTE,publicBrandSettings,nexoraDraft}=await import('../src/services/nexoraBrand.js')
 assert.equal(NEXORA_PALETTE.primary,'#16D3D6')
 assert.equal(NEXORA_PALETTE.secondary,'#F4C61D')
 const old={brand:'Nexora Studio',primary:'#FF7800',secondary:'#FFB800',logo_url:'/custom-logo.png',intro_id:8}
 assert.equal(publicBrandSettings(old).primary,NEXORA_PALETTE.primary)
 assert.equal(publicBrandSettings(old).logo_url,old.logo_url)
 assert.equal(publicBrandSettings(old).intro_id,8)
 assert.equal(old.primary,'#FF7800')
 assert.equal(publicBrandSettings({...old,primary:'#123456'}).primary,'#123456')
 assert.equal(nexoraDraft({}).primary,NEXORA_PALETTE.primary)
 for(const file of ['nexora-logo.svg','nexora-brand.svg','nexora-favicon.svg','nexora-icon-192.svg','nexora-icon-512.svg']){
  const svg=read('public/'+file);for(const color of ['#16D3D6','#F4C61D','#FF2B6A','#101014'])assert.ok(svg.includes(color),file+' '+color)
  assert.doesNotMatch(svg,/<script|<foreignObject|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i)
 }
 const css=read('src/css/nexora-comic.scss')
 assert.match(css,/\.nexora-comic/)
 assert.doesNotMatch(css,/:root|\.viti-page|\.viti-drawer/)
 assert.match(css,/-webkit-text-stroke/)
 assert.ok(read('src/pages/SensacionesLandingPage.vue').includes('nx-wordmark'))
 assert.ok(read('src/pages/SensacionesStudioPage.vue').includes('nexora-comic'))
})

test('mobile project shortcut always reveals tools and dismisses actions even when already selected',async()=>{
 const {runInNewContext}=await import('node:vm')
 const editor=read('src/components/SensacionesVideoEditor.vue')
 const handler=editor.match(/label="Proyecto"[^>]*@click="([^"]+)"/)?.[1]
 assert.ok(handler,'Project shortcut handler missing')
 for(const mode of ['balanced','preview','tools']){
  const state={activeTool:'project',mobileActionsOpen:true,mobileView:mode}
  runInNewContext(handler,state)
  assert.equal(state.activeTool,'project')
  assert.equal(state.mobileActionsOpen,false)
  assert.equal(state.mobileView,'tools')
 }
})

const cubeRows=Array.from({length:8},(_,i)=>[i&1,(i>>1)&1,(i>>2)&1])
const cubeText=(rows=cubeRows,header='')=>'LUT_3D_SIZE 2\n'+header+rows.map(row=>row.join(' ')).join('\n')
test('cube LUT parses RGB order, comments, titles and interpolates identity',async()=>{
 const {parseCubeLut,sampleCubeLut}=await import('../src/services/nexoraCubeLut.js')
 const lut=parseCubeLut('\uFEFF# test\r\nTITLE "Natural #1" # comment\r\n'+cubeText())
 assert.equal(lut.title,'Natural #1')
 assert.equal(lut.size,2)
 for(const point of [[0,0,0],[1,0,0],[0,1,0],[0,0,1],[1,1,1],[.2,.4,.7]]){
  const rgb=sampleCubeLut(lut,...point)
  rgb.forEach((v,i)=>assert.ok(Math.abs(v-point[i])<1e-6))
 }
})
test('cube LUT honors input domain and clamps coordinates',async()=>{
 const {parseCubeLut,sampleCubeLut}=await import('../src/services/nexoraCubeLut.js')
 const lut=parseCubeLut(cubeText(cubeRows,'DOMAIN_MIN -1 -2 0\nDOMAIN_MAX 1 2 2\n'))
 assert.deepEqual([...sampleCubeLut(lut,0,0,1)],[.5,.5,.5])
 assert.deepEqual([...sampleCubeLut(lut,-3,3,4)],[0,1,1])
})
test('cube LUT blends transformed RGB at adjustable intensity without changing alpha',async()=>{
 const {parseCubeLut,applyCubeLut}=await import('../src/services/nexoraCubeLut.js')
 const lut=parseCubeLut(cubeText(cubeRows.map(rgb=>rgb.map(v=>1-v))))
 const original=[40,80,100,200,10,20,30,0]
 assert.deepEqual([...applyCubeLut(new Uint8ClampedArray(original),lut,0)],original)
 assert.deepEqual([...applyCubeLut(new Uint8ClampedArray(original),lut,1)],[215,175,155,200,10,20,30,0])
 const half=applyCubeLut(new Uint8ClampedArray(original),lut,.5)
 assert.ok(half.slice(0,3).every(v=>v===127||v===128))
 assert.equal(half[3],200)
})
test('cube LUT rejects malformed, oversized, nonfinite, duplicate and unsupported input',async()=>{
 const {parseCubeLut,maxLutTextLength}=await import('../src/services/nexoraCubeLut.js')
 for(const bad of ['', 'LUT_1D_SIZE 2','LUT_3D_SIZE 66','LUT_3D_SIZE 1','LUT_3D_SIZE 2.5',cubeText(cubeRows.slice(1)),cubeText([...cubeRows,[1,1,1]]),cubeText(cubeRows,'LUT_3D_SIZE 2\n'),cubeText(cubeRows,'DOMAIN_MIN 1 0 0\n'),cubeText([[NaN,0,0],...cubeRows.slice(1)]),cubeText([[1e100,0,0],...cubeRows.slice(1)]),cubeText()+'\nDOMAIN_MAX 1 1 1',' '.repeat(maxLutTextLength+1)])assert.throws(()=>parseCubeLut(bad))
})
