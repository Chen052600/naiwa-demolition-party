import * as T from 'three';
import {rng} from './world.js';

// Object-space detail follows a limb through its animation. Blending the three
// projections avoids a UV seam up the back and a pinch on the crown.
let pores;
function microSurface(){
  if(pores)return pores;
  const size=128, data=new Uint8Array(size*size*4),r=rng(517);
  for(let i=0;i<data.length;i+=4){
    const a=r()*Math.PI*2,h=r()**3;
    data[i]=128+120*h*Math.cos(a);data[i+1]=128+120*h*Math.sin(a);
    data[i+2]=r()*255;data[i+3]=255;
  }
  const tex=new T.DataTexture(data,size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.needsUpdate=true;pores=tex;return tex;
}
export function velvet(belly=false){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.53});
  if(belly)mat.defines={CREAM_BELLY:1};
  mat.onBeforeCompile=s=>{
    s.uniforms.pores={value:microSurface()};
    const shared='varying vec3 skinPos, skinAxis;\n';
    const patch=belly?'varying float border;\n':'';
    s.vertexShader=shared+patch+(belly?'attribute float bib;\n':'')+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      skinPos=position;skinAxis=normal;
      #ifdef CREAM_BELLY
        border=bib;
      #endif
    `);
    s.fragmentShader=shared+patch+'uniform sampler2D pores;\n'+s.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 blend=skinAxis*skinAxis;
        blend/=max(dot(blend,vec3(1.)),.0001);
        vec3 pore=texture2D(pores,skinPos.zy*1.65).rgb*blend.x+
          texture2D(pores,skinPos.xz*1.65).rgb*blend.y+
          texture2D(pores,skinPos.xy*1.65).rgb*blend.z;
        normal=normalize(normal+vec3(pore.rg-.5,0.)*.16);
        #ifdef CREAM_BELLY
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.873,.649),1.-smoothstep(.964,1.04,border));
        #endif
        diffuseColor.rgb*=.964+.072*pore.b;
      `)
      .replace('#include <opaque_fragment>',`
        // Soft warm light through the thin edges, and a diffuse bounce
        // under the chin and on the shadowed side of the body.
        float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.75);
        vec3 bounce=reflectedLight.indirectDiffuse;
        outgoingLight+=bounce*vec3(.37,.19,.09)+
          (bounce*vec3(.87,.97,.6)+vec3(.068,.044,.011))*edge;
        #include <opaque_fragment>
      `);
  };
  return mat;
}

// The iris is recessed visually behind a spherical, reflective cornea.
// The two lids roll across the eye without deforming its pupil or catchlights.
export function eye(parent,side){
  const mount=new T.Group();
  mount.position.set(side*.144,2.209,.255);
  mount.rotation.set(-.076,side*.542,0,'YXZ');
  mount.scale.set(.067,.071,.036);
  parent.add(mount);
  const gaze=new T.Vector2();
  const iris=new T.MeshStandardMaterial({roughness:.17});
  iris.onBeforeCompile=s=>{
    const shared='varying vec3 eyePos;\n';
    s.uniforms.gaze={value:gaze};
    s.vertexShader=shared+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      eyePos=position;
    `);
    s.fragmentShader=shared+'uniform vec2 gaze;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        vec2 irisPos=eyePos.xy-gaze;
        float d=length(irisPos),a=atan(irisPos.y,irisPos.x);
        float fibers=sin(74.*a+4.*d)+sin(109.*a-3.*d)+sin(37.*a+3.*d);
        float focus=1.-smoothstep(.016,.07,fwidth(d));
        vec3 green=mix(vec3(.44,.65,.075),vec3(.084,.24,.035),smoothstep(.52,1.,d));
        green*=1.+focus*.061*fibers-.29*eyePos.y;
        green=mix(green,vec3(.033,.063,.012),smoothstep(.855,.982,length(eyePos.xy)));
        diffuseColor.rgb=mix(vec3(.004,.006,.003),green,smoothstep(.522,.556,d));
      `)
      .replace('#include <opaque_fragment>',`
        vec3 mirrorDir=reflect(-normalize(vViewPosition),normal);
        float cloud=smoothstep(.05,.98,mirrorDir.y);
        float glint=smoothstep(.975,.998,dot(mirrorDir,normalize(vec3(-.38,.54,.83))));
        float dotLight=smoothstep(.992,.999,dot(mirrorDir,normalize(vec3(.29,.21,.96))));
        outgoingLight+=vec3(.076,.118,.161)*cloud+vec3(1.,.985,.94)*(2.1*glint+.89*dotLight);
        #include <opaque_fragment>
      `);
  };
  const globe=new T.Mesh(new T.SphereGeometry(1,48,32),iris);
  globe.receiveShadow=true;mount.add(globe);
  const lid=new T.SphereGeometry(1.026,48,18,0,Math.PI*2,0,Math.PI/2);
  const color=[],yellow=new T.Color(0xffd628),rim=new T.Color(0x8b5517);
  const n=lid.getAttribute('position');
  for(let i=0;i<n.count;i++){
    const tone=rim.clone().lerp(yellow,Math.min(1,n.getY(i)*7));
    color.push(tone.r,tone.g,tone.b);
  }
  lid.setAttribute('color',new T.Float32BufferAttribute(color,3));
  const upper=new T.Mesh(lid,velvet()),lower=upper.clone();
  lower.scale.y=-1;mount.add(upper,lower);
  return (blink,x,y)=>{
    upper.rotation.x=-1.27+1.39*blink;
    lower.rotation.x=1.32-1.21*blink;
    gaze.set(x-side*.135,y);
  };
}
