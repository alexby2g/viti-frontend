<template>
  <q-btn v-if="!installed" flat dense no-caps icon="install_mobile" :label="compact?undefined:'Instalar Nexora'" aria-label="Instalar Nexora" @click="open">
    <q-tooltip>Instalar Nexora</q-tooltip>
  </q-btn>
  <q-dialog v-model="help">
    <q-card dark class="install-card">
      <q-card-section><h3>Instala Nexora Studio</h3><p>Abre Nexora como una aplicación independiente, sin cambiar tu cuenta ni tus archivos.</p></q-card-section>
      <q-card-section><p><strong>Android y computadora:</strong> abre el menú de Chrome o Edge y busca Instalar aplicación o Añadir a pantalla de inicio.</p><p><strong>iPhone y iPad:</strong> abre Nexora en Safari, pulsa Compartir y selecciona Añadir a pantalla de inicio.</p><p>La opción depende del navegador. Necesitas conexión para iniciar sesión y acceder a la biblioteca.</p></q-card-section>
      <q-card-actions align="right"><q-btn flat label="Entendido" v-close-popup/></q-card-actions>
    </q-card>
  </q-dialog>
</template>
<script setup>
import {ref} from 'vue'
import {useNexoraInstall} from '../services/nexoraInstall'
defineProps({compact:Boolean})
const {installed,promptEvent,install}=useNexoraInstall()
const help=ref(false)
async function open(){if(promptEvent.value){await install();return}help.value=true}
</script>
<style scoped>
.install-card{width:min(92vw,460px);background:#1b1c22;color:#f5f4f2;border-radius:14px}.install-card h3{font-size:20px;margin:0 0 10px}.install-card p{font-size:13px;line-height:1.6;color:#d1d1da}.q-btn{min-height:44px}
</style>
