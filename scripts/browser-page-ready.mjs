// Wait for the actual page contract using real wall-clock time, not virtual time.
import {spawn} from 'node:child_process'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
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
 socket.addEventListener('message',event=>{const m=JSON.parse(event.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}})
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
  console.error('Nexora responsive UI OK: 1440, 1024, 768, 390, 320; drawer, library, Viti, compact rail')
 }
 process.stdout.write(last)
 const missing=expected.filter(t=>!last.includes(t))
 if(missing.length){console.error('Real-time page readiness timeout; missing:',missing.join(' | '));if(errors.length)console.error('Browser exceptions:',errors.slice(-5).join('\n'));process.exitCode=1}
}finally{
 socket?.close();for(const p of pending.values())clearTimeout(p.timer);chrome?.kill('SIGTERM');await sleep(300);await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:250})
}
