// Original procedural graphics and locally bundled Effects Pack stickers.
import {packStickerAssets,packStickerPreview,packStickerCanvas} from './nexoraPackStickers.js'
export const graphicCategories=[{id:'all',label:'Todos'},{id:'signals',label:'Indicadores'},{id:'frames',label:'Marcos'},{id:'titles',label:'Rótulos'},{id:'decor',label:'Decoración'},{id:'social',label:'Social y gaming'}]
export const graphicAssets=[
 {
  "id": "arrow",
  "label": "Flecha",
  "category": "signals",
  "icon": "arrow_forward"
 },
 {
  "id": "circle",
  "label": "Círculo",
  "category": "signals",
  "icon": "radio_button_unchecked"
 },
 {
  "id": "frame",
  "label": "Marco de enfoque",
  "category": "frames",
  "icon": "crop_free"
 },
 {
  "id": "brand",
  "label": "Nexora Studio",
  "category": "titles",
  "icon": "movie_creation"
 },
 {
  "id": "spark",
  "label": "Destello",
  "category": "decor",
  "icon": "auto_awesome"
 },
 {
  "id": "label",
  "label": "Rótulo",
  "category": "titles",
  "icon": "label"
 },
 {
  "id": "play",
  "label": "Reproducir",
  "category": "social",
  "icon": "play_circle"
 },
 {
  "id": "star",
  "label": "Estrella",
  "category": "decor",
  "icon": "star"
 },
 {
  "id": "check",
  "label": "Confirmación",
  "category": "signals",
  "icon": "check_circle"
 },
 {
  "id": "pin",
  "label": "Ubicación",
  "category": "signals",
  "icon": "place"
 },
 {
  "id": "quote",
  "label": "Comillas",
  "category": "titles",
  "icon": "format_quote"
 },
 {
  "id": "badge",
  "label": "Insignia",
  "category": "social",
  "icon": "verified"
 },
 {
  "id": "heart",
  "label": "Corazón",
  "category": "decor",
  "icon": "favorite"
 },
 {
  "id": "lightning",
  "label": "Rayo",
  "category": "decor",
  "icon": "bolt"
 },
 {
  "id": "focus",
  "label": "Objetivo",
  "category": "frames",
  "icon": "center_focus_strong"
 },
 {
  "id": "film",
  "label": "Marco de cine",
  "category": "frames",
  "icon": "movie"
 },
 {
  "id": "polaroid",
  "label": "Marco instantáneo",
  "category": "frames",
  "icon": "photo_camera"
 },
 {
  "id": "record",
  "label": "Grabando REC",
  "category": "social",
  "icon": "fiber_manual_record"
 },
 {
  "id": "chat",
  "label": "Burbuja de diálogo",
  "category": "titles",
  "icon": "chat_bubble"
 },
 {
  "id": "underline",
  "label": "Subrayado",
  "category": "titles",
  "icon": "horizontal_rule"
 },
 {
  "id": "ribbon",
  "label": "Cinta de título",
  "category": "titles",
  "icon": "bookmark"
 },
 {
  "id": "trophy",
  "label": "Trofeo",
  "category": "social",
  "icon": "emoji_events"
 },
 {
  "id": "cursor",
  "label": "Cursor",
  "category": "signals",
  "icon": "near_me"
 },
 {
  "id": "wave",
  "label": "Onda decorativa",
  "category": "decor",
  "icon": "waves"
 }
]
export const allGraphicAssets=[...graphicAssets,...packStickerAssets]
export function graphicPreview(id,color){return packStickerPreview(id)||graphicCanvas(id,color,96).toDataURL('image/png')}
export async function graphicExportCanvas(id,color,size=512){return packStickerAssets.some(a=>a.id===id)?packStickerCanvas(id,size):graphicCanvas(id,color,size)}
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
export function findGraphicAssets(category='all',query=''){
 const q=normalize(query)
 return allGraphicAssets.filter(a=>(category==='all'||a.category===category)&&normalize(a.label+' '+a.id+' '+(graphicCategories.find(c=>c.id===a.category)?.label||'')).includes(q))
}
export function drawGraphicAsset(ctx,id,color='#ff681e'){
 if(!graphicAssets.some(a=>a.id===id))throw new Error('Recurso gráfico desconocido.')
 if(!/^#[0-9a-f]{6}$/i.test(color))throw new Error('Color inválido.')
 ctx.save()
 try{
  ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=25
  if(id==='arrow'){ctx.beginPath();ctx.moveTo(75,256);ctx.lineTo(426,256);ctx.lineTo(300,130);ctx.moveTo(426,256);ctx.lineTo(300,382);ctx.stroke()}
  else if(id==='circle'){ctx.beginPath();ctx.arc(256,256,188,0,Math.PI*2);ctx.stroke()}
  else if(id==='frame'){for(const [x,y,sx,sy] of [[55,55,1,1],[457,55,-1,1],[55,457,1,-1],[457,457,-1,-1]]){ctx.beginPath();ctx.moveTo(x+sx*120,y);ctx.lineTo(x,y);ctx.lineTo(x,y+sy*120);ctx.stroke()}}
  else if(id==='spark'){ctx.beginPath();ctx.moveTo(256,25);ctx.quadraticCurveTo(273,232,487,256);ctx.quadraticCurveTo(273,276,256,487);ctx.quadraticCurveTo(236,276,25,256);ctx.quadraticCurveTo(236,232,256,25);ctx.fill()}
  else if(id==='brand'){ctx.fillRect(52,180,408,150);ctx.fillStyle='#111116';ctx.font='bold 44px sans-serif';ctx.textAlign='center';ctx.fillText('NEXORA',256,245,370);ctx.font='24px sans-serif';ctx.fillText('STUDIO',256,287,370)}
  else if(id==='label'){ctx.fillRect(55,210,402,92);ctx.fillStyle='#111116';ctx.fillRect(69,225,374,62)}
  else if(id==='play'){ctx.beginPath();ctx.arc(256,256,195,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(215,155);ctx.lineTo(365,256);ctx.lineTo(215,357);ctx.closePath();ctx.fill()}
  else if(id==='star'){ctx.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?90:210,x=256+Math.cos(a)*r,y=256+Math.sin(a)*r;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)}ctx.closePath();ctx.fill()}
  else if(id==='check'){ctx.beginPath();ctx.arc(256,256,195,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(145,260);ctx.lineTo(225,340);ctx.lineTo(370,170);ctx.stroke()}
  else if(id==='pin'){ctx.beginPath();ctx.moveTo(256,465);ctx.bezierCurveTo(200,378,91,294,91,205);ctx.arc(256,205,165,Math.PI,0);ctx.bezierCurveTo(421,294,312,378,256,465);ctx.closePath();ctx.fill();ctx.globalCompositeOperation='destination-out';ctx.beginPath();ctx.arc(256,205,62,0,Math.PI*2);ctx.fill()}
  else if(id==='quote'){for(const x of [90,285]){ctx.fillRect(x,130,138,130);ctx.beginPath();ctx.moveTo(x+138,250);ctx.lineTo(x+30,390);ctx.lineTo(x+30,250);ctx.closePath();ctx.fill()}}
  else if(id==='badge'){ctx.beginPath();for(let i=0;i<24;i++){const a=i*Math.PI/12-Math.PI/2,r=i%2?172:205,x=256+Math.cos(a)*r,y=256+Math.sin(a)*r;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)}ctx.closePath();ctx.fill();ctx.globalCompositeOperation='destination-out';ctx.beginPath();ctx.moveTo(150,260);ctx.lineTo(225,335);ctx.lineTo(360,180);ctx.stroke()}

  else if(id==='heart'){ctx.beginPath();ctx.moveTo(256,440);ctx.bezierCurveTo(210,400,40,275,40,155);ctx.bezierCurveTo(40,45,183,25,256,125);ctx.bezierCurveTo(329,25,472,45,472,155);ctx.bezierCurveTo(472,275,302,400,256,440);ctx.fill()}
  else if(id==='lightning'){ctx.beginPath();ctx.moveTo(288,25);ctx.lineTo(90,285);ctx.lineTo(225,285);ctx.lineTo(190,487);ctx.lineTo(430,207);ctx.lineTo(285,207);ctx.closePath();ctx.fill()}
  else if(id==='focus'){ctx.beginPath();ctx.arc(256,256,140,0,Math.PI*2);ctx.stroke();for(const [x,y,u,v] of [[256,50,256,150],[256,362,256,462],[50,256,150,256],[362,256,462,256]]){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()}}
  else if(id==='film'){ctx.lineWidth=18;ctx.strokeRect(42,102,428,308);for(let x=65;x<450;x+=58){ctx.fillRect(x,113,28,28);ctx.fillRect(x,371,28,28)}}
  else if(id==='polaroid'){ctx.fillRect(64,48,384,416);ctx.globalCompositeOperation='destination-out';ctx.fillRect(90,76,332,306)}
  else if(id==='record'){ctx.lineWidth=16;ctx.strokeRect(45,172,422,168);ctx.beginPath();ctx.arc(120,256,28,0,Math.PI*2);ctx.fill();ctx.font='bold 92px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('REC',305,258,300)}
  else if(id==='chat'){ctx.beginPath();ctx.moveTo(62,100);ctx.lineTo(450,100);ctx.quadraticCurveTo(470,100,470,120);ctx.lineTo(470,310);ctx.quadraticCurveTo(470,330,450,330);ctx.lineTo(220,330);ctx.lineTo(112,425);ctx.lineTo(112,330);ctx.lineTo(62,330);ctx.quadraticCurveTo(42,330,42,310);ctx.lineTo(42,120);ctx.quadraticCurveTo(42,100,62,100);ctx.stroke();for(const x of [155,256,357]){ctx.beginPath();ctx.arc(x,215,15,0,Math.PI*2);ctx.fill()}}
  else if(id==='underline'){ctx.lineWidth=32;ctx.beginPath();ctx.moveTo(48,296);ctx.bezierCurveTo(170,244,320,240,464,270);ctx.stroke();ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(98,334);ctx.quadraticCurveTo(260,300,402,310);ctx.stroke()}
  else if(id==='ribbon'){ctx.beginPath();ctx.moveTo(40,160);ctx.lineTo(472,160);ctx.lineTo(410,256);ctx.lineTo(472,352);ctx.lineTo(40,352);ctx.lineTo(102,256);ctx.closePath();ctx.fill()}
  else if(id==='trophy'){ctx.lineWidth=24;ctx.beginPath();ctx.moveTo(142,80);ctx.lineTo(370,80);ctx.lineTo(370,210);ctx.quadraticCurveTo(370,330,256,330);ctx.quadraticCurveTo(142,330,142,210);ctx.closePath();ctx.stroke();ctx.beginPath();ctx.moveTo(142,110);ctx.lineTo(58,110);ctx.quadraticCurveTo(58,255,142,255);ctx.moveTo(370,110);ctx.lineTo(454,110);ctx.quadraticCurveTo(454,255,370,255);ctx.moveTo(256,330);ctx.lineTo(256,430);ctx.moveTo(155,430);ctx.lineTo(357,430);ctx.stroke()}
  else if(id==='cursor'){ctx.beginPath();ctx.moveTo(100,42);ctx.lineTo(422,300);ctx.lineTo(278,315);ctx.lineTo(225,462);ctx.closePath();ctx.fill()}
  else if(id==='wave'){ctx.lineWidth=26;ctx.beginPath();ctx.moveTo(35,256);ctx.bezierCurveTo(110,70,155,442,230,256);ctx.bezierCurveTo(305,70,350,442,475,256);ctx.stroke()}
 }finally{ctx.restore()}
}
export function graphicCanvas(id,color,size=512){
 if(!Number.isInteger(size)||size<32||size>512)throw new Error('Tamaño no válido.')
 const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('No se pudo preparar el gráfico.')
 ctx.scale(size/512,size/512);drawGraphicAsset(ctx,id,color)
 return canvas
}
