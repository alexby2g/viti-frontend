// WebGL2 LUT pass. The CPU compositor remains a bounded fallback.
const states=new WeakMap()
const vertex=`#version 300 es
in vec2 p;out vec2 uv;void main(){uv=(p+1.0)*.5;gl_Position=vec4(p,0.,1.);}`
const fragment=`#version 300 es
precision highp float;precision highp sampler3D;
in vec2 uv;out vec4 pixel;uniform sampler2D source;uniform sampler3D cube;
uniform vec3 domainMin,domainMax;uniform int grid;uniform float amount;
vec3 lookup(ivec3 p){return texelFetch(cube,p,0).rgb;}
void main(){
 vec4 c=texture(source,vec2(uv.x,1.-uv.y));
 vec3 q=clamp((c.rgb-domainMin)/(domainMax-domainMin),0.,1.)*float(grid-1);
 ivec3 a=ivec3(floor(q)),b=min(a+ivec3(1),ivec3(grid-1));vec3 f=fract(q);
 vec3 l=mix(mix(lookup(a),lookup(ivec3(b.x,a.y,a.z)),f.x),mix(lookup(ivec3(a.x,b.y,a.z)),lookup(ivec3(b.x,b.y,a.z)),f.x),f.y);
 vec3 h=mix(mix(lookup(ivec3(a.x,a.y,b.z)),lookup(ivec3(b.x,a.y,b.z)),f.x),mix(lookup(ivec3(a.x,b.y,b.z)),lookup(b),f.x),f.y);
 pixel=vec4(mix(c.rgb,clamp(mix(l,h,f.z),0.,1.),amount),c.a);
}`
function compile(gl,type,text){const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error('LUT shader unavailable')}return s}
function setup(ctx){
 const canvas=ctx.canvas.ownerDocument?.createElement('canvas')
 const gl=canvas?.getContext('webgl2',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:false})
 if(!gl)return null
 try{
  const program=gl.createProgram(),v=compile(gl,gl.VERTEX_SHADER,vertex),f=compile(gl,gl.FRAGMENT_SHADER,fragment)
  gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);gl.deleteShader(v);gl.deleteShader(f)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('LUT program unavailable')
  gl.useProgram(program)
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
  const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0)
  const source=gl.createTexture(),cube=gl.createTexture()
  for(const [unit,target,tex] of [[gl.TEXTURE0,gl.TEXTURE_2D,source],[gl.TEXTURE1,gl.TEXTURE_3D,cube]]){
   gl.activeTexture(unit);gl.bindTexture(target,tex);gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(target===gl.TEXTURE_3D)gl.texParameteri(target,gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE)
  }
  gl.uniform1i(gl.getUniformLocation(program,'source'),0);gl.uniform1i(gl.getUniformLocation(program,'cube'),1)
  return {canvas,gl,program,buffer,source,cube,lut:null,grid:gl.getUniformLocation(program,'grid'),min:gl.getUniformLocation(program,'domainMin'),max:gl.getUniformLocation(program,'domainMax'),amount:gl.getUniformLocation(program,'amount')}
 }catch{gl.getExtension('WEBGL_lose_context')?.loseContext();return null}
}
export function releaseGpuCubeLut(ctx){
 const s=states.get(ctx);states.delete(ctx);if(!s)return
 s.gl.deleteTexture(s.source);s.gl.deleteTexture(s.cube);s.gl.deleteBuffer(s.buffer);s.gl.deleteProgram(s.program);s.gl.getExtension('WEBGL_lose_context')?.loseContext()
}
export function tryGpuCubeLut(ctx,lut,intensity,rect){
 if(!lut||!Number.isFinite(intensity)||intensity<=0||intensity>1)return false
 try{
  let s=states.get(ctx);if(s===undefined){s=setup(ctx);states.set(ctx,s)}
  if(!s||s.gl.isContextLost())return false
  const {gl,canvas}=s,w=ctx.canvas.width,h=ctx.canvas.height
  if(w>gl.getParameter(gl.MAX_TEXTURE_SIZE)||h>gl.getParameter(gl.MAX_TEXTURE_SIZE)||lut.size>gl.getParameter(gl.MAX_3D_TEXTURE_SIZE))return false
  // Float domains must be representable in the shader. Otherwise use the CPU fallback.
  if(lut.domainMin.some((v,i)=>!Number.isFinite(Math.fround(v))||!Number.isFinite(Math.fround(lut.domainMax[i]))||!(Math.fround(lut.domainMax[i])>Math.fround(v))))return false
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.useProgram(s.program)
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,s.source)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ctx.canvas)
  if(s.lut!==lut){
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_3D,s.cube);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
   gl.texImage3D(gl.TEXTURE_3D,0,gl.RGB32F,lut.size,lut.size,lut.size,0,gl.RGB,gl.FLOAT,lut.data)
   gl.uniform1i(s.grid,lut.size);gl.uniform3fv(s.min,lut.domainMin);gl.uniform3fv(s.max,lut.domainMax)
   if(gl.getError()!==gl.NO_ERROR)return false;s.lut=lut
  }
  gl.uniform1f(s.amount,intensity);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())return false
  const {x,y,width,height}=rect
  ctx.save();try{ctx.filter='none';ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(canvas,x,y,width,height,x,y,width,height)}finally{ctx.restore()}
  return true
 }catch{return false}
}
