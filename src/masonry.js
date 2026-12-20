import * as T from 'three';
import {rng} from './world.js';
import {STOREY} from './places.js';

// Periodic, multiscale noise for the broad water stains. This data texture
// is linear. The existing photo textures supply the small-scale detail.
function weatherMap(){
  const n=256,r=rng(73),a=new Float32Array(n*n);
  for(let span=4,amp=.73;span<=n;span*=2,amp*=.71){
    const layer=Float32Array.from({length:span*span},()=>r()-.5);
    const at=(x,y)=>layer[(x%span)+(y%span)*span];
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=x*span/n,v=y*span/n,i=u|0,j=v|0;
      const k=T.MathUtils.smootherstep(u-i,0,1),h=T.MathUtils.smootherstep(v-j,0,1);
      const p=(1-k)*at(i,j)+k*at(i+1,j),q=(1-k)*at(i,j+1)+k*at(i+1,j+1);
      a[y*n+x]+=amp*(p*(1-h)+q*h);
    }
  }
  const t=new T.DataTexture(Uint8Array.from(a,x=>Math.min(255,Math.max(0,128+255*x))),n,n,T.RedFormat);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;
  return t;
}

const stains=`
  float fine=texture2D(grime,wallUV/vec2(.9,6.3)).r;
  float wash=texture2D(grime,wallUV/vec2(10.5,12.3)).r;
  float occlusion=mix(.52,1.,smoothstep(-.1,.79+fine*.67,elevation));
  float drip=(1.-smoothstep(.02,.54,edge.x))*(1.-smoothstep(.02,1.01,edge.y));
  float soot=(1.-smoothstep(0.,.163,edge.y))*.19+drip*(.29-.29*fine);
  float patina=occlusion*(.855+.194*wash+.09*fine)*(1.-soot*edge.z);
`;
const brick=`
  vec3 clay=texture2D(map,vNormalMapUv).rgb;
  float lightness=dot(clay,vec3(.46,.39,.15));
  float mortar=smoothstep(.621,.961,clay.g/max(clay.r,.01))*smoothstep(.09,.37,lightness);
  vec3 baked=mix(diffuseColor.rgb,vec3(.255,.162,.115),.16);
  baked*=clamp(.406+lightness*4.91,.35,1.5);
  diffuseColor.rgb=mix(baked,vec3(.44,.37,.305),mortar*.49)*patina;
`;
const stone=`
  float mineral=texture2D(map,vNormalMapUv).r;
  vec2 panel=wallUV/vec2(1.38,.823);
  vec2 d=abs(fract(panel)-.5),aa=max(fwidth(panel),vec2(.0007));
  vec2 line=(1.-smoothstep(vec2(.001),vec2(.004)+aa,d))*min(vec2(1.),.012/aa);
  float seam=max(line.x,line.y);
  float block=texture2D(grime,(floor(panel+.5)+.5)*.043).r;
  diffuseColor.rgb*=patina*clamp(.61+mineral*3.3+block*.102,.56,1.21)*(1.-.35*seam);
`;
const plaster=`
  float dust=texture2D(map,vNormalMapUv).g;
  diffuseColor.rgb*=patina*clamp(.649+3.9*dust,.55,1.05);
`;

const roof=`
  // Old felt has narrow overlaps, chalky patches and different amounts of
  // runoff. Pale concrete plates on the newer blocks have wider joints.
  float pale=step(.34,diffuseColor.r);
  float coarse=texture2D(grime,wallUV/22.).r;
  float fine=texture2D(grime,wallUV/vec2(4.6,3.2)).r;
  float grit=texture2D(map,wallUV/3.8).r;
  float streak=texture2D(grime,wallUV/vec2(.63,12.8)).r;
  float dirt=coarse*.48+fine*.22+grit*2.7+streak*.13;
  float chalk=smoothstep(.493,.76,dirt),residue=1.-smoothstep(.29,.524,dirt);
  vec2 p=wallUV/vec2(1.046,4.13);
  p.y+=.45*floor(p.x);
  vec2 uv=abs(fract(p)-.5);
  vec2 fw=max(fwidth(wallUV),vec2(.0001));
  vec2 lines=(1.-smoothstep(vec2(.003),.021+fw,uv*vec2(1.046,4.13)))*min(vec2(1.),.036/fw);
  float join=max(lines.x,lines.y);
  float felt=.618+.32*dirt+.363*chalk-.201*residue;
  float sand=.934+.181*(coarse-.5)+.081*(fine-.5)-.146*residue;
  diffuseColor.rgb*=mix(felt*(1.-.36*join),sand,pale);
`;

export function buildingFinishes(mats,tex){
  const grime=weatherMap();
  const definitions=[
    ['brick',brick,'vec2(1.51,1.24)',.84],
    ['stone',stone,'vec2(2.27)',.81],
    ['render',plaster,'vec2(2.93)',.63],
    ['roofing',roof,'vec2(3.62)',.85]
  ];
  for(const [name,finish,scale,strength] of definitions){
    const clay=name==='brick',fixed=clay||name==='roofing';
    const mat=mats[name]=new T.MeshPhongMaterial({
      map:clay?tex.brickNew:tex.plaster,normalMap:clay?tex.brickNewN:tex.plasterN,
      normalScale:new T.Vector2(strength,strength),specular:clay?0x171312:0x191919,shininess:clay?9:15
    });
    mat.customProgramCacheKey=()=>name+'-weather';
    mat.onBeforeCompile=s=>{
      s.uniforms.grime={value:grime};
      const common='varying vec2 wallUV;varying vec3 edge;varying float elevation;\n';
      s.vertexShader=common+(fixed?'attribute mat4 restPose;\n':'')+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        mat4 wallMatrix=${fixed?'restPose':'instanceMatrix'};
        vec3 p=(wallMatrix*vec4(position,1.)).xyz;
        vec3 axis=abs(normalize(mat3(wallMatrix)*normal));
        wallUV=axis.y>.6?p.xz:vec2(axis.x>.6?p.z:p.x,p.y);
        elevation=p.y;
        float w=length(wallMatrix[0].xyz),h=length(wallMatrix[1].xyz);
        edge=vec3((.5-abs(position.x))*w,(.5-position.y)*h,
          normal.z>.6&&h>.29&&h<1.56&&w>.73&&w<4.12&&mod(wallMatrix[3].y,${STOREY.toFixed(5)})<${(STOREY/2).toFixed(5)}?1.:0.);
        vNormalMapUv=wallUV/${scale};
      `);
      s.fragmentShader=common+'uniform sampler2D grime;\n'+s.fragmentShader
        .replace('#include <map_fragment>','')
        .replace('#include <color_fragment>','#include <color_fragment>\n'+(name==='roofing'?'':stains)+finish);
    };
  }
}
