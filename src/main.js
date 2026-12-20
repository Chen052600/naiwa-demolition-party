import * as T from 'three';
import {wind} from './foliage.js';
import {makeLens} from './lens.js';
import {loadAssets} from './textures.js';
import {World,Actor,clamp,damp,surface} from './world.js';
import {sites,gatePins} from './places.js';
import {makeFrog} from './frog.js';
import {lightScene,softShadow} from './art.js';
import {campus} from './campus.js';
import {FX,sounds} from './fx.js';
import {$,atlas} from './ui.js';

const V=T.Vector3,PI=Math.PI;
function run(){
  const canvas=$('game'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.046,500);
  const light=lightScene(scene,renderer),render=makeLens(renderer);
  const world=new World(),actor=new Actor(),audio=sounds();
  let mood=0,quality=0,slow=false,auto=1,avg=16,stepFrames=0;
  campus(scene,world);
  const frog=makeFrog(scene),contact=softShadow(scene),fx=new FX(scene,world,audio);
  const map=atlas(actor,warp);
  const batches=scene.children.filter(o=>o.userData.range);
  const water=scene.children.find(o=>o.userData.water);
  const keys=new Set(),stick={x:0,z:0},pointer={x:0,y:0};
  const coarse=matchMedia('(pointer:coarse)').matches;
  let isMenu=true,panel='',index=0,gate=0,trigger=false,zoom=false,locked=false,dragging=false;
  let t=0,last=0,cd=0,hint=0,best=0,score=0,combo=0,comboLife=0,noticeId;
  let first=false,armed=true,queued=false,wallBlend=0;
  let nearZoom=0,controlId=null,lookId=null,shake=true,sensitivity=1,tutorial=false;
  function size(){
    const w=innerWidth,h=innerHeight;
    camera.aspect=w/h;
    const resolution=quality===2?.76:quality===1?1.6:(coarse?1:1.23)*auto;
    renderer.setPixelRatio(Math.min(Math.max(1,devicePixelRatio),resolution,Math.sqrt((quality===1?4550000:2580000)/(w*h))));
    renderer.shadowMap.enabled=quality!==2&&(quality===1||auto>.64);
    if(!renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=true;
    renderer.setSize(w,h,false);camera.updateProjectionMatrix();
  }
  size();window.addEventListener('resize',size);
  const notify=(msg,duration=2100)=>{
    clearTimeout(noticeId);$('notice').textContent=msg;$('notice').hidden=false;
    noticeId=setTimeout(()=>$('notice').hidden=true,duration);
  };
  function refreshHUD(){
    $('score').textContent=String(score).padStart(6,'0');
    $('combo').hidden=combo<2||comboLife<=0;
    $('combo').textContent=combo+' 连击!';
    $('streak').textContent=best;$('broken').textContent=world.broken;
  }
  fx.onImpact=(n,p)=>{
    const near=actor.position.distanceTo(p);
    if(near<4.15&&p.y<actor.position.y+.85){
      actor.v.y=Math.max(actor.v.y,clamp(26-near*2.4,14,23.8));
      actor.onGround=false;actor.hops=1;
    }
    if(n>0){
      const gain=n*10;
      combo=comboLife>0?combo+1:1;comboLife=2.8;
      best=Math.max(combo,best);score+=gain*Math.min(5,combo);
      const pt=p.clone().project(camera);const tag=document.createElement('b');
      tag.textContent='+'+gain*Math.min(5,combo);
      tag.style.left=clamp(50+pt.x*50,8,92)+'%';tag.style.top=clamp(47-pt.y*50,17,88)+'%';
      $('popups').append(tag);tag.onanimationend=()=>tag.remove();
      $('cross').classList.add('hit');setTimeout(()=>$('cross').classList.remove('hit'),116);
      refreshHUD();
    }
  };
  function restore(clear=false){
    world.reset();fx.reset();cd=0;combo=0;comboLife=0;
    if(clear)score=best=0;
    // Restoring a wall inside the player would trap the character; return to the last spawn.
    let trapped=false;
    const p=actor.position;
    world.visit(p.x-.41,p.z-.41,p.x+.41,p.z+.41,b=>{
      if(!b.solid)return;
      const {min,max}=b.bounds;
      if(p.x<=min.x-.389||p.x>=max.x+.389||p.z<=min.z-.389||p.z>=max.z+.389)return;
      const y=surface(b,clamp(p.x,min.x,max.x),clamp(p.z,min.z,max.z));
      if(p.y<y-.012&&p.y+2.27>y-b.h+.012)trapped=true;
    });
    if(trapped)actor.spawn(index);
    refreshHUD();map.update();
    if(!clear){audio.play('restore');notify('校园已复原');}
  }
  function clearControls(){
    keys.clear();queued=trigger=zoom=dragging=false;stick.x=stick.z=0;lookId=controlId=null;
    $('stick').firstElementChild.style.transform='';
  }
  function lock(){
    if(coarse||innerWidth<=700||document.pointerLockElement||!canvas.requestPointerLock)return;
    try{canvas.requestPointerLock()?.catch(()=>{});}catch{}
  }
  function centered(){
    pointer.x=pointer.y=0;$('cross').style.left='50%';$('cross').style.top='50%';
  }
  function start(i){
    index=i;actor.spawn(i);isMenu=false;panel='';$('shade').hidden=true;
    document.body.className='playing';audio.activate();audio.play('click');
    clearControls();centered();refreshHUD();map.update();
    nearZoom=wallBlend=0;cd=0;hint=11;tutorial=false;$('keys').classList.remove('faded');
    $('notice').hidden=true;lock();
  }
  function warp(i){
    if(isMenu&&i<gatePins.length){gate=i;choose();back();return;}
    start(i);notify('已到达 · '+sites[i].name,1500);
  }
  function choose(){
    actor.spawn(gate);index=gate;$('spawnText').textContent=sites[gate].name;
    audio.play('click');
  }
  function show(name){
    clearControls();panel=name;
    if(document.pointerLockElement)document.exitPointerLock();
    $('shade').hidden=false;$('notice').hidden=true;
    document.querySelector('.dialog').classList.toggle('wide',name==='atlas');
    for(const id of ['atlas','paused','guide'])$(id).hidden=id!==name;
    $('heading').textContent=({atlas:isMenu?'选择出发地':'校园传送',paused:'暂停游戏',guide:'操作与设置'})[name];
    if(name==='atlas')map.show(index);
    refreshHUD();
  }
  function back(){
    if(panel==='guide'&&!isMenu){show('paused');return;}
    $('shade').hidden=true;panel='';clearControls();centered();
    if(!isMenu)lock();
  }
  document.addEventListener('pointerlockchange',()=>{
    const previous=locked;locked=document.pointerLockElement===canvas;
    centered();
    if(previous&&!locked&&!panel&&!isMenu)show('paused');
  });
  $('start').onclick=()=>start(gate);
  let qqTimer;
  $('copyQQ').onclick=async()=>{
    const number=$('qqNumber'),label=$('qqLabel');
    clearTimeout(qqTimer);
    try{
      await navigator.clipboard.writeText(number.textContent);
      label.textContent='已复制';
    }catch{
      // Local files and embedded browsers may deny clipboard access.
      window.getSelection()?.selectAllChildren(number);
      label.textContent='手动复制';
    }
    qqTimer=setTimeout(()=>label.textContent='作者 QQ',2000);
  };
  $('prev').onclick=()=>{gate=(gate+gatePins.length-1)%gatePins.length;choose();};
  $('next').onclick=()=>{gate=(gate+1)%gatePins.length;choose();};
  $('spawn').onclick=$('radar').onclick=$('openMap').onclick=()=>show('atlas');
  $('help').onclick=$('openHelp').onclick=()=>show('guide');
  $('pause').onclick=()=>show('paused');
  $('reset').onclick=()=>{restore();back();};
  $('exit').onclick=()=>{
    isMenu=true;first=false;armed=true;updateModes();setSlow(false);panel='';$('shade').hidden=true;
    document.body.className='menu';restore(true);choose();
  };
  $('resume').onclick=document.querySelector('.close').onclick=back;
  $('shade').onclick=e=>{if(e.target===$('shade'))back();};
  $('sound').onclick=()=>{
    audio.mute(audio.on);audio.play('click');
    $('sound').querySelector('use').setAttribute('href',audio.on?'#i-sound':'#i-muted');
    $('sound').title=audio.on?'关闭音效':'开启音效';
  };
  $('fullscreen').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
    }catch{notify('此浏览器未提供全屏模式');}
  };
  function setSlow(state){
    slow=state;$('slow').hidden=!state;$('bulletTime').checked=state;
  }
  $('bulletTime').onchange=e=>setSlow(e.target.checked);
  function timeOfDay(next){
    mood=next;$('day').value=String(mood);notify(['晴天','落日','蓝调夜色'][mood],1300);
  }
  $('day').onchange=e=>timeOfDay(+e.target.value);
  $('quality').onchange=e=>{quality=+e.target.value;avg=16;auto=1;stepFrames=0;size();};
  $('sensitivity').oninput=e=>sensitivity=Number(e.target.value);
  $('shake').onchange=e=>shake=e.target.checked;
  function updateModes(){
    $('hud').dataset.view=first?'first':'third';
    $('hud').classList.toggle('unarmed',!armed);
    $('equipment').textContent=armed?'火箭筒':'空手';
    $('switchView').textContent=first?'第三人称':'第一人称';
    $('switchGear').textContent=armed?'收起':'装备';
    $('shoot').disabled=!armed;
    centered();
  }
  function switchView(){
    first=!first;wallBlend=0;updateModes();
    notify(first?'第一人称':'第三人称',1100);
  }
  function switchGear(){
    armed=!armed;queued=trigger=false;keys.delete('KeyJ');
    updateModes();notify(armed?'已装备火箭筒':'已切换为空手',1100);
  }
  $('switchView').onclick=switchView;
  $('switchGear').onclick=switchGear;
  updateModes();
  function jump(){if(actor.jump(keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(stick.x,stick.z)>.95))audio.play('jump');}
  function turn(dx,dy){
    const s=.00335*sensitivity*(zoom?.52:1);
    actor.yaw-=dx*s;actor.pitch=clamp(actor.pitch-dy*s,-1.23,1.18);
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const k=e.code;
    if((k==='Escape'||k==='KeyP')&&!e.repeat){
      if(panel)back();else if(!isMenu)show('paused');
      return;
    }
    if(k==='KeyM'&&!e.repeat){
      if(panel==='atlas')back();else if(!panel)show('atlas');return;
    }
    if(panel)return;
    if(k==='KeyT'&&!e.repeat)timeOfDay((mood+1)%3);
    if(isMenu){
      if(k==='Space'&&document.activeElement===$('copyQQ'))return;
      if(e.repeat||document.activeElement?.tagName==='BUTTON'&&k==='Enter')return;
      if(k==='Enter'||k==='Space'){e.preventDefault();start(gate);}
      if(k==='ArrowLeft')$('prev').click();
      if(k==='ArrowRight')$('next').click();
      return;
    }
    if(['KeyW','KeyA','KeyS','KeyD','Space','ArrowUp','ArrowLeft','ArrowRight','ArrowDown','KeyJ','KeyR'].includes(k))e.preventDefault();
    if(k==='KeyJ'&&(e.repeat||!armed))return;
    keys.add(k);if(e.repeat)return;
    if(k==='KeyC')switchView();
    if(k==='KeyQ')switchGear();
    if(k==='Space')jump();
    if(k==='KeyR')restore();
    if(k==='KeyV')setSlow(!slow);
    if(k==='KeyH')show('guide');
    if(k==='KeyF')document.body.classList.toggle('clean');
    if(k==='KeyJ'&&cd<=0)queued=true;
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{clearControls();if(!isMenu&&!panel)show('paused');});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!isMenu&&!panel)show('paused');});
  canvas.oncontextmenu=e=>e.preventDefault();
  function cursor(e){
    pointer.x=e.clientX/innerWidth*2-1;pointer.y=1-e.clientY/innerHeight*2;
    $('cross').style.left=e.clientX+'px';$('cross').style.top=e.clientY+'px';
  }
  let tx=0,ty=0;
  canvas.onpointerdown=e=>{
    if(panel||isMenu)return;
    if(e.pointerType!=='touch'){
      if(e.button===2&&!locked)canvas.setPointerCapture(e.pointerId);
      return;
    }
    e.preventDefault();lookId=e.pointerId;tx=e.clientX;ty=e.clientY;
    canvas.setPointerCapture(lookId);
  };
  // Mouse events report every button edge. Pointer events only report
  // the first press and last release of a chord such as RMB + LMB.
  function pressTrigger(){
    if(!armed||panel||isMenu)return;
    trigger=true;if(cd<=0)queued=true;
  }
  canvas.onmousedown=e=>{
    if(panel||isMenu||e.sourceCapabilities?.firesTouchEvents)return;
    if(e.button===0){
      if(!locked&&!dragging)cursor(e);
      pressTrigger();
    }
    if(e.button===2){e.preventDefault();zoom=dragging=true;centered();}
  };
  window.addEventListener('mouseup',e=>{
    if(e.button===0)trigger=false;
    if(e.button===2){zoom=false;dragging=false;}
  });
  document.addEventListener('mousemove',e=>{
    if(panel||isMenu||coarse)return;
    if(locked||dragging)turn(e.movementX,e.movementY);
    else if(e.target===canvas)cursor(e);
  });
  canvas.onpointermove=e=>{
    if(e.pointerId!==lookId)return;
    turn((e.clientX-tx)*1.68,(e.clientY-ty)*1.68);tx=e.clientX;ty=e.clientY;
  };
  function release(e){
    if(e.type==='pointercancel'&&e.pointerType==='mouse')trigger=zoom=dragging=false;
    if(e.pointerId===lookId)lookId=null;
    if(e.pointerId===controlId){
      controlId=null;stick.x=stick.z=0;$('stick').firstElementChild.style.transform='';
    }
  }
  addEventListener('pointerup',release);addEventListener('pointercancel',release);
  function moveStick(e){
    if(controlId!==e.pointerId)return;
    const r=$('stick').getBoundingClientRect(),x=e.clientX-r.x-r.width*.5,y=e.clientY-r.y-r.height*.5;
    const len=Math.max(Math.hypot(x,y),r.width*.35);stick.x=x/len;stick.z=-y/len;
    $('stick').firstElementChild.style.transform='translate('+stick.x*73+'%,'+(-stick.z*73)+'%)';
  }
  $('stick').onpointerdown=e=>{controlId=e.pointerId;$('stick').setPointerCapture(controlId);moveStick(e);};
  $('stick').onpointermove=moveStick;
  $('jump').onpointerdown=jump;
  $('shoot').onpointerdown=e=>{e.preventDefault();$('shoot').setPointerCapture(e.pointerId);pressTrigger();};
  $('shoot').onpointerup=$('shoot').onpointercancel=$('shoot').onlostpointercapture=()=>trigger=false;
  function fire(){
    if(isMenu||panel||!armed||cd>0)return;
    const origin=actor.position.clone().add(new V(0,1.77,0));
    const aimDir=new V(pointer.x,pointer.y,.5).unproject(camera).sub(camera.position).normalize();
    const startPoint=camera.position.clone().addScaledVector(aimDir,obstructing.length?4.2:camera.near);
    const aim=world.trace(startPoint,aimDir,126);
    if(aim.point.distanceTo(camera.position)<origin.distanceTo(camera.position)-.4)aim.point.copy(origin).addScaledVector(aimDir,8);
    if(first){
      // Start along the eye ray without skipping a surface at arm's length.
      const distance=Math.min(.94,aim.length*.45);
      const check=world.trace(camera.position,aimDir,distance,.092);
      fx.shoot(camera.position.clone().addScaledVector(aimDir,Math.max(0,check.length-.04)),aim.point);
    }else{
      const off=frog.muzzle.clone().sub(origin);
      const check=world.trace(origin,off.clone().normalize(),off.length(),.092);
      fx.shoot(check.point,aim.point);
    }
    actor.kick=1;cd=.418;
  }
  function menuCam(){
    const aspect=camera.aspect,portrait=aspect<.8,base=sites[gate],yaw=base.yaw;
    const back=new V(Math.sin(yaw),0,Math.cos(yaw)),right=new V(Math.cos(yaw),0,-Math.sin(yaw));
    const D=portrait?34:Math.max(gate===0?26.6:32,39/aspect);
    const fov=portrait?62:44,th=Math.tan(fov*PI/360);
    camera.near=.055;camera.fov=fov;camera.updateProjectionMatrix();
    camera.position.set(base.pin[0],portrait?.97:1.48,base.pin[1])
      .addScaledVector(back,D).addScaledVector(right,portrait?1.1:3.7);
    const camYaw=yaw+Math.atan((portrait?1.1:3.7)/D)+(portrait?0:Math.atan((gate===1?.41:gate===2?.08:.33)*th*aspect));
    const pitch=portrait?.129:gate===0?.052:.027;
    camera.rotation.set(pitch,camYaw,0,'YXZ');
    const size=portrait?Math.max(5.1,2.52/aspect):Math.max(5.02,5.66/aspect);
    const strafe=new V(Math.cos(camYaw),0,-Math.sin(camYaw));
    const ahead=new V(-Math.sin(camYaw),0,-Math.cos(camYaw));
    actor.position.copy(camera.position).addScaledVector(ahead,size).addScaledVector(strafe,(portrait?-.106:.359)*size*th*aspect);
    actor.position.y=.03;
    actor.walk=actor.kick=0;actor.onGround=true;
    frog.pose(t,actor,true);frog.root.rotation.y+=camYaw;
    camera.updateMatrixWorld();
  }
  const obstructing=[];
  function restoreCamera(){
    for(const part of obstructing)if(part.live)for(const set of part.visuals)set(true);
    obstructing.length=0;
  }
  // Only hide portions between the shoulder and the lens. Original collision
  // boxes remain in the world for movement, rockets and the next frame.
  function clearBoom(p,eye){
    const dx=eye.x-p.x,dz=eye.z-p.z;
    const distance=Math.hypot(dx,dz);
    world.visit(Math.min(eye.x,p.x)-2.4,Math.min(eye.z,p.z)-2.4,
      Math.max(eye.x,p.x)+2.4,Math.max(eye.z,p.z)+2.4,part=>{
        const {min,max}=part.bounds;
        if(max.y<=p.y+.04||min.y>Math.max(eye.y,p.y+2.48)+1.5)return;
        const qx=clamp(p.x,min.x,max.x),qz=clamp(p.z,min.z,max.z);
        const behind=(qx-p.x)*dx+(qz-p.z)*dz;
        if(behind<-.005&&min.y<p.y+2.21)return;
        const steps=Math.max(3,Math.ceil(distance/.48));
        let obstructs=false;
        for(let j=0;j<=steps;j++){
          const s=j/steps,x=p.x+dx*s,z=p.z+dz*s;
          const r=part.facade&&part.type==='glass'?2.16:1.08;
          if(x<min.x-r||x>max.x+r||z<min.z-r||z>max.z+r)continue;
          const y=p.y+1.54+(eye.y-p.y-1.54)*s;
          if(max.y<y-1.42||min.y>y+1.48)continue;
          obstructs=true;break;
        }
        if(!obstructs)return;
        obstructing.push(part);
        for(const set of part.visuals)set(false);
    });
  }
  function gameplay(dt,realDt){
    const down=key=>keys.has(key)?1:0;
    actor.yaw+=(down('ArrowLeft')-down('ArrowRight'))*dt*2.15*sensitivity;
    actor.pitch=clamp(actor.pitch+(down('ArrowUp')-down('ArrowDown'))*dt*1.42*sensitivity,-1.23,1.18);
    const side=down('KeyD')-down('KeyA')+stick.x, forward=down('KeyW')-down('KeyS')+stick.z;
    const fast=keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(stick.x,stick.z)>.95;
    for(let left=dt;left>0;left-=1/90)actor.walkStep(world,Math.min(left,1/90),side,forward,fast);
    const p=actor.position,y=actor.yaw;
    nearZoom=damp(nearZoom,zoom?1:0,14,realDt);
    const pitch=actor.pitch+actor.kick*.013;
    const view=new V(-Math.sin(y)*Math.cos(pitch),Math.sin(pitch),-Math.cos(y)*Math.cos(pitch));
    const right=new V(Math.cos(y),0,-Math.sin(y));
    camera.near=.055;
    if(first){
      camera.position.copy(p);
      camera.position.y+=2.20+.014*Math.sin(actor.stride*2)*actor.walk;
    }else{
      const pivot=p.clone().add(new V(0,2.37,0));
      const boom=view.clone().multiplyScalar(-6.7+nearZoom*2.6).addScaledVector(right,(1.37-.32*nearZoom)*Math.min(1,.51+camera.aspect*.48));
      const requested=boom.length();
      const pos=world.trace(pivot,boom.clone().normalize(),requested,.164,true);
      // Keep the minimum reach shorter than the zoomed boom. At full
      // zoom the old fixed minimum falsely triggered camera collision.
      const minimum=4.42-1.34*nearZoom;
      const confined=pos.length<minimum && (pos.target||pos.ground);
      const reach=Math.max(minimum,pos.length);
      wallBlend=damp(wallBlend,confined?1:0,12,realDt);
      camera.position.copy(pivot).addScaledVector(boom,reach/requested);
      camera.position.y=Math.max(.25,camera.position.y-wallBlend*.25);
      if(confined)clearBoom(p,camera.position);
    }
    camera.rotation.set(pitch,y,0,'YXZ');
    if(shake){
      camera.position.x+=fx.shake*(Math.random()-.5);camera.position.y+=fx.shake*(Math.random()-.5);
    }
    camera.fov=(first?68-18*nearZoom:53+10*wallBlend-12*nearZoom)+Math.max(0,.9-camera.aspect)*27+actor.kick*.91;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    frog.pose(t,actor,false,actor.pitch,armed);
    frog.root.visible=!first;
    cd=Math.max(0,cd-dt);
    if((queued||trigger||keys.has('KeyJ'))&&cd<=0)fire();
    queued=false;
    fx.update(dt,p,camera);$('heat').style.transform='scaleX('+(1-cd/.418)+')';
    if(comboLife>0&&(comboLife-=dt)<=0)$('combo').hidden=true;
    if(hint>0){
      hint-=dt;
      if(!tutorial&&hint<10.45){
        tutorial=true;
        if(!coarse&&index<4&&!first&&armed&&$('notice').hidden)notify(locked?'移动鼠标瞄准 · 左键连发 · 右键拉近':'右键拖动转向 · 左键发射 · 方向键调整视角',3100);
      }
      if(hint<=0)$('keys').classList.add('faded');
    }
    if(Math.floor(12*t)!==Math.floor(12*(t-dt)))map.update();
  }
  function frame(now){
    requestAnimationFrame(frame);
    const elapsed=last?Math.min(.09,(now-last)*.001):.016;last=now;
    const dt=elapsed*(slow?.35:1);
    if(panel||document.hidden)return;
    if(!quality&&!isMenu){
      avg=avg*.955+elapsed*45;
      if(++stepFrames>155){
        const q=avg>32?Math.max(.6,auto-.2):avg<19?Math.min(1,auto+.1):auto;
        stepFrames=0;if(q!==auto){auto=q;size();}
      }
    }
    restoreCamera();t+=dt;frog.root.visible=true;
    if(isMenu)menuCam();else gameplay(dt,elapsed);
    const p=actor.position;
    contact.position.set(p.x,.077,p.z);contact.scale.set(2.02,1.07,1);
    contact.material.opacity=.64/(1+p.y*.78);
    light(camera,p,t,isMenu,mood);fx.weather(p,t);
    water.userData.mirror=quality!==2&&auto>.71;
    water.material.uniforms.time.value=t;wind.value=t;
    const draw=quality===2?126:isMenu?165:quality===1?276:auto>.77?214:173;
    for(const b of batches){
      const r=b.userData.range;b.visible=(r.x-p.x)**2+(r.z-p.z)**2<(Math.min(draw,r.far)+r.reach)**2;
    }
    render(scene,camera,mood,quality,auto,!isMenu&&first&&armed?frog.hands(camera,actor,t,nearZoom,mood):null);
    if(!$('splash').hidden)$('splash').hidden=true;
  }
  choose();requestAnimationFrame(frame);
}
loadAssets().then(run).catch(err=>{
  console.error(err);
  $('splash').textContent=String(err).includes('WebGL')?'需要 WebGL 2，请使用开启硬件加速的新版 Edge 或 Chrome 打开。':'加载失败，请重新打开游戏。'+err.message;
});
