import {incline} from './world.js';
import {X,Z} from './places.js';

// West edge of the east track. Local +z faces the pitch and +x goes north.
export function grandstand(a){
  const width=4.38,depth=.91,rows=11,white=0xe5e3de,rail=0xbcbec3;
  const colors=[white,0xeab324,0x2d66a8,0x313135,0xc73242];
  const patterns=[[2,4,1,0,3],[0,1,3,0,2],[4,2,0,1,0],[3,0,1,2,4]];
  const bases=[],all=[];
  const add=(...args)=>{const p=a.block(...args);all.push(p);return p;};
  a.frame(X(599.5),Z(968),Math.PI/2);
  const barrier=(p,x,y,z,w)=>{
    a.box(p,rail,x,y+.91,z,w,.055,.053);
    for(let j=0;j<5;j++)a.box(p,rail,x+(j-2)*w/5,y+.45,z,.036,.9,.036);
  };
  for(const dir of [-1,1])for(let k=0;k<10;k++){
    const x=dir*((k+3)*width),aisle=k===1||k===6||k===9;
    for(let j=0;j<rows;j++){
      const top=(j+1)*.422,z=-(j+.5)*depth;
      if(aisle){
        for(const t of [-1,1]){
          const h=t<0?top:top-.211;
          const stair=add(x,h/2,z+t*depth/4,width,h,depth/2,'step',0xd5aa26);
          bases.push(stair);stair.stair=true;
          a.box(stair,0xe2b11c,x,h/2,z+t*depth/4,width,h,depth/2);
          a.box(stair,0xb23c39,x,h+.012,z+t*depth/4,2.25,.024,depth*.45);
          if(j===rows-1&&t<0)barrier(stair,x,h,-rows*depth,width);
        }
        continue;
      }
      const tint=colors[patterns[(k+(dir>0?1:0))%4][Math.floor(j/2.3)]];
      const tier=add(x,top*.5,z,width,top,depth,'step',tint);
      bases.push(tier);
      a.box(tier,0xa7a4a0,x,top*.5,z,width,top,depth,'stone');
      a.box(tier,tint,x,top-.125,z+.053,width,.28,depth-.07);
      for(let col=-3;col<=3;col++){
        const u=x+col*width/7;
        a.box(tier,tint,u,top+.063,z,.601,.12,.52);
        a.box(tier,tint,u,top+.21,z-.278,.598,.34,.087,'solid',-.12);
      }
      if(j===rows-1)barrier(tier,x,top,-rows*depth,width);
    }
  }
  const canopy=[];
  for(let i=-2;i<=2;i++){
    const x=i*width,y=1.68;
    const stage=add(x,y/2,-1.98,width,y,3.96,'pier',0x245692);
    bases.push(stage);
    a.box(stage,i===2?0xc93636:0x235698,x,y/2,-1.98,width,y,3.96);
    a.box(stage,0xf5bd26,x,y-.086,-1.98,width,.19,4.03);
    barrier(stage,x,y,-.16,width);
    const rear=add(x,3.12,-6.95,width,6.24,6.02,'pier',white);
    bases.push(rear);
    a.box(rear,white,x,3.12,-6.95,width,6.24,6.02,'stone');
    if(i===-2)a.box(rear,0xb8b4aa,x-1,2.82,-3.91,1.12,2.24,.094);
    const deck=add(x,6.36,-6.95,width,.24,6.02,'slab',0xb5aea4).rests(rear);
    deck.deck=true;a.box(deck,0xb5aea4,x,6.36,-6.95,width,.24,6.02);
    barrier(deck,x,6.48,-4,width);
    for(let j=0;j<2;j++)for(let k=-1;k<=1;k++){
      const z=-5.3-2.3*j,u=x+k*1.19;
      a.box(deck,0x3d454d,u,6.92,z,.76,.14,.66);
      a.box(deck,0x3d454d,u,7.16,z-.29,.76,.49,.12);
      a.box(deck,0x626263,u,6.7,z,.22,.44,.22);
    }
    canopy.push(deck);
  }
  // Tension mast, stays and six transverse ribs. Every strip's sloped
  // collider and zinc membrane use the same endpoints.
  const arc=t=>9.38+1.18*(1-t*t);
  for(let j=0;j<=5;j++){
    const x=(j-2.5)*width;
    const post=add(x,9.88,-8.62,.136,6.81,.136,'metal',rail).rests(canopy[Math.min(j,4)]);
    a.post(post,rail,x,9.88,-8.62,.068,6.81);
    for(const t of [-1,1])a.bar(post,rail,[x,13.21,-8.62],[x,arc(t),-6.68+t*4.03],.034);
    for(let k=0;k<6;k++){
      const t=k/3-1,q=t+1/3;
      a.bar(post,rail,[x,arc(t),-6.68+t*4.03],[x,arc(q),-6.68+q*4.03],.074);
      if(j===5)continue;
      const z=-6.68+(t+q)*2.015,h=(arc(t)+arc(q))/2,d=8.06/6,g=(arc(q)-arc(t))/d;
      const p=add(x+width/2,h,z,width,.13,d,'roof',0xf5f3ec).rests(post);
      incline(p,g,0);
      a.box(p,0xf5f3ec,x+width/2,h,z,width,.13,d*Math.hypot(1,g)+.01,'zinc',-Math.atan(g));
    }
  }
  a.world.structure(bases,all,'东操场主席台');
  a.frame();
}
