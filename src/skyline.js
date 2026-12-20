import * as T from 'three';

// A single overhead field serves all windows and the ground, without a
// separate cube camera per building. R stores height, G distinguishes foliage.
// Only whole panels contribute. Individual chips keep the original horizon.
const nx=1024,nz=768,step=1.5,west=-1024,north=-768;
export const horizonGLSL=`
  uniform sampler2D siteHeights;
  vec2 skyline(vec2 p){
    vec2 uv=(p-vec2(${west}.,${north}.))/vec2(${nx*step}.,${nz*step}.);
    return texture2D(siteHeights,uv).rg*vec2(64.,1.);
  }
`;
export function skyline(scene,world){
  const data=new Uint8Array(nx*nz*2);
  const tex=new T.DataTexture(data,nx,nz,T.RGFormat);
  tex.minFilter=tex.magFilter=T.LinearFilter;
  const solar=new T.Vector3(),focus=new T.Vector2();
  const uniforms={siteHeights:{value:tex},detailSky:{value:1},solar:{value:solar},shadeFocus:{value:focus}};
  const stamps=[];
  function collect(){
    for(const p of world.parts){
      const tree=p.type==='leaves';
      if(!tree&&p.type!=='roof'&&!p.deck)continue;
      const {min,max}=p.bounds;
      const x0=Math.max(0,Math.round((min.x-west)/step)),x1=Math.min(nx,Math.round((max.x-west)/step));
      const z0=Math.max(0,Math.round((min.z-north)/step)),z1=Math.min(nz,Math.round((max.z-north)/step));
      if(x0>=x1||z0>=z1)continue;
      const value=tree?255:p.color===0xb6b4af?41:108;
      stamps.push({p,x0,x1,z0,z1,h:Math.min(255,Math.round(max.y*255/64)),value});
    }
    refresh();
  }
  let broken=-1,updated=-1;
  function refresh(){
    data.fill(0);broken=world.broken;
    for(const {p,x0,x1,z0,z1,h,value} of stamps){
      if(!p.live)continue;
      for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
        const k=(j*nx+i)*2;
        if(h>=data[k]){data[k]=h;data[k+1]=value;}
      }
    }
    tex.needsUpdate=true;
  }
  scene.userData.updateSkyline=(p,t,dx,dy,dz,mode,full)=>{
    uniforms.detailSky.value=full?1:0;
    focus.set(p.x,p.z);
    solar.set(dx/dy,dz/dy,mode===2?.52:1);
    if(full&&world.broken!==broken&&(!world.broken||t-updated>.16||t<updated)){
      refresh();updated=t;
    }
  };
  return {uniforms,collect};
}

// Supplement the moving high-resolution shadow map outside its range.
// A short contact shadow stays at the plinth even under overcast lighting.
export function groundShade(mat,field){
  const base=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-campus-shadow';
  mat.onBeforeCompile=(s,r)=>{
    base(s,r);Object.assign(s.uniforms,field.uniforms);
    s.vertexShader='varying vec2 terrain;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      terrain=(modelMatrix*vec4(transformed,1.)).xz;
    `);
    s.fragmentShader=horizonGLSL+'varying vec2 terrain;uniform float detailSky;uniform vec3 solar;uniform vec2 shadeFocus;\n'+s.fragmentShader
      .replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        if(detailSky>.5){
          float baseAO=0.;
          for(int j=0;j<4;j++){
            vec2 shift=vec2((j%2==0?1.:-1.),(j<2?1.:-1.))*1.44;
            baseAO+=smoothstep(1.,9.,skyline(terrain+shift).r);
          }
          reflectedLight.indirectDiffuse*=1.-.123*baseAO;
          float fade=smoothstep(26.,44.,length(terrain-shadeFocus));
          if(fade>.001){
            float occlusion=0.;
            for(int i=0;i<9;i++){
              float h=2.5+float(i)*5.;
              vec2 sampleSite=skyline(terrain+h*solar.xy);
              float blocked=smoothstep(h-1.6,h+1.65,sampleSite.r);
              occlusion=max(occlusion,blocked*(1.-.53*smoothstep(.52,1.,sampleSite.g)));
            }
            reflectedLight.directDiffuse*=1.-.83*fade*solar.z*occlusion;
          }
        }
      `);
  };
}
