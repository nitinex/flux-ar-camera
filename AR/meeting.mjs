export function meetingOutput(feed,overlay,onReady=()=>{}){
 const frame=document.createElement('canvas');
 frame.width=1280;frame.height=720;
 const ctx=frame.getContext('2d',{alpha:false});
 let socket,ready=false,last=0,connected=false;
 function stop(){
  connected=false;onReady(false);ready=false;socket?.close();socket=null;
 }
 function start(){
  stop();
  const ws=socket=new WebSocket('ws://'+location.host+'/output');
  const message=document.querySelector('#message');
  ws.onmessage=({data})=>{
   if(socket!==ws)return;
   if(data==='ready'||data==='ok'){
    ready=true;
    if(data==='ok'&&!connected){connected=true;onReady(true)}
    if(data==='ready')document.querySelector('#meeting').textContent='OBS Virtual Camera';
   }else message.textContent=data;
  };
  ws.onclose=()=>{
   if(socket!==ws)return;
   ready=false;onReady(false);
   document.querySelector('#meeting').textContent='Output off';
   if(!message.textContent)message.textContent='Virtual camera disconnected. Restart meeting mode.';
  };
 }
 function send(now){
  if(!ready||now-last<31||feed.readyState<2||!overlay.width||!overlay.height)return;
  last=now;ready=false;
  const ws=socket;
  const w=overlay.width,h=overlay.height;
  const scale=Math.max(w/feed.videoWidth,h/feed.videoHeight);
  const fit=Math.max(1280/w,720/h);
  const vw=feed.videoWidth*scale*fit,vh=feed.videoHeight*scale*fit;
  ctx.save();
  ctx.drawImage(feed,(1280-vw)/2,(720-vh)/2,vw,vh);
  ctx.globalCompositeOperation='screen';
  ctx.translate(1280,0);ctx.scale(-1,1);
  ctx.drawImage(overlay,(1280-w*fit)/2,(720-h*fit)/2,w*fit,h*fit);
  ctx.restore();
  frame.toBlob(blob=>{
   if(ws===socket&&ws.readyState===1) {if(blob)ws.send(blob);else ready=true;}
  },'image/jpeg',.9);
 }
 return {start,stop,send};
}
