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
