import * as T from 'three';
import {SIDE} from './breach.js';
// Positive values above the atlas capacity indicate an x/z sheet.
export const DECK_FLAG=1048576;

// A single-channel distance atlas is shared across all window frames, brick,
// glazing and shadow passes. A slot is allocated only after the first cut.
const columns=32;
export class CutSkin{
  constructor(scene){
    this.scene=scene;this.slots=new Map();this.free=[];this.used=0;
    this.width=SIDE*columns;
    this.tex=new T.DataTexture(new Uint8Array(this.width*SIDE*4),this.width,SIDE*4,T.RedFormat);
    this.tex.minFilter=this.tex.magFilter=T.LinearFilter;this.tex.needsUpdate=true;
    this.depth=this.material(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),true);
    this.inner=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true});
    this.materials=new Map();
  }
  material(source,depth=false){
    if(!depth&&this.materials.has(source))return this.materials.get(source);
    const m=source.clone(),tex=this.tex;
    const id=source.customProgramCacheKey()+'-scar'+(depth?'Depth':'Color');
    m.customProgramCacheKey=()=>id;
    m.onBeforeCompile=(s,r)=>{
      source.onBeforeCompile(s,r);
      s.uniforms.cutPages={value:tex};
      s.vertexShader='attribute vec4 cutSlot;\nattribute float cutDepth;\nvarying vec3 localCut;\n'+s.vertexShader
        .replace('#include <project_vertex>',`
         #ifdef USE_INSTANCING
           vec3 cutWorld=(instanceMatrix*vec4(transformed,1.)).xyz;
         #else
           vec3 cutWorld=transformed;
         #endif
         bool deck=cutSlot.z>=1048576.;
         vec2 uvCut=deck?cutWorld.xz:vec2(cutSlot.z>0.?cutWorld.x:cutWorld.z,cutWorld.y);
         float keyCut=deck?cutSlot.z-1048576.:abs(cutSlot.z);
         localCut=vec3((uvCut-cutSlot.xy)/max(vec2(.01),vec2(cutSlot.w,cutDepth))+.5,keyCut);
         #include <project_vertex>
        `);
      s.fragmentShader='uniform highp sampler2D cutPages;\nvarying vec3 localCut;\n'+s.fragmentShader
        .replace('#include <clipping_planes_fragment>',`
          #include <clipping_planes_fragment>
          float lip=1.;
          if(localCut.z>.5){
            float id=floor(localCut.z-.5);
            vec2 tile=vec2(mod(id,32.),floor(id/32.));
            vec2 page=(tile*32.+.5+clamp(localCut.xy,0.,1.)*31.)/vec2(textureSize(cutPages,0));
            lip=texture2D(cutPages,page).r;
            if(lip<.5) discard;
          }
        `);
      if(!depth)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
          float ash=1.-smoothstep(.515,.81,lip);
          outgoingLight=mix(outgoingLight,outgoingLight*vec3(.29,.24,.21),ash);
          outgoingLight+=vec3(.091,.068,.043)*(1.-smoothstep(.5,.534,lip));
          #include <opaque_fragment>
        `);
    };
    if(!depth)this.materials.set(source,m);
    return m;
  }
  write(p){
    let record=this.slots.get(p);
    if(!record){
      const index=this.free.pop()??this.used++;
      record={index};this.slots.set(p,record);
    }
    const {index}=record,cut=p.cut;
    cut.slot=cut.deck?DECK_FLAG+index+1:(index+1)*(cut.axis==='x'?1:-1);
    // Non-instanced hip meshes use the same atlas for colour and shadows.
    if(p.grade?.mesh&&!record.restore){
      const m=p.grade.mesh,g=m.geometry,n=g.attributes.position.count;
      const old=m.material;
      const ids=g.getAttribute('cutSlot')||new T.BufferAttribute(new Float32Array(n*4),4);
      for(let i=0;i<n;i++)ids.setXYZW(i,p.x,p.z,cut.slot,p.w);
      g.setAttribute('cutSlot',ids);
      ids.needsUpdate=true;
      if(!g.hasAttribute('cutDepth'))g.setAttribute('cutDepth',new T.BufferAttribute(new Float32Array(n).fill(p.d),1));
      m.material=this.material(old);m.customDepthMaterial=this.depth;
      record.restore=()=>{
        m.material=old;m.customDepthMaterial=undefined;
        ids.array.fill(0);ids.needsUpdate=true;
      };
    }
    const x=(index%columns)*SIDE,y=Math.floor(index/columns)*SIDE;
    const img=this.tex.image;
    if(y>=img.height){
      this.tex.dispose();
      const larger=new Uint8Array(img.data.length*2);larger.set(img.data);
      img.data=larger;img.height*=2;
    }
    for(let j=0;j<SIDE;j++)for(let i=0;i<SIDE;i++){
      img.data[(y+j)*this.width+x+i]=Math.max(0,Math.min(255,Math.round(127.5+cut.values[j*SIDE+i]*85)));
    }
    this.tex.needsUpdate=true;
    const vertices=[],colors=[];
    // Extrude the zero contour into a faceted core. The edges at the two
    // faces line up with the mask, while the middle ring chips inward.
    const depth=cut.deck?p.h/2:p[cut.normal]-p.bounds.min[cut.normal];
    const layer=(q,t)=>{
      const v=q.clone();
      if(t===0){
        const a=Math.sin(q.x*11.9+q.y*32+q.z*3.4);
        v[cut.axis]+=a*.067;v[cut.deck?'z':'y']+=Math.cos(q.y*18.7+q.x*6.2)*.056;
      }
      v[cut.normal]+=depth*t;return v;
    };
    for(const [a,b] of cut.segments){
      for(const s of [-1,1]){
        const tint=.7+.3*Math.sin(a.x*71+a.y*243+a.z*51);
        const color=new T.Color(p.type==='glass'?0x635c53:0x958572).multiplyScalar(tint);
        const u=layer(a,s),v=layer(b,s),w=layer(a,0),z=layer(b,0);
        for(const pt of [u,v,z,z,w,u]){
          vertices.push(pt.x,pt.y,pt.z);colors.push(color.r,color.g,color.b);
        }
      }
    }
    this.releaseMesh(record);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();geo.computeBoundingSphere();
    const mesh=record.mesh=cut.mesh=new T.Mesh(geo,this.inner);
    mesh.castShadow=mesh.receiveShadow=true;this.scene.add(mesh);
  }
  releaseMesh(record){
    if(record.mesh){record.mesh.removeFromParent();record.mesh.geometry.dispose();}
  }
  remove(p){
    const record=this.slots.get(p);
    if(record){record.restore?.();this.free.push(record.index);this.releaseMesh(record);this.slots.delete(p);}
  }
}
