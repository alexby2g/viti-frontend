import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
// Load the pure ESM helper even if the root package is CommonJS.
const projectSource=await readFile(new URL('../src/services/sensacionesProject.js',import.meta.url),'utf8')
const projectUrl='data:text/javascript;base64,'+Buffer.from(projectSource).toString('base64')
const {parseSrt,timedTranscript,serializeSrt,captionAt,titleAlpha,projectSettings,cleanLayers,layerTransform,animatedLayer,snapPosition,cleanEffects,effectActive,keyPixels,normalizeMontage,moveMontage,resizeMontageClip,montageProject,restoreMontageProject,cleanSceneKeys,sceneAt,introLayers,lookPresets,productionPresets,productionCategories,findProductionPresets,productionTemplate,cleanPersonalProduction,cleanPersonalProductions,personalProductionTemplate,quickClipPlan,smartMontagePlan,smartMontageClips,isMontagePhoto,soundtrackOnsets,rhythmMontagePlan,transitionAt,creativeFilterModes,transitionModes,editorHistoryPush,timelineScale,clipAudioSettings,clipOutputDuration,clipGain,montagePosition,cleanOrientation,orientationDimensions,cleanEqualizer,eqBands,freezeSettings,makeFreezeClip,cleanClipLook,clipCompositionOptions,updateClipLook,montageImageBudget,duplicateMontageClip,copyClipSettings,pasteClipSettings,cleanSoundtrack,soundtrackGain,soundtrackPosition,soundtrackWindow,soundtrackState,renderedClipReplacement}=await import(projectUrl)
let source=await readFile(new URL('../src/services/sensacionesComposition.js',import.meta.url),'utf8')
source=source.replace("'./sensacionesProject.js'",JSON.stringify(projectUrl)).replace("'./nexoraCubeLut.js'",JSON.stringify(new URL('../src/services/nexoraCubeLut.js',import.meta.url).href)).replace("'./nexoraGpuCubeLut.js'",JSON.stringify(new URL('../src/services/nexoraGpuCubeLut.js',import.meta.url).href))
const {outputSize,normalizeSegments,drawComposition,drawCreativeOverlay,drawLayers,hitLayer,layerActive,secondaryTime,cameraGeometry}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
test('formats are bounded, even and preserve orientation',()=>{
  assert.deepEqual(outputSize(1920,1080,720,'wide'),[1280,720])
  assert.deepEqual(outputSize(1920,1080,720,'vertical'),[406,720])
  assert.deepEqual(outputSize(1920,1080,1080,'square'),[1080,1080])
  assert.deepEqual(outputSize(640,360,1080,'original'),[640,360])
})
test('sequence preserves selection order and allows reordered segments',()=>{
  const clips=[{start:4,end:6},{start:0,end:1}]
  assert.deepEqual(normalizeSegments(clips,8),clips)
})
test('rejects empty, invalid and oversized sequences',()=>{
  for(const bad of [[],[{start:0,end:.2}],[{start:-1,end:2}],[{start:0,end:9}],Array(13).fill({start:0,end:1})])assert.throws(()=>normalizeSegments(bad,8))
  assert.throws(()=>normalizeSegments([{start:0,end:301}],400))
})

test('SRT subtitles follow the output clock, not source order',()=>{
  const cues=parseSrt('1\n00:00:00,500 --> 00:00:02,000\nHola\n\n2\n00:00:02,000 --> 00:00:03,000\nAdiós')
  assert.equal(captionAt(cues,.49),'')
  assert.equal(captionAt(cues,.5),'Hola')
  assert.equal(captionAt(cues,2),'Adiós')
  assert.equal(captionAt(cues,3),'')
  assert.throws(()=>parseSrt('00:00:00,000 --> 00:00:02,000\na\n\n00:00:01,000 --> 00:00:03,000\nb'))
  assert.throws(()=>parseSrt('00:99:00,000 --> 00:99:01,000\na'))
})
test('title fades are bounded',()=>{
  assert.equal(titleAlpha('fade',0,2),0)
  assert.equal(titleAlpha('fade',1,2),1)
  assert.equal(titleAlpha('slide',2,2),0)
  assert.equal(titleAlpha('none',0,2),1)
})
test('portable projects accept only supported options and validated ranges',()=>{
  const p={format:'sensaciones-video-lab-v1',source:{name:'demo.mp4',size:1024,duration:6},settings:{selection:{start:0,end:4},clips:[{start:2,end:4}],speed:2,brightness:90,filter:'unknown',captions:''}}
  const s=projectSettings(p)
  assert.equal(s.speed,2);assert.equal(s.brightness,1.5);assert.equal(s.filter,'normal')
  assert.deepEqual(s.clips,[{start:2,end:4}])
  p.settings.clips=[{start:2,end:8}]
  assert.throws(()=>projectSettings(p))
})

test('monitor and export compositor applies live hue and other color settings',()=>{
  const calls=[]
  const ctx={canvas:{width:640,height:360},save(){},restore(){},fillRect(){},drawImage(){calls.push(this.filter)},filter:'none'}
  const video={videoWidth:640,videoHeight:360}
  drawComposition(ctx,video,{brightness:1.2,contrast:.9,saturation:1.4,hue:75,filter:'warm'})
  assert.match(calls[0],/brightness\(1.2\).*contrast\(0.9\).*saturate\(1.4\).*hue-rotate\(75deg\).*sepia/)
  drawComposition(ctx,video,{hue:999})
  assert.match(calls[1],/hue-rotate\(180deg\)/)
  drawComposition(ctx,video,{})
  assert.match(calls[2],/hue-rotate\(0deg\)/)
})
test('saved projects keep hue and old projects default to neutral hue',()=>{
  const p={format:'sensaciones-video-lab-v1',source:{name:'demo.mp4',size:1024,duration:6},settings:{selection:{start:0,end:4},clips:[],captions:''}}
  assert.equal(projectSettings(p).hue,0)
  p.settings.hue=-70
  assert.equal(projectSettings(p).hue,-70)
  p.settings.hue=999
  assert.equal(projectSettings(p).hue,180)
})

test('free layers preserve normalized coordinates and reject unsafe images',()=>{
  const l={id:'layer-1',type:'text',name:'Title',text:'Sensaciones',x:.8,y:.2,size:.07,rotation:30,opacity:.5,start:1,end:3,color:'#ff681e',font:'serif'}
  const [clean]=cleanLayers([l])
  assert.equal(clean.x,.8);assert.equal(clean.y,.2);assert.equal(clean.rotation,30);assert.equal(clean.color,'#ff681e')
  assert.throws(()=>cleanLayers([l,l]))
  assert.throws(()=>cleanLayers([{...l,type:'image',data:'https://example.com/sticker.png'}]))
  assert.throws(()=>cleanLayers([{...l,type:'image',data:'data:image/svg+xml;base64,AAAA'}]))
  assert.throws(()=>cleanLayers([{...l,end:0}]))
  assert.equal(layerActive(clean,1),true);assert.equal(layerActive(clean,3),false)
})
test('rotated layer hit test selects topmost visible object',()=>{
  const ctx={canvas:{width:800,height:400}}
  const layers=cleanLayers([0,1].map(i=>({id:'layer-'+i,type:'image',data:'data:image/png;base64,AAAA',x:.7,y:.3,size:.5,rotation:90,opacity:1,start:i,end:3})))
  const image={width:200,height:100},images=new Map(layers.map(l=>[l.id,image]))
  assert.equal(hitLayer(ctx,layers,images,.5,560,120),'layer-0')
  assert.equal(hitLayer(ctx,layers,images,1.5,560,120),'layer-1')
  assert.equal(hitLayer(ctx,layers,images,1.5,560,210),'layer-1')
  assert.equal(hitLayer(ctx,layers,images,1.5,650,120),null)
  assert.equal(hitLayer(ctx,layers,images,3,560,120),null)
})
test('image layers are composited at the requested time and geometry',()=>{
  const calls=[]
  const ctx={canvas:{width:800,height:400},save(){},restore(){},translate(...v){calls.push(['translate',...v])},rotate(v){calls.push(['rotate',v])},drawImage(...v){calls.push(['image',...v])}}
  const layer=cleanLayers([{id:'img',type:'image',data:'data:image/png;base64,AAAA',x:.7,y:.3,size:.5,rotation:90,opacity:.5,start:1,end:3}])[0]
  const image={width:200,height:100},images=new Map([['img',image]])
  drawLayers(ctx,[layer],images,0);assert.equal(calls.length,0)
  drawLayers(ctx,[layer],images,2)
  assert.deepEqual(calls,[['translate',560,120],['rotate',Math.PI/2],['image',image,-100,-50,200,100]])
  assert.equal(ctx.globalAlpha,.5)
})
test('old projects default to original title and caption positions',()=>{
  const p={format:'sensaciones-video-lab-v1',source:{name:'demo.mp4',size:1024,duration:6},settings:{selection:{start:0,end:4},clips:[],captions:''}}
  const s=projectSettings(p)
  assert.deepEqual(s.layers,[]);assert.equal(s.titleY,.16);assert.equal(s.captionY,.84)
  p.settings.captionY=.4;p.settings.titleX=.75
  assert.equal(projectSettings(p).captionY,.4);assert.equal(projectSettings(p).titleX,.75)
})

test('keyframes interpolate position, scale, rotation and opacity',()=>{
  const [layer]=cleanLayers([{id:'moving',type:'text',text:'Hola',start:0,end:4,keyframes:[{time:0,x:.1,y:.2,size:.1,rotation:0,opacity:1},{time:4,x:.9,y:.6,size:.3,rotation:90,opacity:0}]}])
  const mid=layerTransform(layer,2)
  assert.equal(mid.x,.5);assert.ok(Math.abs(mid.y-.4)<1e-9);assert.equal(mid.size,.2);assert.equal(mid.rotation,45);assert.equal(mid.opacity,.5)
  assert.equal(layerTransform(layer,5).x,.9)
})
test('entrance and exit animation respect time and preserve old layers',()=>{
  const [layer]=cleanLayers([{id:'a',type:'text',start:1,end:5,opacity:1,size:.2,enter:'fade',exit:'zoom',animationSeconds:1}])
  assert.equal(animatedLayer(layer,1).opacity,0)
  assert.equal(animatedLayer(layer,2).opacity,1)
  assert.ok(Math.abs(animatedLayer(layer,4.5).size-.115)<1e-9)
  const [old]=cleanLayers([{id:'old',type:'text',start:0,end:2,x:.8}])
  assert.equal(animatedLayer(old,1).x,.8);assert.equal(old.enter,'none')
})
test('keyframes reject duplicates and invalid times',()=>{
  const l={id:'a',type:'text',start:0,end:4}
  assert.throws(()=>cleanLayers([{...l,keyframes:[{time:1},{time:1}]}]))
  assert.throws(()=>cleanLayers([{...l,keyframes:[{time:301}]}]))
  assert.deepEqual(snapPosition(.493),{value:.5,guide:.5})
  assert.deepEqual(snapPosition(.493,false),{value:.493,guide:null})
})

test('composition settings remain bounded and old projects keep effects disabled',()=>{
  const base=cleanEffects()
  assert.equal(base.pip.enabled,false);assert.equal(base.blur.enabled,false)
  const e=cleanEffects({pip:{enabled:true,x:2,y:-2,key:'green',start:2,end:5,mask:'circle'},blur:{enabled:true,strength:100}})
  assert.equal(e.pip.x,1);assert.equal(e.pip.y,0);assert.equal(e.pip.mask,'circle');assert.equal(e.blur.strength,40)
  assert.equal(effectActive(e.pip,1),false);assert.equal(effectActive(e.pip,2),true);assert.equal(effectActive(e.pip,5),false)
  assert.equal(secondaryTime({duration:2},e.pip,3),1);assert.equal(secondaryTime({duration:2},e.pip,4),null)
})
test('chroma removes the dominant key color while preserving neutral and opposite colors',()=>{
  const input=new Uint8ClampedArray([0,255,0,255,255,0,0,255,128,128,128,255,0,0,255,128])
  keyPixels(input,'green',.3,.15)
  assert.equal(input[3],0);assert.equal(input[7],255);assert.equal(input[11],255);assert.equal(input[15],128)
  keyPixels(input,'blue',.3,.15);assert.equal(input[15],0)
})
test('chroma edge softness preserves partially transparent pixels',()=>{
  const pixels=new Uint8ClampedArray([0,96,0,255])
  keyPixels(pixels,'green',.3,.15)
  assert.ok(pixels[3]>0&&pixels[3]<255);assert.ok(pixels[1]<96)
})

test('multi-file montage preserves order, file identity and independent trim ranges',()=>{
  const a={name:'a.mp4',size:1000,type:'video/mp4'},b={name:'b.webm',size:1000,type:'video/webm'}
  const clips=[{file:a,duration:5,start:1,end:3},{file:b,duration:10,start:4,end:7}]
  const valid=normalizeMontage(clips)
  assert.equal(valid[0].file,a);assert.equal(valid[1].file,b)
  assert.deepEqual(valid.map(c=>c.end-c.start),[2,3])
  assert.equal(moveMontage(valid,0,1)[0].file,b)
  assert.equal(valid[0].file,a)
})
test('montage rejects unsupported files, invalid trims and duration overflow',()=>{
  const file={size:1024,type:'video/mp4'},clip={file,duration:400,start:0,end:200}
  assert.throws(()=>normalizeMontage(Array.from({length:10},()=>clip)))
  assert.throws(()=>normalizeMontage([{...clip,end:.2}]))
  assert.throws(()=>normalizeMontage([{...clip,end:401}]))
  assert.throws(()=>normalizeMontage([{...clip,file:{size:1024,type:'image/png'}}]))
  assert.throws(()=>normalizeMontage([{...clip,file:{size:2147483649,type:'video/mp4'}}]))
  assert.throws(()=>normalizeMontage([]))
})
test('direct trim handles cannot reverse a clip or extend beyond source',()=>{
  const c={duration:10,start:2,end:6}
  assert.equal(resizeMontageClip(c,'start',99).start,5.5)
  assert.equal(resizeMontageClip(c,'start',-2).start,0)
  assert.equal(resizeMontageClip(c,'end',-2).end,2.5)
  assert.equal(resizeMontageClip(c,'end',99).end,10)
  assert.equal(c.start,2);assert.equal(c.end,6)
})

test('camera geometry zoom and pan preserve frame bounds and neutral defaults',()=>{
  assert.deepEqual(cameraGeometry(1280,720,1280,720),[0,0,1280,720])
  assert.deepEqual(cameraGeometry(1280,720,1280,720,{cameraZoom:2,cameraX:1,cameraY:-1}),[0,-720,2560,1440])
})
test('montage project restores multiple source ranges, duplicate clips and output settings',()=>{
  const a={file:{name:'a.mp4',size:1000,type:'video/mp4'},duration:5,start:0,end:5}
  const b={file:{name:'b.webm',size:2000,type:'video/webm'},duration:8,start:0,end:8}
  const original=[{...b,start:1,end:4},{...a,start:2,end:3},{...b,start:4,end:6}]
  const raw=montageProject(original,{quality:1080,formatMode:'vertical',transition:'fade',silent:true})
  const restored=restoreMontageProject(JSON.parse(JSON.stringify(raw)),[a,b])
  assert.deepEqual(restored.clips.map(c=>[c.file.name,c.start,c.end]),[['b.webm',1,4],['a.mp4',2,3],['b.webm',4,6]])
  assert.equal(restored.settings.quality,1080)
  assert.equal(restored.settings.silent,true)
  assert.throws(()=>restoreMontageProject(raw,[a]))
  assert.throws(()=>restoreMontageProject({...raw,clips:[{...raw.clips[0],end:99}]},[a,b]))
})

const audioSource=await readFile(new URL('../src/services/sensacionesAudio.js',import.meta.url),'utf8')
const {peakEnvelope,sequenceWaveform,additionalWaveform,silenceEnvelope,silencePlan,musicalOnsets}=await import('data:text/javascript;base64,'+Buffer.from(audioSource).toString('base64'))
test('audio peaks reflect channel amplitudes rather than invented waveform',()=>{
  assert.deepEqual(peakEnvelope([new Float32Array([0,.25,-.5,1]),new Float32Array([0,.5,0,.25])],2),[.5,1])
  assert.deepEqual(peakEnvelope([],2),[])
})
test('timeline waveform follows selected and reordered source ranges',()=>{
  const wave={duration:4,peaks:[.1,.2,.3,.4]}
  assert.deepEqual(sequenceWaveform(wave,[{start:2,end:4},{start:0,end:2}],4),[.3,.4,.1,.2])
})
test('narration stays silent after ending while optional music repeats',()=>{
  const wave={duration:2,peaks:[.25,.75]}
  assert.deepEqual(additionalWaveform(wave,4,false,4),[.25,.75,0,0])
  assert.deepEqual(additionalWaveform(wave,4,true,4),[.25,.75,.25,.75])
})

test('animated camera and color interpolate and preserve neutral projects',()=>{
 const keys=cleanSceneKeys([{time:4,cameraZoom:2,cameraX:1,hue:80},{time:0,cameraZoom:1,cameraX:-1,hue:0}])
 assert.equal(sceneAt(keys,2).cameraZoom,1.5)
 assert.equal(sceneAt(keys,2).cameraX,0)
 assert.equal(sceneAt(keys,2).hue,40)
 assert.equal(sceneAt(keys,1).cameraZoom,1.15625)
 assert.equal(sceneAt([],3,{cameraZoom:1.7}).cameraZoom,1.7)
 assert.equal(sceneAt(keys,9).cameraZoom,2)
 assert.throws(()=>cleanSceneKeys([{time:1},{time:1}]))
 assert.throws(()=>cleanSceneKeys([{time:301}]))
})
test('intro templates add editable timed layers and keep colors bounded',()=>{
 let id=0
 const layers=introLayers('brand',2,()=>String(++id))
 assert.equal(layers.length,2)
 assert.equal(layers[0].text,'NEXORA STUDIO')
 assert.equal(layers[0].end,2)
 assert.equal(layers[1].enter,'fade')
 assert.equal(introLayers('unknown',4,()=>String(++id)).length,0)
 assert.equal(lookPresets.length,6)
 assert.equal(introLayers('social',30,()=>String(++id))[0].end,5)
})
test('old project without scene keyframes loads normally',()=>{
 const raw={format:'sensaciones-video-lab-v1',source:{name:'a.mp4',size:10,duration:8},settings:{selection:{start:0,end:4},clips:[]}}
 assert.deepEqual(projectSettings(raw).sceneKeys,[])
 raw.settings.sceneKeys=[{time:0,cameraZoom:2},{time:4,cameraZoom:5}]
 assert.equal(projectSettings(raw).sceneKeys[1].cameraZoom,3)
})

test('transition envelope is bounded in output time',()=>{
 assert.equal(transitionAt('cut',0,4),0)
 assert.equal(transitionAt('flash',0,4),1)
 assert.equal(transitionAt('flash',.25,4),.5)
 assert.equal(transitionAt('shutter',2,4),0)
 assert.equal(transitionAt('shutter',4,4),1)
 assert.equal(transitionAt('invalid',0,4),0)
 assert.equal(transitionAt('fade',.1,.3),0)
})
test('white flash and horizontal shutter draw distinct transition frames',()=>{
 const calls=[],ctx={canvas:{width:800,height:400},save(){},restore(){},fillRect(...r){calls.push([this.fillStyle,...r])},drawImage(){}}
 drawComposition(ctx,{videoWidth:800,videoHeight:400},{transition:'flash'},null,.5)
 assert.deepEqual(calls.at(-1),['rgba(255,255,255,0.5)',0,0,800,400])
 drawComposition(ctx,{videoWidth:800,videoHeight:400},{transition:'shutter'},null,.5)
 assert.deepEqual(calls.slice(-2),[['#000',0,0,800,100],['#000',0,300,800,100]])
})
test('bounded undo history and timeline zoom',()=>{
 let history=[]
 for(let i=0;i<30;i++)history=editorHistoryPush(history,String(i))
 assert.equal(history.length,20);assert.equal(history[0],'10')
 assert.equal(editorHistoryPush(history,'29'),history)
 assert.equal(timelineScale(9),4);assert.equal(timelineScale(0),1)
})
test('new transition settings round trip through montage and editor projects',()=>{
 const file={name:'a.mp4',type:'video/mp4',size:1024}
 const clip={file,duration:4,start:0,end:4}
 const project=montageProject([clip],{transition:'shutter'})
 assert.equal(restoreMontageProject(project,[clip]).settings.transition,'shutter')
 const raw={format:'sensaciones-video-lab-v1',source:{name:file.name,size:file.size,duration:4},settings:{selection:{start:0,end:4},clips:[],transition:'flash'}}
 assert.equal(projectSettings(raw).transition,'flash')
})

test('individual clip speed determines output duration and timeline seeking',()=>{
 const clips=[{start:2,end:6,speed:2},{start:10,end:14,speed:.5}]
 assert.equal(clipOutputDuration(clips[0]),2)
 assert.equal(clipOutputDuration(clips[1]),8)
 assert.deepEqual(montagePosition(clips,1),{index:0,sourceTime:4})
 assert.deepEqual(montagePosition(clips,2),{index:1,sourceTime:10})
 assert.deepEqual(montagePosition(clips,6),{index:1,sourceTime:12})
 assert.deepEqual(montagePosition(clips,99),{index:1,sourceTime:14})
 assert.equal(montagePosition([],0),null)
})
test('per-clip audio fades use output seconds and remain bounded',()=>{
 const c={start:0,end:8,speed:2,volume:.8,fadeIn:1,fadeOut:1}
 assert.equal(clipGain(c,0),0)
 assert.equal(clipGain(c,1),.4)
 assert.equal(clipGain(c,4),.8)
 assert.equal(clipGain(c,7),.4)
 assert.equal(clipGain(c,8),0)
 assert.deepEqual(clipAudioSettings({speed:5,volume:9,fadeIn:-1,fadeOut:10}),{speed:1,volume:1,fadeIn:0,fadeOut:3})
 assert.equal(clipGain({start:0,end:4},2),1)
})
test('montage speed and sound round trip and old projects keep neutral values',()=>{
 const file={name:'a.mp4',size:1024,type:'video/mp4'},clip={file,duration:8,start:0,end:8,speed:2,volume:.4,fadeIn:.5,fadeOut:1}
 const saved=montageProject([clip])
 const restored=restoreMontageProject(saved,[{file,duration:8,start:0,end:8}]).clips[0]
 assert.deepEqual(clipAudioSettings(restored),{speed:2,volume:.4,fadeIn:.5,fadeOut:1})
 const old={...saved,clips:[{name:file.name,size:file.size,type:file.type,duration:8,start:0,end:8}]}
 assert.deepEqual(clipAudioSettings(restoreMontageProject(old,[clip]).clips[0]),{speed:1,volume:1,fadeIn:0,fadeOut:0})
 assert.throws(()=>normalizeMontage([{...clip,duration:1000,end:1000,speed:.5}]))
 assert.equal(clipOutputDuration(normalizeMontage([{...clip,duration:400,end:400,speed:2}])[0]),200)
})

test('orientation swaps dimensions at quarter turns and validates old project defaults',()=>{
 assert.deepEqual(orientationDimensions(1920,1080,{rotation:90}),[1080,1920])
 assert.deepEqual(orientationDimensions(1920,1080,{rotation:270}),[1080,1920])
 assert.deepEqual(orientationDimensions(1920,1080,{rotation:180}),[1920,1080])
 assert.deepEqual(cleanOrientation({rotation:45,mirrorX:true,mirrorY:'true'}),{rotation:0,mirrorX:true,mirrorY:false})
 const raw={format:'sensaciones-video-lab-v1',source:{name:'a.mp4',size:100,duration:4},settings:{selection:{start:0,end:4},clips:[]}}
 assert.deepEqual(projectSettings(raw).orientation,{rotation:0,mirrorX:false,mirrorY:false})
 assert.deepEqual(projectSettings(raw).equalizer,{bass:0,mid:0,treble:0})
})
test('rotated video is centered and mirrored in output coordinates without changing text layers',()=>{
 const ops=[],ctx={canvas:{width:400,height:800},save(){ops.push(['save'])},restore(){ops.push(['restore'])},fillRect(){},translate(...a){ops.push(['translate',...a])},scale(...a){ops.push(['scale',...a])},rotate(...a){ops.push(['rotate',...a])},drawImage(v,...a){ops.push(['draw',...a])}}
 drawComposition(ctx,{videoWidth:800,videoHeight:400},{orientation:{rotation:90,mirrorX:true}})
 assert.deepEqual(ops.find(x=>x[0]==='translate'),['translate',200,400])
 assert.deepEqual(ops.find(x=>x[0]==='scale'),['scale',-1,1])
 assert.deepEqual(ops.find(x=>x[0]==='rotate'),['rotate',Math.PI/2])
 assert.deepEqual(ops.find(x=>x[0]==='draw'),['draw',-400,-200,800,400])
})
test('equalizer validates three bands, limits gain and restores project settings',()=>{
 assert.deepEqual(cleanEqualizer({bass:20,mid:-20,treble:'5'}),{bass:12,mid:-12,treble:0})
 assert.deepEqual(eqBands.map(b=>b.frequency),[120,1000,6000])
 const raw={format:'sensaciones-video-lab-v1',source:{name:'a.mp4',size:100,duration:4},settings:{selection:{start:0,end:4},clips:[],orientation:{rotation:270,mirrorY:true},equalizer:{bass:5,mid:-2,treble:3}}}
 const saved=projectSettings(JSON.parse(JSON.stringify(raw)))
 assert.deepEqual(saved.orientation,{rotation:270,mirrorX:false,mirrorY:true})
 assert.deepEqual(saved.equalizer,{bass:5,mid:-2,treble:3})
})

test('freeze is an independent silent clip with a bounded duration and fixed source time',()=>{
 const file={name:'a.mp4',size:1024,type:'video/mp4'},video={id:'a',file,duration:12,start:2,end:8,speed:2,volume:1}
 const fixed=makeFreezeClip(video,5,'b')
 assert.equal(fixed.kind,'freeze');assert.equal(fixed.freezeAt,5);assert.equal(fixed.id,'b')
 assert.equal(clipOutputDuration(fixed),3);assert.equal(clipGain(fixed,5),0)
 assert.equal(video.kind,undefined)
 assert.deepEqual(montagePosition([video,fixed,video],4.5),{index:1,sourceTime:5,holdTime:1.5})
 assert.deepEqual(montagePosition([video,fixed,video],6),{index:2,sourceTime:2})
 assert.equal(resizeMontageClip(fixed,'end',10),fixed)
 assert.equal(makeFreezeClip(fixed,5,'c'),null)
})
test('frozen frames round trip through portable projects with legacy neutral defaults',()=>{
 const file={name:'a.mp4',size:1024,type:'video/mp4'},video={file,duration:8,start:0,end:8}
 const fixed=makeFreezeClip(video,3.25,'b')
 const project=montageProject([video,{...fixed,holdSeconds:7}])
 const restored=restoreMontageProject(JSON.parse(JSON.stringify(project)),[video]).clips
 assert.equal(restored[0].kind,'video')
 assert.equal(restored[1].freezeAt,3.25);assert.equal(restored[1].holdSeconds,7)
 assert.equal(clipGain(restored[1],3.25),0)
 assert.deepEqual(freezeSettings({kind:'freeze',duration:8,freezeAt:50,holdSeconds:99}),{kind:'freeze',freezeAt:7.96,holdSeconds:10})
 assert.throws(()=>normalizeMontage([{...video,duration:1800,end:1800},fixed]))
})

test('non-destructive clip looks persist independently and preserve shared output settings',()=>{
 const file={name:'a.mp4',size:1024,type:'video/mp4'},base={file,duration:8,start:0,end:8}
 const look=cleanClipLook({brightness:1.2,cameraZoom:2,filter:'warm',orientation:{rotation:90,mirrorX:true}})
 const saved=montageProject([{...base,look},{...base,look:null}])
 const restored=restoreMontageProject(JSON.parse(JSON.stringify(saved)),[base]).clips
 assert.deepEqual(restored[0].look,look);assert.equal(restored[1].look,null)
 const shared={format:'wide',transition:'fade',fit:'contain'}
 assert.equal(clipCompositionOptions(shared,restored[0]).format,'wide')
 assert.equal(clipCompositionOptions(shared,restored[0]).orientation.rotation,90)
 assert.equal(clipCompositionOptions(shared,restored[0]).brightness,1.2)
 assert.equal(clipCompositionOptions(shared,restored[1]),shared)
 assert.equal(clipCompositionOptions(shared,restored[0]).transition,'fade')
 assert.equal(cleanClipLook({cameraZoom:99}).cameraZoom,3)
 assert.equal(cleanClipLook(null),null)
})
test('frozen frames inherit non-destructive visual corrections',()=>{
 const file={name:'a.mp4',size:1024,type:'video/mp4'},clip={file,duration:8,start:0,end:8,look:cleanClipLook({filter:'mono'})}
 const frozen=makeFreezeClip(clip,2,'fixed')
 assert.equal(normalizeMontage([frozen])[0].look.filter,'mono')
 assert.equal(clipOutputDuration(frozen),3)
})

test('clip trim and title changes remain independent and undoable',()=>{
 const file={name:'a.mp4',size:1024,type:'video/mp4'},a={id:'a',file,duration:10,start:0,end:10},b={...a,id:'b'}
 const next=updateClipLook([a,b],'a',{title:'Sensaciones',subtitle:'Presentación',titleAnimation:'fade',titleX:.3},{start:2,end:6})
 assert.equal(a.start,0);assert.equal(next[0].start,2);assert.equal(next[0].end,6);assert.equal(next[1],b)
 assert.equal(next[0].look.title,'Sensaciones')
 assert.equal(next[0].look.titleX,.3)
 assert.throws(()=>updateClipLook([a,b],'a',null,{start:9,end:11}))
 assert.throws(()=>updateClipLook([a,b],'missing',null))
 const saved=montageProject(next),restored=restoreMontageProject(saved,[a]).clips
 assert.equal(restored[0].look.subtitle,'Presentación')
 assert.equal(restored[0].look.titleAnimation,'fade')
 assert.equal(restored[0].start,2)
 assert.equal(restored[1].look,null)
})

test('per-clip text and image layers retain animation and independent timing',()=>{
 const file={name:'a.mp4',size:1024,type:'video/mp4'},a={id:'a',file,duration:8,start:0,end:8},b={...a,id:'b'}
 const image={id:'sticker1',type:'image',data:'data:image/png;base64,AAAA',start:0,end:4,enter:'fade'}
 const textLayer={id:'title1',type:'text',text:'Hola',start:1,end:3,x:.2}
 const look={layers:[image,textLayer],sceneKeys:[{time:0,cameraZoom:1},{time:4,cameraZoom:2}]}
 const next=updateClipLook([a,b],'a',look)
 assert.equal(next[0].look.layers.length,2)
 assert.equal(next[0].look.layers[0].data,image.data)
 assert.equal(next[0].look.layers[1].x,.2)
 assert.equal(next[1],b)
 const saved=montageProject(next),restored=restoreMontageProject(JSON.parse(JSON.stringify(saved)),[a]).clips
 assert.equal(restored[0].look.layers[0].enter,'fade')
 assert.equal(restored[0].look.sceneKeys[1].cameraZoom,2)
 assert.equal(restored[1].look,null)
 const opts=clipCompositionOptions({},restored[0])
 assert.equal(opts.layers[1].text,'Hola');assert.equal(sceneAt(opts.sceneKeys,2).cameraZoom,1.5)
})
test('montage rejects excessive embedded images without mutating original clips',()=>{
 const file={name:'a.mp4',size:1024,type:'video/mp4'},a={id:'a',file,duration:8,start:0,end:8}
 const data='data:image/png;base64,'+'A'.repeat(1200000)
 const layers=Array.from({length:8},(_,i)=>({id:'i'+i,type:'image',data,start:0,end:4}))
 assert.ok(data.length*layers.length>montageImageBudget)
 assert.throws(()=>updateClipLook([a],'a',{layers}))
 assert.equal(a.look,undefined)
})

test('duplicate retains source reference but isolates visual settings and respects sequence limits',()=>{
 const file={name:'a.mp4',size:1024,type:'video/mp4'},a={id:'a',file,duration:10,start:1,end:5,look:cleanClipLook({title:'Original',layers:[{id:'t',type:'text',text:'Hola',start:0,end:2}]})}
 const next=duplicateMontageClip([a],'a','b')
 assert.equal(next.length,2);assert.equal(next[0],a);assert.equal(next[1].file,file);assert.equal(next[1].id,'b')
 next[1].look.layers[0].text='Cambio';assert.equal(a.look.layers[0].text,'Hola')
 assert.throws(()=>duplicateMontageClip([a],'a','a'))
 assert.throws(()=>duplicateMontageClip(Array.from({length:12},(_,i)=>({...a,id:String(i)})),'0','new'))
})
test('paste visual and audio settings independently without changing the target source or range',()=>{
 const a={id:'a',file:{name:'a.mp4',size:100,type:'video/mp4'},duration:8,start:0,end:4,speed:2,volume:.4,fadeIn:1,look:cleanClipLook({title:'Look',cameraZoom:2})}
 const b={id:'b',file:{name:'b.mp4',size:200,type:'video/mp4'},duration:10,start:2,end:6,speed:1,volume:.8}
 const copied=copyClipSettings(a),visual=pasteClipSettings([a,b],'b',copied,'visual')[1]
 assert.equal(visual.file,b.file);assert.equal(visual.start,2);assert.equal(visual.end,6);assert.equal(visual.speed,1);assert.equal(visual.volume,.8);assert.equal(visual.look.title,'Look')
 const audio=pasteClipSettings([a,b],'b',copied,'audio')[1]
 assert.equal(audio.look,undefined);assert.equal(audio.speed,2);assert.equal(audio.volume,.4);assert.equal(audio.fadeIn,1)
 assert.equal(pasteClipSettings([a,b],'b',copied,'all')[1].look.cameraZoom,2)
 assert.equal(b.look,undefined)
 assert.throws(()=>pasteClipSettings([a,{...b,kind:'freeze',freezeAt:3,holdSeconds:2}],'b',copied,'all'))
})

test('soundtrack settings persist without embedding audio and old projects keep defaults',()=>{
 const file={name:'clip.mp4',size:200,type:'video/mp4'},c={file,duration:8,start:0,end:8}
 const settings={attachment:{name:'music.mp3',size:1024,data:'ignored'},volume:.6,loop:false,fadeIn:1,fadeOut:2}
 const project=montageProject([c],{soundtrack:settings})
 const restored=restoreMontageProject(JSON.parse(JSON.stringify(project)),[c])
 assert.deepEqual(restored.settings.soundtrack,{attachment:{name:'music.mp3',size:1024},volume:.6,loop:false,fadeIn:1,fadeOut:2,offset:0,sourceStart:0,sourceEnd:null})
 assert.deepEqual(montageProject([c]).settings.soundtrack,cleanSoundtrack())
 assert.equal(cleanSoundtrack({attachment:{name:'bad.mp3',size:999999999}}).attachment,null)
})
test('soundtrack gain follows montage time with overlapping fades',()=>{
 const a={volume:.8,fadeIn:2,fadeOut:2}
 assert.equal(soundtrackGain(a,0,10),0)
 assert.equal(soundtrackGain(a,1,10),.4)
 assert.equal(soundtrackGain(a,5,10),.8)
 assert.equal(soundtrackGain(a,9,10),.4)
 assert.equal(soundtrackGain(a,10,10),0)
 assert.equal(soundtrackGain(a,1,2),.4)
 assert.equal(soundtrackGain(a,-1,10),0)
})
test('soundtrack looping and one-shot playback map to the correct audio time',()=>{
 assert.equal(soundtrackPosition(7,4,true),3)
 assert.equal(soundtrackPosition(4,4,true),0)
 assert.equal(soundtrackPosition(3,4,false),3)
 assert.equal(soundtrackPosition(4,4,false),null)
 assert.equal(soundtrackPosition(7,0,true),null)
})

test('positioned soundtrack stays silent before its offset and after its trimmed range',()=>{
 const s={offset:3,sourceStart:5,sourceEnd:9,loop:false,volume:.8,fadeIn:1,fadeOut:1}
 assert.deepEqual(soundtrackWindow(s,20,12),{start:5,end:9,offset:3,length:4,outputLength:4})
 assert.deepEqual(soundtrackState(s,2,20,12),{position:null,gain:0})
 assert.deepEqual(soundtrackState(s,3.5,20,12),{position:5.5,gain:.4})
 assert.deepEqual(soundtrackState(s,5,20,12),{position:7,gain:.8})
 assert.deepEqual(soundtrackState(s,6.5,20,12),{position:8.5,gain:.4})
 assert.deepEqual(soundtrackState(s,7,20,12),{position:null,gain:0})
})
test('trimmed loop restarts within source interval, clipped to final montage',()=>{
 const s={offset:2,sourceStart:3,sourceEnd:5,loop:true,volume:1}
 assert.deepEqual(soundtrackState(s,4.5,8,9),{position:3.5,gain:1})
 assert.equal(soundtrackWindow(s,8,9).outputLength,7)
 assert.deepEqual(soundtrackState(s,9,8,9),{position:null,gain:0})
 assert.equal(soundtrackWindow({...s,sourceEnd:2},8,9),null)
 assert.equal(soundtrackWindow({...s,offset:9},8,9),null)
})
test('audio placement survives project recovery and legacy soundtrack starts from zero',()=>{
 const c={file:{name:'a.mp4',size:100,type:'video/mp4'},duration:10,start:0,end:10}
 const soundtrack={attachment:{name:'voice.wav',size:1024},offset:2,sourceStart:1,sourceEnd:3,loop:false}
 const restored=restoreMontageProject(montageProject([c],{soundtrack}),[c]).settings.soundtrack
 assert.equal(restored.offset,2);assert.equal(restored.sourceStart,1);assert.equal(restored.sourceEnd,3)
 assert.deepEqual(soundtrackState({},2,10,10),{position:2,gain:.25})
})

test('integrated editor preserves per-clip audio fades and saves speed and volume directly',()=>{
 const a={id:'a',file:{name:'a.mp4',size:200,type:'video/mp4'},duration:8,start:0,end:8,speed:1,volume:.8,fadeIn:1,fadeOut:2}
 const edited=updateClipLook([a],'a',{title:'Hola'},{start:1,end:5},{speed:2,volume:.5})[0]
 assert.equal(edited.speed,2);assert.equal(edited.volume,.5);assert.equal(edited.fadeIn,1);assert.equal(edited.fadeOut,2);assert.equal(clipOutputDuration(edited),2)
 assert.equal(a.speed,1);assert.equal(a.volume,.8);assert.equal(a.start,0)
})
test('rendered replacements do not apply baked gain or speed twice',()=>{
 const clip={id:'a',file:{name:'original.mp4',size:200,type:'video/mp4'},duration:8,start:1,end:5,speed:2,volume:.5,fadeIn:.5,fadeOut:1,look:cleanClipLook({title:'Original'})}
 const asset={file:{name:'edited.mp4',size:300,type:'video/mp4'},duration:2,url:'blob:edited'}
 const next=renderedClipReplacement(clip,asset)
 assert.equal(next.id,'a');assert.equal(next.file,asset.file);assert.equal(next.start,0);assert.equal(next.end,2)
 assert.equal(next.speed,1);assert.equal(next.volume,1);assert.equal(next.look,null)
 assert.equal(next.fadeIn,.5);assert.equal(next.fadeOut,1);assert.equal(clip.speed,2)
 assert.equal(clipOutputDuration(normalizeMontage([next])[0]),2)
})

test('production templates create bounded editable layers and portable scene settings',()=>{let n=0;assert.equal(productionPresets.length,42);for(const p of productionPresets){for(const d of [.5,5,300]){const out=productionTemplate(p.id,d,()=> 'preset-'+(++n));assert.equal(out.settings.formatMode,p.format);assert.equal(out.settings.sceneKeys[0].time,0);assert.ok(out.settings.sceneKeys.at(-1).time<=d+.001);assert.ok(out.layers.every(l=>l.start>=0&&l.end<=d&&l.start<l.end));assert.ok(out.layers.length<=3);assert.deepEqual(cleanLayers(out.layers),out.layers)}}const reel=productionTemplate('reels',12,()=> 'preset-'+(++n),{title:'Mi video',subtitle:'',closing:''});assert.equal(reel.settings.formatMode,'vertical');assert.equal(reel.layers.length,1);assert.equal(reel.layers[0].text,'Mi video');assert.throws(()=>productionTemplate('missing',12,()=> 'x'));assert.throws(()=>productionTemplate('reels',301,()=> 'x'))})

test('creator templates are searchable by topic, accent and blog alias; formats preserve content',()=>{assert.equal(new Set(productionPresets.map(p=>p.id)).size,42);for(const p of productionPresets)assert.ok(productionCategories.some(c=>c.value===p.category));assert.equal(findProductionPresets('all','blog')[0].id,'vlog');assert.ok(findProductionPresets('all','história').some(p=>p.id==='history'));assert.ok(findProductionPresets('gaming','').every(p=>p.category==='gaming'));assert.deepEqual(findProductionPresets('all','no existe xxx'),[]);let n=0;const p=productionTemplate('gaming',15,()=> 'test-'+(++n),{format:'vertical'});assert.equal(p.settings.formatMode,'vertical');assert.equal(p.settings.fit,'contain');assert.equal(p.settings.cameraZoom,1);assert.equal(p.layers[0].enter,'slide');assert.ok(p.layers[0].y<.3);const doc=productionTemplate('history',15,()=> 'test-'+(++n));assert.equal(doc.layers[0].font,'serif');assert.ok(doc.layers[0].y>.6)})

test('personal production presets are portable across source durations without storing media or unsafe data',()=>{const raw={id:'abc-1',name:' Mi canal ',baseId:'gaming',copy:{title:'Mi canal',subtitle:'',closing:'GG',format:'vertical',file:'secret'},visual:{brightness:9,contrast:1.2,saturation:1.1,hue:30,filter:'warm',fit:'contain',transition:'cut',zoom:1.1},url:'secret',files:['secret']};const p=cleanPersonalProduction(raw);assert.equal(p.name,'Mi canal');assert.equal(p.visual.brightness,1.5);assert.equal(p.url,undefined);assert.equal(p.copy.file,undefined);assert.equal(p.files,undefined);assert.deepEqual(cleanPersonalProductions([raw,raw,null,{...raw,id:'bad id'}]),[p]);let n=0;for(const d of [.5,12,300]){const out=personalProductionTemplate(p,d,()=> 'saved-'+(++n));assert.equal(out.settings.formatMode,'vertical');assert.equal(out.settings.filter,'warm');assert.equal(out.settings.contrast,1.2);assert.equal(out.settings.sceneKeys.at(-1).cameraZoom,1.1);assert.ok(out.layers.every(l=>l.end<=d));assert.equal(out.layers[0].text,'Mi canal')}assert.throws(()=>cleanPersonalProduction({...raw,baseId:'invalid'}))})

test('quick clips respect playback speed, source duration, anchor and safe framing',()=>{const opts={duration:120,seconds:30,speed:1};assert.deepEqual(quickClipPlan({...opts,anchor:'start'}),{start:0,end:30,outputDuration:30,format:'vertical',fit:'contain',shorter:false});assert.equal(quickClipPlan({...opts,anchor:'middle'}).start,45);assert.equal(quickClipPlan({...opts,anchor:'end'}).start,90);assert.equal(quickClipPlan({...opts,current:119}).start,90);assert.equal(quickClipPlan({...opts,current:-10}).start,0);assert.equal(quickClipPlan({...opts,speed:2}).end,60);assert.equal(quickClipPlan({...opts,speed:.5}).end,15);const short=quickClipPlan({duration:8,seconds:60,speed:1});assert.equal(short.outputDuration,8);assert.equal(short.shorter,true);assert.equal(quickClipPlan({...opts,format:'square',fit:'cover'}).fit,'cover');for(const bad of [{duration:NaN},{seconds:7},{duration:.5,speed:2},{anchor:'bad'},{format:'bad'},{fit:'bad'}])assert.throws(()=>quickClipPlan({...opts,...bad}))})

test('smart montage redistributes short videos and preserves requested order and bounds',()=>{assert.deepEqual(smartMontagePlan([2,20,40],30,'start'),[{start:0,end:2},{start:0,end:14},{start:0,end:14}]);assert.deepEqual(smartMontagePlan([8,10],60,'end'),[{start:0,end:8},{start:0,end:10}]);assert.deepEqual(smartMontagePlan([20,40],10,'middle'),[{start:7.5,end:12.5},{start:17.5,end:22.5}]);assert.throws(()=>smartMontagePlan([1,1],.5));assert.throws(()=>smartMontagePlan([NaN],15));for(const d of [[.5,.5,20],[.5,1,1.5],[100,100,100,100]]){const p=smartMontagePlan(d,15,'end');assert.ok(p.every((r,i)=>r.start>=0&&r.end<=d[i]&&r.end-r.start>=.5));assert.ok(Math.abs(p.reduce((n,r)=>n+r.end-r.start,0)-Math.min(15,d.reduce((a,b)=>a+b,0)))<.001)}})
test('smart montage makes editable clips with opening and closing only at sequence edges',()=>{let n=0;const assets=[2,20,40].map((duration,i)=>({id:'old-'+i,file:{name:'clip'+i+'.mp4',type:'video/mp4',size:100},duration,url:'blob:'+i}));const clips=smartMontageClips(assets,{target:30,anchor:'start',preset:'gaming',title:'Inicio',closing:'Final',format:'wide'},()=> 'new-'+(++n));assert.equal(clips.length,3);assert.deepEqual(clips.map(c=>c.file),assets.map(a=>a.file));assert.equal(clips[0].look.layers[0].text,'Inicio');assert.equal(clips[1].look.layers.length,0);assert.equal(clips[2].look.layers[0].text,'Final');assert.equal(clips[0].look.filter,'vivid');assert.ok(clips.every(c=>c.speed===1));assert.equal(clips.reduce((n,c)=>n+clipOutputDuration(c),0),30);assert.equal(assets[0].id,'old-0');assert.equal(montageProject(clips).clips.length,3)})

test('mixed montage keeps photo originals as silent editable stills and restores project references',()=>{let n=0;const assets=[{file:{name:'foto.jpg',type:'image/jpeg',size:1024},duration:10,url:'blob:photo'},{file:{name:'video.mp4',type:'video/mp4',size:1024},duration:20,url:'blob:video'}];const clips=smartMontageClips(assets,{target:15,preset:'cinema',title:'Inicio'},()=> 'mixed-'+(++n));assert.equal(clips[0].kind,'freeze');assert.equal(clips[0].holdSeconds,7.5);assert.equal(clips[0].volume,0);assert.equal(clips[1].kind,'video');assert.equal(clips.reduce((n,c)=>n+clipOutputDuration(c),0),15);assert.ok(isMontagePhoto(clips[0].file));assert.equal(restoreMontageProject(montageProject(clips),assets).clips[0].kind,'freeze');assert.throws(()=>normalizeMontage([{...clips[0],kind:'video'}]));assert.throws(()=>normalizeMontage([{...clips[0],file:{...clips[0].file,size:15728641}}]))})
test('composition accepts a still image source with natural dimensions',()=>{const calls=[];const ctx={canvas:{width:640,height:360},save(){},restore(){},fillRect(){},drawImage(...args){calls.push(args)},filter:'none'};const photo={naturalWidth:1280,naturalHeight:720};drawComposition(ctx,photo,{});assert.equal(calls[0][0],photo)})

test('silence detection uses RMS on all channels and preserves audible fragments',()=>{const rate=1000,a=new Float32Array(4000),b=new Float32Array(4000);a.fill(.2,0,1000);b.fill(.3,3000);const wave=silenceEnvelope([a,b],rate);assert.equal(wave.duration,4);assert.equal(wave.levels.length,80);const p=silencePlan(wave,{threshold:-40,minSilence:.8,padding:.15});assert.equal(p.cuts.length,1);assert.ok(Math.abs(p.cuts[0].start-1.15)<1e-9);assert.ok(Math.abs(p.cuts[0].end-2.85)<1e-9);assert.ok(Math.abs(p.removed-1.7)<1e-9);assert.ok(p.segments.every(s=>s.end-s.start>=.5));assert.equal(p.audible,true);assert.equal(silencePlan(silenceEnvelope([new Float32Array(4000)],rate)).audible,false);assert.equal(silencePlan(wave,{minSilence:3}).cuts.length,0);assert.throws(()=>silencePlan(wave,{end:5}));assert.throws(()=>silenceEnvelope([a,new Float32Array(1)],rate))})
test('silence planning never silently drops short audible fragments or exceeds sequence limits without warning',()=>{const levels=Array.from({length:600},(_,i)=>i%40<20?.2:0);const p=silencePlan({duration:30,step:.05,levels},{minSilence:.5,padding:0});assert.equal(p.tooMany,true);const short=silencePlan({duration:2,step:.05,levels:Array.from({length:40},(_,i)=>i<4||i>=30?.2:0)},{minSilence:.5,padding:0});assert.equal(short.cuts.length,0)})

test('musical transients use local level rises, reject flat sound and map loop offsets',()=>{const levels=Array(80).fill(.005);for(const i of [10,30,50])levels[i]=.3;const hits=musicalOnsets({levels,step:.05,duration:4});assert.deepEqual(hits,[.5,1.5,2.5]);assert.deepEqual(musicalOnsets({levels:Array(80).fill(.2),step:.05,duration:4}),[]);assert.deepEqual(soundtrackOnsets([.5,1.5,2.5],{sourceStart:1,sourceEnd:3,offset:2,loop:true},4,7),[2.5,3.5,4.5,5.5,6.5]);assert.deepEqual(soundtrackOnsets([.5,1.5,2.5],{sourceStart:1,sourceEnd:3,offset:2,loop:false},4,7),[2.5,3.5])})
test('rhythm montage aligns nearby cuts without changing total or exceeding sources',()=>{const result=rhythmMontagePlan([10,10,10],15,'start',[5.3,9.8],.5);assert.deepEqual(result.cuts.map(c=>c.matched),[true,true]);assert.ok(Math.abs(result.ranges[0].end-5.3)<1e-8);assert.ok(Math.abs(result.ranges.reduce((n,r)=>n+r.end-r.start,0)-15)<1e-8);assert.ok(result.ranges.every(r=>r.end<=10&&r.end-r.start>=.5));const fixed=rhythmMontagePlan([.5,10],5,'start',[.6],.5);assert.equal(fixed.cuts[0].matched,false);assert.deepEqual(rhythmMontagePlan([10,10],10,'middle',[],.5).ranges,smartMontagePlan([10,10],10,'middle'))})

test('transcript timing generates editable nonoverlapping SRT within output duration',()=>{const text='Bienvenidos a nuestro canal. Hoy aprenderemos cómo editar videos con Nexora Studio de forma sencilla y rápida.';const cues=timedTranscript(text,15);const srt=serializeSrt(cues),parsed=parseSrt(srt);assert.ok(parsed.length>=2);assert.equal(parsed[0].start,0);assert.equal(parsed.at(-1).end,15);assert.ok(parsed.every((c,i)=>c.text.length<=70&&(!i||c.start>=parsed[i-1].end)));assert.throws(()=>timedTranscript('',10));assert.throws(()=>timedTranscript(text,.5));assert.throws(()=>serializeSrt([{start:1,end:2,text:'x'},{start:1.5,end:3,text:'y'}]))})
test('local caption engine fails closed outside a compatible browser',async()=>{const engine=await import('../src/services/nexoraLocalCaptions.js');assert.equal(engine.localCaptionEngine(),null);assert.equal(await engine.captionAvailability('es-ES'),'unavailable');await assert.rejects(()=>engine.recognizeLocalCaption({}),/idioma/);await assert.rejects(()=>engine.installCaptionLanguage('es-ES'),/no disponible/)})

test('narration previews only explicitly local voices and keeps playback separate from export',async()=>{const {localNarrationVoices,narrationScript,narrationSettings,previewNarration}=await import('../src/services/nexoraNarration.js');const local={voiceURI:'local',lang:'es-ES',localService:true},remote={voiceURI:'remote',lang:'es-ES',localService:false};let utterance,cancels=0;const synth={getVoices:()=>[local,remote],speak:u=>{utterance=u},cancel:()=>{cancels++}};class U{constructor(text){this.text=text}}assert.deepEqual(localNarrationVoices(synth),[local]);assert.equal(narrationScript('hola mundo',1).words,2);assert.deepEqual(narrationSettings({rate:9,pitch:-1,volume:2}),{rate:2,pitch:0,volume:1});assert.throws(()=>previewNarration({text:'hola',voiceURI:'remote',synth,Utterance:U}));const p=previewNarration({text:'hola',voiceURI:'local',settings:{rate:1.2},synth,Utterance:U});assert.equal(utterance.voice,local);assert.equal(utterance.rate,1.2);p.stop();p.stop();assert.equal(cancels,1);assert.throws(()=>narrationScript(''));assert.equal(localNarrationVoices(null).length,0)})

test('thumbnail layouts preserve format dimensions, bound settings and cover original image',async()=>{const {thumbnailPresets,thumbnailSizes,thumbnailSettings,thumbnailCrop,thumbnailLines}=await import('../src/services/nexoraThumbnail.js');assert.equal(thumbnailPresets.length,8);assert.equal(thumbnailSizes.length,4);const p=thumbnailSettings({preset:'history',size:999,zoom:0,bg:'invalid',format:'bad'});assert.equal(p.size,150);assert.equal(p.zoom,1);assert.equal(p.bg,'#352719');assert.equal(p.format,'youtube');assert.deepEqual(thumbnailCrop(100,100,200,100),[0,-50,200,200]);assert.deepEqual(thumbnailCrop(100,100,200,100,1,0,1),[0,-100,200,200]);assert.deepEqual(thumbnailLines('uno dos tres',t=>t.length,7),['uno dos','tres']);assert.throws(()=>thumbnailCrop(0,100,200,100))})

test('FX Pro persists creative filters and new transitions in clips, templates and montage projects',()=>{assert.equal(creativeFilterModes.length,80);assert.deepEqual(creativeFilterModes.slice(0,16),['normal','cinema','warm','mono','vivid','vhs','glitch','vignette','lightleak','dream','super8','disposable','camcorder','filmmono','filmwarm','instant']);assert.equal(transitionModes.length,12);for(const filter of ['vhs','glitch','vignette','lightleak','dream']){assert.equal(cleanClipLook({filter}).filter,filter);assert.equal(cleanPersonalProduction({id:'fx',name:'FX',baseId:'cinema',copy:{},visual:{filter,transition:'warmdip'}}).visual.filter,filter)}for(const mode of ['curtain','wipe','warmdip']){assert.equal(transitionAt(mode,0,4),1);assert.equal(transitionAt(mode,2,4),0);assert.equal(transitionAt(mode,4,4),1)}assert.equal(cleanClipLook({filter:'invalid'}).filter,'normal')})
test('FX Pro overlays are deterministic and preserve canvas state',()=>{const run=(mode,time)=>{const calls=[];const g={addColorStop:(...x)=>calls.push(x)};const ctx={canvas:{width:1280,height:720},save:()=>calls.push('save'),restore:()=>calls.push('restore'),fillRect:(...x)=>calls.push(x),createLinearGradient:()=>g,createRadialGradient:()=>g};drawCreativeOverlay(ctx,mode,time);return calls};for(const mode of ['vhs','glitch','vignette','lightleak','dream']){const a=run(mode,2);assert.deepEqual(a,run(mode,2));assert.equal(a[0],'save');assert.equal(a.at(-1),'restore');assert.ok(a.length>2)}assert.deepEqual(run('normal',0),[])})

test('procedural sound assets generate bounded deterministic PCM WAV files',async()=>{const {soundAssets,soundAssetWav}=await import('../src/services/nexoraAssets.js');assert.equal(soundAssets.length,20);assert.equal(new Set(soundAssets.map(s=>s.id)).size,20);assert.equal(soundAssets.filter(s=>s.kind==='music').length,4);for(const s of soundAssets){const a=soundAssetWav(s.id),b=soundAssetWav(s.id),v=new DataView(a);assert.deepEqual(new Uint8Array(a),new Uint8Array(b));assert.equal(String.fromCharCode(...new Uint8Array(a,0,4)),'RIFF');assert.equal(v.getUint32(24,true),24000);assert.equal(v.getUint16(34,true),16);assert.equal(v.getUint32(40,true),Math.round(24000*s.duration)*2);assert.equal(v.getInt16(44,true),0);let peak=0;for(let i=44;i<a.byteLength;i+=2)peak=Math.max(peak,Math.abs(v.getInt16(i,true)));assert.ok(peak>0&&peak<=17040)}assert.throws(()=>soundAssetWav('unknown'))})

test('brand kits are bounded, sanitize persisted identity and generate editable opening closing labels and credits',async()=>{const {brandDraft,cleanBrandKit,cleanBrandKits,brandThumbnailSettings,brandTextLayers,brandLogoFile,brandKitLimit}=await import('../src/services/nexoraBrandKit.js');const k=cleanBrandKit({...brandDraft(),id:'test',name:' Canal Uno ',opening:'Hola',closing:'Adiós',credit:'Equipo',primary:'#123456',background:'invalid',external:'https://example.com'});assert.equal(k.name,'Canal Uno');assert.equal(k.background,'#17171e');assert.equal(k.external,undefined);assert.equal(brandThumbnailSettings(k).accent,'#123456');assert.equal(brandLogoFile(k),null);assert.equal(cleanBrandKits([k,k,{id:'invalid'}]).length,1);assert.equal(brandKitLimit,8);let n=0;for(const kind of ['intro','outro','label','credits']){const layers=cleanLayers(brandTextLayers(k,kind,12,()=> 'brand-'+(++n)));assert.ok(layers.length>=1&&layers.every(l=>l.start>=0&&l.end<=12&&l.end>l.start));assert.equal(layers[0].color,k.primary)}assert.throws(()=>cleanBrandKit({...k,logo:'data:image/svg+xml;base64,abc'}));assert.throws(()=>brandTextLayers(k,'bad',10,()=> 'bad'))})

test('creator workspace scopes plans to account and never persists media or unknown data',async()=>{const {workspaceKey,workspaceTool,cleanWorkspacePlan,cleanWorkspacePlans,workspaceProgress,workspaceNextTool,workspaceSteps,workspaceLimit}=await import('../src/services/nexoraWorkspace.js');assert.notEqual(workspaceKey(1),workspaceKey(2));assert.equal(workspaceKey(null),null);assert.equal(workspaceKey('../'),null);assert.equal(workspaceTool('thumbnail'),'thumbnail');assert.equal(workspaceTool('unknown'),'media');const p=cleanWorkspacePlan({id:'p-1',title:' Mi video ',category:'gaming',steps:['idea','idea','materials','bad'],file:'blob:private',notes:'nota',updatedAt:1});assert.equal(p.title,'Mi video');assert.equal(p.file,undefined);assert.deepEqual(p.steps,['idea','materials']);assert.equal(workspaceNextTool(p),'templates');assert.deepEqual(workspaceProgress(p),{done:2,total:7,percent:29,complete:false});assert.equal(workspaceProgress({...p,steps:workspaceSteps.map(s=>s.id)}).complete,true);assert.equal(cleanWorkspacePlans([p,p,{id:'bad'}]).length,1);assert.equal(cleanWorkspacePlans(Array.from({length:35},(_,i)=>({...p,id:'p-'+i}))).length,workspaceLimit)})

test('local recovery isolates accounts and protects manual versions while replacing only matching autosaves',async()=>{const {recoveryKey,sameRecoverySource,readRecoveryEntries,storeRecoveryEntry,recoveryLimit}=await import('../src/services/nexoraRecovery.js');assert.notEqual(recoveryKey(1),recoveryKey(2));assert.equal(recoveryKey(null),null);const project={format:'sensaciones-video-lab-v1',source:{name:'a.mp4',size:123,duration:12},settings:{selection:{start:0,end:12},clips:[]},attachments:{music:'music.wav',unknown:'secret'},unknown:'blob:secret'};const entry=(id,kind,source=project.source)=>({id,kind,savedAt:1,project:{...project,source}});let result=storeRecoveryEntry([],entry('a','auto'),projectSettings);result=storeRecoveryEntry(result.entries,entry('b','version'),projectSettings);result=storeRecoveryEntry(result.entries,entry('c','auto'),projectSettings);assert.deepEqual(result.entries.map(e=>e.id),['c','b']);assert.equal(result.entries[0].project.unknown,undefined);assert.equal(result.entries[0].project.attachments.unknown,undefined);assert.equal(readRecoveryEntries(result.text,projectSettings).length,2);assert.ok(sameRecoverySource(project.source,{...project.source,duration:12.05}));assert.equal(sameRecoverySource(project.source,{...project.source,name:'b.mp4'}),false);const full=Array.from({length:recoveryLimit},(_,i)=>({...result.entries[1],id:'v-'+i}));assert.throws(()=>storeRecoveryEntry(full,entry('d','auto'),projectSettings));assert.throws(()=>readRecoveryEntries('['+' '.repeat(1200000)+']',projectSettings))})

test('Project Manager migrates legacy plans, stores references only and links request IDs',async()=>{const {cleanWorkspacePlan,cleanWorkspaceAsset,workspaceAssetSummary,workspaceRequestPlan,workspaceRequestId,workspaceAssetLimit}=await import('../src/services/nexoraWorkspace.js');const old=cleanWorkspacePlan({id:'old',title:'Original',steps:['idea']});assert.equal(old.stage,'planning');assert.deepEqual(old.assets,[]);assert.equal(old.requestId,null);const a=cleanWorkspaceAsset({id:'a',name:'C:\\fakepath\\foto.jpg',bytes:500,role:'original',data:'private'});assert.equal(a.name,'foto.jpg');assert.equal(a.kind,'photo');assert.equal(a.data,undefined);const p=cleanWorkspacePlan({...old,requestId:'12',customerRef:3,group:'Trabajo A',stage:'review',assets:[a,{id:'b',name:'final.mp4',bytes:1500,role:'final'}],phone:'secret'});assert.equal(p.phone,undefined);assert.equal(p.requestId,12);assert.deepEqual(workspaceAssetSummary(p.assets),{photo:1,video:1,audio:0,project:0,document:0,bytes:2000});assert.equal(workspaceRequestPlan([p],{id:12}).id,p.id);assert.equal(workspaceRequestPlan([p],{id:13}),null);assert.equal(workspaceRequestId('bad'),null);assert.equal(workspaceRequestId(-1),null);assert.equal(cleanWorkspacePlan({...old,assets:Array.from({length:45},(_,i)=>({...a,id:'a-'+i}))}).assets.length,workspaceAssetLimit)})

test('delivery UI bounds file limits and creates inert safe download names',async()=>{const {deliveryStatus,deliveryLimit,deliveryFileError,deliveryDownloadName}=await import('../src/services/nexoraDeliveries.js');assert.equal(deliveryLimit(999999999),20971520);assert.equal(deliveryLimit(3145728),3145728);assert.equal(deliveryFileError({name:'foto.jpg',size:100},3145728),'');assert.ok(deliveryFileError({name:'archivo.html',size:100}));assert.ok(deliveryFileError({name:'video.mp4',size:20971521}));assert.equal(deliveryDownloadName({id:3,name:'../../original.mp4'}),'nexora-entrega-3.mp4');assert.equal(deliveryDownloadName({id:3,name:'x.html'}),'nexora-entrega-3.bin');assert.equal(deliveryStatus.withdrawn,'Retirada')})

test('private delivery gallery only previews bounded raster and video formats with matching signatures',async()=>{const {deliveryPreviewType,deliveryPreviewSignature}=await import('../src/services/nexoraDeliveries.js');assert.equal(deliveryPreviewType({mime:'image/png',bytes:500}),'image/png');assert.equal(deliveryPreviewType({mime:'image/svg+xml',bytes:500}),null);assert.equal(deliveryPreviewType({mime:'application/pdf',bytes:500}),null);assert.equal(deliveryPreviewType({mime:'video/mp4',bytes:20971521}),null);assert.ok(deliveryPreviewSignature('image/png',Uint8Array.from([137,80,78,71,13,10,26,10])));assert.ok(deliveryPreviewSignature('video/mp4',Uint8Array.from([0,0,0,24,102,116,121,112])));assert.ok(deliveryPreviewSignature('video/webm',Uint8Array.from([26,69,223,163])));assert.equal(deliveryPreviewSignature('image/png',Uint8Array.from([60,104,116,109,108])),false);assert.equal(deliveryPreviewSignature('text/html',Uint8Array.from([60,104,116,109,108])),false)})

test('delivery review summary and action eligibility reflect server states',async()=>{const {deliverySummary,deliveryActionAllowed}=await import('../src/services/nexoraDeliveries.js');const files=[{id:1,status:'draft'},{id:2,status:'ready'},{id:3,status:'revision'},{id:4,status:'approved'},{id:5,status:'withdrawn'},{id:6,status:'revision'},{id:7,status:'unknown'}];assert.deepEqual(deliverySummary(files),{draft:1,ready:1,approved:1,revision:2,withdrawn:1});assert.ok(deliveryActionAllowed(files[0],'ready',true));assert.equal(deliveryActionAllowed(files[0],'approved',false),false);assert.ok(deliveryActionAllowed(files[1],'approved',false));assert.ok(deliveryActionAllowed(files[1],'revision',false));assert.equal(deliveryActionAllowed(files[2],'approved',false),false);assert.equal(deliveryActionAllowed(files[4],'withdrawn',true),false);assert.equal(deliveryActionAllowed(files[1],'approved',true),false)})

test('extended video pack preserves original framing for vertical gaming and offers distinct story templates',()=>{
 let n=0
 for(const id of ['gaming-short','esports','video-blog','podcast-short','biography','graduation','real-estate','microlearning']){
  const p=productionPresets.find(p=>p.id===id)
  assert.ok(p)
  const result=productionTemplate(id,30,()=> 'extra-'+(++n))
  assert.equal(result.settings.fit,'contain')
  assert.equal(result.settings.formatMode,p.format)
  assert.equal(result.layers[0].text,p.title)
  assert.ok(transitionModes.includes(result.settings.transition))
 }
 assert.ok(findProductionPresets('gaming','vertical').some(p=>p.id==='gaming-short'))
 assert.ok(findProductionPresets('story','biografia').some(p=>p.id==='biography'))
 assert.equal(productionTemplate('gaming-short',15,()=> 'extra-'+(++n)).settings.sceneKeys.at(-1).cameraZoom,1)
})

test('timeline thumbnail plan follows clip order, uses bounded samples and rejects bad ranges',async()=>{
 const {timelineFrames}=await import('../src/services/nexoraTimeline.js')
 assert.deepEqual(timelineFrames([{start:10,end:12},{start:0,end:10},{start:3,end:7}],20),[[11],[1.8,5,8.2],[4,6]])
 assert.deepEqual(timelineFrames([{start:0,end:1},{start:-1,end:1},{start:1,end:30}],20),[[.5],[],[]])
 assert.deepEqual(timelineFrames(Array(13).fill({start:0,end:1}),20),[])
 assert.deepEqual(timelineFrames([{start:0,end:1}],NaN),[])
 assert.equal(timelineFrames(Array(12).fill({start:0,end:10}),20).flat().length,36)
})

test('contextual fragment edits are immutable and respect range, count and duration constraints',async()=>{
 const {editTimelineFragment}=await import('../src/services/nexoraTimeline.js')
 const clips=[{start:2,end:6},{start:8,end:10}]
 assert.deepEqual(editTimelineFragment(clips,0,'range',{start:3,end:5},12),{clips:[{start:3,end:5},{start:8,end:10}],index:0})
 assert.deepEqual(editTimelineFragment(clips,0,'split',4,12).clips,[{start:2,end:4},{start:4,end:6},{start:8,end:10}])
 assert.equal(editTimelineFragment(clips,0,'duplicate',undefined,12).index,1)
 assert.deepEqual(editTimelineFragment(clips,1,'remove',undefined,12),{clips:[{start:2,end:6}],index:0})
 assert.deepEqual(clips,[{start:2,end:6},{start:8,end:10}])
 assert.throws(()=>editTimelineFragment(clips,0,'split',2.1,12))
 assert.throws(()=>editTimelineFragment(clips,0,'range',{start:-1,end:5},12))
 assert.throws(()=>editTimelineFragment(clips.slice(0,1),0,'remove',undefined,12))
 assert.throws(()=>editTimelineFragment(Array(12).fill(clips[0]),0,'duplicate',undefined,12))
 assert.throws(()=>editTimelineFragment([{start:0,end:200}],0,'duplicate',undefined,300))
})

test('timed effects preserve only portable validated settings and mix at output positions',async()=>{
 const {cleanSoundCues,soundCueAssets,soundCueLimit}=await import(projectUrl)
 const {mixSoundCues,soundAssets}=await import('../src/services/nexoraAssets.js')
 assert.deepEqual(soundCueAssets,soundAssets.filter(a=>a.kind!=='music').map(a=>a.id))
 assert.equal(soundCueLimit,16)
 const raw=[{id:'one',asset:'click',start:.5,volume:.5,file:'private'}]
 const cues=cleanSoundCues(raw)
 assert.deepEqual(cues,[{id:'one',asset:'click',start:.5,volume:.5}])
 assert.deepEqual(cleanSoundCues(undefined),[])
 assert.throws(()=>cleanSoundCues([...raw,...raw]))
 assert.throws(()=>cleanSoundCues([{...raw[0],asset:'vlog-loop'}]))
 assert.throws(()=>cleanSoundCues([{...raw[0],start:300}]))
 assert.throws(()=>cleanSoundCues([{...raw[0],volume:2}]))
 assert.throws(()=>mixSoundCues(cues,.5))
 assert.equal(mixSoundCues([],1),null)
 const data=mixSoundCues(cues,1),v=new DataView(data)
 assert.equal(v.getUint32(40,true),48000)
 for(let i=0;i<12000;i++)assert.equal(v.getInt16(44+2*i,true),0)
 assert.ok(Array.from({length:3840},(_,i)=>v.getInt16(44+2*(12000+i),true)).some(n=>n!==0))
 const overlapping=Array.from({length:16},(_,i)=>({...cues[0],id:'cue-'+i,start:0,volume:1}))
 const mixed=new DataView(mixSoundCues(overlapping,.5))
 for(let i=44;i<mixed.byteLength;i+=2)assert.ok(Math.abs(mixed.getInt16(i,true))<=32767)
 assert.deepEqual(new Uint8Array(mixSoundCues(cues,1)),new Uint8Array(data))
})

test('live audio preview maps reordered fragments and repeated source ranges to the output clock',async()=>{
 const {previewOutputTime,previewTrackPosition}=await import('../src/services/nexoraAudioPreview.js')
 const clips=[{start:10,end:14},{start:2,end:6},{start:10,end:14}]
 assert.equal(previewOutputTime(clips,11,1),1)
 assert.equal(previewOutputTime(clips,11,1,2),9)
 assert.equal(previewOutputTime(clips,3,2),2.5)
 assert.equal(previewOutputTime(clips,7,1),null)
 assert.equal(previewOutputTime(clips,14,1),null)
 assert.equal(previewOutputTime(clips,11,0),null)
 assert.equal(previewTrackPosition(9,4,true),1)
 assert.equal(previewTrackPosition(4,4,false),null)
 assert.equal(previewTrackPosition(2,4,false),2)
 assert.equal(previewTrackPosition(null,4,true),null)
 assert.equal(previewTrackPosition(1,0,true),null)
})

test('independent narration settings restore safely and preserve music settings',async()=>{
 const raw={format:'sensaciones-video-lab-v1',source:{name:'source.mp4',size:1000,duration:12},settings:{selection:{start:0,end:12},clips:[],musicVolume:.3,musicLoop:true,voiceVolume:.75,voiceOffset:2.5},attachments:{music:'music.wav',voice:'narration.webm'}}
 const s=projectSettings(raw)
 assert.equal(s.musicVolume,.3);assert.equal(s.musicLoop,true)
 assert.equal(s.voiceVolume,.75);assert.equal(s.voiceOffset,2.5)
 const legacy=projectSettings({...raw,settings:{...raw.settings,voiceVolume:undefined,voiceOffset:undefined}})
 assert.equal(legacy.voiceVolume,.8);assert.equal(legacy.voiceOffset,0)
 const bounded=projectSettings({...raw,settings:{...raw.settings,voiceVolume:2,voiceOffset:-5}})
 assert.equal(bounded.voiceVolume,1);assert.equal(bounded.voiceOffset,0)
 const narration={volume:s.voiceVolume,offset:s.voiceOffset,loop:false}
 assert.deepEqual(soundtrackState(narration,2,4,12),{position:null,gain:0})
 assert.deepEqual(soundtrackState(narration,3.5,4,12),{position:1,gain:.75})
 assert.deepEqual(soundtrackState(narration,6.5,4,12),{position:null,gain:0})
 const {cleanRecoveryEntry}=await import('../src/services/nexoraRecovery.js')
 const entry=cleanRecoveryEntry({id:'voice-test',kind:'version',savedAt:1,project:raw},projectSettings)
 assert.equal(entry.project.attachments.voice,'narration.webm')
 assert.equal(entry.project.settings.voiceOffset,2.5)
})

test('original graphic library has 24 unique searchable assets and uses isolated canvas state',async()=>{
 const {graphicAssets,graphicCategories,findGraphicAssets,drawGraphicAsset}=await import('../src/services/nexoraGraphics.js')
 assert.equal(graphicAssets.length,24)
 assert.equal(new Set(graphicAssets.map(a=>a.id)).size,24)
 assert.ok(graphicAssets.every(a=>graphicCategories.some(c=>c.id===a.category)))
 assert.equal(findGraphicAssets('all','corazon')[0].id,'heart')
 assert.equal(findGraphicAssets('frames','cine')[0].id,'film')
 assert.equal(findGraphicAssets('signals','trofeo').length,0)
 assert.equal(findGraphicAssets('all','inexistente').length,0)
 for(const asset of graphicAssets){
  const calls=[]
  const ctx=new Proxy({},{get:(_target,key)=>(...args)=>calls.push([key,...args]),set:()=>true})
  drawGraphicAsset(ctx,asset.id,'#ffffff')
  assert.equal(calls[0][0],'save')
  assert.equal(calls.at(-1)[0],'restore')
  assert.ok(calls.some(c=>['fill','stroke','fillRect','strokeRect','fillText'].includes(c[0])),asset.id)
 }
 assert.throws(()=>drawGraphicAsset({},'unknown','#ffffff'))
 assert.throws(()=>drawGraphicAsset({},'heart','invalid'))
})

test('large local video sources remain independent of server publication limits',async()=>{
 const {localVideoLimit,localExportLimit}=await import(projectUrl)
 assert.equal(localVideoLimit,2147483648)
 assert.equal(localExportLimit,536870912)
 const file={name:'large.mp4',type:'video/mp4',size:1073741824}
 const raw={format:'sensaciones-video-lab-v1',source:{name:file.name,size:file.size,duration:600},settings:{selection:{start:30,end:90},clips:[]}}
 assert.deepEqual(projectSettings(raw).selection,{start:30,end:90})
 assert.throws(()=>projectSettings({...raw,source:{...raw.source,size:localVideoLimit+1}}))
 const clip={id:'large',file,duration:600,start:30,end:90}
 assert.equal(normalizeMontage([clip])[0].file.size,file.size)
 assert.throws(()=>normalizeMontage([{...clip,file:{...file,size:localVideoLimit+1}}]))
})

test('long export splits into bounded independent source and output intervals',async()=>{
 const {longExportPlan,longPartName}=await import('../src/services/nexoraLongExport.js')
 for(const speed of [.5,.75,1,1.25,1.5,2]){
  const plan=longExportPlan(100,100+1800*speed,4000,speed,300)
  assert.equal(plan.total,1800)
  assert.equal(plan.parts[0].start,100)
  assert.equal(plan.parts.at(-1).end,100+1800*speed)
  for(const [i,p] of plan.parts.entries()){
   assert.ok(p.end-p.start<=300)
   assert.ok(p.outputDuration<=300)
   assert.doesNotThrow(()=>normalizeSegments([p],4000))
   if(i)assert.equal(plan.parts[i-1].end,p.start)
  }
 }
 assert.equal(longExportPlan(0,900,900,1,180).parts.length,5)
 assert.throws(()=>longExportPlan(0,1801,1801,1,300))
 assert.throws(()=>longExportPlan(0,10,9,1,180))
 assert.equal(longPartName(2,'video/mp4'),'parte-002.mp4')
 assert.equal(longPartName(12,'video/webm'),'parte-012.webm')
 assert.throws(()=>longPartName(1,'text/html'))
})
test('long export reports a file only after its disk writer closes',async()=>{
 const {writeLongPart}=await import('../src/services/nexoraLongExport.js')
 const calls=[],file={type:'video/mp4'},controller=new AbortController()
 const directory={async getFileHandle(name,opts){calls.push([name,opts.create]);return {async createWritable(){return {async write(f){calls.push(f)},async close(){calls.push('closed')},async abort(){calls.push('aborted')}}}}}}
 assert.equal(await writeLongPart(directory,file,1,controller.signal),'parte-001.mp4')
 assert.deepEqual(calls,[['parte-001.mp4',true],file,'closed'])
 controller.abort();await assert.rejects(writeLongPart(directory,file,2,controller.signal))
 const bad={async getFileHandle(){return {async createWritable(){return {async write(){throw Error('disk full')},async close(){throw Error('must not close')},async abort(){calls.push('aborted')}}}}}}
 await assert.rejects(writeLongPart(bad,file,3),/disk full/);assert.equal(calls.at(-1),'aborted')
})

test('local backup includes media without reading it and keeps filenames and missing roles explicit',async()=>{
 const {backupFileName,localBackupPlan,saveLocalBackup}=await import('../src/services/nexoraLocalBackup.js')
 const original={name:'Mi original.mp4',size:1073741824},voice={name:'voz.webm',size:15},exported={name:'final.mp4',size:20}
 const project={format:'sensaciones-video-lab-v1',source:{name:original.name,size:original.size,duration:900},settings:{},attachments:{music:'musica.wav',voice:voice.name}}
 const plan=localBackupPlan(project,{original,narracion:voice,exportacion:exported},true)
 assert.equal(plan.bytes,1073741859);assert.deepEqual(plan.missing,['musica']);assert.equal(plan.stale,true);assert.equal(plan.entries[0].file,original)
 for(const invalid of ['../video.mp4','a/b.mp4','CON.mp4','a\\b.mp4','file.'])assert.throws(()=>backupFileName(invalid))
 assert.throws(()=>localBackupPlan(project,{original:{...original,size:1}}))
 const saved=[],writes=[]
 function folder(prefix=''){return {async getDirectoryHandle(name){return folder(prefix+name+'/')},async getFileHandle(name){return {async createWritable(){return {async write(data){writes.push({name:prefix+name,data})},async close(){},async abort(){}}}}}}}
 await saveLocalBackup(folder(),project,plan,{onSaved:n=>saved.push(n)})
 assert.deepEqual(saved,['original/Mi original.mp4','narracion/voz.webm','exportacion/final.mp4','proyecto.json','LEEME.txt'])
 assert.equal(writes[0].data,original)
 assert.match(await writes.at(-1).data.text(),/versión anterior/)
 assert.match(await writes.at(-1).data.text(),/musica/)
 const controller=new AbortController();controller.abort()
 await assert.rejects(saveLocalBackup(folder(),project,plan,{signal:controller.signal}))
})

test('folder restore reads only the named original and permitted attachments, without loading media into memory',async()=>{
 const {readLocalBackup,backupFileName}=await import('../src/services/nexoraLocalBackup.js')
 const original={name:'original.mp4',size:1073741824,type:'video/mp4'},voice={name:'voz.webm',size:120,type:'audio/webm'}
 const project={format:'sensaciones-video-lab-v1',source:{name:original.name,size:original.size,duration:900},settings:{selection:{start:10,end:30},clips:[]},attachments:{voice:voice.name,music:'faltante.wav'}}
 const json=JSON.stringify(project),files={'proyecto.json':{size:json.length,text:async()=>json},'original/original.mp4':original,'narracion/voz.webm':voice}
 const accessed=[]
 function folder(prefix=''){return {async getDirectoryHandle(name){return folder(prefix+name+'/')},async getFileHandle(name){const path=prefix+name;accessed.push(path);if(!files[path])throw Error('missing');return {async getFile(){return files[path]}}}}}
 const restored=await readLocalBackup(folder(),projectSettings)
 assert.equal(restored.files.original,original);assert.equal(restored.files.narracion,voice)
 assert.deepEqual(restored.missing,['musica'])
 assert.deepEqual(restored.settings.selection,{start:10,end:30})
 assert.ok(!accessed.some(p=>p.includes('exportacion')))
 files['original/original.mp4']={...original,size:1}
 await assert.rejects(readLocalBackup(folder(),projectSettings),/tamaño del original/)
 assert.throws(()=>backupFileName('a'+String.fromCharCode(0)+'.mp4'))
 const controller=new AbortController();controller.abort()
 await assert.rejects(readLocalBackup(folder(),projectSettings,{signal:controller.signal}),/cancelada/)
})

test('montage folder backup deduplicates reused clips, separates equal names and validates restored references',async()=>{
 const {montageBackupPlan,saveMontageBackup,readMontageBackup}=await import('../src/services/nexoraLocalBackup.js')
 const first={name:'clip.mp4',size:1000,type:'video/mp4'},second={name:'clip.mp4',size:2000,type:'video/mp4'}
 const clips=[{file:first,duration:20,start:0,end:5},{file:second,duration:30,start:3,end:8},{file:first,duration:20,start:8,end:12}]
 const project=montageProject(clips,{soundtrack:{attachment:{name:'audio.wav',size:50}}})
 const plan=montageBackupPlan(project,clips,null,null)
 assert.equal(plan.entries.length,2);assert.equal(plan.bytes,3000);assert.equal(plan.missingSoundtrack,true)
 assert.deepEqual(plan.entries.map(e=>e.role),['medio-01','medio-02'])
 assert.throws(()=>montageBackupPlan(project,[...clips,{...clips[0],file:{...first}}],null,null),/ambiguas/)
 const stored=new Map(),saved=[]
 function folder(prefix=''){return {async getDirectoryHandle(name){return folder(prefix+name+'/')},async getFileHandle(name){const path=prefix+name;return {async createWritable(){return {async write(data){stored.set(path,data)},async close(){},async abort(){}}},async getFile(){if(!stored.has(path))throw Error('missing');return stored.get(path)}}}}}
 await saveMontageBackup(folder(),project,plan,{onSaved:name=>saved.push(name)})
 assert.equal(saved.at(-1),'montaje.json')
 const bundle=await readMontageBackup(folder())
 assert.deepEqual(bundle.files,[first,second]);assert.equal(bundle.missingSoundtrack,true)
 const recovered=restoreMontageProject(bundle.project,[{file:first,duration:20},{file:second,duration:30}])
 assert.equal(recovered.clips.length,3);assert.equal(recovered.clips[2].start,8)
 stored.set('medio-01/clip.mp4',{...first,size:99})
 await assert.rejects(readMontageBackup(folder()),/no coincide/)
 const controller=new AbortController();controller.abort()
 await assert.rejects(readMontageBackup(folder(),{signal:controller.signal}),/cancelada/)
})

test('analog styles render deterministic bounded textures, and text designs survive project validation',async()=>{
 const {textDesigns,strongCameraModes,strongCameraKeys}=await import(projectUrl)
 for(const filter of ['super8','disposable','camcorder','filmmono','filmwarm','instant']){
  assert.equal(cleanClipLook({filter}).filter,filter)
  const render=()=>{const calls=[];const g={addColorStop:(...a)=>calls.push(a)};const ctx={canvas:{width:1280,height:720},save:()=>calls.push('save'),restore:()=>calls.push('restore'),fillRect:(...a)=>calls.push(a),createRadialGradient:()=>g,createLinearGradient:()=>g};drawCreativeOverlay(ctx,filter,1.5);return calls}
  const calls=render();assert.deepEqual(calls,render());assert.equal(calls[0],'save');assert.equal(calls.at(-1),'restore');assert.ok(calls.length>100)
 }
 for(const design of textDesigns){const [l]=cleanLayers([{id:'test',type:'text',text:'Título',design:design.value,start:0,end:5,enter:'pop',exit:'swing'}]);assert.equal(l.design,design.value);assert.equal(l.enter,'pop');assert.equal(l.exit,'swing');assert.ok(animatedLayer(l,.25).size>0)}
 for(const mode of strongCameraModes){const keys=strongCameraKeys(mode.id,12,{},1.4);assert.equal(keys[0].time,0);assert.equal(keys.at(-1).time,12);assert.ok(keys.every(k=>k.cameraZoom>=1&&k.cameraZoom<=3&&Math.abs(k.cameraX)<=1));assert.ok(keys.some(k=>k.cameraZoom>1.5))}
 assert.deepEqual(strongCameraKeys('invalid',12),[])
})
test('four-slot templates use real user files and persist animated clip looks in portable montages',async()=>{
 const {slotTemplates,slotTemplateClips}=await import(projectUrl)
 let n=0
 const a={file:{name:'clip.mp4',size:1000,type:'video/mp4'},duration:20,url:'blob:one'},b={file:{name:'foto.jpg',size:500,type:'image/jpeg'},duration:10,url:'blob:two'}
 for(const p of slotTemplates){
  const clips=slotTemplateClips(p.id,[a,b,a,b],()=> 'slot-'+(++n),'Mi historia')
  assert.equal(clips.length,4);assert.equal(clips[0].file,a.file);assert.equal(clips[1].file,b.file);assert.equal(clips[2].file,a.file)
  assert.equal(clips.reduce((sum,c)=>sum+clipOutputDuration(c),0),14)
  assert.equal(clips[0].look.filter,p.filter);assert.ok(clips[0].look.sceneKeys.length>1)
  assert.ok(clips[0].look.layers.some(l=>l.text==='Mi historia'))
  const restored=restoreMontageProject(montageProject(clips,{formatMode:'vertical'}),[a,b])
  assert.deepEqual(restored.clips[0].look,clips[0].look)
  if(p.id==='sweet-moments')assert.equal(clips[1].look.layers.length,4)
 }
 assert.throws(()=>slotTemplateClips('sweet-moments',[a],()=> 'x'))
})

test('template demo timeline matches the four editable photo slots and original scenes draw deterministically',async()=>{
 const {demoSceneAt,demoDuration,demoSceneSeconds,drawDemoScene}=await import('../src/services/nexoraTemplateDemo.js')
 const {slotTemplates,slotTemplateClips}=await import(projectUrl)
 assert.deepEqual(demoSceneAt(0),{index:0,local:0})
 assert.deepEqual(demoSceneAt(3.5),{index:1,local:0})
 assert.deepEqual(demoSceneAt(10.5),{index:3,local:0})
 assert.equal(demoSceneAt(14).index,3)
 assert.ok(demoSceneAt(14).local<3.5)
 assert.equal(demoSceneAt(NaN).index,0)
 let n=0
 for(const p of slotTemplates){
  const assets=Array.from({length:4},(_,i)=>({file:{name:p.id+'-'+i+'.png',type:'image/png',size:100},duration:10}))
  const clips=slotTemplateClips(p.id,assets,()=> 'demo-'+(++n),'Prueba')
  assert.equal(clips.reduce((sum,c)=>sum+clipOutputDuration(c),0),demoDuration)
  assert.ok(clips.every(c=>clipOutputDuration(c)===demoSceneSeconds))
  const run=i=>{const calls=[];const gradient={addColorStop:(...a)=>calls.push(a)};const ctx=new Proxy({canvas:{width:270,height:480},createLinearGradient:()=>gradient},{get:(o,k)=>k in o?o[k]:(...a)=>calls.push([k,...a]),set:()=>true});drawDemoScene(ctx,p.id,i);return calls}
  for(let i=0;i<4;i++){assert.deepEqual(run(i),run(i));assert.ok(run(i).some(c=>c[0]==='fillRect'));assert.equal(run(i).at(-1)[0],'restore')}
  assert.notDeepEqual(run(0),run(1))
 }
 assert.throws(()=>drawDemoScene({},'invalid',0))
})

test('creative home uses existing tool IDs, accent-insensitive search and four most recent local plans',async()=>{
 const {creativeHomeTools,recentCreativePlans,workspaceTool,workspaceTools}=await import('../src/services/nexoraWorkspace.js')
 assert.equal(creativeHomeTools().length,workspaceTools.length)
 assert.ok(creativeHomeTools().every(t=>workspaceTool(t.id)===t.id))
 assert.equal(creativeHomeTools('musica')[0].id,'audio')
 assert.equal(creativeHomeTools('subtitulos')[0].id,'text')
 assert.deepEqual(creativeHomeTools('inexistente'),[])
 const plans=Array.from({length:6},(_,i)=>({id:'plan-'+i,title:'Producción '+i,updatedAt:i}))
 assert.deepEqual(recentCreativePlans(plans).map(p=>p.id),['plan-5','plan-4','plan-3','plan-2'])
 assert.deepEqual(recentCreativePlans(null),[])
})

test('photo studio bounds dimensions, keeps crop covered, and validates non-destructive settings',async()=>{
 const {photoSettings,photoOutputSize,photoGeometry,drawPhoto}=await import('../src/services/nexoraPhoto.js')
 assert.deepEqual(photoOutputSize(4000,3000),{width:4000,height:3000})
 assert.deepEqual(photoOutputSize(4000,3000,{rotation:90}),{width:3000,height:4000})
 assert.deepEqual(photoOutputSize(4000,3000,{format:'square'}),{width:3000,height:3000})
 assert.deepEqual(photoOutputSize(4000,3000,{format:'portrait'}),{width:2400,height:3000})
 assert.deepEqual(photoOutputSize(6000,4000),{width:4096,height:2731})
 assert.throws(()=>photoOutputSize(8000,4000))
 assert.equal(photoSettings({zoom:9}).zoom,3)
 assert.equal(photoSettings({rotation:45,look:'bad'}).rotation,0)
 for(const rotation of [0,90,180,270]){
  const g=photoGeometry(4000,3000,960,960,{rotation,zoom:2,panX:1,panY:-1})
  const rw=rotation%180===0?4000:3000,rh=rotation%180===0?3000:4000
  assert.ok(g.x-rw*g.scale/2<=.001&&g.x+rw*g.scale/2>=959.999)
  assert.ok(g.y-rh*g.scale/2<=.001&&g.y+rh*g.scale/2>=959.999)
 }
 const calls=[],ctx=new Proxy({canvas:{width:960,height:540}},{get:(o,k)=>k in o?o[k]:(...a)=>calls.push([k,...a]),set:(o,k,v)=>{o[k]=v;return true}})
 drawPhoto(ctx,{width:4000,height:3000},{rotation:90,mirror:true,look:'vintage'})
 assert.equal(calls[0][0],'save');assert.equal(calls.at(-1)[0],'restore')
 assert.ok(calls.some(c=>c[0]==='rotate'&&c[1]===Math.PI/2))
 assert.ok(calls.some(c=>c[0]==='scale'&&c[1]===-1))
 assert.match(ctx.filter,/sepia/)
 const {creativeHomeTools}=await import('../src/services/nexoraWorkspace.js')
 assert.ok(creativeHomeTools('fotografia').some(t=>t.id==='photo'))
})

test('seven reusable template themes preserve editable text and media slots',async()=>{
 const {slotTemplates,slotTemplateClips}=await import(projectUrl)
 assert.equal(slotTemplates.length,7)
 assert.equal(new Set(slotTemplates.map(p=>p.id)).size,7)
 let n=0
 const assets=Array.from({length:4},(_,i)=>({file:{name:'video-'+i+'.mp4',size:1000,type:'video/mp4'},duration:20}))
 for(const id of ['birthday','gaming-highlights','travel-diary','product-showcase']){
  const clips=slotTemplateClips(id,assets,()=> 'theme-'+(++n),'Mi título')
  assert.equal(clips.length,4)
  assert.ok(clips[0].look.layers.some(l=>l.text==='Mi título'))
  assert.ok(clips.slice(1).every(c=>c.look.layers.some(l=>l.name==='Rótulo editable')))
  assert.ok(clips.every(c=>c.look.layers.length<=12))
  assert.equal(clips.reduce((sum,c)=>sum+clipOutputDuration(c),0),14)
  assert.deepEqual(clips.map(c=>c.file),assets.map(a=>a.file))
 }
})

test('public gallery highlights only catalog media with valid covers on the unfiltered first page',async()=>{
 const {gallerySpotlight,galleryViewMode}=await import('../src/services/nexoraGallery.js')
 const url=p=>typeof p==='string'&&/^\/api\/v1\/sensaciones\/media\/\d+\/(file|poster)$/.test(p)?p:undefined
 const photo={id:1,kind:'photo',url:'/api/v1/sensaciones/media/1/file',title:'Fotografía'}
 const noPoster={id:2,kind:'video',url:'/api/v1/sensaciones/media/2/file'}
 const video={id:3,kind:'video',url:'/api/v1/sensaciones/media/3/file',poster_url:'/api/v1/sensaciones/media/3/poster'}
 assert.deepEqual(gallerySpotlight([noPoster,photo,video],{},url),{item:photo,cover:photo.url})
 assert.deepEqual(gallerySpotlight([video,photo],{},url),{item:video,cover:video.poster_url})
 assert.equal(gallerySpotlight([noPoster],{},url),null)
 assert.equal(gallerySpotlight([{...photo,url:'https://external.invalid/image.png'}],{},url),null)
 assert.equal(gallerySpotlight([photo],{page:2},url),null)
 assert.equal(gallerySpotlight([photo],{kind:'photo'},url),null)
 assert.equal(gallerySpotlight([photo],{search:'boda'},url),null)
 assert.equal(galleryViewMode('grid'),'grid')
 assert.equal(galleryViewMode('list'),'list')
 assert.equal(galleryViewMode('unknown'),'cinema')
})

test('long single export validates duration and streams ordered bounded chunks without retaining the entire recording',async()=>{
 const {longSingleRange,createLongChunkSink}=await import('../src/services/nexoraLongExport.js')
 assert.equal(longSingleRange(0,1800,1800).total,1800)
 assert.equal(longSingleRange(0,3600,3600,2).total,1800)
 assert.throws(()=>longSingleRange(0,1801,1801))
 assert.throws(()=>longSingleRange(0,.25,10))
 const writes=[],writer={async write(blob){writes.push(await blob.text())}}
 const sink=createLongChunkSink(writer,{maxBytes:16,maxPending:8})
 await Promise.all([sink.enqueue(new Blob(['abc'])),sink.enqueue(new Blob(['def']))])
 assert.equal(await sink.finish(),6);assert.deepEqual(writes,['abc','def'])
 assert.throws(()=>sink.enqueue(new Blob(['x'])))
 const small=createLongChunkSink(writer,{maxBytes:3,maxPending:3})
 assert.throws(()=>small.enqueue(new Blob(['abcd'])))
 let release
 const slow=createLongChunkSink({write:()=>new Promise(resolve=>{release=resolve})},{maxBytes:20,maxPending:3})
 const first=slow.enqueue(new Blob(['abc']))
 assert.throws(()=>slow.enqueue(new Blob(['x'])))
 await Promise.resolve();release();await first
 assert.equal(await slow.finish(),3)
 const broken=createLongChunkSink({async write(){throw Error('Disco lleno')}})
 await assert.rejects(broken.enqueue(new Blob(['a'])),/Disco lleno/)
 await assert.rejects(broken.finish(),/Disco lleno/)
 const controller=new AbortController(),cancelled=createLongChunkSink(writer,{signal:controller.signal});controller.abort()
 assert.throws(()=>cancelled.enqueue(new Blob(['a'])),/cancelada/)
})

test('long export checks bytes on disk and records completed files with explicit inspection limits',async()=>{
 const {verifyLongFile,writeLongReceipt}=await import('../src/services/nexoraLongExport.js')
 const file=new Blob(['video-data'],{type:'video/webm'})
 const handle={async getFile(){return file}}
 assert.equal(await verifyLongFile(handle,file.size),file)
 await assert.rejects(verifyLongFile(handle,file.size+1),/no coincide/)
 await assert.rejects(verifyLongFile(handle,0),/no válido/)
 let data,closed=false,aborted=false
 const dir={async getFileHandle(name,opts){assert.equal(name,'exportacion.json');assert.equal(opts.create,true);return {async createWritable(){return {async write(blob){data=JSON.parse(await blob.text())},async close(){closed=true},async abort(){aborted=true}}}}}}
 const entries=[{name:'nexora-video.webm',bytes:file.size,expectedSeconds:600,inspection:{status:'duration-unknown',duration:null,width:1280,height:720}}]
 assert.equal(await writeLongReceipt(dir,entries,{mode:'single',total:600}),'exportacion.json')
 assert.equal(closed,true);assert.equal(data.format,'nexora-export-v1');assert.deepEqual(data.files,entries);assert.match(data.note,/no garantiza/)
 await assert.rejects(writeLongReceipt(dir,[{...entries[0],name:'../video.webm'}],{mode:'single',total:600}),/inválido/)
 const controller=new AbortController()
 const cancelDir={async getFileHandle(){return {async createWritable(){return {async write(){controller.abort()},async close(){throw Error('No debe cerrar')},async abort(){aborted=true}}}}}}
 await assert.rejects(writeLongReceipt(cancelDir,entries,{mode:'single',total:600,signal:controller.signal}),/cancelada/)
 assert.equal(aborted,true)
})

test('long creative exports accept single-source overlays and music but reject unsupported or out-of-range edits',async()=>{
 const {validateLongCreative}=await import('../src/services/nexoraLongExport.js')
 const settings={total:1200,options:{title:'Mi historia',layers:[{end:20}],cues:[{end:30}],effects:{pip:{enabled:false}}},voiceFile:{size:100},voiceOffset:50,musicFile:{size:100},logoFile:{size:100}}
 assert.equal(validateLongCreative(settings),true)
 for(const extra of [{segments:[{start:0,end:3}]},{montage:[{}]},{secondaryFile:{}},{soundCues:[{}]},{options:{effects:{pip:{enabled:true}}}},{total:1801},{voiceOffset:1200},{options:{cues:[{end:1201}]}},{options:{layers:[{end:1201}]}}])assert.throws(()=>validateLongCreative({...settings,...extra}))
 assert.equal(validateLongCreative({total:1800}),true)
})

test('preview quality bounds preview pixels and schedules frames only during active playback',async()=>{
 const {previewProfile,previewDimensions,previewFrameDue,createPreviewLoop}=await import('../src/services/nexoraPreviewQuality.js')
 assert.deepEqual(previewDimensions(1920,1080,'light'),[480,270])
 assert.deepEqual(previewDimensions(1080,1920,'balanced'),[405,720])
 assert.deepEqual(previewDimensions(1920,1080,'high'),[960,540])
 assert.deepEqual(previewDimensions(320,240,'high'),[320,240])
 assert.equal(previewProfile('unknown').value,'balanced')
 assert.equal(previewFrameDue(20,0,'light'),false)
 assert.equal(previewFrameDue(50,0,'light'),true)
 let active=false,draws=0,next=0
 const pending=new Map()
 const loop=createPreviewLoop({active:()=>active,draw:()=>draws++,mode:()=> 'light',request:cb=>{pending.set(++next,cb);return next},cancel:id=>pending.delete(id)})
 function step(t){const [id,cb]=pending.entries().next().value;pending.delete(id);cb(t)}
 loop.sync();assert.equal(pending.size,0)
 active=true;loop.sync();loop.sync();assert.equal(pending.size,1)
 step(0);assert.equal(draws,1)
 step(16);assert.equal(draws,1)
 step(50);assert.equal(draws,2)
 active=false;loop.sync();assert.equal(pending.size,0)
 active=true;loop.sync();step(51);assert.equal(draws,3)
 loop.dispose();loop.sync();assert.equal(pending.size,0)
})

test('long montage supports 30 minutes, preserves project and soundtrack offsets and rejects overflow',async()=>{
 const {montageDurationLimit}=await import(projectUrl)
 assert.equal(montageDurationLimit,1800)
 const asset={file:{name:'long.mp4',size:1000,type:'video/mp4'},duration:600,url:'blob:long'}
 const clips=Array.from({length:3},(_,i)=>({...asset,id:'long-'+i,start:0,end:600}))
 assert.equal(normalizeMontage(clips).reduce((sum,c)=>sum+clipOutputDuration(c),0),1800)
 assert.throws(()=>normalizeMontage([...clips,{...asset,start:0,end:1}]))
 const saved=montageProject(clips,{soundtrack:{offset:900,volume:.4}})
 assert.equal(saved.settings.soundtrack.offset,900)
 const restored=restoreMontageProject(saved,[asset])
 assert.equal(restored.clips.length,3)
 assert.equal(restored.settings.soundtrack.offset,900)
 assert.equal(montagePosition(restored.clips,1250).index,2)
 assert.throws(()=>normalizeMontage(Array.from({length:13},()=>({...asset,start:0,end:1}))))
})


test('Effects Pack color catalog is shared by photo, video and montage with safe stable IDs',async()=>{
 const {packColorFilters,packColorFilter,findCreativeFilters,creativeFilters}=await import(projectUrl)
 const {photoLooks,photoSettings,drawPhoto}=await import('../src/services/nexoraPhoto.js')
 assert.equal(packColorFilters.length,64);assert.equal(new Set(packColorFilters.map(p=>p.value)).size,64);assert.equal(new Set(packColorFilters.map(p=>p.filter)).size,64)
 assert.equal(photoLooks.length,70);assert.equal(creativeFilters.length,80)
 assert.equal(packColorFilter('constructor'),'');assert.equal(packColorFilter('url(https://invalid.example)'),'')
 assert.ok(findCreativeFilters(creativeFilters,'NEÓN').some(p=>p.value==='pack-cyberpunk'))
 assert.ok(findCreativeFilters(creativeFilters,'blanco negro').some(p=>p.value==='pack-noir'))
 for(const p of packColorFilters){
  assert.match(p.value,/^pack-[a-z0-9-]+$/);assert.match(p.filter,/^(?: (?:sepia|contrast|brightness|saturate|hue-rotate|grayscale)\(-?\d+(?:\.\d+)?(?:deg)?\))+$/)
  assert.equal(photoSettings({look:p.value}).look,p.value);assert.equal(cleanClipLook({filter:p.value}).filter,p.value);assert.equal(projectSettings({format:'sensaciones-video-lab-v1',source:{name:'demo.mp4',size:1024,duration:6},settings:{selection:{start:0,end:4},clips:[],filter:p.value}}).filter,p.value)
  const calls=[],ctx={canvas:{width:640,height:360},save(){},restore(){},fillRect(){},clearRect(){},translate(){},rotate(){},scale(){},drawImage(){calls.push(this.filter)},filter:'none'}
  drawComposition(ctx,{videoWidth:640,videoHeight:360},{filter:p.value});drawPhoto(ctx,{width:640,height:360},{look:p.value});assert.ok(calls[0].endsWith(p.filter));assert.equal(calls[0],calls[1])
 }
})


test('filter intensity is backward compatible, bounded and uses identical Canvas recipes',async()=>{
 const {scaleFilterRecipe,cleanFilterIntensity,packColorFilter}=await import(projectUrl)
 const {photoSettings,drawPhoto}=await import('../src/services/nexoraPhoto.js')
 const filter='pack-noir',recipe=packColorFilter(filter)
 assert.equal(cleanFilterIntensity(undefined),100);assert.equal(cleanFilterIntensity(-4),0);assert.equal(cleanFilterIntensity(120),100);assert.equal(cleanFilterIntensity('0'),100)
 assert.equal(scaleFilterRecipe(recipe,100),recipe);assert.equal(scaleFilterRecipe(recipe,0),'')
 assert.equal(scaleFilterRecipe(' brightness(1.2) grayscale(1) hue-rotate(-20deg) blur(.6px)',50),' brightness(1.1) grayscale(0.5) hue-rotate(-10deg) blur(0.3px)')
 assert.equal(scaleFilterRecipe(' url(https://example.com)',100),'')
 assert.equal(photoSettings({}).filterIntensity,100);assert.equal(cleanClipLook({}).filterIntensity,100)
 assert.equal(cleanClipLook({filter,filterIntensity:35}).filterIntensity,35)
 const project={format:'sensaciones-video-lab-v1',source:{name:'demo.mp4',size:1024,duration:6},settings:{selection:{start:0,end:4},clips:[],filter,filterIntensity:35}}
 assert.equal(projectSettings(project).filterIntensity,35)
 const calls=[],ctx={canvas:{width:640,height:360},save(){},restore(){},fillRect(){},clearRect(){},translate(){},rotate(){},scale(){},drawImage(){calls.push(this.filter)},filter:'none'}
 for(const intensity of [0,35,100]){
  drawComposition(ctx,{videoWidth:640,videoHeight:360},{filter,filterIntensity:intensity})
  drawPhoto(ctx,{width:640,height:360},{look:filter,filterIntensity:intensity})
  assert.equal(calls.at(-1),calls.at(-2))
  assert.ok(calls.at(-1).endsWith('hue-rotate(0deg)'+scaleFilterRecipe(recipe,intensity)))
 }
 const overlayCalls=[],overlay={canvas:{width:100,height:100},globalAlpha:1,save(){},restore(){this.globalAlpha=1},fillRect(){overlayCalls.push(this.globalAlpha)}}
 drawCreativeOverlay(overlay,'vhs',0,0);assert.equal(overlayCalls.length,0)
 drawCreativeOverlay(overlay,'vhs',0,50);assert.ok(overlayCalls.length>0&&overlayCalls.every(a=>a===.5));assert.equal(overlay.globalAlpha,1)
})


test('filter library validates preferences, shares pack IDs and keeps different legacy looks separate',async()=>{
 const {libraryFilterKey,cleanFilterLibrary,readFilterLibrary,updateFilterLibrary,browseFilterLibrary,recentFilterLimit}=await import('../src/services/nexoraFilterLibrary.js')
 const {creativeFilters}=await import('../src/services/sensacionesProject.js')
 const {photoLooks}=await import('../src/services/nexoraPhoto.js')
 assert.equal(libraryFilterKey('photo','pack-noir'),libraryFilterKey('video','pack-noir'))
 assert.notEqual(libraryFilterKey('photo','cinema'),libraryFilterKey('video','cinema'))
 assert.equal(libraryFilterKey('video','constructor'),null);assert.equal(libraryFilterKey('unknown','pack-noir'),null)
 assert.deepEqual(readFilterLibrary('{bad'),{favorites:[],recent:[]})
 assert.deepEqual(cleanFilterLibrary({favorites:['pack-noir','pack-noir','bad','photo:cinema',{}],recent:['https://example.com'],media:'private'}),{favorites:['pack-noir','photo:cinema'],recent:[]})
 let prefs=updateFilterLibrary(null,'photo','pack-noir','favorite')
 assert.deepEqual(browseFilterLibrary(creativeFilters,'video',prefs,'favorites').map(p=>p.value),['pack-noir'])
 prefs=updateFilterLibrary(prefs,'video','pack-noir','favorite')
 assert.equal(prefs.favorites.length,0)
 for(const p of creativeFilters)prefs=updateFilterLibrary(prefs,'video',p.value,'recent')
 assert.equal(prefs.recent.length,recentFilterLimit)
 prefs=updateFilterLibrary(prefs,'photo','pack-noir','recent')
 assert.equal(prefs.recent[0],'pack-noir');assert.equal(new Set(prefs.recent).size,recentFilterLimit)
 assert.equal(browseFilterLibrary(photoLooks,'photo',prefs,'recent')[0].value,'pack-noir')
 assert.ok(browseFilterLibrary(creativeFilters,'video',prefs,'analog','vhs').some(p=>p.value==='vhs'))
 assert.ok(browseFilterLibrary(photoLooks,'photo',prefs,'portrait').some(p=>p.value==='warm'))
 assert.ok(browseFilterLibrary(creativeFilters,'video',prefs,'gaming','NEÓN').some(p=>p.value==='pack-neon-glow'))
 assert.equal(browseFilterLibrary(creativeFilters,'video',prefs,'favorites').length,0)
})


test('Effects Pack stickers extend the procedural library without unsafe external or animated SVG',async()=>{
 const {allGraphicAssets,graphicAssets,findGraphicAssets,graphicPreview,graphicExportCanvas}=await import('../src/services/nexoraGraphics.js')
 const {packStickerAssets,packStickerPreview,packStickerCanvas}=await import('../src/services/nexoraPackStickers.js')
 assert.equal(graphicAssets.length,24);assert.equal(packStickerAssets.length,59);assert.equal(allGraphicAssets.length,83)
 assert.equal(new Set(allGraphicAssets.map(a=>a.id)).size,83)
 assert.ok(findGraphicAssets('all','casete').some(a=>a.id==='pack-retro-cassette'))
 assert.ok(findGraphicAssets('frames','polaroid').some(a=>a.id==='pack-retro-polaroid-frame'))
 assert.equal(packStickerPreview('constructor'),'');await assert.rejects(()=>packStickerCanvas('missing'))
 for(const asset of packStickerAssets){
  const src=graphicPreview(asset.id,'#ffffff')
  assert.equal(src,graphicPreview(asset.id,'#000000'))
  assert.ok(src.startsWith('data:image/svg+xml;charset=utf-8,'))
  const svg=decodeURIComponent(src.split(',').slice(1).join(','))
  assert.match(svg,/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="\d+" height="\d+" viewBox="/)
  assert.doesNotMatch(svg,/<(?:script|foreignObject|animate|image|use)\b|\son\w+=|\b(?:href|src)=|url\((?!#[a-z]+\))/i)
  assert.ok(asset.fixedColor)
 }
 const previous={document:globalThis.document,Image:globalThis.Image}
 const draws=[]
 try{
  globalThis.Image=class {set src(value){this.url=value;queueMicrotask(()=>this.onload())}}
  globalThis.document={createElement:()=>({getContext:()=>({drawImage:(...a)=>draws.push(a)})})}
  const c=await graphicExportCanvas('pack-retro-cassette','#ffffff',512)
  assert.equal(c.width,512);assert.equal(c.height,341);assert.equal(draws.length,1)
 }finally{if(previous.document===undefined)delete globalThis.document;else globalThis.document=previous.document;if(previous.Image===undefined)delete globalThis.Image;else globalThis.Image=previous.Image}
})


test('photo stickers are bounded, ordered, independent of photo color and included in final Canvas output',async()=>{
 const {cleanPhotoStickers,photoStickerLimit,photoStickerGeometry,movePhotoSticker,photoStickerHitTest}=await import('../src/services/nexoraPhotoStickers.js')
 const {drawPhoto}=await import('../src/services/nexoraPhoto.js')
 const one={id:'a',assetId:'pack-retro-cassette',x:.25,y:.75,size:.5,rotation:90,opacity:.4,color:'#ff0000'},two={id:'b',assetId:'heart',x:1,y:0,size:.2}
 const list=cleanPhotoStickers([one,two,{...one},{id:'bad',assetId:'unknown'}])
 assert.equal(list.length,2);assert.equal(list[1].opacity,1)
 assert.equal(cleanPhotoStickers(Array.from({length:20},(_,i)=>({...one,id:'a'+i}))).length,photoStickerLimit)
 assert.deepEqual(cleanPhotoStickers([{...one,x:-4,y:4,size:99,opacity:-1,rotation:999,color:'invalid'}])[0],{...one,x:0,y:1,size:1.5,opacity:0,rotation:180,color:'#ff681e'})
 assert.deepEqual(movePhotoSticker(list,'a',1).map(s=>s.id),['b','a'])
 const hitImages=new Map([['a',{width:200,height:100}],['b',{width:100,height:100}]]);assert.equal(photoStickerHitTest(list,hitImages,800,400,.25,.75),'a');assert.equal(photoStickerHitTest(list,hitImages,800,400,2,2),null)
 assert.deepEqual(photoStickerGeometry(list[0],{width:400,height:200},800,400),{x:200,y:300,width:200,height:100})
 const base={width:800,height:400},imgA={width:400,height:200},imgB={width:100,height:100},images=new Map([['a',imgA],['b',imgB]])
 const calls=[],ctx={canvas:{width:800,height:400},globalAlpha:1,filter:'none',save(){},restore(){},clearRect(){},translate(){},rotate(){},scale(){},drawImage(...args){calls.push({args,filter:this.filter,alpha:this.globalAlpha})}}
 drawPhoto(ctx,base,{look:'vintage'},false,list,images)
 assert.deepEqual(calls.map(c=>c.args[0]),[base,imgA,imgB]);assert.match(calls[0].filter,/sepia/);assert.equal(calls[1].filter,'none');assert.equal(calls[1].alpha,.4)
 assert.deepEqual(calls[1].args.slice(1),[-100,-50,200,100])
 calls.length=0;drawPhoto(ctx,base,{look:'vintage'},true,list,images);assert.equal(calls.length,1)
 assert.throws(()=>drawPhoto(ctx,base,{},false,list,new Map()),/Falta preparar/)
})


test('montage quick stickers use portable clip layers, protect keyframes and respect layer budgets',async()=>{
 const {addMontageSticker,editMontageSticker,removeMontageSticker,reorderMontageSticker,canAddMontageSticker}=await import('../src/services/nexoraMontageStickers.js')
 const {montageProject,restoreMontageProject,clipCompositionOptions}=await import('../src/services/sensacionesProject.js')
 const file={name:'clip.mp4',type:'video/mp4',size:100},clip={id:'clip-a',file,url:'blob:clip',duration:12,start:0,end:12},data='data:image/png;base64,AAAA'
 let clips=addMontageSticker([clip],clip.id,{id:'sticker-a',assetId:'pack-neon-heart',data})
 assert.equal(clip.look,undefined);assert.equal(clips[0].look.layers[0].end,12)
 clips=addMontageSticker(clips,clip.id,{id:'sticker-b',assetId:'heart',data})
 clips=editMontageSticker(clips,clip.id,'sticker-a',{x:.2,opacity:.5,enter:'fade',start:1,end:8,data:'ignored',id:'ignored'})
 const layer=clips[0].look.layers[0];assert.equal(layer.data,data);assert.equal(layer.id,'sticker-a');assert.equal(layer.opacity,.5);assert.equal(layer.start,1);assert.equal(layer.enter,'fade')
 assert.throws(()=>editMontageSticker(clips,clip.id,'sticker-a',{end:13}),/Intervalo/)
 assert.throws(()=>editMontageSticker([{...clips[0],look:{...clips[0].look,layers:[{...layer,keyframes:[{time:1}]}]}}],clip.id,'sticker-a',{x:.5}),/fotogramas clave/)
 clips=reorderMontageSticker(clips,clip.id,'sticker-a',1)
 assert.deepEqual(clips[0].look.layers.map(l=>l.id),['sticker-b','sticker-a'])
 const restored=restoreMontageProject(montageProject(clips),[clip])
 assert.deepEqual(clipCompositionOptions({},restored.clips[0]).layers,clips[0].look.layers)
 clips=removeMontageSticker(clips,clip.id,'sticker-b')
 for(let i=0;i<7;i++)clips=addMontageSticker(clips,clip.id,{id:'extra-'+i,assetId:'heart',data})
 assert.equal(canAddMontageSticker(clips[0]),false)
 assert.throws(()=>addMontageSticker(clips,clip.id,{id:'overflow',assetId:'heart',data}))
})


test('photo JSON backups preserve local stickers and validate the original identity',async()=>{
 const {cleanPhotoBackup,readPhotoBackup,matchesPhotoSource}=await import('../src/services/nexoraPhotoBackup.js')
 const source={name:'original.jpg',size:100,type:'image/jpeg',sha256:'a'.repeat(64)}
 const raw={format:'nexora-photo-project-v1',source,settings:{look:'pack-noir',filterIntensity:45},stickers:[{id:'s1',assetId:'heart',opacity:.3}]}
 const saved=readPhotoBackup(JSON.stringify(raw))
 assert.equal(saved.settings.filterIntensity,45);assert.equal(saved.stickers[0].opacity,.3)
 assert.ok(matchesPhotoSource(source,{...source,name:'renamed.jpg'}));assert.equal(matchesPhotoSource(source,{...source,sha256:'b'.repeat(64)}),false)
 assert.throws(()=>cleanPhotoBackup({...raw,stickers:[{id:'bad',assetId:'unknown'}]}))
 assert.throws(()=>readPhotoBackup(' '.repeat(65537)))
 assert.throws(()=>cleanPhotoBackup({...raw,source:{...source,sha256:'bad'}}))
})

test('sticker favorites are validated and shared by graphic identifier',async()=>{
 const {cleanStickerFavorites,browseStickers}=await import('../src/services/nexoraStickerFavorites.js')
 const ids=cleanStickerFavorites(['heart','pack-neon-heart','heart','invalid',{}])
 assert.deepEqual(ids,['heart','pack-neon-heart'])
 assert.deepEqual(browseStickers('favorites','',ids).map(x=>x.id),ids)
 assert.equal(browseStickers('favorites','neon',ids)[0].id,'pack-neon-heart')
})


test('visual effects provide bounded Canvas equivalents and preserve editable settings',async()=>{
 const {visualEffectCatalog,cleanVisualEffects,drawVisualEffects}=await import(projectUrl)
 const {photoSettings}=await import('../src/services/nexoraPhoto.js')
 assert.equal(visualEffectCatalog.filter(x=>x.texture).length,11)
 assert.equal(visualEffectCatalog.filter(x=>x.animated).length,21)
 const raw=[{id:'grain',amount:2},{id:'grain',amount:.3},{id:'vignette',amount:-1},{id:'dust'}]
 assert.deepEqual(cleanVisualEffects(raw),[{id:'grain',amount:1},{id:'vignette',amount:0}])
 assert.deepEqual(photoSettings({visualEffects:raw}).visualEffects,cleanVisualEffects(raw))
 assert.deepEqual(cleanClipLook({visualEffects:raw}).visualEffects,cleanVisualEffects(raw))
 const calls=[],g={addColorStop(){}},ctx={canvas:{width:640,height:360},save(){calls.push('save')},restore(){calls.push('restore')},fillRect(){calls.push('fill')},createLinearGradient(){return g},createRadialGradient(){return g},beginPath(){},arc(){},fill(){calls.push('fill')}}
 for(const effect of visualEffectCatalog.filter(e=>!['zoom-pulse','shake','glitch-slices','blur-edges','paper-reveal','strip-reveal','comic-panels','neon-frame','glass-split','depth-zoom','ink-reveal'].includes(e.id))){calls.length=0;drawVisualEffects(ctx,[{id:effect.id,amount:.5}],2);assert.equal(calls[0],'save');assert.equal(calls.at(-1),'restore');assert.ok(calls.includes('fill'),effect.id)}
 calls.length=0;drawVisualEffects(ctx,[{id:'grain',amount:0}]);assert.equal(calls.length,0)
})


test('Effects Pack single-media template adaptations use valid editable filters and visual effects',async()=>{
 const {packProductionPresets,visualEffectCatalog}=await import(projectUrl)
 assert.equal(packProductionPresets.length,14)
 assert.equal(findProductionPresets('effects-pack').length,14)
 let n=0
 for(const p of packProductionPresets){
  const recipe=productionTemplate(p.id,12,()=> 'pack-layer-'+(++n))
  assert.ok(creativeFilterModes.includes(recipe.settings.filter),p.id)
  assert.equal(recipe.settings.visualEffects.length,p.packEffects.length)
  assert.ok(recipe.settings.visualEffects.every(e=>visualEffectCatalog.some(x=>x.id===e.id)))
  assert.ok(recipe.layers.length&&recipe.layers.every(l=>l.type==='text'))
  assert.equal(recipe.settings.formatMode,p.format)
 }
})


test('multi-photo templates preserve pack slot geometry, validate crop and export all sources',async()=>{
 const {multiPhotoTemplates,cleanMultiPhotoSettings,multiPhotoSize,multiPhotoRects,multiPhotoCover,drawMultiPhoto}=await import('../src/services/nexoraMultiPhoto.js')
 assert.equal(multiPhotoTemplates.length,3)
 assert.deepEqual(multiPhotoSize('polaroid-stack',2048),{width:1152,height:2048})
 assert.deepEqual(multiPhotoSize('collage-4',4096),{width:4096,height:4096})
 assert.throws(()=>multiPhotoSize('collage-4',8192))
 assert.deepEqual(multiPhotoRects({template:'polaroid-stack'}).map(r=>[r.index,r.rotation]),[[1,4],[0,-6]])
 assert.equal(multiPhotoRects({template:'collage-4'}).length,4)
 assert.equal(multiPhotoRects({template:'before-after',split:2})[1].x,.8)
 assert.equal(cleanMultiPhotoSettings({template:'collage-4',slots:[{zoom:99}]}).slots[0].zoom,3)
 assert.deepEqual(multiPhotoCover(400,200,100,100),{x:-50,y:0,width:200,height:100})
 const calls=[],ctx={canvas:{width:960,height:960},save(){},restore(){},fillRect(){},translate(){},rotate(){},beginPath(){},rect(){},clip(){},fillText(){},drawImage(im){calls.push(im)}}
 const images=Array.from({length:4},(_,i)=>({id:i,width:400,height:300}))
 drawMultiPhoto(ctx,images,{template:'collage-4',strength:0});assert.deepEqual(calls,images)
 calls.length=0;drawMultiPhoto(ctx,images,{template:'polaroid-stack',strength:0});assert.deepEqual(calls,[images[1],images[0]])
 calls.length=0;drawMultiPhoto(ctx,images,{template:'before-after',split:.65});assert.deepEqual(calls,images.slice(0,2))
 assert.throws(()=>drawMultiPhoto(ctx,[images[0]],{template:'collage-4'}),/Completa/)
 assert.doesNotThrow(()=>drawMultiPhoto(ctx,[],{template:'collage-4',strength:0},true))
})


test('multi-photo backup retains ordered original identities, geometry and resolution',async()=>{
 const {cleanMultiPhotoBackup,readMultiPhotoBackup}=await import('../src/services/nexoraMultiPhotoBackup.js')
 const source={name:'one.jpg',size:10,type:'image/jpeg',sha256:'a'.repeat(64)}
 const raw={format:'nexora-multi-photo-v1',sources:[source,{...source,name:'two.jpg',sha256:'b'.repeat(64)}],settings:{template:'before-after',split:.65,slots:[{zoom:2}]},resolution:4096}
 const p=readMultiPhotoBackup(JSON.stringify(raw));assert.equal(p.settings.split,.65);assert.equal(p.settings.slots[0].zoom,2);assert.equal(p.sources[1].name,'two.jpg')
 assert.throws(()=>cleanMultiPhotoBackup({...raw,sources:[source]}));assert.throws(()=>cleanMultiPhotoBackup({...raw,resolution:99999}));assert.throws(()=>readMultiPhotoBackup(' '.repeat(65537)))
 const {tryGpuVignette}=await import('../src/services/nexoraGpuVignette.js')
 assert.equal(tryGpuVignette({canvas:{}},.5),false)
})


test('multi-video compositions cap duration to shortest source and use even dimensions',async()=>{
 const {multiVideoDuration,multiVideoSize,multiVideoMaxBytes}=await import('../src/services/nexoraMultiVideo.js')
 assert.equal(multiVideoDuration([40,22],30),22);assert.equal(multiVideoDuration([40,80],60),40);assert.equal(multiVideoDuration([200,180],150),120)
 assert.throws(()=>multiVideoDuration([0,5],5));assert.throws(()=>multiVideoDuration([4],5));assert.equal(multiVideoMaxBytes,104857600)
 assert.deepEqual(multiVideoSize('polaroid-stack'),{width:406,height:720})
})


test('multi-video mixer bounds and normalizes gains and corrects small drift',async()=>{
 const {multiVideoGains,multiVideoSyncRate,syncMultiVideo}=await import('../src/services/nexoraMultiVideoAudio.js')
 assert.deepEqual(multiVideoGains([1,1,-1,NaN],4),[.5,.5,0,0])
 assert.deepEqual(multiVideoGains([.25,.5],2),[.25,.5])
 assert.deepEqual(multiVideoGains([],2),[0,0])
 assert.equal(multiVideoSyncRate(1,1.02),1)
 assert.equal(multiVideoSyncRate(1,2),1.05)
 assert.equal(multiVideoSyncRate(2,1),.95)
 const v={currentTime:2,paused:false,seeking:false,ended:false,playbackRate:1}
 syncMultiVideo([{currentTime:2.5},v]);assert.equal(v.playbackRate,1.05)
})


test('multi-video projects keep slot order, volume and duration without embedded media',async()=>{
 const {cleanMultiVideoProject,readMultiVideoProject,swapVideoSlots}=await import('../src/services/nexoraMultiVideoProject.js')
 const source={name:'a.webm',type:'video/webm',size:100,sha256:'a'.repeat(64)}
 const raw={format:'nexora-multi-video-v1',settings:{template:'before-after',split:.6,slots:[{zoom:2}]},sources:[source,{...source,name:'b.webm',sha256:'b'.repeat(64)}],audioGains:[.7,2],requested:90,stickers:[{id:'s1',assetId:'heart',x:.3,y:.4,size:.5,rotation:20,opacity:.8}],visualEffects:[{id:'grain',amount:.4}]}
 const p=readMultiVideoProject(JSON.stringify(raw))
 assert.equal(p.settings.split,.6);assert.equal(p.settings.slots[0].zoom,2);assert.equal(p.requested,90)
 assert.deepEqual(p.audioGains,[.7,1]);assert.equal(p.stickers[0].assetId,'heart');assert.equal(p.visualEffects[0].id,'grain');assert.deepEqual(swapVideoSlots(p.sources,0,1).map(s=>s.name),['b.webm','a.webm']);assert.equal(p.sources[0].name,'a.webm')
 assert.throws(()=>cleanMultiVideoProject({...raw,requested:121}));assert.throws(()=>cleanMultiVideoProject({...raw,sources:[source]}));assert.throws(()=>cleanMultiVideoProject({...raw,stickers:[{id:'bad',assetId:'not-real'}]}));assert.throws(()=>cleanMultiVideoProject({...raw,visualEffects:[{id:'not-real',amount:1}]}));assert.throws(()=>readMultiVideoProject(' '.repeat(65537)))
})


test('sound library favorites validate IDs, persist only catalog entries and filter search',async()=>{
 const {cleanSoundFavorites,browseSoundAssets}=await import('../src/services/nexoraSoundFavorites.js')
 const favorites=cleanSoundFavorites(['click','ambient-loop','click','unknown',{},'vlog-loop'])
 assert.deepEqual(favorites,['click','ambient-loop','vlog-loop'])
 assert.deepEqual(browseSoundAssets('favorites','loop',favorites).map(a=>a.id),['ambient-loop','vlog-loop'])
 assert.deepEqual(browseSoundAssets('effect','',favorites).filter(a=>favorites.includes(a.id)).map(a=>a.id),['click'])
 assert.equal(browseSoundAssets('favorites','no-match',favorites).length,0)
})


test('production template favorites accept only catalog IDs and search within favorites',async()=>{
 const {cleanProductionFavorites,browseProductionPresets}=await import('../src/services/nexoraProductionFavorites.js')
 const favorites=cleanProductionFavorites(['gaming','history','gaming','missing',{},'vlog'])
 assert.deepEqual(favorites,['gaming','history','vlog'])
 assert.deepEqual(browseProductionPresets('favorites','gaming',favorites).map(p=>p.id),['gaming'])
 assert.deepEqual(browseProductionPresets('favorites','blog',favorites).map(p=>p.id),['vlog'])
 assert.equal(browseProductionPresets('favorites','not-found',favorites).length,0)
})


test('large media uploads explain the private R2 prerequisite without bypassing server limits',async()=>{
 const {uploadLimit,validateUpload,requiresDirectUpload}=await import('../src/services/sensacionesUpload.js')
 const video={type:'video/mp4',size:4*1024*1024},photo={type:'image/jpeg',size:4*1024*1024}
 const overview={uploads_available:true,direct_uploads:false,max_video_bytes:262144000,max_photo_bytes:15728640}
 assert.equal(uploadLimit(video,overview),3*1024*1024)
 assert.match(validateUpload(video,overview),/almacenamiento privado R2/)
 assert.match(validateUpload(photo,overview),/almacenamiento privado R2/)
 assert.equal(requiresDirectUpload(video),true)
 const direct={...overview,direct_uploads:true}
 assert.equal(uploadLimit(video,direct),262144000)
 assert.equal(uploadLimit(photo,direct),15728640)
 assert.equal(validateUpload(video,direct),'')
 assert.match(validateUpload({type:'video/mp4',size:300*1024*1024},direct),/límite configurado/)
})


test('R2 diagnostic UI consumes only safe storage probe fields',async()=>{
 const {normalizeStorageProbe}=await import('../src/services/nexoraStorageDiagnostics.js')
 const parsed=normalizeStorageProbe({data:{listo:true,privado:{ok:true,driver:'s3',message:'Private storage works',diagnostico:'',secret:'must-not-be-exposed'},publico:{ok:true},configuracion:{private_bucket:'nexora-private',secret_key:true}}})
 assert.deepEqual(parsed,{allOk:true,privateOk:true,privateDriver:'s3',privateMessage:'Private storage works',privateDiagnostic:'',privateBucket:'nexora-private',publicOk:true})
 assert.equal(normalizeStorageProbe({data:{privado:{ok:true}}}),null)
 assert.equal(normalizeStorageProbe(null),null)
})


test('local photo finishing keys a uniform color with soft edges and keeps unrelated colors',async()=>{
 const {finishPhotoPixels,cleanPhotoFinish}=await import('../src/services/nexoraPhotoFinish.js')
 const pixels=new Uint8ClampedArray([0,255,0,255,0,220,0,255,255,0,0,255,0,255,0,0])
 finishPhotoPixels(pixels,{keyEnabled:true,keyColor:'#00ff00',keyTolerance:0,keyFeather:20})
 assert.equal(pixels[3],0)
 assert.ok(pixels[7]>0&&pixels[7]<255)
 assert.equal(pixels[11],255)
 assert.equal(pixels[15],0)
 assert.equal(cleanPhotoFinish({keyColor:'invalid',keyTolerance:200,warmth:-200}).keyColor,'#00ff00')
 assert.equal(cleanPhotoFinish({keyTolerance:200,warmth:-200}).keyTolerance,100)
 assert.equal(cleanPhotoFinish({warmth:-200}).warmth,-100)
 const tone=new Uint8ClampedArray([128,128,128,200])
 finishPhotoPixels(tone,{warmth:50})
 assert.ok(tone[0]>128&&tone[2]<128);assert.equal(tone[3],200)
})
test('photo finishing remains editable in JSON backups and original comparison bypasses finishing',async()=>{
 const {photoSettings,drawPhoto}=await import('../src/services/nexoraPhoto.js')
 const {cleanPhotoBackup}=await import('../src/services/nexoraPhotoBackup.js')
 const settings=photoSettings({keyEnabled:true,keyColor:'#ffffff',keyTolerance:15,keyFeather:8,warmth:20,shadows:30,highlights:-15})
 const project=cleanPhotoBackup({format:'nexora-photo-project-v1',source:{name:'fixture.png',size:10,type:'image/png',sha256:'a'.repeat(64)},settings,stickers:[]})
 assert.deepEqual(project.settings,settings)
 let reads=0,writes=0
 const frame={data:new Uint8ClampedArray([255,255,255,255])}
 const ctx={canvas:{width:1,height:1},save(){},restore(){},clearRect(){},translate(){},rotate(){},scale(){},drawImage(){},getImageData(){reads++;return frame},putImageData(){writes++}}
 drawPhoto(ctx,{width:1,height:1},settings,true)
 assert.equal(reads,0)
 drawPhoto(ctx,{width:1,height:1},settings)
 assert.equal(reads,1);assert.equal(writes,1);assert.equal(frame.data[3],0)
})


test('photo brushes preserve bounded normalized geometry and restore original alpha',async()=>{
 const {cleanPhotoMask,maskedAlpha,maskPointLimit}=await import('../src/services/nexoraPhotoMask.js')
 const mask=cleanPhotoMask([{mode:'erase',size:1,points:[[-1,2],[.123456,.4]]},{mode:'restore',size:.04,points:[[.5,.5]]},{mode:'bad',size:.1,points:[[0,0]]}])
 assert.deepEqual(mask,[{mode:'erase',size:.3,points:[[0,1],[.1235,.4]]},{mode:'restore',size:.04,points:[[.5,.5]]}])
 assert.equal(maskedAlpha(200,100,0,255),0)
 assert.equal(maskedAlpha(200,0,255,255),200)
 assert.equal(maskedAlpha(200,100,0,0),100)
 assert.equal(cleanPhotoMask([{mode:'erase',size:.1,points:Array.from({length:2000},()=>[.5,.5])}])[0].points.length,maskPointLimit)
 const {finishPhotoPixels}=await import('../src/services/nexoraPhotoFinish.js')
 const p=new Uint8ClampedArray([0,255,0,255,255,0,0,255])
 finishPhotoPixels(p,{keyEnabled:true,keyColor:'#00ff00',keyTolerance:1,keyFeather:0},{width:2,height:1,data:new Uint8ClampedArray([255,255,255,255,0,0,0,255])},2,1)
 assert.equal(p[3],255);assert.equal(p[7],0)
})
test('photo print sizes and color background settings are stable and original dimensions remain unchanged',async()=>{
 const {photoOutputSize,photoSettings}=await import('../src/services/nexoraPhoto.js')
 assert.deepEqual(photoOutputSize(4000,3000,{format:'id-3x3'}),{width:354,height:354})
 assert.deepEqual(photoOutputSize(4000,3000,{format:'id-4x4'}),{width:472,height:472})
 assert.deepEqual(photoOutputSize(4000,3000,{format:'id-35x45'}),{width:413,height:531})
 assert.equal(photoSettings({backgroundColor:'#FFFFFF'}).backgroundColor,'#ffffff')
 assert.equal(photoSettings({}).backgroundColor,'transparent')
 assert.deepEqual(photoOutputSize(4000,3000),{width:4000,height:3000})
})
test('photo recovery is isolated by user and exact source hash, with brush and background preserved',async()=>{
 const {photoRecoveryKey,encodePhotoRecovery,recoverPhotoProject}=await import('../src/services/nexoraPhotoRecovery.js')
 assert.notEqual(photoRecoveryKey(1),photoRecoveryKey(2));assert.equal(photoRecoveryKey(null),null)
 const source={name:'demo.png',size:10,type:'image/png',sha256:'a'.repeat(64)}
 const text=encodePhotoRecovery({format:'nexora-photo-project-v1',source,settings:{backgroundColor:'#ffffff',mask:[{mode:'erase',size:.1,points:[[.5,.5]]}]},stickers:[]})
 assert.equal(recoverPhotoProject(text,source).settings.mask.length,1)
 assert.equal(recoverPhotoProject(text,source).settings.backgroundColor,'#ffffff')
 assert.equal(recoverPhotoProject(text,{...source,sha256:'b'.repeat(64)}),null)
})
test('4K geometry preserves HD profiles and caps UHD source dimensions',()=>{
 assert.deepEqual(outputSize(3840,2160,2160,'wide'),[3840,2160])
 assert.deepEqual(outputSize(7680,4320,2160,'original'),[3840,2160])
 assert.deepEqual(outputSize(1920,1080,1080,'original'),[1920,1080])
 assert.deepEqual(outputSize(1280,720,720,'wide'),[1280,720])
})

test('pack 1.1 includes the 17 new film, trend and seasonal looks and preserves IDs',async()=>{
 const {packColorFilters,scaleFilterRecipe}=await import(projectUrl)
 for(const id of ['portra-400','fuji-400h','ilford-hp5','cinestill-800t','agfa-vista','pelicula-quemada','soft-girl','dark-academia','coastal-grandma','old-money','indie-film','bimbo-core','halloween','navidad','verano-playa','terror','sueno-pastel']){
  const p=packColorFilters.find(x=>x.value==='pack-'+id);assert.ok(p,id);assert.equal(scaleFilterRecipe(p.filter,100),p.filter)
 }
})
test('paper and strip reveals persist as bounded animated effects and render through shared canvas',async()=>{
 const {cleanVisualEffects,drawVisualEffects}=await import(projectUrl)
 const stack=cleanVisualEffects([{id:'paper-reveal',amount:2},{id:'strip-reveal',amount:.8}])
 assert.deepEqual(stack,[{id:'paper-reveal',amount:1},{id:'strip-reveal',amount:.8}])
 const calls=[],scratch={width:320,height:180,getContext:()=>({clearRect(){},drawImage(){}})}
 const ctx={canvas:{width:320,height:180,ownerDocument:{createElement:()=>scratch}},save(){calls.push('save')},restore(){calls.push('restore')},fillRect(){calls.push('fill')},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){calls.push('clip')},drawImage(){calls.push('image')},stroke(){calls.push('stroke')},rect(){}}
 drawVisualEffects(ctx,stack,.65)
 assert.ok(calls.includes('stroke'));assert.ok(calls.includes('clip'));assert.ok(calls.includes('image'))
 assert.equal(calls.filter(x=>x==='save').length,calls.filter(x=>x==='restore').length)
})

test('Motion Lab effect timing is bounded, backwards compatible and independent of source time',async()=>{
 const {cleanVisualEffects,drawVisualEffects}=await import(projectUrl)
 assert.deepEqual(cleanVisualEffects([{id:'grain',amount:.3}]),[{id:'grain',amount:.3}])
 const effect=cleanVisualEffects([{id:'comic-panels',amount:2,start:-4,duration:500,speed:10}])[0]
 assert.deepEqual(effect,{id:'comic-panels',amount:1,start:0,duration:300,speed:3})
 const calls=[],scratch={width:320,height:180,getContext:()=>({clearRect(){},drawImage(){}})}
 const ctx={canvas:{width:320,height:180,ownerDocument:{createElement:()=>scratch}},save(){calls.push('save')},restore(){calls.push('restore')},fillRect(){calls.push('fill')},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){calls.push('clip')},drawImage(){calls.push('image')},stroke(){},strokeRect(){calls.push('stroke')},rect(){}}
 const timed=[{id:'comic-panels',amount:1,start:2,duration:3,speed:2}]
 drawVisualEffects(ctx,timed,1);drawVisualEffects(ctx,timed,5);assert.equal(calls.length,0)
 drawVisualEffects(ctx,timed,2.8);assert.ok(calls.includes('image'))
 for(const id of ['comic-panels','neon-frame','glass-split','depth-zoom','ink-reveal']){
  calls.length=0;drawVisualEffects(ctx,[{id,amount:.8}],.9)
  assert.ok(calls.includes('image')||calls.includes('stroke'),id)
  assert.equal(calls.filter(x=>x==='save').length,calls.filter(x=>x==='restore').length)
 }
})
test('Motion Lab transition catalog and layer movement preserve editable settings',async()=>{
 const {transitionModes,transitionAt,layerMotionModes,animatedLayer}=await import(projectUrl)
 for(const id of ['diagonal','iris','blind','comic','ink-dip']){
  assert.ok(transitionModes.includes(id));assert.equal(transitionAt(id,0,3),1);assert.equal(transitionAt(id,1.5,3),0)
 }
 const layer={start:0,end:3,animationSeconds:.5,x:.5,y:.5,size:.1,rotation:0,opacity:1,keyframes:[],enter:'comic-pop',exit:'type-slide'}
 for(const id of [layer.enter,layer.exit])assert.ok(layerMotionModes.includes(id))
 assert.equal(animatedLayer(layer,0).opacity,0);assert.equal(animatedLayer(layer,1).opacity,1);assert.equal(animatedLayer(layer,3).opacity,0)
})


test('production quality profiles preserve requested resolution, aspect ratio and saved settings',async()=>{
 const {videoQuality,videoBitrate,videoQualityOptions}=await import(projectUrl)
 const base={format:'sensaciones-video-lab-v1',source:{name:'demo.mp4',size:1024,duration:6},settings:{selection:{start:0,end:4},clips:[]}}
 assert.deepEqual(videoQualityOptions.map(q=>q.value),[360,480,720,1080,2160])
 for(const [h,w] of [[360,640],[480,854],[720,1280],[1080,1920],[2160,3840]]){
  assert.deepEqual(outputSize(3840,2160,h,'wide'),[w,h])
  assert.deepEqual(outputSize(3840,2160,h,'square'),[h,h])
  assert.equal(projectSettings({...base,settings:{...base.settings,height:h}}).height,h)
 }
 assert.deepEqual(outputSize(320,240,480,'original'),[320,240])
 assert.deepEqual(outputSize(4000,1000,360,'original'),[640,160])
 assert.equal(videoQuality(999),720)
 assert.ok(videoBitrate(360)<videoBitrate(480)&&videoBitrate(480)<videoBitrate(720)&&videoBitrate(720)<videoBitrate(1080))
 const {multiVideoSize}=await import('../src/services/nexoraMultiVideo.js')
 assert.deepEqual(multiVideoSize('polaroid-stack',360),{width:204,height:360})
 assert.deepEqual(multiVideoSize('polaroid-stack',480),{width:270,height:480})
 assert.deepEqual(multiVideoSize('polaroid-stack',1080),{width:608,height:1080})
})
