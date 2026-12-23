import {build} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
const out=process.argv[2]||'build/client'
fs.mkdirSync(out,{recursive:true})
const css=fs.readFileSync('../src/app/layout.jsx','utf8').split('\n').filter(x=>x.startsWith('import ' )&&!x.includes(' from ')).join('\n').replaceAll("'./","'../src/app/")
await build({stdin:{contents:css+"\nimport './start.jsx'",resolveDir:process.cwd()},outfile:path.join(out,'app.js'),external:['/*.webp','/*.png'],bundle:true,minify:true,jsx:'automatic',target:'chrome100',alias:{'next/dynamic':'./dynamic.jsx','next/link':'./link.jsx'},loader:{'.woff2':'file','.woff':'file'},plugins:[{name:'mobile',setup(b){
 b.onLoad({filter:/(workspace\.jsx|experience-account\.jsx|release\.mjs)$/},a=>{
  let contents=fs.readFileSync(a.path,'utf8')
  function swap(before,after){
   if(!contents.includes(before))throw Error('Missing Android integration point '+before)
   contents=contents.replace(before,after)
  }
  if(a.path.endsWith('release.mjs')){
   swap("export const release=", "const installed=JSON.parse(window.Native?.installed?.()||'{}');export const release=")
   contents=contents.replace(/version:'[^']+'/,"version:installed.name||'—'")
   swap("v'+release.version","v'+release.version+(installed.code?' · '+installed.code:'')")
  }else{
   contents="import {UpdateHost,UpdatePanel} from '../android/updates.jsx'\n"+contents
   if(a.path.endsWith('experience-account.jsx'))swap('<details className="about-app">','<UpdatePanel lang={prefs.language}/><details className="about-app">')
   else{
    swap("'serviceWorker' in navigator","false")
    swap('<aside className="sidebar"','<UpdateHost lang={prefs.language} quiet={!!modal||showNotice||!ready||page==="focus"||page==="japa"||!!docs["timer:active"]} safe={ready&&page==="me"&&accountSection==="help"&&!modal&&!showNotice&&!docs["timer:active"]&&!storage.pending&&status==="Synced"}/><aside className="sidebar"')
   }
  }
  return {contents,loader:'jsx'}
 })
}}]})
for(const f of ['index.html','../public/app-icon-192.png','../public/app-icon-512.png','../public/vrindavan.webp','../public/tulasi-japa.webp','../public/vendor'])fs.cpSync(f,path.join(out,path.basename(f)),{recursive:true})
