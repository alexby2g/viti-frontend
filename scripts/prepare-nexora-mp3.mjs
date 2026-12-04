import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

// Copy the pinned, unmodified library and an independent worker adapter.
// The browser loads these separate files; neither is linked into the application bundle.
const root=resolve('node_modules/@breezystack/lamejs')
const pkg=JSON.parse(readFileSync(resolve(root,'package.json'),'utf8'))
if(pkg.version!=='1.2.7')throw Error('Unexpected Nexora MP3 encoder version')
const dest=resolve('public/nexora-mp3')
mkdirSync(dest,{recursive:true})
copyFileSync(resolve(root,'dist/lamejs.js'),resolve(dest,'lamejs.js'))
copyFileSync(resolve(root,'LICENSE'),resolve(dest,'LICENSE.txt'))
copyFileSync(resolve(root,'README.md'),resolve(dest,'README.txt'))
const adapter=readFileSync('src/services/nexoraMp3Worker.js','utf8')
const old="from '@breezystack/lamejs'"
if(adapter.split(old).length!==2)throw Error('Unexpected MP3 worker import')
writeFileSync(resolve(dest,'worker.js'),adapter.replace(old,"from './lamejs.js'"))
console.log('Nexora: unmodified MP3 module and separate worker prepared')
