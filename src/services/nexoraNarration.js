// Only use explicitly local OS/browser voices. Speech preview is not a recorded track.
export function localNarrationVoices(synth){
 if(!synth||typeof synth.getVoices!=='function')return []
 return synth.getVoices().filter(v=>v.localService===true&&typeof v.voiceURI==='string'&&v.voiceURI&&typeof v.lang==='string')
}
const bounded=(v,min,max,fallback)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback
export function narrationSettings(raw={}){
 return {rate:bounded(raw.rate,.5,2,1),pitch:bounded(raw.pitch,0,2,1),volume:bounded(raw.volume,0,1,1)}
}
export function narrationScript(text,rate=1){
 if(typeof text!=='string'||text.length>6000||!text.trim())throw new Error('Escribe un guion de hasta 6000 caracteres.')
 const clean=text.trim(),words=clean.split(/\s+/).length
 return {text:clean,words,estimatedSeconds:words/150*60/narrationSettings({rate}).rate}
}
export function previewNarration({text,voiceURI,settings={},synth,Utterance,onEnd=()=>{},onError=()=>{}}){
 const script=narrationScript(text,settings.rate)
 const voice=localNarrationVoices(synth).find(v=>v.voiceURI===voiceURI)
 if(!voice||typeof Utterance!=='function')throw new Error('Selecciona una voz local disponible.')
 if(synth.speaking||synth.pending)throw new Error('Detén la lectura anterior antes de iniciar otra.')
 const utterance=new Utterance(script.text),opts=narrationSettings(settings)
 utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=opts.rate;utterance.pitch=opts.pitch;utterance.volume=opts.volume
 let active=true
 const finish=(error)=>{if(!active)return;active=false;utterance.onend=utterance.onerror=null;error?onError(error):onEnd()}
 utterance.onend=()=>finish();utterance.onerror=e=>finish(new Error('No se pudo leer el guion: '+(e.error||'error de voz')))
 synth.speak(utterance)
 return {stop(){if(!active)return;active=false;utterance.onend=utterance.onerror=null;synth.cancel()}}
}
