import {meetingOutput} from './meeting.mjs';
import {Director,dist,between,mix,clamp,smooth,chakraSize} from './director.mjs?v=6';
import {shield,trackShield} from './shield.mjs';
import {renderShot} from './shots.mjs?v=5';
const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d'),feed=$('video'),start=$('#start'),badge=$('#badge'),msg=$('#message');
const meeting=location.port==='8776'&&new URLSearchParams(location.search).has('meeting')?meetingOutput(feed,canvas):null;
if(meeting){
 document.body.classList.add('meeting');
 start.lastElementChild.textContent='Start meeting camera';
}
let W,H,unit,dpr;
function resize(){
 W=meeting?Math.min(innerWidth,innerHeight*16/9):innerWidth;H=meeting?W*9/16:innerHeight;unit=Math.min(W,H);dpr=Math.min(2,devicePixelRatio);
 canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
}
resize();addEventListener('resize',resize);
function clip(name,loop=true){
 const v=document.createElement('video');v.muted=v.playsInline=true;v.loop=loop;v.preload='auto';
 if(name)v.src=name+'.mp4';
 return v;
}
const clips=['Chakra','Blue','Red','Hollow-Purple'].map(name=>clip(name));
// Each hand can start the transformation at a different time.
const bladeClips=[clip(null,false),clip(null,false)];
// The loopback server serves whole files. A shared blob allows precise
// seeks past the initial transformation even without HTTP range support.
fetch('Rasenshuriken.mp4').then(res=>{
 if(!res.ok)throw Error('Missing Rasenshuriken clip');
 return res.blob();
}).then(blob=>{
 const url=URL.createObjectURL(blob);
 for(const v of bladeClips)v.src=url;
}).catch(()=>{$('#message').textContent='Rasenshuriken could not load. Reload to retry.'});
const colors=['#29B6F6','#29B6F6','#EF5350','#AB47BC'];
let live=false,worker,stream,ready=false,busy=false,prevVideo=-1,director=new Director(),demo=3,epoch=performance.now(),last=epoch;
function stop(message=''){
 meeting?.stop();if(meeting)$('#meeting').textContent='Meeting mode';
 worker?.terminate();worker=null;stream?.getTracks().forEach(t=>t.stop());stream=null;feed.srcObject=null;
 live=ready=busy=false;prevVideo=-1;director=new Director();document.body.classList.remove('live');
 badge.textContent='Preview v5';badge.style.removeProperty('--c');start.disabled=false;start.lastElementChild.textContent='Start camera';msg.textContent=message;
}
start.onclick=async()=>{
 if(live){stop();return}
 start.disabled=true;msg.textContent='';start.lastElementChild.textContent='Connecting…';
 try{
  const physical=meeting&&(await navigator.mediaDevices.enumerateDevices()).find(d=>d.kind==='videoinput'&&d.label&&!/virtual|OBS/i.test(d.label));
  stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{...(!meeting?{}:{deviceId:{ideal:physical?.deviceId||''}}),width:{ideal:1280},height:{ideal:720},facingMode:'user'}});
  if(meeting&&/OBS Virtual Camera/i.test(stream.getVideoTracks()[0].label)){
   const real=(await navigator.mediaDevices.enumerateDevices()).find(d=>d.kind==='videoinput'&&!/virtual|OBS/i.test(d.label));
   stream.getTracks().forEach(t=>t.stop());
   if(!real)throw Error('No physical camera');
   stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{deviceId:{exact:real.deviceId},width:1280,height:720}});
  }
  feed.srcObject=stream;await feed.play();
  stream.getVideoTracks()[0].onended=()=>stop('Camera disconnected');
  worker=new Worker('tracker.js?v=5');
  worker.onerror=()=>stop('Tracking failed to load. Try Chrome or Edge.');
  worker.onmessage=({data})=>{
   if(data.error){console.error(data.error);stop('Tracking unavailable. Try restarting in Chrome or Edge.');return}
   if(data.ready){
    live=ready=true;meeting?.start();document.body.classList.add('live');badge.textContent='Live';
    start.disabled=false;start.lastElementChild.textContent='Stop camera';$('aside').hidden=true;return;
   }
   busy=false;
   const sw=feed.videoWidth,sh=feed.videoHeight,k=Math.max(W/sw,H/sh);
   director.update(data.hands.map(p=>p.map(({x,y,z})=>({
    x:W/2+(.5-x)*sw*k,y:H/2+(y-.5)*sh*k,z:z*sw*k
   }))),performance.now(),W,data.world,data.sides);
  };
  worker.postMessage({init:true});
 }catch(e){stop(e.name==='NotAllowedError'?'Allow camera access in your browser, then try again.':'Camera unavailable. Check the device and close other camera apps.')}
};
addEventListener('pagehide',()=>stop());
async function detect(now){
 if(!ready||busy||feed.readyState<2||prevVideo===feed.currentTime)return;
 busy=true;prevVideo=feed.currentTime;const current=worker;
 try{
  const frame=await createImageBitmap(feed,{resizeWidth:Math.min(768,feed.videoWidth),resizeHeight:Math.round(Math.min(768,feed.videoWidth)*feed.videoHeight/feed.videoWidth)});
  if(worker!==current){frame.close();return}
  worker.postMessage({frame,time:now},[frame]);
 }catch(e){if(worker===current)stop('Camera frames unavailable. Restart the camera.')}
}
$('#help').onclick=()=>{$('aside').hidden=!$('aside').hidden};
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
 demo=+b.dataset.id;epoch=performance.now();
 if(demo===4)bladeClips[0].currentTime=0;
 document.querySelectorAll('nav button').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
});
const tau=Math.PI*2;
function glow(x,y,r,color,opacity){
 const grad=ctx.createRadialGradient(x,y,0,x,y,r);
 grad.addColorStop(0,color);grad.addColorStop(.44,color+'66');grad.addColorStop(1,color+'00');
 ctx.globalAlpha=opacity;ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,2*r,2*r);
}
const active=new Set();
// Perspective-project spark paths around the tracked center, dimming the far side.
function sparks(id,p,r,alpha){
 const time=performance.now()/1000;
 for(let j=0;j<52;j++){
  const phase=(j*.618+time*(.36+.05*(j%7)))%1;
  const theta=j*2.4+time*(j%2?-1:1)*(id===0?4:1.35);
  const radius=r*(id===0?1.1+.53*phase:1+1.86*(id===1?1-phase:phase));
  const tilt=j*4.13+time*.34;
  const z=Math.sin(theta)*Math.sin(tilt);
  const scale=4/(4-z);
  const x=radius*Math.cos(theta)*scale,y=radius*Math.sin(theta)*Math.cos(tilt)*scale;
  ctx.globalAlpha=alpha*(.61+.36*z)*Math.sin(Math.PI*phase);
  ctx.fillStyle=j%4===0?'#ffffff':colors[id];
  ctx.beginPath();ctx.arc(p.x+x,p.y+y,scale*(.65+j%3*.43),0,tau);ctx.fill();
 }
}
function orb(id,p,r,alpha=1,speed=0){
 if(alpha<.005||r<1)return;
 const v=clips[id];active.add(v);
 if(v.paused)v.play().catch(()=>{});
 const rate=1+Math.min(.35,speed*.024);
 if(Math.abs(rate-v.playbackRate)>.045)v.playbackRate=rate;
 const size=r*[4.8,8.8,9.5,5.85][id];
 ctx.save();ctx.globalCompositeOperation='screen';
 glow(p.x,p.y,r*2.9,colors[id],alpha*.26);
 if(v.readyState>=2){ctx.globalAlpha=alpha;ctx.drawImage(v,p.x-size/2,p.y-size/2,size,size)}
 sparks(id,p,r,alpha);
 ctx.restore();
}
function arc(a,b,k,time){
 const d=dist(a,b);if(k<=0||d<2)return;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=k;
 const grad=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
 grad.addColorStop(0,'#37baff');grad.addColorStop(.52,'#edbcff');grad.addColorStop(1,'#ff485c');
 ctx.strokeStyle=grad;ctx.shadowColor='#af60ff';ctx.shadowBlur=9;
 for(let j=0;j<3;j++){
  ctx.beginPath();ctx.lineWidth=j===0?1.7:.7;
  for(let i=0;i<=54;i++){
   const u=i/54,q=Math.sin(u*Math.PI)*(.07*Math.sin(u*13+time*9+j*4)+.025*Math.sin(i*3.3-time*34+j)+.015*Math.sin(i*17+time*55));
   ctx.lineTo(mix(a.x,b.x,u)+(b.y-a.y)*q,mix(a.y,b.y,u)-(b.x-a.x)*q);
  }ctx.stroke();
 }ctx.restore();
}
function blades(v,p,r,alpha,limit){
 if(!v?.src||alpha<.005)return;
 active.add(v);
 // The first pass unfolds the blades. Loop only the full-speed spin.
 if(!v.seeking&&(v.ended||v.currentTime>=3.73))v.currentTime=2.10;
 if(v.paused)v.play().catch(()=>{});
 const size=mix(r*10.2,Math.min(limit,r*9.2),smooth(v.currentTime/.96));
 ctx.save();ctx.globalCompositeOperation='screen';
 glow(p.x,p.y,size*.31,'#29B6F6',alpha*.26);
 if(v.readyState>=2){ctx.globalAlpha=alpha;ctx.drawImage(v,p.x-size/2,p.y-size/2,size,size)}
 ctx.restore();
}
function lensHit(t){
 if(t<0||t>=1)return;
 const wave=1-(1-t)**3,reach=Math.hypot(W,H)*.58;
 ctx.save();ctx.translate(W/2,H/2);
 glow(0,0,reach,'#b14dff',.58*(1-t)**3);
 glow(0,0,unit*.73,'#ffeaff',.76*Math.exp(-t*9));
 ctx.strokeStyle='#edceff';ctx.shadowColor='#ad42ff';ctx.shadowBlur=14;
 for(let j=0;j<2;j++){
  ctx.globalAlpha=(1-t)**2*(j ? .5 : .95);
  ctx.lineWidth=(1-t)*(j?3:9);
  ctx.beginPath();ctx.arc(0,0,unit*.07+reach*wave*(j ? .74 : 1),0,tau);ctx.stroke();
 }
 ctx.shadowBlur=0;
 for(let i=0;i<84;i++){
  const a=i*2.4,l=reach*(.15+wave*(.25+i%17/19));
  ctx.globalAlpha=(1-t)**2*(.25+i%7/10);
  ctx.lineWidth=1+i%4;
  ctx.beginPath();ctx.moveTo(Math.cos(a)*l,Math.sin(a)*l);
  const end=l+unit*(.04+i%11*.022)*(1-t);
  ctx.lineTo(Math.cos(a)*end,Math.sin(a)*end);ctx.stroke();
 }
 ctx.restore();
}
function purple(p,r,t,flight=-1,alpha=1){
 if(t<0||flight>=.95||alpha<=0)return;
 const u=clamp(flight/.62),advance=u*u;
 const opacity=alpha*(1-smooth((flight-.53)/.23));
 // Project the advancing orb toward the lens. Keep its launch point
 // fixed in world space after release, even if the hand moves away.
 const center=flight<0?p:between(p,{x:W/2,y:H/2},smooth(u));
 const radius=r*(.62+.45*smooth(t/.31)+.18*Math.exp(-t*6));
 const projected=radius/(1-.85*advance)+unit*.33*advance;
 orb(3,center,projected,opacity);
 ctx.save();ctx.globalCompositeOperation='screen';
 if(flight>=0){
  glow(center.x,center.y,projected*2.2,'#d58fff',opacity*.6*u);
  for(let j=0;j<52;j++){
   const a=j*2.4,rad=projected*(.74+(j%11)*.12);
   ctx.globalAlpha=opacity*.72*Math.sin(Math.PI*u);
   ctx.strokeStyle=j%2?'#dfa5ff':'#fff1ff';ctx.lineWidth=1+j%3;
   ctx.beginPath();ctx.moveTo(center.x+Math.cos(a)*rad,center.y+Math.sin(a)*rad);
   ctx.lineTo(center.x+Math.cos(a)*rad*(1+u),center.y+Math.sin(a)*rad*(1+u));ctx.stroke();
  }
 }
 glow(p.x,p.y,r*4,'#e199ff',opacity*.86*Math.exp(-t*6));
 for(let i=0;i<3;i++){
  const f=clamp((t-.18*i)/1.13);
  ctx.globalAlpha=opacity*.8*Math.sin(f*Math.PI)*(1-f);ctx.strokeStyle='#efb2ff';ctx.lineWidth=3-2*f;
  ctx.beginPath();ctx.arc(p.x,p.y,r*(.6+3.3*(1-(1-f)**2)),0,tau);ctx.stroke();
 }
 lensHit((flight-.58)/.37);
 ctx.restore();
}
const bones=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]];
function skeleton({p,last},now,carrier){
 ctx.save();ctx.globalAlpha=.46*(1-smooth((now-last-70)/160));ctx.strokeStyle='#c5e8ff';ctx.lineWidth=1;
 for(const chain of bones){ctx.beginPath();for(const n of chain)ctx.lineTo(p[n].x,p[n].y);ctx.stroke()}
 ctx.fillStyle='#d5f7ff';for(const pt of p){ctx.beginPath();ctx.arc(pt.x,pt.y,2.1,0,tau);ctx.fill()}
 if(carrier){
  ctx.strokeStyle='#cc83ff';ctx.lineWidth=3;
  ctx.shadowColor='#aa46ff';ctx.shadowBlur=7;
  ctx.beginPath();for(const n of [5,6,7,8])ctx.lineTo(p[n].x,p[n].y);ctx.stroke();
 }
 ctx.restore();
}
function camera(now,dt){
 const tracks=director.tracks;
 const burst=director.burst;
 const latest=director.shots.at(-1);
 const carrier=burst&&burst.shot==null?burst.owner:null;
 if(!meeting)for(const t of tracks)skeleton(t,now,t===carrier);
 const gesture=tracks.find(t=>now-t.last<150&&['palm','blades','shield'].includes(t.kind))?.kind;
 const label=burst?(carrier?'Purple · Index':'Purple · Launch'):
  latest?(latest.color===1?'Blue · Launch':'Red · Launch'):
  gesture==='shield'?'Mystic Shield':gesture==='blades'?'Rasenshuriken':gesture==='palm'?'Rasengan':'Live';
 if(badge.textContent!==label){
  badge.textContent=label;
  badge.style.setProperty('--c',burst?'#d492ff':latest?colors[latest.color]:gesture==='shield'?'#ff681b':gesture?'#29b6f6':'#70efc0');
 }
 const pair=tracks.filter(t=>t.loaded&&t.kind==='pair'&&now-t.last<180).sort((a,b)=>a.color-b.color);
 let pull=0,mid;
 if(pair.length===2&&!burst&&!director.lock){
  const [a,b]=pair;mid=between(a.tip,b.tip);
  pull=smooth((4.6-dist(a.tip,b.tip)*2/(a.r+b.r))/3.3);
  arc(a.tip,b.tip,pull,now/1000);
 }
 for(const t of tracks){
  const visible=now-t.last<145&&!burst;
  trackShield(ctx,t,visible,now,unit,W);
  const {radius,diameter}=chakraSize(t.palmSize,unit);
  const transform=visible&&t.kind==='blades';
  if(transform&&!t.blade){
   t.blade=bladeClips.find(v=>!tracks.some(o=>o.blade===v));
   if(t.blade)t.blade.currentTime=0;
  }
  t.blend=mix(t.blend||0,+transform,1-Math.exp(-dt/94));
  if(!transform&&t.blend<.005)t.blade=null;
  blades(t.blade,t.palm,radius,t.blend,diameter);
  for(const id of [0,1,2]){
   const target=visible&&(id===0?t.kind==='palm':!director.lock&&t.loaded&&id===t.color);
   t.levels??=[0,0,0];
   if(director.shots.some(s=>s.color===id)){t.levels[id]=0;continue}
   const f=t.levels[id]=mix(t.levels[id],+target,1-Math.exp(-dt/(burst?44:104)));
   const p=id===0?t.palm:mid?between(t.anchor,mid,pull*.42):t.anchor;
   orb(id,p,(id===0?radius:Math.min(unit*.108,t.r*.48))*(.42+.58*f),f,t.speed);
  }
 }
 for(const s of director.shots){
  renderShot(ctx,orb,glow,W,H,s.color,s,Math.min(unit*.108,s.r*.48),(now-s.time)/1000);
 }
 if(burst)purple(burst,Math.min(unit*.16,burst.r*.98),(now-burst.time)/1000,
  burst.shot==null?-1:(now-burst.shot)/1000,burst.alpha);
}
function preview(now){
 const t=(now-epoch)/1000,p={x:W*.5,y:H*.455};
 ctx.fillStyle='#06090f';ctx.fillRect(0,0,W,H);
 glow(p.x,p.y,unit*.82,'#213553',.42);
 for(let i=0;i<280;i++){
  ctx.fillStyle='#b1d5ff';ctx.globalAlpha=.17+.13*Math.sin(i*2+t);
  ctx.fillRect((i*141.63+t*3)%W,(i*i*31.25+i*13+t*5)%H,i%3===0?1.6:.9,1);
 }
 ctx.globalAlpha=1;
 const r=Math.min(unit*.108,H*.09);
 if(demo===5){
  const top=Math.max(0,$('header').getBoundingClientRect().bottom-(innerHeight-H)/2);
  const bottom=Math.min(H,$('nav').getBoundingClientRect().top-(innerHeight-H)/2);
  const radius=Math.min(W*.174,H*.25,Math.max(1,bottom-top)*.39),cycle=t%6;
  for(const side of [-1,1]){
   const pos={x:p.x+side*radius*1.32,y:(top+bottom)/2+side*radius*.09*Math.cos(t*1.5)};
   shield(ctx,pos,radius,cycle-(side>0?.09:0),side,1-smooth((cycle-5.55)/.45),.24+.12*Math.sin(t*1.4+side));
  }
  return;
 }
 if(demo===4){blades(bladeClips[0],p,r*1.94,smooth(t/.25),Math.min(unit*1.08,H*.82));return}
 if(demo===0){orb(demo,p,r*1.94*(.45+.55*smooth(t/.45)),smooth(t/.36));return}
 if(demo===1||demo===2){
  const cycle=t%4.15;
  p.x+=(demo===1?-1:1)*unit*.24*smooth((cycle-1.32)/.85);
  if(cycle<2.26)orb(demo,p,r*(.45+.55*smooth(cycle/.45)),smooth(cycle/.36));
  else renderShot(ctx,orb,glow,W,H,demo,p,r,cycle-2.26);
  return;
 }
 const f=t%7.4,pull=smooth((f-2.05)/1.6),sep=Math.min(W*.198,H*.235)*(1-pull);
 const a={x:p.x-sep,y:p.y+sep*.14*Math.sin(t*1.8)},b={x:p.x+sep,y:2*p.y-a.y};
 const opacity=smooth(f/.34)*(1-smooth((f-3.23)/.41));
 arc(a,b,opacity*(.51+.42*pull),t);
 orb(1,a,r*.79,opacity);orb(2,b,r*.79,opacity);
 const move=clamp((f-3.36)/2.8);
 purple({x:p.x+unit*.22*Math.sin(move*tau),y:p.y-unit*.08*Math.sin(move*Math.PI)},r*1.56,f-3.36,f-6.16);
}
function renderFrame(now){
 const dt=Math.min(80,now-last);last=now;active.clear();
 ctx.clearRect(0,0,W,H);
 if(live){detect(now);camera(now,dt);meeting?.send(now)}else preview(now);
 for(const v of [...clips,...bladeClips])if(!active.has(v)&&!v.paused)v.pause();
}
function draw(now){
 renderFrame(now);
 requestAnimationFrame(draw);
}
if(meeting)setInterval(()=>{if(live&&performance.now()-last>50)renderFrame(performance.now())},40);
requestAnimationFrame(draw);
