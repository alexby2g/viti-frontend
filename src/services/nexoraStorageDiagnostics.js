export function normalizeStorageProbe(raw){
 const d=raw?.data
 if(!d||typeof d.listo!=='boolean'||typeof d.privado?.ok!=='boolean'||typeof d.publico?.ok!=='boolean')return null
 return {
  allOk:d.listo,
  privateOk:d.privado.ok,
  privateDriver:typeof d.privado.driver==='string'?d.privado.driver:'unknown',
  privateMessage:typeof d.privado.message==='string'?d.privado.message:'Sin detalle del almacenamiento privado.',
  privateDiagnostic:typeof d.privado.diagnostico==='string'?d.privado.diagnostico:'',
  privateBucket:typeof d.configuracion?.private_bucket==='string'?d.configuracion.private_bucket:'',
  publicOk:d.publico.ok,
 }
}
