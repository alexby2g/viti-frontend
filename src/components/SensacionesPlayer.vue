<template>
  <div ref="frame" class="player" :class="{'native-mode':nativeControls,'is-full':fullscreen}" @keydown.left.stop @keydown.right.stop>
    <div class="video-stage">
      <video ref="video" :src="src" :poster="poster||undefined" :controls="nativeControls" playsinline preload="none" :aria-label="title" @loadedmetadata="sync" @durationchange="sync" @timeupdate="sync" @volumechange="sync" @ratechange="sync" @play="onPlay" @playing="onPlaying" @pause="onPause" @ended="onPause" @waiting="onWaiting" @canplay="onCanPlay" @seeking="onWaiting" @seeked="onCanPlay" @error="onError" @click="clickVideo"/>
      <div v-if="logo" class="mark"><img :src="logo" alt="Marca del estudio"/></div>
      <button v-if="!nativeControls&&!playing&&!failed" class="big-play" :aria-label="ended?'Volver a reproducir':'Reproducir '+title" @click="toggle"><q-icon :name="ended?'replay':'play_arrow'"/></button>
      <div v-if="buffering&&playing&&!failed&&!nativeControls" class="buffering" role="status" aria-label="Cargando video"><q-spinner color="white" size="36px"/></div>
    </div>
    <div v-if="failed||message" class="play-error" role="status"><span>{{message||'No se pudo reproducir el video. Comprueba la conexión o el formato.'}}</span><q-btn v-if="failed" flat dense no-caps label="Reintentar" @click="retry"/></div>
    <div class="toolbar">
      <div class="player-heading"><span class="player-title">{{title}}</span><button type="button" class="mode-toggle" :aria-pressed="nativeControls" @click="nativeControls=!nativeControls">{{nativeControls?'Usar controles del estudio':'Controles del navegador'}}</button></div>
      <template v-if="!nativeControls">
        <div class="seek-row"><input type="range" class="seek" min="0" :max="duration||1" step=".1" :value="current" :disabled="!duration||failed" :style="{'--progress':progress+'%'}" :aria-valuetext="formatTime(current)+' de '+formatTime(duration)" aria-label="Posición de reproducción" @input="seek(Number($event.target.value))"/><span class="time">{{formatTime(current)}} / {{duration?formatTime(duration):'--:--'}}</span></div>
        <div class="control-row">
          <q-btn dense flat round color="white" :icon="playing?'pause':ended?'replay':'play_arrow'" :aria-label="playing?'Pausar':'Reproducir'" :disable="failed" @click="toggle"/>
          <q-btn dense flat round color="white" icon="replay_10" aria-label="Retroceder diez segundos" :disable="!duration||failed" @click="seek(current-10)"/>
          <q-btn dense flat round color="white" icon="forward_10" aria-label="Adelantar diez segundos" :disable="!duration||failed" @click="seek(current+10)"/>
          <div class="volume-group"><q-btn dense flat round color="white" :icon="muted||volume===0?'volume_off':'volume_up'" :aria-label="muted||volume===0?'Activar sonido':'Silenciar'" @click="toggleMute"/><input type="range" class="volume" min="0" max="1" step=".05" :value="muted?0:volume" aria-label="Volumen" :aria-valuetext="Math.round((muted?0:volume)*100)+' por ciento'" @input="changeVolume(Number($event.target.value))"/></div>
          <div class="spacer"/>
          <div ref="settingsPanel" class="quality-control" @keydown.esc.stop.prevent="closeSettings">
            <q-btn ref="settingsButton" dense flat round color="white" icon="settings" aria-label="Configuración de calidad y velocidad" :aria-expanded="settingsOpen" :disable="changingQuality" @click="settingsOpen=!settingsOpen"/>
            <q-list v-if="settingsOpen" dark dense class="quality-menu" aria-label="Calidad y velocidad de reproducción">
              <q-item-label header>Calidad · {{qualityText}}</q-item-label>
              <q-item clickable :active="selectedQuality==='original'" @click="changeQuality('original')"><q-item-section>Original {{selectedQuality==='original'&&actualHeight?playbackQualityLabel(actualHeight):''}}</q-item-section><q-item-section side><q-icon v-if="selectedQuality==='original'" name="check"/></q-item-section></q-item>
              <q-item v-for="h in availableQualities.slice().reverse()" :key="h" clickable :active="selectedQuality===h" @click="changeQuality(h)"><q-item-section>{{playbackQualityLabel(h)}}</q-item-section><q-item-section side><q-icon v-if="selectedQuality===h" name="check"/></q-item-section></q-item>
              <q-item-label v-if="!availableQualities.length" caption class="quality-note">Este video solo tiene su archivo original. No hay otras calidades disponibles.</q-item-label>
              <q-separator dark/><q-item-label header>Velocidad</q-item-label>
              <q-item v-for="speed in rates" :key="'rate'+speed" clickable :active="rate===speed" @click="changeRate(speed)"><q-item-section>{{speed}}×</q-item-section><q-item-section side><q-icon v-if="rate===speed" name="check"/></q-item-section></q-item>
            </q-list>
          </div>
          <label class="rate-label"><span class="sr-only">Velocidad de reproducción</span><select :value="rate" @change="changeRate(Number($event.target.value))"><option v-for="speed in rates" :key="speed" :value="speed">{{speed}}×</option></select></label>
          <q-btn dense flat round color="white" :icon="fullscreen?'fullscreen_exit':'fullscreen'" :aria-label="fullscreen?'Salir de pantalla completa':'Pantalla completa'" @click="full"/>
        </div>
      </template>
      <div v-else class="native-row"><q-btn dense flat no-caps color="white" :icon="fullscreen?'fullscreen_exit':'fullscreen'" :label="fullscreen?'Salir de pantalla completa':'Pantalla completa'" @click="full"/></div>
    </div>
  </div>
</template>
<script setup>
import {ref,computed,watch,onMounted,onBeforeUnmount} from 'vue'
import {playbackQualities,playbackSource,playbackQualityLabel,capturePlaybackState,resumePlaybackState,loadPlaybackSource} from '../services/nexoraPlaybackQuality.js'
const props=defineProps({src:{type:String,required:true},title:{type:String,default:'Nexora Studio'},logo:String,poster:String,qualities:{type:Array,default:()=>[]}})
const video=ref(null),frame=ref(null),playing=ref(false),failed=ref(false),ended=ref(false),buffering=ref(false),message=ref(''),nativeControls=ref(false),fullscreen=ref(false)
const duration=ref(0),current=ref(0),muted=ref(false),volume=ref(1),rate=ref(1)
const rates=[.5,.75,1,1.25,1.5,2]
const selectedQuality=ref('original'),actualHeight=ref(0),changingQuality=ref(false),settingsOpen=ref(false),settingsPanel=ref(null),settingsButton=ref(null)
function closeSettings(){settingsOpen.value=false;settingsButton.value?.$el?.focus?.()}
function closeOutside(event){if(settingsOpen.value&&!settingsPanel.value?.contains(event.target))settingsOpen.value=false}
const availableQualities=computed(()=>playbackQualities(props.qualities))
const qualityText=computed(()=>selectedQuality.value==='original'?(actualHeight.value?playbackQualityLabel(actualHeight.value)+' · Original':'Original'):playbackQualityLabel(selectedQuality.value))
let qualityController=null
async function changeQuality(value){
 settingsOpen.value=false
 if(changingQuality.value||value===selectedQuality.value||!video.value)return
 const v=video.value,state=capturePlaybackState(v),previous=selectedQuality.value,rev=++revision
 let src
 try{src=playbackSource(props.src,value,availableQualities.value)}catch(e){message.value=e.message;return}
 const controller=new AbortController();qualityController=controller;changingQuality.value=true;message.value=''
 try{
  await loadPlaybackSource(v,src,controller.signal)
  if(disposed||rev!==revision)return
  await resumePlaybackState(v,state,controller.signal);if(disposed||rev!==revision)return;selectedQuality.value=value;sync()
 }catch(e){
  if(disposed||rev!==revision)return
  try{await loadPlaybackSource(v,playbackSource(props.src,previous,availableQualities.value),controller.signal);if(disposed||rev!==revision)return;await resumePlaybackState(v,state,controller.signal);if(disposed||rev!==revision)return;selectedQuality.value=previous;failed.value=false;message.value='No se pudo cambiar de calidad. Se recuperó la anterior.'}
  catch{if(!disposed&&rev===revision){failed.value=true;message.value='No se pudo recuperar la reproducción. Vuelve a intentarlo.'}}
 }finally{if(rev===revision){changingQuality.value=false;qualityController=null;sync()}}
}
const progress=computed(()=>duration.value?Math.min(100,Math.max(0,current.value/duration.value*100)):0)
let disposed=false,revision=0,lastVolume=1
function formatTime(value){const n=Math.max(0,Math.floor(Number.isFinite(value)?value:0)),s=String(n%60).padStart(2,'0'),m=String(Math.floor(n/60)%60).padStart(2,'0');return n>=3600?Math.floor(n/3600)+':'+m+':'+s:Math.floor(n/60)+':'+s}
function sync(){const v=video.value;if(!v)return;actualHeight.value=v.videoHeight||0;duration.value=Number.isFinite(v.duration)&&v.duration>0?v.duration:0;current.value=Number.isFinite(v.currentTime)?v.currentTime:0;muted.value=v.muted;volume.value=v.volume;rate.value=v.playbackRate;ended.value=v.ended;if(v.volume>0)lastVolume=v.volume}
function onPlay(){playing.value=true;ended.value=false;message.value='';sync()}
function onPlaying(){playing.value=true;buffering.value=false;failed.value=false;message.value='';sync()}
function onPause(){playing.value=false;buffering.value=false;sync()}
function onWaiting(){buffering.value=true}
function onCanPlay(){buffering.value=false;sync()}
function onError(){failed.value=true;playing.value=false;buffering.value=false;message.value='No se pudo reproducir el video. Comprueba la conexión o el formato.'}
async function toggle(){const v=video.value;if(!v||failed.value||changingQuality.value)return;const rev=revision;try{message.value='';if(v.paused||v.ended){if(v.ended)v.currentTime=0;await v.play()}else v.pause()}catch{if(!disposed&&revision===rev){message.value='El navegador no pudo iniciar la reproducción. Prueba los controles del navegador.'}}}
function clickVideo(){if(!nativeControls.value)toggle()}
function seek(time){const v=video.value;if(changingQuality.value||!v||!duration.value||!Number.isFinite(time))return;try{v.currentTime=Math.max(0,Math.min(duration.value,time));sync()}catch{message.value='No se pudo cambiar la posición del video.'}}
function changeVolume(value){const v=video.value;if(!v||!Number.isFinite(value))return;try{v.volume=Math.max(0,Math.min(1,value));v.muted=false;sync()}catch{message.value='Ajusta el volumen con los controles del dispositivo.'}}
function toggleMute(){const v=video.value;if(!v)return;if(v.muted||v.volume===0){if(v.volume===0)changeVolume(lastVolume||1);v.muted=false}else v.muted=true;sync()}
function changeRate(value){settingsOpen.value=false;const v=video.value;if(!v||!rates.includes(value))return;try{v.playbackRate=value;sync()}catch{message.value='Esta velocidad no está disponible en el navegador.'}}
function retry(){const v=video.value;if(!v)return;failed.value=false;message.value='';v.load();toggle()}
function syncFullscreen(){fullscreen.value=document.fullscreenElement===frame.value||Boolean(video.value?.webkitDisplayingFullscreen)}
async function full(){const v=video.value,f=frame.value;if(!v||!f)return;try{if(document.fullscreenElement===f)await document.exitFullscreen();else if(v.webkitDisplayingFullscreen&&v.webkitExitFullscreen)v.webkitExitFullscreen();else if(f.requestFullscreen&&!document.fullscreenElement)await f.requestFullscreen();else if(v.webkitEnterFullscreen)v.webkitEnterFullscreen();else message.value='La pantalla completa no está disponible en este navegador.'}catch{message.value='No se pudo activar la pantalla completa. Usa los controles del navegador.'}finally{syncFullscreen()}}
watch(()=>props.src,()=>{settingsOpen.value=false;qualityController?.abort();qualityController=null;changingQuality.value=false;selectedQuality.value='original';actualHeight.value=0;++revision;duration.value=0;current.value=0;playing.value=false;failed.value=false;ended.value=false;buffering.value=false;message.value=''})
onMounted(()=>{document.addEventListener('pointerdown',closeOutside);document.addEventListener('fullscreenchange',syncFullscreen);video.value?.addEventListener('webkitbeginfullscreen',syncFullscreen);video.value?.addEventListener('webkitendfullscreen',syncFullscreen);sync()})
onBeforeUnmount(()=>{document.removeEventListener('pointerdown',closeOutside);disposed=true;qualityController?.abort();++revision;document.removeEventListener('fullscreenchange',syncFullscreen);const v=video.value;v?.removeEventListener('webkitbeginfullscreen',syncFullscreen);v?.removeEventListener('webkitendfullscreen',syncFullscreen);v?.pause();if(document.fullscreenElement===frame.value)document.exitFullscreen().catch(()=>{})})
</script>
<style scoped>
.player{position:relative;background:#09090b;color:#fff;overflow:hidden;border-radius:12px;display:flex;flex-direction:column;min-width:0}.video-stage{position:relative;display:grid;place-items:center;min-height:0;background:#000}.player video{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#000}.mark{position:absolute;top:12px;right:12px;pointer-events:none}.mark img{max-width:100px;max-height:42px;object-fit:contain;opacity:.75}.big-play{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);display:grid;place-items:center;width:68px;height:68px;border:1px solid #ffffff70;border-radius:50%;background:#101014c9;color:white;font-size:38px;cursor:pointer;box-shadow:0 8px 24px #0005}.big-play:hover{background:#ff681e}.buffering{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);pointer-events:none}.toolbar{display:grid;gap:8px;padding:10px 13px;background:#16161b;flex-shrink:0}.player-heading{display:flex;justify-content:space-between;gap:10px;align-items:center;min-width:0}.player-title{font-size:12px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mode-toggle{border:0;background:transparent;color:#c0c0c8;cursor:pointer;font-size:10px;white-space:nowrap;text-decoration:underline;text-underline-offset:3px;padding:5px 0}.seek-row{display:flex;align-items:center;gap:12px}.seek{width:100%;min-width:0;accent-color:#ff985c;cursor:pointer}.seek:disabled{opacity:.45;cursor:default}.time{font-size:11px;font-variant-numeric:tabular-nums;color:#c5c5ce;white-space:nowrap}.control-row{display:flex;align-items:center;gap:4px;min-width:0}.volume-group{display:flex;align-items:center;gap:2px}.volume{width:62px;accent-color:#ff985c}.spacer{flex:1}.rate-label select{background:#27272f;color:#fff;border:1px solid #ffffff20;border-radius:5px;padding:5px;font-size:12px}.native-row{display:flex;justify-content:flex-end}.player:fullscreen{border-radius:0;height:100%;width:100%;background:#000;justify-content:center}.player:fullscreen .video-stage{flex:1;min-height:0}.player:fullscreen video{height:100%;max-height:100%!important;aspect-ratio:auto}.play-error{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;color:#ffd1aa;background:#38231c;font-size:12px}.big-play:focus-visible,.mode-toggle:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #ff985c;outline-offset:3px}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@media(max-width:480px){.toolbar{padding:8px;gap:5px}.big-play{width:50px;height:50px;font-size:30px}.control-row{gap:0;flex-wrap:wrap}.control-row .q-btn{min-width:30px;min-height:30px;padding:3px}.volume{width:42px}.time{font-size:10px}.seek-row{gap:5px}.mode-toggle{font-size:9px}.mark img{max-width:68px;max-height:30px}.rate-label select{padding:4px 2px}}
.toolbar{position:relative}.quality-control{display:flex;align-items:center}.quality-menu{position:absolute;right:12px;bottom:calc(100% - 4px);z-index:20;min-width:210px;width:min(270px,calc(100% - 24px));max-height: min(45vh,320px);overflow-y:auto;background:#24242a;border:1px solid #ffffff26;border-radius:8px;box-shadow:0 6px 18px #0008;color:white}.player:fullscreen .quality-menu{max-height:65vh}.quality-note{padding:8px 16px;white-space:normal;line-height:1.4;color:#d1d1d1}
</style>
