// Optional HD build only. Never read from the user's reference folders.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const surfaces=['clean_asphalt','leafy_grass','pavement_02','brick_wall_02','red_brick_03',
  'kloppenheim_03_puresky','plastered_wall_05','bark_willow'];
const plants=['tree_small_02','shrub_02','shrub_03','grass_medium_01','dandelion_01'];

async function download(url){
  if(!/^https:\/\/(api\.polyhaven\.com|dl\.polyhaven\.org)\//.test(url))throw Error('Invalid asset host');
  for(let attempt=0; ;attempt++){
    try{
      const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(90000),
        headers:{'User-Agent':'NaiwaDemolitionParty/1.0 (https://github.com/Chen052600/naiwa-demolition-party)'}});
      if(!res.ok)throw Error('HTTP '+res.status+' '+url);
      return Buffer.from(await res.arrayBuffer());
    }catch(err){
      if(attempt>=2)throw err;
      await new Promise(ok=>setTimeout(ok,1000*(attempt+1)));
    }
  }
}
async function save(path,file){
  if(!file?.size || !file.md5)throw Error('Missing asset metadata for '+path);
  const valid=buf=>buf.length===file.size && createHash('md5').update(buf).digest('hex')===file.md5;
  const cached=await readFile(path).catch(err=>{if(err.code!=='ENOENT')throw err;});
  if(cached && valid(cached))return;
  const data=await download(file.url);
  if(!valid(data))throw Error('Incomplete download for '+path);
  await writeFile(path,data);
}
async function pull(id){
  const meta=JSON.parse(await download('https://api.polyhaven.com/files/'+id));
  if(plants.includes(id)){
    const gl=meta.gltf['1k'].gltf, mask=(meta.leaves_alpha||meta.Alpha)['1k'];
    await save('.checks/'+id+'.gltf',gl);
    await save('.checks/'+id+'_alpha.jpg',mask.jpg||mask.png);
    for(const [path,file] of Object.entries(gl.include)){
      const name=path.split('/').pop();
      if(name===id+'.bin' || (name.startsWith(id+'_') && /^\w+_diff_1k\.jpg$/.test(name))){
        await save('.checks/'+name,file);
      }
    }
  }else if(id.endsWith('puresky')){
    await save('assets/'+id+'.hdr',meta.hdri['2k'].hdr);
  }else{
    await save('assets/'+id+'.jpg',meta.Diffuse['1k'].jpg);
    await save('assets/'+id+'_normal.jpg',meta.nor_gl['1k'].jpg);
  }
  console.log('Verified '+id);
}
await mkdir('assets',{recursive:true});
await mkdir('.checks',{recursive:true});
const pending=[...surfaces,...plants];
async function worker(){while(pending.length)await pull(pending.shift());}
await Promise.all([worker(),worker(),worker()]);
