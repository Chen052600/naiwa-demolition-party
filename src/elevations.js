// Window rhythms are deliberately independent of the collision-bay grid.
// One physical bay can contain a pair of punched openings or a ribbon.
const W=3.3,H=3.28,ivory=0xe6e3dc,iron=0x3d4142,glass=0xc1cdd1;
const west={
  // field colour, number of white upper storeys, dark riser interval, offset
  '馨苑公寓':[0xbc624a,0,4,1], '西苑中段':[0xc4684f,0,4,2], '西苑南段':[0xb85e43,0,4,3],
  '明苑公寓':[0xb9664d,1,5,1], '竹苑公寓':[0xb96751,1,4,0], '梅苑公寓':[0xbc6852,1,3,2],
  '兰苑公寓':[0xc16b56,1,4,2], '松苑公寓':[0xb86149,2,6,4], '橘苑公寓':[0x9a4539,2,5,1],
  '玉苑公寓':[0xc77150,1,4,1], '星苑公寓':[0xb9573e,0,4,3],
  '西区公寓北楼':[0xab5141,1,4,1], '西区公寓南楼':[0xad4435,0,3,2]
};
export function finishes(wing){
  const name=wing[5]||wing.sectionName||wing.plan.name,style=wing[7];
  const index=Number(name.match(/\d+/)?.[0]||0);
  const photoRoof=style===4&&index!==4&&wing[2]>10||style===5&&[5,8].includes(index)&&wing[2]>9;
  return {name,index,style,solar:photoRoof,western:west[name]||[0xa74538,0,3,1],
    hipped:style===3&&(!name||name==='西区公寓南楼'),
    clerestory:['D','F','教学楼 B'].includes(wing[5]),
    whiteRoof:style===13||style===4||style===10};
}
export function exterior(box,profile,i,side,l,last,mid,front,n,d){
  const {style,name,index}=profile;
  const total=side?d-1:n,edge=Math.min(i,total-1-i),center=Math.abs(i-(total-1)/2);
  // Build each reveal in the local wall plane. Retain a single owner for
  // the masonry, inner pane, frame and sill so their fracture masks agree.
  let skin;
  const openings=[];
  const body=(color,mat='render')=>{skin={color,mat};};
  const finish=()=>{
    let x=-W/2;
    const masonry=(x0,x1,y0,y1)=>{
      if(x1-x0>.001&&y1-y0>.001)box(skin.color,(x1+x0)/2,(y1+y0)/2,0,x1-x0,y1-y0,.595,skin.mat);
    };
    for(const [u,v,w,h] of openings.sort((a,b)=>a[0]-b[0])){
      const left=Math.max(x,u-w/2),right=Math.min(W/2,u+w/2);
      masonry(x,left,-H/2,H/2);
      masonry(left,right,-H/2,v-h/2);
      masonry(left,right,v+h/2,H/2);
      x=right;
    }
    masonry(x,W/2,-H/2,H/2);
    return true;
  };
  const ribbon=(c=ivory,y=-1.56,h=.156)=>box(c,0,y,.341,W,h,.176,'render');
  function pane(u,w,h,cols=2,frame=iron,v=0){
    // Stepped reveals, head and sill. Distinct front / interior glass.
    const flush=h>2.95;
    const depth=flush?.217:.042;
    openings.push([u,v,w+.114,h+.126]);
    box(frame,u,v,depth-.08,w+.119,h+.131,.16);
    box(glass,u,v,depth+.026,w,h,.046,'window');
    box(0xa8b4b3,u,v,depth-.172,w,h,.043,'window');
    for(let j=1;j<cols;j++)box(frame,u+(j/cols-.5)*w,v,depth+.072,.057,h,.068);
    if(h>1.3)box(frame,u,v+.233*h,depth+.073,w,.056,.073);
    if(!flush)box(0xcac2b2,u,v-.5*h-.071,.227,w+.223,.119,.494,'stone');
  }
  function air(x=.83){
    box(0xcdc9bb,x,-1.298,.55,1,.536,.46);
    box(0xd8d5ca,x,-1.298,.79,.974,.512,.047,'vent');
    box(0x918d81,x,-1.584,.548,1.041,.046,.58);
    const s=Math.sign(x);
    box(0xcac3af,x-s*.54,-1.15,.394,.041,.622,.103);
  }
  if(name==='教学楼 M'){
    if(front&&edge<=2){
      body(0xab4239);
      if(edge===2)pane(i<n/2?.64:-.64,.9,3.07,2,iron);
      if(last)ribbon(0x7f3f37,1.61,.133);
    }else if(front&&edge===3){
      body(0x353638);
      box(glass,0,0,.326,3.25,3.24,.078,'window');
      for(let k=-2;k<=2;k++){
        box(0x32343a,k*.78,0,.657,.204,H,.602);
        box(0x34343a,0,k*.782,.659,W,.227,.603);
      }
    }else if(!side&&mid){
      body(0x686567);
      pane(0,3.14,3.047,3,0x5b5552);
      if(l>=3)ribbon(0xa33b34,-1.18,.76);
    }else{
      body(ivory);
      for(const s of [-1,1]){
        pane(s*.714,1.047,1.97,2,0x777677,.232);
        box(0xa93530,s*.714,-1.052,.33,1.17,.574,.13,'render');
      }
      if(front&&Math.abs(center-4)<.1)box(0xa2302c,0,0,.457,.382,H,.519,'render');
    }
    return finish();
  }
  if(name==='教学楼 B'&&front){
    if(n===7&&(edge===0||mid)){
      body(0x413b39);pane(0,mid?3.195:2.17,3.185,mid?3:2,0x454443);
    }else{
      body(n===7?0x955044:0x85483e,'brick');
      pane(0,n===7?1.647:2.28,1.594,n===7?2:3,0xd2d0c6);
    }
    if(last&&!mid)ribbon(0xd2c9bf,1.59,.145);
    return finish();
  }
  if(name==='礼堂'){
    body(l?0xb35544:0x864136,'brick');
    if(!side&&center<3.1){
      pane(0,2.955,3.17,3,iron);
      box(0x993f35,1.56,0,.499,.18,H,.605,'render');
    }else if(!side||i===2){
      pane(0,1.77,2.465,2,iron);
      box(0xbc5f49,-1.39,0,.43,.52,H,.529,'brick');
    }
    if(last)ribbon(0xd7d3c9,1.49,.208);
    return finish();
  }
  if(style===0&&name!=='E'){
    const east=name==='D'||name==='F',red=east?0x9e5344:name==='教学楼 A'?0x9e493b:name==='教学楼 C'?0xb06956:0x945044;
    if(side===1&&name==='教学楼 C'){
      body(0x985445,'brick');
      if(i===0&&l<4)pane(0,.943,2.174,1);
      return finish();
    }
    const core=front&&(name==='D'&&i>=n-3||name==='F'&&(i===5||i===19));
    if(core){
      body(ivory);pane(0,2.83,3.05,3);
      for(let j=0;j<5;j++){
        box(ivory,-1.53+j*.65,0,.651,.152,H,.404,'render');
        box(ivory,0,-1.56+j*.656,.651,W,.133,.404,'render');
      }
    }else{
      body(red,'brick');
      if(east&&front&&!last&&l){
        if(i%5===4)pane(0,1.89,2.12,3,0x716565);
        else for(const s of [-1,1])pane(s*.773,.895,2.09,1,0x524a45);
      }else if(east&&last&&front){
        pane(0,2.79,1.91,4,ivory);
        for(const y of [-1.226,1.218])box(ivory,0,y,.409,3.154,.374,.304,'render');
      }else if(!side&&name==='教学楼 A'&&[6,16].includes(i)){
        pane(0,2.66,3.115,3);ribbon(0x392f2f,-1.43,.423);
      }else{
        const w=side?1.56:name==='教学楼 C'?2.42:2.13;
        pane(0,w,east?1.89:last?2.09:1.64,side?2:name==='教学楼 B'?3:4,east?iron:0xc5c5c0);
        if(!side&&!east&&l>0&&l<4&&(i+2*l)%4===1)air(-.91);
      }
      if(last)ribbon(0xd5cdc2,1.542,.196);
    }
    return finish();
  }
  if(style===4){
    const peach=[0xc68470,0xc47b6a,0xd08871,0xc8816d][index%4];
    if(side){
      body(ivory);
      if(i===1)pane(0,.76,1.2,1);
      if(i===2){box(0x9c4638,0,0,.326,W,2.14,.108,'render');pane(.83,1.09,2.026,2);}
    }else if(i%3===1&&n>6){
      body(peach);
      for(const s of [-1,1])pane(s*.793,.662,1.32,1);
    }else{
      body(0x686466);pane(0,2.81,1.96,3,0x4a4745,.34);
      box(0x878787,0,-1.052,.416,W,.844,.319,'render');
      if(i%3===0)box(ivory,-1.488,0,.619,.304,H,.736);
    }
    if(!side&&n>6){
      const group=index%2?2:n-5;
      if(i>=group&&i<group+3&&!last){
        if(i!==group+1)box(ivory,i===group?-1.40:1.4,0,.839,.484,H,.795);
        if(l===5)box(ivory,0,1.426,.877,W,.423,.861);
      }
      if(l===0||l===1)box(ivory,0,-1.48,.674,W,.32,.693);
    }
    if(last)box(ivory,0,1.52,.514,W,.327,1.132);
    if(edge===0)box(ivory,i?1.493:-1.493,0,.43,.304,H,.825);
    return finish();
  }
  if(style===3){
    const [clay,cap,interval,shift]=profile.western;
    const band=l>=6-cap,core=(i+shift)%interval===0;
    if(side){
      body(band||edge===0?ivory:clay);
      if(i===Math.floor(total/2)){
        box(ivory,0,0,.32,2.44,H,.102,'render');
        pane(0,1.12,1.238,2,0xbdbfbf);
      }
    }else{
      body(band?ivory:clay,band||profile.hipped?'render':'brick');
      const grille=name==='橘苑公寓'||name==='松苑公寓';
      pane(0,grille?2.19:1.919,grille?1.727:1.68,grille?4:3,0xd2d4d2);
      if(grille||!core&&i%3===0)air();
      if(core&&!grille)box(0x4d4748,-1.422,0,.531,.475,H,.561,'render');
      else if(i%interval===shift%interval)box(ivory,-1.54,0,.367,.209,H,.217,'render');
      if(l%2===0&&!grille||profile.hipped)ribbon(ivory,-1.506,profile.hipped?.325:.125);
      if(profile.hipped)box(0xf3eedd,0,-1.292,.633,W,.474,.954);
    }
    if(last)ribbon(ivory,1.522,.204);
    return finish();
  }
  if(style===13){
    body(index%3===0?0xe8e8de:0xdddcd5);
    if(side){
      if(i===1)pane(0,1.1,1.54,2,ivory);
    }else{
      if((i+1)%4===0){
        box(0xd2cfc7,0,0,.353,2.83,H,.28);
        pane(0,1.586,1.794,2,ivory);
      }else{
        pane(0,2.498,1.764,4,0xd9dcda);
        air(i%2?.86:-.86);
      }
      ribbon(0xcdcbc3,-1.508,.118);
    }
    return finish();
  }
  if(style===2&&front&&edge<2&&(index===1&&i<2||index!==1&&i>n-3)){
    body(0x333838);pane(0,3.14,3.105,3,0x4d5256);
    ribbon(0x524c47,-1.51,.264);
    return finish();
  }
  if((style===5||style===14)&&!side&&l===1){
    body(0x804238);pane(0,2.972,1.831,3);
    ribbon(0x895340,1.314,.43);
    return finish();
  }
  if(style===10){
    body(0x949699);
    if(!side)pane(0,2.92,2.017,3);
    box(0x407c9b,0,1.524,.479,W,.358,.807,'zinc');
    return finish();
  }
  if(style===1&&name!=='教学楼 M'){
    body(name?0x9b5548:0x995448,'brick');
    if(!side||i%3===1)pane(0,2.017,1.725,3,0xbeb7ac);
    if(last)ribbon(ivory,1.58,.12);
    return finish();
  }
  return false;
}
