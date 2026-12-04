import {commonsQuery,parseCommonsResults,openverseQuery,parseOpenverseResults} from '../src/services/nexoraMediaFinder.js'
const origin='https://viti-frontend.vercel.app'
const checks=[
 {name:'Wikimedia Commons',url:commonsQuery('ocean','video',0),parse:raw=>parseCommonsResults(raw,'video')},
 {name:'Openverse',url:openverseQuery('rain',1),parse:parseOpenverseResults}
]
let failed=0
for(const check of checks){
 try{
  const response=await fetch(check.url,{headers:{Origin:origin,'User-Agent':'Nexora-Media-Finder-QA/1.0 (public catalog test; GitHub Actions)'},signal:AbortSignal.timeout(25000)})
  if(!response.ok)throw Error('HTTP '+response.status)
  const cors=response.headers.get('access-control-allow-origin')
  if(cors!=='*'&&cors!==origin)throw Error('Catalog does not advertise CORS for Nexora')
  const page=check.parse(await response.json())
  if(!page.items.length)throw Error('No compatible licensed results returned for test query')
  console.log(check.name+': '+page.items.length+' compatible results; catalog CORS OK')
  const media=page.items[0]
  const file=await fetch(media.url,{headers:{Origin:origin,Range:'bytes=0-1023','User-Agent':'Nexora-Media-Finder-QA/1.0'},redirect:'error',signal:AbortSignal.timeout(15000)})
  const mime=file.headers.get('content-type')||'',allowed=file.headers.get('access-control-allow-origin')
  await file.body?.cancel()
  console.log(check.name+' first media: HTTP '+file.status+'; MIME '+mime+'; direct CORS '+(allowed==='*'||allowed===origin?'yes':'not confirmed'))
 }catch(e){failed++;console.error(check.name+': '+e.message)}
}
if(failed)process.exitCode=1
