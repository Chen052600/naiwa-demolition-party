// Offline conversion of the unmodified Poly Haven glTF downloads in .checks.
// Keep the plant meshes and the trunk, bake the 1.94 M triangle crown to
// depth-sliced projections along all three axes. The game uses no glTF loader.
import fs from 'node:fs';
import jpeg from 'jpeg-js';
import {PNG} from 'pngjs';
import * as T from 'three';
const src='.checks/',dest='assets/';
function readModel(id,index=0,primitive=0){
  const g=JSON.parse(fs.readFileSync(src+id+'.gltf'));
  const source=fs.readFileSync(src+id+'.bin');
  const p=g.meshes[index].primitives[primitive];
  function array(i){
    const w=g.accessors[i],v=g.bufferViews[w.bufferView];
    const A=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[w.componentType];
    return new A(source.buffer,source.byteOffset+v.byteOffset+(w.byteOffset||0),w.count*({SCALAR:1,VEC3:3,VEC2:2})[w.type]);
  }
  const pos=array(p.attributes.POSITION),norm=array(p.attributes.NORMAL),uv=array(p.attributes.TEXCOORD_0);
  const rot=new T.Quaternion().fromArray(g.nodes[index]?.rotation||[0,0,0,1]),v=new T.Vector3();
  if(rot.w!==1)for(let i=0;i<pos.length;i+=3){
    v.fromArray(pos,i).applyQuaternion(rot).toArray(pos,i);
    v.fromArray(norm,i).applyQuaternion(rot).toArray(norm,i);
  }
  return {pos,norm,uv,idx:array(p.indices)};
}
function exportPlant(out,{pos,norm,uv,idx},cluster=0){
  const vertices=[],indices=[],lookup=new Map();
  const map=new Uint32Array(pos.length/3);
  let bottom=0,top=0;
  for(let i=0;i<map.length;i++){
    const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];
    const key=cluster?[x,y,z].map(v=>Math.floor(v/cluster)).join(','):i;
    if(!lookup.has(key)){
      lookup.set(key,vertices.length/8);
      vertices.push(x,y,z,norm[i*3],norm[i*3+1],norm[i*3+2],uv[i*2],uv[i*2+1]);
      bottom=Math.min(bottom,y);top=Math.max(top,y);
    }
    map[i]=lookup.get(key);
  }
  for(let i=0;i<idx.length;i+=3){
    const a=map[idx[i]],b=map[idx[i+1]],c=map[idx[i+2]];
    if(a!==b&&b!==c&&c!==a)indices.push(a,b,c);
  }
  const buf=Buffer.concat([Buffer.from(new Uint32Array([vertices.length/8]).buffer),Buffer.from(new Float32Array(vertices).buffer),Buffer.from(new Uint16Array(indices).buffer)]);
  fs.writeFileSync(dest+out+'.bin',buf);console.log(out,bottom.toFixed(2),top.toFixed(2),indices.length/3);
}
function rgb(f){return jpeg.decode(fs.readFileSync(src+f+'.jpg'),{useTArray:true});}
function savePng(name,img){
  fs.writeFileSync(dest+name+'.png',PNG.sync.write(img));
}
for(const [out,id,index] of [['bush','shrub_02',1],['sprig','shrub_03',1],['blades','grass_medium_01',11],['flowers','dandelion_01',2]]){
  exportPlant(out,readModel(id,index));
  const image=rgb(id+'_diff_1k'),alpha=rgb(id+'_alpha');
  for(let i=3;i<image.data.length;i+=4)image.data[i]=alpha.data[i-3];
  savePng(out,image);
}
exportPlant('trunk',readModel('tree_small_02',0,2),.057);
const size=760,width=size*3;
const atlas=new PNG({width,height:width});
const depth=new Float32Array(width*width);depth.fill(-Infinity);
const alpha=rgb('tree_small_02_alpha');
const origin=[.149,3.0,.764],bounds=[3.02,3.19,4.42];
function render(tree,diffuse,leaves){
  const {pos,norm,uv,idx}=tree;
  for(let row=0;row<3;row++){
    const U=[0,2,0][row],V=[1,1,2][row],W=[2,0,1][row];
    const X=i=>(.5+(pos[i*3+U]-origin[U])/bounds[U])*size;
    const Y=i=>(.5-(pos[i*3+V]-origin[V])/bounds[V])*size;
    const Z=i=>(.5+(pos[i*3+W]-origin[W])/bounds[W])*3;
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2];
      const za=Z(a),zb=Z(b),zc=Z(c);
      const slice=Math.max(0,Math.min(2,Math.floor((za+zb+zc)/3)));
      const ax=X(a),bx=X(b),cx=X(c),ay=Y(a),by=Y(b),cy=Y(c);
      const lx=Math.floor(Math.min(ax,bx,cx)),rx=Math.ceil(Math.max(ax,bx,cx));
      const ly=Math.floor(Math.min(ay,by,cy)),ry=Math.ceil(Math.max(ay,by,cy));
      const area=(bx-cx)*(ay-cy)+(cy-by)*(ax-cx);
      if(Math.abs(area)<.001)continue;
      const light=.67+.26*Math.abs(norm[a*3+1])+.23*(pos[a*3+1]-2.3)+.12*norm[a*3+2];
      for(let y=ly;y<ry;y++)for(let x=lx;x<rx;x++){
        const dx=x+.5-cx,dy=y+.5-cy;
        const f=((bx-cx)*dy+(cy-by)*dx)/area;
        const g=((ay-cy)*dx+(cx-ax)*dy)/area,h=1-f-g;
        if(Math.min(f,g,h)<0)continue;
        const at=(row*size+y)*width+slice*size+x;
        const z=za*f+zb*g+zc*h;
        if(z<depth[at])continue;
        const u=uv[2*a]*f+uv[2*b]*g+uv[2*c]*h,v=uv[2*a+1]*f+uv[2*b+1]*g+uv[2*c+1]*h;
        const px=(Math.floor(u*1024)&1023)+(Math.floor(v*1024)&1023)*1024;
        if(leaves&&alpha.data[px*4]<95)continue;
        depth[at]=z;
        for(let j=0;j<3;j++)atlas.data[at*4+j]=Math.min(255,Math.max(0,diffuse.data[px*4+j]*light*(leaves?1.27:1.01)));
        atlas.data[at*4+3]=255;
      }
    }
  }
}
render(readModel('tree_small_02',0,0),rgb('tree_small_02_branch_diff_1k'),false);
render(readModel('tree_small_02',0,1),rgb('tree_small_02_leaves_diff_1k'),true);
savePng('crown',atlas);
