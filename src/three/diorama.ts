/* 3D 微缩小岛
   由单文件版原样移植；此文件内部为命令式 three.js 代码，对外类型见下方导出。 */
// @ts-nocheck
import * as THREE from 'three'
import {SPH} from './common'
import {mulberry32} from '../game/sudoku'
import type {Diorama} from './types'
const _dm={};
const dmat=(c,r=.85,x)=>{const k=c+'|'+r+'|'+(x?JSON.stringify(x):'');return _dm[k]||(_dm[k]=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:0},x||{})))};
const BX=(w,h,d,c,x)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),dmat(c,.8,x));
const CY=(rt,rb,h,c,seg=28,x)=>new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),dmat(c,.85,x));
const CN=(r,h,c,seg=24)=>new THREE.Mesh(new THREE.ConeGeometry(r,h,seg),dmat(c,.85));
const SP=(r,c,sx=1,sy=1,sz=1,x)=>{const m=new THREE.Mesh(SPH,dmat(c,.85,x));m.scale.set(r*sx,r*sy,r*sz);return m};
const at=(o,x,y,z,p)=>{o.position.set(x,y,z);if(p)p.add(o);return o};
const GLOW={emissive:'#ffcf5a',emissiveIntensity:.9};

function island(p,r,x=0,y=0,z=0,depth=.9,seed=1,flowers=true){
  const g=new THREE.Group();g.position.set(x,y,z);p.add(g);
  at(CY(r,r*.97,.3,'#a8de92',56),0,-.15,0,g);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(r*.985,.07,10,72),dmat('#bde9a8',.9));lip.rotation.x=Math.PI/2;lip.position.y=-.02;g.add(lip);
  at(CY(r*.975,r*.62,depth,'#cb9d6c',56),0,-.3-depth/2,0,g);
  at(CY(r*.98,r*.975,.14,'#e3d9c4',56),0,-.34,0,g);
  const rg=mulberry32(seed*97+3),cols=['#ffffff','#ffd86b','#f4a9ba','#9ec9f0'];
  if(flowers)for(let i=0;i<10;i++){
    const a=rg()*6.283,rad=r*(.74+rg()*.16),x1=Math.cos(a)*rad,z1=Math.sin(a)*rad;
    if(i%3===2){at(CN(.07,.2,'#7fc46f',8),x1,.1,z1,g)}
    else{at(CY(.012,.012,.2,'#6fb465',5),x1,.1,z1,g);at(SP(.07,cols[i%4]),x1,.22,z1,g);at(SP(.03,'#ffd86b'),x1,.26,z1,g)}
  }
  return g;
}
function tree(p,x,z,s=1,blossom=false,y=0){
  const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);p.add(g);
  at(CY(.1,.16,.8,'#a9794f',10),0,.4,0,g);
  const c=blossom?['#f9d0da','#f5bccb','#fbe0e6']:['#7fc87a','#6fba6d','#8fd488'];
  at(SP(.62,c[0]),0,1.15,0,g);at(SP(.45,c[1]),-.4,.95,.1,g);at(SP(.45,c[2]),.38,.98,-.05,g);at(SP(.38,c[1]),.05,1.55,.05,g);
  return g;
}
function pond(p,x,z,r=.9,y=0){
  const g=new THREE.Group();g.position.set(x,y,z);p.add(g);
  at(CY(r*1.08,r*1.08,.05,'#d8d0c0',32),0,.005,0,g);
  at(CY(r,r,.05,'#8fd3f0',32,{emissive:'#5fb7e0',emissiveIntensity:.25}),0,.04,0,g);
  const rg=mulberry32(Math.round(x*10+z*7)+9);
  for(let i=0;i<7;i++){const a=i/7*6.283+rg()*.3;at(SP(.1+rg()*.05,'#cfc7b6',1,.7,1),Math.cos(a)*r*1.07,.06,Math.sin(a)*r*1.07,g)}
  at(CY(.14,.14,.02,'#79c27a',14),r*.25,.075,r*.2,g);at(SP(.05,'#ffffff'),r*.25,.1,r*.2,g);
  return g;
}
function lamp(p,x,z,y=0){
  const g=new THREE.Group();g.position.set(x,y,z);p.add(g);
  at(CY(.05,.07,1.7,'#6b5a48',10),0,.85,0,g);
  at(BX(.3,.34,.3,'#ffe08a',GLOW),0,1.82,0,g);at(CN(.26,.2,'#5b4a3a',4),0,2.1,0,g).rotation.y=Math.PI/4;
  at(CY(.12,.14,.1,'#5b4a3a',10),0,.05,0,g);
  const l=new THREE.PointLight(0xffd27a,.6,3.2);l.position.set(0,1.82,.2);g.add(l);
  return g;
}
function gazebo(p,x,z,y=0){
  const g=new THREE.Group();g.position.set(x,y,z);p.add(g);
  at(BX(1.5,.12,1.2,'#e8cfa0'),0,.06,0,g);
  for(const sx of[-1,1])for(const sz of[-1,1])at(CY(.05,.05,1.1,'#b98a55',8),sx*.66,.68,sz*.52,g);
  const r=at(CN(1.12,.62,'#c98a52',4),0,1.55,0,g);r.rotation.y=Math.PI/4;r.scale.set(1.1,1,.9);
  at(BX(1.5,.08,.08,'#a9794f'),0,1.18,.56,g);at(SP(.1,'#ffd86b',1,1.2,1,GLOW),0,.95,.2,g);
  return g;
}
function bunny(p,x,z,s=1){
  const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);p.add(g);
  at(SP(.22,'#fffaf2',1,.9,1.1),0,.2,0,g);at(SP(.17,'#fffaf2'),0,.45,.12,g);
  for(const sx of[-1,1]){const e=at(SP(.05,'#fffaf2',1,3.2,.7),sx*.07,.72,.1,g);e.rotation.z=-sx*.15;at(SP(.025,'#f2c0c8',1,2.6,.5),sx*.07,.72,.13,g)}
  at(SP(.02,'#3a2a24'),-.06,.48,.27,g);at(SP(.02,'#3a2a24'),.06,.48,.27,g);at(SP(.035,'#f2a0a8'),0,.43,.285,g);at(SP(.07,'#fffaf2'),0,.18,-.22,g);
  return g;
}
function fence(p,x,z,n,ry=0,y=0){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;p.add(g);
  for(let i=0;i<n;i++)at(BX(.1,.5,.06,'#c9975f'),i*.28,.25,0,g);
  at(BX(n*.28,.06,.05,'#b98a55'),(n-1)*.14,.38,0,g);at(BX(n*.28,.06,.05,'#b98a55'),(n-1)*.14,.18,0,g);
  return g;
}
function cloud(p,x,y,z,s=1){
  const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);p.add(g);
  const m={emissive:'#ffffff',emissiveIntensity:.35};
  at(SP(.5,'#ffffff',1.3,.8,.8,m),0,0,0,g);at(SP(.38,'#ffffff',1,.9,.8,m),-.55,-.05,0,g);at(SP(.4,'#ffffff',1,.9,.8,m),.55,-.05,0,g);at(SP(.3,'#ffffff',1,.9,.8,m),.15,.28,0,g);
  g.userData={x0:x,sp:.15+Math.random()*.15,ph:Math.random()*6};
  return g;
}
function house(p,x,z,s=1,roof='#6ea3da',y=0){
  const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);p.add(g);
  at(BX(1.5,1.05,1.25,'#fff1d2'),0,.52,0,g);
  const r=at(CN(1.2,.85,roof,4),0,1.47,0,g);r.rotation.y=Math.PI/4;r.scale.set(1.12,1,.92);
  at(BX(.36,.62,.06,'#c98a52'),0,.31,.64,g);at(SP(.025,'#ffd86b'),.1,.3,.68,g);
  for(const sx of[-1,1])at(BX(.28,.28,.05,'#ffe58a',GLOW),sx*.46,.62,.64,g);
  at(BX(.22,.5,.22,'#d9b890'),.45,1.7,-.2,g);at(BX(.28,.06,.28,'#b99a72'),.45,1.97,-.2,g);
  return g;
}
function waterwheel(p,x,y,z,s=1){
  const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);p.add(g);
  const wheel=new THREE.Group();g.add(wheel);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.5,.06,8,24),dmat('#a9794f'));rim.rotation.y=Math.PI/2;wheel.add(rim);
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const sp=BX(.05,.95,.05,'#b98a55');sp.rotation.x=a;wheel.add(sp);const pd=BX(.22,.14,.04,'#c9975f');pd.position.set(0,Math.cos(a)*.5,Math.sin(a)*.5);pd.rotation.x=a;wheel.add(pd)}
  at(CY(.07,.07,.5,'#6b5a48',8),0,0,0,wheel).rotation.z=Math.PI/2;
  g.userData.wheel=wheel;return g;
}
function windmill(p,x,z,s=1,y=0){
  const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);p.add(g);
  at(CY(.34,.52,1.7,'#fff0d0',20),0,.85,0,g);at(CN(.46,.6,'#e8905a',20),0,1.98,0,g);
  at(BX(.2,.34,.05,'#c98a52'),0,.2,.5,g);at(BX(.18,.2,.05,'#ffe58a',GLOW),0,1.1,.4,g);
  const bl=new THREE.Group();bl.position.set(0,1.75,.52);g.add(bl);
  for(let i=0;i<4;i++){const a=i*Math.PI/2;const arm=new THREE.Group();arm.rotation.z=a;bl.add(arm);at(BX(.06,1.25,.04,'#a9794f'),0,.62,0,arm);at(BX(.26,.7,.03,'#fff6e0'),.15,.7,0,arm)}
  at(SP(.08,'#a9794f'),0,0,.02,bl);
  g.userData.blades=bl;return g;
}
function clocktower(p,x,z,s=1,y=0){
  const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);p.add(g);
  at(BX(.9,.8,.9,'#fff0d0'),0,.4,0,g);at(BX(.7,1.25,.7,'#f6e1b8'),0,1.42,0,g);at(BX(.82,.12,.82,'#c98a52'),0,2.08,0,g);
  const f=at(CY(.28,.28,.06,'#ffffff',24),0,1.7,.37,g);f.rotation.x=Math.PI/2;
  const hand=at(BX(.04,.2,.03,'#5b4636'),0,1.75,.41,g);hand.rotation.z=.5;at(BX(.04,.14,.03,'#5b4636'),.04,1.7,.41,g).rotation.z=-1.2;
  at(CN(.52,.8,'#d9694f',4),0,2.55,0,g).rotation.y=Math.PI/4;at(SP(.07,'#ffd43b',1,1,1,GLOW),0,3.0,0,g);
  for(const sx of[-1,1])at(BX(.2,.26,.04,'#ffe58a',GLOW),sx*.25,.5,.46,g);
  return g;
}
function cliffHut(p,x,y,z,s=1){const g=house(p,x,z,s,'#d98a68',y);return g}
function balloon(p,x,y,z,s=1){
  const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);p.add(g);
  at(SP(.5,'#f3a58f',1,1.15,1),0,.4,0,g);
  const st=new THREE.Mesh(new THREE.TorusGeometry(.5,.05,8,28),dmat('#fff4dc'));st.rotation.x=Math.PI/2;st.position.y=.4;st.scale.set(1,1,1.15);g.add(st);
  const st2=new THREE.Mesh(new THREE.TorusGeometry(.46,.05,8,28),dmat('#fff4dc'));st2.position.y=.4;st2.scale.set(1,1.15,1);g.add(st2);
  at(BX(.22,.16,.22,'#b98a55'),0,-.58,0,g);
  for(const sx of[-1,1])for(const sz of[-1,1]){const r=at(CY(.008,.008,.62,'#8a6a48',4),sx*.09,-.22,sz*.09,g);r.rotation.z=sx*.12;r.rotation.x=-sz*.12}
  g.userData.base=y;return g;
}
function ropeBridge(p,a,b,n=9){
  const g=new THREE.Group();p.add(g);
  const pt=t=>new THREE.Vector3(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t-Math.sin(Math.PI*t)*.28,a.z+(b.z-a.z)*t);
  for(let i=0;i<=n;i++){const t=i/n,q=pt(t);at(BX(.34,.06,.78,'#c9975f'),q.x,q.y,q.z,g)}
  for(const sz of[-1,1]){
    const pts=[];for(let i=0;i<=n;i++){const q=pt(i/n);pts.push(new THREE.Vector3(q.x,q.y+.5,q.z+sz*.38))}
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,.025,6,false),dmat('#8a6a48')));
    for(const i of[0,n]){const q=pt(i/n);at(CY(.04,.04,.55,'#a9794f',6),q.x,q.y+.27,q.z+sz*.38,g)}
    for(let i=1;i<n;i+=2){const q=pt(i/n);at(SP(.075,'#ffe08a',1,1.2,1,GLOW),q.x,q.y+.38,q.z+sz*.38,g)}
  }
  return g;
}
function waterfall(p,x,y,z,h,w=.55){
  const g=new THREE.Group();g.position.set(x,y,z);p.add(g);
  at(BX(w,h,.1,'#a9def6',{emissive:'#7cc8ec',emissiveIntensity:.35}),0,-h/2,0,g);
  const sp=[];for(let i=0;i<5;i++){const s=at(SP(.12,'#ffffff',1,.7,1,{emissive:'#ffffff',emissiveIntensity:.4}),(i-2)*.12,-h-.05,.1,g);sp.push(s)}
  g.userData.sp=sp;return g;
}

export function buildDiorama(w):Diorama{
  const g=new THREE.Group(),U={group:g,anim:[]};
  if(w===0){
    island(g,2.5,0,0,0,.95,1);
    lamp(g,1.45,-.6);
    for(let i=0;i<4;i++)at(CN(.08,.22,'#7fc46f',8),-1.6+i*.12,.11,-1.2+i*.05,g);
    at(SP(.2,'#cfc7b6',1.2,.8,1),-1.4,.12,-.9,g);at(SP(.13,'#cfc7b6',1.2,.8,1),-1.1,.08,-1.15,g);
    U.catPos=new THREE.Vector3(-.15,0,.55);U.catScale=.62;U.halfW=3.1;U.halfH=2.3;U.cy=.15;
  }else if(w===1){
    island(g,3.0,0,0,0,1,2);
    gazebo(g,-1.2,-.85);tree(g,1.9,-.9,1,false);pond(g,1.25,.85,.8);bunny(g,-1.3,-.05,1);
    cloud(g,-3,1.6,-1,.6);
    U.catPos=new THREE.Vector3(-.3,0,1.25);U.catScale=.55;U.halfW=3.5;U.halfH=2.35;U.cy=.15;
    U.anim.push((t)=>{g.children.forEach(c=>{if(c.userData.sp)c.position.x=c.userData.x0+Math.sin(t*c.userData.sp+c.userData.ph)*.5})});
  }else if(w===2){
    island(g,3.2,0,0,0,1.05,3);
    house(g,-.1,-1.1,1,'#6ea3da');const ww=waterwheel(g,1.25,.62,-1.1,1);U.ww=ww;
    pond(g,1.15,.45,.78);fence(g,-2.5,.3,6,-.5);tree(g,-2.1,-1.0,.95,false);
    for(let i=0;i<3;i++)at(SP(.14,['#f4a9ba','#ffd86b','#fff'][i]),-1.0+i*.22,.12,.9,g);
    cloud(g,-3,2.0,-1,.65);cloud(g,3.1,2.4,-.8,.5);
    U.catPos=new THREE.Vector3(-.55,0,1.15);U.catScale=.55;U.halfW=3.7;U.halfH=2.55;U.cy=.3;
    U.anim.push((t)=>{ww.userData.wheel.rotation.x=t*.9});
  }else if(w===3){
    island(g,1.9,-2.6,.55,-.2,2.0,4);island(g,2.1,2.3,0,.1,1.5,5);
    cliffHut(g,-2.7,.55,-.5,.85);tree(g,-1.7,-.3,.7,false,.55);
    house(g,2.6,-.5,.75,'#d98a68');tree(g,1.4,-.7,.65,true);
    ropeBridge(g,new THREE.Vector3(-.85,.7,0),new THREE.Vector3(.5,.1,.1));
    const wf=waterfall(g,-3.2,.5,1.4,2.4);U.wf=wf;
    cloud(g,-.2,2.7,-1,.55);cloud(g,3.7,2.0,-1.2,.45);
    U.catPos=new THREE.Vector3(1.4,0,1.0);U.catScale=.5;U.halfW=4.4;U.halfH=2.9;U.cy=.35;
    U.anim.push((t)=>{wf.userData.sp.forEach((s,i)=>{const k=.6+.4*Math.sin(t*4+i*1.3);s.scale.set(.12*k*1.4,.12*k*.9,.12*k)})});
  }else{
    island(g,3.7,0,0,0,1.15,6);
    clocktower(g,-.4,-1.75,1);windmill(g,2.1,-1.3,.9);
    house(g,-2.4,-.9,.7,'#6ea3da');tree(g,-2.9,.3,.8,true);tree(g,3.0,.4,.8,true);
    const track=new THREE.Mesh(new THREE.TorusGeometry(3.0,.05,6,80),dmat('#8b6b4a'));track.rotation.x=Math.PI/2;track.position.y=.04;g.add(track);
    const track2=new THREE.Mesh(new THREE.TorusGeometry(3.12,.05,6,80),dmat('#8b6b4a'));track2.rotation.x=Math.PI/2;track2.position.y=.04;g.add(track2);
    const cars=[];['#d9694f','#f2c14e','#7fb3a8','#6fa3d2'].forEach((c,i)=>{const m=BX(.42,.28,.26,c);m.position.y=.2;g.add(m);if(i===0)at(BX(.18,.16,.2,'#fff1d2'),-.06,.2,0,m);cars.push(m)});
    const bal=balloon(g,3.4,3.1,-1.0,.9);U.bal=bal;
    cloud(g,-3.4,2.6,-1,.55);cloud(g,0,3.4,-2,.5);
    U.windmill=g.children.find(c=>c.userData&&c.userData.blades);
    U.catPos=new THREE.Vector3(.1,0,.5);U.catScale=.52;U.halfW=4.4;U.halfH=3.5;U.cy=.7;
    U.anim.push((t)=>{
      g.children.forEach(c=>{if(c.userData&&c.userData.blades)c.userData.blades.rotation.z=-t*.8});
      cars.forEach((m,i)=>{const a=t*.45-i*.17;m.position.x=Math.cos(a)*3.06;m.position.z=Math.sin(a)*3.06;m.rotation.y=-a-Math.PI/2});
      bal.position.y=3.1+Math.sin(t*1.1)*.18;
    });
  }
  g.traverse(o=>{if(o.userData&&o.userData.x0!==undefined&&!o.userData.sp)return});
  U.update=(t)=>{
    U.anim.forEach(f=>f(t));
    g.children.forEach(c=>{if(c.userData&&c.userData.wheel)c.userData.wheel.rotation.x=t*.9;if(c.userData&&c.userData.sp&&c.userData.x0!==undefined)c.position.x=c.userData.x0+Math.sin(t*c.userData.sp+c.userData.ph)*.5});
  };
  return U;
}
