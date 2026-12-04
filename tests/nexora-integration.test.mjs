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

test('photo LUT projects round-trip exact filter text and intensity and keep legacy projects compatible',async()=>{
 const {serializePhotoBackup,readPhotoBackup,matchesPhotoSource}=await import('../src/services/nexoraPhotoBackup.js')
 const {parseCubeLut,applyCubeLut}=await import('../src/services/nexoraCubeLut.js')
 const source={name:'photo.png',size:100,type:'image/png',sha256:'a'.repeat(64)}
 const old={format:'nexora-photo-project-v1',source,settings:{brightness:1.1},stickers:[]}
 assert.equal(readPhotoBackup(serializePhotoBackup(old)).format,old.format)
 const colorLab={name:'cine.cube',text:'# original profile\n'+cubeText(cubeRows.map(rgb=>rgb.map(v=>1-v))),intensity:37}
 const project={...old,format:'nexora-photo-project-v2',colorLab}
 const restored=readPhotoBackup(serializePhotoBackup(project))
 assert.deepEqual(restored.colorLab,colorLab)
 assert.equal(restored.settings.brightness,1.1)
 assert.equal(matchesPhotoSource(restored.source,{...source,sha256:'b'.repeat(64)}),false)
 const pixels=new Uint8ClampedArray([10,80,150,255])
 const grade=p=>[...applyCubeLut(pixels.slice(),parseCubeLut(p.colorLab.text),p.colorLab.intensity/100)]
 assert.deepEqual(grade(restored),grade(project))
})
test('photo LUT projects reject malformed profiles and incompatible versions without silently losing settings',async()=>{
 const {serializePhotoBackup,readPhotoBackup,photoBackupLimit,photoProjectLimit}=await import('../src/services/nexoraPhotoBackup.js')
 const {encodePhotoRecovery,recoverPhotoProject}=await import('../src/services/nexoraPhotoRecovery.js')
 const source={name:'photo.png',size:100,type:'image/png',sha256:'a'.repeat(64)}
 const colorLab={name:'profile.cube',text:cubeText(),intensity:0}
 const p={format:'nexora-photo-project-v2',source,settings:{},stickers:[],colorLab}
 for(const bad of [{...p,format:'nexora-photo-project-v1'},{...p,colorLab:null},{...p,colorLab:{...colorLab,intensity:101}},{...p,colorLab:{...colorLab,intensity:NaN}},{...p,colorLab:{...colorLab,text:'LUT_1D_SIZE 2'}},{...p,colorLab:{...colorLab,name:'bad.txt'}}])assert.throws(()=>serializePhotoBackup(bad))
 const large={...p,colorLab:{...colorLab,text:'#'+'x'.repeat(photoBackupLimit)+'\n'+cubeText()}}
 const saved=serializePhotoBackup(large)
 assert.ok(saved.length>photoBackupLimit)
 assert.equal(readPhotoBackup(saved).colorLab.text,large.colorLab.text)
 assert.throws(()=>readPhotoBackup(' '.repeat(photoProjectLimit+1)))
 assert.throws(()=>encodePhotoRecovery(p))
 assert.throws(()=>recoverPhotoProject(serializePhotoBackup(p),source))
})
test('full photo folder backup restores original, export and LUT together',async()=>{
 const {photoSourceIdentity,savePhotoBackupFolder,readPhotoBackupFolder}=await import('../src/services/nexoraPhotoBackup.js')
 const sourceFile=new File([new Uint8Array([1,2,3,4])],'original.png',{type:'image/png'})
 const output=new Blob([new Uint8Array([5,6,7])],{type:'image/png'})
 function folder(){
  const dirs=new Map(),files=new Map()
  return {async getDirectoryHandle(name,{create=false}={}){if(!dirs.has(name)){if(!create)throw Error('missing directory');dirs.set(name,folder())}return dirs.get(name)},async getFileHandle(name,{create=false}={}){if(!create&&!files.has(name))throw Error('missing file');return {async createWritable(){let data;return {async write(blob){data=blob},async close(){files.set(name,new File([data],name,{type:data.type}))},async abort(){}}},async getFile(){if(!files.has(name))throw Error('missing file');return files.get(name)}}}}
 }
 const source=await photoSourceIdentity(sourceFile)
 const project={format:'nexora-photo-project-v2',source,settings:{},stickers:[],colorLab:{name:'look.cube',text:cubeText(),intensity:62}}
 const root=folder(),written=[]
 await savePhotoBackupFolder(root,sourceFile,project,output,{onSaved:name=>written.push(name)})
 assert.equal(written.at(-1),'proyecto.json')
 const result=await readPhotoBackupFolder(root)
 assert.deepEqual(result.project.colorLab,project.colorLab)
 assert.deepEqual(await photoSourceIdentity(result.sourceFile),source)
 assert.deepEqual([...new Uint8Array(await result.editedFile.arrayBuffer())],[5,6,7])
})


test('video LUT project roundtrip validates version and preserves intensity',async()=>{
 const {prepareVideoLut,readVideoLutProject}=await import('../src/services/nexoraCubeLut.js')
 const raw={name:'cine.cube',text:cubeText(),intensity:41}
 const restored=readVideoLutProject(JSON.parse(JSON.stringify({format:'sensaciones-video-lab-v2',colorLab:raw})))
 assert.equal(restored.intensity,41);assert.equal(restored.text,raw.text);assert.equal(restored.lut.size,2)
 assert.equal(readVideoLutProject({format:'sensaciones-video-lab-v1'}),null)
 assert.throws(()=>readVideoLutProject({format:'sensaciones-video-lab-v1',colorLab:raw}))
 assert.throws(()=>readVideoLutProject({format:'sensaciones-video-lab-v2'}))
 assert.throws(()=>prepareVideoLut({...raw,intensity:101}))
})


test('Nexora playback uses only server-advertised renditions and preserves player state',async()=>{
 const {playbackQualities,playbackSource,playbackQualityLabel,capturePlaybackState,restorePlaybackState}=await import('../src/services/nexoraPlaybackQuality.js')
 const src='https://api.example.test/api/v1/sensaciones/media/42/file'
 assert.deepEqual(playbackQualities([1080,360,360,2160,'480',720]),[360,720,1080])
 assert.deepEqual(playbackQualities(null),[])
 assert.equal(playbackSource(src,'original',[]),src)
 assert.equal(playbackSource(src,360,[360]),src+'?quality=360')
 assert.throws(()=>playbackSource(src,1080,[360]))
 assert.throws(()=>playbackSource('https://other.example.test/video.mp4',360,[360]))
 assert.equal(playbackQualityLabel(720),'720p HD')
 const state=capturePlaybackState({currentTime:16,paused:false,ended:false,volume:.4,muted:false,playbackRate:1.5})
 const v={duration:60}
 restorePlaybackState(v,state)
 assert.equal(v.currentTime,16);assert.equal(v.volume,.4);assert.equal(v.playbackRate,1.5);assert.equal(state.playing,true)
 const player=read('src/components/SensacionesPlayer.vue')
 assert.ok(player.includes('Configuración de calidad y velocidad'))
 assert.ok(player.includes('availableQualities'))
 assert.ok(player.includes('Se recuperó la anterior'))
})


test('Media Finder uses approved public license metadata and direct HTTPS sources',async()=>{
 const {commonsQuery,parseCommonsResults,safeMediaLink,mediaFormat,mediaFilename}=await import('../src/services/nexoraMediaFinder.js')
 const q=new URL(commonsQuery('nature & water','video',40))
 assert.equal(q.hostname,'commons.wikimedia.org');assert.equal(q.searchParams.get('gsroffset'),'40');assert.equal(q.searchParams.get('gsrsearch'),'filetype:video nature & water')
 const entry={pageid:1,title:'File:Demo.webm',imageinfo:[{url:'https://upload.wikimedia.org/wikipedia/commons/demo.webm',descriptionurl:'https://commons.wikimedia.org/wiki/File:Demo.webm',mime:'video/webm',size:200,extmetadata:{LicenseShortName:{value:'CC BY-SA 4.0'}}}]}
 const restricted={...entry,pageid:2,imageinfo:[{...entry.imageinfo[0],extmetadata:{LicenseShortName:{value:'All rights reserved'}}}]}
 assert.deepEqual(parseCommonsResults({query:{pages:[entry,restricted]},continue:{gsroffset:20}},'video').items.map(x=>x.id),[1])
 for(const url of ['http://example.org/a.mp4','https://localhost/a.mp4','https://127.0.0.1/a.mp4','https://user@example.org/a.mp4','javascript:alert(1)'])assert.throws(()=>safeMediaLink(url))
 assert.equal(mediaFormat('audio/mpeg'),'mp3');assert.equal(mediaFormat('video/mp4'),'mp4');assert.equal(mediaFormat('text/html'),null)
 assert.equal(mediaFilename('a/b.mp4'),'a_b.mp4')
 assert.ok(read('src/pages/SensacionesStudioPage.vue').includes('<NexoraMediaFinder'))
 assert.ok(read('src/components/NexoraMediaFinder.vue').includes("outputFormat:'mp4'"))
})


test('Media Finder adds Openverse and downloads originals with streaming rather than buffering',async t=>{
 const {openverseQuery,parseOpenverseResults,directMediaName,streamMediaToDisk}=await import('../src/services/nexoraMediaFinder.js')
 const q=new URL(openverseQuery('rain sounds',2))
 assert.equal(q.hostname,'api.openverse.org');assert.equal(q.searchParams.get('license'),'cc0,pdm,by,by-sa');assert.equal(q.searchParams.get('page'),'2')
 const item={id:'audio1',title:'Rain',creator:'Artist',license:'by',license_version:'4.0',url:'https://media.example.org/rain.mp3',foreign_landing_url:'https://example.org/rain',filetype:'mp3'}
 assert.deepEqual(parseOpenverseResults({page:1,page_count:2,results:[item,{...item,id:'bad',license:'by-nc'}]}).items.map(i=>i.id),['audio1'])
 assert.equal(directMediaName(item.url),'rain.mp3')
 const written=[]
 t.mock.method(globalThis,'fetch',async()=>new Response(new Uint8Array([1,2,3,4]),{headers:{'content-type':'audio/mpeg','content-length':'4'}}))
 const handle={async createWritable(){return new WritableStream({write(chunk){written.push(...chunk)}})}}
 assert.equal(await streamMediaToDisk(item.url,handle),4)
 assert.deepEqual(written,[1,2,3,4])
 await assert.rejects(()=>streamMediaToDisk('https://media.example.org/rain.mp4',handle),/formato/i)
})
test('pinned local MP3 encoder produces MPEG audio frames at all advertised bitrates',async()=>{
 const {Mp3Encoder}=await import('@breezystack/lamejs')
 for(const rate of [128,192,256,320]){
  const enc=new Mp3Encoder(1,44100,rate),pcm=Int16Array.from({length:1152},(_,i)=>Math.round(Math.sin(i*440*2*Math.PI/44100)*12000))
  const chunks=[]
  for(let i=0;i<10;i++)chunks.push(...enc.encodeBuffer(pcm))
  chunks.push(...enc.flush())
  const bytes=Uint8Array.from(chunks)
  assert.ok(bytes.length>1000);assert.equal(bytes[0],255);assert.equal(bytes[1]&0xe0,0xe0)
 }
})


test('media download history is account-scoped, bounded and never retains links or tokens',async()=>{
 const {readMediaHistory,addMediaHistory,clearMediaHistory,mediaHistoryKey}=await import('../src/services/nexoraMediaHistory.js')
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
 const entry={name:'tone.mp3',kind:'mp3',state:'requested',bytes:25000,at:123,detail:'192 kbps',url:'https://example.org/private?token=secret',token:'secret'}
 assert.equal(addMediaHistory(storage,1,entry),true)
 assert.equal(readMediaHistory(storage,2).length,0)
 assert.deepEqual(readMediaHistory(storage,1),[{name:'tone.mp3',kind:'mp3',state:'requested',bytes:25000,at:123,detail:'192 kbps'}])
 assert.equal(JSON.stringify([...map.values()]).includes('secret'),false)
 for(let i=0;i<110;i++)assert.equal(addMediaHistory(storage,1,{...entry,at:124+i}),true)
 assert.equal(readMediaHistory(storage,1).length,100)
 assert.equal(addMediaHistory(storage,2,{...entry,state:'saved'}),true)
 assert.equal(clearMediaHistory(storage,1),true)
 assert.equal(readMediaHistory(storage,1).length,0);assert.equal(readMediaHistory(storage,2).length,1)
 assert.equal(mediaHistoryKey(undefined),null);assert.equal(addMediaHistory(null,1,entry),false)
 map.set(mediaHistoryKey(2),'not-json');assert.deepEqual(readMediaHistory(storage,2),[])
})


test('Media Finder favorites preserve only source pages and are isolated per account',async()=>{
 const {readMediaFavorites,toggleMediaFavorite}=await import('../src/services/nexoraMediaFavorites.js')
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
 const item={provider:'commons',id:12,title:'Water',license:'CC BY 4.0',page:'https://commons.wikimedia.org/wiki/File:Water.webm?token=secret#private',url:'https://upload.wikimedia.org/file.webm?token=secret'}
 assert.equal(toggleMediaFavorite(storage,1,item),true)
 assert.equal(readMediaFavorites(storage,1)[0].page,'https://commons.wikimedia.org/wiki/File:Water.webm')
 assert.equal(readMediaFavorites(storage,2).length,0)
 assert.equal(JSON.stringify([...map.values()]).includes('secret'),false)
 assert.equal(toggleMediaFavorite(storage,1,{...item,page:'https://other.example.org/a'}),false)
 assert.equal(toggleMediaFavorite(storage,1,readMediaFavorites(storage,1)[0]),true)
 assert.equal(readMediaFavorites(storage,1).length,0)
 assert.equal(toggleMediaFavorite(null,1,item),false)
})
test('MP3 library is distributed separately from the frontend bundle',()=>{
 const prepare=read('scripts/prepare-nexora-mp3.mjs'),service=read('src/services/nexoraMp3.js'),pkg=JSON.parse(read('package.json'))
 assert.ok(prepare.includes("copyFileSync(resolve(root,'dist/lamejs.js')"))
 assert.ok(prepare.includes("from './lamejs.js'"))
 assert.ok(service.includes("new Worker('/nexora-mp3/worker.js'"))
 assert.equal(pkg.scripts.prebuild,'node scripts/prepare-nexora-mp3.mjs')
})


test('Media Finder batch isolates errors and processes one file at a time without overwrite names',async()=>{
 const {makeMediaBatch,runMediaBatch,mediaBatchOutputName}=await import('../src/services/nexoraMediaBatch.js')
 const file=name=>new File([new Uint8Array([1,2,3])],name,{type:'audio/wav'})
 const id='11111111-1111-4111-8111-111111111111',jobs=makeMediaBatch([file('a.wav'),file('b.wav'),file('a.wav')],'mp3')
 let active=0,peak=0
 await runMediaBatch(jobs,{format:'mp3',batchId:id,process:async(input,name,{onProgress})=>{active++;peak=Math.max(peak,active);try{onProgress(.5);await Promise.resolve();if(input.name==='b.wav')throw Error('fixture error');assert.ok(name.endsWith('.mp3'));return {bytes:300}}finally{active--}}})
 assert.equal(peak,1);assert.deepEqual(jobs.map(j=>j.status),['saved','failed','saved']);assert.notEqual(jobs[0].output,jobs[2].output);assert.ok(jobs.every(j=>j.file===null))
 const controller=new AbortController(),cancelled=makeMediaBatch([file('a.wav'),file('b.wav')],'mp3')
 await runMediaBatch(cancelled,{format:'mp3',batchId:id,signal:controller.signal,process:async()=>{controller.abort();throw Error('cancel')}})
 assert.deepEqual(cancelled.map(j=>j.status),['cancelled','cancelled']);assert.ok(cancelled.every(j=>j.file===null))
 assert.throws(()=>makeMediaBatch(Array(13).fill(file('a.wav')),'mp3'))
 assert.throws(()=>mediaBatchOutputName('a.wav','mp3',1,'bad'))
})


test('Media Finder visual metadata and format actions reflect real source files',async()=>{
 const {commonsQuery,parseCommonsResults,parseOpenverseResults,mediaResultFormats,mediaTime,mediaThumbnail}=await import('../src/services/nexoraMediaFinder.js')
 assert.equal(new URL(commonsQuery('artist')).searchParams.get('iiurlwidth'),'320')
 const video=parseCommonsResults({query:{pages:[{pageid:7,title:'File:Concert.webm',imageinfo:[{url:'https://upload.wikimedia.org/concert.webm',descriptionurl:'https://commons.wikimedia.org/wiki/File:Concert.webm',thumburl:'https://upload.wikimedia.org/concert.jpg',mime:'video/webm',extmetadata:{LicenseShortName:{value:'CC BY 4.0'}}}]}]}},'video').items[0]
 assert.equal(video.thumbnail,'https://upload.wikimedia.org/concert.jpg');assert.deepEqual(mediaResultFormats(video,true),['mp4','mp3']);assert.deepEqual(mediaResultFormats(video,false),['mp3'])
 const audio=parseOpenverseResults({results:[{id:'audio-7',title:'Concert',license:'by',license_version:'4.0',url:'https://media.example.org/a.mp3',foreign_landing_url:'https://example.org/a',filetype:'mp3',thumbnail:'https://api.openverse.org/v1/audio/audio-7/thumb/',duration:185000}]}).items[0]
 assert.equal(audio.mime,'audio/mpeg');assert.equal(audio.duration,185);assert.equal(mediaTime(audio.duration),'3:05');assert.ok(audio.thumbnail);assert.deepEqual(mediaResultFormats(audio,true),['mp3'])
 assert.equal(mediaThumbnail('https://other.example.org/a.jpg','upload.wikimedia.org'),null)
 assert.equal(mediaTime(null),'');assert.equal(mediaTime(3661),'1:01:01')
})
test('Media Finder direct access follows provider redirects with omitted credentials and explains blocked access',async t=>{
 const {fetchMediaFile}=await import('../src/services/nexoraMediaFinder.js')
 const mock=t.mock.method(globalThis,'fetch',async(url,options)=>{assert.equal(options.credentials,'omit');assert.equal(options.redirect,'follow');return new Response(new Uint8Array([1,2,3]),{headers:{'content-type':'audio/mpeg'}})})
 const file=await fetchMediaFile('https://media.example.org/audio',{name:'Song'})
 assert.equal(file.name,'Song.mp3');assert.equal(file.size,3)
 mock.mock.mockImplementation(async()=>{throw new TypeError('Failed to fetch')})
 await assert.rejects(()=>fetchMediaFile('https://media.example.org/audio'),/CORS/)
})


test('Nexora Google media uses official YouTube URLs and validates video IDs',async()=>{
 const {youtubeId,youtubeWatch,youtubeEmbed,youtubeKeyValid,youtubeDuration,googleMediaSearch,youtubeSearchUrl,parseYouTubeResults}=await import('../src/services/nexoraYouTube.js')
 const id='abcDEF123_4',key='fixtureKey12345678901234567890'
 for(const url of [id,'https://youtu.be/'+id,'https://www.youtube.com/watch?v='+id,'https://www.youtube.com/shorts/'+id])assert.equal(youtubeId(url),id)
 for(const url of ['https://youtube.com.example.org/watch?v='+id,'https://evil.example.org/'+id,'javascript:alert(1)','http://youtu.be/'+id,'https://user@youtu.be/'+id])assert.equal(youtubeId(url),null)
 assert.equal(youtubeWatch(id),'https://www.youtube.com/watch?v='+id)
 assert.equal(youtubeEmbed(id),'https://www.youtube-nocookie.com/embed/'+id+'?rel=0')
 assert.throws(()=>youtubeEmbed('https://youtu.be/'+id))
 assert.equal(youtubeKeyValid('short'),false)
 const search=new URL(youtubeSearchUrl('Juan Gabriel & concierto',key,'token'))
 assert.equal(search.hostname,'www.googleapis.com');assert.equal(search.searchParams.get('q'),'Juan Gabriel & concierto');assert.equal(search.searchParams.get('type'),'video');assert.equal(search.searchParams.get('videoEmbeddable'),'true')
 assert.equal(youtubeDuration('PT1H2M3S'),3723);assert.equal(youtubeDuration('PT0S'),null)
 assert.equal(new URL(googleMediaSearch('artist','images')).searchParams.get('tbm'),'isch')
 const r=parseYouTubeResults({items:[{id:{videoId:id},snippet:{title:'Video &amp; music',channelTitle:'Artist',thumbnails:{medium:{url:'https://evil.example.org/image.jpg'}}}},{id:{videoId:'invalid'},snippet:{}}],nextPageToken:'next'})
 assert.equal(r.items.length,1);assert.equal(r.items[0].title,'Video & music');assert.equal(r.items[0].thumbnail,'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg');assert.equal(r.next,'next')
})
test('YouTube search fetches duration and rejects non-embeddable results without exposing API errors',async t=>{
 const {searchYouTube}=await import('../src/services/nexoraYouTube.js')
 const a='abcDEF123_4',b='xyzDEF123_4',key='fixtureKey12345678901234567890'
 const mock=t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(options.credentials,'omit');assert.equal(new URL(url).hostname,'www.googleapis.com')
  return Response.json(url.includes('/search?')?{items:[a,b].map(id=>({id:{videoId:id},snippet:{title:'Video',channelTitle:'Artist'}}))}:{items:[{id:a,contentDetails:{duration:'PT3M5S'},status:{embeddable:true}},{id:b,status:{embeddable:false}}]})
 })
 const result=await searchYouTube('video',key)
 assert.equal(result.items.length,1);assert.equal(result.items[0].duration,185)
 mock.mock.mockImplementation(async()=>new Response('secret diagnostic',{status:403}))
 await assert.rejects(()=>searchYouTube('video',key),/cuota/)
 const component=read('src/components/NexoraGoogleMedia.vue')
 assert.ok(component.includes('youtubeEmbed(selected.id)'));assert.ok(!component.includes('localStorage'));assert.ok(!component.includes('downloadResult'))
})
