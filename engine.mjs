function random(i){const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)}
function fleetSize(value){return Math.max(1000,Math.min(8000,Math.round(Number(value)||8000)))}
function portraitSize(fleet){return Math.min(fleet,Math.round(3000+1000*(fleet/8000)))}
function samplePixels(data,w,h,limit){
 const tiles=[]; const step=Math.max(1,Math.floor(Math.sqrt(w*h/Math.max(1,limit))));
 function lumAt(x,y){const k=(Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x)))*4;return (data[k]*.2126+data[k+1]*.7152+data[k+2]*.0722)/255}
 for(let ty=0;ty<h;ty+=step)for(let tx=0;tx<w;tx+=step){const tile=[];for(let y=ty;y<Math.min(ty+step,h);y++)for(let x=tx;x<Math.min(tx+step,w);x++){const k=(y*w+x)*4;if(data[k+3]<100)continue;const lum=lumAt(x,y),edge=Math.abs(lumAt(x+1,y)-lumAt(x-1,y))+Math.abs(lumAt(x,y+1)-lumAt(x,y-1));tile.push({x:(x+.5-w/2)/Math.max(w,h),y:(y+.5-h/2)/Math.max(w,h),rgb:[data[k],data[k+1],data[k+2]],lum,edge,rank:edge*.8+lum*.13+random(k)*.14});}if(tile.length){tile.sort((a,b)=>b.rank-a.rank);tiles.push(tile)}}
 tiles.sort((a,b)=>random(Math.round((a[0].x+1)*100000+(a[0].y+1)*1000))-random(Math.round((b[0].x+1)*100000+(b[0].y+1)*1000)));
 const out=[];for(let j=0;out.length<limit;j++){let found=false;for(const tile of tiles){if(tile[j]){out.push(tile[j]);found=true;if(out.length===limit)break}}if(!found)break}return out;
}
function stageAt(t){const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};return smooth((t-.75)/1.8)*(1-smooth((t-8.35)/1.65))}
function sparkBursts(t){const schedule=[ [.55,.12,.23,'#ffb34d'],[1.5,.88,.18,'#f85dc9'],[2.65,.10,.64,'#55dffc'],[3.65,.90,.64,'#a28cff'],[4.65,.14,.19,'#69ffad'],[5.65,.86,.20,'#ff785f'],[6.7,.10,.60,'#f2e86a'],[7.55,.90,.59,'#55baff'],[8.45,.19,.22,'#ff8fda'],[8.8,.82,.22,'#ffcb70'] ];return schedule.map(([start,x,y,color])=>({age:t-start,x,y,color})).filter(b=>b.age>=0&&b.age<.85)}
export { random, fleetSize, portraitSize, samplePixels, stageAt, sparkBursts };
