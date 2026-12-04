// Official public YouTube Data API only. No extraction of audiovisual streams.
const base='https://www.googleapis.com/youtube/v3/'
export function youtubeId(raw){
 const value=String(raw??'').trim()
 if(/^[A-Za-z0-9_-]{11}$/.test(value))return value
 try{
  const u=new URL(value)
  if(u.protocol!=='https:'||u.username||u.password||u.port)return null
  let id
  if(u.hostname==='youtu.be')id=u.pathname.split('/')[1]
  else if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(u.hostname)){
   if(u.pathname==='/watch')id=u.searchParams.get('v')
   else if(/^\/(shorts|embed|live)\//.test(u.pathname))id=u.pathname.split('/')[2]
  }
  return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:null
 }catch{return null}
}
export function youtubeWatch(id){if(!youtubeId(id)||id!==youtubeId(id))throw Error('Video inválido.');return 'https://www.youtube.com/watch?v='+id}
export function youtubeEmbed(id){if(!youtubeId(id)||id!==youtubeId(id))throw Error('Video inválido.');return 'https://www.youtube-nocookie.com/embed/'+id+'?rel=0'}
export function youtubeKeyValid(key){return /^[A-Za-z0-9_-]{20,128}$/.test(String(key||'').trim())}
function thumb(raw,id){
 try{const u=new URL(raw);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['i.ytimg.com','i9.ytimg.com','img.youtube.com'].includes(u.hostname))return u.href}catch{/* fallback official thumbnail */}
 return 'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'
}
function title(value){
 return String(value||'').replace(/&(?:amp|quot|lt|gt|apos|#39);/g,x=>({'&amp;':'&','&quot;':'"','&lt;':'<','&gt;':'>','&apos;':"'",'&#39;':"'"})[x]).slice(0,250)
}
export function youtubeDuration(value){
 const match=/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value||'')
 if(!match)return null
 const seconds=Number(match[1]||0)*3600+Number(match[2]||0)*60+Number(match[3]||0)
 return Number.isFinite(seconds)&&seconds>0?seconds:null
}
export function youtubeSearchUrl(query,key,pageToken){
 const q=String(query||'').trim()
 if(!q||q.length>200||!youtubeKeyValid(key))throw Error('Escribe una búsqueda y configura una clave de API válida.')
 const p=new URLSearchParams({part:'snippet',type:'video',q,maxResults:'20',safeSearch:'moderate',videoEmbeddable:'true',key:key.trim()})
 if(pageToken){if(typeof pageToken!=='string'||pageToken.length>512)throw Error('Página inválida.');p.set('pageToken',pageToken)}
 return base+'search?'+p
}
export function parseYouTubeResults(raw){
 if(!Array.isArray(raw?.items))throw Error('Respuesta de YouTube inválida.')
 const items=[]
 for(const item of raw.items){
  const id=item.id?.videoId,s=item.snippet
  if(!/^[A-Za-z0-9_-]{11}$/.test(id||'')||!s)continue
  items.push({id,title:title(s.title),channel:title(s.channelTitle),thumbnail:thumb(s.thumbnails?.medium?.url||s.thumbnails?.default?.url,id),duration:null})
 }
 return {items,next:typeof raw.nextPageToken==='string'&&raw.nextPageToken.length<=512?raw.nextPageToken:null}
}
async function api(url,signal){
 let response
 try{response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'strict-origin-when-cross-origin',redirect:'error'})}
 catch(e){if(signal?.aborted)throw e;throw Error('No se pudo conectar con Google. Revisa tu conexión.')}
 if(!response.ok){
  if(response.status===403||response.status===429)throw Error('YouTube rechazó la solicitud: revisa la cuota, las restricciones de la clave y que YouTube Data API v3 esté habilitada.')
  if(response.status===400||response.status===401)throw Error('Google rechazó la clave o la consulta. Revisa su configuración.')
  throw Error('YouTube no está disponible temporalmente.')
 }
 return response.json()
}
export async function searchYouTube(query,key,{pageToken,signal}={}){
 const result=parseYouTubeResults(await api(youtubeSearchUrl(query,key,pageToken),signal))
 if(result.items.length){
  const p=new URLSearchParams({part:'contentDetails,status',id:result.items.map(x=>x.id).join(','),key:key.trim()})
  try{
   const data=await api(base+'videos?'+p,signal)
   const details=new Map((data.items||[]).map(v=>[v.id,v]))
   result.items=result.items.filter(x=>details.get(x.id)?.status?.embeddable!==false).map(x=>({...x,duration:youtubeDuration(details.get(x.id)?.contentDetails?.duration)}))
  }catch(e){if(signal?.aborted)throw e;/* search results remain usable if optional detail lookup fails */}
 }
 return result
}
export function googleMediaSearch(query,kind='videos'){
 const q=String(query||'').trim()
 if(!q)return 'https://www.google.com/'
 const p=new URLSearchParams({q})
 if(kind==='videos')p.set('tbm','vid')
 else if(kind==='images')p.set('tbm','isch')
 return 'https://www.google.com/search?'+p
}
