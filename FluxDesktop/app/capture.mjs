const $=id=>document.getElementById(id);
const socket=new WebSocket('ws://'+location.host+'/capture');
const out=document.createElement('canvas'),c=out.getContext('2d',{alpha:false});
out.width=1280;out.height=720;
let recorder,begin,clock,saving=false,timeout;
const video=$('feed'),overlay=document.querySelector('canvas');
function note(text,hold=false){
 clearTimeout(timeout);$('message').textContent=text;
 if(!hold)timeout=setTimeout(()=>$('message').textContent='',4200);
}
function paint(){
 const scale=Math.max(1280/video.videoWidth,720/video.videoHeight);
 const w=video.videoWidth*scale,h=video.videoHeight*scale;
 c.save();c.translate(1280,0);c.scale(-1,1);
 c.drawImage(video,(1280-w)/2,(720-h)/2,w,h);c.restore();
 c.globalCompositeOperation='screen';c.drawImage(overlay,0,0,1280,720);
 c.globalCompositeOperation='source-over';
}
export function captureFrame(){if(recorder&&video.readyState>=2)paint()}
function connected(){
 if(socket.readyState===1)return true;
 note('Connection lost. Reopen Flux Camera.',true);return false;
}
socket.onmessage=e=>{
 if(!e.data.endsWith('.jpg')){saving=false;$('record').disabled=false}
 note(e.data);
};
socket.onclose=()=>{stopRecording();connected()};
$('folder').onclick=()=>{if(connected())socket.send('folder')};
$('photo').onclick=()=>{
 if(!connected()||video.readyState<2)return;
 paint();out.toBlob(blob=>{if(blob&&connected())socket.send(blob)},'image/jpeg',.97);
};
export function stopRecording(){
 if(!recorder||recorder.state==='inactive')return;
 saving=true;$('record').disabled=true;recorder.stop();
 clearInterval(clock);$('record').classList.remove('busy');$('elapsed').textContent='Record';
 note('Saving video…',true);
}
$('record').onclick=()=>{
 if(recorder){stopRecording();return}
 if(!connected()||saving||video.readyState<2)return;
 paint();
 const stream=out.captureStream(30);
 recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:8000000});
 recorder.ondataavailable=e=>{if(e.data.size&&socket.readyState===1)socket.send(e.data)};
 recorder.onstop=()=>{
  stream.getTracks().forEach(t=>t.stop());recorder=null;
  if(connected())socket.send('finish');
 };
 socket.send('record');recorder.start(500);begin=performance.now();
 $('record').classList.add('busy');$('elapsed').textContent='00:00';
 clock=setInterval(()=>{
  const s=Math.floor((performance.now()-begin)/1000);
  $('elapsed').textContent=[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':');
 },250);
};
addEventListener('beforeunload',e=>{if(recorder||saving){e.preventDefault();e.returnValue=true}});
addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||!document.body.classList.contains('live'))return;
 if(e.code==='KeyR')$('record').click();
 if(e.code==='Space'){e.preventDefault();$('photo').click()}
});
