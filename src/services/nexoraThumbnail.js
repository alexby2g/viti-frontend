// Browser-local thumbnail design: no uploads, remote fonts or image services.
export const thumbnailPresets=[
 {id:'gaming',name:'Gaming',bg:'#11152e',accent:'#41e5ff',ink:'#ffffff',layout:'left',title:'MEJORES JUGADAS',subtitle:'GAMING',size:108},
 {id:'history',name:'Historia',bg:'#352719',accent:'#e8bd77',ink:'#fff0d8',layout:'center',title:'HISTORIAS DEL PASADO',subtitle:'HISTORIA Y CULTURA',size:88},
 {id:'vlog',name:'Vlog',bg:'#402a2e',accent:'#ffae91',ink:'#ffffff',layout:'bottom',title:'UN DÍA CONMIGO',subtitle:'MI VLOG',size:102},
 {id:'tutorial',name:'Tutorial',bg:'#122a38',accent:'#70d9ff',ink:'#ffffff',layout:'left',title:'PASO A PASO',subtitle:'GUÍA PRÁCTICA',size:100},
 {id:'news',name:'Noticias',bg:'#172b42',accent:'#ef5750',ink:'#ffffff',layout:'bottom',title:'EN CONTEXTO',subtitle:'REPORTAJE',size:96},
 {id:'commercial',name:'Publicidad',bg:'#18181d',accent:'#ff9c55',ink:'#ffffff',layout:'center',title:'DESCUBRE MÁS',subtitle:'TU MARCA',size:104},
 {id:'documentary',name:'Documental',bg:'#1b2926',accent:'#c7e1be',ink:'#ffffff',layout:'bottom',title:'UNA NUEVA MIRADA',subtitle:'DOCUMENTAL',size:86},
 {id:'event',name:'Eventos',bg:'#392439',accent:'#f1c8e3',ink:'#ffffff',layout:'center',title:'MOMENTOS ESPECIALES',subtitle:'RECUERDOS',size:88}
]
export const thumbnailSizes=[{label:'YouTube · 1280 × 720',value:'youtube',width:1280,height:720},{label:'Full HD · 1920 × 1080',value:'hd',width:1920,height:1080},{label:'Cuadrado · 1080 × 1080',value:'square',width:1080,height:1080},{label:'Vertical · 1080 × 1920',value:'vertical',width:1080,height:1920}]
const bound=(v,min,max,fallback)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback
const color=(v,fallback)=>typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v)?v:fallback
export function thumbnailSettings(raw={}){
 const preset=thumbnailPresets.find(p=>p.id===raw.preset)||thumbnailPresets[0]
 const text=(v,fallback,max)=>typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,max):fallback
 return {preset:preset.id,format:thumbnailSizes.some(s=>s.value===raw.format)?raw.format:'youtube',title:text(raw.title,preset.title,100),subtitle:text(raw.subtitle,preset.subtitle,70),brand:text(raw.brand,'',40),bg:color(raw.bg,preset.bg),accent:color(raw.accent,preset.accent),ink:color(raw.ink,preset.ink),layout:['left','center','bottom'].includes(raw.layout)?raw.layout:preset.layout,size:bound(raw.size,42,150,preset.size),shade:bound(raw.shade,0,1,.65),zoom:bound(raw.zoom,1,2,1),panX:bound(raw.panX,-1,1,0),panY:bound(raw.panY,-1,1,0)}
}
export function thumbnailCrop(sw,sh,w,h,zoom=1,x=0,y=0){
 if(![sw,sh,w,h].every(v=>Number.isFinite(v)&&v>0))throw new Error('Dimensiones inválidas.')
 const z=bound(zoom,1,2,1),scale=Math.max(w/sw,h/sh)*z,dw=sw*scale,dh=sh*scale
 return [0-(dw-w)*(bound(x,-1,1,0)+1)/2,0-(dh-h)*(bound(y,-1,1,0)+1)/2,dw,dh]
}
export function thumbnailLines(text,measure,maxWidth){
 const lines=[];let line=''
 for(const word of text.split(/\s+/).filter(Boolean)){
  const candidate=line?line+' '+word:word
  if(line&&measure(candidate)>maxWidth){lines.push(line);line=word}else line=candidate
 }
 if(line)lines.push(line)
 return lines
}
export function drawThumbnail(ctx,raw,background=null,logo=null){
 const s=thumbnailSettings(raw),w=ctx.canvas.width,h=ctx.canvas.height,u=Math.min(w,h)/720
 ctx.save();ctx.fillStyle=s.bg;ctx.fillRect(0,0,w,h)
 if(background){const sw=background.videoWidth||background.naturalWidth||background.width,sh=background.videoHeight||background.naturalHeight||background.height;ctx.drawImage(background,...thumbnailCrop(sw,sh,w,h,s.zoom,s.panX,s.panY))}
 const grad=s.layout==='left'?ctx.createLinearGradient(0,0,w,0):ctx.createLinearGradient(0,h,0,0)
 grad.addColorStop(0,'rgba(0,0,0,'+s.shade+')');grad.addColorStop(1,'rgba(0,0,0,'+(s.layout==='center'?s.shade*.6:0)+')')
 ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
 const centered=s.layout!=='left',x=centered?w/2:w*.075,maxWidth=w*(centered?.85:.63),bottom=s.layout==='bottom'
 const title=s.title;let px=s.size*u,lines=[]
 for(let attempt=0;attempt<30;attempt++){ctx.font='900 '+px+'px sans-serif';lines=thumbnailLines(title,t=>ctx.measureText(t).width,maxWidth);if(lines.length<=3&&lines.every(l=>ctx.measureText(l).width<=maxWidth))break;px*=.92}
 const lineHeight=px*1.06,y=bottom?h*.83-(lines.length-1)*lineHeight:h*.48-(lines.length-1)*lineHeight/2
 ctx.textAlign=centered?'center':'left';ctx.textBaseline='middle';ctx.fillStyle=s.accent
 const bar= Math.min(w*.12,110*u);ctx.fillRect(centered?x-bar/2:x,y-px*.72,bar,Math.max(4,7*u))
 ctx.fillStyle=s.ink;ctx.strokeStyle='#000000';ctx.lineWidth=Math.max(2,px*.035);ctx.lineJoin='round'
 for(let i=0;i<lines.length;i++){ctx.strokeText(lines[i],x,y+i*lineHeight,maxWidth);ctx.fillText(lines[i],x,y+i*lineHeight,maxWidth)}
 ctx.font='700 '+Math.max(17*u,px*.25)+'px sans-serif';ctx.fillStyle=s.accent;ctx.fillText(s.subtitle,x,Math.min(h*.94,y+lines.length*lineHeight),maxWidth)
 ctx.textAlign='left';ctx.font='700 '+26*u+'px sans-serif';ctx.fillStyle=s.ink;ctx.fillText(s.brand,w*.055,h*.065,w*.62)
 if(logo){const scale=Math.min(w*.16/logo.width,h*.13/logo.height),lw=logo.width*scale,lh=logo.height*scale;ctx.drawImage(logo,w*.95-lw,h*.055,lw,lh)}
 ctx.restore()
}
