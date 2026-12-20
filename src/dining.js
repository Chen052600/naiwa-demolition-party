import {incline} from './world.js';
import {escalators} from './escalator.js';
// The first two refectories face east, three and four face south, five faces H12.
// All offsets use the entrance as the positive local z direction.
const W=3.3,H=3.28,white=0xe7e4dc,pale=0xddceba,red=0xa94335,
      iron=0x383f43,claret=0x664040,glass=0xb6c8cc,slate=0x4d535a;
export const diningId=name=>['','第一餐厅','第二餐厅','第三餐厅','第四餐厅','第五餐厅'].indexOf(name);
// Door frames and canopy profiles vary independently of the upper glazing.
// They share the entrance panel's mask, including the handles and thresholds.
function entrance(box,id,i,n){
  const frame=[0,0x919997,0x474340,0xe0ded6,0xa52629,0x392d2b][id];
  const light=[0,0xd7e5eb,0x9baeb3,0xe8f0f8,0xf4faff,0xc3d4ce][id];
  const width=id===4?2.69:3.06,glazed=id===2||id===5,sections=glazed?3:2;
  const height=id===4?2.54:2.79;
  box(id===4?0x753a31:frame,0,0,0,W,H,.546,id===4?'brick':'render');
  box(light,0,height/2-H/2+.066,.302,width,height,.102,'window');
  for(let j=0;j<=sections;j++){
    const u=(j/sections-.5)*width;
    box(frame,u,height/2-H/2+.068,.438,id===4?.151:.082,height+.125,.174,'zinc');
  }
  for(const h of [.134,height+.081,height-.405])
    box(frame,0,h-H/2,.423,width+.115,.116,.146,'zinc');
  for(const s of [-1,1])box(0xc5c5bb,s*(glazed?.68:.182),-.553,.551,.052,.716,.085,'zinc');
  if(id===4){
    box(0xbd2b31,0,-1.601,1.015,2.34,.031,1.32,'render');
    box(0xabbcca,0,1.239,1.158,W,.074,1.803,'window');
    for(const t of [-1.503,1.503])box(0xc5c3ba,t,1.252,1.131,.047,.085,1.88,'zinc');
  }
  if(id===3){
    for(const s of [-1,1])box(white,s*1.562,0,.527,.158,H,.522,'render');
    box(white,0,1.449,.643,W,.314,.894,'render');
  }
  if(id===2)box(claret,0,1.454,.43,W,.31,.36,'render');
  if(id===1&&i===Math.floor(n/2)){
    box(0x555352,0,-.364,.804,.145,2.47,.143,'zinc');
    box(0x95aeb7,0,-.361,1.303,.097,2.42,1.673,'window');
    box(0xb2b1ae,0,.943,1.086,2.998,.135,1.754,'zinc');
  }
  return true;
}

export function diningWall(box,id,i,side,l,front,n,d,door){
  if(door)return entrance(box,id,i,n);
  const count=side?d-1:n,end=Math.min(i,count-i-1),u=Math.abs(i-(count-1)/2);
  const body=(c,mat='render')=>box(c,0,0,0,W,H,.59,mat);
  function pane(x,w,h,cols=2,frame=iron,y=0){
    box(frame,x,y,.307,w+.109,h+.114,.094);
    box(glass,x,y,.358,w,h,.056,'window');
    for(let j=1;j<cols;j++)box(frame,x+w*(j/cols-.5),y,.405,.058,h,.053);
    box(frame,x,y+h*.213,.408,w,.072,.056);
    box(0xbebbb1,x,y-h*.5-.081,.36,w+.21,.093,.34,'stone');
  }
  switch(id){
    case 1:{
      body(front&&i>=count-2||end===0?white:0xad4d3c);
      if(front&&i>=count-2)break;
      if(front||side){
        box(white,-1.31,0,.316,.68,H,.13,'render');
        if(end>0)pane(.28,2.09,l?1.79:2.25,3,white);
      }else if(i%3!==1)pane(0,1.63,1.43,2,white);
      if(!l)box(0x853d36,0,-1.47,.34,W,.34,.14);
      break;
    }
    case 2:{
      if(front&&end<2){
        body(end===0?white:red);
        box(red,i<n/2?.166:-.166,0,.378,W-.333,H,.17,'render');
        if(l===2)box(iron,0,1.48,.4,W,.23,.186);
      }else if(front){
        body(!l?0x544941:white);
        if(l===2)pane(0,3.17,2.17,4,white);
        if(l===1)pane(0,1.09,1.95,2,white);
        if(l===0)pane(0,2.78,2.42,3);
        if((i-2)%3===0)box(0x4f3935,-1.51,0,.521,.39,H,.65,'render');
        if(l===2)box(white,0,1.421,.498,W,.436,.497,'stone');
      }else if(side>0&&i>=count-5){
        body(iron);pane(0,3.22,3.1,3,slate);
      }else{
        body(0xaa392e);
        if(side||i%4!==1)pane(0,side?2.18:1.29,side?2.21:1.24,side?3:2,white);
        if(l===2)box(white,0,1.56,.289,W,.162,.34);
      }
      break;
    }
    case 3:{
      const tower=front&&i<2;
      body(tower||l===2?red:0xac4034);
      if(tower){
        if(i)pane(-.54,1.29,1.45,2,white);
      }else{
        pane(0,l===2?2.16:2.46,2.22,3,white);
        if(l<2)box(white,-1.42,0,.422,.38,H,.396,'render');
        if(l===1)box(white,0,1.48,.43,W,.316,.533);
      }
      if(l===2)box(white,0,1.526,.535,W,.235,.93);
      break;
    }
    case 4:{
      const light=front&&(end<2||l===2&&end<4)||side&&l===2;
      body(light?pale:0x704644,light?'stone':'brick');
      if(front&&i<2)break;
      if(front&&l===2&&i===3){
        pane(0,3.11,H-.17,4);
        for(let j=-2;j<=2;j++)box(0x747273,j*.657,0,.726,.085,H,.67);
      }else if(front&&l>0)pane(0,3.08,3.04,3);
      else if(side&&end<2){
        if(l===1)box(pale,0,0,.32,W,H,.086,'stone');
      }else{
        for(let k=-1;k<=1;k+=2)pane(k*.785,.77,l===2?2.49:1.74,1);
      }
      break;
    }
    case 5:{
      // The old flight shows a construction site here. Keep a small detached
      // building with a light cornice and the warm palette of the new court.
      body(l?0xa95742:0x63423a,l?'brick':'stone');
      if(front||side&&end>0)pane(0,2.91,l===1?2.38:2.13,3);
      else if(!side&&i%2)pane(0,1.5,1.54);
      box(pale,-1.52,0,.417,.26,H,.336,'stone');
      box(pale,0,1.436,.652,W,.408,1.16,'stone');
      break;
    }
  }
  return true;
}

// The enclosed side flights are sectional. Tiled covers rise towards each
// landing and rest on the same breakable piece as the glazing underneath.
function glazedStair(a,all,walls,s,far,n){
  const start=W*1.49,len=3.46*W,run=len/14,depth=3.12;
  for(let j=0;j<14;j++){
    const t=(j+.5)/14,x=s*(start+len*t),z=far+depth/2+.34;
    const q=Math.max(0,Math.min(1,(t-.12)/.71)),bottom=.52+2.42*q;
    const top=bottom+2.12,angle=t>.12&&t<.83?s*.29:0;
    const anchor=walls[0][2*Math.floor(n/2+x/W)];
    const p=a.block(x,top*.5,z,run,top,depth,'pier',red).rests(anchor);
    all.push(p);
    a.box(p,red,x,bottom*.5,z,run+.002,bottom,depth,'render');
    a.box(p,0x879298,x,bottom+1.07,z,run+.003,2.2,depth-.08,'window');
    for(const offset of [0,.72,1.95])a.box(p,white,x,bottom+offset,z+1.566,run+.082,.083,.087,'solid',0,0,angle);
    a.box(p,white,x-run*.47,bottom+.99,z+1.576,.065,2.12,.08);
    const tile=a.block(x,top+.025,z,run,.16,depth+.24,'roof',slate).rests(p);
    if(angle)incline(tile,0,-Math.tan(angle));
    all.push(tile);
    a.box(tile,slate,x,top+.025,z,run+.08,.16,depth+.24,'zinc',0,0,angle);
    for(let k=-1;k<=1;k++)a.box(tile,0x5b6169,x+k*run*.33,top+.13+angle*k*run*.33,z,.041,.076,depth+.22);
  }
}
function curvedFront(a,all,grid,n,far){
  // The glass sector turns the northeast corner of the second hall.
  const r=2.09*W,sweep=Math.PI/2;
  const count=12,span=r*sweep/count;
  for(let i=0;i<count;i++){
    const ang=(i+.5)*sweep/count;
    const x=W*n/2-r*.52+r*Math.sin(ang),z=far-r*.52+r*Math.cos(ang);
    const anchor=grid[0][(n-1)*2];
    let lower=anchor;
    for(let l=0;l<3;l++){
      const y=H*(l+.5);
      const p=a.block(x,y,z,.3+span*Math.cos(ang),H,.3+span*Math.sin(ang),'glass',0x657681).rests(lower);
      all.push(p);lower=p;
      a.box(p,0x7596a1,x,y,z,span+.023,H,.16,'window',0,ang);
      a.box(p,slate,x,y,z,.072,H,.24,'solid',0,ang);
      for(const dy of [1.57,.35])a.box(p,slate,x,y+dy,z,span+.04,.083,.24,'solid',0,ang);
      if(l===2)a.box(p,white,x,y+1.68,z,span+.14,.245,.44,'stone',0,ang);
    }
    // Fill the crescent between the corner and the curved parapet.
    for(let j=0;j<3;j++){
      const radius=r*(j+.5)/3;
      const u=W*n/2-r*.52+radius*Math.sin(ang),v=far-r*.52+radius*Math.cos(ang);
      a.box(lower,0x807b77,u,3*H+.057,v,(j+1)*span/3+.06,.146,r/3+.028,'render',0,ang);
    }
  }
}
function lantern(a,all,grid,n,far){
  const x=W*(1-n*.5),z=far-2.58,y=3*H+.093;
  const base=a.block(x,y+2.41,z,4.31,4.82,4.31,'pier',white).rests(grid[2][0],grid[2][2]);
  all.push(base);
  a.put(base,'pole','render',white,x,y+2.42,z,2.58,4.84,2.58,0,Math.PI/8);
  for(let i=0;i<8;i++){
    const ang=i*Math.PI/4,s=Math.sin(ang),c=Math.cos(ang);
    a.box(base,0xacaeac,x+s*2.404,y+2.77,z+c*2.404,1.49,3.53,.07,'solid',0,ang);
    for(let j=0;j<16;j++)a.box(base,0xd9dbd9,x+s*2.46,y+1.23+j*.203,z+c*2.46,1.53,.058,.11,'solid',0,ang);
  }
  for(const h of [.17,4.77])a.put(base,'pole','solid',white,x,y+h,z,2.74,.29,2.74,0,Math.PI/8);
  a.put(base,'cone','zinc',slate,x,y+6.51,z,2.75,3.32,2.75);
  a.post(base,slate,x,y+8.42,z,.079,1.05);
}

export function diningEntrance(a,all,wing,grid,far){
  const [, ,n,,levels,name]=wing,id=diningId(name);
  if(id===1)for(const s of [-1,1])glazedStair(a,all,grid,s,far,n);
  if(id===2)curvedFront(a,all,grid,n,far);
  if(id===3)lantern(a,all,grid,n,far);
  if(id===4)escalators(a,all,grid,far);
  let mounted;
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*W,dist=Math.abs(x/W),edge=Math.min(i,n-i-1);
    const ground=grid[0][2*i],upper=grid[1]?.[2*i],top=grid[levels-1][2*i];
    const slab=(p,c,y,d,h=.177)=>{
      const b=a.block(x,y,far+d/2,W,h,d,'slab',c).rests(p);
      all.push(b);
      a.box(b,c,x,y,far+d/2,W+.005,h,d,'stone');
      a.box(b,white,x,y,far+d,W,.263,.095);
      return b;
    };
    if(id===1&&dist<1.5||id===2&&edge>1||id===5&&dist<2){
      const depth=id===1?3.85:id===2?2.95:3.1;
      const p=slab(ground,id===5?claret:white,H-.132,depth);
      if(id===5){
        for(let j=-2;j<=2;j++)a.box(p,0xbf916c,x+j*.66,H+.16,far+1.646,.077,.15,3.18);
      }
      if(edge===Math.floor(n/2)-1&&id===1||id===2&&(i-2)%3===0&&dist>1.3)
        a.post(p,id===1?white:claret,x+(id===1?Math.sign(x)*1.39:-1.51),1.58,far+depth-.33,id===1?.095:.24,3.16);
    }
    if(id===3&&i>=2){
      const d=2.88+2.12*Math.sin(Math.PI*(i-2)/(n-3));
      const terrace=slab(upper,white,2*H-.09,d,.26);
      a.box(top,slate,x,3*H-.227,far+.96,W,.158,1.47,'zinc',.45);
      for(const l of [0,1]){
        const y=(l+.5)*H;
        if(dist>=1.3){
          const p=a.block(x,y,far+d-.17,W,H,.52,'wall',red).rests(grid[l][2*i]);
          p.facade=true;p.angle=0;all.push(p);
          a.box(p,red,x,y,far+d-.24,W,H,.39,'render');
          a.box(p,glass,x,y,far+d-.018,2.39,2.36,.109,'window');
          for(const s of [-1,1])a.box(p,white,x+s*1.43,y,far+d,.39,H,.47);
          for(const v of [-.44,.44])a.box(p,white,x+v,y,far+d+.069,.08,2.36,.08);
          a.box(p,white,x,y+.52,far+d+.082,2.42,.084,.083);
          const side=i<7?1:-1;
          const cheek=a.block(x+W/2*side,y,far+d/2,.14,H,d,'wall',red).rests(p);
          cheek.facade=true;cheek.angle=side*Math.PI/2;all.push(cheek);
          a.box(cheek,red,x+W/2*side,y,far+d/2,.14,H,d,'render');
        }
      }
      if(i>n-6){
        a.box(terrace,red,x,2*H+.49,far+1.529,W,1.09,2.63,'render');
        a.box(terrace,glass,x,2*H+.57,far+2.864,W-.14,.67,.052,'window');
        a.box(terrace,slate,x,2*H+1.09,far+1.554,W,.182,2.81,'zinc');
      }else if(i%2===0){
        a.box(terrace,white,x,2*H+.39,far+1.27,1.074,.74,.62);
        a.box(terrace,0x777775,x,2*H+.39,far+1.6,.78,.57,.066);
      }
    }
    if(id===4){
      const roof=slab(top,pale,levels*H-.13,5.35,.49);
      a.box(roof,pale,x,levels*H-.347,far+5.21,W,.445,.308,'stone');
      if(i<2){
        const pier=a.block(x,levels*H/2,far+2.41,W,levels*H,4.86,'pier',pale).rests(ground);
        pier.facade=true;pier.angle=0;pier.faceAxis='x';all.push(pier);
        if(i===1)mounted=pier;
        a.box(pier,pale,x,levels*H/2,far+2.41,W,levels*H,4.86,'stone');
      }else{
        const post=i===2||i===5||i===8||i===11||i===13||i===15;
        if(post){
          const h=i===8?2*H:3*H;
          const p=a.block(x-1.49,3*H-h/2,far+4.82,.54,h,.72,'pier',claret).rests(ground);
          all.push(p);
          a.box(p,claret,x-1.49,3*H-h/2,far+4.82,.54,h,.72,'brick');
        }
        if(i===2||i>=6&&i<=9||i>=13){
          const level=i===2||i>=13?2:1;
          const landing=slab(level===2?top:upper,pale,level*H-.145,5.09,.29);
          landing.deck=true;landing.stair=true;
          if(i===2){
            for(let k=0;k<8;k++)a.box(landing,0x8d9091,x-1.41+.404*k,2.48*H,far+4.88,.1,H-.24,.41,'zinc',0,-.37);
          }else{
            a.box(landing,0x97aeb0,x,level*H+.49,far+5,W,.98,.081,'window');
            for(let j=-1;j<=1;j++)a.box(landing,iron,x+j*1.49,level*H+.49,far+5.051,.045,1.01,.047);
            a.box(landing,iron,x,level*H+1,far+5.049,W,.054,.07);
          }
        }
        if(i>=3&&i<=5||i>=10&&i<=12){
          const y=i<=5?H*1.5:H*.5,a0=-Math.atan(H/(3*W));
          const h=y-Math.tan(-a0)*(x+(i<=5?11.55:-11.55));
          a.box(upper,pale,x,h-.178,far+4.871,W/Math.cos(a0)+.03,.327,.326,'stone',0,0,a0);
        }
        if(dist<1.4){
          for(const u of [-1.15,0,1.15])a.box(ground,0x9e2025,x+u,1.22,far+.52,.109,2.42,.13);
          a.box(ground,0x9e2025,x,2.48,far+.52,2.4,.185,.15);
          a.box(upper,0x9e2025,x+Math.sign(x)*1.44,H+1.31,far+.34,.137,2.6,.14);
        }
      }
    }
  }
  // Only the three walls with visible vertical lettering carry a name.
  if(![1,2,4].includes(id))return;
  const key='refectory-'+id,h=levels*H;
  const owner=mounted||grid[levels-1][id===1?2*(n-1):2];
  a.banner(key,256,800,(c,w,h)=>{
    c.font='bold 144px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=id===2?'#d2af84':'#842330';
    [...name].forEach((ch,i)=>c.fillText(ch,w*.423,h*(i*.238+.143)));
    c.fillRect(205,33,4,723);
    const sub=['','The First Canteen','The Second Canteen','','The Fourth Canteen'];
    c.translate(231,583);c.rotate(Math.PI/2);
    c.font='24px Georgia';c.fillText(sub[id],0,0,266);
  });
  const x=id===1?(n*.5-.57)*W:(1.319-n*.5)*W;
  a.label(owner,key,x,h*.617,far+(id===4?4.87:.522),1.63,Math.min(4.9,h*.688));
}

export function diningRoof(a,p,id,i,n,k,chunks,s,x,y,z,step){
  const edge=Math.min(i,n-i-1);
  if(id===2&&!k&&(edge===0||edge===1)){
    for(const side of [-1,1]){
      const u=x+(i<n/2?-1:1)*(edge===0?1.455:-1.455);
      const v=z+side*(step*.5-.18);
      a.box(p,white,u,y+1.065,v,.284,2.13,.285);
      for(const dy of [1.2,2.18])a.box(p,white,x,y+dy,v,W,.244,.276);
      if(side>0)a.box(p,white,u,y+2.18,z,.32,.268,step);
    }
  }
  if(id===4||id===5){
    a.box(p,slate,x-W*.5+.061,y+.016,z,.116,.031,step);
    a.box(p,slate,x,y+.017,z-step/2+.052,W,.033,.106);
  }
  if(id===3&&!k&&s===1&&i<3)return;
  const hood=id===1||id===2?edge===0&&k>0&&k%3!==0||edge===1&&s===-1&&k===2:id===4?s<0&&k===0:id===3?i%3===1&&k===1:edge===1&&!k;
  if(hood){
    const width=step>.8?1.48:.44;
    a.box(p,0x696c6c,x,y+.11,z,2.6,.22,width+.16);
    a.box(p,id===4?0x4780a8:0xa8a8a3,x,y+.641,z,1.75,.941,width,'zinc');
    a.box(p,0x848583,x+1.196,y+.72,z,.748,.584,.65,'zinc');
    a.post(p,0x444645,x-.298,y+1.15,z,.505,.149);
    a.post(p,0x999993,x-.298,y+1.23,z,.235,.088);
    for(let j=0;j<5;j++)a.box(p,iron,x,y+.354+j*.125,z+width/2,1.38,.037,.04);
    if(edge<2||id===4)a.box(p,0xa3a5a4,x,y+.416,z,.482,.536,step,'zinc');
  }
  if(s<0&&k===0&&(id===3||id===4)&&edge<2){
    a.box(p,id===3?red:pale,x,y+.933,z,W,1.853,step-.24,'render');
    a.box(p,white,x,y+1.88,z,W,.17,step);
  }
}
