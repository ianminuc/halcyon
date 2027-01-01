/* HALCYON courses: everything that decides where obstacles are, with no drawing or sound.
   Endless = the main game. Event = the neon city course, laid out from its song data. */
(root=>{
const TAU=Math.PI*2;
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hashStr=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
const md=(a,b)=>((a%b)+b)%b,cl=(x,a,b)=>Math.max(a,Math.min(b,x));

/* ================= ENDLESS ================= */
const Endless=(()=>{
  const NX=7,NY=11,HX=NX/2,HY=NY/2,R=.28;                       // a shaft shaped like a phone held upright
  const V0=9.5,V1=15.5,TV=130;                                  // fall speed: units per second, eases up towards V1 and stays gentle
  const BEAT=.48;                                               // everything arrives on the beat of the music (125 BPM)
  const speed=t=>V1-(V1-V0)*Math.exp(-Math.max(0,t)/TV);
  const zAt=t=>t<=0?V0*t:V1*t-(V1-V0)*TV*(1-Math.exp(-t/TV));
  const tAt=z=>{if(z<=0)return z/V0;let t=z/speed(z/20);for(let i=0;i<12;i++)t-=(zAt(t)-z)/speed(t);return t};
  /* the pace of one run: seconds between obstacles, seconds to read one, and how fast a relaxed hand moves */
  const react=t=>.45+.3*Math.exp(-t/60),comfy=t=>3.6+1.6*(1-Math.exp(-t/120));
  const HARD={speed:8,react:.4};                              // from ANY spot in the previous opening a quick drag still makes it
  const off=(b,t)=>b.mv?b.mv.amp*Math.sin(b.mv.w*t+b.mv.ph):0;
  const rect=(b,t)=>{const o=off(b,t),x=b.mv&&b.mv.ax===0?o:0,y=b.mv&&b.mv.ax===1?o:0;return[Math.max(-HX,b.x0+x),Math.min(HX,b.x1+x),Math.max(-HY,b.y0+y),Math.min(HY,b.y1+y)]};
  const ang=(b,t)=>b.rot.ph+b.rot.w*t;
  /* distance from a point to an obstacle at time t (0 = inside) */
  function dist(b,t,x,y){if(b.rot){const a=ang(b,t),c=Math.cos(a),s=Math.sin(a),u=x*c+y*s,v=-x*s+y*c;return Math.hypot(Math.max(0,Math.abs(u)-b.hl),Math.max(0,Math.abs(v)-b.hw))}
    const r=rect(b,t);if(r[1]<=r[0]||r[3]<=r[2])return 99;return Math.hypot(Math.max(r[0]-x,0,x-r[1]),Math.max(r[2]-y,0,y-r[3]))}
  const clear=(L,t,x,y)=>{let m=99;for(const b of L.boxes)m=Math.min(m,dist(b,t,x,y));return m};
  const cell=(i,j)=>[i-HX+.5,j-HY+.5];
  const CELLS=[];for(let j=0;j<=20;j++)for(let i=0;i<=12;i++)CELLS.push([(i/12-.5)*6.4,(j/20-.5)*10.4]);   // half-cell grid, right up to the walls
  /* spots that stay open while you go through, moving parts included */
  const SLOP=.12;
  const openAt=(L,x,y,m)=>{for(const t of L.moves?[L.t-SLOP,L.t,L.te+SLOP]:[L.t])if(clear(L,t,x,y)<m)return false;return true};
  function fromMask(o){const b=[];for(let j=0;j<NY;j++){let i=0;while(i<NX){if(o[j][i]){i++;continue}let k=i;while(k<NX&&!o[j][k])k++;
    const up=b.find(e=>e.x0===i-HX&&e.x1===k-HX&&e.y1===j-HY);if(up)up.y1++;else b.push({x0:i-HX,x1:k-HX,y0:j-HY,y1:j-HY+1});i=k}}return b}

  /* ---- obstacle families. Each one is built around q, a cell the player can reach. */
  const FAM={
    window:(q,f)=>{const o=f.grid(0);f.hole(o,f.hw,f.hh,q);return fromMask(o)},
    half:(q,f)=>{const o=f.grid(1),ax=f.R()<.5,n=ax?NX:NY,c=ax?q[0]:q[1],low=c>=n/2,k=f.int(Math.floor(n*.36),Math.floor(n*.56));
      for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const v=ax?i:j;if(low?v<k:v>=n-k)o[j][i]=0}return fromMask(o)},
    beam:(q,f)=>{const o=f.grid(1),ax=f.R()<.4,n=ax?NX:NY,c=ax?q[0]:q[1];for(let n1=0;n1<(f.lvl>.4?2:1);n1++){const w=f.int(2,3),a=f.int(0,n-w);if(c>=a-1&&c<a+w+1)continue;for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const v=ax?i:j;if(v>=a&&v<a+w)o[j][i]=0}}return fromMask(o)},
    slot:(q,f)=>{const o=f.grid(0),ax=f.R()<.35,n=ax?NX:NY,w=f.lvl>.5||ax?3:4,c=ax?q[0]:q[1],a=cl(c-f.int(0,w-1),0,n-w);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const v=ax?i:j;if(v>=a&&v<a+w)o[j][i]=1}return fromMask(o)},
    pillar:(q,f)=>{const o=f.grid(1),w=f.int(3,NX-2),h=f.int(4,NY-4),a=Math.floor((NX-w)/2),b=Math.floor((NY-h)/2);for(let j=b;j<b+h;j++)for(let i=a;i<a+w;i++)o[j][i]=0;return fromMask(o)},
    cross:(q,f)=>{const o=f.grid(1),w=f.lvl>.5?3:1;for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)if(Math.abs(i-3)<=(w-1)/2||Math.abs(j-5)<=1)o[j][i]=0;return fromMask(o)},
    twin:(q,f)=>{const o=f.grid(0);f.hole(o,3,4,q);f.hole(o,3,4,[q[0]<3?5:1,q[1]<5?8:2]);return fromMask(o)},
    grille:(q,f)=>{const o=f.grid(0),ax=f.R()<.4,g=3,per=g+(ax?1:f.int(1,2)),c=ax?q[0]:q[1],s=md(-c+f.int(0,g-1),per);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)if(md((ax?i:j)+s,per)<g)o[j][i]=1;return fromMask(o)},
    scatter:(q,f)=>{const o=f.grid(1);for(let k=f.int(3,5);k--;){const w=f.int(2,3),h=f.int(2,4),a=f.int(0,NX-w),b=f.int(0,NY-h);for(let j=b;j<b+h;j++)for(let i=a;i<a+w;i++)o[j][i]=0}for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)if(o[q[1]+j]&&o[q[1]+j][q[0]+i]!==undefined)o[q[1]+j][q[0]+i]=1;return fromMask(o)},
    /* moving: a slab that slides, a window that drifts, two jaws that open and close, a turning bar */
    shutter:(q,f)=>{const ax=f.R()<.45?0:1,H=ax?HY:HX,w=H*.95,mv={ax,amp:H-w/2-.2,w:TAU/f.num(5.2,3.6),ph:f.R()*TAU};return[ax?{x0:-HX,x1:HX,y0:-w/2,y1:w/2,mv}:{x0:-w/2,x1:w/2,y0:-HY,y1:HY,mv}]},
    drift:(q,f)=>{const ax=f.R()<.4?0:1,w=4,h=4.4,mv={ax,amp:ax?f.num(1.6,2.6):f.num(.9,1.4),w:TAU/f.num(5.4,3.8),ph:f.R()*TAU},c=cell(q[0],q[1]),x=ax?cl(c[0],-HX+w/2,HX-w/2):0,y=ax?0:cl(c[1],-HY+h/2,HY-h/2),B=30;
      return[{x0:-B,x1:x-w/2,y0:-B,y1:B},{x0:x+w/2,x1:B,y0:-B,y1:B},{x0:x-w/2,x1:x+w/2,y0:-B,y1:y-h/2},{x0:x-w/2,x1:x+w/2,y0:y+h/2,y1:B}].map(b=>({...b,mv}))},
    jaws:(q,f)=>{const ax=f.R()<.35?0:1,c=cl(cell(q[0],q[1])[ax],ax?-2.5:-1,ax?2.5:1),w=TAU/f.num(3.84,2.88),ph=f.R()*TAU,open=1.8,B=30,A={ax,amp:1,w,ph},Z={ax,amp:1,w,ph:ph+Math.PI};
      return ax?[{x0:-HX,x1:HX,y0:-B,y1:c-open,mv:A},{x0:-HX,x1:HX,y0:c+open,y1:B,mv:Z}]:[{x0:-B,x1:c-open,y0:-HY,y1:HY,mv:A},{x0:c+open,x1:B,y0:-HY,y1:HY,mv:Z}]},
    rotor:(q,f)=>[{rot:{w:(f.R()<.5?-1:1)*f.num(.45,.85),ph:f.R()*TAU},hl:9,hw:.75}],
  };
  /* what may appear, and when (seconds into the run, weight) */
  const DECK=[['window',0,3],['half',0,3],['beam',0,2.4],['slot',16,2],['pillar',22,2],['twin',30,1.8],['cross',40,2],['shutter',50,2.6],['grille',65,1.5],['scatter',60,1.8],['drift',80,3],['rotor',100,1.8],['jaws',120,1.8]];
  const smooth=x=>x*x*(3-2*x);
  /* which half-beats carry a light: a few simple rhythms, so the line breathes */
  const RHYTHM=[[1,1,1,1,1,1,1,1],[1,1,1,1,1,1,1,0],[1,0,1,1,1,0,1,1],[1,1,1,0,1,1,1,0],[1,0,1,0,1,1,1,1]];

  /* phase: where the beat falls, in seconds after the start of the run */
  function create(seed,phase=0){const Rn=mul(seed),layers=[],ads=[],dots=[];let p=[3,5],prev=null,lastFam='',lastAd=-60,n=0,pair=0,sinceRest=0,knot={t:0,x:0,y:0},slot=0;
    const boxesFor=(name,q,t)=>{const lvl=cl(t/260,0,1),f={R:Rn,lvl,int:(a,b)=>a+Math.floor(Rn()*(b-a+1)),num:(a,b)=>a+(b-a)*lvl+(Rn()-.5)*.2*Math.abs(b-a),hw:t<30?5:t<100?4:3,hh:t<30?6:t<100?5:4,
        grid:v=>Array.from({length:NY},()=>Array(NX).fill(v)),hole:(o,w,h,at)=>{const a=cl(at[0]-Math.floor(Rn()*w),0,NX-w),b=cl(at[1]-Math.floor(Rn()*h),0,NY-h);for(let j=b;j<b+h;j++)for(let i=a;i<a+w;i++)o[j][i]=1}};
      return FAM[name](q,f)};
    /* the line of lights: a smooth curve from knot to knot, one light per half-beat. Following it is always a safe way down. */
    function line(to,soft){const rh=RHYTHM[Math.floor(Rn()*RHYTHM.length)],H=BEAT/2,a=knot,T=to.t-a.t;
      for(let k=Math.floor((a.t-phase)/H+1e-6)+1;phase+k*H<=to.t+1e-6;k++){const t=phase+k*H;if(t<1.2)continue;const atGate=Math.abs(t-to.t)<1e-3;if(!atGate&&!rh[md(k,8)])continue;
        const s=smooth(cl((t-a.t-(soft?0:.12))/Math.max(.1,T-(soft?0:.3)),0,1));dots.push({t,z:zAt(t),x:a.x+(to.x-a.x)*s,y:a.y+(to.y-a.y)*s,k:slot++})}
      knot=to}
    function next(){
      const t0=prev?prev.t:0,tExit=prev?prev.te:0;let beats,rt=react(t0);
      /* after a minute and a half: now and then two obstacles close together, the second always a small correction */
      const second=pair>0;let rest=false;
      if(!prev){beats=Math.ceil((2.9-phase)/(BEAT*2))*2}
      else if(second){pair=0;beats=2;rt=Math.min(rt,.36)}
      else if(sinceRest>(t0<60?6:9)){rest=true;sinceRest=0;beats=10}        // a stretch with nothing in the way: only the lights
      else{beats=t0<35?4:t0<110?(Rn()<.5?4:3):(Rn()<.25?4:3);if(t0>90&&Rn()<.16)pair=1}
      for(let tries=0;tries<400;tries++){
        if(tries&&tries%60===0)beats++;                          // no fair fit: give more time rather than an unfair gap
        const t=prev?t0+beats*BEAT:phase+beats*BEAT,z0=zAt(t),h=.7,te=tAt(z0+h),d=rest?7:comfy(t0)*Math.max(.2,t-tExit-rt);
        const reach=[],far=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const e=Math.hypot(i-p[0],j-p[1]);if(e<=d){reach.push([i,j]);if(e>=Math.min(d*.5,2.6))far.push([i,j])}}
        const pool=far.length&&!second&&Rn()<.75?far:reach,q=pool.length?pool[Math.floor(Rn()*pool.length)]:p;
        let fam;if(tries>360)fam='half';else if(second)fam=['half','slot','pillar','beam'][Math.floor(Rn()*4)];
        else{const D=DECK.filter(e=>t0>=e[1]&&e[0]!==lastFam);let s=D.reduce((a,e)=>a+e[2],0)*Rn();fam=D[D.length-1][0];for(const e of D){s-=e[2];if(s<0){fam=e[0];break}}}
        const boxes=boxesFor(fam,q,t0);if(!boxes.length)continue;
        const L={fam,boxes,t,te,z0,z1:z0+h,moves:boxes.some(b=>b.mv||b.rot),n},[qx,qy]=cell(q[0],q[1]);
        if(!openAt(L,qx,qy,R+.3))continue;                       // the planned way through is really open
        if(n>2){let blocked=0;for(const[x,y]of CELLS)if(clear(L,t,x,y)<R)blocked++;if(blocked<CELLS.length*.2)continue}   // and the obstacle is worth dodging
        /* every spot someone could have survived in, squeezes included, must still be in time for this one */
        const way=CELLS.filter(c=>openAt(L,c[0],c[1],R+.06)),dm=HARD.speed*(t-tExit-HARD.react)-.3,d2=dm*dm,from=prev?prev.from:[[0,0]];let ok=way.length>0&&dm>0;
        for(let a=0;ok&&a<from.length;a++){let hit=false;for(let b=0;b<way.length;b++){const u=from[a][0]-way[b][0],v=from[a][1]-way[b][1];if(u*u+v*v<=d2){hit=true;break}}ok=hit}
        if(!ok)continue;
        L.q=q;L.from=CELLS.filter(c=>clear(L,t,c[0],c[1])>=R-.27);
        /* one ring of four advertising slots, one on each wall, in the free stretch between two obstacles */
        const za=prev?prev.z1:0,room=z0-za;if(room>24&&za-lastAd>150){const c=za+room*.55;ads.push({z0:c-5.5,z1:c+5.5});lastAd=c}
        if(rest){const A=knot,sg=Rn()<.5?-1:1;for(let k=1;k<=4;k++){const u=k/5,x=cl(A.x+(qx-A.x)*u+sg*Math.sin(u*TAU)*1.9,-2.9,2.9),y=cl(A.y+(qy-A.y)*u+Math.sin(u*Math.PI)*(k%2?1.1:-1.1),-4.6,4.6);line({t:t0+(t-t0)*u,x,y},true)}}
        line({t,x:qx,y:qy});
        layers.push(L);prev=L;p=q;lastFam=fam;n++;sinceRest++;return L}
      throw new Error('no fair layer')}
    return{layers,ads,dots,phase,get last(){return prev},extend(z){while(!prev||prev.z0<z)next()},trim(z){while(layers.length&&layers[0].z1<z)layers.shift();while(ads.length&&ads[0].z1<z)ads.shift();while(dots.length&&dots[0].z<z)dots.shift()}}}
  return{NX,NY,HX,HY,R,V0,V1,BEAT,speed,zAt,tAt,rect,ang,dist,clear,cell,create,HARD,react,comfy,DECK};
})();

/* ================= EVENT: NEON CITY ================= (same seeds, chapters and course as before) */
const N=11,HW=N/2,VMAX=6.5,R=.3,FAR=140,E=3.5;
const VCH=[15,26,11,12],SPC=[2.3,1.05,2.6,1.35],SBP=60/108,SYN_D=150,SYN_C=[0,36,78,112];
const FAMS=[['scatter','holes3','bars2'],['bars1','holes2','slide','scatter','bars2'],['holes3','ring','scatter'],['holes2','ring','bars1','slide']];
const chOfC=(t,C)=>{let k=0;while(k<3&&C[k+1]<=t)k++;return k};
function fromMask(open){const b=[];for(let j=0;j<N;j++){let i=0;while(i<N){if(open[j][i]){i++;continue}let k=i;while(k<N&&!open[j][k])k++;
    const up=b.find(e=>e.x0===i-HW&&e.x1===k-HW&&e.y1===j-HW);if(up)up.y1++;else b.push({x0:i-HW,x1:k-HW,y0:j-HW,y1:j-HW+1,mv:null});i=k}}return b}
function makeLayer(fam,Rn,z,q){const A=v=>Array.from({length:N},()=>Array(N).fill(v)),ri=n=>Math.floor(Rn()*n);let h=1.5,open=null;const extra=[];
  const hole=(o,w,at)=>{const i0=at?cl(at[0]-ri(w),0,N-w):ri(N-w+1),j0=at?cl(at[1]-ri(w),0,N-w):ri(N-w+1);for(let j=j0;j<j0+w;j++)for(let i=i0;i<i0+w;i++)o[j][i]=true};
  const block=(o,w,d)=>{const i0=ri(N-w+1),j0=ri(N-d+1);for(let j=j0;j<j0+d;j++)for(let i=i0;i<i0+w;i++)o[j][i]=false};
  if(fam==='scatter'){open=A(true);const k=4+ri(3);for(let n=0;n<k;n++)block(open,2+ri(4),2+ri(4));open[q[1]][q[0]]=true}
  else if(fam.startsWith('holes')){const w=+fam[5];open=A(false);hole(open,w,q);for(let n=0;n<2;n++)hole(open,w,null)}
  else if(fam==='ring'){const cc=(N-1)/2,dq=Math.max(Math.abs(q[0]-cc),Math.abs(q[1]-cc));open=A(true);
    const inner=dq<=1?false:dq>=cc?true:Rn()<.5,r=inner?Math.max(0,Math.min(dq-1,1+ri(Math.max(1,cc-1)))):Math.max(dq,1+ri(Math.max(1,cc-1)));
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const d=Math.max(Math.abs(i-cc),Math.abs(j-cc));open[j][i]=inner?d>r:d<=r}}
  else if(fam.startsWith('bars')){const g=+fam[4],ax=Rn()<.5,per=g+1+ri(2),c0=ax?q[0]:q[1],off=md(-c0+ri(g),per);open=A(false);for(let j=0;j<N;j++)for(let i=0;i<N;i++)open[j][i]=((ax?i:j)+off)%per<g}
  else if(fam==='slide'){h=1;open=A(true);const ax=Rn()<.5,half=Math.ceil(N/2);const b={x0:-HW,x1:-HW+half,y0:-HW,y1:HW,mv:{ax,amp:HW*.6,w:TAU/(2.2+Rn()*1.2),ph:Rn()*TAU}};
    if(!ax){b.x0=-HW;b.x1=HW;b.y0=-HW;b.y1=-HW+half}else if(Rn()<.5){b.x0=HW-half;b.x1=HW}if(!ax&&Rn()<.5){b.y0=HW-half;b.y1=HW}extra.push(b)}
  return{z0:z,z1:z+h,fam,boxes:fromMask(open).concat(extra)}}
const offAt=(b,t)=>b.mv?b.mv.amp*Math.sin(b.mv.w*t+b.mv.ph):0;
function boxRect(b,t){const o=offAt(b,t),ax=b.mv&&b.mv.ax,ay=b.mv&&!b.mv.ax;return[Math.max(-HW,b.x0+(ax?o:0)),Math.min(HW,b.x1+(ax?o:0)),Math.max(-HW,b.y0+(ay?o:0)),Math.min(HW,b.y1+(ay?o:0))]}
const hitR=(r,x,y,rad)=>{if(r[1]<=r[0]||r[3]<=r[2])return false;const dx=Math.max(r[0]-x,0,x-r[1]),dy=Math.max(r[2]-y,0,y-r[3]);return dx*dx+dy*dy<rad*rad};
const cellC=q=>[q[0]-HW+.5,q[1]-HW+.5];
function route(p,d,Rn){const cand=[],far=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const e=Math.hypot(i-p[0],j-p[1]);if(e<=d){cand.push([i,j]);if(e>=Math.min(d*.55,2.5))far.push([i,j])}}
  const pool=far.length&&Rn()<.85?far:cand;return pool.length?pool[Math.floor(Rn()*pool.length)]:p}
/* the buildings along the four walls: flush walls, recessed floors and gaps between towers */
function buildCity(zEnd,Rn){const M=[];let z=12,k=0,last=-1;
  while(z<zEnd){let s=Rn()<.72?(Rn()<.5?0:2):(Rn()<.5?1:3);if(s===last)s=(s+2)%4;last=s;const L=(s===0||s===2)?2*HW*16/9:2*HW*9/16;
    M.push({s,z0:z,z1:z+L});k++;z+=L+2+Rn()*6}
  const Wl=[[],[],[],[]];let gi=0;
  for(let s=0;s<4;s++){const ms=M.filter(m=>m.s===s);let z=-20,mi=0;
    while(z<zEnd){const nm=ms[mi];
      if(nm&&z>=nm.z0-.01){Wl[s].push({kind:'face',z0:nm.z0,z1:nm.z1,r:0,u0:Rn(),det:[]});z=nm.z1;mi++;continue}
      let len=5+Rn()*11;if(nm&&z+len>nm.z0-2.5)len=nm.z0-z;
      const kr=Rn(),prev=Wl[s][Wl[s].length-1];let kind=kr<.15&&z>20?'gap':kr<.48?'recess':'flat';if(kind==='gap'&&((prev&&prev.kind==='gap')||len<6))kind='flat';
      const seg={kind,z0:z,z1:z+len,r:kind==='recess'?1+Rn()*2.2:0,u0:Rn(),det:[],beams:[],roof:[],rb:24+(gi%4)*2.6};
      if(kind==='recess')for(let zb=Math.ceil((z+.4)/3.2)*3.2;zb<z+len-.4;zb+=3.2)if(Rn()<.65){const a0=-HW-E+Rn()*7;seg.det.push({zb,a0,a1:Math.min(HW+E,a0+3+Rn()*9)})}
      if(kind==='gap'){gi++;const nr=2+Math.floor(Rn()*3);for(let i=0;i<nr;i++){const a0=-HW+Rn()*(2*HW-2),r0=1.2+Rn()*5;seg.roof.push({a0,a1:a0+.8+Rn()*1.8,r0,r1:r0+.8+Rn()*2,h:.4+Rn()*1.8})}
        const nbm=Rn()<.75?1+Math.floor(Rn()*2):0;for(let i=0;i<nbm;i++)seg.beams.push({z:z+1.2+Rn()*(len-2.4),r:.7+Rn()*3.5,t:.25+Rn()*.3});
        for(let i=0;i<2;i++)if(Rn()<.6)seg.beams.push({z:z+.8+Rn()*(len-1.6),r:.3+Rn()*6,t:.05})}
      Wl[s].push(seg);z+=len}}
  return Wl}
function buildTimeline(song){const D=song?song.dur:SYN_D,C=song?song.chap:SYN_C,beats=song?song.beats:null,per=song?song.per:SBP,b0=song?(song.beats[0]||0):0;
  const chOf=t=>chOfC(t,C),DT=1/120,n=Math.ceil((D+10)/DT)+2,zt=new Float32Array(n);let z=0,v=5;
  for(let i=0;i<n;i++){const t=i*DT;v+=cl(VCH[chOf(t)]-v,-9*DT,(t<2?10:14)*DT);z+=v*DT;zt[i]=z}
  const vEnd=v,zAt=t=>{if(t<=0)return t*5;const f=t/DT,i=Math.floor(f);if(i>=n-1)return zt[n-1]+(t-(n-1)*DT)*vEnd;return zt[i]+(zt[i+1]-zt[i])*(f-i)};
  const tAtZ=zz=>{let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(zt[m]<zz)lo=m;else hi=m}return hi*DT};
  const beatAfter=t=>{if(beats){for(const b of beats)if(b>=t)return b;return t}return b0+Math.ceil((t-b0)/per)*per};
  const Rn=mul(hashStr(song?song.name:'synth')),L=[];let p=[5,5],tEnd=1,t=3.5;
  for(let guard=0;guard<3000;guard++){const ch=chOf(t);t=beatAfter(t+SPC[ch]*(.85+Rn()*.3));if(t>D-10)break;
    if(C.some(cc=>cc>0&&t>cc-.4&&t<cc+2.3))continue;
    const zz=zAt(t),d=VMAX*Math.max(0,t-tEnd-.25)*.75,q=route(p,d,Rn),fams=FAMS[ch];let lay=null;
    for(let k=0;k<6&&!lay;k++){const cand=makeLayer(k<5?fams[Math.floor(Rn()*fams.length)]:'holes3',Rn,zz,q),[qx,qy]=cellC(q);
      if(!cand.boxes.some(b=>hitR(boxRect(b,t),qx,qy,R+.1)||hitR(boxRect(b,tAtZ(cand.z1)),qx,qy,R+.1)))lay=cand}
    lay.t=t;lay.q=q;lay.ch=ch;L.push(lay);p=q;tEnd=tAtZ(lay.z1)}
  const CZ=C.map(zAt),chOfZ=zz=>{let k=0;while(k<3&&CZ[k+1]<=zz)k++;return k};
  const city=buildCity(CZ[3]+1,mul(hashStr((song?song.name:'synth')+'/city')));
  for(const w of city)for(const sg2 of w){const ch=chOfZ(sg2.z0);sg2.tex=ch*2+(sg2.u0<.5?0:1);sg2.bdTex=ch*2+(sg2.u0<.5?1:0)}
  /* turns: the shaft bends left and right (sometimes up/down) along the story, never on the moon */
  const Rt=mul(hashStr((song?song.name:'synth')+'/turns')),TURN=[];{let tt=7,sgn=Rt()<.5?1:-1;while(tt<C[3]-6){const dur=3.5+Rt()*2.5;sgn=-sgn;TURN.push({t0:tt,dur,amp:(.0045+Rt()*.0035)*sgn,ax:Rt()<.78?0:1});tt+=dur+2.5+Rt()*6}}
  const bendAt=t=>{let bx=0,by=0;for(const q of TURN){const x=(t-q.t0)/q.dur;if(x<=0||x>=1)continue;const b=q.amp*Math.sin(Math.PI*x)**2;if(q.ax)by+=b;else bx+=b}return[bx,by]};
  /* checkpoints: each chapter and every ~30 s, just after a layer, so the next one is always reachable from there */
  const cand=[];for(let k=1;k<4;k++)cand.push(C[k]);for(let k=0;k<4;k++){const a=C[k],b=k<3?C[k+1]:D;for(let x=a+15;x<b-6;x+=15)cand.push(x)}cand.sort((a,b)=>a-b);
  const CP=[];for(const cc of cand){let lp=null;for(const l of L){if(l.t<=cc)lp=l;else break}if(!lp)continue;const t=tAtZ(lp.z1)+.02;if(CP.length&&t-CP[CP.length-1].t<8)continue;CP.push({t,q:lp.q})}
  return{D,C,CZ,chOf,chOfZ,zAt,tAtZ,L,city,beats,per,b0,TURN,bendAt,CP,zMoon:zAt(D)+3}}


root.HalcyonCourse={mul,hashStr,Endless,Event:{N,HW,VMAX,R,FAR,E,chOfC,boxRect,hitR,cellC,buildTimeline}};
})(typeof window!=='undefined'?window:globalThis);
