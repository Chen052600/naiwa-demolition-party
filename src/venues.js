import {canvasTexture} from './art.js';
import {MODEL,BAY} from './places.js';
import {rng} from './world.js';
const H=3.28,W=3.3,PI=Math.PI;

// A playable-scale indoor court. Supports remain tied to the gallery panels.
export function sportsHall(a,cx,cz,far,n,grid){
  const paint=rng(1621),length=2*far*MODEL,width=n*BAY;
  const pitch=a.floor(cx,cz,length-.68,width-.68,.048,0xfff3dd);
  pitch.material.map=canvasTexture(1536,960,(c,w,h)=>{
    c.fillStyle='#b8895b';c.fillRect(0,0,w,h);
    for(let j=0;j<120;j++){
      for(let k=-1,off=paint()*110;k<15;k++){
        const tint=paint();
        c.fillStyle='rgba(251,210,148,'+(.29+.28*tint)+')';c.fillRect(k*110+off,j*8,109.6,7.61);
      }
    }
    c.fillStyle='#314e61';c.fillRect(44,60,w-88,h-120);
    c.fillStyle='#cf9e6d';c.fillRect(93,110,w-186,h-220);
    c.strokeStyle='#fff9e6';c.lineWidth=4;c.strokeRect(93,110,w-186,h-220);
    c.beginPath();c.moveTo(w/2,110);c.lineTo(w/2,h-110);c.stroke();
    c.beginPath();c.arc(w/2,h/2,94,0,2*PI);c.fillStyle='#84412e';c.fill();c.stroke();
    c.fillStyle='#f3dfbd';c.font='bold 54px Arial';c.textAlign='center';c.fillText('YIT',w/2,h/2+17);
    for(const s of [-1,1]){
      c.save();c.translate(w/2,h/2);c.scale(s,1);
      c.fillStyle='#36556f';c.fillRect(410,-126,264,252);c.strokeRect(410,-126,264,252);
      c.beginPath();c.arc(410,0,95,0,2*PI);c.stroke();
      c.beginPath();c.arc(604,0,319,PI/2,PI*1.5);c.lineTo(672,-319);c.stroke();
      c.restore();
    }
  });
  // Long walls, upper ribbon windows, ribs and lighting, visible from inside.
  for(let l=0;l<3;l++)for(let i=0;i<grid[l].length;i++){
    const p=grid[l][i],y=(l+.5)*H;
    if(p.joint)continue;
    if(i>=2*n){
      const k=Math.floor((i-2*n)*.5),s=i%2?1:-1;
      const x=s*(n*W*.5-.693),z=(k+.5)*W-far;
      if(l){
        a.box(p,0xc8c8c0,x,y,z,.15,H,W);
        if(l===2){
          a.box(p,0x8ea8b0,x-s*.102,y+.12,z,.091,1.89,W-.19,'window');
          a.box(p,0x4d565b,x-s*.18,y+.1,z,.1,1.9,.093);
          a.box(p,0xfff6ca,x-s*.35,y+1.23,z,.36,.075,1.88,'shine');
        }
        if(l===1)a.box(p,0x39526b,x-s*.2,y-1.11,z,.29,.91,W);
      }
      a.box(p,0x787b78,x-s*.178,y,z-1.57,.33,H,.192);
      if(l===0){
        a.box(p,0x819ea7,x,y,z,.126,2.57,W-.25,'window');
        for(let band=0;band<3;band++){
          const xx=x-s*(band*.644+.43),rise=(3-band)*.329;
          a.box(p,0x555759,xx,rise*.5,z,.677,rise,W);
          for(let t=-2;t<=2;t++)a.box(p,(k+band)%3?0x405e7a:0xa23c2b,xx,rise+.16,z+t*.64,.503,.277,.551);
        }
      }
    }else if(i%2===1&&l===2&&Math.abs(Math.floor(i/2)-(n-1)/2)<1.2){
      const x=((n-1)*.5-Math.floor(i/2))*W;
      a.box(p,0x222e38,x,y,-far+.35,W,2.45,.24);
      for(let q=0;q<6;q++)a.box(p,q%2?0xf9ba5e:0xd4e2e4,x+(q-2.5)*.39,y+.13,-far+.488,.18,.73,.043,'shine');
    }
  }
  for(const s of [-1,1]){
    const p=grid[1][Math.floor(n/2)*2+(s<0?1:0)],z=s*far*.8;
    a.bar(p,0x525f69,[0,5.15,s*(far-.1)],[0,3.53,z],.1);
    a.box(p,0xe4e6e1,0,3.25,z,2.13,1.29,.103);
    a.box(p,0x923620,0,3.1,z-s*.066,.885,.619,.051);
    a.box(p,0xdad8ce,0,3.1,z-s*.098,.738,.461,.054);
    const point=i=>[.304*Math.cos(i*PI/8),2.842,z-s*(.413+.304*Math.sin(i*PI/8))];
    for(let i=0;i<16;i++){
      const q=point(i);a.bar(p,0xc94a23,q,point(i+1),.03);
      a.bar(p,0xeee9d6,q,[q[0]*.74,2.34,q[2]],.009);
    }
  }
}

// The conference hall has a circular plan. Five chord bays per quadrant
// share a curved coping. Roof strips meet the corresponding perimeter bays.
export function auditorium(a,cx,cz,name,levels,n){
  const radius=n*3.3*.5,W=radius/(2.5*Math.SQRT2);
  const edge=x=>Math.sqrt(Math.max(0,radius*radius-x*x));
  const grid=[],all=[],bases=[];
  for(let l=0;l<levels;l++){
    const row=[],y=H*(l+.5);
    for(let k=0;k<4;k++){
      a.frame(cx,cz,k*PI/2,MODEL);
      for(let i=-2;i<=2;i++){
        const x=i*W,left=edge(x-W/2),right=edge(x+W/2),z=(left+right)*.5;
        const theta=Math.atan2(left-right,W),s=Math.sin(theta),c=Math.cos(theta);
        const p=a.block(x,y,z,W,H,Math.abs(left-right)+.42,'glass',0x9eacb2);
        p.facade=true;p.angle=k*PI/2+theta;p.edges=[];
        if(l){
          const prev=grid[l-1],j=row.length;
          p.rests(prev[j],prev[(j+1)%20],prev[(j+19)%20]);
          p.edges.push(prev[j]);prev[j].edges.push(p);
        }else bases.push(p);
        const width=Math.hypot(left-right,W);
        const box=(color,u,v,w,b,h,d,mat='solid')=>a.box(p,color,x+c*u+s*w,y+v,z-s*u+c*w,b,h,d,mat,0,theta);
        const door=k===0&&l===0&&!i;
        box(0x9dabad,0,0,0,width+.016,H,.36,'window');
        for(let m=0;m<5;m++)box(0xbdbdb7,width*(m/5-.5),0,.213,.096,H,.155);
        for(const sign of [-1,1])box(0xd9d6ce,0,sign*1.405,0,width+.086,.48,.723);
        if(!l&&!door)box(0x827c76,0,-.789,.097,width,1.74,.31);
        if(l===levels-1){
          box(0xc4c4c1,0,1.748,0,width+.135,.86,.652);
          box(0xededdf,0,2.176,0,width+.156,.127,.73);
        }
        row.push(p);all.push(p);
      }
    }
    row.forEach((p,i)=>p.edges.push(row[(i+1)%20],row[(i+19)%20]));
    grid.push(row);
  }
  a.frame(cx,cz,0,MODEL);
  const row=grid.at(-1),y=H*levels;
  const slices=64,dx=2*radius/slices;
  for(let j=0;j<slices;j++)for(const s of [-1,1]){
    const x=(j+.5)*dx-radius;
    // The cap follows the 20-sided curtain instead of spilling over a circular edge.
    let end=0;
    for(let i=0;i<5;i++){
      const a1=edge((i-2.5)*W),a2=edge((i-1.5)*W);
      if(Math.abs(x-(i-2)*W)<=W/2)end=a1+(a2-a1)*(x/W-i+2.5);
      if(Math.abs(x)>2.5*W&&i>=2&&Math.abs(x)<=a1&&Math.abs(x)>=a2)
        end=(i-2.5+(Math.abs(x)-a1)/(a2-a1))*W;
    }
    const owner=row.reduce((b,v)=>Math.hypot(v.x-cx-x*MODEL,v.z-cz-s*end*MODEL)<Math.hypot(b.x-cx-x*MODEL,b.z-cz-s*end*MODEL)?v:b);
    const p=a.block(x,y,s*end*.5,dx,.22,end,'roof',0x85817c).rests(owner);
    all.push(p);a.box(p,0x868581,x,y,s*end*.5,dx+.002,.22,end,'stone');
    if(Math.abs(x)<radius*.5){
      const z=s*radius*.71;
      a.box(p,0x7093a6,x,y+.219,z,dx+.002,.172,1.87,'window');
      if(j%3===0)a.box(p,0xdfdfda,x,y+.34,z,.07,.085,1.98);
    }
  }
  a.world.structure(bases,all,name);
}
