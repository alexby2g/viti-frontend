// Original illustrative demo media. No external videos, accounts, fonts or assets.
export const demoSceneSeconds=3.5
export const demoDuration=14
export function demoSceneAt(seconds){
 const t=Number.isFinite(seconds)?Math.max(0,Math.min(demoDuration-.001,seconds)):0
 const index=Math.min(3,Math.floor(t/demoSceneSeconds))
 return {index,local:t-index*demoSceneSeconds}
}
const palettes={
 'sweet-moments':[['#f2abbb','#79465a','#ffdfbd'],['#f2ccbc','#ad687f','#fff2df'],['#bd93ae','#55405c','#ffbc94'],['#edb8a0','#98617b','#ffebd2']],
 'analog-memory':[['#d9a47b','#384b44','#ffe2a5'],['#b6a98a','#45615c','#f4d6a3'],['#cc946e','#735747','#ffdfa9'],['#9baca0','#314e50','#eac58b']],
 'energy-reel':[['#38489d','#22204a','#d9fa85'],['#8538a5','#38265c','#fba55d'],['#247c82','#182a48','#ddf78a'],['#c45358','#432443','#ffeb94']],
 birthday:[['#b95b8b','#63304f','#ffdb79'],['#e99a68','#8f415a','#ffe1a2'],['#895ca8','#3f345f','#f6baee'],['#d28a70','#743b45','#fff1ae']],
 'gaming-highlights':[['#283970','#141930','#b9ff80'],['#64459b','#211c42','#ed9dff'],['#208987','#133342','#cfff8c'],['#963b46','#321a39','#ffd763']],
 'travel-diary':[['#d5a67e','#35615d','#ffe6a5'],['#87b9c7','#344b64','#f2d0a6'],['#bfb37b','#4f6743','#fff2c5'],['#d8937f','#754a57','#ffc894']],
 'product-showcase':[['#b9c8bf','#374d49','#f5e9d7'],['#c8b2a6','#5e4541','#f6dbbf'],['#8dabc0','#35495f','#d8f4ff'],['#b8b2d0','#504366','#eee1ff']]
}
export function drawDemoScene(ctx,id,index){
 if(!palettes[id]||!Number.isInteger(index)||index<0||index>3)throw Error('Escena de ejemplo no válida.')
 const w=ctx.canvas.width,h=ctx.canvas.height,[a,b,c]=palettes[id][index],g=ctx.createLinearGradient(0,0,w,h)
 ctx.save();try{
  g.addColorStop(0,a);g.addColorStop(1,b);ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
  const circle=(x,y,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x*w,y*h,r*w,0,Math.PI*2);ctx.fill()}
  circle(.72,.23,.23,c)
  if(id==='sweet-moments'){
   circle(.25,.47,.15,c);circle(.64,.48,.17,a)
   ctx.fillStyle=b;ctx.beginPath();ctx.moveTo(w*.05,h*.90);ctx.quadraticCurveTo(w*.19,h*.49,w*.43,h*.73);ctx.quadraticCurveTo(w*.68,h*.44,w*.97,h*.87);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill()
   ctx.fillStyle=c;ctx.fillRect(w*.12,h*.72,w*.76,h*.015)
  }else if(id==='birthday'){
   for(let j=0;j<6;j++){circle(.15+j*.14,.23+((j+index)%3)*.11,.045,j%2?c:a);ctx.fillStyle=c;ctx.fillRect(w*(.15+j*.14),h*(.23+((j+index)%3)*.11),Math.max(1,w*.005),h*.22)}
   ctx.fillStyle=b;ctx.fillRect(w*.21,h*.64,w*.58,h*.18);ctx.fillStyle=c;ctx.fillRect(w*.21,h*.64,w*.58,h*.035);ctx.fillRect(w*.47,h*.53,w*.06,h*.11)
  }else if(id==='product-showcase'){
   ctx.fillStyle=b;ctx.fillRect(w*.13,h*.72,w*.74,h*.11);ctx.fillStyle=c;ctx.fillRect(w*.34,h*.29,w*.32,h*.43);ctx.fillStyle=a;ctx.fillRect(w*.38,h*.42,w*.24,h*.18)
  }else if(id==='analog-memory'||id==='travel-diary'){
   ctx.fillStyle=b;ctx.beginPath();ctx.moveTo(0,h*.67);ctx.lineTo(w*.25,h*.36);ctx.lineTo(w*.46,h*.63);ctx.lineTo(w*.74,h*.39);ctx.lineTo(w,h*.65);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill()
   ctx.fillStyle=c;ctx.globalAlpha=.62;for(let i=0;i<5;i++)ctx.fillRect(w*.35-i*w*.06,h*(.73+i*.043),w*(.3+i*.12),Math.max(2,h*.008))
  }else{
   ctx.translate(w*.5,h*.54);ctx.rotate((index-1.5)*.25);ctx.fillStyle=c;ctx.fillRect(-w*.34,-h*.16,w*.68,h*.32);ctx.fillStyle=b;ctx.fillRect(-w*.24,-h*.10,w*.48,h*.20);ctx.rotate(.38);ctx.fillStyle=a;ctx.fillRect(-w*.14,-w*.14,w*.28,w*.28)
  }
 }finally{ctx.restore()}
}
export function demoCanvas(id,index,size=360){
 if(!Number.isInteger(size)||size<180||size>720)throw Error('Tamaño de ejemplo inválido.')
 const canvas=document.createElement('canvas');canvas.width=size;canvas.height=Math.round(size*16/9);drawDemoScene(canvas.getContext('2d'),id,index);return canvas
}
export async function demoMediaFiles(id){
 const files=[]
 for(let i=0;i<4;i++){
  const canvas=demoCanvas(id,i,540),blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!blob)throw Error('No se pudo generar el ejemplo.')
  files.push(new File([blob],id+'-escena-'+(i+1)+'.png',{type:'image/png'}))
 }
 return files
}
