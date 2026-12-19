import {clamp,smooth,mix,between,shotDuration} from './director.mjs?v=5';

const tau=Math.PI*2;
const noise=Array.from({length:4096},(_,i)=>{
 const f=Math.sin(i*83.741+1.75)*43758.5453;
 return f-Math.floor(f);
});
const seed=i=>noise[i%noise.length];
const ease=t=>1-(1-clamp(t))**3;

function ring(c,r,thickness,color,opacity,tilt=1){
 if(r<=0||opacity<.002)return;
 c.globalAlpha=opacity;c.lineWidth=thickness;c.strokeStyle=color;
 c.beginPath();c.ellipse(0,0,r,r*tilt,0,0,tau);c.stroke();
}
function flare(c,size,opacity,color){
 if(opacity<=0)return;
 c.save();c.scale(1,.038);
 const g=c.createRadialGradient(0,0,0,0,0,size);
 g.addColorStop(0,'#ffffff');g.addColorStop(.21,color);g.addColorStop(1,color+'00');
 c.fillStyle=g;c.globalAlpha=opacity;c.fillRect(-size,-size,2*size,2*size);c.restore();
}

// Inward-curving filaments spiral through an inclined disk into the core.
function collapse(c,glow,u,reach,t){
 const power=smooth(t/.12)*(1-smooth((t-.56)/.4));
 const hole=u*(.025+.245*Math.sin(Math.PI*clamp(t/.72))**.7);
 const twist=3*t+5*t*t;
 glow(0,0,reach,'#0755ff',.44*power);
 c.save();c.rotate(-.42+.35*t);
 for(let j=0;j<112;j++){
  const phase=(seed(j)+t*(.72+seed(j*11)*.7))%1;
  const start=j*2.4+twist,slant=.3+.68*seed(j*7);
  const length=.085+.3*seed(j*17);
  c.globalAlpha=power*Math.sin(Math.PI*phase)*(.24+.7*seed(j*3));
  c.strokeStyle=['#00aaff','#518aff','#a0faff','#2873ff'][j%4];
  c.lineWidth=(j%8===0?3:1)*u/720;
  c.beginPath();
  for(let k=0;k<=18;k++){
   const f=phase-length*k/18;
   const r=hole+reach*(1-f)**2*.84;
   const a=start+f*f*2.7;
   c.lineTo(Math.cos(a)*r,Math.sin(a)*r*slant);
  }
  c.stroke();
 }
 for(let i=0;i<6;i++){
  const f=(t*1.35+i/6)%1;
  ring(c,hole+reach*(1-f)**3,1+3*f,'#53dfff',power*.6*Math.sin(Math.PI*f),.56+.08*i);
 }
 c.restore();
 // Shrinking concentric light rims and a final narrow cyan flash.
 ring(c,hole,18,'#146dff',.36*power);
 ring(c,hole,6,'#23dfff',.86*power);
 ring(c,hole,2,'#efffff',power);
 const pulse=Math.exp(-(((t-.72)/.085)**2));
 glow(0,0,u*.6,'#42dfff',pulse*.96);
 flare(c,reach,pulse,'#73ffff');
 ring(c,reach*ease((t-.7)/.39),2,'#93f6ff',.6*(1-smooth((t-.7)/.3)));
}

// Successive red pressure fronts carry branching lightning and hot fragments.
function eruption(c,glow,u,reach,t){
 const envelope=smooth(t/.07)*(1-smooth((t-.32)/.68));
 const energy=envelope*Math.exp(-t*3);
 glow(0,0,reach,'#ff162e',energy);
 glow(0,0,u*.58,'#ffd1ab',energy);
 flare(c,reach*1.2,energy,'#ff4e30');
 for(let j=0;j<3;j++){
  const f=clamp((t-.11*j)/.69);
  if(!f)continue;
  const r=reach*ease(f);
  ring(c,r,32*(1-f)+1,'#ff1037',.36*(1-f));
  ring(c,r,7*(1-f)+1,'#ff4831',.95*(1-f));
  ring(c,r*.987,2,'#fff2c9',.9*(1-f));
 }
 for(let i=0;i<22;i++){
  const a=i*2.4+.1*Math.sin(i*54),speed=.5+.72*seed(5*i);
  const head=reach*ease(t*2.8)*speed,tail=head*smooth(t*1.9);
  c.save();c.rotate(a);
  c.beginPath();c.moveTo(tail,0);
  for(let k=1;k<=23;k++){
   const x=k/23;
   const y=head*(.042*(seed(53*i+k)-.5)+.022*Math.sin(29*x+i+t*24)+.042*Math.sin(8*x+3*i+t*13));
   c.lineTo(mix(tail,head,x),y);
   if(k===12||k===17){
    const dx=mix(tail,head,x);
    c.lineTo(dx+head*.04,y-head*.07);c.lineTo(dx+head*.12,y-head*.086);c.moveTo(dx,y);
   }
  }
  const alpha=envelope*(1-smooth((t-.2)/.3));
  c.globalAlpha=alpha*.13;c.lineWidth=13;c.strokeStyle='#ff0028';c.stroke();
  c.globalAlpha=alpha*.6;c.lineWidth=4;c.stroke();
  c.globalAlpha=alpha;c.lineWidth=1.3;c.strokeStyle='#ffd8b8';c.stroke();
  c.restore();
 }
 for(let i=1;i<=155;i++){
  const f=clamp((t-seed(i*3)*.18)*1.25),a=i*2.4;
  const r=reach*(.16+seed(i*7)*1.19),head=r*ease(f),tail=r*ease(f-.04-.1*seed(i*13));
  const x=Math.cos(a),y=Math.sin(a),drop=u*.31*f*f;
  c.globalAlpha=envelope*(1-f)*(.4+.6*seed(i));
  c.fillStyle=['#ff3527','#fff7d2','#ff7957','#ff1540'][i%4];
  const w=(.4+2.1*seed(i*8))*u/720;
  c.beginPath();c.moveTo(x*tail,y*tail+drop*.8);
  c.lineTo(x*head-y*w,y*head+x*w+drop);
  c.lineTo(x*head+y*w,y*head-x*w+drop);c.fill();
 }
 glow(0,0,u*.24,'#ff4027',envelope);
 glow(0,0,u*.115,'#fff4c5',envelope);
}

export function renderShot(ctx,orb,glow,width,height,id,origin,radius,age){
 if(age<0||age>=shotDuration)return;
 const blue=id===1,unit=Math.min(width,height),reach=Math.hypot(width,height)*.56;
 const travel=clamp((age-.1)/.63),z=travel**2;
 const center={x:width/2,y:height/2};
 const pos=between(origin,center,smooth(travel));
 const kick=Math.sin(Math.PI*travel);
 pos.y-=unit*(blue ? .12 : .07)*kick;
 pos.x+=unit*(blue ? -.06 : .06)*kick;
 const impact=clamp((age-.66)/(shotDuration-.66));
 const size=radius*(1-.22*Math.sin(Math.PI*clamp(age/.21)))/(1-.83*z)+unit*.23*z;
 const fade=blue?1-smooth((impact-.13)/.55):1-smooth(impact/.25);
 const scale=blue?1-.94*smooth((impact-.08)/.62):1+impact*1.5;
 ctx.save();ctx.globalCompositeOperation='screen';
 // Helical wakes use perspective so the front passes the outer frame first.
 ctx.save();ctx.translate(pos.x,pos.y);
 for(let i=0;i<68;i++){
  const a=i*2.4+travel*(blue?2.3:.16);
  const depth=(seed(i)+travel*.95)%1;
  const r=(size*.45+unit*.105)/(1-.92*depth);
  const len=1+.8*z+.24*seed(i*3);
  ctx.globalAlpha=kick*Math.sin(depth*Math.PI)*.9;
  ctx.lineWidth=.8+2*depth**3;
  ctx.strokeStyle=blue?['#62ddff','#2c70ff','#bdffff'][i%3]:['#ff2349','#ff5c24','#ffceaa'][i%3];
  ctx.beginPath();ctx.moveTo(r*Math.cos(a),r*Math.sin(a));
  const skew=blue ? .28 : -.025;
  ctx.quadraticCurveTo(r*(len+1)*.5*Math.cos(a),r*(len+1)*.5*Math.sin(a),r*len*Math.cos(a+skew),r*len*Math.sin(a+skew));
  ctx.stroke();
 }
 ctx.restore();
 orb(id,pos,size*scale,fade,18*travel);
 if(impact>0){
  ctx.translate(center.x,center.y);
  if(blue)collapse(ctx,glow,unit,reach,impact);
  else eruption(ctx,glow,unit,reach,impact);
 }
 ctx.restore();
}
