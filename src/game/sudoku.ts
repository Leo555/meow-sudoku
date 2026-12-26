import {WORLDS,PER,worldOf} from './worlds'

export const R:number[]=[],Cc:number[]=[],Bx:number[]=[];
for(let i=0;i<81;i++){R[i]=Math.floor(i/9);Cc[i]=i%9;Bx[i]=Math.floor(R[i]/3)*3+Math.floor(Cc[i]/3)}
const POP=new Uint8Array(512);for(let i=1;i<512;i++)POP[i]=POP[i>>1]+(i&1);
export function mulberry32(a:number){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle<T>(a:T[],rng:()=>number):T[]{for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function solve(g:number[],limit:number,rng?:()=>number){
  const grid=g.slice(),rows=Array(9).fill(0),cols=Array(9).fill(0),boxes=Array(9).fill(0);
  for(let i=0;i<81;i++)if(grid[i]){const b=1<<(grid[i]-1);rows[R[i]]|=b;cols[Cc[i]]|=b;boxes[Bx[i]]|=b}
  let count=0,sol:number[]|null=null;
  (function rec(){
    let best=-1,bm=0,bn=10;
    for(let i=0;i<81;i++){
      if(grid[i])continue;
      const m=~(rows[R[i]]|cols[Cc[i]]|boxes[Bx[i]])&511,n=POP[m];
      if(n<bn){bn=n;best=i;bm=m;if(n<=1)break}
    }
    if(best<0){count++;if(!sol)sol=grid.slice();return}
    if(bn===0)return;
    const ds:number[]=[];for(let d=0;d<9;d++)if(bm>>d&1)ds.push(d);
    if(rng)shuffle(ds,rng);
    for(const d of ds){
      const b=1<<d;grid[best]=d+1;rows[R[best]]|=b;cols[Cc[best]]|=b;boxes[Bx[best]]|=b;
      rec();
      grid[best]=0;rows[R[best]]&=~b;cols[Cc[best]]&=~b;boxes[Bx[best]]&=~b;
      if(count>=limit)return;
    }
  })();
  return{count,sol};
}
export function genPuzzle(level:number){
  const w=worldOf(level),i=level%PER,[lo,hi]=WORLDS[w].blanks;
  const target=Math.round(lo+(hi-lo)*i/(PER-1));
  const rng=mulberry32(20261226+level*7919);
  const sol=solve(Array(81).fill(0),1,rng).sol!;
  const puz=sol.slice();
  let removed=0;
  for(const i of shuffle([...Array(81).keys()],rng)){
    if(removed>=target)break;
    const v=puz[i];puz[i]=0;
    if(solve(puz,2).count!==1)puz[i]=v;else removed++;
  }
  return{puz,sol,blanks:removed};
}
