import {plans,parking,passages,bridges,stairs,sites,placeName,X,Z,UNIT,BAY,provisional,bounds,gatePins} from './places.js';
import {roads,courts,fields,lake} from './layout.js';
export const $=id=>document.getElementById(id);
export function atlas(actor,onWarp){
  const mini=$('mini').getContext('2d'), large=$('map').getContext('2d');
  let picked=0,selection='校门';
  const mw=bounds.east-bounds.west,mh=bounds.south-bounds.north,midX=(bounds.east+bounds.west)/2,midZ=(bounds.south+bounds.north)/2;
  function chart(c,small){
    const w=c.canvas.width,h=c.canvas.height;
    const scale=small?1.09:w/mw;
    const cx=small?actor.position.x:midX,cz=small?actor.position.z:midZ;
    c.fillStyle='#35433f';c.fillRect(0,0,w,h);
    c.save();c.translate(w/2,h/2);c.scale(scale,scale);c.translate(-cx,-cz);
    function rect(x,z,width,height,col){c.fillStyle=col;c.fillRect(x-width/2,z-height/2,width,height);}
    function dot(x,z,r,col){c.fillStyle=col;c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fill();}
    rect(midX,midZ,mw,mh,'#455a4e');
    for(let j=0;j<3400;j++){
      const x=midX+Math.sin(j*352.43)*mw/2,z=midZ+Math.cos(j*4343.12)*mh/2;
      dot(x,z,1.42+j%5*.58,j%2?'#3d5145':'#526555');
    }
    for(const [x,z,w,h] of roads)rect(x,z,w+1.83,h+1.83,'#5d695e');
    for(const [x,z,w,h] of roads)rect(x,z,w,h,'#a8ada1');
    rect(X(1280),Z(699),286*UNIT,70*UNIT,'#a49480');
    for(const [u,v,w,h] of fields){
      c.strokeStyle='#c56345';c.lineWidth=5.42;c.fillStyle='#68b574';
      c.beginPath();c.roundRect(X(u)-w*UNIT*.475,Z(v)-h*UNIT*.475,w*UNIT*.95,h*UNIT*.95,37);c.fill();c.stroke();
      c.strokeStyle='#d7ffc6';c.lineWidth=.69;c.strokeRect(X(u)-w*UNIT*.29,Z(v)-h*UNIT*.334,w*UNIT*.58,h*UNIT*.668);
      c.beginPath();c.arc(X(u),Z(v),6,0,Math.PI*2);c.stroke();
    }
    for(const [u,v,n,m,w,h] of courts)for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const x=X(u+(i+.5)*w),z=Z(v+(j+.5)*h);
      rect(x,z,w*UNIT-.4,h*UNIT-.4,'#d57764');rect(x,z,w*UNIT*.83,h*UNIT*.875,'#439170');rect(x,z,w*UNIT*.83,.36,'#fff');
    }
    c.beginPath();for(const [u,v] of lake)c.lineTo(X(u),Z(v));c.closePath();c.fillStyle='#568da0';c.fill();
    for(let i=0;i<38;i++){dot(X(662)+i*6.3,Z(785)+4.8,1.8,'#73915e');dot(X(662)+i*6.3,Z(785)-4.8,1.8,'#788d62');}
    rect(X(593),Z(968),10.3,109.5,'#94979a');
    rect(X(593),Z(968),10.3,22,'#eec554');
    rect(parking.x,parking.z,parking.w,parking.d,'#aaa997');
    for(const q of [-1.5,-.5,.5,1.5]){
      const v=parking.z+q*parking.spacing;
      rect(parking.x,v,72,10.6,'#898b7b');
      rect(parking.x,v,72,1.7,'#475846');
      for(let i=-5;i<=5;i++)rect(parking.x+i*7.12,v,1.26,10.6,'#526349');
    }
    for(const b of bridges)rect(b.x,b.z,b.w,b.d,'#8da6a9');
    for(const stair of stairs){
      rect(stair.x,stair.z+stair.length/2,stair.width,stair.length,'#d8cbb8');
      for(let j=0;j<6;j++)rect(stair.x,stair.z+stair.landing+j*1.75,stair.width,.37,'#848377');
    }
    // Trace the external silhouette once. Interior seams of the source
    // rectangles must not look like roads on either map.
    for(const {wings,outlines} of plans){
      const [x,z,n,,,name,,style]=wings[0];
      const residence=wings[0][8]==='公寓';
      if(style===8){dot(x,z+1,n*BAY*.5,'#26302e');dot(x,z,n*BAY*.5,'#bd846b');continue;}
      c.beginPath();
      for(const loop of outlines){
        c.moveTo(...loop[0]);
        for(let i=1;i<loop.length;i++)c.lineTo(...loop[i]);
        c.closePath();
      }
      c.lineWidth=1.65;c.strokeStyle='#26302e';c.stroke();
      c.fillStyle=residence?'#c8c4ad':name.endsWith('餐厅')?'#edba68':(style===6||name==='礼堂')?'#bd846b':'#769297';
      c.fill('evenodd');
      for(const loop of outlines){
        for(let i=0;i<loop.length;i++){
          const [x,z]=loop[i],[u,v]=loop[(i+1)%loop.length];
          if(z===v&&u>x)rect((x+u)/2,z+.7,u-x,1.4,residence?'#fff':'#9aadb0');
        }
      }
    }
    for(const p of passages)rect(p.x,p.z,p.w+2,p.d*.72,'#e3d5bd');
    for(const [i,[x,z]] of gatePins.entries())rect(X(x),Z(z),i===1?4:27,i===1?25:4,'#fbba55');
    if(!small){
      for(const [i,p] of sites.entries()){
        const [x,z]=p.pin;const active=p.category===selection;
        if(i===picked){dot(x,z,8,'#fff');dot(x,z,6.9,'#ffae1d');}
        if(!active)continue;
        const label=p.name.replace('教学楼 ','').replace('北区公寓 ','北').replace('公寓','').trim()+(provisional(p.name)?'＊':'');
        c.textAlign='center';c.textBaseline='middle';
        c.font='900 '+(selection==='校门'?21:selection==='公寓'?13.1:16.2)+'px "Microsoft YaHei",sans-serif';
        c.lineWidth=4.92;c.strokeStyle='#fffdf1';c.strokeText(label,x,z,82);
        c.fillStyle=i===picked?'#a94f1f':'#172421';c.fillText(label,x,z,82);
      }
    }
    c.translate(actor.position.x,actor.position.z);c.rotate(-actor.yaw);
    c.beginPath();c.moveTo(0,-7);c.lineTo(5,5.6);c.lineTo(0,3.8);c.lineTo(-5,5.6);c.closePath();
    c.strokeStyle='white';c.lineWidth=2.3;c.lineJoin='round';c.stroke();c.fillStyle='#ffc148';c.fill();
    c.restore();
    c.font='900 '+(small?24:32)+'px Arial';c.textAlign='center';c.fillStyle='#fff';c.fillText('N',small?150:43,small?28:44);
  }
  function build(){
    $('tabs').replaceChildren();$('destinations').replaceChildren();
    for(const name of ['校门','教学楼','公寓','餐厅','场馆','风景']){
      const b=document.createElement('button');b.textContent=name;b.classList.toggle('active',selection===name);
      b.onclick=()=>{selection=name;build();};$('tabs').append(b);
    }
    for(const [i,s] of sites.entries())if((s.category||'地标')===selection){
      const b=document.createElement('button');b.textContent=s.name+(provisional(s.name)?'＊':'');
      if(provisional(s.name))b.title='示意名称或编号，待进一步确认';
      b.classList.toggle('selected',picked===i);
      b.onmouseenter=()=>{picked=i;chart(large,false);};
      b.onclick=()=>onWarp(i);$('destinations').append(b);
    }
    $('destinations').scrollTop=0;chart(large,false);
  }
  $('map').onclick=e=>{
    const r=$('map').getBoundingClientRect();
    const x=((e.clientX-r.left)/r.width-.5)*mw+midX,z=((e.clientY-r.top)/r.height-.5)*mh+midZ;
    let min=34,idx=-1;
    sites.forEach((s,i)=>{const d=Math.hypot(x-s.pin[0],z-s.pin[1])*(s.category===selection?.65:1);if(d<min){min=d;idx=i;}});
    if(idx>=0)onWarp(idx);
  };
  return {update(){chart(mini,true);$('location').textContent=placeName(actor.position.x,actor.position.z);},
    show(index){picked=index;selection=sites[index].category||'地标';build();}};
}
