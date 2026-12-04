// Real browser media smoke with synthetic assets. No production network or accounts.
import {spawn,execFileSync} from 'node:child_process'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'node:http'
import {videoFixtures} from './fixtures/nexora-test-videos.mjs'
import {toneFixture} from './fixtures/nexora-tone-video.mjs'
const suite=process.argv[2]||'composition'
if(!['composition','quality','mp4'].includes(suite))throw Error('Unknown media suite: '+suite)
const tmp=await mkdtemp(join(tmpdir(),'nexora-media-')),root=resolve('.')
let chrome,server,socket
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const chromeBin=process.env.CHROME_BIN||execFileSync('bash',['-c','command -v google-chrome || command -v google-chrome-stable || command -v chromium || command -v chromium-browser'],{encoding:'utf8'}).trim()
async function browserCheck(suite){
 // Chrome may publish the DevTools target before the document finishes navigating.
 // Wait for a real HTTP base URL so module imports never resolve against about:blank.
 let baseUrl=''
 for(let i=0;i<100;i++){
  if((document.baseURI.startsWith('http://')||document.baseURI.startsWith('https://'))&&document.readyState==='complete'){baseUrl=document.baseURI;break}
  await new Promise(resolve=>setTimeout(resolve,25))
 }
 if(!baseUrl)throw Error('Chrome test page did not finish navigation before media checks.')
 const moduleAt=path=>import(new URL(path,baseUrl).href)
 const {drawMultiPhoto}=await moduleAt('/src/services/nexoraMultiPhoto.js')
 const {recordMultiVideo}=await moduleAt('/src/services/nexoraMultiVideo.js')
 const {tryGpuVignette,releaseGpuVignette}=await moduleAt('/src/services/nexoraGpuVignette.js')
 const {makeMultiPhotoBackup,verifyMultiPhotoSources}=await moduleAt('/src/services/nexoraMultiPhotoBackup.js')
 const assert=(value,message)=>{if(!value)throw Error(message)}
 const canvas=(w,h,color)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');if(color){ctx.fillStyle=color;ctx.fillRect(0,0,w,h)}return c}
 const encode=(c,type)=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Encoding failed')),type,.94))
 const pixel=(ctx,x,y)=>Array.from(ctx.getImageData(x,y,1,1).data)
 const red=canvas(160,120,'#f02020'),blue=canvas(160,120,'#2020f0'),c=canvas(320,320),ctx=c.getContext('2d')
 if(suite==='mp4'){
  if(!MediaRecorder.isTypeSupported('video/mp4'))return {mp4:'browser encoder unavailable'}
  const {renderTrim}=await moduleAt('/src/services/sensacionesTrim.js')
  const {createLongChunkSink}=await moduleAt('/src/services/nexoraLongExport.js')
  const input=new File([await(await fetch('/tone.webm')).blob()],'tone.webm',{type:'video/webm'})
  const settings={source:input,start:0,end:1,maxHeight:360,outputFormat:'mp4',options:{format:'wide',fit:'cover'}}
  const file=await renderTrim(settings)
  async function verify(blob){
   const raw=await blob.arrayBuffer(),data=new Uint8Array(raw)
   assert(blob.type==='video/mp4'&&data.length>1000&&String.fromCharCode(...data.slice(4,8))==='ftyp','Invalid MP4 container')
   const url=URL.createObjectURL(blob),v=document.createElement('video');v.muted=true;v.preload='auto'
   let ac
   try{
    await new Promise((resolve,reject)=>{v.onloadeddata=resolve;v.onerror=()=>reject(Error('MP4 cannot decode'));v.src=url})
    assert(v.videoWidth===640&&v.videoHeight===360,'MP4 resolution incorrect')
    ac=new AudioContext();const audio=await ac.decodeAudioData(raw.slice(0)),samples=audio.getChannelData(0),rms=Math.sqrt(samples.reduce((sum,n)=>sum+n*n,0)/samples.length)
    assert(rms>.01,'MP4 lost source audio')
    return {width:v.videoWidth,height:v.videoHeight,bytes:blob.size,audioRms:rms}
   }finally{v.pause();v.removeAttribute('src');v.load();URL.revokeObjectURL(url);if(ac)await ac.close()}
  }
  const regular=await verify(file)
  const chunks=[],sink=createLongChunkSink({async write(blob){chunks.push(blob)}})
  const result=await renderTrim({...settings,diskSink:sink})
  const streamed=new Blob(chunks,{type:result.type})
  assert(result.bytes===streamed.size,'MP4 direct sink bytes mismatch')
  return {mp4:regular,mp4DirectSink:await verify(streamed)}
 }
 if(suite==='quality'){
 const open=async url=>{const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';await new Promise((resolve,reject)=>{v.onloadeddata=resolve;v.onerror=()=>reject(Error('Video fixture cannot decode'));v.src=url});return v}
 const {drawPhoto}=await moduleAt('/src/services/nexoraPhoto.js')
 const {parseCubeLut}=await moduleAt('/src/services/nexoraCubeLut.js')
 const rows=Array.from({length:8},(_,i)=>[1-(i&1),1-((i>>1)&1),1-((i>>2)&1)].join(' '))
 const lut=parseCubeLut('LUT_3D_SIZE 2\n'+rows.join('\n'))
 const source=canvas(16,16),sc=source.getContext('2d')
 sc.fillStyle='#204080';sc.fillRect(0,0,8,16)
 const graded=canvas(16,16),lc=graded.getContext('2d')
 drawPhoto(lc,source,{},false,[],null,null,{lut,intensity:1})
 const target=pixel(lc,4,8)
 assert(target[0]===223&&target[1]===191&&target[2]===127&&target[3]===255,'Color Lab RGB output incorrect')
 assert(pixel(lc,12,8)[3]===0,'Color Lab lost transparency')
 const lutPng=await encode(graded,'image/png'),lutBitmap=await createImageBitmap(lutPng),decoded=canvas(16,16),decodedCtx=decoded.getContext('2d')
 decodedCtx.drawImage(lutBitmap,0,0);lutBitmap.close()
 assert(pixel(decodedCtx,4,8).join(',')===target.join(','),'LUT PNG differs from preview')
 drawPhoto(lc,source,{},true,[],null,null,{lut,intensity:1})
 assert(pixel(lc,4,8).join(',')==='32,64,128,255','Original comparison changed by LUT')
 drawPhoto(lc,source,{},false,[],null,null,{lut,intensity:0})
 assert(pixel(lc,4,8).join(',')==='32,64,128,255','Zero LUT intensity changed photo')
 assert(pixel(sc,4,8).join(',')==='32,64,128,255','LUT modified source')
 console.log('Color Lab photo LUT: preview, PNG, alpha, original and zero intensity verified')
 const {drawComposition}=await moduleAt('/src/services/sensacionesComposition.js')
 const videoFrame=canvas(32,16,'#204080'),videoOut=canvas(32,32),vc=videoOut.getContext('2d')
 drawComposition(vc,videoFrame,{fit:'contain',colorLab:{lut,intensity:1}})
 assert(pixel(vc,16,16).join(',')==='223,191,127,255','Video LUT changed RGB incorrectly')
 assert(pixel(vc,16,1).join(',')==='0,0,0,255','Video LUT altered letterboxing')
 drawComposition(vc,videoFrame,{fit:'contain',colorLab:{lut,intensity:0}})
 assert(pixel(vc,16,16).join(',')==='32,64,128,255','Zero video LUT intensity changed footage')
 drawComposition(vc,videoFrame,{fit:'contain'})
 assert(pixel(vc,16,16).join(',')==='32,64,128,255','Legacy video render changed')
 const oversized=canvas(1280,721)
 let blocked=false;try{drawComposition(oversized.getContext('2d'),videoFrame,{fit:'cover',colorLab:{lut,intensity:1,gpu:false}})}catch{blocked=true}
 assert(blocked,'Video LUT exceeded CPU resolution limit')
 const {tryGpuCubeLut,releaseGpuCubeLut}=await moduleAt('/src/services/nexoraGpuCubeLut.js')
 const gpu2=!!canvas(8,8).getContext('webgl2')
 const gpuFrame=canvas(16,16,'#204080'),gpuCtx=gpuFrame.getContext('2d')
 const lutGpu=tryGpuCubeLut(gpuCtx,lut,1,{x:0,y:0,width:16,height:16})
 if(gpu2){assert(lutGpu,'WebGL2 LUT failed');assert(pixel(gpuCtx,8,8).slice(0,3).every((v,i)=>Math.abs(v-[223,191,127][i])<=1),'GPU LUT RGB mismatch')}
 releaseGpuCubeLut(gpuCtx)
 const {renderTrim}=await moduleAt('/src/services/sensacionesTrim.js')
 const input=new File([await (await fetch('/red.webm')).blob()],'red.webm',{type:'video/webm'})
 const qualityExports=[],playbackFiles=[]
 for(const [quality,width] of [[360,640],[480,854],[720,1280],[1080,1920]]){
  let edited
  try{edited=await renderTrim({source:input,start:0,end:.65,maxHeight:quality,silent:true,options:{format:'wide',fit:'cover',...(quality===360?{colorLab:{lut,intensity:1}}:{})}})}
  catch(e){throw Error('Export '+quality+'p failed: '+e.message,{cause:e})}
  assert(edited.size>100,'Empty export at '+quality+'p')
  const editedUrl=URL.createObjectURL(edited);let player
  try{
   player=await open(editedUrl)
   assert(player.videoWidth===width&&player.videoHeight===quality,'Wrong exported dimensions at '+quality+'p: '+player.videoWidth+'x'+player.videoHeight)
   if(quality===360){const resultCanvas=canvas(32,32),rc=resultCanvas.getContext('2d');rc.drawImage(player,0,0,32,32);const sample=pixel(rc,16,16);assert(sample[1]>sample[0]+40&&sample[2]>sample[0]+40,'LUT not present in exported video')}
   qualityExports.push({quality,width,height:player.videoHeight,bytes:edited.size});if(quality===360||quality===720)playbackFiles.push(edited)
  }finally{player?.pause();player?.removeAttribute('src');player?.load();URL.revokeObjectURL(editedUrl)}
 }
 const {loadPlaybackSource,capturePlaybackState,resumePlaybackState}=await moduleAt('/src/services/nexoraPlaybackQuality.js')
 const playbackUrls=playbackFiles.map(file=>URL.createObjectURL(file));let player
 try{
  player=await open(playbackUrls[0]);await resumePlaybackState(player,{time:.25,volume:.4,muted:true,rate:1.5,playing:false})
  const state=capturePlaybackState(player)
  await loadPlaybackSource(player,playbackUrls[1]);await resumePlaybackState(player,state)
  assert(player.videoHeight===720&&Math.abs(player.currentTime-.25)<.08&&player.paused&&player.playbackRate===1.5&&Math.abs(player.volume-.4)<.01,'Playback quality switch did not preserve state: '+JSON.stringify({height:player.videoHeight,time:player.currentTime,duration:player.duration,paused:player.paused,rate:player.playbackRate,volume:player.volume}))
 }finally{player?.pause();player?.removeAttribute('src');player?.load();playbackUrls.forEach(url=>URL.revokeObjectURL(url))}
 return {photoLut:'verified',videoLutCompositor:'verified',lutGpu:lutGpu?'WebGL2 verified':'CPU fallback',qualityExports,playbackSwitch:'verified'}
 }
 const s={template:'before-after',split:.5,before:'',after:'',strength:0}
 drawMultiPhoto(ctx,[red,blue],s)
 const png=await encode(c,'image/png'),jpg=await encode(c,'image/jpeg')
 assert(png.type==='image/png'&&png.size>100,'PNG invalid');assert(jpg.type==='image/jpeg'&&jpg.size>100,'JPG invalid')
 for(const b of [png,jpg]){const bm=await createImageBitmap(b);const d=canvas(320,320),dc=d.getContext('2d');dc.drawImage(bm,0,0);bm.close();assert(pixel(dc,60,160)[0]>180&&pixel(dc,260,160)[2]>180,'Photo export lost a source')}
 const originals=[new File([png],'one.png',{type:png.type}),new File([jpg],'two.jpg',{type:jpg.type})]
 const backup=await makeMultiPhotoBackup(originals,s,2048);await verifyMultiPhotoSources(backup,originals)
 let refused=false;try{await verifyMultiPhotoSources(backup,[originals[1],originals[0]])}catch{refused=true}assert(refused,'Backup accepted wrong source order')
 const g=canvas(160,160,'#ee3030'),gc=g.getContext('2d');gc.fillStyle='#3030ee';gc.fillRect(0,80,160,80)
 const available=!!canvas(32,32).getContext('webgl')
 const gpu=tryGpuVignette(gc,.75)
 if(available){assert(gpu,'WebGL available but vignette failed');const top=pixel(gc,80,40),bottom=pixel(gc,80,120);assert(top[0]>top[2]&&bottom[2]>bottom[0],'WebGL flipped source');assert(pixel(gc,1,1)[0]<top[0],'WebGL vignette did not darken edge')}
 releaseGpuVignette(gc)
 const open=async url=>{const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';await new Promise((resolve,reject)=>{v.onloadeddata=resolve;v.onerror=()=>reject(Error('Video fixture cannot decode'));v.src=url});return v}
 const videos=await Promise.all(['/red.webm','/blue.webm'].map(open))
 const out=canvas(320,320)
 const blob=await recordMultiVideo({canvas:out,videos,settings:s,duration:1.4}).catch(e=>{throw Error('Silent multivideo: '+e.message,{cause:e})})
 assert(blob.size>500&&blob.type.startsWith('video/'),'Video export empty')
 const url=URL.createObjectURL(blob)
 try{
  const v=await open(url),d=canvas(320,320),dc=d.getContext('2d');dc.drawImage(v,0,0,320,320)
  const l=pixel(dc,60,160),r=pixel(dc,260,160)
  assert(l[0]>120&&l[0]>l[2]*1.5&&r[2]>120&&r[2]>r[0]*1.5,'Video export lost a source')
  v.pause();v.removeAttribute('src');v.load()
 }finally{URL.revokeObjectURL(url);videos.forEach(v=>{v.pause();v.removeAttribute('src');v.load()})}
 const {makeMultiVideoProject,verifyMultiVideoSources}=await moduleAt('/src/services/nexoraMultiVideoProject.js')
 const originalVideos=await Promise.all(['/red.webm','/blue.webm'].map(async (url,i)=>{const b=await (await fetch(url)).blob();return new File([b],'fixture-'+i+'.webm',{type:'video/webm'})}))
 const saved=await makeMultiVideoProject(originalVideos,{...s,split:.65},90,[.8,.3],[{id:'s1',assetId:'heart',x:.25,y:.25,size:.3}],[{id:'grain',amount:.4}]);assert(saved.requested===90&&saved.settings.split===.65&&saved.audioGains[0]===.8&&saved.stickers[0].assetId==='heart'&&saved.visualEffects[0].id==='grain','Multi-video project settings lost')
 await verifyMultiVideoSources(saved,originalVideos)
 let wrongVideo=false;try{await verifyMultiVideoSources(saved,[originalVideos[1],originalVideos[0]])}catch{wrongVideo=true}assert(wrongVideo,'Multi-video backup accepted wrong originals')
 const tracks=await Promise.all(['/tone.webm','/blue.webm'].map(open))
 let audioBlob,peak=0
 try{audioBlob=await recordMultiVideo({canvas:canvas(320,320),videos:tracks,settings:s,duration:1.2,audioGains:[1,0]}).catch(e=>{throw Error('Audio multivideo: '+e.message,{cause:e})})
  const aUrl=URL.createObjectURL(audioBlob);let ac,player
  try{player=await open(aUrl);ac=new AudioContext();await ac.resume();const src=ac.createMediaElementSource(player),an=ac.createAnalyser();an.fftSize=1024;src.connect(an);player.muted=false;await player.play()
   const samples=new Float32Array(an.fftSize)
   for(let i=0;i<10;i++){await new Promise(r=>setTimeout(r,70));an.getFloatTimeDomainData(samples);peak=Math.max(peak,Math.sqrt(samples.reduce((sum,v)=>sum+v*v,0)/samples.length))}
   assert(peak>.005,'Exported audio is silent')
  }finally{player?.pause();player?.removeAttribute('src');player?.load();if(ac)await ac.close();URL.revokeObjectURL(aUrl)}
 }finally{tracks.forEach(v=>{v.pause();v.removeAttribute('src');v.load()})}
 const {graphicExportCanvas}=await moduleAt('/src/services/nexoraGraphics.js')
 const stickerImage=await graphicExportCanvas('heart','#00ff00'),sticker={id:'smoke-sticker',assetId:'heart',x:.25,y:.25,size:.3,rotation:0,opacity:1}
 const overlayVideos=await Promise.all(['/red.webm','/blue.webm'].map(open))
 let overlayBlob
 try{overlayBlob=await recordMultiVideo({canvas:canvas(320,320),videos:overlayVideos,settings:s,duration:1.1,stickers:[sticker],stickerImages:new Map([[sticker.id,stickerImage]]),visualEffects:[{id:'film-bars',amount:.5}]}).catch(e=>{throw Error('Overlay multivideo: '+e.message,{cause:e})})
  const overlayUrl=URL.createObjectURL(overlayBlob);let overlayPlayer
  try{overlayPlayer=await open(overlayUrl);const frame=canvas(320,320),fc=frame.getContext('2d');fc.drawImage(overlayPlayer,0,0,320,320);const mark=pixel(fc,80,80),bar=pixel(fc,200,8),clear=pixel(fc,200,45);assert(mark[1]>mark[0]*1.1,'Video export omitted sticker overlay');assert(bar[0]+bar[1]+bar[2]<clear[0]+clear[1]+clear[2],'Video export omitted texture effect')}
  finally{overlayPlayer?.pause();overlayPlayer?.removeAttribute('src');overlayPlayer?.load();URL.revokeObjectURL(overlayUrl)}
 }finally{overlayVideos.forEach(v=>{v.pause();v.removeAttribute('src');v.load()})}
 return {pngBytes:png.size,jpgBytes:jpg.size,videoBytes:blob.size,videoType:blob.type,gpu:gpu?'WebGL verified':'Canvas fallback',backup:'verified',audioBytes:audioBlob.size,audioPeakRms:peak,multiVideoProject:'verified'}
}
try{
 server=createServer(async(req,res)=>{
  try{
   const path=new URL(req.url,'http://localhost').pathname
   if(path==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Nexora media smoke</title><body>Media smoke</body>');return}
   if(/^\/src\/services\/[a-zA-Z0-9]+(?:\.js)?$/.test(path)){res.setHeader('Content-Type','text/javascript');res.end(await readFile(join(root,path.slice(1)+(path.endsWith('.js')?'':'.js'))));return}
   if(/^\/(red|blue|tone)\.webm$/.test(path)){const b=Buffer.from(path==='/tone.webm'?toneFixture:videoFixtures[path.slice(1,-5)],'base64');res.setHeader('Content-Type','video/webm');res.setHeader('Content-Length',b.length);res.end(b);return}
   res.writeHead(404);res.end()
  }catch{res.writeHead(500);res.end()}
 })
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port
 chrome=spawn(chromeBin,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--user-data-dir='+join(tmp,'profile'),base],{stdio:'ignore'})
 let port
 for(let i=0;i<100&&!port;i++){try{port=(await readFile(join(tmp,'profile','DevToolsActivePort'),'utf8')).split('\n')[0]}catch{await sleep(100)}}
 if(!port)throw Error('Chrome CDP unavailable')
 let target
 for(let i=0;i<100&&!target;i++){try{target=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(t=>t.type==='page'&&t.url.startsWith(base))}catch{}if(!target)await sleep(100)}
 if(!target)throw Error('Chrome test page unavailable')
 socket=new WebSocket(target.webSocketDebuggerUrl)
 await new Promise((r,j)=>{socket.addEventListener('open',r,{once:true});socket.addEventListener('error',j,{once:true})})
 let response=null
 for(let attempt=0;attempt<6;attempt++){
  const id=attempt+1
  response=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Browser media smoke timed out')),45000)
   const onMessage=e=>{
    const message=JSON.parse(e.data)
    if(message.id===id){clearTimeout(timer);socket.removeEventListener('message',onMessage);resolve(message)}
   }
   socket.addEventListener('message',onMessage)
   socket.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression:'('+browserCheck.toString()+')('+JSON.stringify(suite)+')',awaitPromise:true,returnByValue:true}}))
  })
  if(response.error?.code===-32000&&/Execution context was destroyed/.test(response.error.message)){
   await sleep(150)
   continue
  }
  break
 }
 if(!response)throw Error('Chrome no devolvió una respuesta para la prueba multimedia.')
 if(response.error||response.result?.exceptionDetails)throw Error(JSON.stringify(response.error||response.result.exceptionDetails))
 console.log('Nexora real media smoke ('+suite+'):',JSON.stringify(response.result.result.value))
}finally{socket?.close();chrome?.kill('SIGTERM');server?.close();await sleep(300);await rm(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:250})}
