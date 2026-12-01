const SMALL_UPLOAD_BYTES = 3 * 1024 * 1024
const accepted = new Set(['image/jpeg','image/png','image/webp','video/mp4','video/webm'])

export function uploadLimit(file, overview) {
  if (!file || !accepted.has(file.type) || !overview?.uploads_available) return 0
  const configured = file.type.startsWith('image/') ? overview.max_photo_bytes : overview.max_video_bytes
  if (!Number.isSafeInteger(configured) || configured <= 0) return 0
  return overview.direct_uploads ? configured : Math.min(configured, SMALL_UPLOAD_BYTES)
}
export function validateUpload(file, overview) {
  if (!file) return 'Selecciona un archivo.'
  if (!accepted.has(file.type)) return 'Formato no admitido. Usa JPG, PNG, WebP, MP4 o WebM.'
  if (!Number.isSafeInteger(file.size) || file.size <= 0) return 'El archivo está vacío o no es válido.'
  const max = uploadLimit(file, overview)
  if (!max) return 'Carga no disponible. Comprueba el estado del estudio.'
  if (file.size > max) {
    const limit = (max / 1048576).toFixed(1) + ' MiB'
    if (!overview.direct_uploads) return 'El límite actual es ' + limit + '. Para subir archivos más grandes, el servidor necesita almacenamiento privado R2 y cargas directas habilitadas.'
    return 'El archivo supera el límite configurado de ' + limit + '.'
  }
  return ''
}
export function uploadFraction(event) {
  const total = Number(event?.total), loaded = Number(event?.loaded)
  return Number.isFinite(total) && total > 0 && Number.isFinite(loaded) ? Math.max(0, Math.min(1, loaded / total)) : null
}
export function requiresDirectUpload(file) {
  return file.size > SMALL_UPLOAD_BYTES
}

export const BATCH_LIMIT=20
export function batchFileTitle(name){
  const title=typeof name==='string'?name.replace(/\.[^.]+$/,'').trim():''
  return (title||'Producción audiovisual').slice(0,150)
}
export function batchCollectionPayload(rows,title){
  const saved=rows.filter(row=>row.status==='saved'&&Number.isSafeInteger(row.mediaId)&&row.mediaId>0)
  const ids=[...new Set(saved.map(row=>row.mediaId))]
  const name=typeof title==='string'?title.trim().slice(0,150):''
  if(!ids.length||ids.length>40||!name)return null
  const photos=saved.filter(row=>row.file?.type?.startsWith('image/'))
  return {kind:photos.length===saved.length?'album':'project',title:name,description:'',media_ids:ids,cover_id:photos[0]?.mediaId??null,published:false}
}
