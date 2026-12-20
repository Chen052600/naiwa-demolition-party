import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
createServer(async(req,res)=>{
  if(!['/','/index.html'].includes(req.url.split('?')[0])){res.writeHead(404);res.end();return;}
  try{
    const body=await readFile('index.html');
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(body);
  }catch{res.writeHead(503);res.end();}
}).listen(4177,'127.0.0.1',()=>console.log('http://127.0.0.1:4177'));
