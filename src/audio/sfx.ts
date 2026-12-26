/* Web Audio 合成音效，无需音频文件
   由单文件版原样移植；此文件内部为命令式 three.js 代码，对外类型见下方导出。 */
// @ts-nocheck
export const audioOn={on:true}
export let ac=null;
export function AC(){if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(C)ac=new C()}if(ac&&ac.state==='suspended')ac.resume();return ac}
export const mf=m=>440*Math.pow(2,(m-69)/12);
export function tone(f,t,d,{type='sine',vol=.16,to=null,att=.01}={}){
  const a=AC();if(!a||!audioOn.on)return;
  const o=a.createOscillator(),g=a.createGain();
  o.type=type;o.frequency.setValueAtTime(f,a.currentTime+t);
  if(to)o.frequency.exponentialRampToValueAtTime(to,a.currentTime+t+d);
  g.gain.setValueAtTime(0.0001,a.currentTime+t);
  g.gain.exponentialRampToValueAtTime(vol,a.currentTime+t+att);
  g.gain.exponentialRampToValueAtTime(0.0001,a.currentTime+t+d);
  o.connect(g).connect(a.destination);o.start(a.currentTime+t);o.stop(a.currentTime+t+d+.05);
}
export function meow(t=0,p=1,sad=false){
  const a=AC();if(!a||!audioOn.on)return;
  const T=a.currentTime+t,dur=sad?.9:.55;
  const o=a.createOscillator(),f=a.createBiquadFilter(),g=a.createGain(),v=a.createOscillator(),vg=a.createGain();
  o.type='sawtooth';f.type='bandpass';f.Q.value=5;
  if(sad){o.frequency.setValueAtTime(620*p,T);o.frequency.exponentialRampToValueAtTime(300*p,T+dur);f.frequency.setValueAtTime(1800,T);f.frequency.exponentialRampToValueAtTime(600,T+dur)}
  else{o.frequency.setValueAtTime(430*p,T);o.frequency.exponentialRampToValueAtTime(900*p,T+.14);o.frequency.exponentialRampToValueAtTime(520*p,T+dur);
       f.frequency.setValueAtTime(700,T);f.frequency.exponentialRampToValueAtTime(2500,T+.14);f.frequency.exponentialRampToValueAtTime(900,T+dur)}
  v.frequency.value=7;vg.gain.value=14*p;v.connect(vg).connect(o.frequency);
  g.gain.setValueAtTime(.0001,T);g.gain.exponentialRampToValueAtTime(.22,T+.06);g.gain.exponentialRampToValueAtTime(.0001,T+dur);
  o.connect(f).connect(g).connect(a.destination);o.start(T);v.start(T);o.stop(T+dur+.05);v.stop(T+dur+.05);
}
export const WIN_MELODIES=[
  [[72,.12],[76,.12],[79,.12],[84,.3],[79,.12],[84,.45]],
  [[67,.1],[72,.1],[76,.1],[79,.1],[84,.1],[88,.34],[84,.12],[88,.5]],
  [[69,.14],[72,.14],[76,.14],[81,.14],[76,.12],[81,.12],[84,.5]],
  [[72,.1],[74,.1],[76,.1],[79,.1],[81,.1],[84,.1],[88,.1],[91,.55]],
  [[60,.12],[64,.12],[67,.12],[72,.12],[76,.12],[79,.12],[84,.12],[88,.12],[91,.12],[96,.7]]
];
export const sfx={
  tap(){tone(880,0,.05,{type:'triangle',vol:.07})},
  place(){tone(mf(76),0,.12,{type:'triangle',vol:.14});tone(mf(83),.05,.14,{type:'sine',vol:.08})},
  note(){tone(1100,0,.04,{type:'square',vol:.04})},
  erase(){tone(500,0,.1,{type:'triangle',vol:.1,to:250})},
  wrong(){tone(220,0,.25,{type:'sawtooth',vol:.12,to:110});tone(165,.08,.25,{type:'square',vol:.06,to:90});meow(.1,.9,true)},
  hint(){[84,88,91].forEach((m,i)=>tone(mf(m),i*.07,.2,{type:'sine',vol:.12}))},
  chime(n=1){const s=[72,76,79,84,88,91];for(let i=0;i<4+n;i++)tone(mf(s[i%6]+(i>5?12:0)),i*.07,.35,{type:'triangle',vol:.13})},
  digit(){tone(mf(91),0,.25,{type:'sine',vol:.1});tone(mf(96),.08,.3,{type:'sine',vol:.08})},
  star(i){tone(mf(84+i*4),0,.4,{type:'triangle',vol:.18});tone(mf(96+i*4),.04,.4,{type:'sine',vol:.08})},
  whoosh(){tone(300,0,.5,{type:'sine',vol:.1,to:1400});tone(500,.05,.45,{type:'triangle',vol:.05,to:1800})},
  win(w){
    let t=0;
    WIN_MELODIES[w].forEach(([m,d])=>{tone(mf(m),t,d+.25,{type:'triangle',vol:.17});tone(mf(m-12),t,d+.25,{type:'sine',vol:.1});t+=d});
    [0,4,7,12].forEach(k=>tone(mf(WIN_MELODIES[w][WIN_MELODIES[w].length-1][0]-12+k),t,1.2,{type:'sine',vol:.08}));
    meow(.05,1.1);meow(t*.6,1.35);meow(t+.1,1.2);
    for(let i=0;i<10;i++)tone(2000+Math.random()*2500,t*.3+i*.08,.12,{type:'sine',vol:.04});
  },
  grand(){[0,.35,.7].forEach((d,i)=>{[60,64,67,72].forEach(m=>tone(mf(m+i*5),d,.8,{type:'sawtooth',vol:.05}))});meow(1.0,.8);meow(1.4,1.5);
    for(let i=0;i<14;i++)tone(mf(72+[0,2,4,7,9,12][i%6]+12*Math.floor(i/6)),1.1+i*.06,.25,{type:'triangle',vol:.1})},
  lose(){[67,64,60,55].forEach((m,i)=>tone(mf(m),i*.22,.4,{type:'triangle',vol:.15}));meow(.2,.8,true)},
  boom(){const a=AC();if(!a||!audioOn.on)return;const o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.setValueAtTime(160,a.currentTime);o.frequency.exponentialRampToValueAtTime(40,a.currentTime+.3);g.gain.setValueAtTime(.25,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.35);o.connect(g).connect(a.destination);o.start();o.stop(a.currentTime+.4);
    for(let i=0;i<6;i++)tone(2500+Math.random()*3000,.05+i*.04,.1,{type:'sine',vol:.05})}
};
