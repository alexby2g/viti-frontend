<template>
<header class="sd-header nexora-comic">
  <router-link to="/" class="sd-logo" aria-label="Nexora Studio, inicio"><img :src="logo||'/nexora-logo.svg'" alt="Nexora Studio" @error="logo=''"/></router-link>
  <nav class="sd-desktop-nav" aria-label="Navegación del portafolio"><router-link v-for="n in nav.slice(1,5)" :key="n.to" :to="n.to" exact>{{n.label}}</router-link></nav>
  <div class="sd-actions"><NexoraInstallButton v-if="!offline" compact/><q-btn v-if="!offline" flat no-caps icon="work_outline" label="Portal de clientes" aria-label="Portal de clientes" to="/nexora/mi-cuenta" class="account-link"/>
    <q-btn flat no-caps :icon="menuOpen?'close':'menu'" label="Menú" aria-label="Abrir navegación" :aria-expanded="menuOpen"><q-menu v-model="menuOpen" anchor="bottom right" self="top right" :offset="[0,12]" class="sd-menu" dark><q-list dark style="min-width:245px;padding:8px"><q-item-label header>EXPLORAR NEXORA</q-item-label><q-item v-for="n in nav" :key="n.to" clickable :to="n.to" exact v-close-popup><q-item-section avatar><q-icon :name="n.icon" color="deep-orange-4"/></q-item-section><q-item-section>{{n.label}}</q-item-section></q-item><template v-if="!offline"><q-separator dark spaced/><q-item-label header>ACCESO PRIVADO</q-item-label><q-item clickable to="/nexora/mi-cuenta" v-close-popup><q-item-section avatar><q-icon name="work_outline" color="deep-orange-4"/></q-item-section><q-item-section>Portal de clientes<q-item-label caption>Solicitudes, archivos y mensajes</q-item-label></q-item-section></q-item><q-item clickable to="/sensaciones/studio" v-close-popup><q-item-section avatar><q-icon name="lock" color="deep-orange-4"/></q-item-section><q-item-section>Nexora Creative Studio<q-item-label caption>Administración y editor</q-item-label></q-item-section></q-item><q-item clickable to="/login" v-close-popup><q-item-section avatar><q-icon name="account_circle"/></q-item-section><q-item-section>Acceso interno Viti</q-item-section></q-item></template></q-list></q-menu></q-btn>
  </div>
</header>
</template>
<script setup>
import {ref,onMounted} from 'vue'
import NexoraInstallButton from './NexoraInstallButton.vue'
import {api} from '../boot/axios'
import {mediaUrl} from '../services/sensacionesMedia'
import {isNexora} from '../services/nexoraBrand'
const offline=import.meta.env.VITE_SENSACIONES_OFFLINE_PREVIEW==='1'
const logo=ref(''),menuOpen=ref(false)
const nav=[{label:'Inicio',to:'/',icon:'home'},{label:'Galería fotográfica',to:'/sensaciones/fotografias',icon:'photo_library'},{label:'Proyectos y álbumes',to:'/sensaciones/portafolio',icon:'collections_bookmark'},{label:'Antes y después',to:'/sensaciones/antes-despues',icon:'compare'},{label:'Servicios profesionales',to:'/sensaciones/servicios',icon:'camera_alt'},{label:'Nexora Community',to:'/sensaciones/comunidad',icon:'groups'}]
onMounted(async()=>{if(!offline){try{const {data}=await api.get('/sensaciones/settings');logo.value=isNexora(data?.brand)?mediaUrl(data.logo_url)||'':''}catch{/* recurso de marca incorporado */}}})
</script>
<style scoped>
.sd-header{min-height:76px;padding:12px clamp(16px,5vw,76px);display:flex;align-items:center;gap:18px;justify-content:space-between;background:#101014;color:#fff;border-bottom:1px solid #ffffff12;position:sticky;top:0;z-index:30}.sd-logo{margin-right:auto;display:block}.sd-logo img{display:block;width:clamp(145px,16vw,220px);height:auto;max-height:62px;object-fit:contain}.sd-actions{display:flex;align-items:center}.sd-actions .q-btn{border-radius:8px;font-size:13px;color:#f5f4f2}.sd-logo:focus-visible,.sd-actions .q-btn:focus-visible{outline:2px solid #ff985c;outline-offset:3px}@media(max-width:430px){.sd-header{min-height:60px;gap:8px;padding:10px 15px}.sd-logo img{width:136px}}

.sd-header{gap:clamp(12px,2vw,28px);padding:12px clamp(16px,3.5vw,58px);background:#111217}.sd-desktop-nav{display:none}.sd-actions{gap:6px;flex-shrink:0}.sd-actions .q-btn{min-height:44px}.sd-logo img{width:clamp(138px,15vw,190px)}.sd-desktop-nav a{color:#d1d1d6;text-decoration:none;font-size:13px;white-space:nowrap;padding:10px 8px;border-radius:7px}.sd-desktop-nav a:hover,.sd-desktop-nav .q-router-link--exact-active{color:#ffc3a1;background:#ffb18712}.sd-desktop-nav a:focus-visible{outline:2px solid #ffb187;outline-offset:2px}
@media(min-width:1180px){.sd-desktop-nav{display:flex;align-items:center;gap:5px}}
@media(max-width:600px){.sd-header{padding:8px 12px;gap:5px;min-height:64px}.sd-actions{gap:0}.sd-actions .q-btn{padding-inline:7px;font-size:12px}.sd-actions .account-link :deep(.q-btn__content span.block){display:none}.sd-actions .account-link{min-width:44px}.sd-logo{min-width:0}.sd-logo img{max-width:42vw}}
</style>
<style>.sd-menu{background:#1c1c22!important;border:1px solid #ffffff20;border-radius:12px!important}.sd-menu .q-item{border-radius:7px}.sd-menu .q-router-link--exact-active{background:#ff681e18;color:#ffb28b}.sd-menu .q-item__label--header{font-size:10px;letter-spacing:.12em;color:#a9a9b2}</style>
