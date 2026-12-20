export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const mix=(a,b,k)=>a+(b-a)*k;
export const between=(a,b,k=.5)=>({x:mix(a.x,b.x,k),y:mix(a.y,b.y,k)});
export const clamp=x=>Math.min(1,Math.max(0,x));
export const smooth=x=>clamp(x)**2*(3-2*clamp(x));
export const shotDuration=1.52;

// A smaller palm in the image means the hand moved away from the lens.
export function chakraSize(palm,unit){
 const pull=1/(1+(palm/(unit*.13))**3.4);
 return {radius:unit*(.176+.116*pull),diameter:unit*(1.01+.28*pull)};
}

export function classify(p,previous=''){
 const d=(i,j)=>dist(p[i],p[j]);
 const fingers=[8,12,16,20].map(i=>d(i,0)>1.08*d(i-2,0)&&d(i,i-3)>.8*(d(i,i-1)+d(i-1,i-2)+d(i-2,i-3)));
 if(fingers.every(Boolean)){
  // Measure the thumb across the palm, so rotating either hand works.
  const across=((p[4].x-p[5].x)*(p[17].x-p[5].x)+(p[4].y-p[5].y)*(p[17].y-p[5].y))/Math.max(1,d(5,17)**2);
  // Hysteresis avoids a blank interval when the thumb crosses the index.
  const folded=across>(previous==='blades'?-.16:0)&&d(4,9)<1.12*d(5,17);
  return folded?'blades':'palm';
 }
 if(fingers.join()==='true,true,false,false')return 'pair';
 if(fingers.join()==='true,false,false,true')return 'shield';
 if(fingers.join()==='true,false,false,false')return 'index';
 return '';
}

// The camera faces down the negative landmark Z axis. Require a straight
// index as well as depth to reject a curled fingertip near the viewer.
export function pointsAtLens(p){
 if(!p?.[8]||!Number.isFinite(p[8].z))return false;
 const length=(i,j)=>Math.hypot(p[i].x-p[j].x,p[i].y-p[j].y,p[i].z-p[j].z);
 const forward=(i,threshold)=>{
  const chord=length(i,i+3),path=length(i,i+1)+length(i+1,i+2)+length(i+2,i+3);
  return chord>.82*path && p[i].z-p[i+3].z>threshold*chord &&
   p[i+1].z-p[i+3].z>.47*length(i+1,i+3);
 };
 // Allow a little spread when both fingers aim at the lens.
 return forward(5,.74)||(forward(5,.62)&&forward(9,.62));
}

export class Director{
 tracks=[];shots=[];burst=null;armed=false;lock=false;
 update(hands,time,width,world=[],sides=[]){
  this.shots=this.shots.filter(s=>time-s.time<shotDuration*1000);
  const free=this.tracks.filter(t=>time-t.last<300);
  const matches=hands.map((p,i)=>({p,shape:world[i]||p,side:sides[i]}));
  // Keep the same hand through a crossing even when detector order changes.
  const pairs=matches.flatMap(m=>free.map(t=>{
   const mismatch=m.side&&t.side&&m.side!==t.side;
   return {m,t,d:dist(t.p[0],m.p[0])/t.r+(mismatch?1.65:0)};
  })).sort((a,b)=>a.d-b.d);
  for(const {m,t,d} of pairs)if(!m.t&&free.includes(t)&&d<3.6){
   m.t=t;free.splice(free.indexOf(t),1);
  }
  for(const m of matches){
   const p=m.p,r=Math.max(14,(dist(p[0],p[9])+dist(p[5],p[17]))*.5);
   if(!m.t){
    m.t={p,r,last:time,kind:'',pending:null,speed:0,loaded:false};
    this.tracks.push(m.t);
   }
   const t=m.t,dt=Math.max(1,time-t.last);
   t.side??=m.side;
   const travel=Math.max(dist(t.p[9],p[9]),dist(t.p[8],p[8]));
   t.speed=mix(t.speed,travel/r*1000/dt,.45);
   const k=1-Math.exp(-dt/(44/(1+t.speed*.35)));
   t.p=p.map((a,i)=>between(t.p[i],a,k));t.r=mix(t.r,r,k);t.last=time;
   t.palmSize=mix(t.palmSize??r,r,1-Math.exp(-dt/115));
   const kind=classify(p,t.kind);
   if(t.pending!==kind){t.pending=kind;t.since=time}
   if(t.kind!==kind&&time-t.since>(kind==='blades'?125:kind?65:145)){
    t.kind=kind;
    if(kind==='pair'&&!t.loaded){
     const other=this.tracks.find(o=>o!==t&&(o.loaded||o.kind==='pair')&&time-o.last<180);
     t.color=other?(other.color===1?2:1):(p[9].x<width/2?1:2);
    }
   }
   t.aimSince=pointsAtLens(m.shape)?(dt<180?t.aimSince??time:time):null;
   const tip=between(t.p[8],t.p[12]),base=between(t.p[5],t.p[9]);
   t.palm=between(t.p[0],t.p[9],.81);t.palm.y-=t.r*.28;
   t.tip=between(base,tip,1+.37*t.r/Math.max(1,dist(base,tip)));
   // Aimed fingers look short in the 2D image. Keep the original color
   // through this turn, even if the V sign temporarily disappears.
   if(this.burst||this.shots.some(s=>s.color===t.color)||kind==='palm'||kind==='blades'||kind==='shield'){
    t.loaded=false;
   }else if(t.kind==='pair'&&kind==='pair'&&t.aimSince==null){
    if(!t.loaded)t.charged=time;
    t.loaded=true;t.lastSign=time;
   }else if(t.loaded){
    if(kind==='index'||t.aimSince!=null)t.lastSign=time;
    if(time-t.lastSign>300)t.loaded=false;
   }
   t.anchor=t.kind==='index'||t.aimSince!=null?t.p[8]:t.tip;
  }
  this.tracks=this.tracks.filter(t=>time-t.last<420);
  if(this.burst){
   this.followPurple(time);
   if(this.burst)return;
  }
  const loaded=this.tracks.filter(t=>t.loaded&&time-t.last<165);
  const pair=loaded.filter(t=>t.kind==='pair');
  if(!pair.length)this.lock=this.armed=false;
  if(pair.length===2){
   const [a,b]=pair,r=(a.r+b.r)*.5,d=dist(a.tip,b.tip)/r;
   if(d>2.25){this.armed=true;this.lock=false}
   if(this.armed&&d<1.32){
    const origin=between(a.tip,b.tip);
    this.burst={...origin,origin,r,time,owner:a.color===2?a:b,seen:time,alpha:1,
     starts:new Map(pair.map(t=>[t,t.p[8]])),carrying:false};
    this.lock=true;this.armed=false;
    for(const t of pair){t.loaded=false;t.aimSince=null}
    return;
   }
  }
  // Prioritize fusion over shooting while the hands are close together.
  if(this.lock)return;
  if(loaded.length===2&&dist(loaded[0].anchor,loaded[1].anchor)<1.15*(loaded[0].r+loaded[1].r)){
   for(const t of loaded)t.aimSince=null;
   return;
  }
  for(const t of loaded){
   if(t.last!==time||t.aimSince==null||time-Math.max(t.charged,t.aimSince)<145)continue;
   this.shots.push({...t.anchor,r:t.r,color:t.color,time});
   t.loaded=false;this.armed=false;
  }
 }
 followPurple(time){
  const b=this.burst;
  if(b.shot!=null){
   if(time-b.shot>950)this.burst=null;
   return;
  }
  const visible=this.tracks.filter(t=>t.last===time);
  let owner=visible.includes(b.owner)?b.owner:null;
  // Explicit pointing wins over movement. A single raised index can
  // take control even if the other hand was selected during the merge.
  const aiming=visible.filter(t=>t.aimSince!=null&&time-t.aimSince>=55);
  const indices=visible.filter(t=>t.kind==='index');
  const selected=aiming.length===1?aiming[0]:indices.length===1?indices[0]:null;
  if(selected){
   owner=selected;b.carrying=true;
  }else if(visible.length===1){
   owner=visible[0];
  }else if(!b.carrying&&visible.length===2){
   // Compare each fingertip with its own position at contact. The tips
   // can straddle the center, so using distance to the center is biased.
   const moved=t=>dist(t.p[8],b.starts.get(t)??t.p[8])/b.r;
   const [a,c]=visible;
   const da=moved(a),dc=moved(c);
   if(Math.max(da,dc)>.38&&Math.abs(da-dc)>.24){
    owner=da>dc?a:c;
    b.carrying=true;
   }
  }
  if(!owner)owner=visible.find(t=>t.side&&t.side===b.owner.side)
   ??visible.slice().sort((a,c)=>dist(a.p[8],b)-dist(c.p[8],b))[0];
  if(!owner){
   b.alpha=1-smooth((time-b.seen-160)/310);
   if(time-b.seen>=470)this.burst=null;
   return;
  }
  b.owner=owner;
  b.alpha=1;b.seen=time;
  // Only blend once at fusion. Reacquiring a track must never restart
  // that blend and freeze the rendered position at the fusion point.
  const pos=between(b.origin,owner.p[8],smooth((time-b.time)/105));
  b.x=pos.x;b.y=pos.y;b.r=mix(b.r,owner.r,.32);
  if(owner.aimSince!=null&&time-Math.max(b.time,owner.aimSince)>=145){
   b.x=owner.p[8].x;b.y=owner.p[8].y;b.shot=time;
  }
 }
}
