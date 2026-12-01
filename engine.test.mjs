import { random, fleetSize, portraitSize, samplePixels, stageAt, sparkBursts } from './engine.mjs';

const assert=(v,name)=>{if(!v)throw Error(name);console.log('PASS '+name)};
const make=(w,h,fn)=>{const d=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)d.set(fn(x,y),(y*w+x)*4);return d};
const w=160,h=160;
assert(fleetSize(8000)===8000,'fleet defaults to 8000');
assert(portraitSize(8000)===4000,'8000 fleet uses 4000 portrait drones');
assert(portraitSize(4000)===3500,'4000 fleet uses 3500 portrait drones');
assert(portraitSize(1000)===1000,'small fleets do not exceed fleet size');
for(const [name,data] of [['black',make(w,h,()=>[0,0,0,255])],['white',make(w,h,()=>[255,255,255,255])],['gradient',make(w,h,(x,y)=>[x,y,20,255])],['narrow',make(w,h,(x,y)=>[100,120,150,x>50&&x<100?255:0])]]){
 const p=samplePixels(data,w,h,4000);
 assert(p.length===4000,name+' exact count');
 assert(new Set(p.map(v=>v.x+','+v.y)).size===p.length,name+' no duplicate positions');
 assert(p.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.y)),name+' valid coordinates');
}
assert(samplePixels(make(w,h,()=>[0,0,0,0]),w,h,4000).length===0,'transparent image empty');
assert(samplePixels(make(w,h,(x,y)=>[0,0,0,x===0&&y===0?255:0]),w,h,4000).length===1,'sparse image not duplicated');
assert(stageAt(0)===0&&stageAt(4)===1&&stageAt(8)===1&&stageAt(10)===0,'portrait held and loop endpoints');
assert(sparkBursts(0).length===0&&sparkBursts(4).length===1,'short timed sparks');
const colors=new Set();for(let t=0;t<10;t+=.1)for(const b of sparkBursts(t))colors.add(b.color);
assert(colors.size>=8,'at least eight firework colors');
