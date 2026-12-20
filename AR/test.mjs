import {Director,classify,pointsAtLens,dist,chakraSize} from './director.mjs';
import assert from 'node:assert/strict';
function hand(x,kind){
 const p=[{x,y:450},{x:x-40,y:430},{x:x-64,y:408},{x:x-80,y:384},{x:x-110,y:362}];
 if(kind==='blades')p[4]={x:x-12,y:378};
 for(let i=0;i<4;i++){
  const extended=['palm','blades'].includes(kind)||(kind==='pair'&&i<2)||(kind==='index'&&i===0)
   ||(kind==='shield'&&(i===0||i===3));
  for(let j=0;j<4;j++)p.push({x:x+(i-1.5)*(30+j*7),y:350+(extended?-j*31:[0,-22,3,26][j])});
 }
 return p.map(pt=>({...pt,z:0}));
}
function pointed(x){
 const p=hand(x,'index');
 for(let j=1;j<=3;j++)p[5+j]={x:x-45-j*4,y:350-5*j,z:-30*j};
 return p;
}
for(const k of ['palm','pair','index','blades','shield','']){
 const p=hand(200,k);
 assert.equal(classify(p),k);
 assert.equal(classify(p.map(({x,y})=>({x:y,y:x}))),k);
 assert(!pointsAtLens(p));
}
const shields=new Director();
for(let time=0;time<600;time+=30){
 const kind=time<210?'pair':'shield';
 shields.update([hand(300,kind),hand(980,kind)],time,1280);
}
assert(shields.tracks.every(t=>t.kind==='shield'&&!t.loaded));
assert(!shields.burst&&!shields.shots.length);
for(let time=600;time<900;time+=30)shields.update([hand(300,''),hand(980,'palm')],time,1280);
assert.deepEqual(shields.tracks.map(t=>t.kind),['','palm']);
assert(pointsAtLens(pointed(300)));
assert(!pointsAtLens(pointed(300).map(p=>({...p,z:-p.z}))));
const bent=pointed(300);bent[7].x+=60;assert(!pointsAtLens(bent));
const forwardV=pointed(300);
for(let i=1;i<4;i++)forwardV[9+i]={x:285,y:350,z:-30*i};
assert(pointsAtLens(forwardV),'Both fingers toward the camera should fire Purple');
for(const kind of ['palm','blades']){
 const d=new Director();let time=0,lastSize=0;
 for(const scale of [1.8,1.4,1,.8,.6]){
  const points=hand(640,kind).map(p=>({x:640+(p.x-640)*scale,y:450+(p.y-450)*scale,z:0}));
  for(let n=0;n<14;n++)d.update([points],time+=30,1280);
  const t=d.tracks[0],size=chakraSize(t.palmSize,720);
  const current=kind==='palm'?size.radius:size.diameter;
  assert.equal(t.kind,kind);
  assert(current>lastSize);
  lastSize=current;
 }
}

function merge(){
 const d=new Director();
 for(let t=0;t<300;t+=30)d.update([hand(300,'palm')],t,1280);
 assert.equal(d.tracks[0].kind,'palm');
 for(let t=300;t<630;t+=30)d.update([hand(300,'pair'),hand(980,'pair')],t,1280);
 assert.deepEqual(d.tracks.map(t=>t.color),[1,2]);
 assert(d.armed);
 for(let t=630;t<1230;t+=30){
  const gap=340-300*(t-630)/570;
  d.update([hand(640+gap,'pair'),hand(640-gap,'pair')],t,1280);
 }
 assert(d.burst&&Math.abs(d.burst.x-580)<20);
 return d;
}
const d=merge();
d.update([],4000,1280);assert(!d.burst&&!d.lock);
const two=merge();
for(let t=1230;t<1650;t+=30)two.update([hand(600,'pair')],t,1280);
assert(two.burst.shot==null);
for(let t=1650;t<=1920;t+=30)two.update([hand(600,'pair')],t,1280,[forwardV]);
assert(two.burst.shot>=1795);
// The right hand can remain at the fusion point while the left moves away,
// without changing either V sign. Both fingers should be eligible to carry.
for(const s of [-1,1]){
 const d=merge();
 for(let t=1230;t<=2400;t+=30){
  const x=640+s*(40+Math.min(330,(t-1230)*.6));
  const hands=[hand(x,'pair'),hand(640-s*40,'pair')];
  d.update(t%60===0?hands.reverse():hands,t,1280);
  if(t>=1560)assert(dist(d.burst,hand(x,'pair')[8])<18,
   'Purple stayed with the stationary V instead of the moving fingertip');
 }
}
for(const s of [1,-1]){
 const d=merge();
 for(let t=1230;t<5100;t+=30){
  const x=640+s*(40+300*Math.min(1,(t-1230)/600));
  const pair=[hand(x,'index'),hand(1280-x,'pair')];
  d.update(t%60===0?pair.reverse():pair,t,1280);
  assert(d.burst&&d.burst.shot==null);
  if(t>1600)assert(dist(d.burst,hand(x,'index')[8])<20);
 }
 const x=640+s*340;
 assert.equal(d.burst.owner.color,s===1?2:1);
 d.update([],5100,1280);
 d.update([hand(x,'index')],5190,1280);
 assert(d.burst&&d.burst.shot==null);
 // A single noisy depth frame must not fire.
 d.update([pointed(x)],5220,1280);
 d.update([hand(x,'index')],5250,1280);
 assert(d.burst.shot==null);
 for(let t=5280;t<5500;t+=30)d.update([pointed(x)],t,1280);
 assert(d.burst.shot>=5380);
 d.update([],5900,1280);assert(d.burst);
 d.update([],6600,1280);assert(!d.burst&&!d.lock);
}
const immediate=merge();
for(let t=1230;t<=1500;t+=30)immediate.update([hand(680,'pair'),pointed(600)],t,1280);
assert(immediate.burst.shot!=null&&immediate.burst.owner.color===1);
const transfer=merge();
for(let t=1230;t<=1800;t+=30)transfer.update([hand(600,'index'),hand(680,'pair')],t,1280);
assert.equal(transfer.burst.owner.color,1);
for(let t=1830;t<=2300;t+=30)transfer.update([hand(600,'pair'),hand(680,'index')],t,1280);
assert.equal(transfer.burst.owner.color,2);
// Slow detections can replace track objects. Position must follow each
// currently visible tip even if it has no previous track to interpolate.
for(let t=2600;t<4300;t+=350){
 const h=hand(680+(t-2600)*.2,'index');
 transfer.update([h],t,1280);
 assert(dist(transfer.burst,h[8])<1);
}
transfer.update([],5200,1280);assert(!transfer.burst);
const palm=new Director();
let now=0;
for(const gesture of ['palm','blades','palm']){
 for(let j=0;j<10;j++)palm.update([hand(200,gesture)],now+=30,1280);
 assert.equal(palm.tracks[0].kind,gesture);
}
for(const [x,color] of [[310,1],[950,2]]){
 const shot=new Director();
 for(let i=0;i<18;i++)shot.update([hand(x,'pair')],i*30,1280);
 assert.equal(shot.shots.length,0);
 for(let i=18;i<26;i++)shot.update([hand(x,'index')],i*30,1280);
 assert.equal(shot.tracks[0].loaded,true);
 assert.equal(shot.tracks[0].color,color);
 for(let i=26;i<36;i++)shot.update([pointed(x)],i*30,1280,[forwardV]);
 assert.equal(shot.shots.length,1);
 assert.equal(shot.shots[0].color,color);
 const launch=shot.shots[0];
 for(let i=36;i<100;i++)shot.update([pointed(x+80)],i*30,1280,[forwardV]);
 assert.equal(shot.shots.length,0);
 assert.equal(shot.tracks[0].loaded,false);
 assert(launch.x<x);
 for(let i=100;i<115;i++)shot.update([hand(x,'pair')],i*30,1280);
 assert.equal(shot.tracks[0].loaded,true);
}
const mixed=new Director();
for(let i=0;i<15;i++)mixed.update([hand(280,'pair'),hand(990,'pair')],i*30,1280);
for(let i=15;i<30;i++)mixed.update([hand(540,'pair'),hand(740,'pair')],i*30,1280,[forwardV,forwardV]);
assert.equal(mixed.shots.length,0);
for(let i=30;i<36;i++)mixed.update([hand(600,'pair'),hand(680,'pair')],i*30,1280);
assert(mixed.burst&&!mixed.shots.length);
console.log('Passed palm transformation, fusion priority, carry, dropout, three launches and reload.');
