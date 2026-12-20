import {exterior,finishes} from './elevations.js';
import {stairsAt,openBay,skywalks,climbingWall,climbingSign} from './entrances.js';
import {arcade,bEntrance,inPassage} from './passages.js';
import {contactAt} from './links.js';
import {sportsHall,auditorium} from './venues.js';
import {panelDetail,frontage,westLetter} from './fronts.js';
import {diningEntrance,diningWall,diningId} from './dining.js';
import {cover} from './roofs.js';
import {rng} from './world.js';

import {buildings,bridges,MODEL,BAY} from './places.js';
const brick=[0xb6745d,0xb9775b,0xc17e66,0xb87156],trim=0xffd9ae,gray=0x455675;
const W=3.3,H=3.28;
function palette(style,i,l,last,r){
  switch(style){
    case 2:return [0xb96350,0xbd6754,0xb8604b,0xb55f4c][i%4];
    case 3:return [0xa85545,0xab5240,0xa44d3c][i%3];
    case 4:return i%2===0?0xb55f4d:0xa34f42;
    case 5:case 14:return [0xb05442,0xbb5a46,0xb9604c][i%3];
    case 6:return l<1?0x797776:0xcac9c5;
    case 11:return 0xa75941;
    case 12:case 13:return 0xd9d7cf;
    case 7:return l?0xe6ddc8:0xaa7254;
    case 8:return 0xe3b580;
    case 9:return 0xc3cace;
    case 10:return 0x69a5ad;
    default:return brick[Math.floor(r()*brick.length)];
  }
}
// Panel-sized thresholds, door hardware and canopy. The small details stay
// on the corresponding wall when hit, including the underside of the roof.
function vestibule(box,style,name){
  const modern=[2,5,14,15].includes(style)||name==='礼堂';
  const frame=modern?0x373c40:0x565451,finish=modern?0x93999e:0xb3aaa1;
  box(0x262c31,0,0,0,W,H,.48);
  box(0xcfe0e3,0,.03,.26,3.146,3.01,.059,'window');
  for(const u of [-1.541,-1.167,0,1.167,1.541])box(frame,u,0,.328,.075,3.072,.103,'zinc');
  for(const h of [-1.39,.841,1.489])box(frame,0,h,.331,W,.11,.119,'zinc');
  box(0xada9a0,0,-1.568,.446,W,.146,.92,'stone');
  for(const s of [-1,1]){
    box(finish,s*.58,-1.276,.371,1.125,.153,.043,'zinc');
    box(0xbcc7c5,s*.588,-.181,.311,1.094,.049,.025);
    box(0xc0ac86,s*.133,-.359,.481,.037,.782,.043,'zinc');
    for(const y of [-.674,-.044])box(0xa69880,s*.133,y,.41,.052,.053,.16,'zinc');
  }
  if(['综合区','国际学院','教学楼 B'].includes(name))return;
  if(modern){
    for(const s of [-1,1]){
      box(0x90a6ad,s*.825,1.317,1.525,1.596,.047,2.445,'zinc');
      box(frame,s*1.558,1.224,1.515,.108,.167,2.497,'zinc');
      box(frame,s*.831,1.255,1.522,.043,.077,2.494,'zinc');
    }
    box(0x656a69,0,1.291,2.748,W,.174,.115,'zinc');
    box(frame,0,1.273,1.549,.059,.123,2.42,'zinc');
  }else{
    box(0xc4beb0,0,1.373,1.101,W,.189,2.218,'stone');
    box(0x544e49,0,1.49,1.121,W,.062,2.261,'zinc');
    box(0x837f77,0,1.287,2.18,W,.067,.084,'zinc');
    for(const s of [-1,1])box(0x635852,s*1.48,1.209,1.081,.075,.179,1.674,'zinc');
  }
  box(frame,0,1.236,1.482,1.44,.088,.238);
  box(0xf5ebd7,0,1.181,1.482,1.332,.029,.172,'shine');
}
function facade(a,owner,x,y,z,rot,kind,base,last,paint,style,i,side,l,mid,front,n,d,name,profile){
  const s=Math.sin(rot),c=Math.cos(rot);
  const box=(color,u,v,w,sx,sy,sz,mat='solid')=>{
    if(mat==='window'&&w>-.2)owner.apertures=(owner.apertures||0)+1;
    a.box(owner,color,x+c*u+s*w,y+v,z-s*u+c*w,sx,sy,sz,mat,0,rot);
  };
  if(style===7&&diningId(name)>0&&diningWall(box,diningId(name),i,side,l,front,n,d,kind==='door'))return;
  if(name==='E'&&front&&!mid&&kind==='brick'){
    // The east return uses horizontal bands of glazing below white spandrels.
    box(0x484e51,0,0,0,W,H,.55);
    box(0xacc2ce,0,.05,.295,W,1.89,.083,'window');
    for(const sign of [-1,1])box(0xe0ded6,0,sign*1.285,.05,W,.71,.724,'stone');
    for(const j of [-1,0,1])box(0x3e4549,j*W/3,0,.362,.051,1.89,.064);
    box(0x4b4f53,0,.38,.358,W,.06,.06);
    return;
  }
  if(side&&i===0&&name&&(style===2||style===5)&&l===(style===2?6:8)){
    // Vertical end-wall lettering visible in the K and H aerial views.
    const code=name.match(/[HK]\d+/)?.[0];
    if(code){
      const key='tower-'+code,words=style===2?'教学楼':'公寓楼';
      a.banner(key,192,512,(ctx,w,h)=>{
        ctx.textAlign='center';ctx.textBaseline='middle';
        for(const v of [1,0]){
          ctx.fillStyle=v?'#35252599':style===2?'#e2dfce':'#572f27';
          ctx.font='bold 103px Arial';ctx.fillText(code,w/2+3*v,62+5*v,182);
          ctx.font='bold 85px "Microsoft YaHei",sans-serif';
          [...words].forEach((ch,j)=>ctx.fillText(ch,w/2+3*v,186+124*j+5*v));
        }
      });
      a.label(owner,key,x+s*.326,y,z+c*.326,1.125,2.97,rot);
    }
  }
  if(kind==='brick'&&exterior(box,profile,i,side,l,last,mid,front,n,d))return;
  if(kind==='brick'&&panelDetail(box,style,i,side,l,last,mid,front,paint,n,d))return;
  if(kind==='door'){
    vestibule(box,style,name);
  }else if(kind==='glass'){
    box(0xadedff,0,0,0,W,H,.61,'window');
    for(const u of [-W/2+.05,0])box(gray,u,0,.338,.088,H,.075);
    box(gray,0,1.607,.349,W,.071,.084);
    box(0x789db7,0,.63,.348,W,.043,.079);
  }else{
    // Four reveals inset the glazing in the masonry. All parts share one
    // fracture transform and a continuous surface coordinate system.
    const shell=owner.plaster?'stone':'brick';
    for(const side of [-1,1]){
      box(paint,side*1.35,0,0,.6,H,.6,shell);
      box(paint,0,side*1.317,0,2.1,.646,.6,shell);
    }
    box(0x363735,0,0,.016,2.10,2,.122);
    box(0xc3b9a6,0,1.05,.274,2.27,.088,.133);
    // Interior face stays attached to the wall as it peels away.
    box(0xb4ac9b,0,0,-.318,W,H,.032);
    box(0x607478,0,-1.135,-.352,W,.929,.05);
    box(0xb6c7c5,0,.04,-.369,1.98,1.88,.05,'window');
    box(0x41545d,0,.04,-.407,.065,1.88,.05);
    box(0xeefaff,0,.024,.089,1.98,1.88,.05,'window');
    box(0x3f4447,0,.028,.143,.063,1.91,.061);
    box(0x454a49,0,.468,.146,2.03,.057,.063);
    box(0xc9bba8,0,-1.025,.263,2.24,.117,.39);
    if(style===1)box(trim,-1.49,0,.402,.237,3.28,.37);
    if(base)box(0x755760,0,-1.465,.32,W,.32,.11);
  }
  if(last&&style===0){
    box(trim,0,1.646,.079,W,.24,.99);
    box(0x74484c,0,1.83,.112,W,.124,1.055);
  }
}

// Each shared bay has a single structural header at the underside of the
// deck. Neither of the former exterior walls is generated inside a building.
function header(a,beams,all,edge,l,x,z,side){
  let stack=beams.get(edge);
  if(!stack)beams.set(edge,stack=[]);
  if(stack[l])return stack[l];
  const w=side?.37:W,d=side?W:.37,y=(l+1)*H-.31;
  const p=a.block(x,y,z,w,.28,d,'slab',0xb7b1a7);
  p.joint=true;p.edges=[];
  a.box(p,0xb7b1a7,x,y,z,w,.28,d);
  all.push(p);
  return stack[l]=p;
}

function assemble(world,plan,sections,beams){
  const bases=[],parts=[];
  for(const wing of plan.wings){
    const section=sections.get(wing);
    bases.push(...section.bases);parts.push(...section.parts);
  }
  // Tie each header to actual masonry on both sides. This also supports the
  // exposed wall at a roof step without placing any invisible walls below it.
  for(const edge of plan.seams){
    for(const [l,beam] of beams.get(edge).entries()){
      const supports=[edge.a,edge.b].map(wing=>{
        let nearest,dist=Infinity;
        for(const wall of sections.get(wing).walls[l]){
          const r=(wall.x-beam.x)**2+(wall.z-beam.z)**2;
          if(r<dist){nearest=wall;dist=r;}
        }
        return nearest;
      });
      beam.rests(...supports);
      // The beam can be lost while its two neighboring bays still carry the deck.
      for(const panel of beam.links.slice()){
        if((panel.deck||panel.type==='roof')&&!panel.deps.includes(supports[0])){
          panel.deps.push(...supports);
          for(const side of supports)side.links.push(panel);
        }
      }
    }
  }
  world.structure(bases,parts,plan.name);
}

export function school(a){
  const random=rng(888),beams=new Map(),sections=new Map();
  for(const wing of buildings){
    const [cx,cz,n,d,levels,name,yaw,style]=wing;
    if(style===8){
      auditorium(a,cx,cz,name,levels,n);
      sections.set(wing,a.world.groups.at(-1));
      continue;
    }
    const profile=finishes(wing);
    a.frame(cx,cz,yaw,MODEL);
    const far=(d*W-W)/2, half=(n*W-W)/2;
    const walls=[],bases=[],all=[];
    for(let i=0;i<n;i++){
      walls.push({x:i*W-half,z:far,ang:0,i,front:true});
      walls.push({x:half-i*W,z:-far,ang:Math.PI,i});
    }
    const inset=wing.contacts.size||wing.eastBridge||wing.westBridge?0:.247;
    for(let j=0;j<d-1;j++)for(const s of [-1,1])
      walls.push({x:(n*W*.5-inset)*s,z:(j+.5)*W-far,ang:s*Math.PI/2,i:j,side:s});
    for(const wall of walls){
      wall.contact=contactAt(wing,wall.x,wall.z,W);
      // A return that continues a long elevation is not a blank end wall.
      // Carry the window grid around its outside corner for the common floors.
      if(wall.side&&[2,3,4,5,14].includes(style)){
        const u=wall.side*half;
        wall.returnHeight=Math.max(contactAt(wing,u,far,W)?.levels||0,contactAt(wing,u,-far,W)?.levels||0);
      }
    }
    const grid=[],portals=arcade(a,wing,all,bases,far);
    for(let l=0;l<levels;l++){
      const row=[], y=(l+.5)*H;
      for(const b of walls){
        const {x,z,ang,i,side,front,contact}=b;
        if(contact&&l<contact.levels){
          row.push(header(a,beams,all,contact,l,x,z,side));
          continue;
        }
        const index=front?i:n-i-1;
        if(!side&&inPassage(wing,index,l)){
          row.push(portals.get((front?1:-1)*(index+1)));
          continue;
        }
        const portal=front&&wing.stairs&&Math.abs(cx+x*MODEL-wing.stairs.x)<BAY*1.28;
        const bridge=side&&(side>0?wing.eastBridge:wing.westBridge)&&Math.abs(z)<1.1*W;
        const diningDoor=name==='第四餐厅'&&front&&(l===1&&(i===7||i===8)||l===2&&i===2);
        if(portal&&l===1||bridge&&bridges.some(link=>(link.a===wing||link.b===wing)&&link.levels.includes(l))||diningDoor){
          const beam=openBay(a,x,z,side,l,portal||diningDoor,grid[l-1][row.length]);
          row.push(beam);all.push(beam);
          continue;
        }
        const mid=Math.abs(i-(n-1)*.5)<(name==='教学楼 B'?.5:1.25);
        const glass=(style===1&&mid&&!side&&!front)||(style===7&&front&&!l)
          ||(style===11&&front&&mid&&l===1);
        const kind=front&&mid&&l===0&&!wing.stairs&&(name||!wing.contacts.size)?'door':glass?'glass':'brick';
        const color=style===14&&name==='礼堂'?0xaa5847:
          style===5&&profile.index===3?0xb56351:palette(style,i,l,l===levels-1,random);
        const part=a.block(x,y,z,side?.61:W,H,side?W:.61,kind==='brick'?'wall':'glass',kind==='brick'?color:0x81bade);
        part.facade=true;part.plaster=style===3||style===7||style===9||style===10||(style===4&&(l===levels-1||i%4===0));
        part.angle=yaw+ang;
        part.storey=l;part.elevation=side?side<0?'left':'right':front?'front':'back';
        const prev=row[row.length-2];
        part.edges=[];
        if(prev?.facade&&prev.angle===part.angle){part.edges.push(prev);prev.edges.push(part);}
        if(l){
          const lower=grid[l-1],k=row.length;
          const supports=[lower[k]];
          if(lower[k].facade){part.edges.push(lower[k]);lower[k].edges.push(part);}
          for(const step of [-2,2]){
            const neighbor=lower[k+step];
            if(neighbor&&neighbor.angle===part.angle&&Math.hypot(neighbor.x-part.x,neighbor.z-part.z)<BAY+.1)supports.push(neighbor);
          }
          part.rests(...supports);
        }else bases.push(part);
        facade(a,part,x,y,z,ang,kind,!l,l===levels-1,color,style,i,b.returnHeight>l?0:side,l,mid,front,n,d,name,profile);
        if(kind==='door')part.apertures=0;
        if(portal)part.stairDoor=true;
        if(name==='E'&&!front&&!side&&Math.abs(x)<W*3)climbingWall(a,part,x,y,z,i,l,n);
        if(name==='教学楼 C'&&side===1&&i===2&&l===levels-1)westLetter(a,part,x,y,z);
        if(front)frontage(a,part,x,y,z,i,l,n,style,name,l===levels-1);
        if(!side){
          const s=front?1:-1;
          if([0,3,4,7,10,13].includes(style)&&i%6===1&&kind==='brick'&&(!front||!mid)){
            const u=x+(front?-1:1)*1.29;
            a.post(part,0x777771,u,y,z+s*.44,.073,H);
            for(const dy of [-.98,1.39]){
              a.post(part,0x4b4945,u,y+dy,z+s*.44,.087,.083);
              a.box(part,0x747472,u,y+dy,z+s*.33,.123,.098,.21);
            }
          }
        }
        row.push(part);all.push(part);
      }
      if(l===levels-1)cover(a,all,row,n,far,levels,style,wing);
      else if(style!==9){
        // Divide wide decks in both directions. The sports hall and auditorium
        // have a single open volume beneath their upper covers.
        for(let i=0;i<n;i++)for(const s of [-1,1]){
          if(inPassage(wing,i,l+1))continue;
          let support=row[2*(s>0?i:n-i-1)+(s>0?0:1)];
          const anchor=support;
          const length=support.joint||support.stairDoor?far:far-.26,count=Math.ceil(length/4.15),span=length/count;
          for(let j=0;j<count;j++){
            const z=s*(length-(j+.5)*span),y0=(l+1)*H-.085,x=i*W-half;
            const slab=a.block(x,y0,z,W,.17,span,'slab',0xc1b7a9);
            slab.rests(...(support===anchor?[anchor]:[support,anchor]));
            slab.deck=true;support=slab;
            a.box(slab,0xc1b7a9,x,y0,z,W,.17,span);
            all.push(slab);
            if(span>2.5){
              a.box(slab,0x9f9389,x,y0-.205,z-s*(span*.5-.22),W,.24,.46);
              if(i%2===0)a.box(slab,0xf4e7cc,x,y0-.142,z,1.86,.061,.22,'shine');
            }
          }
        }
      }
      grid.push(row);
    }
    // Furnished, fictional interiors leave an open centre aisle in every building.
    if(d>=4&&style<3){
      for(let l=0;l<levels;l++){
        for(let i=1;i<n-1;i++)for(const s of [-1,1]){
          const x=i*W-half;
          const support=grid[l][2*(s>0?i:n-i-1)+(s>0?0:1)];
          if(Math.abs(x)<4.15||support.joint)continue;
          const z=s*(far-2.14),y=l*H;
          const desk=a.block(x,y+.414,z,2.01,.82,.81,'wood',0x927058,false);
          desk.rests(support);
          all.push(desk);
          a.box(desk,0xac8259,x,y+.81,z,2.08,.083,.82);
          for(const k of [-1,1])a.box(desk,0x574e46,x+k*.85,y+.4,z,.094,.79,.52);
          a.box(desk,0x644937,x,y+.45,z+.65,1.46,.1,.35);
          a.box(desk,0x695041,x,y+.23,z+.65,1.2,.45,.12);
        }
        const b=grid[l][2*Math.floor(n/2)+1];
        if(b.joint)continue;
        a.box(b,0x646266,0,l*H+1.48,-far+.49,5.87,1.98,.16);
        a.box(b,0x183e37,0,l*H+1.48,-far+.59,5.75,1.85,.12);
        a.box(b,0xbcb8ae,0,l*H+.48,-far+.76,5.86,.105,.44);
      }
    }
    if(name==='E')climbingSign(a,all,grid,n,far);
    if(name==='教学楼 B')bEntrance(a,all,bases,grid,far);
    if(wing[8]==='餐厅')diningEntrance(a,all,wing,grid,far);
    if(wing.stairs)stairsAt(a,wing.stairs,all,grid);
    if(style===9)sportsHall(a,cx,cz,far,n,grid);
    sections.set(wing,{name,bases,parts:all,walls:grid.map(row=>row.filter(p=>p.facade))});

  }
  for(const wing of buildings)if(wing[7]!==8&&wing===wing.plan.wings[0])assemble(a.world,wing.plan,sections,beams);
  skywalks(a,sections);
  a.frame();
  return buildings.map(b=>sections.get(b));
}
