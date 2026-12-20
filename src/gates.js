import {X,Z} from './places.js';
const red=0xbb3e34, pale=0xf4dbbd, granite=0x736476, bronze=0x6f4443, ivory=0xffedcf;
const navy=0x32394e, blue=0x87c9e1, brick=0xc46746, dark=0x433144;
function university(a){
  for(const east of [false,true])a.banner(east?'gold':'title',1536,288,(c,w,h)=>{
    c.textAlign='center';c.textBaseline='middle';
    c.shadowColor=east?'#0b1128':'#6e221e52';c.shadowOffsetY=east?6:3;c.shadowBlur=3;
    c.fillStyle=east?'#ffda75':'#9c2a27';
    c.font='bold 174px STXingkai, STKaiti, KaiTi, "Microsoft YaHei", serif';
    const name='燕京理工学院';
    for(let i=0;i<name.length;i++)c.fillText(name[i],w/2+(i-2.5)*(east?224:185),102);
    c.font=east?'italic bold 69px Georgia,serif':'bold 63px "Times New Roman",serif';
    c.fillText(east?'Yanching Institute of Technology':'YANCHING INSTITUTE OF TECHNOLOGY',w/2,245,1440);
  });
}
function turnstiles(a,x,z,w){
  for(let j=-1;j<=1;j++){
    const u=x+j*w;
    const p=a.block(u,.54,z,.34,1.08,1.52,'metal',navy);
    a.box(p,navy,u,.5,z,.31,1,1.48);
    a.box(p,0x72829a,u,1,z,.36,.14,1.55);
    a.box(p,0x2ce4c9,u,.89,z+.755,.19,.06,.025,'shine');
  }
}
function south(a){
  a.frame(0,64,0);
  const piers=[],bases=[],all=[];
  for(const s of [-1,1]){
    for(const outer of [false,true]){
      const x=s*(outer?14.5:6.65),w=outer?2.3:3;
      const p=a.block(x,3.25,0,w,6.5,4.3,'pier',pale);
      piers.push(p);bases.push(p);all.push(p);
      a.box(p,pale,x,3.25,0,w,6.5,4.3);
      a.box(p,granite,x,.46,0,w+.06,.92,4.4);
      a.box(p,bronze,x,.935,0,w+.08,.06,4.43);
      for(const face of [-1,1]){
        const z=face*2.16;
        if(!outer){
          a.box(p,0x603e48,x,3.41,z,1.94,6.22,.084);
          a.box(p,0xc99888,x,3.52,z+.048*face,1.76,5.92,.05);
          for(const n of [-1,1]){
            a.box(p,0xe5baa7,x+n*.445,3.61,z+.08*face,.816,5.63,.04);
            for(let i=0;i<6;i++)a.box(p,0xc19687,x+n*(.38+i*.068),3.61,z+face*.115,.018,5.63,.03);
          }
          a.box(p,0x624046,x,3.48,z+.10*face,.065,5.99,.044);
          for(let i=0;i<5;i++)a.box(p,0x65454c,x,1.1+i*1.26,z+.132*face,1.86,.052,.026);
        }else{
          a.box(p,ivory,x-.51*s,3.7,z,.44,5.5,.12);
        }
      }
      for(const side of [-1,1]){
        const e=x+side*(w/2+.021);
        a.box(p,red,e,3.61,0,.065,5.65,3.55);
        for(let j=-2;j<=2;j++)a.box(p,0x802a28,e+.04*side,3.59,j*.85,.058,5.72,.12);
      }
    }
    turnstiles(a,10.73*s,.24,1.67);
    const wall=a.block(18.5*s,1.42,0,5.7,2.84,1.2,'wall',pale);
    a.box(wall,pale,18.5*s,1.44,0,5.7,2.88,1.2);
    a.box(wall,granite,18.5*s,.38,0,5.77,.76,1.28);
    a.box(wall,ivory,18.5*s,2.86,0,5.82,.25,1.37);
  }
  // Each span can fall independently when the two neighboring piers disappear.
  for(let i=-1;i<=1;i++){
    const x=i*11.926,w=i?7.32:16.53;
    const roof=a.block(x,i?7.99:8.116,0,w,i?3.06:3.33,i?4.82:5.05,'roof',pale);
    roof.rests(...(i===0?[piers[0],piers[2]]:i<0?piers.slice(0,2):piers.slice(2)));
    all.push(roof);
    a.box(roof,pale,x,7.98,0,w,2.98,4.48);
    a.box(roof,0x723b3b,x,6.48,0,w,.12,3.97);
    a.box(roof,0xd3b095,x,7.15,0,w,.41,4.66);
    a.box(roof,ivory,x,7.47,0,w,.29,4.79);
    a.box(roof,0x99735c,x,7.66,0,w,.11,4.8);
    a.box(roof,pale,x,8.51,0,w,1.62,4.84);
    a.box(roof,ivory,x,9.28,0,w,.185,4.94);
    a.box(roof,0x806559,x,9.486,0,w,.088,4.84);
    for(let j=-1;j<=1;j++){
      a.box(roof,bronze,x,6.38,j*1.5,w,.13,.13);
      for(let k=-1;k<=1;k++)a.box(roof,0xffefbd,x+k*2.44,6.34,j*1.5,.31,.068,.42,'shine');
    }
    if(i===0){
      a.box(roof,ivory,0,8.79,0,16.5,1.95,5.06);
      a.box(roof,0x8a675a,0,9.785,0,16.54,.095,5.07);
      a.label(roof,'title',0,8.81,2.55,10.2,1.85);
      a.label(roof,'title',0,8.81,-2.55,10.2,1.85,Math.PI);
    }
  }
  a.world.structure(bases,all,'正南门');
}
function east(a){
  a.frame(X(1680),Z(596),Math.PI/2);
  const posts=[];
  const sign=a.block(-10.45,2.04,0,9.6,4.08,1.15,'wall',brick);
  a.box(sign,brick,-10.45,2.04,0,9.6,4.08,1.15,'brick');
  a.box(sign,0xe18a59,-10.45,4.05,0,9.76,.11,1.2);
  for(const side of [-1,1]){
    a.box(sign,navy,-9,1.74,side*.676,6.05,3.48,.22);
    a.label(sign,'gold',-9,1.94,side*.81,5.8,1.32,side<0?Math.PI:0);
    for(let j=0;j<34;j++)a.box(sign,0x606176,-11.7+j*.16,.34,side*.81,.05,.58,.07);
  }
  posts.push(sign);
  for(const x of [-13.1,-5.28,5.46,14.3]){
    const p=a.block(x,2.82,-.64,.32,5.64,3.6,'metal',navy);
    for(const z of [-2.1,.95])a.post(p,navy,x,2.84,z,.15,5.68);
    posts.push(p);
  }
  for(const s of [-1,1]){
    const x=10.86+s*.49;
    const p=a.block(x,5.47,-.3,.78,10.94,4.84,'pier',dark);
    a.box(p,0x6d4040,x,5.47,-.3,.78,10.94,4.84,'brick');
    for(let j=-1;j<=1;j++)a.box(p,dark,x+j*.29,5.49,2.14,.095,10.98,.15);
    a.box(p,navy,x,10.94,-.3,.83,.11,4.94);
    posts.push(p);
  }
  const room=a.block(7.64,1.75,-.31,4.55,3.5,3.55,'glass',blue);
  a.box(room,brick,7.64,.42,-.31,4.56,.84,3.56,'brick');
  a.box(room,0xffffff,7.64,2.1,-.31,4.43,2.54,3.51,'window');
  for(let j=0;j<=5;j++)a.box(room,navy,5.41+j*.886,2.1,-.31,.076,2.64,3.6);
  for(const y of [.8,1.24,3.32])a.box(room,navy,7.64,y,-.31,4.63,.1,3.66);
  const cap=a.block(7.54,3.889,-.26,5.4,.89,4.37,'roof',navy).rests(room);
  for(let j=0;j<4;j++)a.box(cap,j%2?navy:0x515a71,7.54,3.56+j*.219,-.26,5.4,.23,4.37);
  // Use three contiguous roof panels. A single long plate would undersample
  // the broken edge above the open middle bay.
  for(const s of [-1,0,1]){
    const x=10.51*s;
    const supports=s<0?posts.slice(0,3):s>0?posts.slice(3):[posts[2],posts[3]];
    const roof=a.block(x,5.84,-.3,10.51,.52,5.1,'roof',navy).rests(...supports);
    if(s)a.box(roof,0x475265,x,5.86,-.3,10.51,.47,5.05);
    else for(let i=-17;i<=17;i++)a.box(roof,navy,i*.3,5.8,-.32,.128,.22,4.48);
    for(const z of [-2.62,2.02]){
      a.box(roof,navy,x,5.83,z,10.51,.47,.51);
      a.box(roof,0x6a7280,x,6.032,z,10.51,.08,.55);
    }
  }
  for(const s of [-1,1])for(let j=0;j<6;j++){
    const x=s*(4.95-j*.146);
    const rail=a.block(x,.66,-1,.13,1.32,.45,'metal',navy);
    a.box(rail,navy,x,.66,-1,.105,1.32,.42);
    a.box(rail,0x8dabb7,x,1.25,-1,.127,.1,.435);
  }
  turnstiles(a,13.57,-.21,1.06);
  a.frame();
}
// The older southwest entrance is an interpretation of the stone school-name walls.
function southwest(a){
  a.frame(X(778),64);
  a.banner('motto',1200,180,(c,w,h)=>{
    c.font='bold 122px STXingkai, KaiTi, serif';c.fillStyle='#973a26';c.textAlign='center';
    c.fillText('勤奋创新　璞玉成器',w/2,132,w-24);
  });
  for(const s of [-1,1]){
    const x=s*10.4;
    const sign=a.block(x,1.96,0,9.84,3.92,2.35,'wall',0xebbe90);
    a.box(sign,0xe9c39b,x,1.96,0,9.84,3.92,2.35);
    a.box(sign,0xa07c68,x,.37,0,9.99,.74,2.47);
    a.box(sign,0xffdfbb,x,3.85,0,10,.23,2.52);
    a.label(sign,s===1?'title':'motto',x+s*.48,2.29,1.19,8.13,1.54);
    const pillar=a.block(5.79*s,3.37,-.13,1.26,6.74,2.91,'pier',0x9e6450);
    a.box(pillar,0xa95f43,5.79*s,3.37,-.13,1.27,6.74,2.91,'brick');
    for(const y of [1,6.35,6.69])a.box(pillar,0xeecfac,5.79*s,y,-.13,1.44,.165,3.1);
    for(let i=0;i<5;i++){
      const u=s*(4.9-i*.18);
      const slider=a.block(u,.66,0,.14,1.32,.43,'metal',navy);
      a.box(slider,navy,u,.66,0,.1,1.32,.4);
      a.box(slider,0x8dabb7,u,1.25,0,.15,.1,.43);
    }
  }
  a.frame();
}
function west(a){
  a.frame(X(255),64);
  a.banner('west',1024,213,(c,w,h)=>{
    c.fillStyle='#ffd693';c.font='bold 118px STXingkai, KaiTi, serif';c.textAlign='center';
    c.fillText('燕京理工学院',512,125);c.font='bold 38px Georgia';c.fillText('YANCHING INSTITUTE OF TECHNOLOGY',512,187);
  });
  const bases=[];
  for(const s of [-1,1]){
    const p=a.block(6.6*s,2.82,0,2.1,5.64,3.42,'pier',brick);
    bases.push(p);a.box(p,brick,6.6*s,2.85,0,2.1,5.7,3.4,'brick');
    for(const y of [.43,5.5])a.box(p,pale,6.6*s,y,0,2.25,y<1?.86:.35,3.58);
    for(let i=0;i<3;i++){
      const x=s*(8.8+2.4*i);
      const rail=a.block(x,1.25,0,2.4,2.5,.55,'metal',navy);
      a.box(rail,brick,x,.53,0,2.4,1.06,.6,'brick');
      a.box(rail,pale,x,1.09,0,2.4,.15,.69);
      for(let j=-2;j<=2;j++)a.post(rail,navy,x+j*.43,1.9,0,.042,1.6);
      a.box(rail,navy,x,2.44,0,2.41,.08,.09);
    }
  }
  const top=a.block(0,6.06,0,17,1.1,3.9,'roof',navy).rests(...bases);
  a.box(top,navy,0,6.09,0,17.4,1.1,3.92);
  a.box(top,0x8d9eb2,0,6.65,0,17.69,.18,4);
  a.label(top,'west',0,6.09,1.98,6,1.08);
  a.frame();
}
export function gates(a){
  university(a);
  for(const [name,build] of [['正南门',south],['东门',east],['西南门',southwest],['西门',west]]){
    const first=a.world.parts.length;
    build(a);
    for(const p of a.world.parts.slice(first)){
      // Deep piers need a front-facing cut even when their side is wider.
      // Thin metal rails keep their individual rigid break behaviour.
      if(p.type==='metal')continue;
      p.gate=name;p.angle=name==='东门'?Math.PI/2:0;
      if(p.type!=='roof'||p.h>2.5){
        p.facade=true;
        p.faceAxis=name==='东门'?'z':'x';
      }
      p.damageScale=p.type==='pier'?Math.min(.49,Math.max(.29,p[p.faceAxis]*.113)):
        p.type==='roof'?.695:p.type==='glass'?.447:.59;
    }
  }
}
