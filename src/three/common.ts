/* three 公共工具
   由单文件版原样移植；此文件内部为命令式 three.js 代码，对外类型见下方导出。 */
// @ts-nocheck
import * as THREE from 'three'
export const THREEOK=(()=>{try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch{return false}})();
export const SPH=THREE.SphereGeometry?new THREE.SphereGeometry(1,32,24):null;
export const mat=(c,r=.8,x={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:0},x));
export function ell(sx,sy,sz,m){const o=new THREE.Mesh(SPH,m);o.scale.set(sx,sy,sz);return o}
export function arcMesh(r,tube,m){return new THREE.Mesh(new THREE.TorusGeometry(r,tube,8,22,Math.PI),m)}
export let _shadowTex=null;
export function shadowTex(){if(_shadowTex)return _shadowTex;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(90,50,40,.38)');g.addColorStop(1,'rgba(90,50,40,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return _shadowTex=new THREE.CanvasTexture(c)}
export function addLights(sc){
  sc.add(new THREE.HemisphereLight(0xffffff,0xd9cdbd,.72));
  const d=new THREE.DirectionalLight(0xfff4e6,.5);d.position.set(2.5,4,5);sc.add(d);
  const r=new THREE.DirectionalLight(0xdfe6f0,.35);r.position.set(-4,2,-3);sc.add(r);
}
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const easeOutCubic=p=>1-Math.pow(1-p,3);
export const CONE=THREE.ConeGeometry?new THREE.ConeGeometry(.3,.5,12):null;
