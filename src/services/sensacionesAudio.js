// Local audio tools: no uploads or microphone activation until requested.
export function peakEnvelope(channels,bins=120){
  if(!Array.isArray(channels)||!channels.length)return []
  const count=Math.max(1,Math.min(300,Math.floor(bins)||120)),length=Math.max(...channels.map(c=>c.length))
  if(!length)return []
  return Array.from({length:count},(_,i)=>{
    const a=Math.floor(i*length/count),b=Math.max(a+1,Math.floor((i+1)*length/count))
    let peak=0
    for(const channel of channels)for(let j=a;j<Math.min(b,channel.length);j++)peak=Math.max(peak,Math.abs(channel[j]||0))
    return Math.min(1,peak)
  })
}
// Maximum RMS across channels per 50 ms window: a quiet channel cannot
// hide speech or music on another channel. This is amplitude, not speech AI.
export function silenceEnvelope(channels,sampleRate){
 if(!Array.isArray(channels)||!channels.length||!Number.isFinite(sampleRate)||sampleRate<1||channels.some(c=>!c?.length||c.length!==channels[0].length))throw new Error('Pista de audio inválida.')
 const length=channels[0].length,duration=length/sampleRate
 if(duration>600)throw new Error('El análisis admite hasta 10 minutos.')
 const step=Math.max(1,Math.round(sampleRate*.05)),levels=[]
 for(let start=0;start<length;start+=step){
  const end=Math.min(length,start+step);let peak=0
  for(const channel of channels){let energy=0;for(let i=start;i<end;i++)energy+=channel[i]*channel[i];peak=Math.max(peak,Math.sqrt(energy/(end-start)))}
  levels.push(Number.isFinite(peak)?peak:1)
 }
 return {duration,step:step/sampleRate,levels}
}
export function silencePlan(wave,{start=0,end=wave?.duration,threshold=-40,minSilence=.8,padding=.15}={}){
 if(!wave?.levels?.length||!Number.isFinite(wave.duration)||!Number.isFinite(wave.step)||wave.step<=0||!Number.isFinite(start)||!Number.isFinite(end)||start<0||end-start<.5||end>wave.duration+.02||!Number.isFinite(threshold)||threshold< -60||threshold> -20||!Number.isFinite(minSilence)||minSilence<.3||minSilence>3||!Number.isFinite(padding)||padding<0||padding>.5)throw new Error('Ajustes de silencio inválidos o audio incompleto.')
 const limit=10**(threshold/20),quiet=[];let begin=null
 for(let i=0;i<=wave.levels.length;i++){
  const low=i<wave.levels.length&&Number.isFinite(wave.levels[i])&&wave.levels[i]<=limit
  if(low&&begin===null)begin=i*wave.step
  if(!low&&begin!==null){const a=Math.max(start,begin),b=Math.min(end,wave.duration,i*wave.step);if(b-a>=minSilence-1e-8){const from=a+padding,to=b-padding;if(to>from)quiet.push({start:from,end:to})}begin=null}
 }
 // Preserve short audible fragments: skip cuts that would leave <0.5 s,
 // including at the end. Never drop an audible fragment to meet clip count.
 const cuts=[];let cursor=start
 for(const cut of quiet){if(cut.start-cursor>=.5&&end-cut.end>=.5){cuts.push(cut);cursor=cut.end}}
 const segments=[];cursor=start
 for(const cut of cuts){segments.push({start:cursor,end:cut.start});cursor=cut.end}
 segments.push({start:cursor,end})
 const removed=cuts.reduce((n,c)=>n+c.end-c.start,0)
 const audible=wave.levels.some((v,i)=>i*wave.step<end&&(i+1)*wave.step>start&&v>limit)
 return {segments,cuts,removed,audible,tooMany:segments.length>12}
}
export async function readSilenceEnvelope(file,expectedDuration){
 if(!file||file.size<=0||file.size>40*1024*1024||!Number.isFinite(expectedDuration)||expectedDuration>600||expectedDuration<.5)throw new Error('El análisis local admite hasta 40 MiB y 10 minutos.')
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)throw new Error('Audio Web no disponible.')
 const ctx=new Audio({sampleRate:16000})
 try{
  const buffer=await ctx.decodeAudioData(await file.arrayBuffer())
  if(Math.abs(buffer.duration-expectedDuration)>.25)throw new Error('La pista de audio no cubre toda la duración del video.')
  return silenceEnvelope(Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i)),buffer.sampleRate)
 }finally{await ctx.close().catch(()=>{})}
}
// Detect transient rises in short-window RMS. Not a BPM or beat-grid estimator.
export function musicalOnsets(wave,sensitivity=1){
 if(!wave?.levels?.length||!Number.isFinite(wave.step)||wave.step<=0||!Number.isFinite(wave.duration)||wave.duration>600||![.7,1,1.4].includes(sensitivity))throw new Error('Análisis musical inválido.')
 const levels=wave.levels,span=Math.max(1,Math.round(.2/wave.step)),out=[]
 for(let i=1;i<levels.length;i++){
  const v=levels[i],previous=levels[i-1]
  let mean=0;for(let j=Math.max(0,i-span);j<i;j++)mean+=levels[j];mean/=Math.min(i,span)
  if(!Number.isFinite(v)||v<.018*sensitivity||v-previous<.012*sensitivity||v<mean*1.6*sensitivity)continue
  const time=i*wave.step;if(time>=wave.duration)break
  if(!out.length||time-out.at(-1)>=.22)out.push(time)
 }
 return out
}
export async function readWaveform(file){
  if(!file||file.size>40*1024*1024)throw new Error('La onda local admite archivos de hasta 40 MiB.')
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)throw new Error('Audio Web no disponible.')
  const ctx=new Audio()
  try{
    const buffer=await ctx.decodeAudioData(await file.arrayBuffer())
    if(buffer.duration>600)throw new Error('La onda admite hasta 10 minutos.')
    return {duration:buffer.duration,peaks:peakEnvelope(Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i)))}
  }finally{await ctx.close().catch(()=>{})}
}
export async function recordVoice({signal,onTick=()=>{},maxSeconds=300}={}){
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw new Error('El micrófono no está disponible en este navegador.')
  if(signal?.aborted)throw new Error('Grabación cancelada.')
  const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
  if(signal?.aborted){stream.getTracks().forEach(t=>t.stop());throw new Error('Grabación cancelada.')}
  let recorder,timer,abort,finish,discard=false
  try{
    const mime=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t))
    recorder=mime?new MediaRecorder(stream,{mimeType:mime,audioBitsPerSecond:96000}):new MediaRecorder(stream)
    const chunks=[];let size=0
    const done=new Promise((resolve,reject)=>{
      finish=(cancel=false)=>{discard=discard||cancel;if(recorder.state!=='inactive')recorder.stop();stream.getTracks().forEach(t=>t.stop())}
      abort=()=>finish(true)
      signal?.addEventListener('abort',abort,{once:true})
      recorder.ondataavailable=e=>{size+=e.data.size;if(size>20971520){finish(true);return}if(e.data.size)chunks.push(e.data)}
      recorder.onerror=()=>{finish(true);reject(new Error('No se pudo grabar el audio.'))}
      recorder.onstop=()=>{clearInterval(timer);signal?.removeEventListener('abort',abort);stream.getTracks().forEach(t=>t.stop())
        if(discard||!size||size>20971520){reject(new Error('Grabación cancelada o vacía.'));return}
        const type=(recorder.mimeType||chunks[0]?.type||'audio/webm').split(';')[0]
        const ext=type==='audio/mp4'?'m4a':type==='audio/ogg'?'ogg':'webm'
        resolve(new File(chunks,'voz-sensaciones.'+ext,{type}))
      }
      recorder.start(250)
      const start=performance.now()
      timer=setInterval(()=>{const seconds=(performance.now()-start)/1000;onTick(seconds);if(seconds>=maxSeconds)finish()},100)
    })
    return {done:done.finally(()=>{clearInterval(timer);signal?.removeEventListener('abort',abort);stream.getTracks().forEach(t=>t.stop())}),stop:()=>finish?.(),cancel:()=>finish?.(true)}
  }catch(e){clearInterval(timer);signal?.removeEventListener('abort',abort);stream.getTracks().forEach(t=>t.stop());throw e}
}

export function sequenceWaveform(wave,segments,bins=120){
  if(!wave?.peaks?.length||!Number.isFinite(wave.duration)||wave.duration<=0||!segments?.length)return []
  const length=segments.reduce((sum,c)=>sum+Math.max(0,c.end-c.start),0)
  if(length<=0)return []
  const count=Math.max(1,Math.min(300,Math.floor(bins)||120))
  return Array.from({length:count},(_,i)=>{
    let t=(i+.5)/count*length
    for(const c of segments){
      const duration=Math.max(0,c.end-c.start)
      if(t<duration){const src=c.start+t,index=Math.floor(src/wave.duration*wave.peaks.length);return wave.peaks[Math.max(0,Math.min(wave.peaks.length-1,index))]||0}
      t-=duration
    }
    return 0
  })
}

export function additionalWaveform(wave,duration,loop,bins=120){
  if(!wave?.peaks?.length||!Number.isFinite(wave.duration)||wave.duration<=0||!Number.isFinite(duration)||duration<=0)return []
  const count=Math.max(1,Math.min(300,Math.floor(bins)||120))
  return Array.from({length:count},(_,i)=>{
    let t=(i+.5)*duration/count
    if(!loop&&t>=wave.duration)return 0
    if(loop)t%=wave.duration
    return wave.peaks[Math.min(wave.peaks.length-1,Math.floor(t/wave.duration*wave.peaks.length))]||0
  })
}

// Connect only on an explicit playback gesture. The element remains routed until disposed.
export function createPreviewEqualizer(video,bands,settings={}){
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)throw new Error('Audio Web no disponible.')
 const context=new Audio()
 let input,filters=[],compressor
 try{
  filters=bands.map(band=>{const node=context.createBiquadFilter();node.type=band.type;node.frequency.value=Math.min(band.frequency,context.sampleRate*.45);node.Q.value=.8;return {key:band.key,node}})
  compressor=context.createDynamicsCompressor();compressor.threshold.value=-3;compressor.knee.value=6;compressor.ratio.value=12;compressor.attack.value=.003;compressor.release.value=.15
  input=context.createMediaElementSource(video)
  let tail=input;for(const {node} of filters){tail.connect(node);tail=node}
  // A parallel switch preserves neutral audio when no boost is present.
  const dry=context.createGain(),wet=context.createGain()
  tail.connect(dry);dry.connect(context.destination);tail.connect(compressor);compressor.connect(wet);wet.connect(context.destination)
  function update(values={}){let boosted=false;for(const {key,node} of filters){const gain=typeof values[key]==='number'&&Number.isFinite(values[key])?Math.max(-12,Math.min(12,values[key])):0;node.gain.setValueAtTime(gain,context.currentTime);boosted||=gain>0}dry.gain.setValueAtTime(boosted?0:1,context.currentTime);wet.gain.setValueAtTime(boosted?1:0,context.currentTime)}
  update(settings)
  return {video,update,resume:()=>context.resume(),dispose:()=>context.close().catch(()=>{})}
 }catch(e){if(input){try{input.disconnect();input.connect(context.destination)}catch{}}else context.close().catch(()=>{});throw e}
}
