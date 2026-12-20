import * as T from 'three';

// The same instanced camera-facing shader handles rocket exhaust and the fast
// flash at the centre of an impact. The instance colour encodes time and phase.
const vertexShader=`
  varying vec2 q;
  varying vec3 phase;
  void main() {
    q=uv*2.-1.;
    phase=instanceColor;
    gl_Position=projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
  }`;
const fragmentShader=`
  varying vec2 q;
  varying vec3 phase;
  float rand(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*.1031);
    p3 += dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(rand(i),rand(i+vec2(1.,0.)),f.x),
               mix(rand(i+vec2(0.,1.)),rand(i+vec2(1.)),f.x),f.y);
  }
  float turbulence(vec2 p){
    mat2 spin=mat2(1.67,1.18,-1.18,1.67);
    float f=.52*noise(p);
    p=spin*p+18.36; f+=.27*noise(p);
    p=spin*p+7.; f+=.14*noise(p);
    return f+.07*noise(spin*p);
  }
  void main(){
    float t=phase.x,d=length(q);
    if(d>1.) discard;
    vec2 uv=q*(3.45-t*1.25)+phase.y*18.78;
    uv.y-=t*2.3;
    float n=turbulence(uv+noise(uv+phase.y*32.)*1.13);
    float v=1.-d*1.45+(n-.5)*1.56+.41*(1.-t)-t*.92;
    float a=smoothstep(-.19,.07,v)*(1.-smoothstep(.62,1.,d))*(1.-smoothstep(.65,1.,t));
    vec3 c=mix(vec3(.11,.018,.005),vec3(1.,.098,.005),smoothstep(-.11,.16,v));
    c=mix(c,vec3(1.,.48,.025),smoothstep(.06,.42,v));
    c=mix(c,vec3(1.,.98,.6),smoothstep(.31,.72,v));
    c+=vec3(.5,.36,.185)*max(v-.52,0.);
    gl_FragColor=vec4(c,a);
    #include <colorspace_fragment>
  }`;
export class Flames{
  constructor(scene){
    const material=new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false});
    this.mesh=new T.InstancedMesh(new T.PlaneGeometry(),material,24);
    this.mesh.frustumCulled=false;this.mesh.renderOrder=6;this.mesh.count=0;
    this.mesh.setColorAt(0,new T.Color());
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(this.mesh);this.fire=[];
    this.temp=new T.Object3D();this.phase=new T.Color();
  }
  add(p,size,life,velocity,delay=0){
    this.fire.push({p:p.clone(),size,life,velocity,t:-delay,angle:Math.random()*6.28});
  }
  burst(p){
    const R=Math.random;
    this.add(p,7.7,.57,new T.Vector3(0,1.8,0));
    for(let i=0;i<6;i++){
      const a=6.28*i/6;
      this.add(p,2.3+R()*2.65,.36+R()*.39,new T.Vector3(Math.cos(a)*4,1+R()*5,Math.sin(a)*4),.015+R()*.038);
    }
  }
  update(dt,camera){
    const m=this.mesh,o=this.temp;
    m.count=0;
    for(let i=this.fire.length-1;i>=0;i--){
      const b=this.fire[i];b.t+=dt;
      if(b.t>=b.life){this.fire.splice(i,1);continue;}
      if(b.t<0||m.count>=24)continue;
      const f=b.t/b.life;
      o.position.copy(b.p).addScaledVector(b.velocity,b.t*(1.-f*.33));
      o.quaternion.copy(camera.quaternion);o.rotateZ(b.angle*.83+f*.15);
      o.scale.setScalar(b.size*(.1+.9*(1.-Math.exp(-10*f))));
      o.updateMatrix();m.setMatrixAt(m.count,o.matrix);
      m.setColorAt(m.count++,this.phase.setRGB(f,b.angle,0));
    }
    if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
  }
  clear(){this.fire.length=this.mesh.count=0;}
}
