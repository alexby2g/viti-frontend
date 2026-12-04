// Portable editing instructions, never media files or account credentials.
export const localVideoLimit=2*1024*1024*1024
export const localExportLimit=512*1024*1024
export const speedValues=[.5,.75,1,1.25,1.5,2]
// Effects Pack 1.1: audited static Canvas color recipes only. Namespaced IDs preserve legacy projects.
export const packColorFilters=Object.freeze([
 {"value":"pack-vintage-76","label":"Vintage 76","categories":["vintage"],"filter":" sepia(0.28) contrast(0.92) brightness(1.06) saturate(1.12) hue-rotate(-6deg)"},
 {"value":"pack-polaroid","label":"Polaroid","categories":["vintage"],"filter":" sepia(0.16) contrast(0.84) brightness(1.13) saturate(0.86) hue-rotate(-10deg)"},
 {"value":"pack-kodachrome","label":"Kodachrome","categories":["vintage"],"filter":" contrast(1.18) saturate(1.22) sepia(0.14) brightness(1.02) hue-rotate(-8deg)"},
 {"value":"pack-sepia-clasico","label":"Sepia Clásico","categories":["vintage"],"filter":" sepia(0.9) contrast(1.04) brightness(1.03)"},
 {"value":"pack-vhs-1987","label":"VHS 1987","categories":["vintage","glitch"],"filter":" saturate(1.38) contrast(1.08) brightness(1.02) hue-rotate(3deg)"},
 {"value":"pack-super-8","label":"Súper 8","categories":["vintage"],"filter":" sepia(0.32) saturate(1.3) contrast(1.1) brightness(1.04) hue-rotate(-12deg)"},
 {"value":"pack-film-faded","label":"Film Desvanecido","categories":["vintage"],"filter":" contrast(0.86) brightness(1.09) saturate(0.9) sepia(0.1)"},
 {"value":"pack-lomo","label":"Lomografía","categories":["vintage"],"filter":" contrast(1.32) saturate(1.45) brightness(0.97) hue-rotate(-4deg)"},
 {"value":"pack-cross-process","label":"Cross Process","categories":["vintage"],"filter":" contrast(1.15) saturate(1.3) hue-rotate(-14deg) sepia(0.18)"},
 {"value":"pack-retro-sunset","label":"Retro Sunset","categories":["vintage"],"filter":" sepia(0.2) saturate(1.5) contrast(1.02) brightness(1.05) hue-rotate(-12deg)"},
 {"value":"pack-fifties","label":"Años 50","categories":["vintage"],"filter":" sepia(0.22) saturate(0.82) contrast(0.95) brightness(1.07) hue-rotate(6deg)"},
 {"value":"pack-daguerrotipo","label":"Daguerrotipo","categories":["vintage","bn"],"filter":" grayscale(1) contrast(1.28) brightness(1.02) sepia(0.18)"},
 {"value":"pack-teal-orange","label":"Teal & Orange","categories":["cine"],"filter":" contrast(1.1) saturate(1.14) hue-rotate(-6deg) brightness(1.01)"},
 {"value":"pack-matrix","label":"Matrix","categories":["cine"],"filter":" hue-rotate(78deg) saturate(0.95) contrast(1.14) brightness(0.98)"},
 {"value":"pack-midnight-blue","label":"Midnight Blue","categories":["cine"],"filter":" saturate(1.08) contrast(1.16) brightness(0.94) hue-rotate(10deg)"},
 {"value":"pack-golden-hour","label":"Golden Hour","categories":["cine","vintage"],"filter":" sepia(0.24) saturate(1.26) contrast(1.03) brightness(1.07) hue-rotate(-8deg)"},
 {"value":"pack-cold-war","label":"Cold War","categories":["cine"],"filter":" saturate(0.62) contrast(1.13) brightness(0.99) hue-rotate(6deg)"},
 {"value":"pack-dreamy-pastel","label":"Dreamy Pastel","categories":["cine"],"filter":" saturate(0.85) contrast(0.9) brightness(1.12) hue-rotate(8deg)"},
 {"value":"pack-day-for-night","label":"Día por Noche","categories":["cine"],"filter":" brightness(0.72) contrast(1.25) saturate(0.7) hue-rotate(18deg)"},
 {"value":"pack-bleach-bypass","label":"Bleach Bypass","categories":["cine"],"filter":" saturate(0.45) contrast(1.35) brightness(1.04)"},
 {"value":"pack-neon-noir","label":"Neon Noir","categories":["neon"],"filter":" saturate(1.7) contrast(1.24) brightness(0.97) hue-rotate(-26deg) sepia(0.12)"},
 {"value":"pack-cyberpunk","label":"Cyberpunk","categories":["neon"],"filter":" saturate(1.55) contrast(1.2) brightness(1.03) hue-rotate(-34deg) sepia(0.1)"},
 {"value":"pack-synthwave","label":"Synthwave","categories":["neon","vintage"],"filter":" hue-rotate(-24deg) saturate(1.5) contrast(1.14) brightness(1.04) sepia(0.08)"},
 {"value":"pack-vaporwave","label":"Vaporwave","categories":["neon","vintage"],"filter":" saturate(1.4) hue-rotate(-32deg) brightness(1.08) contrast(0.96) sepia(0.08)"},
 {"value":"pack-neon-glow","label":"Neon Glow","categories":["neon"],"filter":" saturate(1.7) contrast(1.1) brightness(1.08)"},
 {"value":"pack-glitch-rgb","label":"Glitch RGB","categories":["glitch","neon"],"filter":" saturate(1.15) contrast(1.1)"},
 {"value":"pack-infrared","label":"Infrarrojo","categories":["neon"],"filter":" hue-rotate(140deg) saturate(1.7) contrast(1.15) sepia(0.15)"},
 {"value":"pack-duotone-rosa","label":"Duotono Rosa/Azul","categories":["neon"],"filter":" sepia(1) saturate(2.6) hue-rotate(-46deg) contrast(1.12)"},
 {"value":"pack-acid","label":"Ácido","categories":["neon"],"filter":" hue-rotate(55deg) saturate(2.2) contrast(1.2) brightness(1.05)"},
 {"value":"pack-noir","label":"Noir","categories":["bn"],"filter":" grayscale(1) contrast(1.45) brightness(1.02)"},
 {"value":"pack-bn-suave","label":"B&N Suave","categories":["bn"],"filter":" grayscale(1) contrast(0.98) brightness(1.08)"},
 {"value":"pack-bn-alto-contraste","label":"B&N Alto Contraste","categories":["bn"],"filter":" grayscale(1) contrast(1.9) brightness(1.05)"},
 {"value":"pack-bn-vintage","label":"B&N Vintage","categories":["bn","vintage"],"filter":" grayscale(1) sepia(0.25) contrast(1.06) brightness(1.04)"},
 {"value":"pack-bn-azulado","label":"B&N Azulado","categories":["bn","cine"],"filter":" grayscale(1) contrast(1.25) brightness(0.98) hue-rotate(190deg)"},
 {"value":"pack-bn-plata","label":"Plata","categories":["bn"],"filter":" grayscale(1) contrast(1.15) brightness(1.02)"},
 {"value":"pack-live-vivo","label":"Vivo","categories":["moderno"],"filter":" saturate(1.45) contrast(1.08) brightness(1.03)"},
 {"value":"pack-clean","label":"Clean","categories":["moderno"],"filter":" brightness(1.06) contrast(1.02) saturate(1.12)"},
 {"value":"pack-airy","label":"Airy","categories":["moderno"],"filter":" brightness(1.16) contrast(0.9) saturate(0.95) sepia(0.05)"},
 {"value":"pack-moody","label":"Moody","categories":["moderno"],"filter":" brightness(0.9) contrast(1.2) saturate(0.85) hue-rotate(-5deg)"},
 {"value":"pack-fade-mate","label":"Fade Mate","categories":["moderno"],"filter":" contrast(0.82) brightness(1.08) saturate(0.82)"},
 {"value":"pack-promo-pop","label":"Promo Pop","categories":["moderno"],"filter":" saturate(1.35) contrast(1.15) brightness(1.06)"},
 {"value":"pack-foodie","label":"Foodie","categories":["moderno"],"filter":" saturate(1.25) contrast(1.06) brightness(1.05) sepia(0.08) hue-rotate(-4deg)"},
 {"value":"pack-y2k","label":"Y2K","categories":["moderno","neon"],"filter":" saturate(1.35) contrast(1.12) brightness(1.08) hue-rotate(6deg)"},
 {"value":"pack-clarendon","label":"Clarendon","categories":["social"],"filter":" contrast(1.15) saturate(1.2) brightness(1.02)"},
 {"value":"pack-gingham","label":"Gingham","categories":["social"],"filter":" brightness(1.1) contrast(0.9) sepia(0.06) saturate(0.9)"},
 {"value":"pack-moon","label":"Moon","categories":["social","bn"],"filter":" grayscale(1) contrast(1.1) brightness(1.06)"},
 {"value":"pack-lark","label":"Lark","categories":["social"],"filter":" contrast(1.05) brightness(1.06) saturate(1.08) hue-rotate(2deg)"},
 {"value":"pack-portra-400","label":"Portra 400","categories":["pelicula","moderno"],"filter":" sepia(0.12) saturate(0.92) contrast(0.98) brightness(1.05) hue-rotate(-4deg)"},
 {"value":"pack-fuji-400h","label":"Fuji 400H","categories":["pelicula"],"filter":" saturate(0.95) contrast(0.96) brightness(1.06) hue-rotate(6deg) sepia(0.06)"},
 {"value":"pack-ilford-hp5","label":"Ilford HP5","categories":["pelicula","bn"],"filter":" grayscale(1) contrast(1.25) brightness(1.03)"},
 {"value":"pack-cinestill-800t","label":"Cinestill 800T","categories":["pelicula","cine"],"filter":" saturate(1.1) contrast(1.08) brightness(1.02) hue-rotate(8deg)"},
 {"value":"pack-agfa-vista","label":"Agfa Vista","categories":["pelicula"],"filter":" saturate(1.35) contrast(1.1) sepia(0.1) hue-rotate(-6deg)"},
 {"value":"pack-pelicula-quemada","label":"Película Quemada","categories":["pelicula","vintage"],"filter":" brightness(1.18) contrast(0.88) saturate(0.9) sepia(0.15)"},
 {"value":"pack-soft-girl","label":"Soft Girl","categories":["tendencias","moderno"],"filter":" brightness(1.1) saturate(0.9) contrast(0.92) sepia(0.08) hue-rotate(5deg)"},
 {"value":"pack-dark-academia","label":"Dark Academia","categories":["tendencias","vintage"],"filter":" brightness(0.92) contrast(1.12) saturate(0.75) sepia(0.25) hue-rotate(-6deg)"},
 {"value":"pack-coastal-grandma","label":"Coastal Grandma","categories":["tendencias"],"filter":" brightness(1.08) saturate(0.85) sepia(0.2) hue-rotate(8deg) contrast(0.95)"},
 {"value":"pack-old-money","label":"Old Money","categories":["tendencias"],"filter":" saturate(0.8) contrast(1.05) sepia(0.15) brightness(1.02) hue-rotate(3deg)"},
 {"value":"pack-indie-film","label":"Indie Film","categories":["tendencias","cine"],"filter":" contrast(1.05) saturate(0.9) sepia(0.18) brightness(1.0) hue-rotate(-10deg)"},
 {"value":"pack-bimbo-core","label":"Bimbo Core","categories":["tendencias","neon"],"filter":" saturate(1.4) brightness(1.1) contrast(0.95) hue-rotate(-8deg)"},
 {"value":"pack-halloween","label":"Halloween","categories":["tematicos"],"filter":" contrast(1.2) saturate(0.9) sepia(0.35) hue-rotate(-20deg) brightness(0.95)"},
 {"value":"pack-navidad","label":"Navidad","categories":["tematicos"],"filter":" saturate(1.25) contrast(1.08) brightness(1.04) sepia(0.05)"},
 {"value":"pack-verano-playa","label":"Verano Playa","categories":["tematicos","moderno"],"filter":" saturate(1.3) brightness(1.08) contrast(1.02) sepia(0.06)"},
 {"value":"pack-terror","label":"Terror","categories":["tematicos","cine"],"filter":" grayscale(0.7) contrast(1.5) brightness(0.85) sepia(0.1)"},
 {"value":"pack-sueno-pastel","label":"Sueño Pastel","categories":["tematicos","cine"],"filter":" brightness(1.12) saturate(0.75) contrast(0.9) sepia(0.1) hue-rotate(10deg)"}
].map(p=>Object.freeze({...p,categories:Object.freeze(p.categories)})))
const packColorById=new Map(packColorFilters.map(p=>[p.value,p]))
export const packColorFilter=id=>packColorById.get(id)?.filter||''
// Percentage strength is independent of manual color controls and defaults to the legacy full look.
export const cleanFilterIntensity=value=>typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.min(100,value)):100
export function scaleFilterRecipe(recipe,intensity=100){
 const strength=cleanFilterIntensity(intensity)/100
 if(!strength||!recipe)return ''
 // Only fixed, allowlisted numeric Canvas operations; never accept URL filters.
 const pattern=/ (brightness|contrast|saturate|sepia|grayscale|hue-rotate|blur)\((-?(?:\d+(?:\.\d+)?|\.\d+))(deg|px)?\)/g
 const parts=[...recipe.matchAll(pattern)]
 if(parts.map(m=>m[0]).join('')!==recipe||parts.some(m=>(m[1]==='hue-rotate'?'deg':m[1]==='blur'?'px':undefined)!==m[3]))return ''
 if(strength===1)return recipe
 return parts.map(([,name,raw,unit])=>{
  const neutral=['brightness','contrast','saturate'].includes(name)?1:0
  const n=Number((neutral+(Number(raw)-neutral)*strength).toFixed(6))
  return ' '+name+'('+n+(unit||'')+')'
 }).join('')
}
export function findCreativeFilters(options,query=''){
 const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const terms=normalize(query).split(/\s+/).filter(Boolean)
 return options.filter(p=>terms.every(t=>normalize([p.label,p.value,...(p.categories||[]),p.categories?.includes('bn')?'blanco negro':''].join(' ')).includes(t)))
}
export const creativeFilters=[{label:'Natural',value:'normal'},{label:'Cinematográfico',value:'cinema'},{label:'Cálido',value:'warm'},{label:'Blanco y negro',value:'mono'},{label:'Vívido',value:'vivid'},{label:'VHS retro',value:'vhs'},{label:'Glitch digital',value:'glitch'},{label:'Viñeta cinematográfica',value:'vignette'},{label:'Luz cálida',value:'lightleak'},{label:'Sueño suave',value:'dream'},{label:'Super 8 · película',value:'super8'},{label:'Cámara desechable',value:'disposable'},{label:'Camcorder 90s',value:'camcorder'},{label:'Película B/N',value:'filmmono'},{label:'Negativo cálido',value:'filmwarm'},{label:'Retro instantánea',value:'instant'},...packColorFilters]
export const creativeFilterModes=creativeFilters.map(p=>p.value)
export const textDesigns=[{label:'Clásico',value:'classic'},{label:'Neón',value:'neon'},{label:'Editorial',value:'editorial'},{label:'Retro 3D',value:'retro'},{label:'Etiqueta',value:'pill'},{label:'Impacto',value:'impact'}]
export const layerMotionModes=['none','fade','slide','zoom','pop','rise','swing','comic-pop','type-slide']
const clamp=(value,min,max,fallback)=>typeof value==='number'&&Number.isFinite(value)?Math.min(max,Math.max(min,value)):fallback
const choice=(value,values,fallback)=>values.includes(value)?value:fallback
const cleanText=(value,max=180)=>typeof value==='string'?value.slice(0,max):''
function seconds(value){
  const m=/^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{3})$/.exec(value)
  if(!m||+m[2]>59||+m[3]>59)throw new Error('Tiempo SRT inválido: '+value)
  return +m[1]*3600 + +m[2]*60 + +m[3] + +m[4]/1000
}
export function parseSrt(value){
  if(typeof value!=='string'||value.length>65536)throw new Error('Subtítulos demasiado grandes.')
  const raw=value.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim()
  if(!raw)return []
  const blocks=raw.split(/\n\s*\n/),cues=[]
  if(blocks.length>200)throw new Error('Máximo 200 subtítulos.')
  for(const block of blocks){
    const lines=block.split('\n')
    if(/^\d+$/.test(lines[0].trim()))lines.shift()
    const pair=/^(\S+)\s+-->\s+(\S+)$/.exec(lines.shift()?.trim()||'')
    if(!pair)throw new Error('Formato SRT inválido. Usa HH:MM:SS,mmm --> HH:MM:SS,mmm.')
    const start=seconds(pair[1]),end=seconds(pair[2]),text=lines.join(' ').replace(/<[^>]*>/g,'').trim()
    if(start<0||end<=start||end>300||!text||text.length>180)throw new Error('Cada subtítulo debe durar entre 0 y 5 minutos y contener hasta 180 caracteres.')
    cues.push({start,end,text})
  }
  cues.sort((a,b)=>a.start-b.start)
  for(let i=1;i<cues.length;i++)if(cues[i].start<cues[i-1].end)throw new Error('Los subtítulos no deben superponerse.')
  return cues
}
// Build editable, approximately timed SRT cues from transcript blocks.
export function timedTranscript(text,duration){
 if(typeof text!=='string'||text.length>12000||!Number.isFinite(duration)||duration<.5||duration>300)throw new Error('Texto o duración inválidos.')
 const words=text.replace(/[<>]/g,'').trim().split(/\s+/).filter(Boolean)
 if(!words.length)throw new Error('Escribe o pega una transcripción.')
 const lines=[];let line=''
 for(const word of words){if(word.length>70)throw new Error('Hay una palabra demasiado larga. Revisa el texto.')
 if(line&&(line+' '+word).length>70){lines.push(line);line=word}else line=line?line+' '+word:word}
 if(line)lines.push(line)
 if(lines.length>200||duration/lines.length<.5)throw new Error('Demasiado texto para esta duración. Divide o reduce la transcripción.')
 const weights=lines.map(l=>l.length),sum=weights.reduce((a,b)=>a+b,0)
 let elapsed=0
 const remaining=duration-lines.length*.5
 return lines.map((text,i)=>{const start=elapsed;elapsed+=.5+remaining*weights[i]/sum;return {start,end:i===lines.length-1?duration:elapsed,text}})
}
export function serializeSrt(cues){
 if(!Array.isArray(cues)||!cues.length||cues.length>200)throw new Error('No hay subtítulos válidos.')
 const stamp=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')+','+String(ms%1000).padStart(3,'0')
 const srt=cues.map((c,i)=>{
  if(!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<0||c.end>300.001||typeof c.text!=='string')throw new Error('Subtítulo inválido.')
  const a=Math.round(c.start*1000),b=Math.min(300000,Math.round(c.end*1000)),text=c.text.replace(/[<>\r\n]/g,' ').trim()
  if(b<=a||!text||text.length>180)throw new Error('Subtítulo inválido.')
  return (i+1)+'\n'+stamp(a)+' --> '+stamp(b)+'\n'+text
 }).join('\n\n')
 parseSrt(srt);return srt
}
export function captionAt(cues,time){return cues?.find(c=>time>=c.start&&time<c.end)?.text||''}
export function titleAlpha(animation,time,duration){
  if(animation==='none')return 1
  const edge=Math.min(.65,duration/3)
  return edge>0?Math.max(0,Math.min(1,time/edge,(duration-time)/edge)):1
}
export const videoQualityOptions=[{label:'360p · Ligero',value:360},{label:'480p · SD',value:480},{label:'720p · HD',value:720},{label:'1080p · Full HD',value:1080},{label:'2160p · 4K UHD (experimental)',value:2160}]
export const standardVideoQualityOptions=videoQualityOptions.filter(q=>q.value!==2160)
export function videoQuality(value){return videoQualityOptions.some(q=>q.value===value)?value:720}
export function videoBitrate(value){return {360:750000,480:1200000,720:2500000,1080:4000000,2160:16000000}[videoQuality(value)]}
export function projectSettings(raw){
  if(!raw||!['sensaciones-video-lab-v1','sensaciones-video-lab-v2'].includes(raw.format)||!raw.source||!raw.settings||typeof raw.source.name!=='string'||!Number.isFinite(raw.source.size)||!Number.isFinite(raw.source.duration))throw new Error('Archivo de proyecto inválido.')
  const s=raw.settings,d=raw.source.duration
  if(d<=0||raw.source.size<=0||raw.source.size>localVideoLimit)throw new Error('Archivo de origen inválido.')
  const range=(r)=>{if(!r||!Number.isFinite(r.start)||!Number.isFinite(r.end)||r.start<0||r.end>d+.02||r.end-r.start<.5)throw new Error('Intervalo inválido.');return {start:r.start,end:Math.min(d,r.end)}}
  const selection=range(s.selection)
  if(!Array.isArray(s.clips)||s.clips.length>12)throw new Error('Secuencia inválida.')
  const clips=s.clips.map(range),speed=choice(s.speed,speedValues,1)
  const total=clips.length?clips.reduce((n,c)=>n+c.end-c.start,0):selection.end-selection.start
  if(clips.length&&total>300)throw new Error('Secuencia demasiado larga.')
  const captions=cleanText(s.captions,65536);parseSrt(captions)
  return {selection,clips,speed,captions,height:videoQuality(s.height),silent:s.silent===true,volume:clamp(s.volume,0,1,1),transition:choice(s.transition,transitionModes,'cut'),formatMode:choice(s.formatMode,['original','wide','vertical','square'],'original'),fit:choice(s.fit,['contain','cover'],'contain'),filter:choice(s.filter,creativeFilterModes,'normal'),filterIntensity:cleanFilterIntensity(s.filterIntensity),visualEffects:cleanVisualEffects(s.visualEffects),brightness:clamp(s.brightness,.5,1.5,1),contrast:clamp(s.contrast,.5,1.5,1),saturation:clamp(s.saturation,0,2,1),hue:clamp(s.hue,-180,180,0),cameraZoom:clamp(s.cameraZoom,1,3,1),cameraX:clamp(s.cameraX,-1,1,0),cameraY:clamp(s.cameraY,-1,1,0),orientation:cleanOrientation(s.orientation),equalizer:cleanEqualizer(s.equalizer),overlayTitle:cleanText(s.overlayTitle),subtitle:cleanText(s.subtitle),titleAnimation:choice(s.titleAnimation,['none','fade','slide'],'none'),logoOpacity:clamp(s.logoOpacity,.1,1,.8),musicVolume:clamp(s.musicVolume,0,1,.25),musicLoop:s.musicLoop!==false,voiceVolume:clamp(s.voiceVolume,0,1,.8),voiceOffset:clamp(s.voiceOffset,0,299.99,0),titleX:clamp(s.titleX,0,1,.5),titleY:clamp(s.titleY,0,1,.16),titleSize:clamp(s.titleSize,.02,.3,.05),captionX:clamp(s.captionX,0,1,.5),captionY:clamp(s.captionY,0,1,.84),captionSize:clamp(s.captionSize,.02,.3,.04),soundCues:cleanSoundCues(s.soundCues),layers:cleanLayers(s.layers),effects:cleanEffects(s.effects),sceneKeys:cleanSceneKeys(s.sceneKeys,s)}
}

export const layerLimit=12
export const imageLayerLimit=8
export const projectFileLimit=12*1024*1024
export function cleanLayers(input){
  if(input==null)return []
  if(!Array.isArray(input)||input.length>layerLimit)throw new Error('Máximo 12 capas.')
  const ids=new Set();let images=0
  return input.map(l=>{
    if(!l||typeof l.id!=='string'||!/^[-a-zA-Z0-9]{1,80}$/.test(l.id)||ids.has(l.id)||!['text','image'].includes(l.type))throw new Error('Capa inválida.')
    ids.add(l.id)
    const start=clamp(l.start,0,300,0),end=clamp(l.end,0,300,300)
    if(end<=start)throw new Error('El final de una capa debe ser posterior al inicio.')
    const result={id:l.id,type:l.type,name:cleanText(l.name,80)||'Capa',x:clamp(l.x,0,1,.5),y:clamp(l.y,0,1,.5),size:clamp(l.size,.02,1,l.type==='image'?.25:.07),rotation:clamp(l.rotation,-180,180,0),opacity:clamp(l.opacity,0,1,1),start,end}
    result.enter=choice(l.enter,layerMotionModes,'none')
    result.exit=choice(l.exit,layerMotionModes,'none')
    result.animationSeconds=clamp(l.animationSeconds,.1,3,.5)
    result.keyframes=cleanKeyframes(l.keyframes,result)
    if(l.type==='image'){
      if(++images>imageLayerLimit||typeof l.data!=='string'||l.data.length>1398200||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(l.data))throw new Error('Imagen de capa inválida o demasiado grande.')
      result.data=l.data
    }else{
      result.text=cleanText(l.text)
      result.color=typeof l.color==='string'&&/^#[0-9a-fA-F]{6}$/.test(l.color)?l.color:'#ffffff'
      result.font=choice(l.font,['sans-serif','serif','monospace'],'sans-serif')
      result.background=l.background===true
      result.bold=l.bold!==false
      result.outline=l.outline===true
      result.design=choice(l.design,textDesigns.map(d=>d.value),'classic')
    }
    return result
  })
}

export const transformKeys=['x','y','size','rotation','opacity']
export function cleanKeyframes(input,base){
  if(input==null)return []
  if(!Array.isArray(input)||input.length>24)throw new Error('Máximo 24 fotogramas clave por capa.')
  const seen=new Set()
  return input.map(k=>{
    if(!k||typeof k.time!=='number'||!Number.isFinite(k.time)||k.time<0||k.time>300)throw new Error('Tiempo de fotograma clave inválido.')
    const time=Math.round(k.time*1000)/1000
    if(seen.has(time))throw new Error('Fotogramas clave duplicados.')
    seen.add(time)
    return {time,x:clamp(k.x,0,1,base.x),y:clamp(k.y,0,1,base.y),size:clamp(k.size,.02,1,base.size),rotation:clamp(k.rotation,-180,180,base.rotation),opacity:clamp(k.opacity,0,1,base.opacity)}
  }).sort((a,b)=>a.time-b.time)
}
export function layerTransform(layer,time){
  const keys=layer.keyframes||[]
  if(!keys.length)return Object.fromEntries(transformKeys.map(k=>[k,layer[k]]))
  if(time<=keys[0].time)return Object.fromEntries(transformKeys.map(k=>[k,keys[0][k]]))
  if(time>=keys[keys.length-1].time)return Object.fromEntries(transformKeys.map(k=>[k,keys[keys.length-1][k]]))
  const i=keys.findIndex(k=>k.time>=time),a=keys[i-1],b=keys[i],t=(time-a.time)/(b.time-a.time)
  return Object.fromEntries(transformKeys.map(k=>[k,a[k]+(b[k]-a[k])*t]))
}
export function animatedLayer(layer,time){
  const pose={...layer,...layerTransform(layer,time)}
  const edge=Math.min(layer.animationSeconds||.5,(layer.end-layer.start)/2)
  if(edge<=0)return pose
  const apply=(mode,f)=>{
    const t=Math.min(1,Math.max(0,f)),e=t*t*(3-2*t)
    if(mode==='fade')pose.opacity*=e
    if(mode==='slide'){pose.x-=(1-e)*.22;pose.opacity*=e}
    if(mode==='zoom'){pose.size*=.15+.85*e;pose.opacity*=e}
    if(mode==='pop'){pose.size*=Math.max(.15,.2+.8*e+.28*Math.sin(Math.PI*t));pose.opacity*=Math.min(1,t*3)}
    if(mode==='rise'){pose.y+=(1-e)*.30;pose.opacity*=e}
    if(mode==='comic-pop'){pose.size*=Math.max(.18,.18+.82*e+.35*Math.sin(Math.PI*t));pose.rotation-=12*(1-e);pose.opacity*=Math.min(1,t*4)}
    if(mode==='type-slide'){pose.x+=(1-e)*.3;pose.size*=.85+.15*e;pose.opacity*=e}
    if(mode==='swing'){pose.rotation+=(1-e)*-35;pose.x+=(1-e)*.18;pose.opacity*=e}
  }
  apply(layer.enter,(time-layer.start)/edge);apply(layer.exit,(layer.end-time)/edge)
  return pose
}
export function snapPosition(value,enabled=true){
  if(!enabled)return {value,guide:null}
  const targets=[.05,.5,.95],target=targets.find(t=>Math.abs(value-t)<=.015)
  return target===undefined?{value,guide:null}:{value:target,guide:target}
}

export function cleanEffects(raw={}){
  const p=raw?.pip||{},b=raw?.blur||{}
  return {pip:{enabled:p.enabled===true,x:clamp(p.x,0,1,.78),y:clamp(p.y,0,1,.25),size:clamp(p.size,.1,1,.35),opacity:clamp(p.opacity,0,1,1),start:clamp(p.start,0,300,0),end:clamp(p.end,0,300,300),mask:choice(p.mask,['rectangle','circle'],'rectangle'),key:choice(p.key,['none','green','blue'],'none'),threshold:clamp(p.threshold,0,1,.3),softness:clamp(p.softness,.02,.5,.15)},blur:{enabled:b.enabled===true,x:clamp(b.x,0,1,.5),y:clamp(b.y,0,1,.5),width:clamp(b.width,.05,1,.25),height:clamp(b.height,.05,1,.25),strength:clamp(b.strength,2,40,15),mask:choice(b.mask,['rectangle','circle'],'rectangle'),start:clamp(b.start,0,300,0),end:clamp(b.end,0,300,300)}}
}
export function effectActive(effect,time){return !!effect?.enabled&&time>=effect.start&&time<effect.end}
export function keyPixels(data,key,threshold=.3,softness=.15){
  if(key!=='green'&&key!=='blue')return data
  for(let i=0;i<data.length;i+=4){
    const r=data[i],g=data[i+1],b=data[i+2],dominant=key==='green'?g:b,other=key==='green'?b:g
    const score=(dominant-Math.max(r,other))/255
    const alpha=1-Math.max(0,Math.min(1,(score-threshold)/Math.max(.02,softness)))
    data[i+3]=Math.round(data[i+3]*alpha)
    if(alpha<1){if(key==='green')data[i+1]=Math.round(g*alpha+Math.max(r,b)*(1-alpha));else data[i+2]=Math.round(b*alpha+Math.max(r,g)*(1-alpha))}
  }
  return data
}

export const montagePhotoTypes=['image/jpeg','image/png','image/webp']
export const isMontagePhoto=file=>montagePhotoTypes.includes(file?.type)
export const montagePhotoDuration=10
export const montageDurationLimit=1800
export function normalizeMontage(input){
  if(!Array.isArray(input)||!input.length||input.length>12)throw new Error('Selecciona entre 1 y 12 clips.')
  const clips=input.map(c=>{
    if(!c||!c.file||!Number.isFinite(c.file.size)||c.file.size<=0||c.file.size>localVideoLimit||!(['video/mp4','video/webm'].includes(c.file.type)||(isMontagePhoto(c.file)&&c.file.size<=15728640&&c.kind==='freeze'&&c.duration===montagePhotoDuration)))throw new Error('Selecciona videos MP4/WebM de hasta 2 GiB o fotos JPG/PNG/WebP de hasta 15 MiB.')
    if(!Number.isFinite(c.duration)||!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<0||c.end>c.duration+.02||c.end-c.start<.5)throw new Error('Recorte de clip inválido.')
    return {file:c.file,duration:c.duration,start:c.start,end:Math.min(c.duration,c.end),...clipAudioSettings(c),...freezeSettings(c),look:cleanClipLook(c.look)}
  })
  const embedded=clips.reduce((n,c)=>n+(c.look?.layers||[]).reduce((a,l)=>a+(l.type==='image'?l.data.length:0),0),0)
  if(embedded>montageImageBudget)throw new Error('Las imágenes de todos los clips superan el presupuesto de 8 MiB de datos incorporados. Quita o reduce stickers.')
  const total=clips.reduce((n,c)=>n+clipOutputDuration(c),0)
  if(total>montageDurationLimit+.001)throw new Error('El montaje no puede superar 30 minutos.')
  return clips
}
export function moveMontage(clips,from,to){
  if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=clips.length||to>=clips.length)return clips
  const next=[...clips];const [clip]=next.splice(from,1);next.splice(to,0,clip);return next
}
export function resizeMontageClip(clip,key,value){
  if(clip.kind==='freeze'||!['start','end'].includes(key)||!Number.isFinite(value))return clip
  return {...clip,[key]:key==='start'?Math.max(0,Math.min(clip.end-.5,value)):Math.min(clip.duration,Math.max(clip.start+.5,value))}
}

export function montageProject(clips,settings={}){
  const valid=normalizeMontage(clips)
  return {format:'sensaciones-montage-v1',clips:valid.map(c=>({name:c.file.name,size:c.file.size,type:c.file.type,duration:c.duration,start:c.start,end:c.end,...clipAudioSettings(c),...freezeSettings(c),look:cleanClipLook(c.look)})),settings:{quality:choice(settings.quality,[360,480,720,1080],720),formatMode:choice(settings.formatMode,['wide','vertical','square','original'],'wide'),transition:choice(settings.transition,transitionModes,'cut'),silent:settings.silent===true,soundtrack:cleanSoundtrack(settings.soundtrack)}}
}
export function restoreMontageProject(raw,available){
  if(raw?.format!=='sensaciones-montage-v1'||!Array.isArray(raw.clips)||!raw.clips.length||raw.clips.length>12)throw new Error('Proyecto de montaje inválido.')
  const clips=raw.clips.map(c=>{
    if(!c||typeof c.name!=='string'||!Number.isFinite(c.duration))throw new Error('Referencia de archivo inválida.')
    const match=available.find(a=>a.file.name===c.name&&a.file.size===c.size&&a.file.type===c.type&&Math.abs(a.duration-c.duration)<.1)
    if(!match)throw new Error('Importa primero el archivo original: '+c.name.slice(0,150))
    return {...match,start:c.start,end:c.end,...clipAudioSettings(c),...freezeSettings(c),look:cleanClipLook(c.look)}
  })
  normalizeMontage(clips)
  return {clips,settings:montageProject(clips,raw.settings||{}).settings}
}

export const sceneFields=[
 {key:'cameraZoom',label:'Zoom',min:1,max:3,default:1},
 {key:'cameraX',label:'Desplazamiento X',min:-1,max:1,default:0},
 {key:'cameraY',label:'Desplazamiento Y',min:-1,max:1,default:0},
 {key:'brightness',label:'Brillo',min:.5,max:1.5,default:1},
 {key:'contrast',label:'Contraste',min:.5,max:1.5,default:1},
 {key:'saturation',label:'Saturación',min:0,max:2,default:1},
 {key:'hue',label:'Matiz',min:-180,max:180,default:0}
]
export function scenePose(raw={},fallback={}){
 return Object.fromEntries(sceneFields.map(f=>[f.key,clamp(raw?.[f.key],f.min,f.max,clamp(fallback?.[f.key],f.min,f.max,f.default))]))
}
export function cleanSceneKeys(raw,base={}){
 if(raw==null)return []
 if(!Array.isArray(raw)||raw.length>24)throw new Error('Máximo 24 fotogramas de cámara y color.')
 const seen=new Set()
 return raw.map(k=>{
   if(!k||!Number.isFinite(k.time)||k.time<0||k.time>300)throw new Error('Tiempo de cámara inválido.')
   const time=Math.round(k.time*1000)/1000
   if(seen.has(time))throw new Error('Fotogramas de cámara duplicados.')
   seen.add(time);return {time,...scenePose(k,base)}
 }).sort((a,b)=>a.time-b.time)
}
export function sceneAt(keys,time,base={}){
 if(!keys?.length)return scenePose(base)
 const first=keys[0],last=keys[keys.length-1]
 if(time<=first.time)return scenePose(first,base)
 if(time>=last.time)return scenePose(last,base)
 const i=keys.findIndex(k=>k.time>=time),a=keys[i-1],b=keys[i],t=(time-a.time)/(b.time-a.time)
 const smooth=t*t*(3-2*t)
 return Object.fromEntries(sceneFields.map(f=>[f.key,a[f.key]+(b[f.key]-a[f.key])*smooth]))
}
export const lookPresets=[
 {id:'neutral',name:'Natural',filter:'normal',brightness:1,contrast:1,saturation:1,hue:0},
 {id:'cinema',name:'Cine cálido',filter:'warm',brightness:.96,contrast:1.13,saturation:.86,hue:-5},
 {id:'night',name:'Noche azul',filter:'normal',brightness:.78,contrast:1.18,saturation:.75,hue:12},
 {id:'mono',name:'Blanco y negro',filter:'mono',brightness:1.03,contrast:1.2,saturation:0,hue:0},
 {id:'vivid',name:'Color intenso',filter:'vivid',brightness:1.05,contrast:1.07,saturation:1.18,hue:0},
 {id:'soft',name:'Retrato suave',filter:'normal',brightness:1.1,contrast:.88,saturation:.87,hue:0}
]
export const introPresets=[
 {id:'brand',name:'Identidad Nexora',title:'NEXORA STUDIO',subtitle:'',position:.5,color:'#ff985c'},
 {id:'story',name:'Historia cinematográfica',title:'UNA NUEVA HISTORIA',subtitle:'Una producción de Nexora Studio',position:.65,color:'#ffffff'},
 {id:'social',name:'Presentación social',title:'NUEVO VIDEO',subtitle:'Dale vida a tu creatividad',position:.25,color:'#ff681e'}
]
export function introLayers(id,duration,makeId){
 const p=introPresets.find(x=>x.id===id)
 if(!p||!Number.isFinite(duration)||duration<.5)return []
 const end=Math.min(5,duration)
 const common={type:'text',x:.5,rotation:0,opacity:1,start:0,end,enter:'fade',exit:'fade',animationSeconds:.5,keyframes:[],font:'sans-serif',background:false,bold:true,outline:true}
 return cleanLayers([{...common,id:makeId(),name:'Título de plantilla',text:p.title,y:p.position,size:.085,color:p.color},{...common,id:makeId(),name:'Subtítulo de plantilla',text:p.subtitle,y:p.position+.12,size:.037,color:'#ffffff',bold:false}])
}

// Production recipes use the existing portable project state and compositor.
export const packProductionPresets=Object.freeze([
 {
  "id": "pack-film-frame",
  "name": "Film Frame",
  "category": "effects-pack",
  "description": "Adaptación de un solo medio · color, efectos y rótulos editables",
  "icon": "auto_awesome",
  "format": "vertical",
  "fit": "cover",
  "look": "neutral",
  "packFilter": "pack-super-8",
  "packEffects": [
   "film-bars",
   "grain",
   "flicker"
  ],
  "transition": "cut",
  "zoom": 1,
  "color": "#e8e0cf",
  "title": "ROLL 04 — 1978",
  "subtitle": "",
  "closing": "",
  "layout": "lower",
  "font": "monospace"
 },
 {
  "id": "pack-mlk-tape",
  "name": "VHS Rec",
  "category": "effects-pack",
  "description": "Adaptación de un solo medio · color, efectos y rótulos editables",
  "icon": "auto_awesome",
  "format": "vertical",
  "fit": "cover",
  "look": "neutral",
  "packFilter": "pack-vhs-1987",
  "packEffects": [
   "vhs",
   "scanlines",
   "grain"
  ],
  "transition": "cut",
  "zoom": 1,
  "color": "#ff2b2b",
  "title": "● REC",
  "subtitle": "PM 10:47:22",
  "closing": "",
  "layout": "upper",
  "font": "monospace"
 },
 {
  "id": "pack-neon-city",
  "name": "Neon City",
  "category": "effects-pack",
  "description": "Adaptación de un solo medio · color, efectos y rótulos editables",
  "icon": "auto_awesome",
  "format": "vertical",
  "fit": "cover",
  "look": "neutral",
  "packFilter": "pack-neon-noir",
  "packEffects": [
   "prism-flare",
   "vignette"
  ],
  "transition": "cut",
  "zoom": 1,
  "color": "#ff3fd4",
  "title": "NIGHT DRIVE",
  "subtitle": "01 — DISTRITO 9",
  "closing": "",
  "layout": "lower",
  "font": "sans-serif"
 },
 {
  "id": "pack-story-clean",
  "name": "Story Clean",
  "category": "effects-pack",
  "description": "Adaptación de un solo medio · color, efectos y rótulos editables",
  "icon": "auto_awesome",
  "format": "vertical",
  "fit": "cover",
  "look": "neutral",
  "packFilter": "pack-airy",
  "packEffects": [
   "vignette"
  ],
  "transition": "cut",
  "zoom": 1,
  "color": "#ffffff",
  "title": "Buenos días",
  "subtitle": "Tu historia",
  "closing": "",
  "layout": "lower",
  "font": "sans-serif"
 },
 {
  "id": "pack-quote-gradient",
  "name": "Quote Gradient",
  "category": "effects-pack",
  "description": "Adaptación de un solo medio · color, efectos y rótulos editables",
  "icon": "auto_awesome",
  "format": "vertical",
  "fit": "cover",
  "look": "neutral",
  "packFilter": "pack-duotone-rosa",
  "packEffects": [
   "grain"
  ],
  "transition": "cut",
  "zoom": 1,
  "color": "#ffffff",
  "title": "La vida es eso que pasa mientras haces otros planes",
  "subtitle": "",
  "closing": "",
  "layout": "lower",
  "font": "serif"
 },
 {
  "id": "pack-news-quote",
  "name": "Noticiero",
  "category": "effects-pack",
  "description": "Adaptación de un solo medio · color, efectos y rótulos editables",
  "icon": "auto_awesome",
  "format": "vertical",
  "fit": "cover",
  "look": "neutral",
  "packFilter": "pack-clarendon",
  "packEffects": [
   "scanlines"
  ],
  "transition": "cut",
  "zoom": 1,
  "color": "#ffffff",
  "title": "EN VIVO",
  "subtitle": "Titular de la noticia aquí",
  "closing": "",
  "layout": "lower",
  "font": "sans-serif"
 },
 {
  "id": "pack-sale-promo",
  "name": "Promo de Oferta",
  "category": "effects-pack",
  "description": "Adaptación de un solo medio · color, efectos y rótulos editables",
  "icon": "auto_awesome",
  "format": "vertical",
  "fit": "cover",
  "look": "neutral",
  "packFilter": "pack-promo-pop",
  "packEffects": [
   "light-leak"
  ],
  "transition": "cut",
  "zoom": 1,
  "color": "#ffffff",
  "title": "TU OFERTA",
  "subtitle": "Escribe al DM",
  "closing": "",
  "layout": "lower",
  "font": "sans-serif"
 },
 {
  "id": "pack-quote-square",
  "name": "Quote Square",
  "category": "effects-pack",
  "description": "Adaptación de un solo medio · color, efectos y rótulos editables",
  "icon": "auto_awesome",
  "format": "square",
  "fit": "cover",
  "look": "neutral",
  "packFilter": "pack-moon",
  "packEffects": [
   "grain"
  ],
  "transition": "cut",
  "zoom": 1,
  "color": "#ffffff",
  "title": "Cada día es una nueva oportunidad",
  "subtitle": "— ANÓNIMO",
  "closing": "",
  "layout": "lower",
  "font": "serif"
 },
 {
  "id": "pack-polaroid-single",
  "name": "Polaroid Single",
  "category": "effects-pack",
  "description": "Adaptación de un solo medio · color, efectos y rótulos editables",
  "icon": "auto_awesome",
  "format": "square",
  "fit": "cover",
  "look": "neutral",
  "packFilter": "pack-polaroid",
  "packEffects": [
   "grain",
   "vignette"
  ],
  "transition": "cut",
  "zoom": 1,
  "color": "#ffffff",
  "title": "Recuerdos de verano",
  "subtitle": "",
  "closing": "",
  "layout": "lower",
  "font": "serif"
 },
 {
  "id": "pack-youtube-lowerthird",
  "name": "Lower Third",
  "category": "effects-pack",
  "description": "Adaptación de un solo medio · color, efectos y rótulos editables",
  "icon": "auto_awesome",
  "format": "wide",
  "fit": "cover",
  "look": "neutral",
  "packFilter": "pack-clarendon",
  "packEffects": [
   "vignette"
  ],
  "transition": "cut",
  "zoom": 1,
  "color": "#ffffff",
  "title": "NOMBRE DEL CANAL",
  "subtitle": "Subtítulo o rol",
  "closing": "",
  "layout": "lower",
  "font": "sans-serif"
 },
 {
  "id": "pack-documentary",
  "name": "Documental · Pack",
  "category": "effects-pack",
  "description": "Adaptación de un solo medio · color, efectos y rótulos editables",
  "icon": "auto_awesome",
  "format": "wide",
  "fit": "cover",
  "look": "neutral",
  "packFilter": "pack-golden-hour",
  "packEffects": [
   "film-bars",
   "grain"
  ],
  "transition": "cut",
  "zoom": 1,
  "color": "#efe6d2",
  "title": "CAPÍTULO II — EL VIAJE",
  "subtitle": "",
  "closing": "",
  "layout": "lower",
  "font": "serif"
 },
 {
  "id": "pack-promo-horizontal",
  "name": "Promo Horizontal",
  "category": "effects-pack",
  "description": "Adaptación de un solo medio · color, efectos y rótulos editables",
  "icon": "auto_awesome",
  "format": "wide",
  "fit": "cover",
  "look": "neutral",
  "packFilter": "pack-live-vivo",
  "packEffects": [
   "light-leak"
  ],
  "transition": "cut",
  "zoom": 1,
  "color": "#ffffff",
  "title": "NUEVA COLECCIÓN",
  "subtitle": "Comprar ahora",
  "closing": "",
  "layout": "lower",
  "font": "sans-serif"
 },
 {
  "id": "pack-glitch-horizontal",
  "name": "Glitch Intro",
  "category": "effects-pack",
  "description": "Adaptación de un solo medio · color, efectos y rótulos editables",
  "icon": "auto_awesome",
  "format": "wide",
  "fit": "cover",
  "look": "neutral",
  "packFilter": "pack-glitch-rgb",
  "packEffects": [
   "glitch-slices",
   "scanlines"
  ],
  "transition": "cut",
  "zoom": 1,
  "color": "#ffffff",
  "title": "SYSTEM.ERROR",
  "subtitle": "",
  "closing": "",
  "layout": "center",
  "font": "monospace"
 },
 {
  "id": "pack-vintage-horizontal",
  "name": "Postal Vintage",
  "category": "effects-pack",
  "description": "Adaptación de un solo medio · color, efectos y rótulos editables",
  "icon": "auto_awesome",
  "format": "wide",
  "fit": "cover",
  "look": "neutral",
  "packFilter": "pack-kodachrome",
  "packEffects": [
   "dust",
   "vignette",
   "flicker"
  ],
  "transition": "cut",
  "zoom": 1,
  "color": "#d8cfb8",
  "title": "Verano · 12 de julio · km 204",
  "subtitle": "",
  "closing": "",
  "layout": "lower",
  "font": "serif"
 }
].map(p=>Object.freeze({...p,packEffects:Object.freeze(p.packEffects)})))
export const productionPresets=[
 {id:'birthday',category:'events',name:'Cumpleaños',description:'Celebración cálida con títulos animados',icon:'cake',format:'wide',fit:'contain',look:'vivid',transition:'fade',zoom:1.06,color:'#ffd58a',title:'Feliz cumpleaños',subtitle:'Un día para recordar',closing:'Gracias por compartir'},
 {id:'wedding',category:'events',name:'Boda y eventos',description:'Color suave y presentación elegante',icon:'favorite',format:'wide',fit:'contain',look:'soft',transition:'fade',zoom:1.04,color:'#fff2dc',title:'Nuestra historia',subtitle:'Un momento inolvidable',closing:'Con mucho cariño'},
 {id:'reels',category:'social',name:'Reels y Shorts',description:'Encuadre vertical y texto de impacto',icon:'smartphone',format:'vertical',fit:'cover',look:'vivid',transition:'flash',zoom:1.08,color:'#ffb168',title:'Tu historia',subtitle:'',closing:'Hasta pronto'},
 {id:'business',category:'business',name:'Publicidad comercial',description:'Presentación de marca o producto',icon:'campaign',format:'wide',fit:'contain',look:'neutral',transition:'shutter',zoom:1,color:'#ffffff',title:'Tu marca',subtitle:'Presenta tu producto',closing:'Contáctanos'},
 {id:'cinema',category:'story',name:'Cinematográfico',description:'Tonos de cine y acercamiento lento',icon:'movie_creation',format:'wide',fit:'contain',look:'cinema',transition:'fade',zoom:1.12,color:'#ffe4bb',title:'Una nueva historia',subtitle:'',closing:'FIN'},
 {id:'memories',category:'events',name:'Recuerdos familiares',description:'Presentación emotiva y natural',icon:'photo_library',format:'original',fit:'contain',look:'soft',transition:'fade',zoom:1.03,color:'#ffffff',title:'Nuestros recuerdos',subtitle:'Momentos especiales',closing:'Para siempre'},
 {"id":"vlog","category":"social","name":"Vlog diario","description":"Rótulos discretos y una mirada natural","icon":"videocam","format":"wide","fit":"contain","look":"neutral","transition":"cut","zoom":1,"color":"#ffffff","title":"Un día conmigo","subtitle":"Mi vlog","closing":"Nos vemos pronto","layout":"lower"},
 {"id":"gaming","category":"gaming","name":"Gaming highlights","description":"Colores intensos y títulos de acción","icon":"sports_esports","format":"wide","fit":"contain","look":"vivid","transition":"flash","zoom":1,"color":"#8df9ff","title":"Mejores jugadas","subtitle":"Highlights","closing":"GG","layout":"upper","motion":"slide"},
 {"id":"gameplay","category":"gaming","name":"Gameplay y guías","description":"Conserva la interfaz del juego sin recortes","icon":"gamepad","format":"original","fit":"contain","look":"neutral","transition":"cut","zoom":1,"color":"#b4ff90","title":"Guía de juego","subtitle":"Estrategias y consejos","closing":"Fin de la partida","layout":"upper"},
 {"id":"history","category":"story","name":"Historia y cultura","description":"Cronología con rótulos de estilo editorial","icon":"history_edu","format":"wide","fit":"contain","look":"cinema","transition":"fade","zoom":1.04,"color":"#f3d8a7","title":"Historias del pasado","subtitle":"Año · Lugar · Contexto","closing":"Fin del capítulo","layout":"lower","font":"serif"},
 {"id":"documentary","category":"story","name":"Documental","description":"Narrativa sobria y movimiento sutil","icon":"public","format":"wide","fit":"contain","look":"neutral","transition":"fade","zoom":1.025,"color":"#ffffff","title":"Una mirada al mundo","subtitle":"Documental","closing":"Créditos","layout":"lower"},
 {"id":"mystery","category":"story","name":"Misterio y suspenso","description":"Tono nocturno y títulos dramáticos","icon":"nightlight","format":"wide","fit":"contain","look":"night","transition":"fade","zoom":1.12,"color":"#d3dfff","title":"El misterio","subtitle":"Una historia por descubrir","closing":"Continuará","font":"serif"},
 {"id":"tutorial","category":"learning","name":"Tutorial paso a paso","description":"Texto claro sin recortar la demostración","icon":"school","format":"original","fit":"contain","look":"neutral","transition":"cut","zoom":1,"color":"#c3efff","title":"Aprende paso a paso","subtitle":"Guía práctica","closing":"Resumen y práctica","layout":"upper"},
 {"id":"explainer","category":"learning","name":"Educación y divulgación","description":"Títulos de lección y cierre limpio","icon":"lightbulb","format":"wide","fit":"contain","look":"neutral","transition":"fade","zoom":1,"color":"#ffe3a3","title":"Hoy vamos a aprender","subtitle":"Tema de la lección","closing":"Ideas clave","layout":"lower"},
 {"id":"travel","category":"social","name":"Viajes y aventuras","description":"Color vivo y presentación de lugares","icon":"flight_takeoff","format":"wide","fit":"contain","look":"vivid","transition":"fade","zoom":1.07,"color":"#fff1ac","title":"Una nueva aventura","subtitle":"Destino · Fecha","closing":"Hasta el próximo viaje","layout":"lower"},
 {"id":"podcast","category":"social","name":"Podcast y entrevistas","description":"Rótulo de invitado sin zoom automático","icon":"mic","format":"wide","fit":"contain","look":"soft","transition":"cut","zoom":1,"color":"#ffffff","title":"Conversaciones","subtitle":"Invitado · Episodio","closing":"Gracias por escuchar","layout":"lower"},
 {"id":"news","category":"learning","name":"Noticias y reportajes","description":"Rótulos informativos de entrada","icon":"article","format":"wide","fit":"contain","look":"neutral","transition":"cut","zoom":1,"color":"#cce5ff","title":"En contexto","subtitle":"Fecha · Lugar","closing":"Fin del reportaje","layout":"lower"},
 {"id":"product","category":"business","name":"Reseña de productos","description":"Presentación limpia y títulos de producto","icon":"shopping_bag","format":"wide","fit":"contain","look":"neutral","transition":"fade","zoom":1,"color":"#ffffff","title":"Conoce el producto","subtitle":"Características y experiencia","closing":"Conclusiones","layout":"upper"},
 {"id":"sports","category":"gaming","name":"Deportes y acción","description":"Contraste y títulos de energía","icon":"sports_soccer","format":"wide","fit":"contain","look":"vivid","transition":"flash","zoom":1,"color":"#e2ff8c","title":"En acción","subtitle":"Mejores momentos","closing":"Hasta el próximo encuentro","layout":"upper","motion":"slide"},
 {"id":"cooking","category":"learning","name":"Cocina y recetas","description":"Color cálido y rótulos de receta","icon":"restaurant","format":"wide","fit":"contain","look":"cinema","transition":"cut","zoom":1,"color":"#ffda9e","title":"La receta de hoy","subtitle":"Ingredientes y preparación","closing":"¡Buen provecho!","layout":"upper"},
 {"id":"gaming-short","category":"gaming","name":"Gaming vertical","description":"Clips de jugadas para Shorts sin cortar la interfaz","icon":"sports_esports","format":"vertical","fit":"contain","look":"vivid","transition":"flash","zoom":1,"color":"#9afcff","title":"La jugada del día","subtitle":"Gaming clips","closing":"GG","layout":"upper","motion":"slide"},
 {"id":"esports","category":"gaming","name":"Torneo y eSports","description":"Presentación de equipos y momentos competitivos","icon":"emoji_events","format":"wide","fit":"contain","look":"vivid","transition":"wipe","zoom":1,"color":"#aaff86","title":"El gran encuentro","subtitle":"Equipo · Torneo","closing":"Resultados","layout":"upper","motion":"slide"},
 {"id":"video-blog","category":"social","name":"Blog vertical","description":"Diario personal para historias y videos cortos","icon":"phone_iphone","format":"vertical","fit":"contain","look":"soft","transition":"fade","zoom":1,"color":"#ffe0bd","title":"Mi día en segundos","subtitle":"Diario personal","closing":"Hasta mañana","layout":"lower"},
 {"id":"podcast-short","category":"social","name":"Podcast: mejores frases","description":"Extracto vertical con rótulo de invitado","icon":"mic","format":"vertical","fit":"contain","look":"neutral","transition":"cut","zoom":1,"color":"#ffffff","title":"Una gran conversación","subtitle":"Invitado · Fragmento","closing":"Escucha el episodio","layout":"lower"},
 {"id":"biography","category":"story","name":"Biografías y personajes","description":"Narración histórica y títulos editoriales","icon":"auto_stories","format":"wide","fit":"contain","look":"cinema","transition":"warmdip","zoom":1.04,"color":"#f4d8a6","title":"Una vida, una historia","subtitle":"Nombre · Época","closing":"Fin del capítulo","layout":"lower","font":"serif"},
 {"id":"graduation","category":"events","name":"Graduaciones","description":"Recuerdos de promoción y cierre emotivo","icon":"school","format":"wide","fit":"contain","look":"soft","transition":"warmdip","zoom":1.03,"color":"#ffe1a0","title":"Lo logramos","subtitle":"Promoción · Año","closing":"Un nuevo comienzo","layout":"lower","font":"serif"},
 {"id":"real-estate","category":"business","name":"Recorrido inmobiliario","description":"Presentación de espacios sin recorte automático","icon":"home","format":"wide","fit":"contain","look":"neutral","transition":"wipe","zoom":1,"color":"#ffffff","title":"Conoce este espacio","subtitle":"Ubicación · Detalles","closing":"Agenda una visita","layout":"lower"},
 {"id":"microlearning","category":"learning","name":"Microlección vertical","description":"Una explicación breve con títulos claros","icon":"lightbulb","format":"vertical","fit":"contain","look":"neutral","transition":"cut","zoom":1,"color":"#ffe49a","title":"Aprende en minutos","subtitle":"Concepto clave","closing":"Repasa lo aprendido","layout":"upper"},...packProductionPresets
]
export const productionCategories=[
 {value:'all',label:'Todas'},{value:'effects-pack',label:'Effects Pack · adaptaciones'},{value:'social',label:'Creadores y redes'},{value:'gaming',label:'Gaming y acción'},{value:'story',label:'Historia y cine'},{value:'learning',label:'Educación y tutoriales'},{value:'business',label:'Comercial'},{value:'events',label:'Eventos y recuerdos'}
]
export function findProductionPresets(category='all',query=''){
 const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const q=normalize(query)
 return productionPresets.filter(p=>(category==='all'||p.category===category)&&(!q||normalize([p.name,p.description,p.category,p.title,p.id,p.id==='vlog'?'blog videoblog':p.id==='history'?'historia documental':p.id==='gaming'?'videojuegos': ''].join(' ')).includes(q)))
}
// User-created presets deliberately exclude files, URLs, identifiers and project data.
// Divide a requested runtime evenly among assets, redistributing unused time
// from short sources. No source is repeated or accelerated.
export function smartMontagePlan(durations,target,anchor='middle'){
 if(!Array.isArray(durations)||!durations.length||durations.length>12||durations.some(d=>!Number.isFinite(d)||d<.5)||!Number.isFinite(target)||target<durations.length*.5||target>300||!['start','middle','end'].includes(anchor))throw new Error('Selecciona de 1 a 12 videos y una duración válida.')
 const goal=Math.min(target,durations.reduce((n,d)=>n+d,0))
 const lengths=Array(durations.length).fill(0)
 let remaining=goal,pending=durations.map((_,i)=>i)
 while(pending.length){
  const share=remaining/pending.length
  const short=pending.filter(i=>durations[i]<=share)
  if(!short.length){for(const i of pending)lengths[i]=share;break}
  for(const i of short){lengths[i]=durations[i];remaining-=lengths[i]}
  pending=pending.filter(i=>!short.includes(i))
 }
 return lengths.map((length,i)=>{
  const maxStart=Math.max(0,durations[i]-length),start=anchor==='start'?0:anchor==='end'?maxStart:maxStart/2
  return {start,end:Math.min(durations[i],start+length)}
 })
}
// Map musical transients to the output clock, respecting the selected audio window.
export function soundtrackOnsets(onsets,settings,sourceDuration,outputDuration){
 const w=soundtrackWindow(settings,sourceDuration,outputDuration)
 if(!w||!Array.isArray(onsets))return []
 const s=cleanSoundtrack(settings),local=onsets.filter(t=>Number.isFinite(t)&&t>=w.start&&t<w.end).sort((a,b)=>a-b)
 const result=[]
 for(let offset=0;offset<w.outputLength&&result.length<6000;offset+=w.length){
  for(const t of local){const time=offset+t-w.start;if(time<w.outputLength&&result.length<6000)result.push(w.offset+time)}
  if(!s.loop||!local.length)break
 }
 return result
}
// Move only adjacent boundaries to nearby transients. Keep total duration,
// order, minimum clip lengths and original source limits.
export function rhythmMontagePlan(durations,target,anchor,onsets,tolerance=.5){
 const base=smartMontagePlan(durations,target,anchor),lengths=base.map(r=>r.end-r.start)
 if(!Array.isArray(onsets)||!Number.isFinite(tolerance)||tolerance<.1||tolerance>1)throw new Error('Ajustes de ritmo inválidos.')
 const hits=onsets.filter(Number.isFinite).sort((a,b)=>a-b),cuts=[];let elapsed=0
 for(let i=0;i<lengths.length-1;i++){
  const current=elapsed+lengths[i],pair=lengths[i]+lengths[i+1]
  const min=elapsed+Math.max(.5,pair-durations[i+1]),max=elapsed+Math.min(durations[i],pair-.5)
  let best=null,distance=Infinity
  for(const hit of hits){const d=Math.abs(hit-current);if(hit>=min+1e-8&&hit<=max-1e-8&&d<=tolerance&&d<distance){best=hit;distance=d}}
  if(best!==null){lengths[i]=best-elapsed;lengths[i+1]=pair-lengths[i];cuts.push({time:best,matched:true})}else cuts.push({time:current,matched:false})
  elapsed+=lengths[i]
 }
 const ranges=lengths.map((length,i)=>{const rest=Math.max(0,durations[i]-length),start=anchor==='start'?0:anchor==='end'?rest:rest/2;return {start,end:Math.min(durations[i],start+length)}})
 return {ranges,cuts}
}
export function smartMontageClips(assets,{target=60,anchor='middle',preset='cinema',title='',closing='',format='wide',onsets=null,tolerance=.5}={},makeId){
 if(!Array.isArray(assets)||typeof makeId!=='function'||!productionPresets.some(p=>p.id===preset)||!['original','wide','vertical','square'].includes(format))throw new Error('Plantilla de montaje inválida.')
 const durations=assets.map(a=>a?.duration)
 const ranges=onsets===null?smartMontagePlan(durations,target,anchor):rhythmMontagePlan(durations,target,anchor,onsets,tolerance).ranges
 const result=assets.map((asset,i)=>{
  const range=ranges[i],length=range.end-range.start
  const recipe=productionTemplate(preset,Math.max(.5,Math.min(300,length)),()=> 'preset-'+makeId(),{title:i===0?title:'',subtitle:'',closing:i===assets.length-1?closing:'',format})
  return {...asset,id:makeId(),...range,...(isMontagePhoto(asset.file)?{kind:'freeze',start:0,end:montagePhotoDuration,freezeAt:0,holdSeconds:length,...clipAudioSettings({volume:0})}:{kind:'video',...clipAudioSettings()}),look:cleanClipLook({...recipe.settings,layers:recipe.layers})}
 })
 normalizeMontage(result)
 return result
}
export const quickClipLengths=[15,30,60]
export function quickClipPlan({duration,current=0,speed=1,seconds=30,anchor='current',format='vertical',fit='contain'}={}){
 if(!Number.isFinite(duration)||duration<.5||!speedValues.includes(speed)||!quickClipLengths.includes(seconds)||!['start','middle','end','current'].includes(anchor)||!['original','wide','vertical','square'].includes(format)||!['contain','cover'].includes(fit))throw new Error('Selecciona un video y ajustes de clip válidos.')
 const length=Math.min(duration,seconds*speed)
 if(length/speed<.5)throw new Error('El video es demasiado corto para generar este clip.')
 const maxStart=Math.max(0,duration-length)
 const start=anchor==='start'?0:anchor==='middle'?maxStart/2:anchor==='end'?maxStart:clamp(current,0,maxStart,0)
 const end=Math.min(duration,start+length)
 return {start,end,outputDuration:(end-start)/speed,format,fit,shorter:length<seconds*speed}
}
export const personalProductionLimit=30
export function cleanPersonalProduction(raw){
 if(!raw||typeof raw.id!=='string'||!/^[-a-zA-Z0-9]{1,80}$/.test(raw.id)||typeof raw.name!=='string'||!raw.name.trim()||!productionPresets.some(p=>p.id===raw.baseId))throw new Error('Plantilla personal inválida.')
 const text=(v,max)=>typeof v==='string'?v.trim().slice(0,max):''
 const c=raw.copy||{},v=raw.visual||{}
 return {id:raw.id,name:text(raw.name,60),baseId:raw.baseId,copy:{title:text(c.title,80),subtitle:text(c.subtitle,100),closing:text(c.closing,80),format:choice(c.format,['original','wide','vertical','square'],'original')},visual:{
 brightness:clamp(v.brightness,.5,1.5,1),contrast:clamp(v.contrast,.5,1.5,1),saturation:clamp(v.saturation,0,2,1),hue:clamp(v.hue,-180,180,0),
 filter:choice(v.filter,creativeFilterModes,'normal'),filterIntensity:cleanFilterIntensity(v.filterIntensity),visualEffects:cleanVisualEffects(v.visualEffects),fit:choice(v.fit,['contain','cover'],'contain'),transition:choice(v.transition,transitionModes,'cut'),zoom:clamp(v.zoom,1,3,1)
 }}
}
export function cleanPersonalProductions(raw){
 if(!Array.isArray(raw))return []
 const seen=new Set(),out=[]
 for(const entry of raw.slice(0,personalProductionLimit)){try{const p=cleanPersonalProduction(entry);if(!seen.has(p.id)){seen.add(p.id);out.push(p)}}catch{/* ignore invalid entries */}}
 return out
}
export function personalProductionTemplate(raw,duration,makeId,copy={}){
 const p=cleanPersonalProduction(raw),v=p.visual
 const recipe=productionTemplate(p.baseId,duration,makeId,{...p.copy,...copy})
 const {zoom,...visual}=v
 const {brightness,contrast,saturation,hue}=visual
 const pose={brightness,contrast,saturation,hue,cameraZoom:1,cameraX:0,cameraY:0}
 return {...recipe,settings:{...recipe.settings,...visual,sceneKeys:cleanSceneKeys([{time:0,...pose},{time:duration,...pose,cameraZoom:zoom}],pose)}}
}
export function productionTemplate(id,duration,makeId,copy={}){
 const p=productionPresets.find(p=>p.id===id)
 if(!p||!Number.isFinite(duration)||duration<.5||duration>300||typeof makeId!=='function')throw new Error('Selecciona una plantilla y un recorte de 0,5 a 300 segundos.')
 const look=lookPresets.find(l=>l.id===p.look)
 const base={brightness:look.brightness,contrast:look.contrast,saturation:look.saturation,hue:look.hue,cameraZoom:1,cameraX:0,cameraY:0}
 const formatMode=choice(copy.format,['original','wide','vertical','square'],p.format)
 const fit=formatMode===p.format?p.fit:'contain'
 const settings={...base,formatMode,fit,filter:p.packFilter||look.filter,filterIntensity:100,...(p.packEffects?{visualEffects:cleanVisualEffects(p.packEffects.map(id=>({id})))}:{}),transition:p.transition,sceneKeys:cleanSceneKeys([{time:0,...base},{time:duration,...base,cameraZoom:p.zoom}],base)}
 const opening=Math.min(4,duration*.45),closing=Math.min(3,duration*.3)
 const common={type:'text',x:.5,rotation:0,opacity:1,enter:p.motion||'fade',exit:'fade',animationSeconds:.35,keyframes:[],font:p.font||(id==='wedding'?'serif':'sans-serif'),background:false,bold:true,outline:true}
 const layers=[]
 const add=(name,value,y,size,start,end,color,bold=true)=>{if(typeof value==='string'&&value.trim())layers.push({...common,id:makeId(),name,text:value.trim().slice(0,180),y,size,start,end,color,bold})}
 const y=p.layout==='lower'?.68:p.layout==='upper'?.14:.45
 const titleSize=formatMode==='vertical'?.052:p.layout?.045:.07
 add('Plantilla · apertura',copy.title??p.title,y,titleSize,0,opening,p.color)
 add('Plantilla · subtítulo',copy.subtitle??p.subtitle,y+(p.layout?.075:.12),.033,0,opening,'#ffffff',false)
 add('Plantilla · cierre',copy.closing??p.closing,.5,formatMode==='vertical'?.052:.06,duration-closing,duration,p.color)
 return {settings,layers:cleanLayers(layers)}
}

export const transitionModes=['cut','fade','flash','shutter','curtain','wipe','warmdip','diagonal','iris','blind','comic','ink-dip']
export const transitionOptions=[{label:'Corte directo',value:'cut'},{label:'Fundido a negro',value:'fade'},{label:'Destello blanco',value:'flash'},{label:'Cortinilla horizontal',value:'shutter'},{label:'Cortinilla vertical',value:'curtain'},{label:'Barrido lateral',value:'wipe'},{label:'Fundido cálido',value:'warmdip'},{label:'Corte diagonal',value:'diagonal'},{label:'Iris circular',value:'iris'},{label:'Persianas',value:'blind'},{label:'Viñetas cómic',value:'comic'},{label:'Fundido tinta',value:'ink-dip'}]
export function transitionAt(mode,localTime,length){
 if(!transitionModes.includes(mode)||mode==='cut'||!Number.isFinite(length)||length<=0)return 0
 const edge=Math.min(.5,length/3)
 return 1-Math.max(0,Math.min(1,localTime/edge,(length-localTime)/edge))
}
export function editorHistoryPush(past,snapshot,limit=20){
 if(past.at(-1)===snapshot)return past
 return [...past.slice(-(limit-1)),snapshot]
}
export function timelineScale(zoom){
 return Math.max(1,Math.min(4,Number.isFinite(zoom)?zoom:1))
}

export function clipAudioSettings(c={}){
 return {speed:choice(c.speed,speedValues,1),volume:clamp(c.volume,0,1,1),fadeIn:clamp(c.fadeIn,0,3,0),fadeOut:clamp(c.fadeOut,0,3,0)}
}
export function clipOutputDuration(c,globalSpeed=1){return c.kind==='freeze'?freezeSettings(c).holdSeconds/globalSpeed:Math.max(0,c.end-c.start)/(globalSpeed*clipAudioSettings(c).speed)}
export function clipGain(c,sourceTime,globalSpeed=1){
 if(c.kind==='freeze')return 0
 const s=clipAudioSettings(c),length=clipOutputDuration(c,globalSpeed),t=Math.max(0,Math.min(length,(sourceTime-c.start)/(s.speed*globalSpeed)))
 const a=Math.min(s.fadeIn,length),b=Math.min(s.fadeOut,length)
 return s.volume*Math.min(1,a?t/a:1,b?(length-t)/b:1)
}
export function montagePosition(clips,time){
 if(!clips.length)return null
 let t=Math.max(0,Number.isFinite(time)?time:0)
 for(let i=0;i<clips.length;i++){
  const c=clips[i],len=clipOutputDuration(c)
  if(t<len||i===clips.length-1)return c.kind==='freeze'?{index:i,sourceTime:freezeSettings(c).freezeAt,holdTime:Math.min(len,t)}:{index:i,sourceTime:c.start+Math.min(len,t)*clipAudioSettings(c).speed}
  t-=len
 }
}

export function cleanOrientation(raw={}){
 return {rotation:choice(raw?.rotation,[0,90,180,270],0),mirrorX:raw?.mirrorX===true,mirrorY:raw?.mirrorY===true}
}
export const eqBands=[
 {key:'bass',label:'Graves',type:'lowshelf',frequency:120},
 {key:'mid',label:'Medios',type:'peaking',frequency:1000},
 {key:'treble',label:'Agudos',type:'highshelf',frequency:6000}
]
export function cleanEqualizer(raw={}){
 return Object.fromEntries(eqBands.map(b=>[b.key,clamp(raw?.[b.key],-12,12,0)]))
}
export const eqPresets=[
 {label:'Plano',value:{bass:0,mid:0,treble:0}},
 {label:'Voz clara',value:{bass:-4,mid:4,treble:2}},
 {label:'Graves suaves',value:{bass:5,mid:-1,treble:0}},
 {label:'Brillo',value:{bass:0,mid:1,treble:5}}
]
export function orientationDimensions(width,height,raw={}){
 const {rotation}=cleanOrientation(raw)
 return rotation===90||rotation===270?[height,width]:[width,height]
}

export function freezeSettings(c={}){
 if(c.kind!=='freeze')return {kind:'video'}
 const d=Number.isFinite(c.duration)?Math.max(0,c.duration):Math.max(0,c.end||0)
 return {kind:'freeze',freezeAt:clamp(c.freezeAt,0,Math.max(0,d-.04),Math.min(Math.max(0,d-.04),c.start||0)),holdSeconds:clamp(c.holdSeconds,.5,10,3)}
}
export function makeFreezeClip(c,time,id){
 if(!c||c.kind==='freeze'||!Number.isFinite(time)||!Number.isFinite(c.duration)||c.duration<.5)return null
 return {...c,id,...freezeSettings({...c,kind:'freeze',freezeAt:time,holdSeconds:3}),...clipAudioSettings({volume:0})}
}

export function cleanClipLook(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
 return {...scenePose(raw),orientation:cleanOrientation(raw.orientation),fit:choice(raw.fit,['contain','cover'],'contain'),filter:choice(raw.filter,creativeFilterModes,'normal'),filterIntensity:cleanFilterIntensity(raw.filterIntensity),visualEffects:cleanVisualEffects(raw.visualEffects),title:cleanText(raw.title),subtitle:cleanText(raw.subtitle),titleAnimation:choice(raw.titleAnimation,['none','fade','slide'],'none'),titleX:clamp(raw.titleX,0,1,.5),titleY:clamp(raw.titleY,0,1,.16),titleSize:clamp(raw.titleSize,.02,.3,.05),captionX:clamp(raw.captionX,0,1,.5),captionY:clamp(raw.captionY,0,1,.84),captionSize:clamp(raw.captionSize,.02,.3,.04),layers:cleanLayers(raw.layers),sceneKeys:cleanSceneKeys(raw.sceneKeys,raw)}
}
export function clipCompositionOptions(base,clip){
 const look=cleanClipLook(clip?.look)
 return look?{...base,...look}:base
}

export function updateClipLook(clips,id,look,range=null,audio=null){
 const index=clips.findIndex(c=>c.id===id)
 if(index<0)throw new Error('El clip ya no está disponible.')
 const clip=clips[index]
 if(clip.kind==='freeze'&&range)throw new Error('No se puede recortar un fotograma fijo.')
 const next={...clip,look:cleanClipLook(look),...(audio&&clip.kind!=='freeze'?clipAudioSettings({...clip,...audio}):{})}
 if(range){
   if(!Number.isFinite(range.start)||!Number.isFinite(range.end)||range.start<0||range.end>clip.duration||range.end-range.start<.5)throw new Error('Recorte inválido.')
   next.start=range.start;next.end=range.end
 }
 const result=clips.map((c,i)=>i===index?next:c)
 normalizeMontage(result)
 return result
}

// Bound embedded image data across the full sequence, not only per clip.
export const montageImageBudget=8*1024*1024
export const montageProjectFileLimit=16*1024*1024

export function duplicateMontageClip(clips,id,newId){
 const index=clips.findIndex(c=>c.id===id)
 if(index<0||!newId||clips.some(c=>c.id===newId))throw new Error('No se pudo duplicar el clip.')
 const source=clips[index],copy={...source,id:newId,look:cleanClipLook(source.look)}
 const next=[...clips.slice(0,index+1),copy,...clips.slice(index+1)]
 normalizeMontage(next)
 return next
}
export function copyClipSettings(clip){
 if(!clip)throw new Error('Selecciona un clip.')
 return {look:cleanClipLook(clip.look),audio:clipAudioSettings(clip)}
}
export function pasteClipSettings(clips,id,settings,mode='visual'){
 if(!settings||!['visual','audio','all'].includes(mode))throw new Error('No hay ajustes para pegar.')
 const target=clips.find(c=>c.id===id)
 if(!target)throw new Error('Selecciona un clip.')
 if(target.kind==='freeze'&&mode!=='visual')throw new Error('Un fotograma fijo no tiene audio ni velocidad.')
 const next=clips.map(c=>c.id!==id?c:{...c,...(mode!=='audio'?{look:cleanClipLook(settings.look)}:{}),...(mode!=='visual'?clipAudioSettings(settings.audio):{})})
 normalizeMontage(next)
 return next
}

export function cleanSoundtrack(raw={}){
 const a=raw?.attachment
 const attachment=a&&typeof a.name==='string'&&a.name.length<=255&&Number.isFinite(a.size)&&a.size>0&&a.size<=20971520?{name:a.name,size:a.size}:null
 return {attachment,volume:clamp(raw?.volume,0,1,.25),loop:raw?.loop!==false,fadeIn:clamp(raw?.fadeIn,0,5,0),fadeOut:clamp(raw?.fadeOut,0,5,0),offset:clamp(raw?.offset,0,montageDurationLimit,0),sourceStart:clamp(raw?.sourceStart,0,86400,0),sourceEnd:Number.isFinite(raw?.sourceEnd)?clamp(raw.sourceEnd,0,86400,0):null}
}
export function soundtrackGain(settings,time,duration){
 const s=cleanSoundtrack(settings)
 if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(time)||time<0||time>=duration)return 0
 return s.volume*Math.min(1,s.fadeIn?time/Math.min(s.fadeIn,duration):1,s.fadeOut?(duration-time)/Math.min(s.fadeOut,duration):1)
}
export function soundtrackPosition(time,duration,loop){
 if(!Number.isFinite(time)||time<0||!Number.isFinite(duration)||duration<=0)return null
 return loop?time%duration:time<duration?time:null
}

export function soundtrackWindow(settings,sourceDuration,montageDuration){
 const s=cleanSoundtrack(settings)
 if(!Number.isFinite(sourceDuration)||sourceDuration<=0||!Number.isFinite(montageDuration)||montageDuration<=0)return null
 const start=Math.min(s.sourceStart,sourceDuration),end=Math.min(sourceDuration,s.sourceEnd??sourceDuration),offset=Math.min(montageDuration,s.offset)
 const length=end-start,available=montageDuration-offset
 if(length<.05||available<=0)return null
 return {start,end,offset,length,outputLength:s.loop?available:Math.min(length,available)}
}
export function soundtrackState(settings,time,sourceDuration,montageDuration){
 const s=cleanSoundtrack(settings),w=soundtrackWindow(s,sourceDuration,montageDuration)
 if(!w||!Number.isFinite(time))return {position:null,gain:0}
 const local=time-w.offset
 if(local<0||local>=w.outputLength)return {position:null,gain:0}
 return {position:w.start+soundtrackPosition(local,w.length,s.loop),gain:soundtrackGain(s,local,w.outputLength)}
}

// A rendered copy already contains the editor's speed, gain and visual effects.
// Keep montage-only audio fades, but do not bake the speed/gain twice.
export function renderedClipReplacement(clip,asset){
 return {...clip,...asset,id:clip.id,start:0,end:asset.duration,speed:1,volume:1,kind:'video',look:null}
}

export const soundCueLimit=16
export const soundCueAssets=['click','pop','whoosh','chime','impact','rise','success','tick','camera','keyboard','sweep','spark','bass-hit','soft-alert','wind','rain']
export function cleanSoundCues(input){
 if(input==null)return []
 if(!Array.isArray(input)||input.length>soundCueLimit)throw new Error('Máximo 16 efectos de sonido.')
 const ids=new Set()
 return input.map(c=>{
  if(!c||typeof c.id!=='string'||!/^[-a-zA-Z0-9]{1,80}$/.test(c.id)||ids.has(c.id)||!soundCueAssets.includes(c.asset)||!Number.isFinite(c.start)||c.start<0||c.start>=300||!Number.isFinite(c.volume)||c.volume<0||c.volume>1)throw new Error('Efecto de sonido inválido.')
  ids.add(c.id)
  return {id:c.id,asset:c.asset,start:c.start,volume:c.volume}
 })
}

export const strongCameraModes=[{id:'zoom',label:'Acercamiento'},{id:'out',label:'Alejamiento'},{id:'pan',label:'Barrido'},{id:'punch',label:'Impacto de cámara'},{id:'pulse',label:'Pulso'},{id:'sweep',label:'Barrido dinámico'}]
export function strongCameraKeys(mode,duration,base={},intensity=1){
 if(!strongCameraModes.some(m=>m.id===mode)||!Number.isFinite(duration)||duration<.5||duration>300)return []
 const b=scenePose(base),k=clamp(intensity,.4,1.4,1),z=n=>Math.min(3,1+(n-1)*k),x=n=>Math.max(-1,Math.min(1,n*k))
 const frame=(time,zoom=1,pan=0,y=0)=>({...b,time:duration*time,cameraZoom:z(zoom),cameraX:x(pan),cameraY:x(y)})
 const patterns={zoom:[frame(0),frame(1,1.9)],out:[frame(0,1.9),frame(1)],pan:[frame(0,1.8,-.85),frame(1,1.8,.85)],punch:[frame(0),frame(.12,2.2),frame(.32,1.45),frame(.6,1.65),frame(1,1.35)],pulse:[frame(0,1.15),frame(.2,1.85),frame(.4,1.15),frame(.6,1.85),frame(.8,1.15),frame(1,1.15)],sweep:[frame(0,1.7,-.8,-.25),frame(.5,2.1,0,.1),frame(1,1.7,.8,-.25)]}
 return cleanSceneKeys(patterns[mode],b)
}

export const slotTemplates=[
 {id:'sweet-moments',name:'Momentos de amor',description:'4 escenas · corazones animados y retrato cálido',filter:'instant',motion:'pulse',color:'#ff476d',design:'retro'},
 {id:'analog-memory',name:'Memorias Super 8',description:'4 escenas · película antigua y rótulo editorial',filter:'super8',motion:'sweep',color:'#ffddad',design:'editorial'},
 {id:'energy-reel',name:'Reel de impacto',description:'4 escenas · cámara dinámica y texto de impacto',filter:'vivid',motion:'punch',color:'#e4ff95',design:'impact'},
 {id:'birthday',name:'Feliz cumpleaños',description:'4 escenas · estrellas y felicitación animada',filter:'warm',motion:'pulse',color:'#ffd36a',design:'retro',markers:['✦','★'],labels:['FELIZ CUMPLEAÑOS','Un día especial','Momentos únicos','¡A celebrar!']},
 {id:'gaming-highlights',name:'Gaming Highlights',description:'4 escenas · energía y rótulos de partida',filter:'glitch',motion:'punch',color:'#b9ff80',design:'impact',markers:['⚡','✦'],labels:['HIGHLIGHTS','EN ACCIÓN','MEJOR MOMENTO','GG']},
 {id:'travel-diary',name:'Diario de viaje',description:'4 escenas · recorrido cinematográfico',filter:'filmwarm',motion:'sweep',color:'#ffe0b0',design:'editorial',labels:['DIARIO DE VIAJE','El camino','Descubrimientos','Hasta pronto']},
 {id:'product-showcase',name:'Producto en escena',description:'4 escenas · presentación comercial editable',filter:'cinema',motion:'zoom',color:'#ffffff',design:'pill',labels:['NUEVO PRODUCTO','Detalles','En acción','Conoce más']}
]
export function slotTemplateClips(id,assets,makeId,title=''){
 const preset=slotTemplates.find(p=>p.id===id)
 if(!preset||!Array.isArray(assets)||assets.length!==4||typeof makeId!=='function'||assets.some(a=>!a?.file||!Number.isFinite(a.duration)||a.duration<.5))throw Error('Completa las cuatro escenas de la plantilla.')
 const result=assets.map((a,i)=>{
  const photo=isMontagePhoto(a.file),length=photo?3.5:Math.min(3.5,a.duration),start=photo?0:Math.max(0,(a.duration-length)/2),end=photo?montagePhotoDuration:start+length
  const base={cameraZoom:1,cameraX:0,cameraY:0,brightness:1,contrast:1,saturation:1,hue:0}
  const common={type:'text',rotation:0,opacity:1,start:0,end:length,enter:'pop',exit:'fade',animationSeconds:.5,font:'sans-serif',background:false,bold:true,outline:true,color:preset.color,design:preset.design,keyframes:[]}
  const layers=[]
  if(id==='sweet-moments'){
   for(const [j,x,y] of [[0,.16,.19],[1,.83,.27],[2,.17,.66],[3,.83,.76]])layers.push({...common,id:makeId(),name:'Corazón animado '+(j+1),text:j%2?'♡':'♥',x,y,size:j%2?.085:.062,rotation:j%2?18:-16,design:'classic',outline:false,keyframes:[{time:0,x,y,size:.045,rotation:0,opacity:.7},{time:length/2,x,y:Math.max(0,y-.06),size:.09,rotation:j%2?18:-18,opacity:1},{time:length,x,y,size:.055,rotation:0,opacity:.8}]})
  }
  if(preset.markers)for(const [j,x,y] of [[0,.16,.20],[1,.82,.32],[2,.18,.65]])layers.push({...common,id:makeId(),name:'Decoración animada '+(j+1),text:preset.markers[j%preset.markers.length],x,y,size:.065,design:'classic',outline:false,keyframes:[{time:0,x,y,size:.04,opacity:.6,rotation:-12},{time:length/2,x,y:Math.max(0,y-.06),size:.09,opacity:1,rotation:12},{time:length,x,y,size:.045,opacity:.6,rotation:0}]})
  if(preset.labels&&!(i===0&&title.trim()))layers.push({...common,id:makeId(),name:'Rótulo editable',text:preset.labels[i],x:.5,y:.78,size:.065})
  if(title.trim()&&i===0)layers.push({...common,id:makeId(),name:'Título editable',text:title.trim().slice(0,80),x:.5,y:.78,size:.065})
  const look=cleanClipLook({...base,fit:'cover',filter:preset.filter,sceneKeys:strongCameraKeys(preset.motion,length,base,.8),layers})
  return {...a,id:makeId(),start,end,...(photo?{kind:'freeze',freezeAt:0,holdSeconds:length,...clipAudioSettings({volume:0})}:{kind:'video',...clipAudioSettings()}),look}
 })
 normalizeMontage(result)
 return result
}

// Canvas equivalents of the pack's texture families and animated effects.
// A bounded stack, stable time source, no remote assets or shader evaluation.
export const visualEffectCatalog=Object.freeze([
 ['grain','Grano de película',.35,true,true],['vhs','Cinta VHS',.5,false,true],['flicker','Proyector suave',.4,false,true],
 ['light-leak','Fuga de luz',.55,true,true],['prism-flare','Prisma',.4,true,true],['bokeh-particles','Bokeh',.4,true,true],
 ['dust','Polvo',.3,true,true],['scanlines','Líneas de escaneo',.3,true,true],['vignette','Viñeta',.45,true,true],
 ['film-bars','Barras de cine',.65,false,true],['zoom-pulse','Zoom pulsante',.5,false,true],['shake','Movimiento suave',.35,false,true],
 ['glitch-slices','Desplazamiento de franjas',.4,false,true],['blur-edges','Bordes desenfocados',.5,false,true],
 ['paper','Papel',.3,true,false],['haze','Bruma',.35,true,false],['halftone','Trama de puntos',.35,true,false],['leak-top','Fuga superior',.5,true,false],
 ['paper-reveal','Papel rasgado animado',.85,false,true],['strip-reveal','Revelación por franjas',.85,false,true],
 ['comic-panels','Viñetas de cómic',.9,false,true],['neon-frame','Marco neón animado',.7,false,true],['glass-split','Cristal fragmentado',.8,false,true],['depth-zoom','Profundidad cinematográfica (2D)',.7,false,true],['ink-reveal','Revelación de tinta',.9,false,true]
].map(([id,label,amount,texture,animated])=>Object.freeze({id,label,amount,texture,animated})))
const visualEffectIds=new Set(visualEffectCatalog.map(e=>e.id))
export const visualEffectLimit=3
export function cleanVisualEffects(raw){
 if(!Array.isArray(raw))return []
 const seen=new Set(),out=[]
 for(const e of raw.slice(0,visualEffectLimit)){
  if(!e||!visualEffectIds.has(e.id)||seen.has(e.id))continue
  seen.add(e.id)
  const clean={id:e.id,amount:typeof e.amount==='number'&&Number.isFinite(e.amount)?Math.max(0,Math.min(1,e.amount)):visualEffectCatalog.find(x=>x.id===e.id).amount}
  if(Number.isFinite(e.start))clean.start=Math.max(0,Math.min(300,e.start))
  if(Number.isFinite(e.duration))clean.duration=Math.max(.1,Math.min(300,e.duration))
  if(Number.isFinite(e.speed))clean.speed=Math.max(.25,Math.min(3,e.speed))
  out.push(clean)
 }
 return out
}
const effectScratch=new WeakMap()
function snapshotEffectCanvas(ctx,w,h){
 let c=effectScratch.get(ctx)
 if(!c){c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):ctx.canvas.ownerDocument?.createElement('canvas');if(!c)return null;effectScratch.set(ctx,c)}
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 const s=c.getContext('2d');if(!s)return null
 s.clearRect(0,0,w,h);s.drawImage(ctx.canvas,0,0);return c
}
export function drawVisualEffects(ctx,raw,time=0,still=false){
 const stack=cleanVisualEffects(raw);if(!stack.length)return
 const w=ctx.canvas.width,h=ctx.canvas.height,b=Math.min(w,h),clock=still?0:(Number.isFinite(time)?Math.max(0,time):0)
 for(const e of stack){
  const a=e.amount;if(!a)continue
  if(still&&!visualEffectCatalog.find(x=>x.id===e.id)?.texture)continue
  const elapsed=clock-(e.start??0)
  if(!still&&(elapsed<0||(e.duration!==undefined&&elapsed>=e.duration)))continue
  const t=still?0:elapsed*(e.speed??1)
  ctx.save()
  try{
   ctx.filter='none';ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
   const gradient=(g,stops)=>{for(const [offset,color] of stops)g.addColorStop(offset,color);ctx.fillStyle=g;ctx.fillRect(0,0,w,h)}
   let seed=(Math.floor(t*6)%65521)+97
   const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
   if(e.id==='grain'||e.id==='dust'||e.id==='paper'){
    const count=e.id==='grain'?550:e.id==='dust'?90:400
    ctx.globalCompositeOperation=e.id==='paper'?'multiply':'overlay';ctx.globalAlpha=a*(e.id==='grain'?.24:.45)
    for(let i=0;i<count;i++){ctx.fillStyle=i%2?'#fff':'#16121b';const r=(e.id==='dust'?2:1)*Math.max(1,b/650)*(1+random()*2);ctx.fillRect(random()*w,random()*h,r,r)}
    if(e.id==='paper'){ctx.globalAlpha=a*.2;ctx.fillStyle='#e4d0ad';ctx.fillRect(0,0,w,h)}
   }else if(e.id==='light-leak'||e.id==='leak-top'||e.id==='prism-flare'){
    ctx.globalCompositeOperation='screen';ctx.globalAlpha=a
    const shift=still?0:Math.sin(t*.6)*.12
    const g=e.id==='leak-top'?ctx.createLinearGradient(0,0,w*.2,h*.85):ctx.createLinearGradient(w*shift,0,w,h*.6)
    gradient(g,e.id==='prism-flare'?[[0,'#0000'],[.23,'#ff244980'],[.4,'#e7a83580'],[.52,'#48e5e780'],[.7,'#653bea60'],[1,'#0000']]:[[0,'#ff6e26b0'],[.32,'#ffbb5470'],[.75,'#0000'],[1,'#0000']])
   }else if(e.id==='bokeh-particles'){
    ctx.globalCompositeOperation='screen';ctx.globalAlpha=a*.6
    for(let i=0;i<12;i++){const x=(.1+((i*.237+Math.sin(t*.21+i)*.045)%1+1)%1*.8)*w,y=(.08+((i*.367+Math.cos(t*.18+i)*.06)%1+1)%1*.84)*h,r=b*(.035+(i%5)*.018);const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%2?'#ffe2a9b0':'#9bdfffa0');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
   }else if(e.id==='scanlines'||e.id==='vhs'){
    ctx.globalAlpha=a*.23;ctx.fillStyle='#000';for(let y=0;y<h;y+=Math.max(3,b/160))ctx.fillRect(0,y,w,Math.max(1,b/700))
    if(e.id==='vhs'){ctx.globalAlpha=a*.18;ctx.fillStyle='#d9f7ff';ctx.fillRect(0,(t*.07%1)*h,w,h*.018)}
   }else if(e.id==='vignette'||e.id==='haze'){
    ctx.globalAlpha=a;const g=ctx.createRadialGradient(w/2,h/2,b*.16,w/2,h/2,Math.hypot(w,h)*.52)
    gradient(g,e.id==='vignette'?[[0,'#0000'],[.55,'#0000'],[1,'#000e']]:[[0,'#ffffff60'],[.55,'#d9e4f130'],[1,'#0000']])
   }else if(e.id==='halftone'){
    ctx.globalCompositeOperation='multiply';ctx.globalAlpha=a*.35;ctx.fillStyle='#353038';const step=Math.max(6,b/75)
    for(let y=step/2;y<h;y+=step)for(let x=step/2;x<w;x+=step){ctx.beginPath();ctx.arc(x,y,step*.22,0,Math.PI*2);ctx.fill()}
   }else if(e.id==='film-bars'){
    ctx.fillStyle='#08080a';ctx.fillRect(0,0,w,h*.12*a);ctx.fillRect(0,h-h*.12*a,w,h*.12*a)
   }else if(e.id==='flicker'){
    // Deliberately slow and low contrast, rather than the original fast flicker.
    ctx.fillStyle='#000';ctx.globalAlpha=a*(.025+.025*Math.sin(t*2*Math.PI*.55));ctx.fillRect(0,0,w,h)
   }else{
    const c=snapshotEffectCanvas(ctx,w,h);if(!c)throw Error('El navegador no permite este efecto Canvas.')
    if(e.id==='paper-reveal'||e.id==='strip-reveal'){
     // A slow, deterministic reveal from the start of the rendered timeline.
     // Intensity blends the masked result with the untouched frame.
     const p=still?1:Math.min(1,t/1.1),q=p*p*(3-2*p)
     ctx.globalAlpha=a;ctx.fillStyle='#08080a';ctx.fillRect(0,0,w,h)
     ctx.globalAlpha=a
     if(e.id==='paper-reveal'){
      const edge=(i)=>Math.sin(i*2.37)*.009+Math.sin(i*5.1)*.005
      const half=h*(.008+.145*q),center=x=>h*(.60-.20*x),count=48
      ctx.beginPath()
      for(let i=0;i<=count;i++){const x=i/count,y=center(x)-half+edge(i)*h;i===0?ctx.moveTo(x*w,y):ctx.lineTo(x*w,y)}
      for(let i=count;i>=0;i--){const x=i/count;ctx.lineTo(x*w,center(x)+half+edge(i+17)*h)}
      ctx.closePath();ctx.save();ctx.clip()
      const z=1+.045*q
      ctx.drawImage(c,(w-w*z)/2,(h-h*z)/2,w*z,h*z)
      ctx.restore();ctx.strokeStyle='#f5f3ed';ctx.lineWidth=Math.max(2,b*.012);ctx.lineJoin='round';ctx.stroke()
     }else{
      for(let i=0;i<3;i++){
       const u=Math.max(0,Math.min(1,(p-i*.12)/.76)),ease=u*u*(3-2*u),bh=h*.17,y=h*(.22+i*.19),shift=(i%2?-1:1)*(1-ease)*w*.25
       ctx.save();ctx.beginPath();ctx.rect(0,y,w*ease,bh);ctx.clip();ctx.drawImage(c,shift,0,w,h);ctx.restore()
      }
     }
    }else if(['comic-panels','glass-split','depth-zoom','ink-reveal','neon-frame'].includes(e.id)){
     const p=Math.max(0,Math.min(1,t/1.2)),q=p*p*(3-2*p)
     ctx.globalAlpha=a
     if(e.id==='depth-zoom'){
      const z=1+.12*q;ctx.drawImage(c,(w-w*z)/2,(h-h*z)/2,w*z,h*z)
     }else if(e.id==='neon-frame'){
      const inset=b*.035,glow=b*(.012+.006*Math.sin(t*2))
      ctx.strokeStyle='#16d3d6';ctx.lineWidth=Math.max(2,b*.005);ctx.shadowColor='#ff2b6a';ctx.shadowBlur=glow
      ctx.strokeRect(inset,inset,w-2*inset,h-2*inset)
      ctx.shadowBlur=0;ctx.strokeStyle='#f4c61d';ctx.lineWidth=Math.max(1,b*.002);ctx.strokeRect(inset*1.6,inset*1.6,w-3.2*inset,h-3.2*inset)
     }else{
      ctx.fillStyle='#101014';ctx.fillRect(0,0,w,h)
      if(e.id==='comic-panels'){
       const gutter=b*.018,panels=[[0,0,.48,1],[.48,0,.52,.48],[.48,.48,.52,.52]]
       panels.forEach(([x,y,pw,ph],i)=>{
        const u=Math.max(0,Math.min(1,(p-i*.16)/.65)),ease=u*u*(3-2*u)
        if(!ease)return
        const left=x*w+gutter,top=y*h+gutter,ww=Math.max(0,pw*w-2*gutter),hh=Math.max(0,ph*h-2*gutter)
        ctx.save();ctx.beginPath();ctx.rect(left,top,ww*ease,hh);ctx.clip()
        const z=1.08;ctx.drawImage(c,(w-w*z)/2+(1-ease)*w*.08,(h-h*z)/2,w*z,h*z);ctx.restore()
        ctx.strokeStyle='#f4c61d';ctx.lineWidth=Math.max(1,b*.006);ctx.strokeRect(left,top,ww*ease,hh)
       })
      }else if(e.id==='glass-split'){
       const triangles=[[[0,0],[.52,0],[.43,.51]],[[.52,0],[1,0],[.43,.51]],[[1,0],[1,1],[.43,.51]],[[1,1],[.5,1],[.43,.51]],[[.5,1],[0,1],[.43,.51]],[[0,1],[0,0],[.43,.51]]]
       triangles.forEach((points,i)=>{
        const angle=i*Math.PI/3,dx=Math.cos(angle)*(1-q)*w*.14,dy=Math.sin(angle)*(1-q)*h*.14
        ctx.save();ctx.beginPath();points.forEach(([x,y],j)=>j?ctx.lineTo(x*w+dx,y*h+dy):ctx.moveTo(x*w+dx,y*h+dy));ctx.closePath();ctx.clip();ctx.drawImage(c,dx,dy,w,h);ctx.restore()
        ctx.strokeStyle='rgba(220,245,255,'+((1-q)*.7)+')';ctx.lineWidth=Math.max(1,b*.004);ctx.stroke()
       })
      }else if(e.id==='ink-reveal'){
       ctx.save();ctx.beginPath();const count=48,r=Math.hypot(w,h)*.65*q
       for(let i=0;i<=count;i++){const ang=i/count*Math.PI*2,rr=r*(1+.13*Math.sin(i*2.5)+.08*Math.sin(i*4.1));const x=w*.5+Math.cos(ang)*rr,y=h*.5+Math.sin(ang)*rr;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}
       ctx.closePath();ctx.clip();ctx.drawImage(c,0,0,w,h);ctx.restore()
      }
     }
    }else if(e.id==='zoom-pulse'||e.id==='shake'){
     const z=e.id==='zoom-pulse'?1+a*.075*(1+Math.sin(t*2.2))/2:1+a*.055
     const dx=e.id==='shake'?Math.sin(t*3.2)*b*.016*a:0,dy=e.id==='shake'?Math.cos(t*2.7)*b*.014*a:0
     ctx.drawImage(c,(w-w*z)/2+dx,(h-h*z)/2+dy,w*z,h*z)
    }else if(e.id==='glitch-slices'){
     const offset=Math.max(1,Math.round(w*.025*a)),band=Math.max(1,Math.round(h*.045))
     for(let i=0;i<3;i++){const y=Math.floor(((Math.floor(t*3)*.173+i*.31)%1)*(h-band));ctx.drawImage(c,0,y,w,band,i%2?offset:-offset,y,w,band)}
    }else if(e.id==='blur-edges'){
     ctx.beginPath();ctx.rect(0,0,w,h);ctx.rect(w*.15,h*.15,w*.7,h*.7);ctx.clip('evenodd');ctx.filter='blur('+Math.max(1,b*.018*a)+'px)';ctx.drawImage(c,-w*.025,-h*.025,w*1.05,h*1.05)
    }
   }
  }finally{ctx.restore()}
 }
}
