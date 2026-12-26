/* 3D 通关舞台：全屏 three.js 特效
   由单文件版原样移植；此文件内部为命令式 three.js 代码，对外类型见下方导出。 */
// @ts-nocheck
import * as THREE from 'three'
import {THREEOK,clamp,easeOutCubic} from './common'
import {makeCatRig} from './catRig'
import {buildFish} from './fishModel'
import {sfx} from '../audio/sfx'
import {COLORS,rnd,pick} from '../fx/particles'
export const Stage={
  ok:false,inited:false,items:[],pending:0,running:false,rig:null,clock:0,
  init(){
    if(this.inited)return this.ok;this.inited=true;
    if(!THREEOK)return false;
    try{
      const cv=document.createElement('canvas');cv.id='stage3d';document.body.appendChild(cv);
      const r=this.r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});r.setClearColor(0x000000,0);
      this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(40,1,.1,100);this.cam.position.set(0,0,16);
      this.scene.add(new THREE.AmbientLight(0xffffff,.75));
      const d=new THREE.DirectionalLight(0xffffff,.9);d.position.set(3,6,9);this.scene.add(d);
      const d2=new THREE.DirectionalLight(0xffc6dc,.4);d2.position.set(-5,2,-3);this.scene.add(d2);
      this.mats={};this.geo={};this.buildGeo();
      this.resize();addEventListener('resize',()=>this.resize());this.ok=true;
    }catch{this.ok=false}
    return this.ok;
  },
  resize(){const w=innerWidth,h=innerHeight;this.r.setPixelRatio(Math.min(devicePixelRatio||1,2));this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();this.H=2*16*Math.tan(THREE.MathUtils.degToRad(20));this.W=this.H*this.cam.aspect;this.k=clamp(this.W/12,.5,1);this.dens=clamp(this.W/15,.4,1)},
  m(c){return this.mats[c]||(this.mats[c]=new THREE.MeshStandardMaterial({color:c,roughness:.4,emissive:c,emissiveIntensity:.3}))},
  mf(c){const k='f'+c;return this.mats[k]||(this.mats[k]=new THREE.MeshStandardMaterial({color:c,roughness:.5,emissive:c,emissiveIntensity:.06}))},
  mb(c){const k='b'+c;return this.mats[k]||(this.mats[k]=new THREE.MeshBasicMaterial({color:c,transparent:true}))},
  buildGeo(){
    const g=this.geo,ex={depth:.18,bevelEnabled:true,bevelThickness:.07,bevelSize:.07,bevelSegments:3};
    const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.26:.58,a=Math.PI/2+i*Math.PI/5,x=Math.cos(a)*r,y=Math.sin(a)*r;if(i)s.lineTo(x,y);else s.moveTo(x,y)}s.closePath();
    g.star=new THREE.ExtrudeGeometry(s,ex);g.star.center();
    const h=new THREE.Shape();h.moveTo(0,-.5);h.bezierCurveTo(-.15,-.3,-.6,-.05,-.6,.25);h.bezierCurveTo(-.6,.6,-.12,.68,0,.34);h.bezierCurveTo(.12,.68,.6,.6,.6,.25);h.bezierCurveTo(.6,-.05,.15,-.3,0,-.5);
    g.heart=new THREE.ExtrudeGeometry(h,Object.assign({},ex,{depth:.22}));g.heart.center();
    g.box=new THREE.BoxGeometry(.32,.2,.03);
    g.spark=new THREE.SphereGeometry(.07,8,8);
    g.cone=new THREE.ConeGeometry(.22,.4,10);
    g.disc=new THREE.SphereGeometry(1,16,12);
  },
  make(kind,color){
    const g=new THREE.Group(),G=this.geo;
    if(kind==='star'){g.add(new THREE.Mesh(G.star,this.m(color||pick(['#f2c14e','#f7d77a','#e8a93a','#fff0c2'])) ))}
    else if(kind==='heart'){g.add(new THREE.Mesh(G.heart,this.m(color||pick(['#e0715a','#e8a93a','#f2e2c4','#7fb3a8']))))}
    else if(kind==='box'){g.add(new THREE.Mesh(G.box,this.m(color||pick(COLORS))))}
    else if(kind==='spark'){g.add(new THREE.Mesh(G.spark,this.mb(color||pick(COLORS))))}
    else if(kind==='fish'){
      const c=color||pick(['#e0944a','#5f8fb4','#d0614a','#8794a3','#e0a93a','#5fa597']);
      g.add(buildFish(c,col=>this.mf(col)).g);g.scale.setScalar(1.15);
    }
    else if(kind==='paw'){
      const c=color||pick(['#e8c9a8','#c9a27c','#f2e2c4']),pm=this.m(c);
      const p=new THREE.Mesh(G.disc,pm);p.scale.set(.32,.26,.12);p.position.y=-.1;g.add(p);
      [[-.3,.2],[-.11,.34],[.11,.34],[.3,.2]].forEach(([x,y])=>{const t=new THREE.Mesh(G.disc,pm);t.scale.set(.1,.13,.1);t.position.set(x,y,0);g.add(t)});
    }
    else if(kind==='crown'){
      const gm=this.m('#ffd43b');
      const b=new THREE.Mesh(new THREE.CylinderGeometry(.36,.4,.24,16),gm);g.add(b);
      for(let i=0;i<5;i++){const a=i/5*Math.PI*2,sp=new THREE.Mesh(G.cone,gm);sp.scale.set(.5,.8,.5);sp.position.set(Math.cos(a)*.3,.26,Math.sin(a)*.3);g.add(sp)}
      g.scale.setScalar(1.1);
    }
    return g;
  },
  spawn(kind,pos,vel,o={}){
    const obj=this.make(kind,o.color);obj.position.copy(pos);
    const s=(o.s||1)*this.k;obj.scale.multiplyScalar(s);obj.rotation.set(rnd(0,6),rnd(0,6),rnd(0,6));
    this.scene.add(obj);
    this.items.push({o:obj,vel:vel.clone(),g:o.g??1.2,drag:o.drag??.1,spin:new THREE.Vector3(rnd(-3,3),rnd(-3,3),rnd(-3,3)).multiplyScalar(o.spin??1),age:0,life:o.life||0,s0:obj.scale.x});
    if(this.items.length>420){const it=this.items.shift();this.scene.remove(it.o)}
  },
  later(ms,fn){this.pending++;setTimeout(()=>{this.pending--;if(this.ok)fn()},ms);this.kick()},
  V(x,y,z=0){return new THREE.Vector3(x,y,z)},
  rain(kind,n,dur,o={}){n=Math.round(n*this.dens);for(let i=0;i<n;i++)this.later(rnd(0,dur),()=>this.spawn(kind,this.V(rnd(-this.W/2,this.W/2),this.H/2+1.2,rnd(-3,3)),this.V(rnd(-.6,.6),-rnd(1.5,3.2),0),Object.assign({g:.6,s:rnd(.8,1.3)},o)))},
  cannon(side,n,delay){n=Math.round(n*this.dens*.7);for(let i=0;i<n;i++)this.later(delay+i*12,()=>this.spawn(pick(['box','box','box','star','heart']),this.V(side*this.W/2,-this.H/2,rnd(-1,2)),this.V(-side*rnd(3,9),rnd(9,15),rnd(-1,2)),{g:9,drag:.25,s:rnd(.7,1.3),spin:2}))},
  fountain(n,dur,kinds){n=Math.round(n*this.dens*.7);for(let i=0;i<n;i++)this.later(rnd(0,dur),()=>this.spawn(pick(kinds),this.V(rnd(-.5,.5),-this.H/2,rnd(-1,2)),this.V(rnd(-4.5,4.5),rnd(11,16),rnd(-1,2)),{g:9,drag:.12,s:rnd(.8,1.3)}))},
  firework(x,y,c1,c2){
    sfx.boom();
    for(let i=0,N=Math.round(80*Math.max(.6,this.dens));i<N;i++){const a=rnd(0,Math.PI*2),b=Math.acos(rnd(-1,1)),sp=rnd(2.5,6.5);
      this.spawn('spark',this.V(x,y,0),this.V(Math.sin(b)*Math.cos(a)*sp,Math.sin(b)*Math.sin(a)*sp,Math.cos(b)*sp),{color:i%2?c1:c2,g:2.2,drag:1.1,life:rnd(1.1,1.8),s:rnd(.8,1.8),spin:0})}
    for(let i=0;i<4;i++)this.spawn('star',this.V(x,y,0),this.V(rnd(-3,3),rnd(-1,4),rnd(-1,3)),{g:3,life:1.6,s:.5,drag:.6})
  },
  play(w,{last=false,all=false}={}){
    if(!this.init())return false;
    this.clear();this.kick();
    this.rig=makeCatRig(w);this.catS=1.4*clamp(this.W/8,.72,1);this.rig.root.scale.setScalar(this.catS);this.rig.root.position.y=-9;this.scene.add(this.rig.root);
    this.rig.setMood('happy');this.clock=0;this.catDone=false;
    this.later(150,()=>sfx.whoosh());
    const t0=700;
    const fxs={
      0:()=>{this.cannon(1,45,t0);this.cannon(-1,45,t0);this.rain('box',90,2800,{s:1});this.rain('star',16,2800);this.rain('heart',14,2800)},
      1:()=>{this.rain('fish',55,3200);this.rain('star',14,2800);this.cannon(1,20,t0);this.cannon(-1,20,t0)},
      2:()=>{for(let b=0;b<8;b++)this.later(t0+b*330,()=>this.firework(rnd(-this.W*.38,this.W*.38),rnd(-this.H*.05,this.H*.38),pick(COLORS),pick(COLORS)));this.rain('star',12,2600);this.rain('paw',10,2600)},
      3:()=>{this.fountain(120,2200,['heart','paw','star','heart']);this.rain('heart',12,2600)},
      4:()=>{for(let b=0;b<6;b++)this.later(t0+b*330,()=>this.firework(rnd(-this.W*.38,this.W*.38),rnd(-this.H*.05,this.H*.38),pick(COLORS),pick(COLORS)));this.fountain(110,2000,['star','heart','paw','crown']);this.rain('crown',16,3200);this.rain('fish',20,3200);this.cannon(1,40,t0);this.cannon(-1,40,t0)}
    };
    fxs[w]();
    if(last||all){this.later(t0+400,()=>this.fountain(80,1800,['star','heart','star']))}
    return true;
  },
  clear(){this.items.forEach(it=>this.scene.remove(it.o));this.items=[];if(this.rig){this.scene.remove(this.rig.root);this.rig=null}},
  kick(){if(this.ok&&!this.running){this.running=true}},
  step(dt,t){
    this.clock+=dt;const T=this.clock;
    if(this.rig){
      const rg=this.rig;
      if(T<.8){const p=T/.8,e=easeOutCubic(p);rg.root.position.y=-9+9.0*e;rg.extraYaw=(1-e)*Math.PI*-4;rg.setMood('happy')}
      else if(T<1.55){rg.root.position.y=0;rg.extraYaw=0;if(rg.mood!=='dance')rg.setMood('dance')}
      else if(T<1.95){const q=(T-1.55)/.4;rg.root.position.y=10*q*q;rg.extraYaw=q*Math.PI*4;rg.root.scale.setScalar(this.catS*(1-q*.6))}
      else{this.scene.remove(rg.root);this.rig=null}
      if(this.rig)rg.update(t,dt);
    }
    for(let i=this.items.length-1;i>=0;i--){
      const it=this.items[i];it.age+=dt;
      it.vel.y-=it.g*dt;it.vel.multiplyScalar(Math.max(0,1-it.drag*dt));it.o.position.addScaledVector(it.vel,dt);
      it.o.rotation.x+=it.spin.x*dt;it.o.rotation.y+=it.spin.y*dt;it.o.rotation.z+=it.spin.z*dt;
      let dead=false;
      if(it.life){const k=1-it.age/it.life;if(k<=0)dead=true;else it.o.scale.setScalar(it.s0*Math.min(1,k*3))}
      else if(it.o.position.y<-this.H/2-2)dead=true;
      if(dead){this.scene.remove(it.o);this.items.splice(i,1)}
    }
    this.r.render(this.scene,this.cam);
    if(!this.items.length&&!this.rig&&this.pending<=0){this.running=false;this.r.clear()}
  }
};
