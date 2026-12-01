import { random, fleetSize, portraitSize, samplePixels, stageAt, sparkBursts } from './engine.mjs';
const $=id=>document.getElementById(id);
const canvas=$('view'),ctx=canvas.getContext('2d');
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const state={points:[],fleet:8000,image:null,elapsed:0,playing:!motionPreference.matches,busy:false,dirty:true,lowQuality:false};
const palettes={ice:[100,220,255],gold:[255,188,75],rose:[255,110,191]};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
function targets(){
 const n=fleetSize($('density').value),limit=portraitSize(n);let points=[];
 if(state.image){
 const c=document.createElement('canvas');c.width=320;c.height=320;const g=c.getContext('2d',{willReadFrequently:true});const im=state.image;const s=320/Math.max(im.width,im.height);
 g.drawImage(im,(320-im.width*s)/2,(320-im.height*s)/2,im.width*s,im.height*s);
 points=samplePixels(g.getImageData(0,0,320,320).data,320,320,limit);
 }else{for(let i=0;i<limit;i++){const a=i*2.399963,r=Math.sqrt((i+.5)/limit),wave=Math.sin(a*3+r*18);points.push({x:Math.cos(a)*r*.48*(.7+.3*Math.abs(wave)),y:Math.sin(a)*r*.48,rgb:[120,215,255],lum:.5+.5*random(i),edge:0});}}
 state.points=points;state.fleet=n;state.dirty=true;$('densityValue').value=n;updateCount();
}
function updateCount(){const m=stageAt(state.elapsed),active=state.points.length+Math.round((state.fleet-state.points.length)*(1-m));const label=active.toLocaleString()+' ACTIVE / '+state.fleet.toLocaleString()+' FLEET';if($('count').textContent!==label)$('count').textContent=label;}
function render(g,w,h,t,photoOnly=false,lowQuality=false){
 const unit=Math.min(w,h),cx=w/2,cy=h*.42,m=stageAt(t),angle=t*.38,color=palettes[$('theme').value],points=state.points,n=state.fleet;
 g.globalCompositeOperation='source-over';g.fillStyle='#030711';g.fillRect(0,0,w,h);
 const bg=g.createRadialGradient(cx,cy,0,cx,cy,unit*.75);bg.addColorStop(0,'#101d31');bg.addColorStop(1,'#030711');g.fillStyle=bg;g.fillRect(0,0,w,h);
 for(let i=0;i<85;i++){g.fillStyle='rgba(180,210,255,'+(.08+random(i)*.22)+')';g.fillRect(random(i+900)*w,random(i+1000)*h,unit*.0012,unit*.0012);}
 const active=points.length+Math.round((n-points.length)*(1-m));
 for(let i=0;i<active;i++){
 const p=points[i],z=1-2*(i+.5)/n,r=Math.sqrt(Math.max(0,1-z*z)),a=i*2.399963+angle,depth=Math.sin(a)*r,persp=1/(1-depth*.18);
 const ox=Math.cos(a)*r*.35*persp,oy=z*.35*persp;
 const x=cx+(p?ox*(1-m)+p.x*m*.84:ox*(1+m*.65))*unit,y=cy+(p?oy*(1-m)+p.y*m*.84:oy*(1+m*.65))*unit;
 const rgb=color||(p?p.rgb:[100,200,255]);const lum=p?p.lum:.65;
 const tone=state.image&&p?Math.pow(lum,.72):.8;
 const aPhoto=.06+.94*Math.pow(tone,.75),alpha=p?(.55+depth*.24)*(1-m)+aPhoto*m:(.45+depth*.2)*(1-m);
 const size=unit*(.0025+.0008*tone)*Math.min(1.3,Math.sqrt(4000/Math.max(1,points.length)));
 const c=rgb.map((v,k)=>Math.round((color?color[k]:[110,210,255][k])*(1-m)+v*(.90+.10*tone)*m));
 g.fillStyle='rgb('+c.join(',')+')';
 if(!lowQuality){g.globalAlpha=clamp(alpha*.14,0,1);g.fillRect(x-size,y-size,size*2,size*2);}
 g.globalAlpha=clamp(alpha,0,1);g.fillRect(x-size/2,y-size/2,size,size);
 }
 g.globalAlpha=1;
 if(!photoOnly&&$('fireworks').checked){g.globalCompositeOperation='lighter';for(const b of sparkBursts(t)){const age=b.age/.85;const radius=unit*.105*age;const x=w*b.x,y=h*b.y;g.strokeStyle=b.color;g.lineWidth=Math.max(1,unit*.0017);for(let j=0;j<42;j++){const a=j*2.399963,rr=radius*(.45+.55*random(j+50)),dx=Math.cos(a)*rr,dy=Math.sin(a)*rr+age*age*unit*.018;g.globalAlpha=Math.min(1,(1-age)*1.25);g.beginPath();g.moveTo(x+dx*.84,y+dy*.84);g.lineTo(x+dx,y+dy);g.stroke();}g.globalAlpha=(1-age)*.7;g.fillStyle=b.color;g.beginPath();g.arc(x,y,Math.max(1,unit*.003*(1-age)),0,Math.PI*2);g.fill();g.globalAlpha=1;}g.globalCompositeOperation='source-over';}
 g.textAlign='center';g.fillStyle='#d9f4ff';g.font='600 '+Math.round(unit*.055)+'px system-ui';g.fillText($('name').value||'LUMA',cx,h*.87,w*.85);g.fillStyle='#8196af';g.font=Math.round(unit*.015)+'px system-ui';g.fillText('A  S K Y  F U L L  O F  L I G H T',cx,h*.92);
}
let last=performance.now(),rafId=0,slowFrames=0,fastFrames=0;
function schedule(){if(!rafId&&!document.hidden&&!state.busy)rafId=requestAnimationFrame(loop);}
function invalidate(){state.dirty=true;schedule();}
function setPlaying(playing){state.playing=playing;last=performance.now();$('play').textContent=playing?'Pause':'Play';invalidate();}
function loop(now){
 rafId=0;const dt=Math.max(0,(now-last)/1000);last=now;
 if(state.busy||document.hidden)return;
 if(state.playing)state.elapsed=(state.elapsed+dt*10/Number($('duration').value))%10;
 if(state.playing||state.dirty){
  const start=performance.now();render(ctx,canvas.width,canvas.height,state.elapsed,false,state.lowQuality);updateCount();
  const cost=performance.now()-start;
  if(state.playing){slowFrames=cost>16.7?slowFrames+1:0;fastFrames=cost<8?fastFrames+1:0;if(slowFrames>=5){state.lowQuality=true;fastFrames=0;}if(fastFrames>=90){state.lowQuality=false;slowFrames=0;}}
  const phase=state.elapsed<2.55?'01 / ORBIT':state.elapsed<8.35?'02 / PORTRAIT':'03 / FINALE';if($('phase').textContent!==phase)$('phase').textContent=phase;
  state.dirty=false;
 }
 if(state.playing)schedule();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(rafId);rafId=0;}else{last=performance.now();invalidate();}});
motionPreference.addEventListener?.('change',e=>{if(e.matches){state.elapsed=4;setPlaying(false);}});
function dims(){return {landscape:[1920,1080],portrait:[1080,1920],square:[1080,1080]}[$('format').value]}
function download(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function status(s){$('status').textContent=s}
$('play').textContent=state.playing?'Pause':'Play';if(!state.playing)state.elapsed=4;
$('play').onclick=()=>setPlaying(!state.playing);
$('restart').onclick=()=>{state.elapsed=0;setPlaying(true);};
$('density').oninput=()=>{targets();invalidate();};
for(const id of ['name','theme','fireworks','duration'])$(id).addEventListener('input',invalidate);
let photoRequest=0;
$('photo').onchange=async e=>{
 const request=++photoRequest,f=e.target.files[0];if(!f)return;
 if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>20*1024*1024){status('Choose a PNG, JPEG or WebP under 20 MB.');return;}
 let im,previous;
 try{
  im=await createImageBitmap(f,{resizeWidth:800,resizeQuality:'high'});
  if(request!==photoRequest||state.busy){im.close();return;}
  previous=state.image;state.image=im;targets();
  if(!state.points.length){state.image=previous;targets();im.close();invalidate();status('No visible pixels. Choose a non-transparent photo.');return;}
  previous?.close();state.elapsed=motionPreference.matches?4:0;setPlaying(!motionPreference.matches);
  status('Photo imported. Your image stays on this device.');
 }catch{if(im&&state.image===im){state.image=previous;targets();invalidate();}im?.close();status('Could not decode that image. Try another file.');}
};
$('png').onclick=()=>{if(state.busy)return;const [w,h]=dims();const c=document.createElement('canvas');c.width=w*2;c.height=h*2;render(c.getContext('2d'),c.width,c.height,state.image?4.5:state.elapsed,!!state.image);c.toBlob(b=>{if(b){download(b,'luma-frame.png');status('High-resolution PNG exported.')}else status('PNG export failed. Try again.');},'image/png')};
$('video').onclick=()=>{if(state.busy)return;if(!window.MediaRecorder||!canvas.captureStream){status('Video recording is unavailable in this browser. Try Chrome or Edge.');return}const mime=['video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));if(!mime){status('No supported video format on this device.');return}const [w,h]=dims(),duration=Number($('duration').value),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');let stream,rec,raf,timer;const chunks=[];function cleanup(){cancelAnimationFrame(raf);clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());state.busy=false;last=performance.now();invalidate();document.querySelectorAll('button,input,select').forEach(el=>el.disabled=false)}try{render(g,w,h,0);stream=c.captureStream(30);rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8000000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onstop=()=>{if(chunks.length){download(new Blob(chunks,{type:mime}),'luma-show.'+(mime.includes('mp4')?'mp4':'webm'));status('Video exported.')}else status('Recording produced no data. Try another browser.');cleanup()};rec.onerror=()=>{rec.onstop=null;cleanup();status('Recording failed. Try a smaller workload.')};state.busy=true;document.querySelectorAll('button,input,select').forEach(el=>el.disabled=true);rec.start(250);const start=performance.now();function tick(now){const seconds=(now-start)/1000;render(g,w,h,seconds*10/duration);status('Rendering video… '+Math.min(100,Math.floor(seconds/duration*100))+'%');if(seconds<duration)raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick);timer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},duration*1000)}catch{cleanup();status('Could not start video recording on this device.')}};
$('format').onchange=()=>{const [w,h]=dims();canvas.width=Math.round(w*2/3);canvas.height=Math.round(h*2/3);invalidate();};
targets();invalidate();
