import fs from 'node:fs'
const entry='dist/index.html'
const read=path=>fs.readFileSync(path,'utf8')
const page=read(entry)
 .replace(/<script [^>]*src="\.\/(.*?)"><\/script>/,(_,path)=>'<script type="module">'+read('dist/'+path).replaceAll('</script','<\\/script')+'</script>')
 .replace(/<link rel="stylesheet" [^>]*href="\.\/(.*?)">/,(_,path)=>'<style>'+read('dist/'+path)+'</style>')
fs.writeFileSync('dist/Impulso.html',page)
