import {build} from 'esbuild'
import fs from 'node:fs'
let result=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',write:false,outdir:'bundle',target:'chrome110',define:{'process.env.NODE_ENV':'"production"'},legalComments:'inline'})
const get=ext=>result.outputFiles.find(f=>f.path.endsWith(ext)).text
let notice=fs.readFileSync('node_modules/playcanvas/LICENSE','utf8')
let page=fs.readFileSync('index.html','utf8')
  .replace('</head>',()=>'<style>'+get('.css')+'</style></head>')
  .replace(/<script.*?<\/script>/,()=>'<script>/*! PlayCanvas Engine 2.25.0\n'+notice+'*/\n'+get('.js').replace(/<\/script/gi,'<\\/script')+'</script>')
fs.writeFileSync('../Tidefall-06559.html',page)
