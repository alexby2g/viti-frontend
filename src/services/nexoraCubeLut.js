// Local 3D .cube LUT parser and trilinear color sampling. No network or storage.
export const maxLutSize=65
export const maxLutTextLength=16*1024*1024
const clamp=v=>Math.max(0,Math.min(1,v))
const numeric=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i
function triple(tokens){
 if(tokens.length!==3||tokens.some(v=>!numeric.test(v)||!Number.isFinite(Number(v))))throw Error('Valores RGB inválidos en LUT.')
 return tokens.map(Number)
}
export function parseCubeLut(text){
 if(typeof text!=='string'||!text.length||text.length>maxLutTextLength)throw Error('Archivo LUT vacío o demasiado grande.')
 let size=0,title='',min=[0,0,0],max=[1,1,1],data=null,offset=0
 const seen=new Set()
 for(const raw of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
  // Preserve # inside quoted TITLE, but permit comments after it.
  const line=raw.trim()
  if(!line||line.startsWith('#'))continue
  if(/^TITLE\s/.test(line)){
   const m=line.match(/^TITLE\s+"([^"]*)"\s*(?:#.*)?$/)
   if(!m||seen.has('TITLE')||offset||m[1].length>256)throw Error('Título LUT inválido.')
   title=m[1];seen.add('TITLE');continue
  }
  const tokens=line.split('#',1)[0].trim().split(/\s+/)
  const key=tokens[0]
  if(['LUT_3D_SIZE','DOMAIN_MIN','DOMAIN_MAX'].includes(key)){
   if(seen.has(key)||offset)throw Error('Cabecera LUT duplicada o fuera de orden.')
   seen.add(key)
   if(key==='LUT_3D_SIZE'){
    if(tokens.length!==2||!/^\d+$/.test(tokens[1]))throw Error('Tamaño LUT inválido.')
    size=Number(tokens[1])
    if(!Number.isInteger(size)||size<2||size>maxLutSize)throw Error('Solo se admiten LUT 3D de 2 a 65 muestras por eje.')
    data=new Float32Array(size**3*3)
   }else if(key==='DOMAIN_MIN')min=triple(tokens.slice(1))
   else max=triple(tokens.slice(1))
   continue
  }
  if(key==='LUT_1D_SIZE')throw Error('Los LUT 1D y combinados todavía no se admiten.')
  if(!data||offset+3>data.length)throw Error('Cantidad de muestras LUT inválida.')
  const values=triple(tokens)
  if(values.some(v=>!Number.isFinite(Math.fround(v))))throw Error('Valores LUT fuera de rango.')
  data.set(values,offset);offset+=3
 }
 if(!data||offset!==data.length||min.some((v,i)=>!(max[i]>v)||!Number.isFinite(max[i]-v)))throw Error('LUT incompleto o dominio inválido.')
 return {title,size,domainMin:min,domainMax:max,data}
}
// .cube specifies red changing fastest, then green, then blue.
export function sampleCubeLut(lut,r,g,b,out=new Float32Array(3)){
 const {size,domainMin,domainMax,data}=lut
 const x=clamp((r-domainMin[0])/(domainMax[0]-domainMin[0]))*(size-1)
 const y=clamp((g-domainMin[1])/(domainMax[1]-domainMin[1]))*(size-1)
 const z=clamp((b-domainMin[2])/(domainMax[2]-domainMin[2]))*(size-1)
 const x0=Math.floor(x),y0=Math.floor(y),z0=Math.floor(z)
 const x1=Math.min(x0+1,size-1),y1=Math.min(y0+1,size-1),z1=Math.min(z0+1,size-1)
 const dx=x-x0,dy=y-y0,dz=z-z0
 const i=(a,b,c)=>((c*size+b)*size+a)*3
 const a=i(x0,y0,z0),b0=i(x1,y0,z0),c=i(x0,y1,z0),d=i(x1,y1,z0)
 const e=i(x0,y0,z1),f=i(x1,y0,z1),g0=i(x0,y1,z1),h=i(x1,y1,z1)
 const mix=(v,w,t)=>v+(w-v)*t
 for(let k=0;k<3;k++)out[k]=mix(mix(mix(data[a+k],data[b0+k],dx),mix(data[c+k],data[d+k],dx),dy),mix(mix(data[e+k],data[f+k],dx),mix(data[g0+k],data[h+k],dx),dy),dz)
 return out
}
export function applyCubeLut(rgba,lut,intensity=1){
 if(!(rgba instanceof Uint8ClampedArray)||rgba.length%4!==0||!Number.isFinite(intensity))throw Error('Datos de imagen o intensidad inválidos.')
 const amount=clamp(intensity)
 if(!amount)return rgba
 const out=new Float32Array(3)
 for(let i=0;i<rgba.length;i+=4){
  if(!rgba[i+3])continue
  sampleCubeLut(lut,rgba[i]/255,rgba[i+1]/255,rgba[i+2]/255,out)
  for(let c=0;c<3;c++)rgba[i+c]=rgba[i+c]+(clamp(out[c])*255-rgba[i+c])*amount
 }
 return rgba
}

export const videoLutTextLimit=8*1024*1024
export function prepareVideoLut(raw){
 if(!raw||typeof raw.name!=='string'||raw.name.length>255||!/\.cube$/i.test(raw.name)||typeof raw.text!=='string'||raw.text.length>videoLutTextLimit||!Number.isInteger(raw.intensity)||raw.intensity<0||raw.intensity>100)throw Error('Perfil de color de video inválido.')
 if(new TextEncoder().encode(raw.text).byteLength>videoLutTextLimit)throw Error('El LUT supera 8 MiB.')
 return {name:raw.name,text:raw.text,intensity:raw.intensity,lut:parseCubeLut(raw.text)}
}
export function readVideoLutProject(project){
 if(project?.format==='sensaciones-video-lab-v2')return prepareVideoLut(project.colorLab)
 if(project?.colorLab!=null)throw Error('Este formato de proyecto no admite LUT.')
 return null
}
