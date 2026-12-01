function random(i){const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)}
function fleetSize(value){return Math.max(1000,Math.min(8000,Math.round(Number(value)||8000)))}
function portraitSize(fleet){return Math.min(fleet,Math.round(fleet*.875))}
// Spatial coverage first, with additional samples in high-gradient areas.
function samplePixels(data,w,h,limit){
 const lum=new Float32Array(w*h);for(let i=0;i<lum.length;i++)lum[i]=(data[i*4]*.2126+data[i*4+1]*.7152+data[i*4+2]*.0722)/255;
 const step=Math.max(1,Math.ceil(Math.sqrt(w*h/Math.max(1,limit*.65)))),tiles=[];
 for(let ty=0;ty<h;ty+=step)for(let tx=0;tx<w;tx+=step){const tile=[];let edges=0;for(let y=ty;y<Math.min(h,ty+step);y++)for(let x=tx;x<Math.min(w,tx+step);x++){
  const i=y*w+x,k=i*4;if(data[k+3]<100)continue;const l=lum[i];const edge=Math.abs(lum[y*w+Math.min(w-1,x+1)]-lum[y*w+Math.max(0,x-1)])+Math.abs(lum[Math.min(h-1,y+1)*w+x]-lum[Math.max(0,y-1)*w+x]);
  edges+=edge;tile.push({x:(x+.5-w/2)/Math.max(w,h),y:(y+.5-h/2)/Math.max(w,h),rgb:[data[k],data[k+1],data[k+2]],lum:l,edge,rank:edge*.65+random(i+73)*.24});
 }if(tile.length){tile.sort((a,b)=>b.rank-a.rank);tiles.push({tile,priority:edges/tile.length*.9+random(ty*w+tx)*.15});}}
 tiles.sort((a,b)=>b.priority-a.priority);const out=[];
 for(let j=0;out.length<limit;j++){let found=false;for(const {tile} of tiles){if(tile[j]){out.push(tile[j]);found=true;if(out.length===limit)break}}if(!found)break}return out;
}
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export function showPhase(t){
 const launch=ease((t-.12)/1.05)*(1-ease((t-9.45)/.55)),portrait=ease((t-2.05)/1.25)*(1-ease((t-5.7)/.85)),title=ease((t-5.7)/.85)*(1-ease((t-7.55)/.95)),finale=ease((t-7.55)/.95)*(1-ease((t-9.45)/.55));
 return {launch,portrait,title,finale,name:t<.45?'OPENING':t<1.3?'LAUNCH':t<2.05?'GLOBE':t<3.3?'MORPH':t<5.7?'PORTRAIT':t<6.55?'TITLE MORPH':t<7.55?'TITLE':t<8.5?'FIREWORKS':'FINALE'};
}
function stageAt(t){const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};return smooth((t-.75)/1.8)*(1-smooth((t-8.35)/1.65))}
function sparkBursts(t){const schedule=[ [.55,.12,.23,'#ffb34d'],[1.5,.88,.18,'#f85dc9'],[2.65,.10,.64,'#55dffc'],[3.65,.90,.64,'#a28cff'],[4.65,.14,.19,'#69ffad'],[5.65,.86,.20,'#ff785f'],[6.7,.10,.60,'#f2e86a'],[7.55,.90,.59,'#55baff'],[8.45,.19,.22,'#ff8fda'],[8.8,.82,.22,'#ffcb70'] ];return schedule.map(([start,x,y,color])=>({age:t-start,x,y,color})).filter(b=>b.age>=0&&b.age<.85)}
export { random, fleetSize, portraitSize, samplePixels, stageAt, sparkBursts };

// Conservative, reversible bright-backdrop suppression. Flood fill only from
// the image perimeter through transparent or bright, nearly neutral pixels.
// This is not semantic segmentation; keep the original when removal is unsafe.
export function focusBackdrop(data,w,h,limit){
 const count=w*h,visited=new Uint8Array(count),queue=new Int32Array(count);
 let head=0,tail=0,visible=0,removed=0;
 const border=[];for(let x=0;x<w;x+=4){border.push(x,(h-1)*w+x)}for(let y=0;y<h;y+=4){border.push(y*w,y*w+w-1)}
 const opaque=border.filter(i=>data[i*4+3]>=100);const med=[0,1,2].map(c=>{const v=opaque.map(i=>data[i*4+c]).sort((a,b)=>a-b);return v[Math.floor(v.length/2)]??0});
 const near=(i,t)=>Math.max(...med.map((v,c)=>Math.abs(v-data[i*4+c])))<t;
 const uniform=opaque.length>border.length*.65&&opaque.filter(i=>near(i,32)).length>opaque.length*.76;
 for(let i=0;i<count;i++)if(data[i*4+3]>=100)visible++;
 function push(i){if(visited[i])return;const k=i*4,r=data[k],g=data[k+1],b=data[k+2];const neutral=Math.max(r,g,b)-Math.min(r,g,b)<48;
 if(data[k+3]<100||(neutral&&Math.min(r,g,b)>157)||(uniform&&near(i,29))){visited[i]=1;queue[tail++]=i;}}
 for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
 while(head<tail){const i=queue[head++],x=i%w,y=Math.floor(i/w);if(data[i*4+3]>=100)removed++;if(x>0)push(i-1);if(x<w-1)push(i+1);if(y>0)push(i-w);if(y<h-1)push(i+w)}
 if(removed<visible*.08||visible-removed<Math.max(limit,visible*.12))return data;
 const result=new Uint8ClampedArray(data);for(let i=0;i<tail;i++)result[queue[i]*4+3]=0;return result;
}
export function liftColor(rgb,strength=1){const gamma=.46/Math.max(.5,Math.min(1.6,strength));return rgb.map(v=>Math.max(18,Math.round(255*Math.pow(v/255,gamma))));}
export function portraitBounds(points){if(!points.length)return {x:0,y:0,w:1,h:1};let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const p of points){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}return{x:(x0+x1)/2,y:(y0+y1)/2,w:Math.max(.03,x1-x0),h:Math.max(.03,y1-y0)};}
