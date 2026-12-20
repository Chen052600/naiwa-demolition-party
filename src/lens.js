import * as T from 'three';

// Render the world in linear colour. Resolve illumination and depth once for the
// photographic response, near-field occlusion, soft highlights and fine grain.
export function makeLens(renderer){
  const hdr=renderer.extensions.has('EXT_color_buffer_float');
  const target=new T.WebGLRenderTarget(4,4,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(4,4),
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false
  });
  const u={frame:{value:target.texture},depthBuffer:{value:target.depthTexture},
    pixel:{value:new T.Vector2()},angle:{value:new T.Vector2()},
    clip:{value:new T.Vector2()},dark:{value:0},expo:{value:1},detail:{value:1}};
  const panel=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const film=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 v;
      uniform sampler2D frame,depthBuffer;
      uniform vec2 pixel,angle,clip;
      uniform float expo,dark,detail;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
      float linearDepth(vec2 q){
        return clip.x*clip.y/(clip.y-(clip.y-clip.x)*texture2D(depthBuffer,q).x);
      }
      vec3 viewPos(vec2 q){return vec3((q*2.-1.)*angle,-1.)*linearDepth(q);}
      float shade(vec3 p,float randomAngle){
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        if(p.z< -61.||p.z>-.45)return 1.;
        float occlusion=0.;
        // Sample a rotating spiral in projected view space. A normal bias
        // keeps pavement, building corners and the character silhouette clean.
        float radius=clamp(-p.z*.062,.24,1.34);
        vec2 range=vec2(radius/(-p.z*2.))/angle;
        vec2 dir=vec2(cos(randomAngle),sin(randomAngle));
        for(int i=0;i<16;i++){
          float t=(float(i)+.65)/16.;
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
          vec3 d=viewPos(v+range*dir*t*t)-p;
          float len=length(d);
          float visibility=max(dot(d,n)-max(.006,-p.z*.0012),0.)/(len+.001);
          occlusion+=visibility*(1.-smoothstep(radius*.18,radius*1.55,len));
        }
        return clamp(1.-occlusion*.196*(1.-smoothstep(30.,61.,-p.z)),.42,1.);
      }
      vec3 response(vec3 x){
        vec3 c=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);
        return clamp(c,0.,1.);
      }
      void main(){
        vec3 p=viewPos(v);
        vec3 color=texture2D(frame,v).rgb;
        float grain=hash(gl_FragCoord.xy);
        float ao=detail>.5?shade(p,grain*6.28):1.;
        color*=ao;
        vec3 bloom=vec3(0.);
        for(int i=0;i<8;i++){
          float t=float(i)*2.39996;
          vec2 offset=pixel*vec2(cos(t),sin(t))*(2.+float(i)*1.44);
          vec3 sampleColor=texture2D(frame,clamp(v+offset,.0,1.)).rgb;
          bloom+=max(sampleColor-.96,0.);
        }
        color+=bloom*.024;
        color=max(vec3(0.),color*expo);
        vec3 graded=response(color*.78);
        float lum=dot(graded,vec3(.2126,.7152,.0722));
        vec3 c=mix(vec3(lum),graded,.86);
        c*=mix(vec3(.925,.997,1.066),vec3(1.033,1.007,.968),smoothstep(.02,.74,lum));
        c+=vec3(.007,.009,.011);
        c*=1.-.37*dot(v-.5,v-.5);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(grain-.5)*.012;
      }`
  });
  panel.add(new T.Mesh(new T.PlaneGeometry(2,2),film));
  const size=new T.Vector2();
  function draw(scene,camera,overlay){
    renderer.render(scene,camera);
    if(!overlay)return;
    const clear=renderer.autoClear;
    renderer.autoClear=false;
    renderer.render(overlay.scene,overlay.camera);
    renderer.autoClear=clear;
  }
  return (scene,camera,mood,quality,auto,overlay)=>{
    if(quality===2||(!quality&&auto<.68)){
      draw(scene,camera,overlay);return;
    }
    renderer.getDrawingBufferSize(size);
    const samples=quality===1?4:2;
    if(target.samples!==samples){target.dispose();target.samples=samples;}
    target.setSize(size.x,size.y);
    u.pixel.value.set(1/size.x,1/size.y);
    u.clip.value.set(camera.near,camera.far);
    const h=Math.tan(camera.fov*Math.PI/360);
    u.angle.value.set(h*camera.aspect,h);
    u.expo.value=[1.04,1.22,1.68][mood];u.detail.value=auto<.8?0:1;
    renderer.setRenderTarget(target);draw(scene,camera,overlay);
    renderer.setRenderTarget(null);renderer.render(panel,cam);
  };
}
