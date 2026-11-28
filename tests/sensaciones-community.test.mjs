import test from 'node:test'
import assert from 'node:assert/strict'
import {validateProposal,proposalMessage,communityWhatsApp} from '../src/services/sensacionesCommunity.js'
const valid={author:'Autora',title:'Proyecto & luz',kind:'photo',description:'Fotografía propia.',rights:true,review:true}
test('valid proposal prepares a message without publishing',()=>{assert.equal(validateProposal(valid),'');assert.match(proposalMessage(valid),/Proyecto & luz/);assert.match(proposalMessage(valid),/Fotografía/);assert.match(proposalMessage(valid),/revisar y autorizar/)})
test('rights and review are required',()=>{assert.ok(validateProposal({...valid,rights:false}));assert.ok(validateProposal({...valid,review:false}));assert.throws(()=>proposalMessage({...valid,rights:'true'}))})
test('invalid or blank metadata is rejected',()=>{for(const patch of [{author:'  '},{title:''},{kind:'unknown'},{description:''}])assert.ok(validateProposal({...valid,...patch}))})
test('only valid configured phone generates a link with encoded text',()=>{assert.equal(communityWhatsApp('',valid),null);assert.equal(communityWhatsApp('https://evil.test',valid),null);const u=new URL(communityWhatsApp('59170000000',valid));assert.equal(u.origin,'https://wa.me');assert.equal(u.pathname,'/59170000000');assert.equal(u.searchParams.get('text'),proposalMessage(valid))})
test('proposal text is bounded',()=>{assert.equal(proposalMessage({...valid,description:'X'.repeat(900)}).includes('X'.repeat(601)),false)})
