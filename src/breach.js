import {Box3,Vector3} from 'three';

// Signed samples live on touched panels only. The two edge samples on adjacent
// panels must be evaluated in the same plane coordinates to avoid a grid seam.
export const SIDE=32;
const N=SIDE-1, count=SIDE*SIDE;
// A damaged sheet uses x/z instead of the facade's width/height frame.
export function sheet(p){
  return p.type==='roof'&&!p.faceAxis||p.type==='slab'&&!p.joint;
}
export function surface(p,x,z){
  if(p.grade?.top)return p.grade.top(x,z);
  return p.y+p.h*.5+(p.grade?p.grade.x*(x-p.x)+p.grade.z*(z-p.z):0);
}
export function intact(p,x,z){
  if(!p.cut?.deck)return true;
  const u=Math.min(N,Math.max(0,(x-p.bounds.min.x)*N/p.w));
  const v=Math.min(N,Math.max(0,(z-p.bounds.min.z)*N/p.d));
  const i=Math.min(N-1,Math.floor(u)),j=Math.min(N-1,Math.floor(v)),k=i+j*SIDE;
  const a=u-i,b=v-j,f=p.cut.values;
  return (1-b)*((1-a)*f[k]+a*f[k+1])+b*((1-a)*f[k+SIDE]+a*f[k+SIDE+1])>0;
}
function sample(p,axis,u,v,point,r,depth,deck){
  const a=u-point[axis],b=v-(deck?point.z:point.y);
  if(deck){
    const y=surface(p,u,v);
    depth=Math.max(0,point.y-y,y-p.h-point.y);
  }
  const d=Math.hypot(a,b,depth),t=Math.atan2(b,a);
  const seed=point.x*.714+point.z*.93+point.y*1.32;
  // Several spatial scales keep the main outline broad with smaller chips at the lip.
  const radial=.933+.059*Math.sin(t*5+seed)+.045*Math.cos(t*9-seed*1.7)
    +.043*Math.cos(t*16+seed*.6);
  const grain=.093*Math.sin(u*11.5+v*4.4)*Math.cos(v*13.12-u*8.55)
    +.066*Math.sin(u*19.17-v*16.2+seed)+.1*Math.cos(u*6+v*8)*Math.sin(v*8.45);
  return d-r*radial+grain*Math.min(1,r*.55);
}
function profile(p,values,axis,normal){
  const deck=normal==='y',vertical=deck?'z':'y';
  const {min,max}=p.bounds,width=max[axis]-min[axis],du=width/N,dy=(deck?p.d:p.h)/N;
  const strips=[],segments=[];
  const at=(i,j)=>values[j*SIDE+i];
  const point=(x,y)=>{
    const v=new Vector3(p.x,p.y,p.z);
    v[axis]=min[axis]+x*du;v[vertical]=min[vertical]+y*dy;
    if(deck)v.y=surface(p,v.x,v.z)-p.h*.5;
    return v;
  };
  function triangle(a,b,c,ax,ay,bx,by,cx,cy){
    if((a>0)===(b>0)&&(a>0)===(c>0))return;
    // Rotate the odd-sign vertex to the front.
    if((a>0)===(b>0))return triangle(c,a,b,cx,cy,ax,ay,bx,by);
    if((a>0)===(c>0))return triangle(b,c,a,bx,by,cx,cy,ax,ay);
    const u=a/(a-b),v=a/(a-c);
    const start=point(ax+(bx-ax)*u,ay+(by-ay)*u);
    const end=point(ax+(cx-ax)*v,ay+(cy-ay)*v);
    segments.push([start,end]);
  }
  // Thin horizontal collision runs follow the interpolated zero crossings.
  // One broad-phase box still covers all the runs of a single window bay.
  for(let j=0;j<N;j++){
    let start=null;
    function push(end){
      if(start===null)return;
      const box=new Box3(min.clone(),max.clone());
      box.min[axis]=min[axis]+du*start;box.max[axis]=min[axis]+du*end;
      box.min[vertical]=min[vertical]+dy*j;box.max[vertical]=min[vertical]+dy*(j+1);
      if(end-start>.001)strips.push(box);
      start=null;
    }
    for(let i=0;i<N;i++){
      const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);
      triangle(a,b,c,i,j,i+1,j,i+1,j+1);
      triangle(a,c,d,i,j,i+1,j+1,i,j+1);
      const left=a+d,right=b+c;
      if(left>0&&start===null)start=i;
      if((left>0)!==(right>0)){
        const m=i+left/(left-right);
        if(left>0)push(m);else start=m;
      }
    }
    push(N);
  }
  return {segments,strips,normal,axis,deck};
}
// null means no newly exposed surface, false means no useful remnant.
export function carve(p,point,r){
  const deck=sheet(p),axis=p.faceAxis||(deck||p.w>p.d?'x':'z'),norm=deck?'y':axis==='x'?'z':'x',min=p.bounds.min;
  const depth=Math.max(0,Math.abs(point[norm]-p[norm])-(p[norm]-min[norm]));
  const old=p.cut,values=new Float32Array(count);
  let loss=0,remaining=0;
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
    const k=i+j*SIDE,prev=old?.values[k]??2;
    const signed=sample(p,axis,min[axis]+(p.bounds.max[axis]-min[axis])*i/N,deck?min.z+p.d*j/N:min.y+p.h*j/N,point,r,depth,deck);
    const val=values[k]=Math.min(prev,signed);
    if(val>0)remaining++;
    else if(prev>0)loss++;
  }
  if(!loss)return null;
  if(remaining<count*(deck?.005:.027))return false;
  const shape=profile(p,values,axis,norm);
  if(!shape.strips.length)return false;
  return {...shape,values,loss:loss/count,remaining:remaining/count};
}
