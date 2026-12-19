const vision=import('./node_modules/@mediapipe/tasks-vision/vision_bundle.mjs');
let tracker;
onmessage=async({data})=>{
 try{
  if(data.init){const {HandLandmarker,FilesetResolver}=await vision;
   const files=await FilesetResolver.forVisionTasks(new URL('./node_modules/@mediapipe/tasks-vision/wasm',location.href).href);
   tracker=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'./hand_landmarker.task'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.55,minTrackingConfidence:.52});
   postMessage({ready:true});
  }else{
   const result=tracker.detectForVideo(data.frame,data.time);
   postMessage({hands:result.landmarks,world:result.worldLandmarks,
    sides:result.handedness.map(h=>h[0]?.score>.8?h[0].categoryName:null),time:data.time});
  }
 }catch(e){postMessage({error:String(e)})}
 finally{data.frame?.close()}
}
