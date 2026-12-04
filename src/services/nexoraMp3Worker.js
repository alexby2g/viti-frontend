import {Mp3Encoder} from '@breezystack/lamejs'
self.onmessage=({data})=>{
 try{
  const {left,right,sampleRate,bitrate}=data
  if(!(left instanceof Float32Array)||!left.length||right&&(!(right instanceof Float32Array)||right.length!==left.length)||![44100,48000].includes(sampleRate)||![128,192,256,320].includes(bitrate))throw Error('Parámetros MP3 inválidos.')
  const encoder=new Mp3Encoder(right?2:1,sampleRate,bitrate),chunks=[],block=1152,l=new Int16Array(block),r=right?new Int16Array(block):null
  const pcm=v=>Math.round(Math.max(-1,Math.min(1,Number.isFinite(v)?v:0))*32767)
  for(let offset=0;offset<left.length;offset+=block){
   const n=Math.min(block,left.length-offset)
   for(let i=0;i<n;i++){l[i]=pcm(left[offset+i]);if(r)r[i]=pcm(right[offset+i])}
   const encoded=r?encoder.encodeBuffer(l.subarray(0,n),r.subarray(0,n)):encoder.encodeBuffer(l.subarray(0,n))
   if(encoded.length)chunks.push(new Uint8Array(encoded))
   if(offset%(block*128)===0)self.postMessage({progress:offset/left.length})
  }
  const last=encoder.flush();if(last.length)chunks.push(new Uint8Array(last))
  const blob=new Blob(chunks,{type:'audio/mpeg'});if(!blob.size)throw Error('El codificador no produjo audio.')
  self.postMessage({blob,progress:1})
 }catch(e){self.postMessage({error:e.message||'No se pudo codificar MP3.'})}
}
