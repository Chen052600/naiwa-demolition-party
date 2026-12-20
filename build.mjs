import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const hd=process.argv.includes('--hd');
const filename=hd?'index-hd.html':'index.html';
const text=async path=>(await readFile(path,'utf8')).replace(/\r\n/g,'\n');
const [template,css,license,three,out]=await Promise.all([
  text('src/shell.html'),text('src/ui.css'),text('LICENSE'),text('node_modules/three/LICENSE'),
  build({
    entryPoints:['src/main.js'],bundle:true,write:false,minify:true,metafile:true,
    format:'iife',target:'es2020',charset:'utf8',legalComments:'inline',
    loader:hd?{'.jpg':'dataurl','.png':'dataurl','.bin':'binary','.hdr':'binary'}:{},
    plugins:hd?[{name:'hd',setup(b){
      b.onResolve({filter:/^\.\/textures\.js$/},()=>({path:resolve('src/hd.js')}));
    }}]:[]
  })
]);
const html=template.replace('/*STYLE*/',()=>css).replace('/*BUNDLE*/',()=>
  '/*\n'+license+'\nThree.js\n'+three+'*/\n'+out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
if(!hd && (Object.keys(out.metafile.inputs).some(f=>!f.endsWith('.js')||f==='src/hd.js') ||
    /data:(image|audio|video)\/|;base64,[A-Za-z0-9+/]{64}/i.test(html))){
  throw Error('Unexpected media in the public offline build');
}
await writeFile(filename,html);
console.log(filename+' • '+Math.round(Buffer.byteLength(html)/1024)+' KiB');
