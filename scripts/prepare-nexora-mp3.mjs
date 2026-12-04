import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'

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

 // Publish the verified exact upstream source with every distribution, not just a temporary CI artifact.
const revision='1fb0ef5fa177413107e2e107d054a9b994e3f79c'
const temp=mkdtempSync(join(tmpdir(),'nexora-mp3-source-'))
const git=(...args)=>execFileSync('git',['-C',temp,...args],{timeout:90000,stdio:['ignore','pipe','pipe']})
try{
 git('init','--quiet')
 git('fetch','--depth=1','https://github.com/shijinyu/lamejs.git',revision)
 if(git('rev-parse','FETCH_HEAD').toString().trim()!==revision)throw Error('MP3 source revision mismatch')
 const sourcePackage=JSON.parse(git('show',revision+':package.json').toString())
 if(sourcePackage.version!==pkg.version)throw Error('MP3 source version mismatch')
 git('archive','--format=tar.gz','--prefix=lamejs-source/','--output='+resolve(dest,'source.tar.gz'),revision)
 writeFileSync(resolve(dest,'SOURCE-REVISION.txt'),revision+'\n')
}finally{rmSync(temp,{recursive:true,force:true})}
for(const [name,title] of [['GPL-3.0-only','GNU GENERAL PUBLIC LICENSE'],['LGPL-3.0-only','GNU LESSER GENERAL PUBLIC LICENSE']]){
 const url='https://raw.githubusercontent.com/spdx/license-list-data/v3.26.0/text/'+name+'.txt'
 const response=await fetch(url,{signal:AbortSignal.timeout(30000)})
 if(!response.ok)throw Error('Unable to retrieve '+name)
 const license=await response.text()
 if(!license.startsWith(title)||license.length<5000)throw Error('Invalid license text: '+name)
 writeFileSync(resolve(dest,name+'.txt'),license)
}
console.log('Nexora: exact MP3 source and full license documents included')
