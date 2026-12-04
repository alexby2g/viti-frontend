// Browser-local editing. The original is never modified.
import {outputSize,normalizeSegments,drawComposition,syncSecondary,secondaryTime,decodeClipImages,releaseClipImages} from './sensacionesComposition'
import {speedValues,normalizeMontage,transitionAt,clipOutputDuration,clipAudioSettings,clipGain,orientationDimensions,cleanEqualizer,eqBands,freezeSettings,clipCompositionOptions,soundtrackWindow,soundtrackState,isMontagePhoto,cleanSoundCues,videoQuality,videoBitrate} from './sensacionesProject'
import {mixSoundCues} from './nexoraAssets'
import {longSingleRange,longExportLimit,createLongChunkSink,validateLongCreative} from './nexoraLongExport'
import {releaseGpuCubeLut} from './nexoraGpuCubeLut.js'
// Prefer the WebM encoders verified by Nexora's browser media pipeline.
// A fixed AVC level can be reported supported yet fail to encode the requested dimensions.
const choices=['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm','video/mp4']
export function trimMime(quality=720){const candidates=quality===2160?['video/webm;codecs=vp9,opus','video/mp4','video/webm;codecs=vp8,opus','video/webm']:choices;return typeof MediaRecorder!=='undefined'?candidates.find(t=>MediaRecorder.isTypeSupported(t)):undefined}
export function canTrim(){
  return typeof MediaRecorder!=='undefined' && !!HTMLCanvasElement.prototype.captureStream && choices.some(t=>MediaRecorder.isTypeSupported(t))
}
function waitEvent(node,event,action,signal){
  return new Promise((resolve,reject)=>{
    const cleanup=()=>{clearTimeout(timer);node.removeEventListener(event,ok);node.removeEventListener('error',bad);signal?.removeEventListener('abort',abort)}
    const finish=e=>{cleanup();e?reject(e):resolve()}
    const ok=()=>finish(),bad=()=>finish(new Error('El navegador no puede decodificar este video.')),abort=()=>finish(new Error('Edición cancelada.'))
    const timer=setTimeout(()=>finish(new Error('No se pudo preparar el video.')),20000)
    if(signal?.aborted){abort();return}
    node.addEventListener(event,ok,{once:true});node.addEventListener('error',bad,{once:true});signal?.addEventListener('abort',abort,{once:true})
    try{action()}catch(e){finish(e)}
  })
}
export async function renderTrim({source,start,end,segments,montage=null,speed=1,options={},secondaryFile=null,musicFile=null,musicVolume=.25,musicLoop=true,musicFadeIn=0,musicFadeOut=0,musicOffset=0,musicSourceStart=0,musicSourceEnd=null,voiceFile=null,voiceVolume=.8,voiceOffset=0,soundCues=[],logoFile=null,maxHeight=720,silent=false,volume=1,maxBytes=262144000,signal,onProgress=()=>{},diskSink=null,longCreative=false,longMontage=false,outputFormat=null}){
  maxHeight=videoQuality(maxHeight)
  if(!canTrim())throw new Error('Usa Chrome, Edge o Brave de escritorio actualizado.')
  if(diskSink&&longMontage&&(!montage||longCreative||segments||speed!==1||secondaryFile||voiceFile||logoFile||soundCues.length||Object.keys(options).some(k=>!['format','fit','transition'].includes(k))))throw Error('Configuración de montaje largo no compatible.')
  if(diskSink&&!longCreative&&!longMontage&&(segments||montage||secondaryFile||musicFile||voiceFile||logoFile||soundCues.length||Object.keys(options).some(k=>!['format','fit','filter','filterIntensity','visualEffects','brightness','contrast','saturation','hue','orientation','equalizer'].includes(k))))throw Error('La exportación larga directa admite únicamente el recorte básico del original.')
  if(diskSink&&longCreative)validateLongCreative({segments,montage,secondaryFile,soundCues,options,voiceFile,voiceOffset,total:(end-start)/speed})
  const timedEffects=cleanSoundCues(soundCues)
  const assembly=montage?normalizeMontage(montage):null
  if(assembly)source=assembly[0].file
  if(!source)throw new Error('Selecciona un archivo de video.')
  if(!speedValues.includes(speed))throw new Error('Velocidad no compatible.')
  const video=document.createElement('video'),canvas=document.createElement('canvas')
  let url=URL.createObjectURL(source),activeSource=source
  video.preload='auto';video.playsInline=true;video.muted=silent&&!musicFile&&!voiceFile&&!timedEffects.length
  let audio,stream,recorder,raf,interval,primeTimer,visibility,abort,logo,music,musicUrl,secondary,secondaryUrl,gain,musicGain
  let effectAudio,effectUrl,effectGain,voiceAudio,voiceUrl,voiceGain
  let clipImages=new Map(),activeOptions=options,photo=null,compositorCtx=null
  const visualSource=()=>photo||video
  try{
    // Create audio context during the initiating click, before awaiting metadata.
    if(!silent||musicFile||voiceFile||timedEffects.length){
      const Audio=window.AudioContext||window.webkitAudioContext
      if(!Audio)throw new Error('El navegador no permite procesar audio.')
      audio=new Audio()
      await audio.resume()
      const input=audio.createMediaElementSource(video),dest=audio.createMediaStreamDestination();gain=audio.createGain()
      gain.gain.value=silent?0:Math.max(0,Math.min(1,volume));input.connect(gain);let tail=gain
      const eq=cleanEqualizer(options.equalizer)
      for(const band of eqBands){if(!eq[band.key])continue;const node=audio.createBiquadFilter();node.type=band.type;node.frequency.value=Math.min(band.frequency,audio.sampleRate*.45);node.Q.value=.8;node.gain.value=eq[band.key];tail.connect(node);tail=node}
      if(Object.values(eq).some(v=>v>0)){const limiter=audio.createDynamicsCompressor();limiter.threshold.value=-3;limiter.knee.value=6;limiter.ratio.value=12;limiter.attack.value=.003;limiter.release.value=.15;tail.connect(limiter);tail=limiter}
      let mixDest=dest
      if(timedEffects.length||voiceFile){const limiter=audio.createDynamicsCompressor();limiter.threshold.value=-4;limiter.knee.value=6;limiter.ratio.value=12;limiter.attack.value=.003;limiter.release.value=.12;limiter.connect(dest);mixDest=limiter}
      tail.connect(mixDest)
      if(musicFile){
        music=document.createElement('audio');music.loop=false;music.preload='auto';musicUrl=URL.createObjectURL(musicFile)
        const track=audio.createMediaElementSource(music);musicGain=audio.createGain();musicGain.gain.value=0;track.connect(musicGain);musicGain.connect(mixDest)
      }
      if(voiceFile){voiceAudio=document.createElement('audio');voiceAudio.preload='auto';voiceUrl=URL.createObjectURL(voiceFile);const track=audio.createMediaElementSource(voiceAudio);voiceGain=audio.createGain();voiceGain.gain.value=0;track.connect(voiceGain);voiceGain.connect(mixDest)}
      if(timedEffects.length){effectAudio=document.createElement('audio');effectAudio.preload='auto';const track=audio.createMediaElementSource(effectAudio);effectGain=audio.createGain();effectGain.gain.value=0;track.connect(effectGain);effectGain.connect(mixDest)}
      stream=dest.stream
    }
    if(!isMontagePhoto(source)){await waitEvent(video,'loadeddata',()=>{video.src=url},signal);if(!video.videoWidth)throw new Error('Video no compatible.')}
    const clips=assembly||(diskSink?[longSingleRange(start,end,video.duration,speed)]:normalizeSegments(segments||[{start,end}],video.duration)),total=clips.reduce((sum,c)=>sum+clipOutputDuration(c,speed),0)
    const seek=async time=>{if(Math.abs(video.currentTime-time)>.005)await waitEvent(video,'seeked',()=>{video.currentTime=time},signal)}
    const outputDuration=total
    if(maxHeight===2160&&(diskSink||assembly||outputDuration>30))throw Error('4K experimental: exporta un clip de hasta 30 segundos, sin montaje ni exportación directa a disco.')
    if(outputDuration>(diskSink?longExportLimit:300)||outputDuration<.5)throw new Error(diskSink?'La duración final debe estar entre 0,5 segundos y 30 minutos.':'La duración final debe estar entre 0,5 segundos y 5 minutos.')
    if(diskSink&&longCreative)validateLongCreative({segments,montage,secondaryFile,soundCues,options,voiceFile,voiceOffset,total:outputDuration})
    if(options.cues?.some(c=>c.end>outputDuration+.02))throw new Error('Hay subtítulos fuera de la duración final.')
    video.playbackRate=speed;video.preservesPitch=true
    function updateGain(clip,time){if(gain){const value=silent?0:Math.max(0,Math.min(1,volume))*clipGain(clip,time,speed);gain.gain.setValueAtTime(value,audio.currentTime)}}
    async function loadClip(clip){
      releaseClipImages(clipImages);clipImages=await decodeClipImages(clip.look?.layers,signal)
      activeOptions=clipCompositionOptions(options,clip);if(clip.look)activeOptions={...activeOptions,layerImages:clipImages}
      if(diskSink&&longCreative){releaseClipImages(clipImages);clipImages=await decodeClipImages(options.layers,signal);activeOptions={...activeOptions,layerImages:clipImages}}
      photo?.close();photo=null;
      if(isMontagePhoto(clip.file)){video.pause();photo=await createImageBitmap(clip.file);if(signal?.aborted||!photo.width||!photo.height||photo.width*photo.height>24000000)throw new Error('Foto demasiado grande o edición cancelada.');updateGain(clip,0);return}
      if(clip.file&&clip.file!==activeSource){
        const previous=url;url=URL.createObjectURL(clip.file);activeSource=clip.file
        try{await waitEvent(video,'loadeddata',()=>{video.src=url;video.load()},signal)}finally{URL.revokeObjectURL(previous)}
        video.playbackRate=speed;video.preservesPitch=true
      }
      if(!video.videoWidth||!Number.isFinite(video.duration)||clip.end>video.duration+.02)throw new Error('La duración real de un clip no coincide con el recorte.')
      video.playbackRate=speed*clipAudioSettings(clip).speed;video.preservesPitch=true
      await seek(clip.kind==='freeze'?freezeSettings(clip).freezeAt:clip.start)
      updateGain(clip,video.currentTime)
    }
    await loadClip(clips[0])
    if(options.effects?.pip?.enabled){
      if(!secondaryFile)throw new Error('Adjunta el segundo video antes de exportar.')
      secondary=document.createElement('video');secondary.muted=true;secondary.playsInline=true;secondary.preload='auto';secondaryUrl=URL.createObjectURL(secondaryFile)
      await waitEvent(secondary,'loadeddata',()=>{secondary.src=secondaryUrl},signal)
      if(!secondary.videoWidth||!Number.isFinite(secondary.duration))throw new Error('Segundo video no compatible.')
      options={...options,secondaryVideo:secondary}
    }
    activeOptions={...activeOptions,secondaryVideo:options.secondaryVideo}
    if(logoFile){logo=await createImageBitmap(logoFile);if(!logo.width||!logo.height||logo.width*logo.height>16000000)throw new Error('Logotipo demasiado grande.')}
    const soundtrackSettings={volume:musicVolume,loop:musicLoop,fadeIn:musicFadeIn,fadeOut:musicFadeOut,offset:musicOffset,sourceStart:musicSourceStart,sourceEnd:musicSourceEnd}
    if(music){await waitEvent(music,'loadeddata',()=>{music.src=musicUrl},signal);if(!soundtrackWindow(soundtrackSettings,music.duration,outputDuration))throw new Error('El recorte de audio está vacío o queda fuera del montaje.')}
    const voiceSettings={volume:voiceVolume,loop:false,fadeIn:0,fadeOut:0,offset:voiceOffset,sourceStart:0,sourceEnd:null}
    if(voiceAudio){await waitEvent(voiceAudio,'loadeddata',()=>{voiceAudio.src=voiceUrl},signal);if(!soundtrackWindow(voiceSettings,voiceAudio.duration,outputDuration))throw new Error('La narración queda fuera del montaje o no se pudo leer.')}
    if(effectAudio){const wav=mixSoundCues(timedEffects,outputDuration);effectUrl=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}));await waitEvent(effectAudio,'loadeddata',()=>{effectAudio.src=effectUrl},signal)}
    ;[canvas.width,canvas.height]=outputSize(...orientationDimensions(photo?.width||video.videoWidth,photo?.height||video.videoHeight,activeOptions.orientation),maxHeight,options.format)
    const ctx=canvas.getContext('2d',{alpha:false});compositorCtx=ctx;drawComposition(ctx,visualSource(),activeOptions,logo,transitionAt(options.transition,0,clipOutputDuration(clips[0],speed)),0,clips[0].look?clipOutputDuration(clips[0],speed):outputDuration)
    const visual=canvas.captureStream(30)
    if(stream)visual.getAudioTracks().forEach(t=>t.stop())
    const combined=new MediaStream([...visual.getVideoTracks(),...(stream?.getAudioTracks()||[])])
    stream=combined
    const mime=outputFormat==='mp4'?(MediaRecorder.isTypeSupported('video/mp4')?'video/mp4':null):trimMime(maxHeight)
    if(outputFormat==='mp4'&&!mime)throw Error('Este navegador no admite codificación MP4.')
    recorder=new MediaRecorder(combined,{mimeType:mime,videoBitsPerSecond:videoBitrate(maxHeight),audioBitsPerSecond:128000})
    const chunks=[];let bytes=0
    return await new Promise((resolve,reject)=>{
      let failure=null,finished=false,index=0,elapsed=0,seeking=false,lastTime=clips[0].start,lastAdvance=performance.now(),holdStarted=0
      const stop=(error=null)=>{
        if(finished)return
        finished=true;failure=error;video.pause();music?.pause();voiceAudio?.pause();effectAudio?.pause();secondary?.pause();cancelAnimationFrame(raf);clearInterval(interval);clearInterval(primeTimer)
        if(recorder.state!=='inactive')recorder.stop();else reject(error||new Error('No se pudo exportar.'))
      }
      abort=()=>stop(new Error('Edición cancelada.'))
      visibility=()=>{if(document.hidden)stop(new Error('Mantén el editor visible durante la exportación.'))}
      signal?.addEventListener('abort',abort,{once:true});document.addEventListener('visibilitychange',visibility)
      recorder.ondataavailable=e=>{if(!e.data.size||failure)return;if(diskSink){try{diskSink.enqueue(e.data).catch(stop)}catch(err){if(finished)failure=err;else stop(err)}return}bytes+=e.data.size;if(bytes>maxBytes){stop(new Error('El resultado supera el límite de carga. Reduce duración o resolución.'));return}chunks.push(e.data)}
      recorder.onerror=()=>stop(new Error('El navegador no pudo codificar el video.'))
      recorder.onstop=async()=>{
        if(failure)return reject(failure)
        if(diskSink){try{const bytes=await diskSink.finish();if(failure)throw failure;const type=recorder.mimeType.startsWith('video/mp4')?'video/mp4':'video/webm';resolve({bytes,type})}catch(e){reject(e)}return}
        if(bytes>maxBytes)return reject(new Error('El resultado supera el límite. Reduce duración o resolución.'))
        if(!chunks.length)return reject(new Error('El navegador no produjo fotogramas codificados. Prueba otra calidad o navegador.'))
        const type=recorder.mimeType.startsWith('video/mp4')?'video/mp4':'video/webm'
        onProgress(1);resolve(new File(chunks,'sensaciones-edicion.'+(type==='video/mp4'?'mp4':'webm'),{type}))
      }
      let musicPending=false
      function syncMusic(time){
        if(!music||finished)return
        const state=soundtrackState(soundtrackSettings,time,music.duration,total)
        if(state.position===null){musicGain.gain.setValueAtTime(0,audio.currentTime);music.pause();return}
        if(!music.seeking&&Math.abs(music.currentTime-state.position)>.18){music.currentTime=state.position}
        musicGain.gain.setValueAtTime(music.seeking?0:state.gain,audio.currentTime)
        if(music.paused&&!musicPending&&!music.seeking){musicPending=true;music.play().then(()=>{if(finished||seeking)music.pause()}).catch(()=>{if(!finished&&!seeking)stop(new Error('No se pudo reproducir la banda sonora.'))}).finally(()=>{musicPending=false})}
      }
      let voicePending=false
      function syncVoice(time){
        if(!voiceAudio||finished)return
        const state=soundtrackState(voiceSettings,time,voiceAudio.duration,total)
        if(state.position===null){voiceGain.gain.setValueAtTime(0,audio.currentTime);voiceAudio.pause();return}
        if(!voiceAudio.seeking&&Math.abs(voiceAudio.currentTime-state.position)>.12)voiceAudio.currentTime=state.position
        voiceGain.gain.setValueAtTime(voiceAudio.seeking?0:state.gain,audio.currentTime)
        if(voiceAudio.paused&&!voicePending&&!voiceAudio.seeking){voicePending=true;voiceAudio.play().then(()=>{if(finished||seeking)voiceAudio.pause()}).catch(()=>{if(!finished&&!seeking)stop(new Error('No se pudo reproducir la narración.'))}).finally(()=>{voicePending=false})}
      }
      let effectsPending=false
      function syncEffects(time){
        if(!effectAudio||finished)return
        if(time>=effectAudio.duration){effectGain.gain.setValueAtTime(0,audio.currentTime);effectAudio.pause();return}
        if(!effectAudio.seeking&&Math.abs(effectAudio.currentTime-time)>.10)effectAudio.currentTime=time
        effectGain.gain.setValueAtTime(effectAudio.seeking?0:1,audio.currentTime)
        if(effectAudio.paused&&!effectsPending&&!effectAudio.seeking){effectsPending=true;effectAudio.play().then(()=>{if(finished||seeking)effectAudio.pause()}).catch(()=>{if(!finished&&!seeking)stop(new Error('No se pudieron reproducir los efectos de sonido.'))}).finally(()=>{effectsPending=false})}
      }
      function localTime(clip){return Math.min(clipOutputDuration(clip,speed),clip.kind==='freeze'?Math.max(0,(performance.now()-holdStarted)/1000):Math.max(0,(video.currentTime-clip.start)/(speed*clipAudioSettings(clip).speed)))}
      function startPrimary(){if(clips[index].kind==='freeze'){video.pause();holdStarted=performance.now();return Promise.resolve()}return video.play()}
      let lastPaint=-Infinity
      const draw=()=>{if(finished)return
        const now=performance.now()
        if(!seeking&&now-lastPaint>=1000/30-2){lastPaint=now;const clip=clips[index],local=localTime(clip),fade=transitionAt(options.transition,local,clipOutputDuration(clip,speed))
          const time=elapsed+local
          try{syncSecondary(secondary,options.effects?.pip,time,true,()=>stop(new Error('No se pudo reproducir el segundo video.')));drawComposition(ctx,visualSource(),activeOptions,logo,fade,clip.look?local:time,clip.look?clipOutputDuration(clip,speed):outputDuration);visual.getVideoTracks()[0]?.requestFrame?.()}catch(e){stop(e);return}}
        raf=requestAnimationFrame(draw)
      }
      async function advance(){
        seeking=true;video.pause();music?.pause();voiceAudio?.pause();effectAudio?.pause();secondary?.pause()
        try{
          await waitEvent(recorder,'pause',()=>recorder.pause(),signal)
          elapsed+=clipOutputDuration(clips[index],speed);index++
          await loadClip(clips[index])
          if(finished)return
          const target=secondaryTime(secondary,options.effects?.pip,elapsed)
          if(target!==null&&Math.abs(secondary.currentTime-target)>.025)await waitEvent(secondary,'seeked',()=>{secondary.currentTime=target},signal)
          lastTime=video.currentTime;lastAdvance=performance.now()
          drawComposition(ctx,visualSource(),activeOptions,logo,transitionAt(options.transition,0,clipOutputDuration(clips[index],speed)),clips[index].look?0:elapsed,clips[index].look?clipOutputDuration(clips[index],speed):outputDuration)
          await waitEvent(recorder,'resume',()=>recorder.resume(),signal)
          if(finished)return
          visual.getVideoTracks()[0]?.requestFrame?.()
          await startPrimary();seeking=false;syncMusic(elapsed);syncVoice(elapsed);syncEffects(elapsed)
        }catch(e){stop(e)}
      }
      const tick=()=>{
        if(finished||seeking)return
        const clip=clips[index],now=performance.now()
        updateGain(clip,video.currentTime)
        const local=localTime(clip)
        syncMusic(elapsed+local);syncVoice(elapsed+local);syncEffects(elapsed+local)
        if(clip.kind==='freeze'||video.currentTime>lastTime+.01){lastTime=video.currentTime;lastAdvance=now}
        if(clip.kind==='freeze'?local>=clipOutputDuration(clip,speed):video.ended||video.currentTime>=clip.end-.015){if(index===clips.length-1)stop();else void advance();return}
        if(now-lastAdvance>12000){stop(new Error('La reproducción se detuvo durante la exportación.'));return}
        onProgress(Math.max(0,Math.min(.99,(elapsed+local)/total)))
      }
      if(signal?.aborted||document.hidden){reject(new Error('Edición cancelada o pestaña no visible.'));return}
      // Keep the source paused until the recorder actually starts encoding.
      // Particularly important on slow devices and sub-second HD selections.
      const paintInitial=()=>{if(finished)return;try{
        drawComposition(ctx,visualSource(),activeOptions,logo,transitionAt(options.transition,0,clipOutputDuration(clips[0],speed)),0,clips[0].look?clipOutputDuration(clips[0],speed):outputDuration)
        visual.getVideoTracks()[0]?.requestFrame?.()
      }catch(e){stop(e)}}
      void (async()=>{
        try{
          await waitEvent(recorder,'start',()=>{recorder.start(250);paintInitial();if(!finished)primeTimer=setInterval(paintInitial,50)},signal)
          clearInterval(primeTimer)
          if(finished)return
          lastAdvance=performance.now();await startPrimary()
          if(finished)return
          draw();interval=setInterval(tick,25);syncMusic(0);syncVoice(0);syncEffects(0)
        }catch(e){stop(e)}
        finally{clearInterval(primeTimer)}
      })()
    })
  }finally{
    if(compositorCtx)releaseGpuCubeLut(compositorCtx)
    releaseClipImages(clipImages)
    if(voiceAudio){voiceAudio.pause();voiceAudio.removeAttribute('src');voiceAudio.load()}if(voiceUrl)URL.revokeObjectURL(voiceUrl)
    if(effectAudio){effectAudio.pause();effectAudio.removeAttribute('src');effectAudio.load()}if(effectUrl)URL.revokeObjectURL(effectUrl)
    photo?.close();video.pause();music?.pause();if(music){music.removeAttribute('src');music.load()}if(secondary){secondary.pause();secondary.removeAttribute('src');secondary.load()}if(secondaryUrl)URL.revokeObjectURL(secondaryUrl);logo?.close();if(musicUrl)URL.revokeObjectURL(musicUrl);cancelAnimationFrame(raf);clearInterval(interval);clearInterval(primeTimer)
    if(visibility)document.removeEventListener('visibilitychange',visibility)
    if(abort)signal?.removeEventListener('abort',abort)
    if(recorder&&recorder.state!=='inactive')recorder.stop()
    stream?.getTracks().forEach(t=>t.stop())
    if(audio)await audio.close().catch(()=>{})
    video.removeAttribute('src');video.load();URL.revokeObjectURL(url)
  }
}

export async function renderLongToDisk(writer,settings){
 const sink=createLongChunkSink(writer,{signal:settings.signal})
 try{
  const result=await renderTrim({...settings,diskSink:sink})
  if(settings.signal?.aborted)throw Error('Exportación cancelada.')
  await writer.close()
  return result
 }catch(e){try{await writer.abort()}catch{/* destination may already be closed */}throw e}
}
