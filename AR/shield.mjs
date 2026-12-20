// Paint each engraved disc once. Both hands share the textures, but have
// independent animation clocks, tilt, rotation and release envelopes.
const tau=Math.PI*2, size=768, R=320;
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const noise=i=>{const n=Math.sin(i*73.173+4.92)*43758.545;return n-Math.floor(n)};
let discs;
function surface(){
 const c=document.createElement('canvas');
 c.width=c.height=size;
 return c.getContext('2d');
}
function engrave(layer){
 const pen=surface(),light=surface();
 pen.translate(size/2,size/2);
 pen.lineJoin=pen.lineCap='round';
 function stroke(w,alpha=1){
  pen.lineWidth=w;pen.strokeStyle='rgba(255,104,27,'+alpha+')';pen.stroke();
 }
 function ring(r,w,a=1,start=0,end=tau){
  pen.beginPath();pen.arc(0,0,r, start,end);stroke(w,a);
 }
 function line(points,w,a=1){
  pen.beginPath();
  for(let i=0;i<points.length;i+=2)pen.lineTo(points[i],points[i+1]);
  stroke(w,a);
 }
 function repeat(n,fn){
  pen.save();
  for(let i=0;i<n;i++){fn(i);pen.rotate(tau/n)}
  pen.restore();
 }
 function diamond(y,s,w){
  line([0,y-s,s*.6,y,0,y+s,-s*.6,y,0,y-s],w);
 }
 if(layer===0){
  // Broken, hand-drawn filaments along the hot outer edge.
  ring(317,2.6);ring(310,1.3);ring(296,1.1,.7);ring(255,2);ring(249,1);
  for(let j=0;j<75;j++){
   const angle=noise(j)*tau;
   ring(313+16*noise(j+50),.6+noise(j+33)*2,.3+.6*noise(j+80),angle,angle+.02+.34*noise(j+4));
  }
  repeat(180,i=>line([0,-308,0,i%5?-302:-296],i%5?1:2,.83));
  // Radial inscriptions built from branching strokes and split diamonds.
  repeat(48,i=>{
   if(i%6===0){diamond(-275,17,2.7);diamond(-275,6,1.5);return}
   pen.save();pen.translate(0,-275);
   const sign=i%2?1:-1;
   line([-9*sign,-10,0,-4,0,12],2.2);
   line([0,-4,8*sign,-11,8*sign,i%3?-3:6],1.7);
   if(i%3)line([-8,2,0,7,7,2],1.7);
   else line([-9,9,-9,-1,1,-9],1.8);
   pen.restore();
  });
 }else if(layer===1){
  ring(238,2.4);ring(230,1.1);ring(175,1.5);ring(168,2.1);
  repeat(8,()=>{
   // Interlocked squares with small circle seals at the compass points.
   line([0,-234,234,0],2.3);
   line([0,-224,224,0],1.1,.85);
   line([-59,-181,0,-210,59,-181],1.5);
   line([-24,-207,0,-152,24,-207],1.6);
   pen.save();pen.translate(0,-192);ring(13,1.8);ring(7,1.2);pen.restore();
   ring(216,1.5,.85,.17,.61);ring(211,3,.7,.31,.47);
  });
  repeat(96,i=>line([0,-163,0,i%4?-157:-151],1.3));
 }else{
  ring(148,1.4);ring(140,2.1);ring(94,1.5);ring(85,2);ring(54,1.4);
  repeat(6,()=>{
   pen.beginPath();pen.moveTo(0,-136);
   pen.quadraticCurveTo(73,-78,0,-26);
   pen.quadraticCurveTo(-73,-78,0,-136);stroke(2.1);
   line([0,-138,119.5,69],1.7);
   diamond(-112,12,1.8);diamond(-40,17,2);
   ring(76,3,.9,.12,.75);
  });
  ring(24,2);ring(16,1.6);diamond(0,12,2.5);
 }
 // Keep the bloom red-orange so overlapping strokes stay fiery.
 light.globalCompositeOperation='lighter';
 for(const [blur,gain] of [[17,1],[5,1],[2,.68],[0,.95]]){
  light.filter=blur?'blur('+blur+'px) saturate(160%) hue-rotate(-8deg)':'none';
  light.globalAlpha=gain;light.drawImage(pen.canvas,0,0);
 }
 return light.canvas;
}

export function shield(ctx,p,r,time,side,alpha=1,tilt=0,roll=0){
 if(alpha<=.003||time<=0)return;
 discs??=[0,1,2].map(engrave);
 const open=ease(time/.44),flash=Math.exp(-((time-.36)**2)/.012);
 ctx.save();ctx.translate(p.x,p.y);ctx.globalCompositeOperation='lighter';
 const power=alpha*ease(time/.13);
 const halo=ctx.createRadialGradient(0,0,0,0,0,1.28*r);
 halo.addColorStop(0,'#ff631d');halo.addColorStop(.33,'#b63006');
 halo.addColorStop(.66,'#9e2604');halo.addColorStop(.78,'#ff4e09');halo.addColorStop(1,'#ff420000');
 ctx.globalAlpha=power*(.21+.22*flash)*open;ctx.fillStyle=halo;
 ctx.fillRect(-1.3*r,-1.3*r,2.6*r,2.6*r);
 ctx.rotate(roll);ctx.scale(Math.cos(tilt),1);
 for(let i=0;i<3;i++){
  const growth=ease((time-.065*(2-i))/.32);
  if(!growth)continue;
  const radius=r*(.12+.88*growth+.045*flash)*size/(2*R);
  ctx.save();ctx.translate((i-1)*r*.09*Math.sin(tilt),0);
  ctx.rotate(side*([.34,-.57,.91][i]*time+(1-growth)*1.6)+i*.21);
  ctx.globalAlpha=power*growth*(.84+.1*Math.sin(5*time+i));
  ctx.drawImage(discs[i],-radius,-radius,radius*2,radius*2);ctx.restore();
 }
 // Travelling highlights at the leading edge of each rotating band.
 for(let i=0;i<6;i++){
  const angle=side*(time*(i%2?-1.37:1.12)+i*2.4);
  const rad=r*open*(i%2?.74:1);
  ctx.globalAlpha=power*(.58+.36*Math.sin(time*6+i));
  ctx.strokeStyle='#ffdd8b';ctx.lineWidth=r*.009;
  ctx.beginPath();ctx.arc(0,0,rad,angle,angle+.21);ctx.stroke();
 }
 ctx.restore();
 // Eject sparks with tangential velocity, depth perspective and gravity.
 ctx.save();ctx.translate(p.x,p.y);ctx.globalCompositeOperation='lighter';
 for(let i=0;i<160;i++){
  const speed=.65+noise(i)*.84,age=(time*speed+noise(i+20))%1;
  const a=i*2.4+side*(time-age/speed)*.56, c=Math.cos(a),s=Math.sin(a);
  const z=(noise(i+71)-.5)*age,scale=1/(1-z*.56);
  const outward=.08+.47*noise(i+33),spin=side*(.13+.32*noise(i+7));
  const vx=c*outward-s*spin,vy=s*outward+c*spin;
  const start=(i%5?1:.53)*open, length=r*scale;
  const x=length*(start*c*Math.cos(tilt)+vx*age);
  const y=length*(start*s+(vy+.25*age)*age);
  const tail=length*(.012+.074*noise(i+23));
  ctx.globalAlpha=power*(1-age)**1.5;
  ctx.strokeStyle=i%4?'#ff641c':'#ffe3ba';ctx.lineWidth=Math.max(.7,length*.011*noise(i+90));
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-vx*tail,y-(vy+.5*age)*tail);ctx.stroke();
 }
 ctx.restore();
}

export function trackShield(ctx,t,visible,now,unit,width){
 if(visible&&t.kind==='shield'){
  t.seal??={start:now,side:t.p[9].x<width/2?-1:1};
  t.seal.last=now;
 }
 const seal=t.seal;
 if(!seal)return;
 const alpha=1-ease((now-seal.last)/210);
 if(!alpha){t.seal=null;return}
 const wrist=t.p[0],knuckle=t.p[9];
 const p={x:.36*wrist.x+.64*knuckle.x,y:.36*wrist.y+.64*knuckle.y};
 const radius=Math.min(unit*.32,Math.max(unit*.105,t.palmSize*1.65));
 const roll=Math.atan2(knuckle.x-wrist.x,wrist.y-knuckle.y);
 const tilt=Math.min(.66,Math.abs(p.x/width-.5)*1.25);
 shield(ctx,p,radius*(.78+.22*alpha),(now-seal.start)/1000,seal.side,alpha,tilt,roll);
}
