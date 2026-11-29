// Original procedural effects: no downloaded samples or third-party tracks.
export const soundAssets=[
 {id:'click',label:'Clic digital',duration:.16},{id:'pop',label:'Pop suave',duration:.28},
 {id:'whoosh',label:'Barrido suave',duration:.65},{id:'chime',label:'Campana digital',duration:1.15},
 {id:'impact',label:'Impacto cinematográfico',duration:.8},{id:'rise',label:'Ascenso',duration:1.4},
 {id:'success',label:'Confirmación',duration:.65},{id:'tick',label:'Pulso breve',duration:.12},
 {id:'camera',label:'Obturador',duration:.28},{id:'keyboard',label:'Teclado',duration:.6},{id:'sweep',label:'Barrido ascendente',duration:.9},{id:'spark',label:'Destello',duration:.7},
 {id:'bass-hit',label:'Golpe de bajo',duration:1},{id:'soft-alert',label:'Aviso suave',duration:.48},{id:'wind',label:'Viento sintético',duration:3},{id:'rain',label:'Lluvia sintética',duration:4},
 {id:'ambient-loop',label:'Pulso ambiental',duration:8,kind:'music'},{id:'vlog-loop',label:'Ritmo ligero',duration:8,kind:'music'},{id:'arcade-loop',label:'Ritmo arcade',duration:8,kind:'music'},{id:'cinema-loop',label:'Atmósfera de cine',duration:8,kind:'music'}
]
export function soundAssetWav(id){
 const asset=soundAssets.find(a=>a.id===id)
 if(!asset)throw new Error('Efecto de sonido no disponible.')
 const rate=24000,count=Math.round(rate*asset.duration),buffer=new ArrayBuffer(44+count*2),view=new DataView(buffer)
 const tag=(offset,value)=>{for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i))}
 tag(0,'RIFF');view.setUint32(4,36+count*2,true);tag(8,'WAVE');tag(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);tag(36,'data');view.setUint32(40,count*2,true)
 let seed=314159,filtered=0
 const sin=Math.sin, tau=2*Math.PI
 for(let i=0;i<count;i++){
  const t=i/rate,p=t/asset.duration
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const noise=seed/2147483648-1;filtered=.82*filtered+.18*noise
  let v=0
  if(id==='click')v=sin(tau*1100*t)*Math.exp(-35*t)
  else if(id==='pop')v=sin(tau*(330*t-310*t*t))*Math.exp(-16*t)
  else if(id==='whoosh')v=filtered*2.5*sin(Math.PI*p)**2
  else if(id==='chime')v=(sin(tau*660*t)+.35*sin(tau*990*t)+.18*sin(tau*1320*t))*.6*Math.exp(-3.8*t)
  else if(id==='impact')v=(sin(tau*(90*t-35*t*t))*.75+filtered*.7)*Math.exp(-6*t)
  else if(id==='rise')v=(sin(tau*(150*t+280*t*t))*.35+filtered*.8)*p
  else if(id==='success'){const split=.25,local=t<split?t:t-split;v=sin(tau*(t<split?523.25:783.99)*local)*Math.exp(-5*local)}
  else if(id==='camera'){const a=t<.08?t:t-.08;v=(filtered*2+.25*sin(tau*880*t))*Math.exp(-40*a)}
  else if(id==='keyboard'){const a=t%.13;v=(filtered*1.6+.3*sin(tau*900*t))*Math.exp(-65*a)}
  else if(id==='sweep')v=(filtered*1.8+.2*sin(tau*(200*t+480*t*t)))*sin(Math.PI*p)**2
  else if(id==='spark')v=(sin(tau*1450*t)+.5*sin(tau*1900*t))*.4*Math.exp(-7*t)
  else if(id==='bass-hit')v=sin(tau*(65*t-18*t*t))*.8*Math.exp(-4*t)
  else if(id==='soft-alert'){const a=t%.24;v=sin(tau*(t<.24?440:554.37)*a)*Math.exp(-12*a)*.6}
  else if(id==='wind')v=filtered*1.8*(.6+.4*sin(tau*.4*t))
  else if(id==='rain')v=(filtered*.7+noise*.18)*(.8+.2*sin(tau*1.5*t))
  else if(asset.kind==='music'){
    // Original short synthesized backing beds, no external samples or tracks.
    const beat=t%.5,bar=Math.floor(t/2)%4,step=Math.floor(t/.5)%4
    const root=[130.81,110,146.83,98][bar],note=root*[1,1.5,1.25,2][step]
    const pad=(sin(tau*root*t)+.35*sin(tau*root*1.5*t))*.2
    const pluck=sin(tau*note*beat)*Math.exp(-6*beat)*.24
    const drum=sin(tau*(65*beat-35*beat*beat))*Math.exp(-23*beat)*.33
    if(id==='ambient-loop')v=pad*.9+pluck*.3
    else if(id==='vlog-loop')v=pad*.4+pluck+drum*.6+filtered*.16*Math.exp(-20*beat)
    else if(id==='arcade-loop')v=pluck*.8+.15*Math.sign(sin(tau*note*2*beat))*Math.exp(-8*beat)+drum*.6
    else v=pad+sin(tau*root*.5*t)*.13+drum*.25
  }
  else v=sin(tau*1600*t)*Math.exp(-50*t)
  const envelope=Math.min(1,t/.008,(asset.duration-t)/.035)
  view.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,v))*envelope*.52*32767),true)
 }
 return buffer
}

// Mix only original synthesized effects into a separate mono PCM track.
// Timing is relative to edited output, not the original source video.
export function mixSoundCues(cues,duration){
 if(!Array.isArray(cues)||cues.length>16||!Number.isFinite(duration)||duration<.5||duration>300)throw new Error('Duración o efectos inválidos.')
 if(!cues.length)return null
 const rate=24000,count=Math.round(duration*rate),mix=new Float32Array(count)
 for(const cue of cues){
  const asset=soundAssets.find(a=>a.id===cue?.asset&&a.kind!=='music')
  if(!asset||!Number.isFinite(cue.start)||cue.start<0||cue.start>=duration||!Number.isFinite(cue.volume)||cue.volume<0||cue.volume>1)throw new Error('Revisa los efectos fuera de la duración del montaje.')
  const pcm=new DataView(soundAssetWav(asset.id)),offset=Math.round(cue.start*rate),n=Math.min(Math.floor((pcm.byteLength-44)/2),count-offset)
  for(let i=0;i<n;i++)mix[offset+i]+=pcm.getInt16(44+i*2,true)*cue.volume*Math.min(1,(n-i)/240)
 }
 const buffer=new ArrayBuffer(44+count*2),v=new DataView(buffer)
 const header=new Uint8Array(soundAssetWav('click'),0,44)
 new Uint8Array(buffer,0,44).set(header);v.setUint32(4,36+count*2,true);v.setUint32(40,count*2,true)
 for(let i=0;i<count;i++)v.setInt16(44+i*2,Math.round(Math.max(-32767,Math.min(32767,mix[i]))),true)
 return buffer
}
