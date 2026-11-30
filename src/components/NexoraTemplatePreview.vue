<template>
 <section class="demo-preview">
  <div class="demo-head"><div><strong>Demostración · {{preset?.name}}</strong><small>4 escenas · 14 s · vertical · sin audio</small></div><q-icon name="movie_filter" color="deep-orange" size="24px"/></div>
  <div class="demo-screen"><canvas ref="canvas" width="270" height="480" aria-label="Demostración animada de la plantilla"/><q-btn v-if="!playing" class="demo-play" round unelevated color="deep-orange" icon="play_arrow" aria-label="Reproducir demostración" :disable="disabled||!ready" @click="play"/></div>
  <div class="demo-controls"><q-btn flat dense round :icon="playing?'pause':'play_arrow'" :aria-label="playing?'Pausar':'Reproducir'" :disable="disabled||!ready" @click="playing?pause():play()"/><q-slider dark color="deep-orange" :model-value="time" :min="0" :max="demoDuration" :step=".05" :disable="disabled||!ready" aria-label="Posición de demostración" @update:model-value="seek"/><small>{{time.toFixed(1)}} / 14 s</small></div>
  <div class="demo-scenes"><button v-for="i in 4" :key="i" type="button" :disabled="disabled||!ready" :class="{chosen:scene.index===i-1}" @click="seek((i-1)*demoSceneSeconds)">Escena {{i}}</button></div>
  <q-btn outline color="deep-orange" icon="add_photo_alternate" no-caps label="Usar medios de ejemplo" :disable="disabled" @click="pause();emit('samples')"/>
  <p class="demo-note">Ilustraciones originales reproducidas con el mismo compositor y los mismos movimientos de la plantilla. Puedes usar estas cuatro fotos o sustituirlas por tus propios medios. El resultado con videos reales dependerá de su contenido.</p>
  <p v-if="notice" role="status" class="demo-note">{{notice}}</p>
 </section>
</template>
<script setup>
import {ref,computed,watch,onMounted,onBeforeUnmount,nextTick} from 'vue'
import {slotTemplates,slotTemplateClips} from '../services/sensacionesProject'
import {drawComposition} from '../services/sensacionesComposition'
import {demoCanvas,demoSceneAt,demoDuration,demoSceneSeconds} from '../services/nexoraTemplateDemo'
const props=defineProps({templateId:{type:String,required:true},title:{type:String,default:''},disabled:Boolean,active:{type:Boolean,default:true}})
const emit=defineEmits(['samples','play'])
const canvas=ref(null),playing=ref(false),ready=ref(false),time=ref(0),notice=ref('')
const preset=computed(()=>slotTemplates.find(p=>p.id===props.templateId)),scene=computed(()=>demoSceneAt(time.value))
let frames=[],clips=[],raf=0,started=0,lastDraw=0
function draw(){
 if(!ready.value||!canvas.value)return
 const {index,local}=scene.value
 drawComposition(canvas.value.getContext('2d',{alpha:false}),frames[index],clips[index].look,null,0,local,demoSceneSeconds)
}
function prepare(){
 pause();ready.value=false;notice.value='';time.value=0
 try{
  frames=Array.from({length:4},(_,i)=>demoCanvas(props.templateId,i,270))
  let n=0
  const assets=frames.map((_,i)=>({file:{name:'demo-'+i+'.png',type:'image/png',size:1},duration:10}))
  clips=slotTemplateClips(props.templateId,assets,()=> 'demo-'+(++n),props.title)
  ready.value=true;draw()
 }catch(e){notice.value=e.message||'No se pudo preparar la demostración.'}
}
function pause(){playing.value=false;cancelAnimationFrame(raf);raf=0}
function tick(now){
 if(!playing.value)return
 time.value=Math.min(demoDuration,(now-started)/1000)
 if(now-lastDraw>=40||time.value===demoDuration){draw();lastDraw=now}
 if(time.value>=demoDuration){pause();return}
 raf=requestAnimationFrame(tick)
}
function play(){if(props.disabled||!props.active||!ready.value||playing.value)return;emit('play');if(time.value>=demoDuration)time.value=0;playing.value=true;started=performance.now()-time.value*1000;lastDraw=0;raf=requestAnimationFrame(tick)}
function seek(value){pause();time.value=Math.max(0,Math.min(demoDuration,Number(value)||0));draw()}
function visibility(){if(document.hidden)pause()}
watch([()=>props.templateId,()=>props.title],()=>nextTick(prepare))
watch([()=>props.disabled,()=>props.active],()=>{if(props.disabled||!props.active)pause()})
onMounted(()=>{prepare();document.addEventListener('visibilitychange',visibility)})
onBeforeUnmount(()=>{pause();document.removeEventListener('visibilitychange',visibility);frames=[];clips=[]})
defineExpose({pause})
</script>
<style scoped>
.demo-preview{display:grid;gap:9px;padding:10px;border:1px solid #ffffff25;border-radius:10px;background:#1c1d25}.demo-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.demo-head>div{display:grid;gap:3px}.demo-head strong{font-size:13px}.demo-head small,.demo-note,.demo-controls small{font-size:10px;color:#d0d0d8}.demo-screen{position:relative;display:grid;place-items:center;background:#0b0b10;border-radius:8px;overflow:hidden}.demo-screen canvas{display:block;width:min(100%,180px);height:auto;aspect-ratio:9/16}.demo-play{position:absolute;inset:auto;box-shadow:0 2px 15px #0008}.demo-controls{display:flex;align-items:center;gap:8px}.demo-controls .q-slider{flex:1;min-width:0}.demo-scenes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}.demo-scenes button{color:#ddd;background:#292a33;border:1px solid #ffffff20;border-radius:5px;font-size:9px;padding:6px 1px;cursor:pointer}.demo-scenes button.chosen{border-color:#ff985c;color:#ffb38b}.demo-note{line-height:1.5;margin:0}
</style>
