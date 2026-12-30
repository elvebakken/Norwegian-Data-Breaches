"use strict";
// Procedural illustration. No device sensors, biometric inputs or visitor data.
(() => {
const ctx = document.getElementById("print").getContext("2d");
if(!ctx) return;
ctx.scale(2,2);
let seed=29; const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
const {sin,cos,abs,pow,exp,PI,hypot}=Math;
function light(x,y,r,rgb,alpha){
 const grd=ctx.createRadialGradient(x,y,0,x,y,r);
 grd.addColorStop(0,'rgba('+rgb+','+alpha+')');grd.addColorStop(1,'rgba('+rgb+',0)');
 ctx.fillStyle=grd;ctx.fillRect(x-r,y-r,r*2,r*2)
}
light(205,156,148,'11,193,169',.16)
function dot(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill()}
function coord(x,y){
 const a=.305;
 let z=x+2*sin(y*.045)+3*cos((y+x)*.036)+2*sin(x*.048)-y*.026 + 12*sin((y+48)*.027)*exp(-Math.pow(x/88,2));
 let w=y+3*sin(x*.042+y*.017)+1.2*cos(x*.06+y*.056)+2.2*sin(x*.035-y*.05);
 return [210+z*cos(a)-w*sin(a),158+z*sin(a)+w*cos(a)]
}
function stroke(f,n,openings=[]){
 let px,py,rem=0;
 for(let j=0;j<=n;j++){
   const t=j/n,[x,y]=f(t);
   const [u,v]=coord(x,y);
   if(j) rem+=hypot(u-px,v-py);
   px=u;py=v;
   if(rem<2.16) continue;
   rem-=2.16;
   if(openings.some(([a,b])=> t>a&&t<b)) continue;
   const d=hypot((u-205)/128,(v-151)/156);
   if(d>1.04)continue;
   let z=Math.min(1,Math.max(0,(v-40)/240*.64+(u-90)/230*.36));
   const rim=pow(abs(x/124),3)+pow(abs(y/155),4);
   const bright=exp(-pow((v-135+.14*(u-210))/39,2));
   let intensity=(.94+rand()*.06)*Math.max(.48,1-rim*.36)*Math.min(1, (1.04-d)*7);
   if(rand()<.035)intensity*=.6;
   let col=[32+bright*74+z*12,255-90*z+28*bright,181+z*85+bright*10].map(a=>Math.min(255,Math.round(a)));
   dot(u,v,.8+.17*rand()+bright*.1,'rgba('+col.join(',')+','+intensity+')')
 }
}
for(let i=0;i<23;i++){
 const rx=5+i*5.1,ry=rx*1.1+8;
 const bottom=145-84*pow(i/22,2)+7*sin(i*.6);
 const gap=i%4===0?[[.73,.742]]:i%3===0?[[.42,.433]]:i%5===0?[[.21,.224]]:[];
 if(i===1 || i===4 || i===5 ||i===7 ||i===13 || i===19)gap.push([.54,.556]);
 if(i===15 ||i===11 ||i===8)gap.push([.84,.88]);
 if(i===2 ||i===3 ||i===16)gap.push([.07,.103]);
 if(i===17||i===11||i===9)gap.push([.31,.367]);
 if(i===21||i===18||i===14)gap.push([.57,.625]);
 if(i%4===1)gap.push([.91,.941]);
 if(i>9)gap.push([-.01,rand()*.065],[.929+rand()*.07,1.1]);
 stroke(t=>{
   const angle=(t-.28)/.44*PI;
   if(t<.28){
     let a=1-t/.28;
     if(i<=9){
       if(a<.34)return [-rx,-11+143*a];
       const p=(a-.34)*PI/1.32;
       return [-rx*cos(p),-11+143*.34+rx*1.18*sin(p)]
     }
     return [-rx-10*a*a+5*a*sin(i*.13),-11+bottom*a];
   }
   if(t>.72){
     let a=(t-.72)/.28;
     if(i<=9){
       if(a<.34)return [rx,-11+143*a];
       const p=(a-.34)*PI/1.32;
       return [rx*cos(p),-11+143*.34+rx*1.18*sin(p)]
     }
     return [rx-10*a*a+5*a*sin(i*.13),-11+bottom*a];
   }
   return [-rx*cos(angle),-11-ry*sin(angle)]
 },1800,gap);
}
stroke(t=>[0,-14+52*t],650,[[.23,.28]]);
for(let i=0;i<9;i++){
 stroke(t=>[-64+115*t,105+i*5-32*pow(2*t-1,2)],500,[[0,.128+rand()*.025],[.94-rand()*.035,1.1]]);
}
})();
