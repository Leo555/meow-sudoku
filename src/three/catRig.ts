/* 3D 小猫模型
   由单文件版原样移植；此文件内部为命令式 three.js 代码，对外类型见下方导出。 */
// @ts-nocheck
import * as THREE from 'three'
import {mat,ell,arcMesh,shadowTex,easeOutCubic} from './common'
import type {RigLike} from './types'
const CATS=[
  {fur:'#d3c0a7',belly:'#e8dcc8',earOut:null,earIn:'#bb9a85',eye:null,arc:'#4a3a33',mouth:'#6a4a40',bow:'#7a8ea3',whisk:'#cdb9a4',bump:0},
  {fur:'#df8a32',belly:'#f3dcba',earOut:null,earIn:'#f0c9a6',eye:null,arc:'#4a3a33',mouth:'#6a4a40',bow:'#4f7a8a',whisk:'#fff5e8',stripe:'#c85f12',bump:0},
  {fur:'#4a4a56',belly:'#625f6e',earOut:null,earIn:'#8d8496',eye:'#f2c23c',arc:'#f5d878',mouth:'#cdb3a4',bow:'#d4a63e',whisk:'#d6d3de',bump:0},
  {fur:'#ddcbb2',belly:'#ebdfca',earOut:'#8b6b5a',earIn:'#5d4034',eye:'#69c4ff',arc:'#3a2a24',mouth:'#4a3028',bow:'#8fa68a',whisk:'#9a7a66',mask:'#ad8c77',tail:'#8b6b5a',paw:'#8b6b5a',bump:.02},
  {fur:'#aab5c6',belly:'#dfe4ea',earOut:null,earIn:'#b9aab0',eye:'#3fa874',arc:'#2f4a3a',mouth:'#6a4a40',bow:'#b5563f',whisk:'#ffffff',muzzle:'#e6eaf0',crown:true,bump:.02}
];
class CatRig{
  constructor(w){
    const C=this.C=CATS[w];this.w=w;
    const root=this.root=new THREE.Group(),cat=this.cat=new THREE.Group();root.add(cat);
    const sh=this.shadow=new THREE.Mesh(new THREE.CircleGeometry(1,32),new THREE.MeshBasicMaterial({map:shadowTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
    sh.rotation.x=-Math.PI/2;sh.position.y=-1.27;sh.scale.setScalar(1.55);sh.renderOrder=2;root.add(sh);

    const fur=mat(C.fur,.85),belly=mat(C.belly,.85),pawM=mat(C.paw||C.fur,.85),tailM=mat(C.tail||C.fur,.85);
    // ---- 身体
    const body=this.body=new THREE.Group();body.position.set(0,-.55,0);cat.add(body);
    body.add(ell(.78,.66,.68,fur));
    const bel=ell(.46,.44,.22,belly);bel.position.set(0,-.04,.5);body.add(bel);
    for(const s of[-1,1]){const f=ell(.25,.17,.33,pawM);f.position.set(s*.5,-.6,.2);body.add(f)}
    // 手臂（可举起）
    this.arms=[];
    for(const s of[-1,1]){
      const g=new THREE.Group();g.position.set(s*.64,.08,.32);
      const a=ell(.17,.32,.17,fur);a.position.set(0,-.3,.04);g.add(a);
      const p=ell(.2,.17,.2,pawM);p.position.set(0,-.56,.08);g.add(p);
      const bean=ell(.07,.05,.04,mat('#cfa395',.6));bean.position.set(0,-.55,.26);g.add(bean);
      body.add(g);this.arms.push(g);
    }
    // ---- 尾巴
    const tp=this.tail=new THREE.Group();tp.position.set(.5,-.95,-.4);cat.add(tp);
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(.38,-.02,-.2),new THREE.Vector3(.68,.28,-.2),new THREE.Vector3(.66,.75,-.08),new THREE.Vector3(.44,1.0,0)]);
    tp.add(new THREE.Mesh(new THREE.TubeGeometry(curve,24,.11,12,false),tailM));
    const tip=ell(.12,.12,.12,tailM);tip.position.set(.44,1.0,0);tp.add(tip);
    const tb=ell(.12,.12,.12,tailM);tb.position.set(0,0,0);tp.add(tb);
    if(C.stripe){for(let i=0;i<3;i++){const t=.45+i*.17,p=curve.getPoint(t),rg=new THREE.Mesh(new THREE.TorusGeometry(.115,.03,8,16),mat(C.stripe,.8));rg.position.copy(p);const tg=curve.getTangent(t);rg.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),tg);tp.add(rg)}}

    // ---- 头
    const head=this.head=new THREE.Group();head.position.set(0,.55,0);cat.add(head);
    head.add(ell(1.1,.92,.95,fur));
    const bump=C.bump;
    if(C.mask){const m=ell(.5,.33,.24,mat(C.mask,.9));m.position.set(0,-.3,.72);head.add(m)}
    if(C.muzzle){const m=ell(.5,.33,.24,mat(C.muzzle,.9));m.position.set(0,-.3,.72);head.add(m)}
    // 耳朵
    const earGeo=new THREE.LatheGeometry([[0,.62],[.07,.58],[.22,.36],[.35,.06],[.4,-.12],[0,-.12]].map(p=>new THREE.Vector2(p[0],p[1])),24);
    this.ears=[];
    for(const s of[-1,1]){
      const g=new THREE.Group();g.position.set(s*.7,.8,-.02);
      const o=new THREE.Mesh(earGeo,mat(C.earOut||C.fur,.85));o.scale.set(1,1,.55);g.add(o);
      const i=new THREE.Mesh(earGeo,mat(C.earIn,.7));i.scale.set(.62,.7,.42);i.position.set(0,.02,.12);g.add(i);
      g.rotation.z=-s*.38;g.rotation.x=.12;head.add(g);this.ears.push(g);
    }
    // 眼睛（睁开）
    this.eyes=[];const eyeDark=mat('#2a1c19',.12),hiM=new THREE.MeshBasicMaterial({color:0xffffff});
    for(const s of[-1,1]){
      const g=new THREE.Group();
      if(!C.eye){g.add(ell(.155,.2,.1,eyeDark))}
      else{g.add(ell(.2,.25,.1,mat(C.eye,.15)));const pu=ell(.065,.15,.05,eyeDark);pu.position.z=.06;g.add(pu)}
      const h1=ell(.055,.055,.03,hiM);h1.position.set(.055,.075,.088);g.add(h1);
      const h2=ell(.028,.028,.02,hiM);h2.position.set(-.05,-.07,.092);g.add(h2);
      g.position.set(s*.43,-.04,.8);g.rotation.y=s*.4;head.add(g);this.eyes.push(g);
    }
    // 弯弯笑眼 ∩ 和睡觉眼 ∪
    const arcM=mat(C.arc,.5,{emissive:C.arc,emissiveIntensity:.25});
    this.happyEyes=new THREE.Group();this.sleepEyes=new THREE.Group();
    for(const s of[-1,1]){
      const a=arcMesh(.14,.034,arcM);a.position.set(s*.43,-.06,.84);a.rotation.y=s*.4;this.happyEyes.add(a);
      const b=arcMesh(.14,.034,arcM);b.rotation.z=Math.PI;b.position.set(s*.43,.0,.84);b.rotation.y=s*.4;this.sleepEyes.add(b);
    }
    head.add(this.happyEyes,this.sleepEyes);
    // 眼泪
    this.tears=[];const tearM=mat('#7fd0ff',.1,{transparent:true,opacity:.9});
    for(const s of[-1,1])for(let k=0;k<2;k++){const t=ell(.05,.075,.05,tearM);t.userData={s,k};head.add(t);this.tears.push(t)}
    // 腮红
    const chM=mat('#e6a18a',.9,{transparent:true,opacity:.38});
    for(const s of[-1,1]){const c=ell(.17,.1,.05,chM);c.position.set(s*.72,-.24,.62);c.rotation.y=s*.85;head.add(c)}
    // 鼻子
    const nose=ell(.08,.058,.05,mat('#b8746a',.5));nose.position.set(0,-.19,.935+bump);head.add(nose);
    // 嘴
    const mM=mat(C.mouth,.6);
    this.mouthN=new THREE.Group();this.mouthH=new THREE.Group();this.mouthS=new THREE.Group();
    for(const s of[-1,1]){const a=arcMesh(.062,.016,mM);a.rotation.z=Math.PI;a.position.set(s*.062,-.27,0);this.mouthN.add(a)}
    this.mouthN.position.set(0,0,.9+bump);this.mouthN.rotation.x=.3;
    const open=ell(.1,.085,.035,mat('#a8473f',.5));const tg=ell(.055,.035,.02,mat('#d98a7e',.5));tg.position.set(0,-.04,.02);open.add(tg);
    this.mouthH.add(open);this.mouthH.position.set(0,-.34,.88+bump);this.mouthH.rotation.x=.3;
    const sa=arcMesh(.075,.017,mM);sa.position.set(0,-.4,0);this.mouthS.add(sa);this.mouthS.position.set(0,0,.88+bump);this.mouthS.rotation.x=.3;
    head.add(this.mouthN,this.mouthH,this.mouthS);
    // 胡须
    const wM=mat(C.whisk,.6);const wg=new THREE.CylinderGeometry(.011,.007,.62,6);wg.translate(0,.31,0);
    for(const s of[-1,1])for(let i=0;i<3;i++){
      const g=new THREE.Group();g.position.set(s*.72,-.2,.6);g.rotation.y=-s*.35;
      const m=new THREE.Mesh(wg,wM);m.rotation.z=(s>0?-Math.PI/2:Math.PI/2)-s*(i-1)*.2;g.add(m);head.add(g);
    }
    // 额头条纹
    if(C.stripe){const sm=mat(C.stripe,.85);[[0,.7,.6,0,.16],[-.2,.66,.57,.3,.12],[.2,.66,.57,-.3,.12]].forEach(([x,y,z,rz,h])=>{const o=ell(.045,h,.03,sm);o.position.set(x,y,z);o.rotation.set(-.9,0,rz);head.add(o)})}
    // 蝴蝶结
    const bM=mat(C.bow,.5);const bow=new THREE.Group();
    for(const s of[-1,1]){const l=ell(.2,.12,.07,bM);l.position.x=s*.15;l.rotation.z=s*.45;bow.add(l)}
    bow.add(ell(.08,.08,.08,bM));bow.position.set(-.5,.82,.42);bow.rotation.set(-.4,.25,.25);head.add(bow);
    // 皇冠
    if(C.crown){
      const gM=mat('#ffd43b',.3,{metalness:.35,emissive:'#7a5200',emissiveIntensity:.35});const cr=new THREE.Group();
      const base=new THREE.Mesh(new THREE.CylinderGeometry(.36,.4,.22,20),gM);cr.add(base);
      for(let i=0;i<5;i++){const a=i/5*Math.PI*2,sp=new THREE.Mesh(new THREE.ConeGeometry(.1,.3,10),gM);sp.position.set(Math.cos(a)*.3,.26,Math.sin(a)*.3);cr.add(sp);const bl=ell(.05,.05,.05,gM);bl.position.set(Math.cos(a)*.3,.43,Math.sin(a)*.3);cr.add(bl)}
      const gem=ell(.07,.07,.05,mat('#3fa3a5',.2,{emissive:'#1f7f81',emissiveIntensity:.4}));gem.position.set(0,0,.4);cr.add(gem);
      cr.position.set(0,.98,.02);cr.rotation.set(.12,0,-.1);head.add(cr);
    }
    // ---- 状态
    this.mood='normal';this.base='normal';this.moodT=0;this.look={x:0,y:0};this.lookT={x:0,y:0};
    this.hops=[];this.yaw=0;this.extraYaw=0;this.blink=0;this.nextBlink=1+Math.random()*3;this.armBoost=0;
  }
  setMood(m,dur=0){this.mood=m;this.moodT=dur;if(!dur)this.base=m}
  hop(h=.5,dur=.55,spin=0){this.hops.push({t:0,h,dur,spin})}
  update(t,dt){
    if(this.moodT>0){this.moodT-=dt;if(this.moodT<=0)this.mood=this.base}
    const m=this.mood,dance=m==='dance',happy=m==='happy'||dance,sad=m==='sad',sleep=m==='sleep';
    const k=Math.min(1,dt*7);this.look.x+=(this.lookT.x-this.look.x)*k;this.look.y+=(this.lookT.y-this.look.y)*k;
    // 表情可见性
    const open=!(happy||sleep);
    this.eyes.forEach(e=>e.visible=open);this.happyEyes.visible=happy;this.sleepEyes.visible=sleep;
    this.mouthN.visible=!(happy||sad);this.mouthH.visible=happy;this.mouthS.visible=sad;
    // 眨眼
    if(t>this.nextBlink&&this.blink<=0){this.blink=.001;this.nextBlink=t+2.5+Math.random()*3}
    let bs=1;if(this.blink>0){this.blink+=dt;const p=this.blink/.16;bs=1-.92*Math.sin(Math.min(1,p)*Math.PI);if(p>=1)this.blink=0}
    this.eyes.forEach(e=>e.scale.y=bs);
    // 跳跃 / 挤压
    let oy=0,sy=1,spin=0;
    this.hops=this.hops.filter(j=>{j.t+=dt;const p=Math.min(1,j.t/j.dur),a=4*p*(1-p);oy+=j.h*a;let s=1+.12*a;if(p<.12)s-=.14*Math.sin(p/.12*Math.PI);if(p>.86)s-=.18*Math.sin((p-.86)/.14*Math.PI);sy*=s;spin+=j.spin*easeOutCubic(p)*Math.PI*2;return p<1});
    const br=Math.sin(t*2.2+this.w)*.018;
    if(dance){oy+=Math.abs(Math.sin(t*6.5))*.34;sy*=1+Math.sin(t*13)*.03}
    else if(happy&&!this.hops.length){oy+=Math.abs(Math.sin(t*5))*.1}
    if(sad)sy*=.97;
    const sx=1/Math.sqrt(sy);
    this.cat.scale.set(sx,sy+br,sx);this.cat.position.y=oy+1.31*(sy-1);
    this.cat.rotation.y=this.yaw+spin+this.extraYaw+(dance?Math.sin(t*3.2)*.55:Math.sin(t*.8)*.03);
    this.cat.rotation.z=sleep?.08:(dance?Math.sin(t*6.5)*.06:0);
    const sc=1.55-oy*.22;this.shadow.scale.setScalar(Math.max(.6,sc));this.shadow.material.opacity=Math.max(.3,1-oy*.4);
    // 头
    let hx=-this.look.y*.32,hy=this.look.x*.55,hz=Math.sin(t*1.3)*.04;
    if(sleep){hx=.38;hy=0;hz=.14}if(sad){hx=.28;hy=this.look.x*.2}
    if(dance){hz=Math.sin(t*3.2)*.16;hx=-.05;hy=0}
    this.head.rotation.set(hx,hy,hz);
    // 耳朵
    this.ears.forEach((e,i)=>{const s=i?1:-1;let z=-s*.38;if(sad||sleep)z=-s*.85;const tw=((t*.9+i*.5)%5)<.35?Math.sin(t*38)*.12:0;e.rotation.z+= (z+tw-e.rotation.z)*Math.min(1,dt*10)})
    // 尾巴
    const wag=happy?7:2.4,amp=sad?0:(happy?.5:.25);
    this.tail.rotation.z=sad?-.5:Math.sin(t*wag)*amp;this.tail.rotation.y=sad?0:Math.sin(t*wag*.7)*.25;
    // 手臂
    this.arms.forEach((a,i)=>{const s=i?1:-1;let ang=.16;if(dance)ang=1.8+Math.sin(t*9+i*Math.PI)*.8;else if(happy)ang=.9+Math.sin(t*9+i)*.25;else if(sleep)ang=.05;else ang=.16+Math.sin(t*2+i)*.04;ang+=this.armBoost;a.rotation.z=s*ang});
    // 眼泪
    this.tears.forEach(te=>{te.visible=sad;if(!sad)return;const {s,k}=te.userData,p=((t*1.1+k*.5)%1);te.position.set(s*.46,-.18-p*.45,.78);te.scale.setScalar(1-p*.6)});
  }
}
export const makeCatRig=(w:number):RigLike=>new CatRig(w)
export {CatRig}
