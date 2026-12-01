import { random, fleetSize, portraitSize, samplePixels, stageAt, sparkBursts, focusBackdrop, liftColor, portraitBounds, showPhase } from './engine.mjs';
const $=id=>document.getElementById(id);
const canvas=$('view'),ctx=canvas.getContext('2d');
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const state={points:[],fleet:8000,image:null,elapsed:0,playing:!motionPreference.matches,busy:false,dirty:true,lowQuality:false,bounds:{x:0,y:0,w:1,h:1},layer:null,cap:8000,cache:new Map(),metrics:[],titlePoints:[],revision:0};
const palettes={ice:[100,220,255],gold:[255,188,75],rose:[255,110,191]};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
function targets(){
 const n=Math.min(fleetSize($('density').value),state.cap),limit=portraitSize(n);let points=[];
 if(state.image){
 const c=document.createElement('canvas');c.width=480;c.height=480;const g=c.getContext('2d',{willReadFrequently:true});const im=state.image;const zoom=Number($('zoom').value), s=480/Math.max(im.width,im.height)*zoom;
 const offset=Number($('vertical').value)*(Math.max(0,im.height*s-480)/2);
 g.drawImage(im,(480-im.width*s)/2,(480-im.height*s)/2+offset,im.width*s,im.height*s);
 const data=g.getImageData(0,0,480,480).data;
 const filtered=$('focus').checked?focusBackdrop(data,480,480,limit):data;
 points=samplePixels(filtered,480,480,limit);state.layer=detailLayer(filtered,points); 
 }else{state.layer=null;for(let i=0;i<limit;i++){const a=i*2.399963,r=Math.sqrt((i+.5)/limit),wave=Math.sin(a*3+r*18);points.push({x:Math.cos(a)*r*.48*(.7+.3*Math.abs(wave)),y:Math.sin(a)*r*.48,rgb:[120,215,255],lum:.5+.5*random(i),edge:0});}}
 // Match sorted spatial bands to the globe's projected rows; this reduces long random crossings.
 points.sort((a,b)=>Math.floor(a.y*18)-Math.floor(b.y*18)||a.x-b.x);
 state.points=points;state.bounds=portraitBounds(points);state.fleet=n;rebuildGeometry();updateColors();state.dirty=true;$('densityValue').value=$('density').value;updateCount();
}
// Optional photographic underlay; never counted as drone points.
function detailLayer(data,points){
 if(!points.length)return null;
 const c=document.createElement('canvas');c.width=480;c.height=480;const g=c.getContext('2d');
 const b=portraitBounds(points),out=g.createImageData(480,480);
 const xmin=(b.x-b.w/2+.5)*480,xmax=(b.x+b.w/2+.5)*480,ymin=(b.y-b.h/2+.5)*480,ymax=(b.y+b.h/2+.5)*480;
 const fade=Math.max(3,Math.min(xmax-xmin,ymax-ymin)*.045);
 for(let y=0;y<480;y++)for(let x=0;x<480;x++){const k=(y*480+x)*4;
 const edge=clamp(Math.min(x-xmin,xmax-x,y-ymin,ymax-y)/fade,0,1);
 out.data[k+3]=Math.round(data[k+3]*edge);
 for(let i=0;i<3;i++)out.data[k+i]=Math.round(255*Math.pow(data[k+i]/255,.52));
 }
 g.putImageData(out,0,0);return c;
}
// All expensive color and geometry work happens only when settings change.
let geo=[],titleKey='',titlePoints=[];
function rebuildGeometry(){const n=state.fleet;geo=Array.from({length:n},(_,i)=>{const z=1-2*(i+.5)/n,r=Math.sqrt(1-z*z),a=i*2.399963;return {z,r,a,x:Math.cos(a)*r,y:-z,depth:Math.sin(a)*r,seed:random(i+32)};});geo.sort((a,b)=>Math.floor(a.y*18)-Math.floor(b.y*18)||a.x-b.x);titleKey='';}
function updateColors(){const brightness=Number($('brightness').value),palette=palettes[$('theme').value];const ls=state.points.map(p=>p.lum).sort((a,b)=>a-b),p90=ls[Math.floor(ls.length*.90)]||.5,gain=Math.max(1,Math.min(2.6,.72/Math.max(.12,p90)));for(const p of state.points){const lum=clamp(p.lum*gain,0,1);p.lifted=liftColor(p.rgb.map(v=>Math.min(255,v*gain)),brightness);const c=palette?palette.map(v=>Math.round(v*(.44+.56*Math.pow(lum,.55)))):p.lifted;p.css='rgb('+c.join(',')+')';p.alpha=.58+.41*Math.pow(lum,.42);p.size=.0029+.0017*Math.pow(lum,.55);}state.revision++;state.cache.clear();}
function titleTargets(){const label=$('name').value.trim()||'LUMA',key=label+state.fleet;if(titleKey===key)return titlePoints;titleKey=key;const c=document.createElement('canvas');c.width=720;c.height=160;const g=c.getContext('2d');g.font='800 105px system-ui';const size=Math.min(105,105*660/Math.max(1,g.measureText(label).width));g.font='800 '+size+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillStyle='white';g.fillText(label,360,80);titlePoints=samplePixels(g.getImageData(0,0,720,160).data,720,160,Math.min(state.fleet,4200));titlePoints.sort((a,b)=>Math.floor(a.y*24)-Math.floor(b.y*24)||a.x-b.x);return titlePoints;}
function updateCount(){const ph=showPhase(state.elapsed),n=state.fleet,p=state.points.length,active=ph.portrait===1?p:ph.title===1?titleTargets().length:n;const label=active.toLocaleString()+' ACTIVE / '+n.toLocaleString()+' FLEET';if($('count').textContent!==label)$('count').textContent=label;const pc=p.toLocaleString()+' portrait drones · '+($('detail').checked?'detail assist':'drone only');if($('portraitCount').textContent!==pc)$('portraitCount').textContent=pc;}
function paintBackdrop(g,w,h){const unit=Math.min(w,h),cx=w/2,cy=h*.45;const bg=g.createRadialGradient(cx,cy,0,cx,cy,unit*.85);bg.addColorStop(0,'#0d1b30');bg.addColorStop(1,'#02040a');g.fillStyle=bg;g.fillRect(0,0,w,h);for(let i=0;i<100;i++){g.fillStyle='rgba(165,200,255,'+(.06+random(i)*.19)+')';g.fillRect(random(i+900)*w,random(i+1000)*h,Math.max(.65,unit*.001),Math.max(.65,unit*.001));}}
function dot(g,x,y,size,alpha,css,glow){if(alpha<.015)return;g.fillStyle=css;if(glow){g.globalAlpha=alpha*.15;g.fillRect(x-size,y-size,size*2,size*2);}g.globalAlpha=alpha;g.fillRect(x-size/2,y-size/2,size,size);}
function portraitLayer(w,h,low){const key=[w,h,low,state.revision,$('detail').checked].join(':');if(state.cache.has(key))return state.cache.get(key);const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),unit=Math.min(w,h),b=state.bounds,fit=Math.min(w*.87/b.w,h*.83/b.h),cx=w/2,cy=h*.47;
 if(state.layer&&$('detail').checked){g.globalAlpha=.32;g.drawImage(state.layer,cx-(b.x+.5)*fit,cy-(b.y+.5)*fit,fit,fit);g.globalAlpha=1;}
 for(const p of state.points){const size=Math.max(.8,unit*p.size*Math.sqrt(7000/Math.max(1,state.points.length)));dot(g,cx+(p.x-b.x)*fit,cy+(p.y-b.y)*fit,size,p.alpha,p.css,!low);}g.globalAlpha=1;state.cache.clear();state.cache.set(key,c);return c;}
function render(g,w,h,t,photoOnly=false,lowQuality=false){
 const ph=showPhase(t),unit=Math.min(w,h),cx=w/2,cy=h*.47,b=state.bounds,fit=Math.min(w*.87/b.w,h*.83/b.h),pts=state.points,n=state.fleet,angle=Math.min(t,2.05)*.55,ca=Math.cos(angle),sa=Math.sin(angle),title=titleTargets();
 g.globalCompositeOperation='source-over';g.globalAlpha=1;paintBackdrop(g,w,h);
 if(ph.portrait===1||photoOnly){g.drawImage(portraitLayer(w,h,lowQuality),0,0);}else{
 const pm=ph.portrait,tm=ph.title,fm=ph.finale,rest=Math.max(0,1-pm-tm-fm);
 if(state.layer&&$('detail').checked&&pm>0){g.globalAlpha=.32*pm*pm;g.drawImage(state.layer,cx-(b.x+.5)*fit,cy-(b.y+.5)*fit,fit,fit);g.globalAlpha=1;}
 for(let i=0;i<n;i++){const q=geo[i],p=pts[i],tp=title[i];const rx=q.x*ca-q.depth*sa,depth=q.x*sa+q.depth*ca,persp=1/(1-depth*.21),ox=rx*unit*.34*persp,oy=q.y*unit*.34*persp,launch=ph.launch;
 const px=p?(p.x-b.x)*fit:ox*1.65,py=p?(p.y-b.y)*fit:oy*1.65,tx=tp?tp.x*Math.min(w*.90,unit*1.8):ox*1.6,ty=tp?tp.y*Math.min(w*.90,unit*1.8):oy*1.6;
 const ring=i%3,rr=unit*(.23+ring*.075),a=q.a+t*.08,fx=Math.cos(a)*rr,fy=Math.sin(a)*rr*.63;
 const x=cx+ox*rest*launch+px*pm+tx*tm+fx*fm+(1-launch)*rest*(q.seed-.5)*unit*.8;
 const y=cy+oy*rest*launch+py*pm+ty*tm+fy*fm+(1-launch)*rest*unit*.47;
 const alpha=(.20+.55*launch+depth*.17)*rest+(p?p.alpha:0)*pm+(tp?.92:0)*tm+(.32+.25*q.seed)*fm;
 const css=pm>.45&&p?p.css:tm>.3?'#b6edff':fm>.3?(ring===0?'#ffd48e':'#83deff'):'#80d9ff';
 const size=Math.max(.75,unit*(.0023*rest+(p?p.size:.0016)*pm+.0025*tm+.0021*fm));dot(g,x,y,size,alpha,css,!lowQuality);
 }}g.globalAlpha=1;
 if(!photoOnly&&$('fireworks').checked){const bursts=sparkBursts(t).filter(v=>t>7.55||t<2);g.globalCompositeOperation='lighter';for(const burst of bursts){const age=burst.age/.85,radius=unit*.14*age,x=w*burst.x,y=h*burst.y;g.strokeStyle=burst.color;g.lineWidth=Math.max(.8,unit*.0014);g.globalAlpha=(1-age)*.9;g.beginPath();for(let j=0;j<60;j++){const a=j*2.399963,rr=radius*(.4+.6*random(j+50)),dx=Math.cos(a)*rr,dy=Math.sin(a)*rr+age*age*unit*.033;g.moveTo(x+dx*.82,y+dy*.82);g.lineTo(x+dx,y+dy);}g.stroke();}g.globalCompositeOperation='source-over';g.globalAlpha=1;}
 if(ph.finale>.5&&!photoOnly){g.globalAlpha=ph.finale;g.textAlign='center';g.fillStyle='#d9f4ff';g.font='600 '+Math.round(unit*.052)+'px system-ui';g.fillText($('name').value||'LUMA',cx,h*.87,w*.85);g.globalAlpha=1;}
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
  const cost=performance.now()-start;if(state.playing&&dt>0&&dt<.5){state.metrics.push({frame:dt*1000,render:cost});if(state.metrics.length>240)state.metrics.shift();}
  if(state.playing){slowFrames=cost>16.7?slowFrames+1:0;fastFrames=cost<8?fastFrames+1:0;if(slowFrames>=5){state.lowQuality=true;fastFrames=0;}if(innerWidth<650&&state.metrics.length>=120&&state.metrics.slice(-60).filter(v=>v.frame>28).length>48&&state.cap>4000){state.cap=Math.max(4000,state.cap-1000);state.metrics=[];targets();}if(fastFrames>=90){state.lowQuality=false;slowFrames=0;}}
  const phase=showPhase(state.elapsed).name;if($('phase').textContent!==phase)$('phase').textContent=phase;
  state.dirty=false;
 }
 if(state.playing)schedule();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(rafId);rafId=0;}else{last=performance.now();invalidate();}});
motionPreference.addEventListener?.('change',e=>{if(e.matches){state.elapsed=4.5;setPlaying(false);}});
function dims(){return {landscape:[1920,1080],portrait:[1080,1920],square:[1080,1080]}[$('format').value]}
function download(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function status(s){$('status').textContent=s}
$('play').textContent=state.playing?'Pause':'Play';if(!state.playing)state.elapsed=4.5;
$('play').onclick=()=>setPlaying(!state.playing);
$('restart').onclick=()=>{state.elapsed=motionPreference.matches?4.5:0;setPlaying(!motionPreference.matches);};
$('density').onchange=()=>{state.cap=8000;targets();invalidate();};$('density').oninput=()=>{$('densityValue').value=$('density').value;};
for(const id of ['name','fireworks','duration','detail'])$(id).addEventListener('input',invalidate);
$('theme').onchange=()=>{updateColors();invalidate();};$('brightness').oninput=()=>{updateColors();invalidate();};
for(const id of ['zoom','vertical','focus'])$(id).addEventListener('change',()=>{targets();invalidate();});
$('portraitView').onclick=()=>{state.elapsed=4.5;setPlaying(false);};
let photoRequest=0;
$('photo').onchange=async e=>{
 const request=++photoRequest,f=e.target.files[0];if(!f)return;
 status('Decoding photo…');if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>20*1024*1024){status('Choose a PNG, JPEG or WebP under 20 MB.');return;}
 let im,previous;
 try{
  im=await createImageBitmap(f,{resizeWidth:800,resizeQuality:'high'});
  if(request!==photoRequest||state.busy){im.close();return;}
  previous=state.image;state.image=im;targets();
  if(!state.points.length){state.image=previous;targets();im.close();invalidate();status('No visible pixels. Choose a non-transparent photo.');return;}
  previous?.close();state.elapsed=motionPreference.matches?4.5:0;setPlaying(!motionPreference.matches);
  status('Photo imported · '+state.points.length.toLocaleString()+' portrait drones. Your image stays on this device.');
 }catch{if(im&&state.image===im){state.image=previous;targets();invalidate();}im?.close();status('Could not decode that image. Try another file.');}
};
$('png').onclick=()=>{if(state.busy)return;const [w,h]=dims();const c=document.createElement('canvas');c.width=w*2;c.height=h*2;render(c.getContext('2d'),c.width,c.height,state.image?4.5:state.elapsed,!!state.image);c.toBlob(b=>{if(b){download(b,'luma-frame.png');status('High-resolution PNG exported.')}else status('PNG export failed. Try again.');},'image/png')};
$('video').onclick=()=>{if(state.busy)return;if(!window.MediaRecorder||!canvas.captureStream){status('Video recording is unavailable in this browser. Try Chrome or Edge.');return}const mime=['video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));if(!mime){status('No supported video format on this device.');return}const [w,h]=dims(),duration=Number($('duration').value),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');let stream,rec,raf,timer;const chunks=[];function cleanup(){cancelAnimationFrame(raf);clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());state.busy=false;last=performance.now();invalidate();document.querySelectorAll('button,input,select').forEach(el=>el.disabled=false)}try{render(g,w,h,0);stream=c.captureStream(30);rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8000000});rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onstop=()=>{if(chunks.length){download(new Blob(chunks,{type:mime}),'luma-show.'+(mime.includes('mp4')?'mp4':'webm'));status('Video exported.')}else status('Recording produced no data. Try another browser.');cleanup()};rec.onerror=()=>{rec.onstop=null;cleanup();status('Recording failed. Try a smaller workload.')};state.busy=true;document.querySelectorAll('button,input,select').forEach(el=>el.disabled=true);rec.start(250);const start=performance.now();function tick(now){const seconds=(now-start)/1000;render(g,w,h,seconds*10/duration);status('Rendering video… '+Math.min(100,Math.floor(seconds/duration*100))+'%');if(seconds<duration)raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick);timer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},duration*1000)}catch{cleanup();status('Could not start video recording on this device.')}};
$('format').onchange=()=>{const [w,h]=dims();canvas.width=Math.round(w*2/3);canvas.height=Math.round(h*2/3);invalidate();};
targets();invalidate();

$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen();}catch{status('Fullscreen not available on this browser.');}};
// Read-only local diagnostics; no image or telemetry transmission.
window.lumaDiagnostics=()=>({fleet:state.fleet,portrait:state.points.length,phase:showPhase(state.elapsed).name,playing:state.playing,lowQuality:state.lowQuality,cap:state.cap,frames:state.metrics.slice()});
