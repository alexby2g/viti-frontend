import { boot } from 'quasar/wrappers'
import { initNexoraInstall } from '../services/nexoraInstall'

export default boot(() => {
  initNexoraInstall()
  if (!('serviceWorker' in navigator)) return

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  }, { once: true })
})
