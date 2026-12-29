/* Transparent atmosphere for the living workspace. No textures or dependencies. */
(function () {
  'use strict';
  const palette = { ma: 36, GPT: 187, codex: 146, sec: 267, chat: 168 };
  const {sin, cos, min, max, exp, PI} = Math, tau = PI * 2;
  const lerp = (a,b,x) => a + (b-a) * x;
  const unit = x => max(0,min(1,x));
  const smooth = x => unit(x)**2 * (3 - 2*unit(x));
  const hs = (h,l,a=1) => 'hsla('+Math.round(h)+',94%,'+l+'%,'+a+')';

  window.spaceWeave = function (canvas, getMode) {
    if (!canvas) return () => {};
    const c = canvas.getContext('2d', {alpha:true});
    if (!c) return () => {};
    let W,H,narrow,low,N,pixel,sky,threads,motes,path;
    let key='', previous='', frame=0,last=0,clock=0,elapsed=0,until=0;
    let voice=0,quiet=0,tint=192,amp=0,transition=0,motion=false,stopped=false;
    let seed=209326;
    function random() {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      return seed/4294967296;
    }
    function size() {
      const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
      if (W===w && H===h) return;
      W=w; H=h;
      narrow = W < 700;
      low = narrow || (navigator.hardwareConcurrency || 8) <= 4;
      pixel = min(window.devicePixelRatio || 1,low ? 1.35 : 1.65,Math.sqrt(2350000/(W*H)));
      canvas.width = Math.round(W * pixel);
      canvas.height= Math.round(H * pixel);
      c.setTransform(pixel,0,0,pixel,0,0);
      seed=209326;
      N=low?52:min(150,Math.ceil(W/12)+12);
      path=Array.from({length:N+1},()=>new Float32Array(5));
      sky=Array.from({length:min(270,Math.round(50+W*H/8300))},()=>[
        random(),random(),random(),random()*tau,random()**3
      ]);
      threads=Array.from({length:low?17:30},(_,i)=>[
        (i+random())/(low?17:30)*2-1,random()*2-1,
        random()*.48+.46, random()*.6+.4
      ]);
      motes=Array.from({length:low?185:min(680,Math.round(W*.42))},()=>[
        random(),random()*.072+.038, random()*2-1, random()*2-1,
        (random()-.5)**3*6.8, random()*tau, random()**3
      ]);
      previous='';until=0;
      if(!frame) resume();
    }
    function dust(){
      c.fillStyle=hs(tint+14,84);
      for(const s of sky){
        const x=W*s[0]+sin(clock*.094+s[3])*6;
        if(Math.abs(x-W*.5)<min(W*.21,H*.236)) continue;
        const y=(H*s[1]+H-(clock*(s[2]+.25)*1.55)%H)%H;
        const glint=.5+.5*sin(clock*(.48+s[2])+s[3]);
        const r=.54+s[4]*1.12;
        c.globalAlpha=(.085+.31*glint)*s[2]*(1-quiet*.62);
        c.fillRect(x,y,r,r);
        if(s[4]>.87&&glint>.9){
          c.globalAlpha*=.38;
          c.fillRect(x-3,y+.38,7,.52);c.fillRect(x+.38,y-3,.52,7);
        }
      }
    }
    function strand(offset,twist,width,alpha,ink,from=0,to=N) {
      c.beginPath();
      for(let i=from;i<=to;i++){
        const p=path[i];
        const y=p[1]+offset*p[2]+twist*p[3]+offset*offset*p[4];
        if(i===from)c.moveTo(p[0],y); else c.lineTo(p[0],y);
      }
      c.lineWidth=width;
      c.globalAlpha=alpha;
      c.strokeStyle=ink;
      c.stroke();
    }
    function flow(side){
      const shift=side<0 ? .27 : 2.21;
      const t=clock+shift;
      const field=min(H,W*(narrow?1.44:.87));
      const edge=-.024*W;
      const end=W*lerp(.508,narrow?.44:.364,voice);
      const hue=tint+(side<0?2:13)*(1-voice);
      const strength=(1-quiet*.86)*(narrow?.84:1)*(1+transition*.25);
      const breathing=sin(t*.71);
      const volume=.46+amp*.97+.15*breathing+transition*.34;
      for(let i=0;i<=N;i++){
        const u=i/N, v=1-u;
        const p=path[i];
        const x=lerp(edge,end,u);
        p[0]=side<0?x:W-x;
        // A ribbon turns in depth. Its tip comes to rest beneath the planet.
        const fall=smooth((u-.51)*2.16);
        const roll=sin(7.44*u+t*.38+side*.8)*.034+cos(13*u-t*.24)*.010;
        const bed=.636+.028*side+.016*breathing+roll+.032*sin(u*6.28+side-.48);
        const home=H*lerp(bed,.541+.005*sin(t*1.21+u),fall);
        const fan=.10+.90*smooth(v*1.45);
        const width=field*fan*(.089+.026*cos(u*6.6-t*.27));
        const twist=7.15*u+.53*sin(t*.35-u*3.2)+side*1.23+t*.206;
        // The current curls into an asymmetric, suspended voice waveform.
        const wave=(narrow?.255:.32)+.007*side+.012*sin(t*.51+u*5);
        const envelope=exp(-(((u-.337-.047*sin(t*1.23))/.257)**2));
        const harmonic=u*17-t*2.07+shift;
        const level=field*volume*envelope;
        const sound=H*wave + level*(.068*sin(harmonic)+.029*cos(1.73*harmonic+t*1.32));
        p[1]=lerp(home,sound,voice);
        p[2]=lerp(width*(.69*cos(twist)+.05),level*(.059*sin(harmonic*.8+t*1.9)+.02),voice);
        p[3]=lerp(width*.21*sin(twist+.18),level*.021*cos(harmonic*.74),voice);
        p[4]=lerp(width*.29*sin(5*u+t*.5),level*.031*sin(harmonic*.52),voice);
      }
      const ink = c.createLinearGradient(path[0][0],0,path[N][0],0);
      ink.addColorStop(0,hs(hue+24,61,.22));
      ink.addColorStop(.22,hs(hue+13,69,.86));
      ink.addColorStop(.43,hs(hue,75,.94));
      ink.addColorStop(.68,hs(hue+10,67,lerp(.84,.29,voice)));
      ink.addColorStop(.88,hs(hue,72,lerp(.67,.035,voice)));
      ink.addColorStop(1,hs(hue,65,0));
      const gain=strength*(low?1.26:1)*(1-.22*voice);
      strand(.02,-.05,16,.016*gain,ink);
      strand(.02,-.05,5,.04*gain,ink);
      strand(.02,-.05,.88,.31*gain,ink);
      for(const a of threads){
        strand(a[0],a[1],a[2],(.073+.083*a[3])*gain,ink);
      }
      // Luminous grains flow along the same field, plus a soft drifting halo.
      c.fillStyle=hs(hue,80);
      for(const q of motes){
        const u=(q[0]+clock*q[1]+(side+1)*.137)%1;
        const phase=u*N;
        const i=phase|0,a=path[i],b=path[i+1],f=phase-i;
        const x=lerp(a[0],b[0],f);
        const y=lerp(a[1],b[1],f)+q[2]*lerp(a[2],b[2],f)+q[3]*lerp(a[3],b[3],f)
             +q[2]**2*lerp(a[4],b[4],f)+field*(q[4]*.172+.01*cos(q[5]+clock*.8))*(1-u*.74)*(1-.46*voice);
        const light=(.67+.33*sin(t*1.87+q[5]))*smooth(8*u)*smooth((1-u)*6)
                  *(1-voice*smooth((u-.45)*2.1))*strength;
        const r=.58+q[6]*1.13;
        c.globalAlpha=min(1,(.21+q[6]*.54)*light);
        c.fillRect(x,y,r,r);
        if(q[6]>.92){
          c.globalAlpha*=.15;
          c.fillRect(x-1,y-1,r+2,r+2);
        }
      }
      for(let j=0;j<3;j++){
        const u=(.31*j+t*(.084+.017*j))%1;
        const head=Math.floor(u*N),tail=max(0,head-Math.ceil(N*.11));
        const a=threads[j*6+2],p=path[head];
        const x=p[0],y=p[1]+a[0]*p[2]+a[1]*p[3]+a[0]*a[0]*p[4];
        const glow=strength*smooth((1-u)*7)*smooth(u*8)*(1-voice*smooth((u-.4)*2));
        if (glow<.035||head===tail) continue;
        const streak=c.createLinearGradient(path[tail][0],0,x,0);
        streak.addColorStop(0,hs(hue,74,0));streak.addColorStop(1,hs(hue,86,.86));
        strand(a[0],a[1],.88,.67*glow,streak,tail,head);
        const bloom=c.createRadialGradient(x,y,0,x,y,8);
        bloom.addColorStop(0,hs(hue,92,1));bloom.addColorStop(.2,hs(hue,75,.51));bloom.addColorStop(1,hs(hue,65,0));
        c.fillStyle=bloom;c.globalAlpha=min(1,glow*.89);
        c.fillRect(x-8,y-8,16,16);
      }
    }
    function loop(now){
      if(stopped||document.hidden) return;
      frame=0;
      if(getMode().motion) frame=requestAnimationFrame(loop);
      if(now<until-1)return;
      const opts=getMode()||{};
      const mode=opts.mode||'home', on=opts.motion!==false;
      const targetVoice=Object.prototype.hasOwnProperty.call(palette,mode)?1:0;
      const targetQuiet=mode==='home'||targetVoice ? 0:1;
      const targetTint=targetVoice?palette[mode]:192+(Number(opts.hue)||0);
      const energy=unit(+opts.energy||0);
      key=mode+' '+targetTint+' '+on+' '+(on?0:energy);
      const step=on?1000/(low?21:30):136;
      until=now+step-min(step*.68,max(0,now-until));
      if(!on&&previous===key)return;
      elapsed=last?min(.085,(now-last)*.001):0;
      last=now;
      if(!previous||!on||!motion){
        voice=targetVoice; quiet=targetQuiet; tint=targetTint; amp=energy; transition=0;
      }else{
        if(previous!==key)transition=1;
        const rate=1-exp(-elapsed*5.1);
        voice=lerp(voice,targetVoice,rate);
        quiet=lerp(quiet,targetQuiet,rate);
        tint+=(((targetTint-tint)%360+540)%360-180)*rate;
        amp=lerp(amp,energy,1-exp(-elapsed*9));
        transition*=exp(-elapsed*3.2);
      }
      if(on)clock+=elapsed;
      motion=on; previous=key;
      c.clearRect(0,0,W,H);
      c.globalCompositeOperation='lighter';
      dust();flow(-1);flow(1);
    }
    function resume(){
      cancelAnimationFrame(frame); last=0; until=0;
      if(!document.hidden)frame=requestAnimationFrame(loop);
    }
    const ro=window.ResizeObserver?new ResizeObserver(size):null;
    ro?.observe(canvas);
    window.addEventListener('resize',size,{passive:true});
    document.addEventListener('visibilitychange',resume);
    size();resume();
    return function dispose(){
      stopped=true; cancelAnimationFrame(frame); ro?.disconnect();
      window.removeEventListener('resize',size);
      document.removeEventListener('visibilitychange',resume);
      c.clearRect(0,0,W,H);
    };
  };
})();
