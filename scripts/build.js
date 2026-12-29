import {build} from 'esbuild'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
const read=p=>readFile(p,'utf8')
const bundle=await build({entryPoints:['src/main.js'],bundle:true,write:false,format:'iife',target:'es2022',minify:true,legalComments:'inline'})
const font=await readFile('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2','base64')
const css=(await read('src/style.css')).replace('FONT_FILE',font)
const licenses=await Promise.all(['DM-Sans-LICENSE','Lucide-LICENSE'].map(read))
const html=(await read('src/index.html')).replace('/*CSS*/',()=>css).replace('/*GAME*/',()=>bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
await mkdir('dist',{recursive:true})
await writeFile('dist/index.html',html+'\n<!--\n'+licenses.join('\n')+'\n-->')
console.log('Built dist/index.html • '+Math.round(Buffer.byteLength(html)/1024)+' KiB')

await writeFile('dist/frames.js',await read('src/voice/frames.js'))

await writeFile('dist/MeterDown.mp4',await readFile('docs/MeterDown.mp4'))
