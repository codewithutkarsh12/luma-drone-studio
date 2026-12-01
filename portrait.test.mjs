import assert from 'node:assert/strict';
import * as engine from './engine.mjs';
// Dark subject surrounded by neutral bright background.
const w=100,h=100,d=new Uint8ClampedArray(w*h*4);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const inside=(x-50)**2/22**2+(y-50)**2/35**2<1;d.set(inside?[48,28,18,255]:[230,230,230,255],(y*w+x)*4);}
const enhanced=engine.focusBackdrop?.(d,w,h,1000)??d;
assert.equal(enhanced[3],0,'bright border removed');
assert.equal(enhanced[(50*w+50)*4+3],255,'dark subject retained');
assert.equal(d[3],255,'source unchanged');
assert.equal(engine.samplePixels(enhanced,w,h,1000).length,1000,'unique foreground points');
const allwhite=new Uint8ClampedArray(w*h*4).fill(255);
assert.equal(engine.focusBackdrop(allwhite,w,h,1000)[3],255,'white-only image falls back');
const c=engine.liftColor([48,28,18],1);
assert.ok(c[0]>110&&c[1]>85&&c[2]>65,'dark natural color visibly lifted');
assert.ok(engine.liftColor([255,255,255],1).every(v=>v===255),'highlights preserved');
assert.ok(engine.liftColor([48,28,18],1.4)[0]>c[0],'brightness adjustable');
console.log('PASS 8 portrait regression assertions');
assert.deepEqual(engine.portraitBounds([{x:-.2,y:-.4},{x:.2,y:.4}]),{x:0,y:0,w:.4,h:.8});
console.log('PASS portrait bounds');
