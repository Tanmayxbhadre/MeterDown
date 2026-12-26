import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import voice from '../api/voice.js'
export async function serve(req,res){
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Permissions-Policy','microphone=(self),camera=(),geolocation=()')
  res.setHeader('Referrer-Policy','no-referrer')
  try {
    const path=(req.url||'/').split('?')[0]
    if(path==='/frames.js'&&req.method==='GET'){
      res.setHeader('Content-Type','text/javascript')
      return res.end(await readFile(new URL('../dist/frames.js',import.meta.url)))
    }
    if(path==='/api/voice')return await voice(req,res)
    if((path==='/'||path==='/index.html')&&req.method==='GET'){
      const page=await readFile(new URL('../dist/index.html',import.meta.url))
      res.setHeader('Content-Type','text/html; charset=utf-8')
      return res.end(page)
    }
    res.writeHead(404).end()
  }catch{res.writeHead(500).end('Could not load MeterDown. Run npm run build.')}
}
if(import.meta.url===new URL('file://'+process.argv[1]).href){
  const port=Number(process.env.PORT)||4173
  createServer(serve).listen(port,'127.0.0.1',()=>console.log('MeterDown at http://127.0.0.1:'+port))
}
