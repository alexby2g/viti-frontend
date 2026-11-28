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
