import test from 'node:test'
import assert from 'node:assert/strict'
import {validateProposal,proposalMessage,communityWhatsApp} from '../src/services/sensacionesCommunity.js'
const valid={author:'Autora',title:'Proyecto & luz',kind:'photo',description:'Fotografía propia.',rights:true,review:true}
test('valid proposal prepares a message without publishing',()=>{assert.equal(validateProposal(valid),'');assert.match(proposalMessage(valid),/Proyecto & luz/);assert.match(proposalMessage(valid),/Fotografía/);assert.match(proposalMessage(valid),/revisar y autorizar/)})
test('rights and review are required',()=>{assert.ok(validateProposal({...valid,rights:false}));assert.ok(validateProposal({...valid,review:false}));assert.throws(()=>proposalMessage({...valid,rights:'true'}))})
test('invalid or blank metadata is rejected',()=>{for(const patch of [{author:'  '},{title:''},{kind:'unknown'},{description:''}])assert.ok(validateProposal({...valid,...patch}))})
test('only valid configured phone generates a link with encoded text',()=>{assert.equal(communityWhatsApp('',valid),null);assert.equal(communityWhatsApp('https://evil.test',valid),null);assert.equal(communityWhatsApp('59170000000',valid),'https://wa.me/59170000000?text='+encodeURIComponent(proposalMessage(valid)))})
test('proposal text is bounded',()=>{assert.equal(proposalMessage({...valid,description:'X'.repeat(900)}).includes('X'.repeat(601)),false)})

import {studioWhatsApp,studioEmail,studioSocial} from '../src/services/sensacionesContact.js'
test('public studio links validate phone and encode the message',()=>{
  assert.equal(studioWhatsApp('59170000000','Foto & video'),'https://wa.me/59170000000?text='+encodeURIComponent('Hola, me interesa Foto & video.'))
  for(const phone of ['', '0000000', '591/70000000', '59170000000?x=1', null])assert.equal(studioWhatsApp(phone,'Video'),null)
})
test('public studio email rejects header injection and accepts ordinary addresses',()=>{
  assert.equal(studioEmail(' contacto+foto@sensaciones.example '),'mailto:contacto+foto@sensaciones.example')
  for(const email of ['a b@example.com','a@example.com?subject=x','a@example.com%0a','a@example',''])assert.equal(studioEmail(email),null)
})
test('social links are restricted to configured domains over HTTPS',()=>{
  assert.equal(studioSocial('https://www.instagram.com/studio/','instagram.com'),'https://www.instagram.com/studio/')
  for(const url of ['http://instagram.com/studio','https://instagram.com.evil.example','https://user@instagram.com','https://instagram.com:444/studio'])assert.equal(studioSocial(url,'instagram.com'),null)
})
test('offline preview never creates outbound contact links',()=>{
  assert.equal(studioWhatsApp('59170000000','Video',true),null)
  assert.equal(studioEmail('studio@example.com',true),null)
  assert.equal(studioSocial('https://instagram.com/studio','instagram.com',true),null)
})

import {uploadLimit,validateUpload,uploadFraction,requiresDirectUpload} from '../src/services/sensacionesUpload.js'
const uploadConfig={uploads_available:true,direct_uploads:true,max_photo_bytes:15*1048576,max_video_bytes:250*1048576}
test('studio upload uses photo and video limits independently',()=>{
  assert.equal(uploadLimit({type:'image/jpeg'},uploadConfig),15*1048576)
  assert.equal(validateUpload({type:'image/png',size:16*1048576},uploadConfig).includes('límite'),true)
  assert.equal(validateUpload({type:'video/mp4',size:16*1048576},uploadConfig),'')
})
test('studio upload checks empty, unsupported and disabled files',()=>{
  for(const f of [{type:'video/mp4',size:0},{type:'video/quicktime',size:100}])assert.ok(validateUpload(f,uploadConfig))
  assert.ok(validateUpload({type:'video/mp4',size:100},{...uploadConfig,uploads_available:false}))
})
test('direct upload boundary and disabled direct transport',()=>{
  const max=3*1048576
  assert.equal(requiresDirectUpload({size:max}),false)
  assert.equal(requiresDirectUpload({size:max+1}),true)
  assert.ok(validateUpload({type:'video/mp4',size:max+1},{...uploadConfig,direct_uploads:false}))
})
test('upload progress handles unknown totals and bounds',()=>{
  assert.equal(uploadFraction({loaded:50,total:100}),.5)
  assert.equal(uploadFraction({loaded:101,total:100}),1)
  assert.equal(uploadFraction({loaded:10}),null)
  assert.equal(uploadFraction({loaded:-1,total:100}),0)
})

import {publicBrandSettings,nexoraDraft,nexoraHeadline,NEXORA_HEADLINE} from '../src/services/nexoraBrand.js'
test('Nexora public identity supersedes legacy brand and logo without mutation',()=>{const old={brand:'Sensaciones Audiovisuales Digital',logo_url:'/old',seo_title:'Sensaciones',services:[{title:'Foto'}],intro_id:8};const next=publicBrandSettings(old);assert.equal(next.brand,'Nexora Studio');assert.equal(next.logo_url,null);assert.equal(next.intro_id,8);assert.equal(next.services,old.services);assert.equal(old.logo_url,'/old')})
test('Nexora retains approved custom settings and prepares a non-destructive admin draft',()=>{const data={brand:'Nexora Studio',headline:'Personalizado',logo_url:'/new',logo_id:9,watermark:true,services:[]};assert.equal(publicBrandSettings(data).headline,'Personalizado');const draft=nexoraDraft(data);assert.equal(draft.logo_id,null);assert.equal(draft.watermark,false);assert.equal(data.logo_id,9);assert.equal(draft.services,data.services)})

test('Nexora default headline contains only the brand name',()=>{assert.equal(NEXORA_HEADLINE,'Nexora Studio');assert.equal(nexoraDraft({}).headline,'Nexora Studio');assert.equal(publicBrandSettings({brand:'Anterior'}).headline,'Nexora Studio')})
test('retired slogans in saved settings are hidden while other custom headings remain',()=>{for(const headline of ['Creatividad sin límites.',' CREATIVIDAD SIN LIMITES! ','Historias que merecen ser vistas.','No solo capturamos momentos. Creamos sensaciones.',''])assert.equal(publicBrandSettings({brand:'Nexora Studio',headline}).headline,'Nexora Studio');assert.equal(nexoraHeadline('Producción audiovisual'),'Producción audiovisual')})

import {posterTime} from '../src/services/sensacionesPoster.js'
test('poster selection uses chosen position and avoids the exact video end',()=>{assert.equal(posterTime(10,.5),5);assert.equal(posterTime(10,0),0);assert.equal(posterTime(10,1),9.95);assert.equal(posterTime(10,-1),0);assert.equal(posterTime(10,2),9.95)})
test('automatic poster handles short and unavailable duration',()=>{assert.equal(posterTime(20),2);assert.equal(posterTime(1),.15);assert.equal(posterTime(.01,1),0);assert.equal(posterTime(Infinity),0);assert.equal(posterTime(0,.5),0)})

import {BATCH_LIMIT,batchFileTitle,batchCollectionPayload} from '../src/services/sensacionesUpload.js'
test('batch titles use file names and respect title bounds',()=>{assert.equal(BATCH_LIMIT,20);assert.equal(batchFileTitle('Fiesta.mp4'),'Fiesta');assert.equal(batchFileTitle('.jpg'),'Producción audiovisual');assert.equal(batchFileTitle('a'.repeat(200)+'.png').length,150)})
test('batch collection contains only confirmed drafts and is never public',()=>{const rows=[{status:'saved',mediaId:3,file:{type:'image/jpeg'}},{status:'uncertain',mediaId:4,file:{type:'video/mp4'}},{status:'pending',file:{type:'image/png'}}];assert.deepEqual(batchCollectionPayload(rows,' Álbum '),{kind:'album',title:'Álbum',description:'',media_ids:[3],cover_id:3,published:false});assert.equal(batchCollectionPayload(rows,''),null);assert.equal(batchCollectionPayload(rows.slice(1),'Proyecto'),null)})
test('mixed batch creates a project with photo cover and stable order',()=>{const rows=[{status:'saved',mediaId:7,file:{type:'video/mp4'}},{status:'saved',mediaId:9,file:{type:'image/png'}}];assert.deepEqual(batchCollectionPayload(rows,'Evento'),{kind:'project',title:'Evento',description:'',media_ids:[7,9],cover_id:9,published:false});assert.equal(batchCollectionPayload(rows.slice(0,1),'Video').cover_id,null)})

import {communityAssetUrl} from '../src/services/sensacionesCommunity.js'
test('community assets accept only their own validated relative file route',()=>{const asset={id:7,kind:'photo',url:'/api/v1/sensaciones/community/assets/7/file'};assert.equal(communityAssetUrl(asset),asset.url);assert.equal(communityAssetUrl(asset,'https://api.example.com/api/v1'), 'https://api.example.com'+asset.url);for(const patch of [{url:'https://evil.example/x'},{url:'/api/v1/sensaciones/media/7/file'},{id:8},{kind:'html'},{id:0}])assert.equal(communityAssetUrl({...asset,...patch}),undefined)})

import {creatorUploadError} from '../src/services/sensacionesCommunity.js'
test('creator uploads enforce size, type and proposal kind',()=>{
  assert.equal(creatorUploadError({size:3145728,type:'video/mp4'},'video'),'')
  assert.equal(creatorUploadError({size:100,type:'image/webp'},'design'),'')
  for(const file of [null,{size:0,type:'image/png'},{size:3145729,type:'image/png'},{size:100,type:'text/html'},{size:100,type:'video/mp4'}])assert.ok(creatorUploadError(file,'photo'))
})

import {creatorUploadLimit} from '../src/services/sensacionesCommunity.js'
test('creator cloud limits are bounded and opt-in',()=>{
  const cloud={enabled:true,photo_bytes:15728640,video_bytes:104857600};assert.equal(creatorUploadLimit('video',cloud),104857600);assert.equal(creatorUploadLimit('photo',cloud),15728640);assert.equal(creatorUploadLimit('video',{...cloud,enabled:false}),3145728);assert.equal(creatorUploadLimit('video',{...cloud,video_bytes:999999999}),104857600);assert.equal(creatorUploadError({size:5000000,type:'video/mp4'},'video',cloud),'');assert.ok(creatorUploadError({size:5000000,type:'video/mp4'},'video'))
})

import {formatMiB,quotaFraction} from '../src/services/nexoraControl.js'
test('control center distinguishes unavailable measurements from zero',()=>{assert.equal(formatMiB(null),'No disponible');assert.equal(formatMiB(0),'0 MiB');assert.equal(formatMiB(1048576),'1 MiB');assert.equal(quotaFraction(100,50,300),.5);assert.equal(quotaFraction(0,0,300),0);assert.equal(quotaFraction(400,0,300),400/300);assert.equal(quotaFraction(null,0,300),null);assert.equal(quotaFraction(1,1,0),null)})

import {creatorCloudReservation,creatorCloudRetryError} from '../src/services/sensacionesCommunity.js'
test('cloud recovery only stores safe reservation metadata and checks expiry and file size',()=>{
  const now=Date.parse('2026-01-01T00:00:00Z'),file={size:5000000,type:'video/mp4'}
  const raw={id:'12345678-1234-1234-1234-123456789abc',expires_at:'2026-01-01T00:30:00Z',url:'https://private.example',headers:{secret:'test'}}
  const reservation=creatorCloudReservation(raw,file,now)
  assert.deepEqual(reservation,{id:raw.id,expires:now+1800000,mime:file.type,bytes:file.size})
  assert.equal(creatorCloudRetryError(reservation,file,now),'')
  assert.ok(creatorCloudRetryError(reservation,{...file,size:5000001},now))
  assert.ok(creatorCloudRetryError(reservation,{...file,type:'video/webm'},now))
  assert.ok(creatorCloudRetryError(reservation,file,now+1800000))
  assert.equal(creatorCloudReservation(raw,file,now+1800000),null)
  assert.equal(creatorCloudReservation({...raw,id:'../other'},file,now),null)
})

test('Nexora public title cannot regress to the retired stored name',()=>{const branded=publicBrandSettings({brand:'Nexora Studio',seo_title:'Sensaciones Digital · Gestión'});assert.match(branded.seo_title,/^Nexora Studio/);assert.doesNotMatch(branded.seo_title,/Sensaciones Digital/)})
