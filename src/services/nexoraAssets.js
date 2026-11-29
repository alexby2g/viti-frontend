// Original procedural effects: no downloaded samples or third-party tracks.
export const soundAssets=[
 {id:'click',label:'Clic digital',duration:.16},{id:'pop',label:'Pop suave',duration:.28},
 {id:'whoosh',label:'Barrido suave',duration:.65},{id:'chime',label:'Campana digital',duration:1.15},
 {id:'impact',label:'Impacto cinematográfico',duration:.8},{id:'rise',label:'Ascenso',duration:1.4},
 {id:'success',label:'Confirmación',duration:.65},{id:'tick',label:'Pulso breve',duration:.12}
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
  else v=sin(tau*1600*t)*Math.exp(-50*t)
  const envelope=Math.min(1,t/.008,(asset.duration-t)/.035)
  view.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,v*envelope*.52))*32767),true)
 }
 return buffer
}
