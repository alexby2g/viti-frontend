// Wait for the actual page contract using real wall-clock time, not virtual time.
import {spawn} from 'node:child_process'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {toneFixture} from './fixtures/nexora-tone-video.mjs'
const [url,...expected]=process.argv.slice(2)
if(!url||!expected.length||!process.env.CHROME_BIN)throw Error('URL, expected content and CHROME_BIN required')
const profile=await mkdtemp(join(tmpdir(),'nexora-page-'))
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let chrome,socket,sequence=0
const pending=new Map(),errors=[]
let last=''
try{
 chrome=spawn(process.env.CHROME_BIN,['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,url],{stdio:['ignore','ignore','ignore']})
 let port
 for(let i=0;i<100&&!port;i++){try{port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]}catch{await sleep(100)}}
 if(!port)throw Error('Chrome debugging unavailable')
 let target
 for(let i=0;i<100&&!target;i++){try{target=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(t=>t.type==='page'&&t.url.startsWith(new URL(url).origin))}catch{}if(!target)await sleep(100)}
 if(!target)throw Error('Page target unavailable')
 socket=new WebSocket(target.webSocketDebuggerUrl)
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('CDP connection timeout')),5000);socket.addEventListener('open',()=>{clearTimeout(timer);resolve()},{once:true});socket.addEventListener('error',()=>{clearTimeout(timer);reject(Error('CDP connection error'))},{once:true})})
 socket.addEventListener('message',event=>{const m=JSON.parse(event.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(arg=>arg.description||arg.value||arg.type).join(' '));const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}})
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method))},5000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}))})
 await call('Runtime.enable')
 const deadline=Date.now()+25000
 while(Date.now()<deadline){
  const r=await call('Runtime.evaluate',{expression:'document.documentElement?.outerHTML || ""',returnByValue:true})
  last=r.result?.value||''
  if(expected.every(t=>last.includes(t)))break
  await sleep(200)
 }
 if(process.env.NEXORA_RESPONSIVE_CHECK==='1'){
  const evaluate=async expression=>{
   const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
   if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||'Responsive check failed')
   return r.result.value
  }
  const assert=(ok,message)=>{if(!ok)throw Error(message)}
  const layout=()=>evaluate("({width:innerWidth,scroll:document.documentElement.scrollWidth,nav:getComputedStyle(document.querySelector('.mobile-studio-nav')).display,rail:getComputedStyle(document.querySelector('.rail')).display,columns:getComputedStyle(document.querySelector('.premium-studio')).gridTemplateColumns})")
  const comic=await evaluate("({scope:!!document.querySelector('.premium-studio.nexora-comic'),heading:!!document.querySelector('.studio-header .nx-display'),color:getComputedStyle(document.querySelector('.studio-header h1')).color,logo:document.querySelector('.rail .brand img').naturalWidth})")
  assert(comic.scope&&comic.heading&&comic.color==='rgb(22, 211, 214)'&&comic.logo>0,'Comic identity did not render')
  for(const width of [1440,1024,768,390,320]){
   await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false})
   await sleep(250)
   const state=await layout()
   assert(state.scroll<=width+2,'Horizontal overflow at '+width+': '+state.scroll)
   if(width>850){assert(state.nav==='none'&&state.rail!=='none','Desktop navigation at '+width)}
   else{assert(state.nav!=='none'&&state.rail==='none','Mobile navigation at '+width)}
  }
  await evaluate("document.querySelector('.mobile-studio-nav button:last-child').click()")
  await sleep(200)
  assert((await layout()).rail!=='none','Mobile drawer did not open')
  assert(await evaluate("document.querySelector('.rail a[href=\"/panel\"]')!==null"),'Viti link lost')
  await evaluate("document.querySelector('.rail-scrim').click()")
  await sleep(150)
  assert((await layout()).rail==='none','Mobile drawer did not close')
  await evaluate("document.querySelector('.mobile-studio-nav button:nth-child(4)').click()")
  await sleep(250)
  assert(await evaluate("document.querySelector('.mobile-studio-nav button:nth-child(4)').getAttribute('aria-current')==='page'"),'Library navigation failed')
  assert((await layout()).scroll<=322,'Mobile library overflow')
  const visible=selector=>evaluate("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");return !!e&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0})()")
  const click=selector=>evaluate("document.querySelector("+JSON.stringify(selector)+").click()")
  await click('.mobile-filter-toggle');await sleep(100)
  assert(await visible('.library-panel .filters'),'Mobile library filter did not open')
  await click('.mobile-studio-nav button:first-child');await sleep(150)
  assert(await visible('.mobile-appbar'),'Mobile app bar missing')
  await click('.mobile-summary-toggle');await sleep(100)
  assert(await visible('.mobile-summary .stats'),'Mobile summary did not open')
  await click('.mobile-studio-nav button:nth-child(3)');await sleep(350)
  assert(await visible('.nx-create-sheet'),'Create sheet did not open')
  assert(await evaluate("document.querySelectorAll('.nx-create-options button').length===4"),'Creation choices missing')
  await click('.nx-create-options button:first-child');await sleep(550)
  assert(await visible('.mobile-first-editor .mobile-editor-actions'),'Mobile video editor did not open')
  assert(await visible('.mobile-first-editor .tool-tabs'),'Mobile tool dock missing')
  // Intercept the actual native file-input click in Chrome, not just tool navigation.
  await evaluate("(()=>{window.__nexoraPickerClicks=0;document.addEventListener('click',e=>{if(e.target instanceof HTMLInputElement&&e.target.type==='file'&&e.target.accept.includes('.mp4')&&e.target.closest('.mobile-first-editor')){e.preventDefault();window.__nexoraPickerClicks++}},true)})()")
  for(const width of [320,390,1440]){
   await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});await sleep(150)
   if(width<761){await click('.mobile-first-editor .mobile-workspace-switch button:nth-child(2)');await sleep(100)}
   assert(await visible('.mobile-first-editor .empty-monitor button'),'Importar video button hidden at '+width)
   const before=await evaluate('window.__nexoraPickerClicks')
   await click('.mobile-first-editor .empty-monitor button');await sleep(100)
   assert(await evaluate('window.__nexoraPickerClicks')===before+1,'Importar video did not invoke the file input at '+width)
  }
  await call('Emulation.setDeviceMetricsOverride',{width:320,height:900,deviceScaleFactor:1,mobile:false});await sleep(150)
  console.error('Nexora Importar video OK: native file input invoked at 320, 390 and 1440px')
  await click('.mobile-first-editor .mobile-workspace-switch button:last-child');await sleep(100)
  assert(await visible('.mobile-first-editor .inspector'),'Video tools not reachable')
  assert(await evaluate("(()=>{const r=document.querySelector('.mobile-first-editor').getBoundingClientRect();return r.width<=innerWidth+2&&r.height<=innerHeight+2})()"),'Video editor exceeds viewport')
  await click('.mobile-first-editor [aria-label="Cerrar editor móvil"]');await sleep(400)
  await click('.mobile-studio-nav button:nth-child(3)');await sleep(350)
  await click('.nx-create-options button:nth-child(2)');await sleep(550)
  assert(await visible('.mobile-first-photo .photo-work aside'),'Mobile photo editor did not open')
  assert(await evaluate("(()=>{const r=document.querySelector('.mobile-first-photo').getBoundingClientRect();return r.width<=innerWidth+2&&r.height<=innerHeight+2})()"),'Photo editor exceeds viewport')
  await click('.mobile-first-photo [aria-label="Cerrar editor de fotos"]');await sleep(400)
  console.error('Nexora mobile-first UI OK: app bar, filters, summary, create sheet, video and photo editor')
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
  await sleep(150)
  await evaluate("document.querySelector('.rail-collapse').click()")
  await sleep(150)
  assert(await evaluate("document.querySelector('.premium-studio').classList.contains('rail-compact')"),'Desktop rail did not collapse')
  await evaluate("document.querySelector('.rail-collapse').click()")
  await sleep(100)
  assert(!(await evaluate("document.querySelector('.premium-studio').classList.contains('rail-compact')")),'Desktop rail did not expand')
  await click('[aria-label="Buscador multimedia"]');await sleep(350)
  assert(await visible('.finder'),'Media Finder did not open')
  await evaluate("Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.includes('Mi equipo')).click()");await sleep(100)
  await evaluate(`(()=>{
   const rate=44100,samples=rate,buffer=new ArrayBuffer(44+samples*2),v=new DataView(buffer)
   const put=(offset,s)=>{for(let i=0;i<s.length;i++)v.setUint8(offset+i,s.charCodeAt(i))}
   put(0,'RIFF');v.setUint32(4,36+samples*2,true);put(8,'WAVE');put(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);put(36,'data');v.setUint32(40,samples*2,true)
   for(let i=0;i<samples;i++)v.setInt16(44+i*2,Math.round(12000*Math.sin(i*440*2*Math.PI/rate)),true)
   const input=document.querySelector('.finder input[type=file]'),dt=new DataTransfer();dt.items.add(new File([buffer],'qa-tone.wav',{type:'audio/wav'}));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}))
   const original=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download.endsWith('.mp3')&&this.href.startsWith('blob:')){window.__nexoraMp3Download={url:this.href,name:this.download};return}return original.call(this)}
  })()`)
  let ready=false
  for(let i=0;i<40;i++){ready=await evaluate("(()=>{const b=Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.includes('Extraer y descargar MP3'));return !!b&&!b.disabled})()");if(ready)break;await sleep(150)}
  assert(ready,'MP3 conversion was not enabled for WAV fixture')
  await evaluate("Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.includes('Extraer y descargar MP3')).click()")
  let downloaded=false
  for(let i=0;i<100;i++){downloaded=await evaluate('!!window.__nexoraMp3Download');if(downloaded)break;await sleep(200)}
  assert(downloaded,'MP3 worker did not download: '+await evaluate("document.querySelector('.finder').innerText"))
  const mp3=await evaluate(`(async()=>{const response=await fetch(window.__nexoraMp3Download.url),buffer=await response.arrayBuffer(),audio=new AudioContext();try{const decoded=await audio.decodeAudioData(buffer.slice(0)),data=decoded.getChannelData(0),rms=Math.sqrt(data.reduce((sum,n)=>sum+n*n,0)/data.length);return {bytes:buffer.byteLength,duration:decoded.duration,rms,name:window.__nexoraMp3Download.name}}finally{await audio.close()}})()`)
  assert(mp3.bytes>1000&&mp3.duration>.8&&mp3.duration<1.3&&mp3.rms>.05&&mp3.name==='qa-tone.mp3','Decoded MP3 is invalid: '+JSON.stringify(mp3))
  console.error('Nexora MP3 actual browser download and decode OK: '+JSON.stringify(mp3))
  await evaluate("Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.includes('Historial')).click()");await sleep(120)
  assert(await evaluate("document.querySelector('.finder').innerText.includes('qa-tone.mp3')&&document.querySelector('.finder').innerText.includes('Descarga solicitada al navegador.')"),'History did not record MP3 download accurately')
  await evaluate("window.confirm=()=>true;Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.includes('Limpiar historial')).click()");await sleep(100)
  assert(await evaluate("document.querySelector('.finder').innerText.includes('Todavía no hay descargas registradas.')"),'History clearing failed')
  console.error('Nexora media history OK: generated MP3 recorded and local history cleared')
  await evaluate("Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.includes('Mi equipo')).click()");await sleep(100)
  await evaluate(`(()=>{window.__nexoraMp3Download=null;const raw=atob(${JSON.stringify(toneFixture)}),data=Uint8Array.from(raw,c=>c.charCodeAt(0)),input=document.querySelector('.finder input[type=file]'),dt=new DataTransfer();dt.items.add(new File([data],'qa-video.webm',{type:'video/webm'}));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}))})()`)
  ready=false
  for(let i=0;i<40;i++){ready=await evaluate("(()=>{const b=Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.includes('Extraer y descargar MP3'));return !!b&&!b.disabled})()");if(ready)break;await sleep(150)}
  assert(ready,'MP3 extraction not enabled for video fixture')
  await evaluate("Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.includes('Extraer y descargar MP3')).click()")
  downloaded=false
  for(let i=0;i<100;i++){downloaded=await evaluate('!!window.__nexoraMp3Download');if(downloaded)break;await sleep(200)}
  assert(downloaded,'Video-to-MP3 extraction failed: '+await evaluate("document.querySelector('.finder').innerText"))
  const extracted=await evaluate(`(async()=>{const buffer=await(await fetch(window.__nexoraMp3Download.url)).arrayBuffer(),audio=new AudioContext();try{const decoded=await audio.decodeAudioData(buffer.slice(0)),samples=decoded.getChannelData(0);return {name:window.__nexoraMp3Download.name,bytes:buffer.byteLength,rms:Math.sqrt(samples.reduce((s,x)=>s+x*x,0)/samples.length)}}finally{await audio.close()}})()`)
  assert(extracted.name==='qa-video.mp3'&&extracted.bytes>1000&&extracted.rms>.01,'Video extraction produced invalid MP3: '+JSON.stringify(extracted))
  console.error('Nexora video to MP3 extraction OK: '+JSON.stringify(extracted))
  const distribution=await evaluate(`(async()=>{
   const revision=await(await fetch('/nexora-mp3/SOURCE-REVISION.txt')).text(),gpl=await(await fetch('/nexora-mp3/GPL-3.0-only.txt')).text(),lgpl=await(await fetch('/nexora-mp3/LGPL-3.0-only.txt')).text(),archive=new Uint8Array(await(await fetch('/nexora-mp3/source.tar.gz')).arrayBuffer())
   return {revision:revision.trim(),gpl:gpl.startsWith('GNU GENERAL PUBLIC LICENSE'),lgpl:lgpl.startsWith('GNU LESSER GENERAL PUBLIC LICENSE'),archive:archive.length,magic:archive[0]===31&&archive[1]===139}
  })()`)
  assert(distribution.revision==='1fb0ef5fa177413107e2e107d054a9b994e3f79c'&&distribution.gpl&&distribution.lgpl&&distribution.archive>10000&&distribution.magic,'MP3 source distribution unavailable')
  await evaluate("Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.includes('Por lotes')).click()");await sleep(100)
  await evaluate(`(()=>{
   const raw=atob(${JSON.stringify(toneFixture)}),data=Uint8Array.from(raw,c=>c.charCodeAt(0)),dt=new DataTransfer()
   dt.items.add(new File([data],'batch-one.webm',{type:'video/webm'}));dt.items.add(new File(['invalid'],'bad.wav',{type:'audio/wav'}));dt.items.add(new File([data],'batch-two.webm',{type:'video/webm'}))
   const input=document.querySelector('.finder input[type=file]');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}))
   const saved=new Map();window.__batchSaved=saved
   window.showDirectoryPicker=async()=>({async getFileHandle(name,options){if(!options?.create&&!saved.has(name))throw new DOMException('Missing','NotFoundError');return {async createWritable(){let contents;return {async write(data){contents=data},async close(){saved.set(name,contents)},async abort(){}}},async getFile(){return saved.get(name)}}}})
  })()`)
  await sleep(100)
  assert(await evaluate("(()=>{const b=Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.includes('Elegir carpeta y convertir lote'));return !!b&&!b.disabled})()"),'Batch action unavailable')
  await evaluate("Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.includes('Elegir carpeta y convertir lote')).click()")
  let batchDone=false
  for(let i=0;i<100;i++){batchDone=await evaluate("document.querySelector('.finder').innerText.includes('3 / 3 trabajos finalizados.')");if(batchDone)break;await sleep(200)}
  assert(batchDone,'Batch did not finish: '+await evaluate("document.querySelector('.finder').innerText"))
  const batch=await evaluate(`(async()=>{const outputs=[...window.__batchSaved.entries()],ac=new AudioContext();try{const results=[];for(const [name,file] of outputs){const data=await ac.decodeAudioData(await file.arrayBuffer()),samples=data.getChannelData(0);results.push({name,bytes:file.size,rms:Math.sqrt(samples.reduce((s,x)=>s+x*x,0)/samples.length)})}return results}finally{await ac.close()}})()`)
  assert(batch.length===2&&batch.every(f=>f.bytes>1000&&f.rms>.01)&&batch[0].name.startsWith('batch-one-')&&batch[1].name.startsWith('batch-two-'),'Batch files invalid: '+JSON.stringify(batch))
  assert(await evaluate("document.querySelector('.finder').innerText.includes('Falló')"),'Batch failure not displayed')
  console.error('Nexora batch MP3 OK: two encoded files, one isolated failure; source archive available')
  await evaluate(`(()=>{
   const real=window.fetch.bind(window),raw=atob(${JSON.stringify(toneFixture)}),data=Uint8Array.from(raw,c=>c.charCodeAt(0))
   window.fetch=async(url,options)=>{const u=String(url)
    if(u.startsWith('https://commons.wikimedia.org/w/api.php'))return Response.json({query:{pages:[{pageid:1,title:'File:QA concert.webm',imageinfo:[{url:'https://upload.wikimedia.org/qa-concert.webm',descriptionurl:'https://commons.wikimedia.org/wiki/File:QA_concert.webm',thumburl:'https://upload.wikimedia.org/qa-concert.jpg',mime:'video/webm',size:data.length,extmetadata:{LicenseShortName:{value:'CC BY 4.0'}}}]}]}})
    if(u.startsWith('https://api.openverse.org/v1/audio/?'))return Response.json({page:1,page_count:1,results:[{id:'qa-audio',title:'QA audio',license:'by',license_version:'4.0',duration:185000,filetype:'mp3',url:'https://example.org/qa.mp3',foreign_landing_url:'https://example.org/qa',thumbnail:'https://api.openverse.org/v1/audio/qa-audio/thumb/'}]})
    if(u==='https://upload.wikimedia.org/qa-concert.webm')return new Response(data,{headers:{'content-type':'video/webm','content-length':String(data.length)}})
    return real(url,options)
   }
   Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.trim()==='Buscar').click()
  })()`);await sleep(100)
  await evaluate("(()=>{const input=document.querySelector('.finder-search input');input.value='QA concert';input.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('.finder-search').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))})()")
  let visualReady=false
  for(let i=0;i<30;i++){visualReady=await evaluate("document.querySelectorAll('.finder-visual-results article').length===2");if(visualReady)break;await sleep(150)}
  assert(visualReady,'Unified search results missing: '+await evaluate("document.querySelector('.finder').innerText"))
  assert(await evaluate("(()=>{const rows=document.querySelectorAll('.finder-visual-results article');return rows[0].querySelector('.finder-thumb')&&rows[0].innerText.includes('Descargar MP3')&&rows[1].innerText.includes('3:05')})()"),'Visual cards or format controls missing')
  await evaluate("window.__nexoraMp3Download=null;Array.from(document.querySelector('.finder-visual-results article').querySelectorAll('button')).find(b=>b.textContent.includes('Descargar MP3')).click()")
  downloaded=false
  for(let i=0;i<100;i++){downloaded=await evaluate('!!window.__nexoraMp3Download');if(downloaded)break;await sleep(200)}
  assert(downloaded,'Direct result conversion failed: '+await evaluate("document.querySelector('.finder').innerText"))
  const direct=await evaluate(`(async()=>{const b=await(await fetch(window.__nexoraMp3Download.url)).arrayBuffer(),ac=new AudioContext();try{const d=await ac.decodeAudioData(b.slice(0));return {bytes:b.byteLength,duration:d.duration,name:window.__nexoraMp3Download.name}}finally{await ac.close()}})()`)
  assert(direct.bytes>1000&&direct.duration>0&&direct.name.endsWith('.mp3'),'Direct result MP3 invalid')
  console.error('Nexora visual search and one-click result MP3 OK: '+JSON.stringify(direct))
  await call('Network.enable')
  await call('Network.setBlockedURLs',{urls:['https://www.youtube-nocookie.com/*','https://i.ytimg.com/*']})
  let googleTabReady=false
  for(let i=0;i<40;i++){googleTabReady=await evaluate("(()=>{const b=Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.trim()==='YouTube / Google');return !!b&&!b.disabled})()");if(googleTabReady)break;await sleep(100)}
  assert(googleTabReady,'Google tab button unavailable after conversion')
  await evaluate("Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.trim()==='YouTube / Google').click()")
  let googleTabVisible=false
  for(let i=0;i<40;i++){googleTabVisible=await visible('.google-media');if(googleTabVisible)break;await sleep(100)}
  assert(googleTabVisible,'Google media tab missing: '+await evaluate("document.querySelector('.finder')?.innerText")+'; browser exceptions: '+errors.slice(-5).join(' | '))
  assert(await evaluate("document.querySelector('.google-media a[href^=\"https://www.youtube.com/results?\"]')!==null"),'YouTube search link failed to render')
  await evaluate(`(()=>{const inputs=document.querySelectorAll('.google-media input');const paste=inputs[inputs.length-1];paste.value='https://youtu.be/abcDEF123_4';paste.dispatchEvent(new Event('input',{bubbles:true}));document.querySelectorAll('.google-media form')[1].dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))})()`);await sleep(150)
  assert(await evaluate("document.querySelector('.google-player iframe')?.getAttribute('src')==='https://www.youtube-nocookie.com/embed/abcDEF123_4?rel=0'"),'Official player did not open without API key')
  await evaluate(`(()=>{document.querySelector('[aria-label="Cerrar reproductor"]').click();const real=window.fetch.bind(window);window.fetch=async(url,options)=>{const u=String(url);if(u.startsWith('https://www.googleapis.com/youtube/v3/search?'))return Response.json({items:[{id:{videoId:'abcDEF123_4'},snippet:{title:'QA artista',channelTitle:'Canal QA'}}],nextPageToken:'next'});if(u.startsWith('https://www.googleapis.com/youtube/v3/videos?'))return Response.json({items:[{id:'abcDEF123_4',contentDetails:{duration:'PT3M5S'},status:{embeddable:true}}]});return real(url,options)};const key=document.querySelector('.google-media input[type=password]');key.value='fixtureKey12345678901234567890';key.dispatchEvent(new Event('input',{bubbles:true}));const input=document.querySelector('.google-search input');input.value='QA artista';input.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('.google-search').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))})()`)
  let googleReady=false
  for(let i=0;i<30;i++){googleReady=await evaluate("document.querySelector('.google-results article')?.innerText.includes('QA artista')");if(googleReady)break;await sleep(100)}
  assert(googleReady,'Official API result not shown: '+await evaluate("document.querySelector('.google-media').innerText"))
  assert(await evaluate("document.querySelector('.google-results article').innerText.includes('3:05')&&document.querySelector('.google-thumb img').getAttribute('src').startsWith('https://i.ytimg.com/')&&!document.querySelector('.google-results article').innerText.includes('Descargar')"),'Google visual result is incorrect')
  await evaluate("document.querySelector('.google-thumb').click()");await sleep(100)
  assert(await evaluate("document.querySelector('.google-player iframe')?.getAttribute('src').includes('/embed/abcDEF123_4')"),'Official result player failed')
  console.error('Nexora Google media OK: official API fixture, thumbnails, duration and iframe')
  await click('[aria-label="Integraciones de Google"]')
  let integrationsReady=false
  for(let i=0;i<40;i++){integrationsReady=await evaluate("!!document.querySelector('.google-media input[type=password]')&&!document.querySelector('.google-media input[type=password]').disabled");if(integrationsReady)break;await sleep(100)}
  assert(integrationsReady,'Google integrations panel not ready')
  await evaluate("(()=>{const key=document.querySelector('.google-media input[type=password]');key.value='fixtureKey12345678901234567890';key.dispatchEvent(new Event('input',{bubbles:true}))})()")
  await sleep(100)
  await evaluate("Array.from(document.querySelectorAll('.google-media button')).find(b=>b.textContent.includes('Guardar clave en mi cuenta')).click()")
  let savedReady=false
  for(let i=0;i<40;i++){savedReady=await evaluate("document.querySelector('.google-media').innerText.includes('Clave guardada de forma cifrada')");if(savedReady)break;await sleep(100)}
  assert(savedReady,'Google integration did not save: '+await evaluate("document.querySelector('.google-media').innerText"))
  await click('[aria-label="Buscador multimedia"]');await sleep(100)
  await evaluate("Array.from(document.querySelectorAll('.finder button')).find(b=>b.textContent.trim()==='YouTube / Google').click()")
  let restored=false
  for(let i=0;i<40;i++){restored=await evaluate("document.querySelector('.google-media')?.innerText.includes('Clave guardada en tu cuenta')");if(restored)break;await sleep(100)}
  assert(restored,'Saved Google key did not restore')
  await evaluate("(()=>{const q=document.querySelector('.google-search input');q.value='QA restored';q.dispatchEvent(new Event('input',{bubbles:true}))})()")
  let readySearch=false
  for(let i=0;i<40;i++){readySearch=await evaluate("!Array.from(document.querySelectorAll('.google-media button')).find(b=>b.textContent.includes('Buscar en YouTube')).disabled");if(readySearch)break;await sleep(100)}
  assert(readySearch,'Saved key did not enable search')
  await evaluate("document.querySelector('.google-search').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))")
  let restoredSearch=false
  for(let i=0;i<40;i++){restoredSearch=await evaluate("document.querySelector('.google-results article')?.innerText.includes('QA artista')");if(restoredSearch)break;await sleep(100)}
  assert(restoredSearch,'Restored credential did not support search')
  await click('[aria-label="Integraciones de Google"]');await sleep(300)
  await evaluate("window.confirm=()=>true")
  let removeReady=false
  for(let i=0;i<40;i++){removeReady=await evaluate("(()=>{const b=Array.from(document.querySelectorAll('.google-media button')).find(b=>b.textContent.includes('Eliminar clave guardada'));return !!b&&!b.disabled})()");if(removeReady)break;await sleep(100)}
  assert(removeReady,'Remove action unavailable')
  await evaluate("Array.from(document.querySelectorAll('.google-media button')).find(b=>b.textContent.includes('Eliminar clave guardada')).click()")
  let removed=false
  for(let i=0;i<40;i++){removed=await evaluate("document.querySelector('.google-media').innerText.includes('Clave eliminada de Nexora.')");if(removed)break;await sleep(100)}
  assert(removed,'Saved key removal failed')
  console.error('Nexora Google integrations OK: save, remount, search and remove with isolated fixture')






  console.error('Nexora responsive UI OK: 1440, 1024, 768, 390, 320; drawer, library, Viti, compact rail')
 }
 process.stdout.write(last)
 const missing=expected.filter(t=>!last.includes(t))
 if(missing.length){console.error('Real-time page readiness timeout; missing:',missing.join(' | '));if(errors.length)console.error('Browser exceptions:',errors.slice(-5).join('\n'));process.exitCode=1}
}finally{
 socket?.close();for(const p of pending.values())clearTimeout(p.timer);chrome?.kill('SIGTERM');await sleep(300);await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:250})
}
