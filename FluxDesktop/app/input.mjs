let usb;
export function closeUSB(){
 const old=usb;usb=null;old?.close();
}
export function startUSB(disconnected){
 return new Promise((resolve,reject)=>{
  const surface=document.createElement('canvas');
  surface.width=1280;surface.height=720;
  const brush=surface.getContext('2d',{alpha:false});
  const socket=usb=new WebSocket('ws://'+location.host+'/usb');
  let running=false;
  const deadline=setTimeout(()=>socket.close(),11000);
  socket.onopen=()=>socket.send('start');
  socket.onmessage=async({data})=>{
   try{
    const frame=await createImageBitmap(data);
    if(usb!==socket||socket.readyState!==1){frame.close();return}
    brush.drawImage(frame,0,0);frame.close();
    if(!running){
     clearTimeout(deadline);running=true;
     resolve(surface.captureStream(30));
    }
    socket.send('next');
   }catch{socket.close()}
  };
  socket.onclose=()=>{
   clearTimeout(deadline);
   if(usb!==socket)return;
   usb=null;
   if(running)disconnected('USB Camera disconnected. Press Start camera to reconnect.');
   else reject(new Error('USB Camera unavailable. Stop camera in any other Flux window, close other previews, then retry or choose Chrome camera.'));
  };
 });
}
export async function browserCamera(){
 const get=video=>navigator.mediaDevices.getUserMedia({audio:false,video});
 const inputs=async()=>(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.label&&!/virtual|OBS/i.test(d.label));
 const devices=await inputs();
 let stream;
 try{
  stream=await get(devices.length?{deviceId:{exact:devices[0].deviceId},width:{ideal:1280},height:{ideal:720}}:true);
 }catch(e){
  if(!['AbortError','NotReadableError','OverconstrainedError'].includes(e.name))throw e;
  await new Promise(r=>setTimeout(r,500));
  stream=await get(true);
 }
 if(!/virtual|OBS/i.test(stream.getVideoTracks()[0].label))return stream;
 const [real]=await inputs();
 stream.getTracks().forEach(t=>t.stop());
 if(!real)throw new Error('Only virtual cameras found. Select USB Camera in Flux.');
 return get({deviceId:{exact:real.deviceId}});
}
