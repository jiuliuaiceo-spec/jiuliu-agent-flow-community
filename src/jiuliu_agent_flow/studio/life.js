// The motion clock belongs to the scene. No business state, network or persistent preferences.
export function breathe(tree) {
  const $=key=>tree.getElementById(key);
  const group=$('spectrum'),surface=$('starwell');
  if(!group || !surface) return ()=>{};
  const signal=new AbortController();
  const listen=(el,type,fn,capture=false)=>el.addEventListener(type,fn,{signal:signal.signal,capture,passive:true});
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const enabled=()=>!reduced.matches&&!document.documentElement.classList.contains('calm');
  const aura=document.createElement('canvas');
  aura.className='living-halo';aura.setAttribute('aria-hidden','true');
  group.append(aura);
  const c=aura.getContext('2d');
  const {sin,cos,PI,exp}=Math,T=2*PI;
  let width=0,raf=0,last=0,elapsed=0,charge=0,pitch=0,yaw=0,aimX=0,aimY=0,hover=false,active=true;
  const cadence=window.createOrbPulse();
  const glints=Array.from({length:innerWidth<620?43:76},(_,k)=>({
    phase:Math.random()*T,speed:.06+Math.random()*.22,
    lane:1.03+Math.random()**1.75*.31,rad:.001+Math.random()*.004,
    follow:Math.random()*T,color:k%5===0?'#ffdfaa':k%2?'#6effe2':'#94edff'
  }));
  function resize(){
    width=Math.min(1250,Math.max(400,Math.round(aura.clientWidth*Math.min(devicePixelRatio||1,2))));
    aura.width=aura.height=width;
  }
  function shine(x,y,r,clr,a){
    if(a<.006)return;
    c.globalAlpha=Math.min(1,a);c.beginPath();c.fillStyle=clr;c.arc(x,y,r,0,T);c.fill();
  }
  function light(x,y,h,g){
    const f=c.createRadialGradient(x,y,0,x,y,h); f.addColorStop(0,'#ffffff');
    f.addColorStop(.08,'#c5fffa');f.addColorStop(.25,'#30ffd87a');f.addColorStop(1,'#01baff00');
    c.fillStyle=f;c.globalAlpha=g;c.fillRect(x-h,y-h,h*2,h*2);
  }
  function next(){
    if(!raf&&active&&enabled()&&!document.hidden&&c)raf=requestAnimationFrame(paint);
  }
  function paint(now) {
    raf=0;
    if(!enabled()||document.hidden||!active)return;
    next();
    if(now-last<32)return;
    const step=last?Math.min(.09,(now-last)/1000):0;last=now;elapsed+=step;
    const t=elapsed;
    charge*=exp(-step*2.7);const chase=1-exp(-step*4.6);
    yaw+=(aimX-yaw)*chase; pitch+=(aimY-pitch)*chase;
    const star=$('globe').starPulse;
    const current=star||cadence(step);
    const lung=current.body;
    const opening=star?1+.007*charge:1+.025*lung+.008*charge-.011;
    const lag=current.trail;
    group.style.setProperty('--trail',lag.toFixed(3));
    group.style.setProperty('--inhale',lung.toFixed(3));
    group.style.setProperty('--swell',opening.toFixed(4));
    group.style.setProperty('--spark',charge.toFixed(3));
    group.style.setProperty('--dx',(yaw*2.6).toFixed(2)+'px');
    group.style.setProperty('--dy',(-lag*2.7+pitch*2.2).toFixed(2)+'px');
    c.resetTransform();c.clearRect(0,0,width,width);
    c.translate(width/2,width/2);const r=width*.46/2.02;c.scale(r,r);
    c.globalCompositeOperation='lighter';c.lineCap='round';
    // Short arcing auroras over the limb. Keep the centre clear.
    if(!star)for(let k=0;k<4;k++){
      const a=.15*t+k*1.571+.25*cos(k+t*.67);
      for(let n=0;n<5;n++){
        c.beginPath();
        for(let j=0;j<=56;j++){
          const u=j/56,p=a+u*(.71+k*.063);
          const d=sin(u*PI)*(.028+.011*sin(11*p-1.5*t)+.011*cos(18*p+1.1*t)+.003*n);
          const l=1.002+d*(.65+.25*n+.6*lung+charge);
          c.lineTo(l*cos(p),l*sin(p));
        }
        c.lineWidth=.0026;c.strokeStyle=k%2?'#64ffcb':'#79dfff';c.globalAlpha=.085+lung*.09;c.stroke();
      }
    }
    for(const m of glints){
      const a=m.phase+m.speed*t;
      const d=m.lane+(.032*lag+.033*charge)*sin(m.follow+t*1.2)+.018*cos(6*a+t)+.081*(lung-current.echo);
      const fade=(.51+.49*sin(m.follow+t*1.35))*(.42+.56*lung+.22*charge);
      shine(d*cos(a),d*sin(a),m.rad,m.color,fade);
    }
    if(star){
      // Flakes draw away from the brighter fold and scatter before they reach the outer orbit.
      for(let j=0;j<glints.length;j++){
        const m=glints[j],p=(t*m.speed*.74+m.phase)%1;
        const a=m.follow+.23*t+.27*sin(2*p+m.phase);
        const d=.92+.46*p+.09*current.echo;
        const fade=sin(p*PI)**2*(.16+.68*lag);
        shine(cos(a)*d,sin(a)*d,m.rad*.72,m.color,fade);
      }
      return;
    }
    // Inclined satellites, hiding each trail when it passes behind the sphere.
    c.rotate(-.23+.036*sin(.3*t)+.06*yaw);
    for(let k=0;k<3;k++){
      const head=.48*t+k*T/3+.27*sin(.44*t+k);
      for(let n=40;n>=0;n--){
        const p=head-n*.011;
        const x=1.69*cos(p),y=(.39+.016*sin(.6*t)+pitch*.048)*sin(p);
        if(sin(p)<0&&x*x+y*y<1.01)continue;
        if(!n)light(x,y,.075+.025*lung+.035*charge,.95);
        else shine(x,y,.0039*(1-n/55),'#8dffee',.75*(1-n/41));
      }
    }
    c.globalAlpha=1;
  }
  function clear(){
    last=0;cancelAnimationFrame(raf);raf=0;
    if(!enabled()){
      c?.resetTransform();c?.clearRect(0,0,width,width);
      for(const v of ['inhale','trail','spark','swell','dx','dy'])group.style.removeProperty('--'+v);
    }
    next();
  }
  function excite(v){if(enabled()){charge=Math.max(charge,v);next()}}
  listen(surface,'pointermove',e=>{
    if(!enabled())return;
    const b=surface.getBoundingClientRect();hover=true;
    aimX=((e.clientX-b.left)/b.width-.5)*2;
    aimY=((e.clientY-b.top)/b.height-.5)*2;
  });
  listen(surface,'pointerleave',()=>{aimX=aimY=0;hover=false});
  listen(tree,'pointerdown',()=>excite(1),true);
  listen(tree,'input',()=>excite(.74),true);
  listen(tree,'focusin',()=>excite(.46),true);
  listen(tree,'pointerover',e=>{if(!hover&&e.target.closest?.('.actor,.short,.wing'))excite(.53)},true);
  listen(document,'visibilitychange',clear);listen(reduced,'change',clear);
  const gs=new MutationObserver(clear);gs.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  const res=new ResizeObserver(resize);res.observe(aura);
  const vis=new IntersectionObserver(([e])=>{active=e.isIntersecting;clear()});vis.observe(surface);
  return ()=>{
    active=false;cancelAnimationFrame(raf);gs.disconnect();vis.disconnect()
    res.disconnect();signal.abort();aura.remove()
  }
}
