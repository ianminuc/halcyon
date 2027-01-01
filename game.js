/* HALCYON Pocket. Main game: an endless, calm fall through changing colours. Event: the neon city course. */
(()=>{
const {mul,Endless:EN,Event:EV}=HalcyonCourse,{N,HW,VMAX,R,FAR,E,boxRect,hitR,cellC}=EV;
const $=id=>document.getElementById(id),glc=$('gl'),TAU=Math.PI*2;
const MOBILE=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const cl=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,fmt=n=>Math.floor(n).toLocaleString('ko-KR');
const mixC=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
const rgb=(a,al=1)=>`rgba(${a[0]|0},${a[1]|0},${a[2]|0},${al})`;
const hash=n=>{let t=Math.imul(n^0x9e3779b9,0x85ebca6b);t^=t>>>13;t=Math.imul(t,0xc2b2ae35);t^=t>>>16;return(t>>>0)/4294967296};

/* ================= SOUND =================
   The main beat belongs to the app, not to a run: nothing in a run starts, stops or seeks it. */
const BEAT={bar:1.92,len:92.16};                                // the file is one bar + the loop + one bar
const Sound=(()=>{let ac=null,master,beatG,sfxG,songG,nb,beatBuf=null,beatSrc=null,beatT0=0,songSrc=null,songT0=0,muted=ls('hal-mute')==='1',inEvent=false;
  const Off=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const decode=ab=>new Promise((ok,no)=>{const p=new Off(2,1,48000).decodeAudioData(ab,ok,no);if(p&&p.then)p.then(ok,no)});
  const ready=fetch('media/halcyon-beat.m4a').then(r=>{if(!r.ok)throw new Error('beat '+r.status);return r.arrayBuffer()}).then(decode).then(b=>{beatBuf=b;startBeat()}).catch(e=>console.error('beat',e));
  function startBeat(){if(!ac||!beatBuf||beatSrc)return;beatSrc=ac.createBufferSource();beatSrc.buffer=beatBuf;beatSrc.loop=true;beatSrc.loopStart=BEAT.bar;beatSrc.loopEnd=BEAT.bar+BEAT.len;beatSrc.connect(beatG);beatT0=ac.currentTime+.03;beatSrc.start(beatT0,BEAT.bar)}
  /* call from any touch: phones only allow sound after one, and may interrupt it later (calls, other apps) */
  function unlock(){if(window.SILENT)return;if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})}catch(e){return}
      master=ac.createGain();master.gain.value=muted?0:1;master.connect(ac.destination);beatG=ac.createGain();beatG.gain.value=inEvent?0:.8;beatG.connect(master);songG=ac.createGain();songG.gain.value=.85;songG.connect(master);sfxG=ac.createGain();sfxG.gain.value=.9;sfxG.connect(master);
      nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
    if(ac.state!=='running'&&!document.hidden)ac.resume().catch(()=>{});startBeat()}
  function osc(type,f0,f1,dur,vol,at=0){if(!ac)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(sfxG);o.start(t);o.stop(t+dur+.05)}
  function noise(dur,vol,type,f,q=1){if(!ac)return;const t=ac.currentTime,s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;fl.type=type;fl.frequency.value=f;fl.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl);fl.connect(g);g.connect(sfxG);s.start(t,Math.random()*.5);s.stop(t+dur+.05)}
  return{ready,decode,unlock,
    hit(){noise(.28,.5,'lowpass',700);osc('square',95,30,.28,.12)},
    /* a soft bump: you carry on, so it must not startle */
    bump(){noise(.16,.22,'lowpass',420);osc('sine',150,62,.24,.26)},
    /* lights ring in the key of the beat (F minor pentatonic); higher on screen is a higher note */
    light(h){const f=349.23*2**([0,3,5,7,10,12,15,17,19,22,24][cl(Math.round(h*10),0,10)]/12);osc('sine',f,f,.42,.085);osc('sine',f*3,f*3,.09,.022);osc('triangle',f*2,f*2,.16,.018)},
    smash(){noise(.22,.2,'bandpass',900,.7);[0,12,19].forEach((n,i)=>osc('triangle',349.23*2**(n/12),349.23*2**(n/12),.3,.06,i*.03))},
    flow(){[0,3,7,10,12,15,19,24].forEach((n,i)=>osc('sine',349.23*2**(n/12),349.23*2**(n/12),.5,.07,i*.06))},
    chord(){[0,7,12,15,19].forEach((n,i)=>osc('sine',349.23*2**(n/12),349.23*2**(n/12),1.1,.05,i*.06))},
    over(){[12,7,3,0].forEach((n,i)=>osc('sine',174.6*2**(n/12),174.6*2**(n/12),.7,.09,i*.12))},
    /* how far the music is, as heard; null while it is not playing */
    get heard(){return beatSrc&&ac.state==='running'?ac.currentTime-beatT0-(ac.outputLatency||ac.baseLatency||0):null},near(){noise(.11,.09,'bandpass',1500,1.2)},cp(){osc('sine',880,880,.5,.07);osc('sine',1320,1320,.6,.05,.09)},
    playSong(buf,off){this.stopSong();if(!ac||!buf)return false;songSrc=ac.createBufferSource();songSrc.buffer=buf;songSrc.connect(songG);const t=ac.currentTime+.1;songT0=t-off;songSrc.start(t,off);return true},
    stopSong(){if(songSrc){try{songSrc.stop()}catch(e){}songSrc=null}},get songTime(){return songSrc&&ac?Math.max(0,ac.currentTime-songT0):null},
    event(on){inEvent=on;if(beatG)beatG.gain.setTargetAtTime(on?0:.8,ac.currentTime,.12)},
    suspend(){if(ac)ac.suspend().catch(()=>{})},resume(){if(ac&&ac.state!=='running')ac.resume().catch(()=>{})},
    toggle(){muted=!muted;ls('hal-mute',muted?'1':'0');if(master)master.gain.setTargetAtTime(muted?0:1,ac.currentTime,.015)},duck(on){if(master)master.gain.value=on||muted?0:1},
    get muted(){return muted},get info(){return{state:ac&&ac.state,sources:beatSrc?1:0,pos:beatSrc?+(((ac.currentTime-beatT0)%BEAT.len+BEAT.len)%BEAT.len).toFixed(3):null,ran:beatSrc?+(ac.currentTime-beatT0).toFixed(3):null,loaded:!!beatBuf}},get ctx(){return ac},get tap(){return beatG}}})();

/* ================= PICTURE QUALITY =================
   Steering and readable obstacles come first: blur and finishing go first, extra detail second, resolution last. */
const TIERS=[{px:2,aa:4,fx:1,extra:1},{px:2,aa:4,fx:0,extra:1},{px:1.6,aa:4,fx:0,extra:0},{px:1.3,aa:2,fx:0,extra:0},{px:1,aa:2,fx:0,extra:0}];
const Quality=(()=>{let tier=cl(+(ls('hal-tier2')||0),0,TIERS.length-1),n=0,late=0,sum=0,good=0,ceiling=0,trail=[],locked=false,fps=60;
  const set=t=>{tier=t;good=0};
  return{get tier(){return tier},get t(){return TIERS[tier]},get fps(){return fps},get locked(){return locked},force(t){tier=t;locked=true},
    /* ms between frames while playing. Lowers quality at once; raises it only between runs (rest), so a run never hitches */
    frame(ms){if(ms>250||locked)return;n++;sum+=ms;if(ms>20.5)late++;if(n<60)return;const mean=sum/n,bad=late/n;fps=1000/mean;n=late=sum=0;
      if(bad>.12){if(tier<TIERS.length-1){trail.push({tier,mean});ceiling=Math.max(ceiling,tier+1);set(tier+1)}
        /* all the way down and no faster than at the start: the screen itself is capped (low power mode). Give the picture back. */
        else if(trail.length&&mean>30&&mean>trail[0].mean*.93){set(Math.max(1,trail[0].tier));locked=true}}
      else if(bad<.03){good++;if(good===2){trail=[];ls('hal-tier2',String(tier))}}},   // remembered only once it is known to run well
    rest(){if(!locked&&tier>0&&good>=12){if(tier-1<ceiling){if(good<60)return;ceiling=tier-1}set(tier-1)}}}})();

/* ================= WEBGL ================= */
const gl=glc.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'});
let W=1,H=1;
const VSRC=`#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec2 aUV;layout(location=2)in vec2 aAux;layout(location=3)in vec3 aCol;layout(location=4)in vec3 aM;
uniform mat4 uV,uPr;uniform vec3 uCam;uniform vec2 uBend;out vec2 vUV,vAux;out vec3 vCol;flat out vec3 vM;out float vD;
void main(){vec3 p=aP;float e=min(max(0.,p.z-uCam.z),70.);p.xy+=uBend*e*e;vec4 v=uV*vec4(p,1.);vD=-v.z;gl_Position=uPr*v;vUV=aUV;vAux=aAux;vCol=aCol;vM=aM;}`;
/* event: neon city */
const FSRC=`#version 300 es
precision highp float;precision highp sampler2DArray;
in vec2 vUV,vAux;in vec3 vCol;flat in vec3 vM;in float vD;
uniform sampler2DArray uFac;uniform vec3 uFog,uAcc;uniform float uFogK,uPulse;out vec4 o;
void main(){vec3 c;float m=vM.x;
  if(m<.5){c=texture(uFac,vec3(vUV,vM.y)).rgb*vCol*(1.+uPulse*.12);c*=mix(.28,1.,smoothstep(.3,8.,vD));}
  else if(m<2.5){float e=min(min(vAux.x,vUV.x-vAux.x),min(vAux.y,vUV.y-vAux.y));c=vCol+uAcc*vM.y*smoothstep(.06,0.,e)*(1.+uPulse*.5);}
  else if(m>3.5){float r=length(vAux);if(r>1.)discard;vec3 t=texture(uFac,vec3(vUV,8.)).rgb;vec3 nn=normalize(vec3(vAux,-sqrt(max(0.,1.-r*r))));float lit=clamp(.22+.85*dot(nn,normalize(vec3(-.55,-.45,-.7))),0.,1.);o=vec4(t*lit*(1.-.3*pow(r,8.)),1.);return;}
  else{float a=smoothstep(0.,.3,vAux.x)*smoothstep(1.,.7,vAux.x);o=vec4(vCol*a*exp(-max(0.,vD-2.)/uFogK),1.);return;}
  o=vec4(mix(c,uFog,1.-exp(-max(0.,vD-1.5)/uFogK)),1.);}`;
/* main: flat, quiet colour. Walls carry almost no detail, because detail rushing past the edge of the eye is what makes people sick. */
const MSRC=`#version 300 es
precision highp float;precision highp sampler2DArray;
in vec2 vUV,vAux;in vec3 vCol;flat in vec3 vM;in float vD;
uniform sampler2DArray uAd;uniform sampler2D uSkin;uniform float uFogK,uBall;uniform vec3 uFog,uNear;out vec4 o;
void main(){vec3 c=vCol;float m=vM.x,f=1.-exp(-max(0.,vD-uBall)/uFogK),n=smoothstep(uBall-7.,uBall+1.5,vD);
  if(m<.5){c=mix(c,c*1.07,smoothstep(.0,1.,vUV.y));o=vec4(mix(uNear,mix(c,uFog,f),n),1.);}
  else if(m<1.5){o=vec4(mix(c,uFog,f*vM.y)*vM.z,vM.z);}                                     /* flat; y = how much haze, z = opacity */
  else if(m<2.5){if(vM.y>.5){float s=(vAux.x+vAux.y)*.5,a=abs(fract(s)-.5)*2.,b=fwidth(s)*2.;c=mix(c,mix(c,vec3(1.),.13),smoothstep(.5-b,.5+b,a));}o=vec4(mix(c,uFog,f*.62)*vM.z,vM.z);}
  else if(m<3.5){vec3 a=texture(uAd,vec3(vAux,vM.y)).rgb;o=vec4(mix(uNear,mix(a,uFog,f*.7),n),1.);}
  else{float r=length(vAux),e=fwidth(r)*1.2;
    if(m<4.5){float a=smoothstep(1.,1.-e,r);vec3 q=texture(uSkin,vUV).rgb*(.84+.3*smoothstep(1.3,0.,length(vAux-vec2(-.35,-.4))));q=mix(q,vec3(1.),.75*smoothstep(.34,.2,length(vAux-vec2(-.34,-.38))));o=vec4(q*a,a)*vM.y;}   /* the ball */
    else if(m<5.5){float a=smoothstep(.42,.42-e-.04,r),g=pow(max(0.,1.-r),2.)*.55;o=vec4(mix(c,uFog,f*.35)*(a+g*(1.-a)),a+g*(1.-a)*.35)*vM.y;}                                    /* a light */
    else if(m>6.5){float g=pow(max(0.,1.-r),1.6)*vM.y;o=vec4(c*g,g*.4);}                                     /* halo */
    else{float w=vM.y>1.5?.07:.075,a=smoothstep(1.,1.-e,r)*smoothstep(1.-w*2.-e,1.-w*2.,r),t=fract(atan(vAux.x,-vAux.y)/6.2831853+1.);if(vM.y<1.5)a*=step(t,vM.y);o=vec4(c*a,a)*vM.z;}}}`;     /* a ring; y = how much of it */
const PVS=`#version 300 es
layout(location=0)in vec2 aP;out vec2 vUV;void main(){vUV=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`;
const POST=fx=>`#version 300 es
precision highp float;in vec2 vUV;uniform sampler2D uS;uniform float uAsp,uBlur,uAb,uGl,uT,uFl,uVig,uCy;uniform vec3 uFlC;out vec4 o;
float h(float n){return fract(sin(n)*43758.5453);}
void main(){vec2 uv=vUV,C=vec2(.5,uCy);vec3 c;
  if(uGl>0.){float b=floor(uv.y*28.);if(h(b*13.1+floor(uT*24.))<uGl*.8)uv.x+=(h(b+floor(uT*30.))-.5)*.12*uGl;}
  vec2 d=uv-C;float r=length(d*vec2(uAsp,1.))/max(1.,uAsp)*1.4;
  ${fx?`vec3 acc=vec3(0.);float w=0.;for(int i=0;i<8;i++){float t=float(i)/7.,s=1.-uBlur*t*r*r,k=1.-t*.65;
    if(uAb>0.)acc+=vec3(texture(uS,C+d*(s+uAb*r)).r,texture(uS,C+d*s).g,texture(uS,C+d*(s-uAb*r)).b)*k;else acc+=texture(uS,C+d*s).rgb*k;w+=k;}c=acc/w;`:`c=texture(uS,uv).rgb;`}
  c*=1.-smoothstep(.45,1.25,r)*uVig;c=mix(c,uFlC,uFl);${fx?`c+=(h(dot(uv,vec2(12.9898,78.233))+uT)-.5)*.022;`:``}o=vec4(c,1.);}`;
function shd(t,s){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
function prog(a,b){const p=gl.createProgram();gl.attachShader(p,shd(gl.VERTEX_SHADER,a));gl.attachShader(p,shd(gl.FRAGMENT_SHADER,b));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const U={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const u=gl.getActiveUniform(p,i);U[u.name]=gl.getUniformLocation(p,u.name)}return{p,U}}
const NF=13,MAXV=48000,VB=new Float32Array(NF*MAXV);let vn=0,ZO=0,accNow=[0,.94,1];
let PM,PE=null,PX=[],VAOS=[],vi=0,PVAO,msFB,msC,msD,rsFB,rsT,fbKey='',fbW=0,fbH=0,facTex=null,adTex;
if(gl){PM=prog(VSRC,MSRC);PX=[prog(PVS,POST(0)),prog(PVS,POST(1))];
  for(let k=0;k<3;k++){const vao=gl.createVertexArray(),vbo=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,VB.byteLength,gl.DYNAMIC_DRAW);[[0,3,0],[1,2,12],[2,2,20],[3,3,28],[4,3,40]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,NF*4,o)});VAOS.push([vao,vbo])}
  PVAO=gl.createVertexArray();gl.bindVertexArray(PVAO);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
  glc.addEventListener('webglcontextlost',e=>{e.preventDefault();saveBest()});glc.addEventListener('webglcontextrestored',()=>location.reload())}
function fbos(w,h,aa){const key=w+'x'+h+'x'+aa;if(key===fbKey)return;fbKey=key;fbW=w;fbH=h;[msFB,rsFB].forEach(f=>f&&gl.deleteFramebuffer(f));[msC,msD].forEach(r=>r&&gl.deleteRenderbuffer(r));if(rsT)gl.deleteTexture(rsT);
  const sm=Math.min(aa,gl.getParameter(gl.MAX_SAMPLES)),rb=(f,a)=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,sm,f,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,r);return r};
  msFB=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,msFB);msC=rb(gl.RGBA8,gl.COLOR_ATTACHMENT0);msD=rb(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT);
  rsFB=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,rsFB);rsT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,rsT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);
  [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(p=>gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR));[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(p=>gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE));
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,rsT,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
function texArray(w,h,n,draw,wrap){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.floor(Math.log2(Math.max(w,h)))+1,gl.RGBA8,w,h,n);
  for(let i=0;i<n;i++)gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,w,h,1,gl.RGBA,gl.UNSIGNED_BYTE,draw(i));gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(p=>gl.texParameteri(gl.TEXTURE_2D_ARRAY,p,wrap));
  const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x)gl.texParameterf(gl.TEXTURE_2D_ARRAY,x.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return t}
/* the canvas matches the screen; only the 3D picture behind it changes resolution */
function resize(){W=Math.max(1,innerWidth);H=Math.max(1,innerHeight);const d=Math.min(2,devicePixelRatio||1);glc.width=Math.round(W*d);glc.height=Math.round(H*d)}
addEventListener('resize',resize);resize();

/* ================= ADVERTISING SLOTS ================= */
/* one artwork per wall: right, bottom, left, top. Change ad-slots.json to replace any of them on its own. */
const SLOTS=['right','bottom','left','top'],AD={across:[3.3,2.3,3.3,2.3],long:11},adArt=[null,null,null,null];
function adPanel(i){const S=1024,o=document.createElement('canvas');o.width=o.height=S;const g=o.getContext('2d'),side=i%2===0,w=side?1100:460,h=side?660:1100;g.scale(S/w,S/h);
  g.fillStyle='#ffd400';g.fillRect(0,0,w,h);const m=34;
  if(adArt[i]){const a=adArt[i],bw=w-2*m,bh=h-2*m,k=Math.max(bw/a.width,bh/a.height),sw=bw/k,sh=bh/k;g.drawImage(a,(a.width-sw)/2,(a.height-sh)/2,sw,sh,m,m,bw,bh)}
  g.strokeStyle='#111';g.lineWidth=5;g.strokeRect(m,m,w-2*m,h-2*m);
  if(!adArt[i]){g.fillStyle='#111';g.textAlign='center';g.textBaseline='alphabetic';g.save();g.translate(w/2,h/2);if(!side)g.scale(1,2.15);g.font='700 '+(side?330:215)+'px Georgia,"Times New Roman","Noto Serif",serif';g.fillText('AD',0,side?115:75);g.restore()}
  return o}
function refreshAd(i){gl.bindTexture(gl.TEXTURE_2D_ARRAY,adTex);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,1024,1024,1,gl.RGBA,gl.UNSIGNED_BYTE,adPanel(i));gl.generateMipmap(gl.TEXTURE_2D_ARRAY)}
if(gl){adTex=texArray(1024,1024,4,adPanel,gl.CLAMP_TO_EDGE);
  fetch('ad-slots.json').then(r=>r.ok?r.json():{}).then(cfg=>SLOTS.forEach((s,i)=>{const src=cfg[s]&&cfg[s].image;if(!src)return;const im=new Image();im.onload=()=>{adArt[i]=im;refreshAd(i)};im.onerror=()=>console.warn('ad-slots: cannot load',s,src);im.src=src})).catch(()=>{})}

/* ================= NEON CITY TEXTURES (made only when the event opens) ================= */
const CHP=[
  {name:'AWAKENING',base:[7,6,20],fog:[16,10,44],glow:[130,90,255],n1:[0,240,255],n2:[255,42,170],win:[[255,196,120],[0,240,255],[255,42,170],[170,150,255]],top:[16,16,32],side:[8,8,18],rain:[170,210,255]},
  {name:'CHAOS',base:[12,4,6],fog:[46,8,10],glow:[255,80,30],n1:[255,46,60],n2:[255,170,40],win:[[255,170,60],[255,60,60],[255,226,150]],top:[22,10,12],side:[12,5,6],rain:[255,150,90]},
  {name:'DESPAIR',base:[3,7,13],fog:[6,16,32],glow:[60,120,210],n1:[90,170,255],n2:[190,205,235],win:[[120,170,230],[200,220,255]],top:[10,16,26],side:[5,8,14],rain:[150,190,235]},
  {name:'FINALE',base:[10,8,18],fog:[56,38,78],glow:[255,226,196],n1:[255,220,160],n2:[0,240,255],win:[[255,240,200],[0,240,255],[255,42,170]],top:[24,20,34],side:[12,10,18],rain:[255,240,220]}];
const TEXW=512,TEXH=1024,TPU=TEXH/24;
function facade(pal,seed){const o=document.createElement('canvas');o.width=TEXW;o.height=TEXH;const g=o.getContext('2d'),Rn=mul(seed),wc=pal.win,pick=a=>a[Math.floor(Rn()*a.length)];
  g.fillStyle=rgb(pal.base);g.fillRect(0,0,TEXW,TEXH);
  let x=0;while(x<TEXW){const bw=50+Rn()*110,sh=.35+Rn()*.9;g.fillStyle=rgb(pal.base.map(v=>v*sh+3));g.fillRect(x+2,0,bw-4,TEXH);
    const fh=12+Math.floor(Rn()*8),cw=7+Math.floor(Rn()*5),dens=Rn()<.3?.01:.03+Rn()*.13,wcol=pick(wc);
    for(let y=0;y<TEXH;y+=fh){g.fillStyle='rgba(0,0,0,.5)';g.fillRect(x+2,y,bw-4,2);for(let xx=x+5;xx<x+bw-6;xx+=cw)if(Rn()<dens){g.fillStyle=rgb(Rn()<.8?wcol:pick(wc),.25+Rn()*.6);g.fillRect(xx,y+4,cw-3,fh-7)}}
    for(let y=Math.floor(Rn()*200);y<TEXH;y+=120+Math.floor(Rn()*200)){g.fillStyle='rgba(0,0,0,.75)';g.fillRect(x,y,bw,9);if(Rn()<.5){g.fillStyle=rgb(Rn()<.5?pal.n1:pal.n2);g.fillRect(x,y+9,bw,2)}}
    x+=bw}
  for(let i=0;i<5;i++){const xx=Rn()*TEXW,y0=Rn()*TEXH,len=100+Rn()*500,col=Rn()<.5?pal.n1:pal.n2;g.fillStyle=rgb(col,.16);g.fillRect(xx-5,y0,13,len);g.fillStyle=rgb(mixC(col,[255,255,255],.45));g.fillRect(xx,y0,3,len)}
  g.shadowBlur=14;for(let i=0;i<7;i++){const sx=Rn()*(TEXW-50),sy=Rn()*(TEXH-260),col=Rn()<.5?pal.n1:pal.n2,n=3+Math.floor(Rn()*5),bw=30+Rn()*14;g.shadowColor='transparent';g.fillStyle='rgba(0,0,0,.9)';g.fillRect(sx-6,sy-6,bw+12,n*34+12);
    g.shadowColor=rgb(col);g.strokeStyle=rgb(col);g.lineWidth=2;g.strokeRect(sx-3,sy-3,bw+6,n*34+6);g.fillStyle=rgb(mixC(col,[255,255,255],.35));
    for(let k=0;k<n;k++){const gy=sy+k*34;for(let q=0;q<4;q++){if(Rn()<.5)g.fillRect(sx+3+Rn()*(bw-18),gy+3+Rn()*22,5+Rn()*12,3);else g.fillRect(sx+3+Rn()*(bw-8),gy+3+Rn()*12,3,7+Rn()*14)}}}
  for(let i=0;i<4;i++){const sx=Rn()*(TEXW-60),sy=Rn()*(TEXH-40),col=Rn()<.5?pal.n1:pal.n2;g.shadowColor=rgb(col);g.fillStyle=rgb(mixC(col,[255,255,255],.25));g.fillRect(sx,sy,40+Rn()*60,3)}
  g.shadowBlur=0;g.shadowColor='transparent';
  g.strokeStyle='rgba(0,0,0,.85)';g.lineWidth=3;for(let i=0;i<6;i++){const y=Rn()*TEXH;g.beginPath();g.moveTo(0,y);g.quadraticCurveTo(TEXW/2,y+40+Rn()*80,TEXW,y+Rn()*40);g.stroke()}
  return o}



function moonTex(){const o=document.createElement('canvas');o.width=TEXW;o.height=TEXH;const g=o.getContext('2d'),Rn=mul(777);g.fillStyle='#86858a';g.fillRect(0,0,TEXW,TEXH);
  const wrap=(x,y,r,f)=>{for(const dx of[-TEXW,0,TEXW])for(const dy of[-TEXH,0,TEXH])if(x+dx>-r&&x+dx<TEXW+r&&y+dy>-r&&y+dy<TEXH+r)f(x+dx,y+dy)};
  for(let i=0;i<12;i++){const x=Rn()*TEXW,y=Rn()*TEXH,r=60+Rn()*160;wrap(x,y,r,(X,Y)=>{const gr=g.createRadialGradient(X,Y,0,X,Y,r);gr.addColorStop(0,'rgba(50,50,58,.32)');gr.addColorStop(1,'rgba(50,50,58,0)');g.fillStyle=gr;g.fillRect(X-r,Y-r,2*r,2*r)})}
  for(let i=0;i<14000;i++){const v=95+Rn()*90|0;g.fillStyle=`rgba(${v},${v},${v+3},.22)`;g.fillRect(Rn()*TEXW,Rn()*TEXH,1+Rn()*2,1+Rn()*2)}
  /* craters: shadowed floor on the light side, lit rim on the far side */
  for(let i=0;i<170;i++){const x=Rn()*TEXW,y=Rn()*TEXH,r=2+Math.pow(Rn(),2.6)*46;wrap(x,y,r*1.3,(X,Y)=>{
    g.fillStyle='rgba(40,40,46,.28)';g.beginPath();g.arc(X,Y,r,0,TAU);g.fill();
    const sh=g.createRadialGradient(X-r*.35,Y-r*.35,r*.1,X,Y,r);sh.addColorStop(0,'rgba(25,25,30,.45)');sh.addColorStop(1,'rgba(25,25,30,0)');g.fillStyle=sh;g.beginPath();g.arc(X,Y,r,0,TAU);g.fill();
    g.strokeStyle='rgba(210,210,215,.35)';g.lineWidth=Math.max(1,r*.12);g.beginPath();g.arc(X,Y,r,Math.PI*-.15,Math.PI*.85);g.stroke()})}
  return o}

function openCity(){if(!gl||facTex)return;PE=prog(VSRC,FSRC);facTex=texArray(TEXW,TEXH,9,i=>i<8?facade(CHP[i>>1],i%2?202+(i>>1)*29:101+(i>>1)*17):moonTex(),gl.REPEAT)}

/* ================= STATE ================= */
/* st: home balls play pause dead | ehome eplay epause edead eend */
let st='home',time=0,shake=0,flash=0,glitchT=0,dim=.1,bank=0,fovNow=66,auto=false,hold=false;
let P={x:0,y:0,vx:0,vy:0},aim={x:0,y:0};
const inEvent=()=>st[0]==='e',keys={L:0,R:0,U:0,D:0};
/* --- endless run: only these values are reset between runs */
let back=0,run=null,best=+(ls('hal-endless-best')||0),newBest=false,deadAt=0;
/* life: a ring round the ball. A bump costs a third of it, lights refill it. Only a bump with the ring empty ends the run. */
const BUMP=1/3,REFILL=t=>1/(140+t);                         // the deeper, the slower it refills
const beatPhase=()=>{const h=Sound.heard;return h===null?0:(EN.BEAT-h%EN.BEAT)%EN.BEAT};      // the first beat after this moment
function newRun(demo){saveLights();counted=0;bestSaid=false;bits.length=0;run={t:0,z:0,demo,life:1,lights:0,safe:0,charge:0,flow:0,fresh:-1,course:EN.create((Math.random()*2**31)|0,demo?0:beatPhase()),zone:-1};P={x:0,y:0,vx:0,vy:0};aim={x:0,y:0};bank=0;back=0;newBest=false;fx.length=0;tail.length=0}
function startRun(){newRun(false);shake=0;flash=0;st='play';Quality.rest();ui()}
function saveBest(){if(run&&!run.demo&&run.z>best){best=Math.floor(run.z);ls('hal-endless-best',String(best));return true}return false}
function die(){st='dead';saveLights();deadAt=performance.now();newBest=saveBest();Sound.over();buzz(30);ui()}
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
/* balls: every light ever collected counts towards the next one */
const NEED=[0,150,400,800,1400,2200,3200,4500,6000,8000,10500,13500];
let total=+(ls('hal-lights')||0),ball=cl(+(ls('hal-ball')||0),0,NEED.length-1),counted=0,bestSaid=false;
const owned=()=>{let n=0;while(n<NEED.length&&NEED[n]<=total)n++;return n};
function saveLights(){if(run&&!run.demo){total+=run.lights-counted;counted=run.lights}ls('hal-lights',String(total));ls('hal-ball',String(ball))}
function setBall(i){ball=i;ls('hal-ball',String(i));if(gl)loadSkin()}
function gainLight(n){const had=owned();run.lights+=n;total+=n;counted=run.lights;if(owned()>had){setBall(owned()-1);run.fresh=ball;saveLights();toast('새 공이 생겼어요');Sound.chord()}}
/* flow: a long line of lights charges the ball; for a few bars it then goes straight through everything */
const CHARGE=85,FLOW=EN.BEAT*16;
const bits=[];
function burst(L,n){const rs=[];for(const b of L.boxes){if(b.rot){const a=EN.ang(b,run.t);for(let u=-5;u<=5;u++)rs.push([u*Math.cos(a),u*Math.sin(a)])}else{const q=EN.rect(b,run.t);for(let x=q[0]+.5;x<q[1];x++)for(let y=q[2]+.5;y<q[3];y++)rs.push([x,y])}}
  for(let i=rs.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[rs[i],rs[j]]=[rs[j],rs[i]]}
  for(const[x,y]of rs.slice(0,n)){if(Math.abs(x)>EN.HX||Math.abs(y)>EN.HY)continue;const d=Math.hypot(x-P.x,y-P.y)||1;bits.push({x,y,z:L.z0,vx:(x-P.x)/d*(2+Math.random()*3),vy:(y-P.y)/d*(2+Math.random()*3),t:0,d:.45+Math.random()*.3,r:.28+Math.random()*.2,a:Math.random()*3})}}
const fx=[],tail=[];                                            // short-lived rings, and where the ball has just been
function bump(L){if(run.t<run.flow){L.broken=run.t;L.gone=true;burst(L,34);Sound.smash();buzz(10);return}
  L.broken=run.t;run.charge*=.5;burst(L,8);run.safe=run.t+.9;fx.push({x:P.x,y:P.y,z:L.z0,t:0,d:.5,r0:.5,r1:1.7,c:'obs'});if(run.life<.01)return die();run.life=Math.max(0,run.life-BUMP);if(run.life<.01)run.life=0;Sound.bump();buzz(18)}
function goHome(){Sound.stopSong();Sound.event(false);Sound.resume();newRun(true);st='home';ui()}
/* --- event */
let TL=null,song=null,songErr='',hits=0,simT=0,lastT=0,endT=0,deadT=0,tFreeze=0,lastCP=null,cpMode=ls('hal-cp')==='1',pulse=0,loading=false;const cidx=[0,0,0,0];
const gameTime=()=>{const t=Sound.songTime;return t===null?simT:t};
async function openEvent(){st='ehome';Sound.event(true);P={x:0,y:0,vx:0,vy:0};ui();if(TL&&song){return}
  loading=true;songErr='';ui();await new Promise(r=>setTimeout(r,30));openCity();
  try{const m=await(await fetch('media/manifest.json')).json(),d=await(await fetch('media/'+m.analysis)).json();
    song={name:m.course||m.soundtrack.replace(/\.[^.]+$/,''),dur:d.dur,per:d.per,chap:d.chap,beats:d.beats,buf:null};TL=EV.buildTimeline(song);
    if(!m.soundtrack)Sound.event(false);      // released without the song: the main beat plays on
    else try{const r=await fetch('media/'+encodeURIComponent(m.soundtrack));if(!r.ok)throw new Error(r.status);song.buf=await Sound.decode(await r.arrayBuffer())}catch(e){console.warn('event song',e);songErr='노래를 불러오지 못해 소리 없이 진행돼요'}}
  catch(e){console.error(e);songErr='이벤트를 불러오지 못했어요. 인터넷에 연결한 뒤 다시 열어 주세요';song=null;TL=null}
  loading=false;ui()}
function closeEvent(){if(song)song.buf=null;song=null;goHome()}       // the decoded song is large: free it
function eventAt(t0,q){const c0=q?cellC(q):[0,0];P={x:c0[0],y:c0[1],vx:0,vy:0};aim={x:P.x,y:P.y};bank=0;cidx.fill(0);simT=lastT=t0;Sound.playSong(song&&song.buf,t0);for(const l of TL.L)l.done=l.t<=t0+1e-6;st='eplay';ui()}
function startEvent(){if(!TL||loading||adBusy)return;const go=()=>{hits=0;lastCP=null;eventAt(0,null)};
  if(st==='eend'&&window.HalcyonAds?.enabled){adBusy=true;HalcyonAds.completedRun().finally(()=>{adBusy=false;go()})}else go()}
let adBusy=false;

/* ================= STEERING =================
   The fall follows the finger: where you press does not matter, only how far you drag. */
let drag=null;
const unit=()=>Math.min(W*.94/EN.NX,H*.79/EN.NY);                // pixels per unit at the ball: the whole shaft is always in view
function gain(){return inEvent()?2*HW/(Math.min(W,460)*.8):1.3/unit()}   // the ball travels a little further than the finger
const limits=()=>inEvent()?[HW-R,HW-R]:[EN.HX-EN.R,EN.HY-EN.R];
function pressDrag(e){if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};aim.x=P.x;aim.y=P.y;try{glc.setPointerCapture(e.pointerId)}catch(_){}}
function moveDrag(e){if(!drag||drag.id!==e.pointerId)return;const g=gain(),[lx,ly]=limits();aim.x=cl(aim.x+(e.clientX-drag.x)*g,-lx,lx);aim.y=cl(aim.y+(e.clientY-drag.y)*g,-ly,ly);drag.x=e.clientX;drag.y=e.clientY}
function endDrag(e){if(drag&&(!e||drag.id===e.pointerId))drag=null}
function steer(dt,bot){const[lx,ly]=limits(),ev=inEvent(),kx=keys.R-keys.L,ky=keys.D-keys.U,ox=P.x,oy=P.y;
  if(bot){const d=Math.hypot(bot[0]-P.x,bot[1]-P.y),s=Math.min(d,(ev?6.4:7.6)*dt);if(d>1e-4){P.x+=(bot[0]-P.x)/d*s;P.y+=(bot[1]-P.y)/d*s}aim.x=P.x;aim.y=P.y}
  else if(kx||ky||P.key){const vm=ev?VMAX:9,n=kx&&ky?Math.SQRT1_2:1,ac=(ev?44:80)*dt;P.key=true;P.kx=(P.kx||0)+cl(kx*vm*n-(P.kx||0),-ac,ac);P.ky=(P.ky||0)+cl(ky*vm*n-(P.ky||0),-ac,ac);P.x+=P.kx*dt;P.y+=P.ky*dt;if(!kx&&!ky&&Math.abs(P.kx)+Math.abs(P.ky)<.05)P.key=false;aim.x=P.x;aim.y=P.y}
  else{const k=1-Math.exp(-dt*30),dx=(aim.x-P.x)*k,dy=(aim.y-P.y)*k,d=Math.hypot(dx,dy),m=(ev?14:26)*dt,f=d>m?m/d:1;P.x+=dx*f;P.y+=dy*f}
  P.x=cl(P.x,-lx,lx);P.y=cl(P.y,-ly,ly);const s=Math.min(1,dt*16);P.vx+=((P.x-ox)/dt-P.vx)*s;P.vy+=((P.y-oy)/dt-P.vy)*s}

/* ================= ONE TICK ================= */
function tick(dt){time+=dt;shake=Math.max(0,shake-dt*1.3);flash=Math.max(0,flash-dt*3.2);glitchT=Math.max(0,glitchT-dt);
  const wantDim=st==='home'?.1:st==='balls'?.62:st==='pause'?.45:st==='dead'?.66:st==='ehome'||st==='epause'||st==='eend'?.55:0;dim+=(wantDim-dim)*Math.min(1,dt*(wantDim?9:16));
  if(inEvent()){if(TL)tickEvent(dt);return}
  for(let i=fx.length-1;i>=0;i--)if((fx[i].t+=dt)>fx[i].d)fx.splice(i,1);
  if(st==='pause'||st==='dead')return;
  const C=run.course;run.t+=dt;
  /* stay on the beat: the music leads, the fall follows by amounts too small to see */
  const h=run.demo?null:Sound.heard;if(h!==null){const b=EN.BEAT;let e=(h-(run.t-C.phase))%b;if(e<0)e+=b;if(e>b/2)e-=b;run.t+=cl(e*dt*1.2,-dt*.25,dt*.25)}
  run.z=EN.zAt(run.t);C.extend(run.z+170);C.trim(run.z-6);let next=null;for(const L of C.layers)if(!L.done){next=L;break}
  let botNow=null;if((run.demo||auto)&&next){botNow=EN.cell(next.q[0],next.q[1]);for(const d of C.dots)if(d.t>run.t+.05){botNow=[d.x,d.y];break}}steer(dt,hold?[P.x,P.y]:botNow);
  for(const L of C.layers){if(L.done)continue;if(L.t>run.t)break;L.done=true;L.passed=run.t;if(EN.clear(L,L.t,P.x,P.y)<EN.R&&(run.t>run.safe||run.t<run.flow)){if(run.demo){L.broken=run.t;continue}bump(L);if(st==='dead')return}}
  for(const d of C.dots){if(d.t>run.t+.03)break;if(d.got)continue;d.got=1;const inFlow=run.t<run.flow;if(Math.hypot(d.x-P.x,d.y-P.y)<(inFlow?2.6:.95)){d.got=2;run.life=Math.min(1,run.life+REFILL(run.t)*(inFlow?2:1));if(!run.demo){gainLight(inFlow?2:1);if(!inFlow&&++run.charge>=CHARGE){run.charge=0;run.flow=run.t+FLOW;run.safe=run.flow+.8;Sound.flow()}}fx.push({x:d.x,y:d.y,z:d.z,t:0,d:.32,r0:.2,r1:.75,c:'light'});if(!run.demo)Sound.light(.5-d.y/10)}}
  tail.push(P.x,P.y,run.z);while(tail.length>3&&tail[2]<run.z-3.4)tail.splice(0,3);
  for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.t>b.d)bits.splice(i,1)}
  if(!run.demo&&!bestSaid&&best>100&&run.z>best){bestSaid=true;toast('최고 기록');Sound.chord()}
  const zn=Math.floor(run.z/ZONE);if(zn!==run.zone){if(run.zone>=0&&!run.demo)Sound.chord();run.zone=zn}
  if(run.demo&&run.t>60)newRun(true)}
const eSpeed=T=>(TL.zAt(T+.05)-TL.zAt(T))/.05;
function tickEvent(dt){
  const t=st==='eplay'?gameTime():time;let q=0;for(const b of TL.beats){if(b>t)break;q=b}pulse=Math.exp(-(t-q)*7);if(st==='epause')return;
  if(st==='eplay'){simT+=dt;const t=gameTime();let nx=null;if(auto)for(const l of TL.L)if(l.t>t-.02){nx=l;break}steer(dt,hold?[P.x,P.y]:nx?cellC(nx.q):null);
    for(const L of TL.L){if(L.done||L.t>t)continue;if(L.t<lastT-.5){L.done=true;continue}L.done=true;let m=9,hit=false;
      for(const b of L.boxes){const r=boxRect(b,L.t);if(r[1]<=r[0]||r[3]<=r[2])continue;if(hitR(r,P.x,P.y,R))hit=true;const dx=Math.max(r[0]-P.x,0,P.x-r[1]),dy=Math.max(r[2]-P.y,0,P.y-r[3]);m=Math.min(m,Math.hypot(dx,dy))}
      if(hit){tFreeze=t;hits++;shake=.4;flash=.7;glitchT=.7;Sound.hit();Sound.stopSong();st='edead';deadT=0;back=0;ui();return}else if(m<R+.3)Sound.near()}
    for(const cp of TL.CP)if(cp.t>lastT&&cp.t<=t&&(!lastCP||cp.t>lastCP.t)){lastCP=cp;if(cpMode){toast('체크포인트');Sound.cp()}}
    if(lastT<TL.C[3]&&t>=TL.C[3])toast('달');
    lastT=t;if(t>=TL.D){st='eend';endT=0;window.HalcyonAds?.warmup();Sound.stopSong();const bk='hal-best3'+(cpMode?'c':''),b0=ls(bk);if(b0===null||hits<+b0)ls(bk,String(hits));ui()}}
  else if(st==='eend')endT+=dt;
  else if(st==='edead'){deadT+=dt;back+=(5-back)*Math.min(1,dt*7);if(deadT>.9){const cp=cpMode?lastCP:null;if(!cp)lastCP=null;eventAt(cp?cp.t:0,cp?cp.q:null)}}
  const bank=0;fovNow=80}      // no tilting and no zooming with speed: both make people sick
const eventT=()=>st==='ehome'?8+(time*.8)%60:st==='edead'?tFreeze:st==='eend'?TL.D:gameTime();

/* ================= GEOMETRY ================= */
function pushV(p,uu,vv,ax,ay,col,m,l1,l2){if(vn>=MAXV)return;const o=vn*NF;VB[o]=p[0];VB[o+1]=p[1];VB[o+2]=p[2]-ZO;VB[o+3]=uu;VB[o+4]=vv;VB[o+5]=ax;VB[o+6]=ay;VB[o+7]=col[0];VB[o+8]=col[1];VB[o+9]=col[2];VB[o+10]=m;VB[o+11]=l1;VB[o+12]=l2;vn++}
const QI=[0,1,2,0,2,3];
function quad(p,uv,ax,col,m,l1,l2){for(const i of QI)pushV(p[i],uv[i*2],uv[i*2+1],ax[i*2],ax[i*2+1],col,m,l1,l2)}
const wp=(s,a,z,r)=>s===0?[HW+r,a,z]:s===1?[a,HW+r,z]:s===2?[-HW-r,a,z]:[a,-HW-r,z];
const Z8=[0,0,0,0,0,0,0,0];
/* a solid with lit edges; faces carry their size so the shader can find the edges */
function face(p,w,h,col,glow,ob=0){quad(p,[w,h,w,h,w,h,w,h],[0,0,w,0,w,h,0,h],col,2,glow,ob)}
function box(x0,x1,y0,y1,z0,z1,col,colS,g1,g2,ob=0){const w=x1-x0,h=y1-y0,d=z1-z0;
  face([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],w,h,col,g1,ob);
  face([[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]],h,d,colS,g2,ob);face([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],h,d,colS,g2,ob);
  face([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],w,d,colS,g2,ob);face([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],w,d,colS,g2,ob)}
function lbox(s,a0,a1,r0,r1,z0,z1,col,colS,g1,g2){if(s===0)box(HW+r0,HW+r1,a0,a1,z0,z1,col,colS,g1,g2);else if(s===2)box(-HW-r1,-HW-r0,a0,a1,z0,z1,col,colS,g1,g2);
  else if(s===1)box(a0,a1,HW+r0,HW+r1,z0,z1,col,colS,g1,g2);else box(a0,a1,-HW-r1,-HW-r0,z0,z1,col,colS,g1,g2)}
function wallQuad(s,sg2,z0,z1,r,shade){const a0=-HW-E,a1=HW+E,p=[wp(s,a0,z0,r),wp(s,a1,z0,r),wp(s,a1,z1,r),wp(s,a0,z1,r)];
  const U=a=>(a+HW)/(2*HW)+sg2.u0,V=z=>z/24,uv=[U(a0),V(z0),U(a1),V(z0),U(a1),V(z1),U(a0),V(z1)];
  quad(p,uv,Z8,[shade,shade,shade],0,sg2.tex,0)}
const DARK=[.05,.05,.07],DARKS=[.025,.025,.035];
function buildCityGeo(zc){const z1v=zc+FAR;
  for(let s=0;s<4;s++){const segs=TL.city[s];let i=Math.min(cidx[s],segs.length-1);while(i>0&&segs[i].z1>zc-2)i--;while(i<segs.length-1&&segs[i].z1<zc-2)i++;cidx[s]=i;
    const shade=s%2?.8:1;let prev=i>0?segs[i-1]:null;
    for(;i<segs.length;i++){const g=segs[i];if(g.z0>z1v)break;
      if(g.kind==='gap'){
        face([wp(s,-HW-E,g.z1,0),wp(s,HW+E,g.z1,0),wp(s,HW+E,g.z1,10),wp(s,-HW-E,g.z1,10)],2*HW+2*E,10,DARK,.45);
        for(const rf of g.roof)lbox(s,rf.a0,rf.a1,rf.r0,rf.r1,g.z1-rf.h,g.z1,DARK,DARKS,.35,0);
        for(const bm of g.beams)lbox(s,-HW-E-3,HW+E+3,bm.r,bm.r+bm.t,bm.z,bm.z+bm.t,[.015,.015,.02],[.01,.01,.015],0,0);
        const zA=g.z0-30,zB=g.z1+45,p=[wp(s,-70,zA,g.rb),wp(s,70,zA,g.rb),wp(s,70,zB,g.rb),wp(s,-70,zB,g.rb)];
        quad(p,[-70/22,zA/34,70/22,zA/34,70/22,zB/34,-70/22,zB/34],Z8,[.55,.55,.6],0,g.bdTex,0)}
      else{wallQuad(s,g,g.z0,g.z1,g.r,shade);
        if(prev&&prev.kind!=='gap'&&Math.abs(prev.r-g.r)>.01){const ra=Math.min(prev.r,g.r),rb=Math.max(prev.r,g.r);face([wp(s,-HW-E,g.z0,ra),wp(s,HW+E,g.z0,ra),wp(s,HW+E,g.z0,rb),wp(s,-HW-E,g.z0,rb)],2*HW+2*E,rb-ra,DARK,.7)}
        for(const b of g.det)lbox(s,b.a0,b.a1,.05,g.r,b.zb,b.zb+.16,DARK,DARKS,.5,.2)}
      prev=g}}}
function buildLayers(T,zc){for(const L of TL.L){if(L.z1<zc+.02||L.z0>zc+FAR*1.3)continue;const moon=L.ch===3;
  for(const b of L.boxes){const r=boxRect(b,T);if(r[1]<=r[0]||r[3]<=r[2])continue;const mv=!!b.mv;
    box(r[0],r[1],r[2],r[3],L.z0,L.z1,mv?[.22,.02,.05]:moon?[.34,.34,.37]:[.03,.03,.045],mv?[.12,.01,.03]:moon?[.15,.15,.17]:[.015,.015,.025],mv?1.3:moon?.45:1,.25,1)}}}
/* the moon below: a lit disc that grows until it is the whole ground */
function buildMoon(){const z=TL.zMoon,R0=300,n=72;for(let i=0;i<n;i++){const a0=i/n*TAU,a1=(i+1)/n*TAU,p1=[Math.cos(a0)*R0,Math.sin(a0)*R0,z],p2=[Math.cos(a1)*R0,Math.sin(a1)*R0,z];
  pushV([0,0,z],0,0,0,0,[1,1,1],4,0,0);pushV(p1,p1[0]/90,p1[1]/90,Math.cos(a0),Math.sin(a0),[1,1,1],4,0,0);pushV(p2,p2[0]/90,p2[1]/90,Math.cos(a1),Math.sin(a1),[1,1,1],4,0,0)}}
const STARS=[];{const r=mul(4242);for(let i=0;i<340;i++){const x=r()*2-1,y=r()*2-1,z=.12+r()*.88,l=Math.hypot(x,y,z);STARS.push([x/l,y/l,z/l,1.2+r()*3.2])}}
function buildStars(eye,k){for(const q of STARS){const d=1900,c0=[eye[0]+q[0]*d,eye[1]+q[1]*d,eye[2]+q[2]*d],w=q[3];
  quad([[c0[0]-w,c0[1]-w,c0[2]],[c0[0]+w,c0[1]-w,c0[2]],[c0[0]+w,c0[1]+w,c0[2]],[c0[0]-w,c0[1]+w,c0[2]]],Z8,[.5,0,.5,0,.5,0,.5,0],[k*9,k*9.3,k*10],3,0,0)}}
function buildGates(zc){for(const cp of TL.CP){const z=TL.zAt(cp.t);if(z<zc+.3||z>zc+FAR)continue;const col=lastCP===cp?[0,.9,1]:[1,.8,.2];
  for(let s=0;s<4;s++)quad([wp(s,-HW,z,-.03),wp(s,HW,z,-.03),wp(s,HW,z+.35,-.03),wp(s,-HW,z+.35,-.03)],Z8,[0,0,0,0,1,0,1,0],col,3,0,0)}}
const streaks=[];for(let i=0;i<36;i++)streaks.push({s:i%4,a:0,z:-1e9,len:0});

function buildStreaks(zc,v,kk=1){if(kk<=0)return;const k=.35+v*.07;for(const d of streaks){if(d.z+d.len*k<zc+.3||d.z>zc+FAR){d.z=zc+(d.z<-1e8?Math.random()*FAR:FAR*.5+Math.random()*FAR*.5);d.a=-HW+Math.random()*2*HW;d.len=1+Math.random()*3}
    const L=d.len*k,w=.014,r=-.02;quad([wp(d.s,d.a-w,d.z,r),wp(d.s,d.a+w,d.z,r),wp(d.s,d.a+w,d.z+L,r),wp(d.s,d.a-w,d.z+L,r)],Z8,[0,0,0,0,1,0,1,0],accNow.map(x=>x*.55*kk),3,0,0)}}


/* ---- main shaft */
const mp=(s,a,z,r)=>s===0?[EN.HX+r,a,z]:s===1?[a,EN.HY+r,z]:s===2?[-EN.HX-r,a,z]:[a,-EN.HY-r,z];
const half=s=>s%2?EN.HX:EN.HY,MFAR=150,CAM=14,W1=[1,1,1];
/* colours: far = the light at the bottom, wall = the four sides, obs = obstacles, near = behind the numbers */
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
/* neighbours on the colour wheel, so that one melts into the next without turning grey on the way */
const ZONE=260,PAL=[
  {far:'#ffe6cf',wall:'#ff8f6b',obs:'#54205a',near:'#c9445e',light:'#ffffff'},      // apricot
  {far:'#ffe3ee',wall:'#f5789f',obs:'#45246f',near:'#b33a76',light:'#ffffff'},      // peony
  {far:'#f3e4ff',wall:'#b88af0',obs:'#35206f',near:'#7645b8',light:'#ffffff'},      // iris
  {far:'#dfe9ff',wall:'#7b9ff7',obs:'#252a74',near:'#405bc6',light:'#ffffff'},      // morning sky
  {far:'#d2f4ff',wall:'#3fb4e3',obs:'#133a70',near:'#1d78ae',light:'#ffffff'},      // pool
  {far:'#d8fff1',wall:'#35c9b4',obs:'#0b3c5d',near:'#0c7f8c',light:'#ffffff'},      // lagoon
  {far:'#eafbd0',wall:'#73c96a',obs:'#12493f',near:'#25825a',light:'#ffffff'},      // meadow
  {far:'#fff4cf',wall:'#eeb04b',obs:'#5a2a3c',near:'#b8692f',light:'#ffffff'},      // honey
  {far:'#ffc7a8',wall:'#7a3f8f',obs:'#ff7d7a',near:'#3d1f5e',light:'#fff2b8'},      // dusk
  {far:'#b9c8ff',wall:'#33459c',obs:'#ff86b0',near:'#18225e',light:'#fff2b8'},      // night
  {far:'#a9f0ff',wall:'#1f5f8c',obs:'#ffa45e',near:'#0e3157',light:'#fff2b8'},      // deep water
  {far:'#c6ffd9',wall:'#1d6f63',obs:'#f7b84e',near:'#0c3b3d',light:'#ffffff'},      // aurora
].map(p=>{const o={};for(const k in p)o[k]=hex(p[k]);return o});
function palette(z){const u=Math.max(0,z)/ZONE,i=Math.floor(u),k=cl((u-i-.88)/.12,0,1),a=PAL[i%PAL.length],b=PAL[(i+1)%PAL.length],s=k*k*(3-2*k),o={};for(const c in a)o[c]=mixC(a[c],b[c],s);return o}
const sh=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
function buildShaft(zc,C,pal){const SEG=12,k0=Math.floor((zc-1)/SEG),k1=Math.ceil((zc+MFAR)/SEG),S=[.97,.84,.97,1.05];
  for(let s=0;s<4;s++){const A=half(s);for(let k=k0;k<k1;k++){const z0=k*SEG,z1=z0+SEG,c=sh(pal.wall,S[s]*(k%2?1:.965));quad([mp(s,-A,z0,0),mp(s,A,z0,0),mp(s,A,z1,0),mp(s,-A,z1,0)],[0,0,1,0,1,1,0,1],Z8,c,0,0,0)}}
  for(const a of C.ads){if(a.z1<zc-1||a.z0>zc+MFAR)continue;for(let s=0;s<4;s++){const w=AD.across[s],p=[mp(s,-w,a.z0,-.03),mp(s,w,a.z0,-.03),mp(s,w,a.z1,-.03),mp(s,-w,a.z1,-.03)];
      /* each panel reads upright from where the player is */
      const uv=s===0?[1,0,1,1,0,1,0,0]:s===2?[0,0,0,1,1,1,1,0]:s===1?[0,1,1,1,1,0,0,0]:[0,0,1,0,1,1,0,1];quad(p,Z8,uv,W1,3,s,0)}}}
/* the parts of one side of a rectangle that no neighbour covers, so a wall made of blocks reads as one piece */
function open1(a,b,cov){let out=[[a,b]];for(const[c,d]of cov){const n=[];for(const[x,y]of out){if(d<=x||c>=y){n.push([x,y]);continue}if(c>x)n.push([x,c]);if(d<y)n.push([d,y])}out=n}return out.filter(e=>e[1]-e[0]>.02)}
function plate(rs,z0,z1,col,side,line,lw,al,mv){const e=.01,flat=al<1;
  for(const r of rs){const w=r[1]-r[0],h=r[3]-r[2];quad([[r[0],r[2],z0],[r[1],r[2],z0],[r[1],r[3],z0],[r[0],r[3],z0]],Z8,[r[0],r[2],r[1],r[2],r[1],r[3],r[0],r[3]],col,2,mv,al)}
  for(let i=0;i<rs.length;i++){const r=rs[i];for(let s=0;s<4;s++){const vert=s<2,at=r[s],up=s%2===1;if(Math.abs(at)>=(vert?EN.HX:EN.HY)-.02)continue;
      const cov=[];for(let j=0;j<rs.length;j++){if(j===i)continue;const o=rs[j],lo=vert?o[0]:o[2],hi=vert?o[1]:o[3];if(up?lo<=at+e&&hi>at+e:hi>=at-e&&lo<at-e)cov.push(vert?[o[2],o[3]]:[o[0],o[1]])}
      for(const[a,b]of open1(vert?r[2]:r[0],vert?r[3]:r[1],cov)){const q=(x,y,z)=>vert?[x,y,z]:[y,x,z],d=up?-lw:lw,a1=a-(Math.abs(a)>=(vert?EN.HY:EN.HX)-.02?0:0),b1=b;
        if(!flat)quad([q(at,a1,z0),q(at,b1,z0),q(at,b1,z1),q(at,a1,z1)],Z8,Z8,side,2,0,1);
        quad([q(at,a1,z0-.02),q(at,b1,z0-.02),q(at+d,b1,z0-.02),q(at+d,a1,z0-.02)],Z8,Z8,line,1,.45,al)}}}}
function rplate(b,t,z0,z1,col,side,line,lw,al){const a=EN.ang(b,t),c=Math.cos(a),s=Math.sin(a),pt=(u,v,z)=>[u*c-v*s,u*s+v*c,z],l=b.hl,w=b.hw;
  quad([pt(-l,-w,z0),pt(l,-w,z0),pt(l,w,z0),pt(-l,w,z0)],Z8,[-l,-w,l,-w,l,w,-l,w],col,2,1,al);
  for(const v of[-w,w]){if(al>=1)quad([pt(-l,v,z0),pt(l,v,z0),pt(l,v,z1),pt(-l,v,z1)],Z8,Z8,side,2,0,1);const d=v<0?lw:-lw;quad([pt(-l,v,z0-.02),pt(l,v,z0-.02),pt(l,v+d,z0-.02),pt(-l,v+d,z0-.02)],Z8,Z8,line,1,.45,al)}}
function layer(L,t,pal,first,al){const col=first?pal.obs:mixC(pal.obs,pal.wall,.12),side=mixC(pal.obs,pal.wall,.38),line=first?W1:mixC(pal.wall,W1,.45),lw=first?.085:.06;
  const rs=[];for(const b of L.boxes){if(b.rot){rplate(b,t,L.z0,L.z1,col,side,line,lw,al);continue}const r=EN.rect(b,t);if(r[1]-r[0]>.01&&r[3]-r[2]>.01)rs.push(r)}
  if(rs.length)plate(rs,L.z0,L.z1,col,side,line,lw,al,L.moves?1:0)}
const disc=(x,y,z,r,col,m,a,b)=>quad([[x-r,y-r,z],[x+r,y-r,z],[x+r,y+r,z],[x-r,y+r,z]],Z8,[-1,-1,1,-1,1,1,-1,1],col,m,a,b);
/* everything see-through, far to near */
let airN=0;
function buildAir(t,z,C,pal){const obsL=mixC(pal.obs,W1,.25);
  for(let i=C.dots.length-1;i>=0;i--){const d=C.dots[i];if(d.got||d.z<z-.5||d.z>z+75)continue;disc(d.x,d.y,d.z,.5,pal.light,5,cl((z+75-d.z)/25,0,1),0)}
  if(st!=='dead'){let nx=null;for(const L of C.layers)if(!L.done){nx=L;break}
    /* where the ball will meet the next obstacle */
    if(nx&&nx.z0-z<30){const ok=EN.clear(nx,nx.t,P.x,P.y)>=EN.R,a=cl((30-(nx.z0-z))/8,0,1);if(!run.demo&&t>run.flow)disc(P.x,P.y,nx.z0-.04,.5,ok?W1:[1,.36,.3],6,2,a*(ok?.55:.95))}}
  for(const L of C.layers){if(L.passed===undefined||L.gone)continue;const a=1-(z-L.z0)/(L.broken?4:2);if(a>0)layer(L,t,pal,false,Math.min(.92,a)*(L.broken?.8:1))}
  const n=tail.length/3;if(!run.demo)for(let i=0;i<n-1;i++){const a=i*3,b=a+3,u0=i/n,u1=(i+1)/n,w0=.3*u0,w1=.3*u1;quad([[tail[a]-w0,tail[a+1],tail[a+2]-.02],[tail[a]+w0,tail[a+1],tail[a+2]-.02],[tail[b]+w1,tail[b+1],tail[b+2]-.02],[tail[b]-w1,tail[b+1],tail[b+2]-.02]],Z8,Z8,W1,1,0,.3*u1)}
  for(const b of bits){const k=b.t/b.d,q=b.r*(1-k*.6),c=Math.cos(b.a+k)*q,s=Math.sin(b.a+k)*q,Zb=Math.max(z-2,b.z);quad([[b.x-c,b.y-s,Zb],[b.x+s,b.y-c,Zb],[b.x+c,b.y+s,Zb],[b.x-s,b.y+c,Zb]],Z8,Z8,mixC(pal.obs,W1,.18),1,0,(1-k)*.9)}
  airN=vn;if(run.demo)return;
  const left=run.flow-t,inFlow=left>0,glow=inFlow?1.6*cl(left/1.2,.35,1)*(1+.06*Math.sin(t*13)):run.charge/CHARGE*1.15;
  if(glow>.05)disc(P.x,P.y,z-.045,.55+glow,pal.light,7,inFlow?.48:.36,0);
  const blink=run.t<run.safe&&!inFlow&&st==='play'?.55+.45*Math.cos((run.safe-run.t)*26):1;
  {const a=t*.9,c=Math.cos(a),s=Math.sin(a),q=.42,uv=[-1,-1,1,-1,1,1,-1,1].map((v,i,u)=>i%2?(u[i-1]*s+v*c)*.5+.5:(v*c-u[i+1]*s)*.5+.5);quad([[P.x-q,P.y-q,z-.05],[P.x+q,P.y-q,z-.05],[P.x+q,P.y+q,z-.05],[P.x-q,P.y+q,z-.05]],uv,[-1,-1,1,-1,1,1,-1,1],W1,4,blink,0)}
  disc(P.x,P.y,z-.06,.66,mixC(pal.obs,W1,.1),6,2,.35);if(run.life>0)disc(P.x,P.y,z-.07,.68,run.life<.34?[1,.36,.3]:W1,6,Math.min(1,run.life),.95);
  for(const f of fx){const k=f.t/f.d,r=lerp(f.r0,f.r1,1-(1-k)*(1-k));disc(f.x,f.y,Math.max(z-.08,f.z),r,f.c==='light'?pal.light:obsL,6,2,(1-k)*.8)}}
/* ball patterns, drawn once; the light on them is added in the shader so it stays put while the ball turns */
function ballArt(i,S=256){const o=document.createElement('canvas');o.width=o.height=S;const g=o.getContext('2d'),h=S/2;g.translate(h,h);const fill=c=>{g.fillStyle=c;g.fillRect(-h,-h,S,S)},
    wedge=(n,cs)=>{for(let k=0;k<n;k++){g.fillStyle=cs[k%cs.length];g.beginPath();g.moveTo(0,0);g.arc(0,0,h*1.5,k*TAU/n,(k+1)*TAU/n+.01);g.fill()}},band=(y,w,c)=>{g.fillStyle=c;g.fillRect(-h,y*h,S,w*h)},dot=(x,y,q,c)=>{g.fillStyle=c;g.beginPath();g.arc(x*h,y*h,q*h,0,TAU);g.fill()};
  [()=>fill('#fff3d6'),                                                                                            // pearl
   ()=>{fill('#ff9d3c');band(-.18,.36,'#fff3e0')},                                                                 // tangerine
   ()=>{fill('#4fd6b0');for(const y of[-.75,-.25,.25,.75])band(y-.1,.2,'#fdfff6')},                                // mint stripes
   ()=>wedge(6,['#ff5d6c','#fff8ea','#ffc93c','#fff8ea','#3fa7f0','#fff8ea']),                                     // beach ball
   ()=>{fill('#e9556a');for(let k=0;k<9;k++){const a=k*2.4,q=.18+k*.085;dot(Math.cos(a)*q,Math.sin(a)*q,.055,'#3a1526')}},  // watermelon
   ()=>{fill('#dfe4ee');for(const[x,y,q]of[[-.3,-.2,.24],[.35,.1,.18],[-.05,.5,.2],[.25,-.55,.13],[-.6,.35,.12]])dot(x,y,q,'#b9c2d6')},  // moon
   ()=>{fill('#ffe066');dot(0,0,.82,'#fff6c9');for(let k=0;k<8;k++){g.save();g.rotate(k*TAU/8);g.fillStyle='#ffd23f';g.beginPath();g.moveTo(h*.1,0);g.lineTo(h*.72,-h*.22);g.arc(h*.6,0,h*.25,-1,1);g.lineTo(h*.1,0);g.fill();g.restore()}},  // citrus
   ()=>{fill('#3c52c9');band(-.55,.22,'#8fb0ff');band(-.1,.34,'#f7c6e0');band(.5,.16,'#8fb0ff')},                  // planet
   ()=>wedge(10,['#ff7ab8','#fff5fb']),                                                                            // candy
   ()=>{fill('#1e2350');for(const[x,y,q]of[[-.4,-.3,.09],[.3,-.5,.06],[.45,.2,.1],[-.1,.25,.06],[-.5,.45,.05],[.1,-.1,.05],[.15,.62,.08]])dot(x,y,q,'#ffe98a')},  // starry
   ()=>{fill('#1b1b1f');band(-.16,.32,'#f4f4f4');dot(0,0,.3,'#ff4f5e')},                                           // target
   ()=>{const q=g.createConicGradient?g.createConicGradient(0,0,0):null;if(q){['#ff6b6b','#ffb84d','#fff07a','#6fe08a','#5cc8ff','#a58bff','#ff6b6b'].forEach((c,k)=>q.addColorStop(k/6,c));g.fillStyle=q;g.fillRect(-h,-h,S,S)}else wedge(6,['#ff6b6b','#ffb84d','#fff07a','#6fe08a','#5cc8ff','#a58bff'])}][i]();   // rainbow
  return o}
let skinTex=null;function loadSkin(){if(!skinTex){skinTex=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,skinTex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE)}
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,skinTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ballArt(ball));gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0)}
/* the same ball as a picture for the menus */
const thumbs=[];function thumb(i){if(thumbs[i])return thumbs[i];const S=128,o=document.createElement('canvas');o.width=o.height=S;const g=o.getContext('2d');g.beginPath();g.arc(64,64,62,0,TAU);g.clip();g.drawImage(ballArt(i,S),0,0);
  let q=g.createRadialGradient(44,38,8,64,64,66);q.addColorStop(0,'rgba(255,255,255,.28)');q.addColorStop(.5,'rgba(255,255,255,0)');q.addColorStop(1,'rgba(20,0,40,.26)');g.fillStyle=q;g.fillRect(0,0,S,S);g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.ellipse(42,36,10,7,-.6,0,TAU);g.fill();return thumbs[i]=o.toDataURL()}
if(gl)loadSkin();

/* ================= CAMERA AND FRAME ================= */
const nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function persp(fy,asp,n,f){const t=1/Math.tan(fy/2),nf=1/(n-f);return new Float32Array([t/asp,0,0,0,0,t,0,0,0,0,(f+n)*nf,-1,0,0,2*f*n*nf,0])}
function viewM(eye,fw,roll){const zc=[-fw[0],-fw[1],-fw[2]],xc=nrm(crs([0,-1,0],zc)),yc=crs(zc,xc),cr=Math.cos(roll),sr=Math.sin(roll);
  const x2=[0,1,2].map(i=>xc[i]*cr+yc[i]*sr),y2=[0,1,2].map(i=>yc[i]*cr-xc[i]*sr);
  return new Float32Array([x2[0],y2[0],zc[0],0,x2[1],y2[1],zc[1],0,x2[2],y2[2],zc[2],0,-dt3(x2,eye),-dt3(y2,eye),-dt3(zc,eye),1])}


function begin(fog){const q=Quality.t,d=Math.min(q.px,devicePixelRatio||1);fbos(Math.max(1,Math.round(W*d)),Math.max(1,Math.round(H*d)),q.aa);gl.bindFramebuffer(gl.FRAMEBUFFER,msFB);gl.viewport(0,0,fbW,fbH);gl.clearColor(fog[0],fog[1],fog[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND)}
function draw(nSolid,over){vi=(vi+1)%3;gl.bindVertexArray(VAOS[vi][0]);gl.bindBuffer(gl.ARRAY_BUFFER,VAOS[vi][1]);gl.bufferSubData(gl.ARRAY_BUFFER,0,VB,0,vn*NF);gl.drawArrays(gl.TRIANGLES,0,nSolid);
  if(vn>nSolid){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,over?gl.ONE_MINUS_SRC_ALPHA:gl.ONE);gl.depthMask(false);if(over){gl.drawArrays(gl.TRIANGLES,nSolid,airN-nSolid);gl.disable(gl.DEPTH_TEST);gl.drawArrays(gl.TRIANGLES,airN,vn-airN);gl.enable(gl.DEPTH_TEST)}else gl.drawArrays(gl.TRIANGLES,nSolid,vn-nSolid);gl.depthMask(true);gl.disable(gl.BLEND)}}
function finish(o,plain){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,msFB);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,rsFB);gl.blitFramebuffer(0,0,fbW,fbH,0,0,fbW,fbH,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,glc.width,glc.height);gl.disable(gl.DEPTH_TEST);const{p,U}=PX[plain?0:Quality.t.fx];gl.useProgram(p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rsT);
  const f=(n,v)=>{if(U[n])gl.uniform1f(U[n],v)};gl.uniform1i(U.uS,0);f('uAsp',W/H);f('uBlur',o.blur);f('uAb',o.ab||0);f('uGl',o.gl||0);f('uT',time%100);f('uVig',o.vig);f('uCy',o.cy);
  if(o.flash>.01){f('uFl',Math.max(o.flash,0));gl.uniform3fv(U.uFlC,o.flashC)}else{f('uFl',dim);gl.uniform3fv(U.uFlC,o.dimC||[0,0,0])}
  gl.bindVertexArray(PVAO);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null)}
/* The camera of the main game never moves, turns, tilts, shakes or zooms. Only the ball moves. */
function renderMain(){const pal=palette(run.z),u=unit(),fy=2*Math.atan(H/u/2/CAM),eyeZ=run.z-CAM,pr=persp(fy,W/H,.5,CAM+MFAR);
  pr[9]=W<H?.035:0;                                             // a touch lower than the middle: room for the numbers
  ZO=eyeZ;vn=0;buildShaft(eyeZ,run.course,pal);let first=true;for(const L of run.course.layers){if(L.passed!==undefined)continue;if(L.z0>run.z+105)break;layer(L,run.t,pal,first,1);first=false}
  const solid=vn;buildAir(run.t,run.z,run.course,pal);
  begin(pal.far);gl.useProgram(PM.p);const U=PM.U;gl.uniformMatrix4fv(U.uV,false,viewM([0,0,0],[0,0,1],0));gl.uniformMatrix4fv(U.uPr,false,pr);gl.uniform3f(U.uCam,0,0,0);gl.uniform2f(U.uBend,0,0);gl.uniform1f(U.uFogK,46);gl.uniform1f(U.uBall,CAM);gl.uniform3fv(U.uFog,pal.far);gl.uniform3fv(U.uNear,pal.near);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,adTex);gl.uniform1i(U.uAd,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,skinTex);gl.uniform1i(U.uSkin,1);gl.activeTexture(gl.TEXTURE0);
  draw(solid,true);finish({blur:0,vig:0,cy:.5,flash:0,flashC:W1,dimC:sh(pal.near,.55)},true);theme(pal)}
let themeKey='';function theme(p){const c=p.near.map(v=>Math.round(v*255)),k=c.join();if(k===themeKey)return;themeKey=k;document.documentElement.style.setProperty('--near',`rgb(${k})`);document.documentElement.style.setProperty('--obs',`rgb(${p.obs.map(v=>Math.round(v*255)).join()})`)}
function renderEvent(){if(!TL||!facTex){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,glc.width,glc.height);gl.clearColor(.01,.01,.03,1);gl.clear(gl.COLOR_BUFFER_BIT);return}
  const playing=st!=='ehome',T=eventT(),pz=TL.zAt(T),v=eSpeed(T),ch=TL.chOf(T),bd=TL.bendAt(T).map(x=>x*.5),moonK=cl((T-TL.C[3]+8)/8,0,1),pp=playing?P:{x:Math.sin(time*.3)*1.6,y:Math.cos(time*.23)*1.2,vx:Math.cos(time*.3)*.5,vy:0};
  const cp=CHP[ch],fog=mixC(cp.fog.map(x=>x*1.7/255),[.012,.016,.03],moonK),acc=cp.n1.map(x=>x/255);accNow=mixC(acc,[.85,.9,1],moonK);
  const bob=moonK*Math.sin(time*.8)*.12,eye=[pp.x,pp.y+bob,pz-.45-(st==='edead'?back:0)],fw=nrm([bd[0]*18,bd[1]*18,1]),asp=W/H,fr=fovNow*Math.PI/180,fy=asp>=1?fr:2*Math.atan(Math.tan(fr/2)/asp);
  ZO=eye[2];vn=0;buildCityGeo(eye[2]);if(moonK>0)buildMoon();if(playing)buildLayers(T,eye[2]);const solid=vn;if(Quality.t.extra)buildStreaks(eye[2],v,1-moonK);if(cpMode&&playing)buildGates(eye[2]);if(moonK>0)buildStars(eye,moonK);
  begin(fog);gl.useProgram(PE.p);const U=PE.U;gl.uniformMatrix4fv(U.uV,false,viewM([eye[0],eye[1],0],fw,bank));gl.uniformMatrix4fv(U.uPr,false,persp(fy,asp,.05,moonK>0?2400:FAR+60));gl.uniform3f(U.uCam,eye[0],eye[1],0);gl.uniform2fv(U.uBend,bd);gl.uniform3fv(U.uFog,fog);gl.uniform3fv(U.uAcc,acc);gl.uniform1f(U.uFogK,lerp(24+v*.8,700,moonK));gl.uniform1f(U.uPulse,pulse);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,facTex);gl.uniform1i(U.uFac,0);draw(solid);
  const endW=playing&&st!=='eend'?cl((T-(TL.D-2.5))/2.5,0,1):0,f=flash*.3;finish({blur:0,vig:.85,cy:.5,flash:Math.max(endW,f),flashC:endW>f?[1,.98,.94]:[1,.16,.31]})}
function render(){if(!gl)return;if(inEvent())renderEvent();else renderMain();hud()}

/* ================= SCREENS ================= */
const el={};for(const id of['dist','best','homeBest','deadDist','deadBest','deadLabel','deadLights','nextFill','nextBall','nextText','ballIcon','ballCount','ballGrid','ballHave','evBar','evHits','evStatus','evStart','evCp','offline','install','installHint','mute','toast','nogl'])el[id]=$(id);
const put=(e,t)=>{if(e.textContent!==t)e.textContent=t};let toastT=0;
function toast(t){put(el.toast,t);el.toast.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.toast.classList.remove('on'),1500)}
function hud(){if(st==='play'){put(el.dist,fmt(run.z));put(el.best,fmt(Math.max(best,run.z)))}else if(st==='eplay')el.evBar.style.transform='scaleX('+cl(gameTime()/TL.D,0,1)+')'}
function ui(){document.body.dataset.screen=st;const b=fmt(best)+' m';put(el.homeBest,best?'최고 '+b:'');
  if(st==='dead'){put(el.deadDist,fmt(run.z));put(el.deadLabel,newBest?'최고 기록을 새로 세웠어요':'이번에 내려온 거리');put(el.deadBest,newBest?'':'최고 '+b);
    const n=owned(),all=n>=NEED.length,show=run.fresh>=0?run.fresh:Math.min(n,NEED.length-1);put(el.deadLights,'빛 '+fmt(run.lights)+'개를 모았어요');el.nextBall.style.backgroundImage=`url(${thumb(show)})`;el.nextBall.classList.toggle('locked',run.fresh<0&&!all);
    put(el.nextText,run.fresh>=0?'새 공이 생겼어요':all?'모든 공을 모았어요':'다음 공까지 빛 '+fmt(NEED[n]-total)+'개');el.nextFill.style.transform='scaleX('+(all||run.fresh>=0?1:(total-NEED[n-1])/(NEED[n]-NEED[n-1]))+')'}
  if(st==='home'){el.ballIcon.style.backgroundImage=`url(${thumb(ball)})`;put(el.ballCount,owned()+' / '+NEED.length)}
  if(st==='balls'){const n=owned();put(el.ballHave,'지금까지 모은 빛 '+fmt(total)+'개');
    if(!el.ballGrid.childElementCount)NEED.forEach((_,i)=>{const b=document.createElement('button');b.type='button';b.dataset.act='ball';b.dataset.i=i;b.append(document.createElement('i'),document.createElement('span'));el.ballGrid.append(b)});
    [...el.ballGrid.children].forEach((b,i)=>{const have=i<n;b.disabled=!have;b.setAttribute('aria-pressed',String(i===ball));b.setAttribute('aria-label','공 '+(i+1)+(have?'':' 잠김'));b.firstChild.style.backgroundImage=`url(${thumb(i)})`;put(b.lastChild,i===ball?'사용 중':have?'':fmt(NEED[i]))})}
  if(inEvent()){put(el.evHits,hits+'회 충돌');put(el.evCp,'체크포인트 '+(cpMode?'켜짐':'꺼짐'));el.evCp.setAttribute('aria-pressed',String(cpMode));el.evStart.disabled=loading||!TL||adBusy;put(el.evStart,loading?'불러오는 중':st==='epause'?'계속하기':st==='eend'?'다시 낙하':'낙하 시작');
    const be=ls('hal-best3'+(cpMode?'c':''));put(el.evStatus,songErr||(st==='eend'?(hits?'충돌 '+hits+'회로 달에 도착했어요':'한 번도 부딪히지 않고 달에 도착했어요'):st==='epause'?'잠시 멈췄어요':loading?'도시를 준비하고 있어요':be!==null?'최고 기록: 충돌 '+be+'회':'네 챕터를 지나 달까지 떨어지는 고정 코스예요'))}
  put(el.mute,Sound.muted?'소리 꺼짐':'소리 켜짐');el.mute.setAttribute('aria-pressed',String(Sound.muted));offlineUI()}
function offlineUI(){const o=window.HalcyonOffline,s=o&&o.state;el.install.hidden=!o||o.installed;el.install.disabled=!s||!s.ready;
  put(el.offline,!s?'':s.ready?'오프라인 준비 완료':s.phase==='saving'||s.phase==='starting'?'휴대폰에 저장하는 중'+(s.total?' '+Math.round(s.completed/s.total*100)+'%':''):s.error||'');put(el.installHint,s&&s.installHint||'')}
addEventListener('halcyon:offline',offlineUI);
/* A new version is ready: switch to it on the title screen, or when coming back to the app between runs. Never during a run. */
let pendingUpdate=false;const applyUpdate=()=>{try{sessionStorage.setItem('hal-updated','1')}catch(e){}location.reload()};
addEventListener('halcyon:update',()=>{if(st==='home')applyUpdate();else pendingUpdate=true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&pendingUpdate&&(st==='home'||st==='dead'))applyUpdate()});
try{if(sessionStorage.getItem('hal-updated')){sessionStorage.removeItem('hal-updated');setTimeout(()=>{el.toast.classList.add('low');toast('새 버전으로 업데이트됐어요');setTimeout(()=>el.toast.classList.remove('low'),1800)},400)}}catch(e){}

/* ================= INPUT ================= */
/* a press anywhere that is not a button: start, restart, resume, and it is already the drag */
addEventListener('pointerdown',e=>{Sound.unlock();if(e.target.closest('button:not([data-tap])'))return;if(e.pointerType==='mouse'&&e.button)return;
  if(st==='home')startRun();else if(st==='dead'){if(performance.now()-deadAt<260)return;startRun()}else if(st==='pause'){st='play';ui()}
  else if(st!=='play'&&st!=='eplay')return;
  e.preventDefault();endDrag();pressDrag(e)});
addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId){e.preventDefault();moveDrag(e)}},{passive:false});
for(const ev of['pointerup','pointercancel'])addEventListener(ev,e=>{Sound.unlock();endDrag(e)});
addEventListener('touchend',()=>Sound.unlock(),{passive:true});
for(const ev of['contextmenu','selectstart','dragstart','gesturestart'])addEventListener(ev,e=>e.preventDefault());
document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
const act={tap(e){if(e.detail===0){if(st==='home'||st==='dead')startRun();else if(st==='pause'){st='play';ui()}}},
  balls(){st='balls';ui()},ball(e){setBall(+e.target.closest('button').dataset.i);ui()},
  event(){openEvent()},home(){if(pendingUpdate)applyUpdate();else if(inEvent())closeEvent();else goHome()},mute(){Sound.toggle();ui()},install(){window.HalcyonOffline?.install()},
  evStart(){if(st==='epause')resumeEvent();else startEvent()},evCp(){cpMode=!cpMode;ls('hal-cp',cpMode?'1':'0');ui()},evPause(){pause()}};
addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled){Sound.unlock();act[b.dataset.act](e);if(e.detail)b.blur()}});
el.offline.addEventListener('click',()=>{if(window.HalcyonOffline?.state.phase==='error')HalcyonOffline.prepare()});
function resumeEvent(){st='eplay';Sound.resume();ui()}
function pause(){endDrag();if(st==='play'){st='pause';saveBest();saveLights();ui()}else if(st==='eplay'){st='epause';Sound.suspend();ui()}}
/* leaving the app pauses the run and the sound; the beat continues from the same spot when you come back */
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!window.SILENT)pause();Sound.suspend()}else if(st!=='epause')Sound.resume()});
addEventListener('pagehide',()=>{saveBest();saveLights()});addEventListener('blur',()=>{keys.L=keys.R=keys.U=keys.D=0});
const KM={ArrowUp:'U',KeyW:'U',ArrowDown:'D',KeyS:'D',ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R'};
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const k=e.code;if(KM[k]){keys[KM[k]]=1;e.preventDefault()}if(e.repeat)return;Sound.unlock();
  if(k==='KeyM')act.mute();else if(k==='Escape'||k==='KeyP'){if(st==='pause'){st='play';ui()}else if(st==='epause')resumeEvent();else pause()}
  else if((k==='Space'||k==='Enter')&&!(document.activeElement&&document.activeElement.closest('button'))){e.preventDefault();if(st==='home'||st==='dead')startRun();else if(st==='pause'){st='play';ui()}else if(st==='epause')resumeEvent();else if(st==='ehome'||st==='eend')startEvent()}});
addEventListener('keyup',e=>{if(KM[e.code])keys[KM[e.code]]=0});
addEventListener('halcyon:adstart',()=>{Sound.stopSong();Sound.duck(true)});addEventListener('halcyon:adend',()=>Sound.duck(false));

/* ================= LOOP ================= */
newRun(true);ui();if(!gl){el.nogl.hidden=false}
let last=performance.now();
function frame(n){const ms=n-last;last=n;if((st==='play'||st==='eplay')&&!document.hidden)Quality.frame(ms);tick(Math.min(.05,Math.max(.001,ms/1000)));render();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
window.G={Sound,Quality,TIERS,step(n=1,dt=1/60){for(let i=0;i<n;i++)tick(dt);render()},startRun,openEvent,startEvent,eventAt,goHome,refreshAd,adArt,
  set auto(v){auto=v},set hold(v){hold=v},set run(v){run=v},get run(){return run},get P(){return P},get TL(){return TL},
  get s(){return{st,life:+run.life.toFixed(2),lights:run.lights,total,ball,charge:run.charge,flow:+Math.max(0,run.flow-run.t).toFixed(1),t:+(inEvent()?TL?gameTime():0:run.t).toFixed(2),z:+run.z.toFixed(1),best,hits,tier:Quality.tier,fps:+Quality.fps.toFixed(1),res:fbKey,canvas:glc.width+'x'+glc.height,dpr:devicePixelRatio,vn,drag:!!drag,x:+P.x.toFixed(2),y:+P.y.toFixed(2),audio:Sound.info,song:!!(song&&song.buf),next:(()=>{const L=run.course.layers.find(l=>!l.done);return L&&L.fam})()}}};
})();
