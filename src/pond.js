import {X,Z} from './places.js';
import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';

export function pond(geometry){
  const shader={
    name:'Puyu pond',
    uniforms:{tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},
      mist:{value:new T.Color()},density:{value:.004},time:{value:0},tint:{value:new T.Color(0x284d44)},reflectivity:{value:1}},
    vertexShader:`
      uniform mat4 textureMatrix;
      varying vec4 reflection;
      varying vec3 point;
      void main(){
        vec4 p=vec4(position,1.);
        point=(modelMatrix*p).xyz;
        reflection=textureMatrix*p;
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader:`
      varying vec4 reflection;
      varying vec3 point;
      uniform float time,reflectivity,density;
      uniform vec3 mist;
      uniform vec3 tint;
      uniform sampler2D tDiffuse;
      float h(vec2 p){
        return fract(sin(dot(mod(p,114.),vec2(14.37,53.78)))*154.87);
      }
      float wave(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);
      }
      void main(){
        vec3 eye=normalize(cameraPosition-point);
        vec2 p=point.xz;
        float a=wave(p*vec2(1.84,7.)+vec2(time*.39,-time*.91));
        float b=wave(p*vec2(4.1,13.1)+vec2(-time*.64,time*1.16)+a*1.47);
        float c=wave(p*vec2(10.,19.)-vec2(time,.0));
        vec2 slope=vec2(a-b,(a+b+c-1.5)*1.17);
        vec3 normal=normalize(vec3(.054*slope.x,1.,.063*slope.y));
        vec2 coord=reflection.xy/max(.0001,reflection.w)+slope*vec2(.008,.019);
        vec3 mirrored=texture2D(tDiffuse,clamp(coord,.001,.998)).rgb;
        float f=pow(1.-max(dot(normal,eye),0.),3.);
        vec3 surface=mix(tint*(.62+.41*a),mix(tint*2.07,mirrored,reflectivity),.33+.61*f);
        float glitter=pow(max(0.,dot(reflect(-eye,normal),normalize(vec3(.71,.39,-.61)))),111.);
        surface+=glitter*vec3(1.,.84,.58)*(.28+.8*c);
        float haze=length(cameraPosition-point)*density;
        gl_FragColor=vec4(mix(surface,mist,1.-exp(-haze*haze)),1.);
        #include <colorspace_fragment>
      }`
  };
  const water=new Reflector(geometry,{shader,textureWidth:680,textureHeight:390,multisample:0,clipBias:.002});
  const draw=water.onBeforeRender;
  water.onBeforeRender=function(renderer,scene,camera,...args){
    const c=camera.position;
    this.material.uniforms.mist.value.copy(scene.fog.color);
    this.material.uniforms.density.value=scene.fog.density;
    const enabled=renderer.extensions.has('EXT_color_buffer_float')&&Math.hypot(c.x-X(1208),c.z-Z(889))<105&&this.userData.mirror;
    this.material.uniforms.reflectivity.value=enabled?1:0;
    if(enabled)draw.call(this,renderer,scene,camera,...args);
  };
  water.rotation.x=-Math.PI/2;water.position.y=.062;water.userData.water=true;
  return water;
}
