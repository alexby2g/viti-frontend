export function formatMiB(bytes){
  if(typeof bytes!=='number'||!Number.isFinite(bytes)||bytes<0)return 'No disponible'
  return (bytes/1048576).toLocaleString('es-BO',{maximumFractionDigits:2})+' MiB'
}
export function quotaFraction(used,reserved,limit){
  if(![used,reserved,limit].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0)||limit===0)return null
  return (used+reserved)/limit
}
