// Explicit on-device recognition only. Never request a microphone or fall back to remote recognition.
export function localCaptionEngine(){
 const Engine=typeof window!=='undefined'?window.SpeechRecognition:null
 return typeof Engine==='function'&&'processLocally' in Engine.prototype&&typeof Engine.available==='function'&&typeof Engine.install==='function'?Engine:null
}
const languageOptions=['es-ES','es-MX','en-US','pt-BR']
function options(lang){if(!languageOptions.includes(lang))throw new Error('Idioma no admitido.');return {langs:[lang],processLocally:true}}
export async function captionAvailability(lang){const Engine=localCaptionEngine();if(!Engine)return 'unavailable';return Engine.available(options(lang))}
export async function installCaptionLanguage(lang){const Engine=localCaptionEngine();if(!Engine)throw new Error('Reconocimiento local no disponible.');return Engine.install(options(lang))}
export async function recognizeLocalCaption({file,start,end,lang,signal,onProgress=()=>{}}){
 const Engine=localCaptionEngine()
 if(!Engine||await captionAvailability(lang)!=='available')throw new Error('Instala primero un idioma de reconocimiento local compatible.')
 if(!file||file.size<=0||file.size>40*1024*1024||!Number.isFinite(start)||!Number.isFinite(end)||start<0||end-start<.5||end-start>300||end>600)throw new Error('Admite un recorte de hasta 5 minutos, dentro de los primeros 10 minutos, y archivos de hasta 40 MiB.')
 if(signal?.aborted)throw new Error('Transcripción cancelada.')
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)throw new Error('Audio Web no disponible.')
 const ctx=new Audio({sampleRate:16000})
 let node,track,recognition
 try{
  const buffer=await ctx.decodeAudioData(await file.arrayBuffer())
  if(signal?.aborted||buffer.duration>600||end>buffer.duration+.02)throw new Error('Audio incompleto, demasiado largo o cancelado.')
  await ctx.resume()
  if(signal?.aborted)throw new Error('Transcripción cancelada.')
  const dest=ctx.createMediaStreamDestination();node=ctx.createBufferSource();node.buffer=buffer;node.connect(dest);track=dest.stream.getAudioTracks()[0]
  if(!track||track.readyState!=='live'||track.kind!=='audio')throw new Error('No se pudo obtener la pista del archivo.')
  recognition=new Engine();recognition.processLocally=true
  if(recognition.processLocally!==true)throw new Error('No se puede exigir reconocimiento local.')
  recognition.lang=lang;recognition.continuous=true;recognition.interimResults=false
  const duration=Math.min(end,buffer.duration)-start
  return await new Promise((resolve,reject)=>{
   let done=false,started=false,ended=false,t0=0,interval,timer,tail,abort;const pieces=[]
   function finish(error){if(done)return;done=true;clearInterval(interval);clearTimeout(timer);clearTimeout(tail);signal?.removeEventListener('abort',abort);recognition.onstart=recognition.onresult=recognition.onerror=recognition.onend=null;try{recognition.abort()}catch{};error?reject(error):resolve(pieces.join(' ').trim())}
   abort=()=>finish(new Error('Transcripción cancelada.'));signal?.addEventListener('abort',abort,{once:true})
   recognition.onstart=()=>{if(done)return;try{started=true;t0=ctx.currentTime;node.start(0,start,duration);interval=setInterval(()=>onProgress(Math.min(.99,(ctx.currentTime-t0)/duration)),250)}catch(e){finish(e)}}
   node.onended=()=>{if(done)return;ended=true;tail=setTimeout(()=>{try{recognition.stop()}catch(e){finish(e)}},500)}
   recognition.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal){const text=e.results[i][0]?.transcript;if(text)pieces.push(text);if(pieces.join(' ').length>12000){finish(new Error('Transcripción demasiado extensa. Usa un recorte más corto.'));return}}}}
   recognition.onerror=e=>finish(new Error('Reconocimiento local: '+(e.error||'error de audio')))
   recognition.onend=()=>{if(!started||!ended)finish(new Error('El reconocimiento terminó antes de completar el recorte. Prueba un fragmento más corto.'));else if(!pieces.length)finish(new Error('No se reconocieron palabras.'));else{onProgress(1);finish()}}
   timer=setTimeout(()=>finish(new Error('Tiempo de reconocimiento agotado.')), (duration+45)*1000)
   if(signal?.aborted){abort();return}
   // Never call start() without the file-derived track.
   try{recognition.start(track)}catch(e){finish(e)}
  })
 }finally{try{node?.stop()}catch{};track?.stop();await ctx.close().catch(()=>{})}
}
