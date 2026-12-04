import {captionAt,titleAlpha,animatedLayer,effectActive,keyPixels,sceneAt,cleanOrientation,orientationDimensions,packColorFilter,scaleFilterRecipe,cleanFilterIntensity,drawVisualEffects,videoQuality} from './sensacionesProject.js'
import {applyCubeLut} from './nexoraCubeLut.js'
import {tryGpuCubeLut} from './nexoraGpuCubeLut.js'
// Shared canvas compositor. All inputs are local files; no remote fonts or assets.
export function outputSize(width,height,quality,format){
  const limit=videoQuality(quality)
  if(format==='vertical')return [Math.round(limit*9/16/2)*2,limit]
  if(format==='square')return [limit,limit]
  if(format==='wide')return [Math.round(limit*16/9/2)*2,limit]
  const scale=Math.min(1,limit/height,Math.round(limit*16/9/2)*2/width)
  return [Math.max(2,Math.floor(width*scale/2)*2),Math.max(2,Math.floor(height*scale/2)*2)]
}
export function normalizeSegments(segments,duration){
  if(!Array.isArray(segments)||!segments.length||segments.length>12||!Number.isFinite(duration))throw new Error('Selecciona entre 1 y 12 fragmentos.')
  const result=segments.map(({start,end})=>{
    if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end>duration+.02||end-start<.5)throw new Error('Fragmento inválido. Revisa sus límites.')
    return {start,end:Math.min(duration,end)}
  })
  if(result.reduce((sum,s)=>sum+s.end-s.start,0)>300)throw new Error('La secuencia completa no puede superar 5 minutos.')
  return result
}
const bound=(n,min,max,fallback)=>Number.isFinite(Number(n))?Math.max(min,Math.min(max,Number(n))):fallback
const presets={normal:'',cinema:' contrast(1.12) saturate(0.82)',warm:' sepia(0.22) saturate(1.15)',mono:' grayscale(1)',vivid:' saturate(1.35) contrast(1.05)',vhs:' saturate(0.72) contrast(0.94) sepia(0.12)',glitch:' saturate(1.2) contrast(1.12)',vignette:' contrast(1.08)',lightleak:' saturate(1.08) sepia(0.12)',dream:' contrast(0.9) saturate(0.9) brightness(1.08) blur(1px)',super8:' sepia(.30) saturate(.78) contrast(1.18)',disposable:' saturate(1.2) contrast(1.18) brightness(1.05)',camcorder:' saturate(.72) contrast(.91) blur(.6px)',filmmono:' grayscale(1) contrast(1.22)',filmwarm:' sepia(.28) saturate(1.14) contrast(.96)',instant:' saturate(.75) contrast(.86) brightness(1.09)'}
// Draw only over the footage, before captions, logos and independent layers.
// Deterministic time-based accents, no random flicker or repeated bright flashes.
export function drawCreativeOverlay(ctx,mode,time=0,intensity=100){
 const strength=cleanFilterIntensity(intensity)/100
 if(!strength)return
 const w=ctx.canvas.width,h=ctx.canvas.height
 const analog=['super8','disposable','camcorder','filmmono','filmwarm','instant'].includes(mode)
 if(!analog&&!['vhs','glitch','vignette','lightleak','dream'].includes(mode))return
 ctx.save()
 if(strength!==1)ctx.globalAlpha=(Number.isFinite(ctx.globalAlpha)?ctx.globalAlpha:1)*strength
 if(analog){
  const phase=Math.floor(Math.max(0,Number.isFinite(time)?time:0)*12),seed=(phase%100003)+17
  let state=seed
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  const count=mode==='super8'||mode==='filmmono'?340:170,dot=Math.max(1,h/450)
  for(let i=0;i<count;i++){ctx.fillStyle=i%2?'rgba(0,0,0,.10)':'rgba(255,255,255,.11)';ctx.fillRect(random()*w,random()*h,dot*(.5+random()),dot*(.5+random()))}
  const g=ctx.createRadialGradient(w*.5,h*.5,Math.min(w,h)*.20,w*.5,h*.5,Math.hypot(w,h)*.53)
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,mode==='instant'?'rgba(75,35,22,.32)':'rgba(0,0,0,.48)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
  if(mode==='super8'||mode==='filmmono'){ctx.fillStyle='rgba(255,247,218,.12)';for(let i=0;i<3;i++)ctx.fillRect(random()*w,random()*h,Math.max(1,w*.001),h*(.08+random()*.35))}
  if(mode==='camcorder'){ctx.fillStyle='rgba(0,0,0,.12)';for(let y=0;y<h;y+=Math.max(4,h/160))ctx.fillRect(0,y,w,1);ctx.fillStyle='rgba(215,235,255,.12)';ctx.fillRect(0,(time*h*.09)%h,w,h*.02)}
  if(mode==='disposable'||mode==='filmwarm'||mode==='instant'){const leak=ctx.createLinearGradient(0,0,w,h);leak.addColorStop(0,mode==='disposable'?'rgba(255,122,63,.27)':'rgba(255,196,115,.20)');leak.addColorStop(.5,'rgba(255,182,85,0)');leak.addColorStop(1,'rgba(230,104,75,.12)');ctx.fillStyle=leak;ctx.fillRect(0,0,w,h)}
 }else if(mode==='vhs'){
  ctx.fillStyle='rgba(0,0,0,0.12)';const step=Math.max(4,Math.round(h/180))
  for(let y=0;y<h;y+=step)ctx.fillRect(0,y,w,Math.max(1,Math.round(step*.25)))
  ctx.fillStyle='rgba(225,240,255,0.09)';const band=(Math.max(0,time)*h*.08)%h;ctx.fillRect(0,band,w,Math.max(2,h*.015))
 }else if(mode==='glitch'){
  const phase=Math.floor(Math.max(0,Number.isFinite(time)?time:0)*3)%7
  for(let i=0;i<3;i++){const y=((phase*19+i*31)%100)/100*h;ctx.fillStyle=i%2?'rgba(255,40,130,0.13)':'rgba(45,210,255,0.13)';ctx.fillRect(i*w*.08,y,w*(.75-i*.12),Math.max(2,h*.014))}
 }else{
  const g=mode==='lightleak'?ctx.createLinearGradient(0,0,w,h):ctx.createRadialGradient(w*.5,h*.5,Math.min(w,h)*.15,w*.5,h*.5,Math.hypot(w,h)*.5)
  if(mode==='vignette'){g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.55,'rgba(0,0,0,0.05)');g.addColorStop(1,'rgba(0,0,0,0.72)')}
  else if(mode==='lightleak'){g.addColorStop(0,'rgba(255,146,55,0.35)');g.addColorStop(.45,'rgba(255,183,95,0.06)');g.addColorStop(1,'rgba(255,146,55,0)')}
  else{g.addColorStop(0,'rgba(255,245,225,0.02)');g.addColorStop(1,'rgba(255,228,206,0.22)')}
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
 }
 ctx.restore()
}
export function drawComposition(ctx,video,options={},logo=null,fade=0,time=0,duration=0){
  if(options.sceneKeys?.length)options={...options,...sceneAt(options.sceneKeys,time,options)}
  const w=ctx.canvas.width,h=ctx.canvas.height
  ctx.save()
  ctx.fillStyle='#000';ctx.fillRect(0,0,w,h)
  const vw=video.videoWidth||video.naturalWidth||video.width,vh=video.videoHeight||video.naturalHeight||video.height
  if(vw&&vh){
    const orientation=cleanOrientation(options.orientation),[rw,rh]=orientationDimensions(vw,vh,orientation)
    const [dx,dy,dw,dh]=cameraGeometry(w,h,rw,rh,options)
    ctx.filter='brightness('+bound(options.brightness,0.5,1.5,1)+') contrast('+bound(options.contrast,.5,1.5,1)+') saturate('+bound(options.saturation,0,2,1)+') hue-rotate('+bound(options.hue,-180,180,0)+'deg)'+scaleFilterRecipe(Object.hasOwn(presets,options.filter)?presets[options.filter]:packColorFilter(options.filter),options.filterIntensity)
    if(orientation.rotation||orientation.mirrorX||orientation.mirrorY){
      ctx.save();ctx.translate(dx+dw/2,dy+dh/2);ctx.scale(orientation.mirrorX?-1:1,orientation.mirrorY?-1:1);ctx.rotate(orientation.rotation*Math.PI/180)
      const turned=orientation.rotation===90||orientation.rotation===270,sw=turned?dh:dw,sh=turned?dw:dh
      ctx.drawImage(video,-sw/2,-sh/2,sw,sh);ctx.restore()
    }else ctx.drawImage(video,dx,dy,dw,dh)
    ctx.filter='none'
    // Experimental opt-in LUT pass: only main footage, not letterboxing or later graphics.
    if(options.colorLab?.lut&&Number.isFinite(options.colorLab.intensity)&&options.colorLab.intensity>0){
      const x=Math.max(0,Math.floor(dx)),y=Math.max(0,Math.floor(dy))
      const right=Math.min(w,Math.ceil(dx+dw)),bottom=Math.min(h,Math.ceil(dy+dh))
      const width=right-x,height=bottom-y
      if(width>0&&height>0&&!(options.colorLab.gpu!==false&&tryGpuCubeLut(ctx,options.colorLab.lut,options.colorLab.intensity,{x,y,width,height}))){
        // Bound the CPU readback while video GPU acceleration is not yet available.
        if(width*height>1280*720){ctx.restore();throw Error('Color Lab de video experimental: WebGL2 no disponible para esta resolución. Selecciona 720p o menos.')}
        const frame=ctx.getImageData(x,y,width,height)
        applyCubeLut(frame.data,options.colorLab.lut,options.colorLab.intensity)
        ctx.putImageData(frame,x,y)
      }
    }
  }
  drawCreativeOverlay(ctx,options.filter,time,options.filterIntensity)
  drawVideoEffects(ctx,options.effects,options.secondaryVideo,time)
  drawVisualEffects(ctx,options.visualEffects,time)
  const base=Math.min(w,h)
  function textLine(value,y,size,x=w/2){
    if(!value?.trim())return
    ctx.font='600 '+Math.round(base*size)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
    const words=value.trim().slice(0,180).split(/\s+/),lines=[];let line=''
    for(const word of words){const candidate=line?line+' '+word:word;if(line&&ctx.measureText(candidate).width>w*.86){lines.push(line);line=word}else line=candidate}
    if(line)lines.push(line)
    const visible=lines.slice(0,3);if(lines.length>3)visible[2]+='…'
    visible.forEach((str,i)=>{const ty=y+(i-(visible.length-1)/2)*base*size*1.3;const tw=Math.min(w*.9,ctx.measureText(str).width+base*.06)
      ctx.fillStyle='#000b';ctx.fillRect(x-tw/2,ty-base*size*.7,tw,base*size*1.4)
      ctx.fillStyle='#fff';ctx.fillText(str,x,ty,w*.86)
    })
  }
  ctx.save()
  const alpha=titleAlpha(options.titleAnimation||'none',time,duration)
  ctx.globalAlpha=alpha
  textLine(options.title,h*bound(options.titleY,0,1,.16)+(options.titleAnimation==='slide'?(1-alpha)*h*.10:0),bound(options.titleSize,.02,.3,.05),w*bound(options.titleX,0,1,.5))
  ctx.restore()
  textLine(options.cues?.length?captionAt(options.cues,time):options.subtitle,h*bound(options.captionY,0,1,.84),bound(options.captionSize,.02,.3,.04),w*bound(options.captionX,0,1,.5))
  if(logo){const scale=Math.min(w*.20/logo.width,h*.14/logo.height);const lw=logo.width*scale,lh=logo.height*scale;ctx.globalAlpha=bound(options.logoOpacity,0.1,1,.8);ctx.drawImage(logo,w-lw-base*.035,base*.035,lw,lh);ctx.globalAlpha=1}
  drawLayers(ctx,options.layers,options.layerImages,time)
  if(fade>0){
    const amount=bound(fade,0,1,0)
    if(options.transition==='shutter'){ctx.fillStyle='#000';ctx.fillRect(0,0,w,h*amount/2);ctx.fillRect(0,h-h*amount/2,w,h*amount/2)}
    else if(options.transition==='curtain'){ctx.fillStyle='#000';ctx.fillRect(0,0,w*amount/2,h);ctx.fillRect(w-w*amount/2,0,w*amount/2,h)}
    else if(options.transition==='wipe'){ctx.fillStyle='#000';ctx.fillRect(0,0,w*amount,h)}
    else if(options.transition==='diagonal'){
      ctx.fillStyle='#101014';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w*amount*2,0);ctx.lineTo(w*amount*2-w,h);ctx.lineTo(0,h);ctx.closePath();ctx.fill()
    }else if(options.transition==='iris'){
      ctx.fillStyle='#101014';ctx.beginPath();ctx.rect(0,0,w,h);ctx.moveTo(w/2+Math.hypot(w,h)/2*(1-amount),h/2);ctx.arc(w/2,h/2,Math.hypot(w,h)/2*(1-amount),0,Math.PI*2);ctx.fill('evenodd')
    }else if(options.transition==='blind'||options.transition==='comic'){
      const n=options.transition==='blind'?8:4,bh=h/n
      ctx.fillStyle='#101014';for(let i=0;i<n;i++)ctx.fillRect(0,i*bh,w*(options.transition==='comic'?Math.max(0,Math.min(1,amount*(1+i*.15))):amount),bh+.5)
    }else if(options.transition==='ink-dip'){
      ctx.fillStyle='rgba(16,16,20,'+amount+')';ctx.fillRect(0,0,w,h)
    }
    else {ctx.fillStyle=(options.transition==='flash'?'rgba(255,255,255,':options.transition==='warmdip'?'rgba(80,35,12,':'rgba(0,0,0,')+amount+')';ctx.fillRect(0,0,w,h)}
  }
  ctx.restore()
}

export function layerActive(layer,time){return time>=layer.start&&time<layer.end}
export function layerBox(ctx,layer,image){
  const w=ctx.canvas.width,h=ctx.canvas.height,base=Math.min(w,h)
  if(layer.type==='image'){
    if(!image?.width||!image?.height)return null
    const factor=base*layer.size/Math.max(image.width,image.height)
    return {width:image.width*factor,height:image.height*factor}
  }
  ctx.save();ctx.font=(layer.bold?'700 ':'400 ')+Math.max(1,base*layer.size)+'px '+layer.font
  const lines=(layer.text||'').split('\n').slice(0,8),lineHeight=base*layer.size*1.25
  const width=Math.min(w*.95,Math.max(1,...lines.map(t=>ctx.measureText(t).width)))+base*.025
  ctx.restore()
  return {width,height:lineHeight*lines.length+base*.025,lines,lineHeight}
}
export function hitLayer(ctx,layers,images,time,x,y){
  for(const source of [...(layers||[])].reverse()){
    if(!layerActive(source,time))continue
    const layer=animatedLayer(source,time)
    if(layer.opacity===0)continue
    const box=layerBox(ctx,layer,images?.get(layer.id));if(!box)continue
    const dx=x-layer.x*ctx.canvas.width,dy=y-layer.y*ctx.canvas.height,a=layer.rotation*Math.PI/180
    const localX=dx*Math.cos(a)+dy*Math.sin(a),localY=-dx*Math.sin(a)+dy*Math.cos(a)
    if(Math.abs(localX)<=box.width/2+4&&Math.abs(localY)<=box.height/2+4)return layer.id
  }
  return null
}
export function drawLayers(ctx,layers=[],images,time){
  for(const source of layers||[]){
    if(!layerActive(source,time))continue
    const layer=animatedLayer(source,time)
    if(layer.opacity<=0)continue
    const image=images?.get(layer.id),box=layerBox(ctx,layer,image)
    if(!box)continue
    const base=Math.min(ctx.canvas.width,ctx.canvas.height)
    ctx.save();ctx.translate(layer.x*ctx.canvas.width,layer.y*ctx.canvas.height);ctx.rotate(layer.rotation*Math.PI/180);ctx.globalAlpha=layer.opacity
    if(layer.type==='image')ctx.drawImage(image,-box.width/2,-box.height/2,box.width,box.height)
    else {
      const design=layer.design||'classic',s=base*layer.size
      if(layer.background||design==='pill'){ctx.fillStyle=design==='pill'?'#171820':'#000b';ctx.fillRect(-box.width/2,-box.height/2,box.width,box.height)}
      if(design==='editorial'){ctx.fillStyle=layer.color;ctx.fillRect(-box.width/2,box.height/2,box.width,Math.max(2,s*.08))}
      ctx.font=(layer.bold?'700 ':'400 ')+Math.max(1,base*layer.size)+'px '+layer.font
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=layer.color
      box.lines.forEach((line,i)=>{const y=(i-(box.lines.length-1)/2)*box.lineHeight
        if(design==='retro'){ctx.fillStyle='#572e25';for(let d=4;d>=1;d--)ctx.fillText(line,d*s*.045,y+d*s*.045,ctx.canvas.width*.95)}
        if(design==='neon'){ctx.shadowColor=layer.color;ctx.shadowBlur=s*.34;ctx.fillStyle=layer.color;ctx.fillText(line,0,y,ctx.canvas.width*.95);ctx.shadowBlur=0}
        if(layer.outline||design==='impact'||design==='retro'){ctx.strokeStyle='#111116';ctx.lineJoin='round';ctx.lineWidth=Math.max(1,s*(design==='impact'?.22:.12));ctx.strokeText(line,0,y,ctx.canvas.width*.95)}
        ctx.fillStyle=design==='neon'?'#ffffff':layer.color;ctx.fillText(line,0,y,ctx.canvas.width*.95)
      })
    }
    ctx.restore()
  }
}
export function drawLayerSelection(ctx,layer,image){
  const box=layerBox(ctx,layer,image);if(!box)return
  ctx.save();ctx.translate(layer.x*ctx.canvas.width,layer.y*ctx.canvas.height);ctx.rotate(layer.rotation*Math.PI/180)
  ctx.strokeStyle='#ff985c';ctx.lineWidth=2;ctx.setLineDash([5,3]);ctx.strokeRect(-box.width/2-4,-box.height/2-4,box.width+8,box.height+8);ctx.restore()
}

// Scratch canvases are private to each monitor/export context.
const surfaces=new WeakMap()
function scratch(ctx,name,width,height){
  let group=surfaces.get(ctx);if(!group){group={};surfaces.set(ctx,group)}
  if(!group[name])group[name]=document.createElement('canvas')
  const c=group[name];if(c.width!==width)c.width=width;if(c.height!==height)c.height=height
  return c
}
export function secondaryTime(video,effect,time){
  if(!video||!effectActive(effect,time)||!Number.isFinite(video.duration))return null
  const t=time-effect.start
  return t>=0&&t<video.duration?t:null
}
export function syncSecondary(video,effect,time,running,onError=()=>{}){
  if(!video)return
  const t=secondaryTime(video,effect,time)
  if(t===null){if(!video.paused)video.pause();return}
  if(!video.seeking&&Math.abs(video.currentTime-t)>(running?.25:.025)){
    try{video.currentTime=t}catch(e){onError(e)}
  }
  if(running&&video.paused&&!video.seeking&&!video.ended){
    video.play().catch(onError)
  }else if(!running&&!video.paused)video.pause()
}
function maskPath(ctx,mask,x,y,w,h){
  ctx.beginPath()
  if(mask==='circle')ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2)
  else ctx.rect(x,y,w,h)
  ctx.clip()
}
export function drawVideoEffects(ctx,effects,video,time){
  if(!effects)return
  const w=ctx.canvas.width,h=ctx.canvas.height,p=effects.pip,b=effects.blur
  if(effectActive(b,time)){
    const c=scratch(ctx,'blur',w,h),sc=c.getContext('2d')
    sc.clearRect(0,0,w,h);sc.drawImage(ctx.canvas,0,0)
    const bw=b.width*w,bh=b.height*h
    ctx.save();maskPath(ctx,b.mask,b.x*w-bw/2,b.y*h-bh/2,bw,bh)
    ctx.filter='blur('+Math.max(1,b.strength*Math.min(w,h)/720)+'px)';ctx.drawImage(c,0,0);ctx.restore()
  }
  const expected=secondaryTime(video,p,time)
  if(expected===null||video.readyState<2||!video.videoWidth||!video.videoHeight||Math.abs(video.currentTime-expected)>.6)return
  const scale=Math.min(w*p.size/video.videoWidth,h*p.size/video.videoHeight)
  const dw=video.videoWidth*scale,dh=video.videoHeight*scale,x=p.x*w-dw/2,y=p.y*h-dh/2
  let image=video
  if(p.key!=='none'){
    const factor=Math.min(1,640/Math.max(video.videoWidth,video.videoHeight))
    const kw=Math.max(1,Math.round(video.videoWidth*factor)),kh=Math.max(1,Math.round(video.videoHeight*factor))
    const c=scratch(ctx,'key',kw,kh),sc=c.getContext('2d',{willReadFrequently:true})
    sc.clearRect(0,0,kw,kh);sc.drawImage(video,0,0,kw,kh)
    const pixels=sc.getImageData(0,0,kw,kh);keyPixels(pixels.data,p.key,p.threshold,p.softness);sc.putImageData(pixels,0,0);image=c
  }
  ctx.save();maskPath(ctx,p.mask,x,y,dw,dh);ctx.globalAlpha=p.opacity;ctx.drawImage(image,x,y,dw,dh);ctx.restore()
}

export function cameraGeometry(w,h,vw,vh,options={}){
  const zoom=bound(options.cameraZoom,1,3,1)
  const scale=(options.fit==='cover'?Math.max(w/vw,h/vh):Math.min(w/vw,h/vh))*zoom
  const dw=vw*scale,dh=vh*scale
  const dx=(w-dw)/2+bound(options.cameraX,-1,1,0)*Math.max(0,(dw-w)/2)
  const dy=(h-dh)/2+bound(options.cameraY,-1,1,0)*Math.max(0,(dh-h)/2)
  return [dx,dy,dw,dh]
}

// Decode only the active clip's images. Each caller owns and releases its map.
export function releaseClipImages(images){for(const bitmap of new Set(images.values()))bitmap.close();images.clear()}
export async function decodeClipImages(layers=[],signal){
 const images=new Map(),unique=new Map()
 try{
  for(const layer of layers){
   if(signal?.aborted)throw new Error('Preparación cancelada.')
   if(layer.type!=='image')continue
   let bitmap=unique.get(layer.data)
   if(!bitmap){
    const [header,payload]=layer.data.split(','),type=header.slice(5,-7)
    const bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0))
    bitmap=await createImageBitmap(new Blob([bytes],{type}))
    if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>4000000){bitmap.close();throw new Error('Imagen de capa demasiado grande: máximo 4 megapíxeles.')}
    unique.set(layer.data,bitmap)
   }
   images.set(layer.id,bitmap)
   if(signal?.aborted)throw new Error('Preparación cancelada.')
  }
  return images
 }catch(e){releaseClipImages(images);throw e}
}
