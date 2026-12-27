import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
const file=existsSync('dist/Impulso.html')?'dist/Impulso.html':'Impulso.html'
http.createServer(async(req,res)=>{
 if(!['localhost:5193','127.0.0.1:5193'].includes(req.headers.host)||!['/','/Impulso.html'].includes(req.url)){
  res.writeHead(404).end();return
 }
 try{
  const html=await readFile(file)
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'strict-origin-when-cross-origin'}).end(html)
 }catch{res.writeHead(500).end('Execute npm run build primeiro.')}
}).listen(5193,'127.0.0.1',()=>console.log('Impulso em http://127.0.0.1:5193/'))
