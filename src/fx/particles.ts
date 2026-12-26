/* 2D 粒子特效
   由单文件版原样移植；此文件内部为命令式 three.js 代码，对外类型见下方导出。 */
// @ts-nocheck
import {sfx} from '../audio/sfx'
export let fx,ctx;
export let parts=[],raf=0,DPR=1;
export function resize(){DPR=Math.min(devicePixelRatio||1,2);fx.width=innerWidth*DPR;fx.height=innerHeight*DPR;ctx.setTransform(DPR,0,0,DPR,0,0)}
export function attachFx(c){fx=c;ctx=c.getContext('2d');resize();removeEventListener('resize',resize);addEventListener('resize',resize)}
export const COLORS=['#f6c453','#8ed1a0','#f4a9ba','#8cc3ea','#c5b3ea','#fff1c4','#f7b27a'];
export const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
export function add(p){parts.push(Object.assign({x:0,y:0,vx:0,vy:0,g:.15,rot:0,vr:0,size:10,life:0,max:120,drag:.99,kind:'rect',color:'#fff',ch:'✨'},p));if(!raf)raf=requestAnimationFrame(tick)}
export function tick(){
  if(!ctx){raf=0;return}
  ctx.clearRect(0,0,innerWidth,innerHeight);
  parts=parts.filter(p=>p.life<p.max&&p.y<innerHeight+60);
  for(const p of parts){
    p.life++;p.vx*=p.drag;p.vy=p.vy*p.drag+p.g;p.x+=p.vx;p.y+=p.vy;p.rot+=p.vr;
    const a=Math.min(1,(p.max-p.life)/25);
    ctx.save();ctx.globalAlpha=Math.max(0,a);ctx.translate(p.x,p.y);ctx.rotate(p.rot);
    if(p.kind==='rect'){ctx.fillStyle=p.color;ctx.fillRect(-p.size/2,-p.size/4,p.size,p.size/2)}
    else if(p.kind==='spark'){ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(0,0,p.size*(1-p.life/p.max*.5),0,7);ctx.fill()}
    else{ctx.font=p.size+'px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.ch,0,0)}
    ctx.restore();
  }
  raf=parts.length?requestAnimationFrame(tick):0;
  if(!raf)ctx.clearRect(0,0,innerWidth,innerHeight);
}
export const FX={
  sparkle(x,y,n=8){for(let i=0;i<n;i++){const a=rnd(0,6.28),s=rnd(1,4);add({kind:'spark',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1,g:.08,size:rnd(2,4.5),max:rnd(30,50),color:pick(COLORS)})}},
  hearts(x,y,n=5){for(let i=0;i<n;i++)add({kind:'emoji',ch:pick(['🐾','✨','⭐','🐾']),x:x+rnd(-20,20),y,vx:rnd(-1.2,1.2),vy:rnd(-3.5,-1.5),g:.04,size:rnd(14,22),max:55})},
  confetti(){
    for(let i=0;i<160;i++)add({x:rnd(0,innerWidth),y:rnd(-200,-10),vx:rnd(-1.5,1.5),vy:rnd(1,4),g:.05,drag:.995,rot:rnd(0,6),vr:rnd(-.2,.2),size:rnd(8,16),color:pick(COLORS),max:rnd(160,260)});
    for(let i=0;i<24;i++)add({kind:'emoji',ch:pick(['🐱','🐾','⭐','✨']),x:rnd(0,innerWidth),y:rnd(-300,-20),vx:rnd(-1,1),vy:rnd(1.5,3.5),g:.03,rot:rnd(-.5,.5),vr:rnd(-.05,.05),size:rnd(26,40),max:300});
  },
  fishrain(){for(let i=0;i<60;i++)setTimeout(()=>add({kind:'emoji',ch:pick(['🐟','🐠','🍣']),x:rnd(0,innerWidth),y:-40,vx:rnd(-1,1),vy:rnd(2,5),g:.03,rot:rnd(-.6,.6),vr:rnd(-.06,.06),size:rnd(28,46),max:320}),i*35)},
  fireworks(){for(let b=0;b<7;b++)setTimeout(()=>{const x=rnd(innerWidth*.15,innerWidth*.85),y=rnd(innerHeight*.12,innerHeight*.5),c=pick(COLORS);sfx.boom();for(let i=0;i<60;i++){const a=i/60*6.28,s=rnd(3,8);add({kind:'spark',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:.07,drag:.965,size:rnd(2.5,4.5),max:rnd(60,95),color:c})}},b*330)},
  pawfountain(){for(let i=0;i<100;i++)setTimeout(()=>add({kind:'emoji',ch:pick(['🐾','🐟','⭐','🐾','✨']),x:innerWidth/2,y:innerHeight+10,vx:rnd(-7,7),vy:rnd(-22,-12),g:.34,size:rnd(24,42),max:200}),i*18)},
  grand(){FX.fireworks();setTimeout(FX.pawfountain,500)}
};
