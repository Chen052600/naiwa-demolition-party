import * as T from 'three';
import {surfaces} from './art.js';

function unpack(bytes){
  if(!bytes)return new T.BufferGeometry();
  const buffer=bytes.buffer,count=new Uint32Array(buffer,bytes.byteOffset,1)[0];
  const vertices=new T.InterleavedBuffer(new Float32Array(buffer,bytes.byteOffset+4,count*8),8);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.InterleavedBufferAttribute(vertices,3,0));
  g.setAttribute('normal',new T.InterleavedBufferAttribute(vertices,3,3));
  g.setAttribute('uv',new T.InterleavedBufferAttribute(vertices,2,6));
  g.setIndex(new T.BufferAttribute(new Uint16Array(buffer,bytes.byteOffset+4+count*32),1));
  return g;
}
function layers(){
  const positions=[],uv=[],indices=[];
  const p=[.149,3,.764],size=[3.02,3.19,4.42];
  for(let row=0;row<3;row++)for(let i=0;i<3;i++){
    const u=[0,2,0][row],v=[1,1,2][row],w=[2,0,1][row];
    const start=positions.length/3;
    for(const y of [0,1])for(const x of [0,1]){
      const point=[...p];
      point[u]+=(x-.5)*size[u];point[v]+=(y-.5)*size[v];
      point[w]+=(i-1)*size[w]/3;
      positions.push(...point);uv.push((i+x)/3,(2-row+y)/3);
    }
    indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  return g;
}
// Cup-shaped overlapping petals and a short stem, combined into one instanced mesh.
function blossom(){
  const positions=[],colors=[],idx=[];
  for(let j=0;j<12;j++){
    const a=j*2.39996,cos=Math.cos(a),sin=Math.sin(a);
    const base=positions.length/3,outer=j<7,rad=outer?.064:.043;
    for(let k=0;k<=3;k++)for(let q=-1;q<=1;q++){
      const u=k/3,x=(.004+u*rad)*(1-.13*Math.abs(q)),z=q*rad*[.09,.38,.51,.33][k];
      const y=(outer?.042:.061)*Math.sin(1.9*u)+.014*q*q+.007*Math.cos(a*3.6);
      positions.push(x*cos-z*sin,y,z*cos+x*sin);
      colors.push(.53+.47*u,.31+.69*u,.23+.77*u);
      if(k<3&&q<1){
        const t=base+3*k+q+1;idx.push(t,t+1,t+3,t+1,t+4,t+3);
      }
    }
  }
  const base=positions.length/3;
  for(let i=0;i<4;i++){
    const x=Math.cos(i*1.5708)*.0046,z=Math.sin(i*1.5708)*.0046;
    positions.push(x,0,z,x+.017,-.31,z+.009);colors.push(.3,.71,.13,.32,.73,.14);
    const a=base+2*i,b=base+2*((i+1)%4);idx.push(a,a+1,b,a+1,b+1,b);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
export function livingMaterials(a){
  a.geos.bud=blossom();
  a.mats.bud=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  for(const k of ['bush','sprig','blades','flowers','trunk','crown']){
    a.geos[k]=k==='crown'?layers():(surfaces[k+'Geometry']??unpack(surfaces[k+'Data']));
    if(k==='trunk')continue;
    const m=new T.MeshLambertMaterial({map:surfaces[k]||null,alphaTest:k==='crown'?.16:.34,side:T.DoubleSide});
    m.shadowSide=T.DoubleSide;m.customProgramCacheKey=()=>k==='crown'?'canopy':'shrub';
    // Use the same wind phase within each instance. Lower vertices and stems stay fixed.
    m.onBeforeCompile=shader=>{
      shader.uniforms.windTime=wind;
      shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float phase=windTime*1.49+instanceMatrix[3].x*.23+instanceMatrix[3].z*.32;
        transformed.x+=position.y*.011*sin(phase+position.y*.73);
        transformed.z+=position.y*.007*cos(phase*1.32+position.x*2.);
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        diffuseColor.rgb*=1.16/max(.25,pow(diffuseColor.a,1.23));
      `);
      if(k==='crown')shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
        if(abs(dot(normalize(vNormal),normalize(vViewPosition)))<.20)discard;
        #include <alphatest_fragment>
      `);
    };
    if(k==='crown'){
      m.emissiveMap=surfaces.crown||null;m.emissive.setHex(0x465038);
    }
    a.mats[k]=m;
  }
}
export const wind={value:0};
export function canopy(a,trunk,crown,x,z,k,flower,random){
  const yaw=random()*Math.PI*2+(x>0?Math.PI*.68:0);
  const scale=k*(1.43+random()*.39),len=k*(1.52+random()*.69);
  a.put(trunk,'trunk','bark',0xe1dfcb,x,0,z,len,scale,len,0,yaw);
  const tint=flower?0xffdfcc:[0xf0facd,0xcdf1d0,0xffffdf,0xe7ebad][Math.floor(random()*4)];
  a.put(crown,'crown','crown',tint,x,0,z,len,scale,len,0,yaw);
  a.put(crown,'crown','crown',tint,x,-.1*k,z,len*.87,scale*.94,len*.92,.125,yaw+2.6,.13);
  if(flower){
    for(let i=0;i<18;i++){
      const a1=i*2.39;
      a.put(crown,'sprig','sprig',0xffbebc,x+Math.sin(a1)*1.75*k,(3.8+random()*1.2)*k,z+Math.cos(a1)*1.75*k,
        k*1.11,k*1.7,k*1.11,.5,a1,0);
    }
  }
}

