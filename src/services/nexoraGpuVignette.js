// Optional WebGL1 vignette pass. No external shaders. Canvas remains the fallback.
const states=new WeakMap()
const vs='attribute vec2 p; varying vec2 uv; void main(){uv=(p+1.0)*0.5;gl_Position=vec4(p,0.0,1.0);}'
const fs='precision mediump float; varying vec2 uv; uniform sampler2D source; uniform vec2 size; uniform float amount; void main(){vec4 c=texture2D(source,vec2(uv.x,1.0-uv.y));float inner=min(size.x,size.y)*0.16;float outer=length(size)*0.52;float r=clamp((length((uv-0.5)*size)-inner)/(outer-inner),0.0,1.0);float f=clamp((r-0.55)/0.45,0.0,1.0)*0.9333333*amount;gl_FragColor=vec4(c.rgb*(1.0-f),c.a);}'
function shader(gl,type,source){const s=gl.createShader(type);if(!s)throw Error('Shader unavailable');gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error('Shader compilation failed')}return s}
function init(ctx){
 const canvas=ctx.canvas.ownerDocument?.createElement('canvas')
 if(!canvas)return null
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:false})
 if(!gl)return null
 try{
  const v=shader(gl,gl.VERTEX_SHADER,vs),f=shader(gl,gl.FRAGMENT_SHADER,fs),program=gl.createProgram()
  gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);gl.deleteShader(v);gl.deleteShader(f)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('WebGL program failed')
  gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
  const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0)
  const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture)
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)
  gl.uniform1i(gl.getUniformLocation(program,'source'),0)
  return {canvas,gl,program,buffer,texture,size:gl.getUniformLocation(program,'size'),amount:gl.getUniformLocation(program,'amount')}
 }catch{gl.getExtension('WEBGL_lose_context')?.loseContext();return null}
}
export function releaseGpuVignette(ctx){
 const s=states.get(ctx);if(!s)return
 states.delete(ctx);s.gl.deleteTexture(s.texture);s.gl.deleteBuffer(s.buffer);s.gl.deleteProgram(s.program);s.gl.getExtension('WEBGL_lose_context')?.loseContext()
}
export function tryGpuVignette(ctx,amount){
 if(!Number.isFinite(amount)||amount<=0||amount>1)return false
 try{
  let s=states.get(ctx)
  if(s===undefined){s=init(ctx);states.set(ctx,s)}
  if(!s||s.gl.isContextLost())return false
  const {canvas,gl}=s,w=ctx.canvas.width,h=ctx.canvas.height
  if(w>gl.getParameter(gl.MAX_TEXTURE_SIZE)||h>gl.getParameter(gl.MAX_TEXTURE_SIZE))return false
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.useProgram(s.program);gl.bindTexture(gl.TEXTURE_2D,s.texture)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ctx.canvas)
  gl.uniform2f(s.size,w/Math.min(w,h),h/Math.min(w,h));gl.uniform1f(s.amount,amount);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())return false
  ctx.save();try{ctx.filter='none';ctx.globalAlpha=1;ctx.globalCompositeOperation='copy';ctx.drawImage(canvas,0,0)}finally{ctx.restore()}
  return true
 }catch{return false}
}
