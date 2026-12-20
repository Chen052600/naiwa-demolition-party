const W=3.3,H=3.28,ivory=0xe1dbce,iron=0x323a3e,red=0xb45145;
const glass=0xb8c2c9;
// Elevated and ground-level views use the same recessed reveals. box() takes
// local horizontal, vertical and outward offsets even on rotated elevations.
export function panelDetail(box,style,i,side,l,last,mid,front,paint,n,d){
  const top=last,base=l===0;
  const end=i===0||i===(side?d-2:n-1);
  const stone=(c,u,v,t,w,h,depth)=>box(c,u,v,t,w,h,depth,'stone');
  const frame=(clay,ww,hh,mat='stone',t=.064,recess=0)=>{
    for(const s of [-1,1]){
      box(clay,s*(W+ww)*.25,0,.025,(W-ww)*.5,H,.61,mat);
      box(clay,0,s*(H+hh)*.25,.025,ww,(H-hh)*.5,.61,mat);
    }
    box(iron,0,0,-.104-recess,ww,hh,.12);
    box(glass,0,0,-.015-recess,ww-.086,hh-.089,.08,'window');
    box(iron,0,0,t-recess,.07,hh,.066);
    box(iron,0,hh*.265,t-recess,ww,.062,.064);
    box(0xb2b3ae,0,-hh*.5,.095-recess*.5,ww+.04,.073,.57+recess,'zinc');
    box(0xabb5ba,0,0,-.247-recess*.6,ww-.105,hh-.12,.06,'window');
  };
  if(style===15){
    // Two dark cores face north. Broad white balcony bands wrap the south
    // elevation and its returns, with the central recess kept clear.
    const dark=0x444850,white=0xeae9df;
    const core=!front&&!side&&n===4;
    const balcony=front||!side&&!core||side&&i>=d-4;
    if(balcony){
      frame(0x747678,2.94,2.59);
      stone(white,0,-1.292,.58,W,.654,1.32);
      box(0x51535a,0,-.634,1.12,W,.069,.076);
      for(const u of [-1.51,0,1.51])box(0x5d6060,u,-.883,1.12,.052,.521,.061);
      if(top)stone(white,0,1.257,.521,W,.764,1.21);
      if(front&&n===4&&end)stone(white,i===0?-1.42:1.42,0,.779,.41,H,.893);
    }else{
      const stripe=core||side&&i<=1;
      stone(stripe?dark:0x9e9d9c,0,0,0,W,H,.605);
      box(0x2c3035,0,0,.317,1.22,1.93,.127);
      box(glass,0,.04,.398,1.06,1.68,.077,'window');
      box(0x414246,0,.46,.447,1.16,.057,.042);
      if(!stripe)stone(white,0,-1.379,.325,W,.532,.396);
      if(side&&i===2)stone(white,0,0,.34,.54,H,.61);
    }
    return true;
  }
  if(style===2||style===5||style===14){
    // Deep red grid on the K wings and new residence blocks. Their end walls
    // are mostly solid with only a vertical ribbon of dark stair glazing.
    const clay=base?0x894135:paint;
    if(side){
      if(i===Math.floor((d-1)/2)){
        stone(clay,0,0,0,W,H,.6);
        box(iron,0,0,.332,1.83,H,.09);
        box(glass,0,.22,.39,1.63,2.26,.062,'window');
        box(iron,0,.22,.438,.063,2.29,.06);
      }else stone(clay,0,0,0,W,H,.6);
    }else{
      // K has open horizontal rails, with paired slots on the crown.
      // The residential blocks have a deeper opening, an opaque guard and
      // a shaded service grille shared between two neighbouring loggias.
      const school=style===2,split=school&&(top||i%7===2);
      const w=school?(split?2.237:2.39):2.67,h=school?(top?2.154:2.49):2.61;
      frame(clay,w,h,'stone',.069,.097);
      if(school){
        if(split)stone(clay,0,0,.109,.284,h,.449);
        if(!base){
          for(let j=0;j<6;j++){
            const y=-h*.5+.12+j*.115;
            box(j===5?0xbbb8ae:0x919596,0,y,.247,w,j===5?.061:.037,.052,'zinc');
          }
          if(!split)box(0x525559,0,-h*.5+.374,.218,.037,.694,.043);
        }
      }else if(!base){
        const vent=i%2===0,sgn=front?1:-1;
        const width=vent?2.044:w,x=vent?-sgn*.317:0;
        box(0x636669,x,-.926,.208,width,.712,.088,'render');
        box(0x9f9f98,x,-.54,.211,width,.054,.097,'zinc');
        box(0x3f4245,x,-.948,.263,.038,.702,.034);
        if(vent){
          box(0x47474b,sgn*1.021,0,.115,.622,2.56,.187);
          box(clay,sgn*.705,0,.217,.146,2.61,.226,'stone');
          box(0x676766,sgn*1.042,0,.234,.501,2.473,.044,'louvre');
        }
      }
    }
    if(base)box(iron,0,-1.435,.36,W,.41,.14);
    if(l===1)box(iron,0,-1.497,.4,W,.263,.241);
    if(top)box(ivory,0,1.61,.21,W,.13,.54);
    return true;
  }
  if(style===6||style===12){
    const light=style===12?0xe4dac7:0xcac9c5;
    const ground=base?0x76736e:light;
    const pane=side?1.57:3.06;
    frame(ground,pane,style===12?2.27:1.65);
    if(!side){
      box(iron,-.74,0,.064,.051,1.63,.085);
      box(iron,.74,0,.064,.051,1.63,.085);
      if(style===12&&l>0&&!end){
        for(let k=-1;k<=1;k++)box(0xca9634,k*1.1,0,.67,.16,2.65,1.31);
      }
    }
    if(top)box(0xddddda,0,1.53,.31,W,.225,.37);
    return true;
  }
  if(style===9){
    if(!l){
      box(0xc7c5bc,0,0,0,W,H,.61,'stone');
      box(glass,0,.09,.33,3.12,2.65,.083,'window');
      for(const o of [-.7,.7])box(iron,o,.09,.412,.073,2.68,.093);
    }else if(side){
      box(0x54585b,0,0,0,W,H,.61);
      for(let j=0;j<9;j++)box(0xc3c5c4,0,-1.44+j*.36,.41,W,.246,.306);
    }else{
      stone(0xb19765,0,0,0,W,H,.61);
      box(0xe3dfd4,0,0,.335,.115,H,.098);
      if(!last&&i%3!==0)box(0xd5c8ac,.39,-.66,.336,.28,1.75,.095);
    }
    if(l===1)box(0x504e50,0,-1.54,.22,W,.21,.49);
    return true;
  }
  if(style===11){
    frame(base||top?ivory:0x994d37,1.71,top?1.97:2.56,base||top?'stone':'brick');
    for(const s of [-1,1])stone(0xdccfbc,s*.96,0,.342,.185,H,.122);
    if(base||top)stone(ivory,0,base?1.47:-1.47,.34,W,.298,.285);
    if(top)box(ivory,0,1.51,.241,W,.25,.822);
    return true;
  }
  return false;
}

// Free-standing letters rather than a plate. Split at each bay so that a
// local breach removes only the characters supported by that patch of wall.
function letter(a,p,ch,x,y,z,size,finish,outline){
  const key='glyph-'+ch+finish;
  if(!a.mats[key])a.banner(key,192,192,(c,w,h)=>{
    c.textAlign='center';c.textBaseline='middle';
    c.font='bold 159px KaiTi, STKaiti, "Microsoft YaHei", sans-serif';
    c.strokeStyle=outline;c.lineWidth=9;c.strokeText(ch,w/2+3,h/2+4);
    c.fillStyle=finish;c.fillText(ch,w/2,h/2);
  });
  a.label(p,key,x,y,z,size,size);
}
// C is legible on the brick gable facing the medical buildings.
export function westLetter(a,p,x,y,z){
  a.banner('gableC',240,240,(c,w,h)=>{
    c.font='bold 201px Arial';c.textBaseline='middle';c.textAlign='center';
    c.fillStyle='#423c35';c.fillText('C',w/2+3,h/2+6);
    c.fillStyle='#dfdfdc';c.fillText('C',w/2,h/2);
  });
  a.label(p,'gableC',x+.33,y,z,1.82,1.82,Math.PI/2);
}
export function frontage(a,p,x,y,z,i,l,n,style,name,last){
  const mid=Math.abs(x)<4.16,outer=Math.abs(x)>n*W*.42;
  const box=(c,u,v,w,h,d,dep)=>a.box(p,c,x+u,y+v,z+dep,w,h,d);
  if(name==='E'&&mid){
    box(0xb04e35,x<0?-1.57:1.57,0,.167,H,.439,.53);
    if(l===1)box(0xb6533b,0,-1.29,W,.56,.373,.49);
  }
  if(name==='教学楼 M'){
    if(i===0||i===n-1){
      const lettering=i===0?'北京化工大学北方学院':'勤奋创新 璞玉成器';
      const u=x+(i===0?.73:-.73);
      [...lettering].forEach((ch,j)=>{
        const h=13.95-j*(i===0?1.058:1.17);
        if(ch!==' '&&Math.floor(h/H)===l)letter(a,p,ch,u,h,z+.428,1.035,'#f3e6ca','#684638');
      });
      if(!i&&last){
        a.put(p,'disc','solid',0xddad61,u,15.27,z+.375,.662,.662,1);
        a.put(p,'disc','solid',0x9c2820,u,15.27,z+.39,.558,.558,1);
        a.put(p,'disc','solid',0xf5b636,u,15.27,z+.404,.245,.245,1);
      }
    }
    if(last&&!outer&&Math.abs(x)>W*1.4){
      for(let k=-1;k<=1;k++)box(0xa64c39,k*1.1,1.65,.14,.21,1.95,1.196);
      box(0xaf4735,0,1.61,W,.283,.258,2.103);
    }
    if(Math.abs(Math.abs(x)-W*1.96)<W*.51){
      box(0xae4135,0,0,.485,H,.852,.738);
    }
    if(l===2&&mid)box(0xdcd6cd,0,-1.42,W,.43,3.2,1.61);
    if(l===1&&Math.abs(i-(n-1)*.5)-(n%2?2:1.5)===0)box(0xd8d1c5,Math.sign(x)*(n%2?-1.52:0),0,.609,H,.72,2.92);
  }
  if(style===6){
    const east=name==='国际学院';
    if(east&&mid&&l<2){
      if(l===1){
        a.box(p,0x505966,x,y,z+.381,W,H,.238,'window');
        for(let j=-1;j<=1;j++)box(0x3c4247,j*1.1,0,.071,H,.079,.518);
      }
      if(i!==4)box(x<0?0x9b1225:0xd2d1cc,-Math.sign(x)*.084,0,.58,H,1.61,1.346);
      if(l===1){
        box(0xd5d1c8,0,1.453,W,.351,2.15,1.291);
        if(i===4){
          for(const [j,ch] of [...'国际学苑'].entries())letter(a,p,ch,x+(j-1.5)*1.553,y+2.531,z+2.225,1.44,'#fceade','#944453');
          a.banner('academyLetters',1024,90,(c,w,h)=>{
            c.textBaseline='middle';c.textAlign='center';c.fillStyle='#eee7dc';
            c.font='bold 72px Georgia,serif';c.fillText('INTERNATIONAL ACADEMY',w/2,h/2,w-8);
          });
          a.label(p,'academyLetters',x,y+1.788,z+2.296,6.49,.469);
        }
      }
    }
    if(l>0&&(east&&(i<2||l===2||l===3)||name==='图书馆'&&i>=4&&i<=6&&l>1)){
      for(let k=-3;k<=3;k++)box(0xc2c6c7,k*W/7,0,.112,H,.786,.78);
    }
    if(name==='图书馆'){
      if(i<2){
        box(0xe0dfd8,0,0,W,H,.519,.561);
        if(i===0){
          a.box(p,0x839398,x-.764,y,z+.842,1.65,1.69,.098,'window');
          for(let j=-1;j<=1;j++)box(iron,j*.539-.764,0,.05,1.72,.096,.924);
        }
      }
      if(i>=9&&i<=17&&l>0){
        if(!last){
          for(let j=0;j<7;j++)box(0xdbdcdb,((j+.5)/7-.5)*W,0,.09,H,.76,2.505);
          if(i===9)for(let k=0;k<5;k++)box(0xd8d9d7,-1.602,0,.151,H,.093,.446+k*.419);
        }else{
          box(0x9a675d,0,-1.538,W,.203,2.678,1.607);
          box(ivory,0,-1.506,W,.274,.246,2.897);
          if(i%2===1)box(ivory,-1.56,0,.227,H,.237,2.28);
          if(i>=11&&i<=13)letter(a,p,'圖書館'[i-11],x,y-.389,z+2.957,2.411,'#fff4ed','#983a49');
        }
      }
      if(i>=18)box(i===18?0xba1926:ivory,0,0,W,H,1.673,1.131);
      if(last){
        for(const u of [-1.1,0,1.1])box(0xd5d4d0,u,1.57,.166,.24,3.42,1.936);
        box(0x5e6164,0,1.666,W,.311,.345,3.5);
      }
    }
  }
  if(style===11&&name==='综合区'){
    if(l<2&&Math.abs(x)<4.26){
      if(!mid||Math.abs(x)>2.4)box(ivory,0,0,.73,H,1.12,.687);
      if(l===1){
        box(ivory,0,1.202,W,.802,1.25,.615);
        letter(a,p,'综合区'[i-7],x*.731,y+1.191,z+1.281,.909,'#67574b','#c1bba9');
        if(i===8)for(let k=0;k<14;k++){
          const phi=(k+.5)*Math.PI/14;
          a.box(p,ivory,2.59*Math.cos(phi),H+2.13*Math.sin(phi),z+.916,.597,.132,.105,'solid',0,0,phi+Math.PI/2);
        }
      }
    }
    if(i===n-1){
      box(ivory,-1.6,0,.31,H,1.44,.93);
      box(ivory,1.6,0,.31,H,1.44,.93);
      if(last){
        box(ivory,0,1.52,3.84,.27,2.49,1.15);
        a.box(p,0xadbbbf,x,y+2.75,z+1.42,2.89,2.07,2,'window');
        for(const u of [-1.46,1.46])box(ivory,u,2.75,.19,2.24,2.287,1.41);
        box(0x746d67,0,3.93,3.79,.35,2.92,1.33);
      }
    }
  }
}
