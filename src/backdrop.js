import * as T from 'three';
import {bounds} from './places.js';
import {rng} from './world.js';

// Scenery beyond the playable limit, not survey footprints. Keep the four
// roads open visually and use a few shared batches for the distant blocks.
function apartments(){
  const mat=new T.MeshLambertMaterial();
  mat.name='district';
  mat.onBeforeCompile=s=>{
    const params='varying vec3 blockUV; varying float rooftop;\n';
    s.vertexShader=params+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      rooftop=abs(normal.y);
      float across=abs(normal.x)>.5?sz.z:sz.x;
      vec2 modules=floor(vec2(across/3.34,sz.y/3.16)+.5);
      blockUV=vec3(uv*modules,instanceMatrix[3].x+instanceMatrix[3].z);
    `);
    s.fragmentShader=params+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 cell=fract(blockUV.xy);
      vec2 id=floor(blockUV.xy);
      float noise=fract(sin(dot(id,vec2(1.62,3.29))+blockUV.z)*724.69);
      float band=step(.85,cell.y);
      float column=step(.77,fract(id.x*.31));
      vec2 size=abs(cell-.5);
      vec2 aa=clamp(fwidth(blockUV.xy),vec2(.003),vec2(.25));
      vec2 outline=vec2(.296-.098*column,.268);
      vec2 shade=1.-smoothstep(outline-aa*.5,outline+aa*.5,size);
      float glass=shade.x*shade.y*(.76+.24*smoothstep(.0,.041,size.x));
      vec3 apartment=mix(diffuseColor.rgb,vec3(.23,.21,.195),column*.61);
      apartment*=1.-.28*band-.11*smoothstep(.91,.99,cell.y);
      vec3 glazing=vec3(.077,.125,.144)*(.61+noise*.97);
      diffuseColor.rgb=mix(mix(apartment,glazing,glass),vec3(.29,.28,.27),rooftop);
      totalEmissiveRadiance*=glass*step(.83,noise)*(1.-rooftop);
    `);
  };
  return mat;
}

export function backdrop(a){
  const r=rng(8123),{west,east,south,north}=bounds;
  a.mats.district=apartments();
  const width=east-west,length=south-north;
  for(const sign of [-1,1])for(const side of [true,false]){
    const offset=side?(sign>0?east:west):(sign>0?south:north);
    const point=(u,depth)=>side?[offset+depth*sign,u]:[u,offset+depth*sign];
    const span=side?length:width,start=side?north:west;
    // Use the same cutout canopies as on campus, with simple distant trunks.
    for(let u=start;u<start+span;u+=5+r()*5){
      const [x,z]=point(u,17+r()*16);
      if(!side&&(Math.abs(x)<11||Math.abs(x+402)<11)||side&&Math.abs(z+339)<12)continue;
      const k=2.03+r()*1.62;
      a.post(null,0x493d33,x,k,z,.22,k*2);
      a.put(null,'crown','crown',r()<.46?0xc4d1bc:0xdedbba,x,-.3,z,k,k,k,0,r()*6.28);
    }
    for(let row=0;row<2;row++){
      for(let u=start+row*22;u<start+span;u+=38+r()*21){
        if(r()<.19)continue;
        const [x,z]=point(u,67+row*69+r()*23);
        const floors=5+Math.floor(r()*8)+row*3;
        const h=floors*3.16,w=(6+Math.floor(r()*5))*3.34,d=12+r()*5;
        const color=[0xb7afa4,0xa3897c,0xafa99f,0xb6b6b1,0x98857c][Math.floor(r()*5)];
        const box=(px,y,pz,sw,sh,sd,c,m='solid')=>
          a.box(null,c,x+(side?pz:px),y,z+(side?px:pz),sw,sh,sd,m,0,side?-Math.PI/2:0);
        box(0,h/2-.08,0,w,h,d,color,'district');
        box(0,h+.18,0,w+.51,.61,d+.58,0x85827c);
        box(0,h+1.24,0,w*.28,2.38,d*.47,0x978f83);
        box(0,h+2.5,0,w*.28+.32,.21,d*.47+.26,0x756f61);
        for(const s of [-1,1]){
          box(s*w*.327,h*.5-.08,0,3.6,h+.2,d+1.82,0xbfb9ad,'district');
          box(s*w*.327,h+.36,0,3.94,.55,d+2.1,0x74706c);
        }
      }
    }
  }
}
