/* 3D 小鱼模型
   由单文件版原样移植；此文件内部为命令式 three.js 代码，对外类型见下方导出。 */
// @ts-nocheck
import * as THREE from 'three'
import {ell,arcMesh,CONE} from './common'
export function buildFish(color,mk){
  const g=new THREE.Group(),c=new THREE.Color(color),light=c.clone().lerp(new THREE.Color('#ffffff'),.55),dark=c.clone().multiplyScalar(.78);
  const M=mk(color),ML=mk('#'+light.getHexString()),MD=mk('#'+dark.getHexString());
  g.add(ell(.64,.42,.3,M));
  const bl=ell(.5,.2,.27,ML);bl.position.set(.05,-.17,.03);g.add(bl);
  const tail=new THREE.Group();tail.position.set(-.5,0,0);
  const tc=new THREE.Mesh(CONE,MD);tc.rotation.z=-Math.PI/2;tc.position.x=-.22;tc.scale.set(1.1,1,.4);tail.add(tc);
  g.add(tail);
  const df=new THREE.Mesh(CONE,MD);df.scale.set(.75,.75,.35);df.position.set(-.05,.43,0);df.rotation.z=-.25;g.add(df);
  for(const z of[-1,1]){const f=ell(.17,.09,.05,MD);f.position.set(.02,-.1,z*.3);f.rotation.set(0,0,-.5);g.add(f)}
  const eyeW=new THREE.MeshBasicMaterial({color:0xffffff}),eyeB=new THREE.MeshBasicMaterial({color:0x2a1c19});
  for(const z of[-1,1]){
    const e=ell(.12,.12,.06,eyeW);e.position.set(.38,.1,z*.24);e.rotation.y=z*.6;g.add(e);
    const p=ell(.07,.07,.04,eyeB);p.position.set(.41,.1,z*.28);p.rotation.y=z*.6;g.add(p);
    const h=ell(.025,.025,.02,eyeW);h.position.set(.42,.13,z*.305);g.add(h);
    const ch=ell(.09,.06,.03,mk('#e6a18a'));ch.material.transparent=true;ch.material.opacity=.5;ch.position.set(.3,-.08,z*.27);ch.rotation.y=z*.7;g.add(ch);
  }
  // 鱼鳞小弧线 / 小嘴
  const mouth=arcMesh(.05,.014,MD);mouth.rotation.z=Math.PI;mouth.position.set(.62,-.04,0);mouth.rotation.y=Math.PI/2;g.add(mouth);
  return{g,tail};
}
