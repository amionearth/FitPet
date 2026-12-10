import { useEffect, useRef, useState } from 'react';
import type { PoseLandmarker } from '@mediapipe/tasks-vision';

type Props={exerciseId:string; onFinish:(reps:number)=>void; onClose:()=>void};
type Point={x:number;y:number;visibility?:number};
const angle=(a:Point,b:Point,c:Point)=>{const ab={x:a.x-b.x,y:a.y-b.y},cb={x:c.x-b.x,y:c.y-b.y};const dot=ab.x*cb.x+ab.y*cb.y;const mag=Math.hypot(ab.x,ab.y)*Math.hypot(cb.x,cb.y);return Math.acos(Math.max(-1,Math.min(1,dot/(mag||1))))*180/Math.PI;};

export function PoseCounter({exerciseId,onFinish,onClose}:Props){
  const video=useRef<HTMLVideoElement>(null),canvas=useRef<HTMLCanvasElement>(null),stream=useRef<MediaStream|null>(null),task=useRef<PoseLandmarker|null>(null),raf=useRef(0),lastFrame=useRef(-1),wasLow=useRef(false),lastRep=useRef(0);
  const [status,setStatus]=useState('Requesting camera…'),[count,setCount]=useState(0),[angleValue,setAngleValue]=useState<number|null>(null),[error,setError]=useState('');
  useEffect(()=>{let live=true;
    const start=async()=>{try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('Camera needs HTTPS and a supported browser.');
      stream.current=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:480},height:{ideal:360}}});
      if(!live){stream.current.getTracks().forEach(t=>t.stop());return;} const el=video.current!;el.srcObject=stream.current;await el.play();
      setStatus('Loading the on-device pose model…');
      const {FilesetResolver,PoseLandmarker}=await import('@mediapipe/tasks-vision');
      const files=await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      const options={baseOptions:{modelAssetPath:'/models/pose_landmarker_lite.task',delegate:'GPU' as const},runningMode:'VIDEO' as const,numPoses:1,minPoseDetectionConfidence:.55,minPosePresenceConfidence:.55,minTrackingConfidence:.55};
      try{task.current=await PoseLandmarker.createFromOptions(files,options);}catch{task.current=await PoseLandmarker.createFromOptions(files,{...options,baseOptions:{...options.baseOptions,delegate:'CPU'}});}
      if(!live)return;setStatus('Camera ready · keep your full movement in frame');
      const loop=()=>{if(!live)return;const v=video.current;if(v&&v.readyState>=2&&v.currentTime!==lastFrame.current){lastFrame.current=v.currentTime;const result=task.current?.detectForVideo(v,performance.now());const lm=result?.landmarks[0];const c=canvas.current;const ctx=c?.getContext('2d');if(c&&ctx){c.width=v.videoWidth;c.height=v.videoHeight;ctx.clearRect(0,0,c.width,c.height);if(lm){ctx.fillStyle='#c5ef75';for(const p of lm){if((p.visibility??1)>.4){ctx.beginPath();ctx.arc(p.x*c.width,p.y*c.height,4,0,Math.PI*2);ctx.fill();}}}}
        if(lm){let joint:[number,number,number]=[23,25,27],low=100,high=160;
          if(exerciseId==='pushup'||exerciseId==='curl'||exerciseId==='shoulder_press'){joint=[11,13,15];low=exerciseId==='curl'?55:90;high=exerciseId==='shoulder_press'?155:155;}
          if(exerciseId==='lunge'){joint=[23,25,27];low=105;high=158;}
          const value=angle(lm[joint[0]],lm[joint[1]],lm[joint[2]]);setAngleValue(Math.round(value));
          if(value<low)wasLow.current=true;
          if(wasLow.current&&value>high&&performance.now()-lastRep.current>650){wasLow.current=false;lastRep.current=performance.now();setCount(n=>n+1);}
        }else setAngleValue(null);
      }raf.current=requestAnimationFrame(loop);};raf.current=requestAnimationFrame(loop);
    }catch(e){if(live){setError(e instanceof Error?e.message:'Camera setup failed.');setStatus('Camera unavailable');}}};void start();
    return()=>{live=false;cancelAnimationFrame(raf.current);stream.current?.getTracks().forEach(t=>t.stop());task.current?.close();task.current=null;};
  },[exerciseId]);
  return <div className="panel pose-panel"><div className="pose-video"><video ref={video} playsInline muted/><canvas ref={canvas}/><div className="pose-count">{count}</div></div><p className="pose-status">{status}{angleValue!==null?` · joint angle ${angleValue}°`:''}</p>{error&&<p className="pose-error">{error} Use manual logging instead.</p>}<p className="muted">Pose analysis runs in this browser. No camera frames are uploaded. Beta counter: angle thresholds need calibration on your phone.</p><div className="button-row"><button className="button button-bright" disabled={count===0} onClick={()=>onFinish(count)}>Finish · log {count} reps</button><button className="button button-soft" onClick={onClose}>Cancel</button></div></div>;
}
