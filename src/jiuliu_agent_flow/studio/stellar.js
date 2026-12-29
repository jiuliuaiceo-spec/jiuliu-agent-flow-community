/* A light field for one transparent, square canvas. No network, text or external textures. */
(function () {

  'use strict';
  const {cos,sin,sqrt,PI,abs,max,min,exp,round}=Math, tau=2*PI;
  const clamp=(x,a=0,b=1)=>min(b,max(a,x));
  const mix=(a,b,t)=>a+t*(b-a);
  const rgb=(c,a=1)=>'rgba('+round(c[0])+','+round(c[1])+','+round(c[2])+','+a+')';
  const tint=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
  const hex=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16));
// Continuously varying, asymmetric gestures. Draw new parameters at a boundary only.
function createPulse(random=Math.random){
  const range=(a,b)=>a+(b-a)*random();
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  let time=0,until=0,slow=0,energy=0,cycle=0,current,previous;
  const state={wave:0,body:0,echo:0,focus:0,angle:0,trail:0,cycle:0};
  function gesture(){
    const deep=cycle===0||random()<.47;
    const rise=deep?range(1.01,2.26):range(.43,1.18);
    const top=range(.035,.38), release=rise*range(1.08,1.73)+range(.16,.53);
    const rest=random()<.24?range(.8,1.7):range(.09,.62);
    const amp=deep?range(.74,1):range(.34,.69);
    const tap=random()<.54?range(.22,.48):0;
    return {rise,top,release,rest,amp,tap,duration:rise+top+release+rest,
      echo:rise+top+release*range(.40,.73),width:range(.32,.8),heading:range(0,Math.PI*2),twist:range(-1.4,1.4)};
  }
  function sample(g,t){
    if(!g||t<=0)return 0;
    const first=smooth(t/g.rise)*(1-smooth((t-g.rise-g.top)/g.release));
    const p=(t-g.echo)/g.width;
    const after=p<0||p>=1?0:g.tap*smooth(p/.31)*(1-smooth((p-.31)/.69));
    return g.amp*(first+after*(1-first));
  }
  return function advance(dt){
    time+=Math.min(.16,Math.max(dt,0));
    if(!current||time>=until){
      previous=current;time-=until;current=gesture();cycle++;until=current.duration;
    }
    const x=sample(current,time);
    const y=time>.39?sample(current,time-.39):sample(previous,(previous?.duration||0)+time-.39);
    const k=1-Math.exp(-dt*4.3);
    energy+=(x-energy)*k;slow+=(energy-slow)*(1-Math.exp(-dt*2.15));
    state.wave=x;state.body=energy;state.trail=slow;state.echo=y;
    state.focus=Math.max(0,x-y*.49);
    state.angle=current.heading+current.twist*time/until;state.cycle=cycle;
    return state;
  };
}

  window.createOrbPulse=createPulse;
  // Four light sources, surface charge, tilt, radial fold, coil.
  const modes={
    idle:['35eaff','387aff','ffb284','bd81ff',1, -.31,.042,1],
    listen:['4fffe6','4599ff','ffe1ac','89baff',1.62,-.05,.071,1.18],
    orders:['78d5ff','479aff','92fff8','927cff',1.13,.43,.025,.68],
    policy:['fed998','ff8b65','84e4fb','f9aad3',.90,-.73,.036,.82],
    draft:['d9a6ff','7380ff','ffbea2','c97aff',1.11,.12,.049,1.2],
    complete:['43efd8','27a6f4','fcf4ad','7bfebe',.72,.58,.019,.53],
    human:['87ffdf','47baff','ffd5ae','83eed8',.85,-.61,.038,1.14],
    ma:['fff2a9','ff9356','ffe7c3','fb886c',.97,.22,.038,.93],
    GPT:['61ffe2','558dff','b1fbff','887dff',1.2,-.23,.056,1.1],
    codex:['21f7e1','428dff','94ffa9','74c8ff',1.36,.65,.024,.75],
    sec:['c8a1ff','8a75ff','ffc2ec','acacff',.84,-.91,.035,1.07]
  };
  Object.keys(modes).forEach(k=>{for(let i=0;i<4;i++)modes[k][i]=hex(modes[k][i])});
  window.spawnStar=function spawnStar(canvas){
    const ctx=canvas&&canvas.getContext('2d',{alpha:true});
    if(!ctx)return null;
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    // Precompute the stationary atmosphere and weights of four rim lights.
    let ink,inkData,light,matrix,stride,fog,blur;
    function resizeInk(edge){
      if(ink?.width===edge)return;
      ink=ctx.createImageData(edge,edge);inkData=ink.data;
      light=new Float32Array(edge*edge);
      matrix=new Float32Array(edge*edge*6);
      stride=4+Math.ceil(edge/8);
      fog=new Float32Array(stride*stride);
      blur=new Float32Array(stride*stride);
      const lamp=(x,y,k)=>{const h=max(0,1-k*(x*x+y*y));return h*h*h};
      for(let row=0;row<edge;row++){
        const y=(row-edge/2)/scale;
        for(let col=0;col<edge;col++){
          const x=(col-edge/2)/scale,r=sqrt(x*x+y*y);
          const j=(row*edge+col)*6;
          const edgeSoft=clamp((1.045-r)*9),limb=clamp(1-abs(r-.99)*9);
          const halo=clamp(1-abs(r-1)*2.9);
          const a=clamp(.6-.74*x-.57*y);
          const b=clamp(.74+.66*x-1.15*y);
          const energy=.092*edgeSoft+.131*limb*limb+.088*halo*halo;
          const left=lamp(x+.64,y+.66,1.5),right=lamp(x-.72,y+.48,1.5),lower=lamp(x-.34,y-.86,1.6);
          matrix[j]=.90*edgeSoft;
          matrix[j+1]=energy*.78+.081*left+.07*right+.059*lower;
          matrix[j+2]=(.55*limb*limb+.09*halo*halo+.14)*a+.74*left;
          matrix[j+3]=.084+.72*lamp(x+.67,y-.39,1.4);
          matrix[j+4]=(.46+.45*limb*limb)*(1-a)*b+right*1.72;
          matrix[j+5]=.057+.92*lower;
        }
      }
    }
    // Bilinearly distribute brightness along each projected strand. This avoids
    // thousands of state changes and keeps crossings luminous on CPU canvases.
    function segment(x0,y0,x1,y1,power,edge){
      if(min(x0,x1,y0,y1)<0||max(x0,x1,y0,y1)>=edge-1)return;
      const dx=x1-x0,dy=y1-y0,l=sqrt(dx*dx+dy*dy),n=1+(l*1.14|0),f=power*l/n;
      const sx=dx/n,sy=dy/n;
      for(let i=0;i<n;i++,x0+=sx,y0+=sy){
        const u=x0|0,v=y0|0,d=x0-u,e=y0-v,o=v*edge+u;
        light[o]+=f*(1-d)*(1-e);light[o+1]+=f*d*(1-e);
        light[o+edge]+=f*(1-d)*e;light[o+edge+1]+=f*d*e;
      }
    }
    function develop(edge,a,b,c,d,lit){
      const lim=edge*edge;
      fog.fill(0);
      for(let row=0;row<edge;row++){
        const cell=(1+(row>>3))*stride+1;
        for(let col=0,j=row*edge;col<edge;col++,j++)
          if(light[j]>.18)fog[cell+(col>>3)]+=min(2,light[j]-.18)*.015625;
      }
      for(let i=stride+1;i<blur.length-stride-1;i++){
        blur[i]=.25*fog[i]+.125*(fog[i-1]+fog[i+1]+fog[i-stride]+fog[i+stride])
           +.0625*(fog[i-stride-1]+fog[i-stride+1]+fog[i+stride-1]+fog[i+stride+1]);
      }
      for(let i=0;i<lim;i++){
        const k=i*6,j=i*4,lum=light[i],deep=matrix[k+1];
        const cx=(i%edge+4)*.125,cy=((i/edge|0)+4)*.125;
        const l=(cy|0)*stride+(cx|0),u=cx-(cx|0),v=cy-(cy|0);
        const haze=(1-v)*((1-u)*blur[l]+u*blur[l+1])+v*((1-u)*blur[l+stride]+u*blur[l+stride+1]);
        if(lum<.001&&deep<.001&&haze<.001){inkData[j+3]=0;continue}
        const alpha=matrix[k],A=matrix[k+2],B=matrix[k+3],C=matrix[k+4],D=matrix[k+5];
        const energy=deep*(1.12-alpha*.58+.19*lit)+lum*1.08+haze*(.74+.60*lit);
        const v0=min(1,alpha+energy*1.24);
        const fact=energy/(v0*(A+B+C+D)),white=max(0,lum-.62)*49;
        inkData[j]=(A*a[0]+B*b[0]+C*c[0]+D*d[0])*fact+white;
        inkData[j+1]=(A*a[1]+B*b[1]+C*c[1]+D*d[1])*fact+white;
        inkData[j+2]=(A*a[2]+B*b[2]+C*c[2]+D*d[2])*fact+white+22*alpha;
        inkData[j+3]=v0*255;
      }
      ctx.putImageData(ink,0,0);
    }
    let seed=31827;
    const rand=()=>((seed=seed*48271%2147483647)/2147483647);
    const motes=Array.from({length:1410},(_,i)=>{
      const z=rand()*2-1;
      return [rand()*tau,z,sqrt(1-z*z),.966+.28*rand()**5,rand()**3,rand()*tau,i%3]
    });
    const breathe=createPulse(),initial=.70;
    let rate=1,rotation=0,tide=0,phase=0,body=0,tip=0;
    let pulse=breathe(0);
    for(let t=0;t<initial;t+=.05)pulse=breathe(.05);
    canvas.starPulse=pulse;
    let live=modes.idle.slice(),target=modes.idle,elapsed=.93,turnX=0,turnY=0,aimX=0,aimY=0,kick=0;
    let raf=0,paused=false,seen=true,done=false,stamp=-1,small=false,ratio=0,scale=0,interval=34;
    function size(){
      const width=canvas.clientWidth || canvas.getBoundingClientRect().width || 480;
      small=window.innerWidth<690 || width<314;
      ratio=clamp(window.devicePixelRatio||1,1.42,1.95);
      const edge=round(clamp(width*ratio,220,small?428:690));
      scale=edge/2.88;
      if(canvas.width!==edge||canvas.height!==edge){canvas.width=canvas.height=edge}
      resizeInk(edge);
      interval=small?45:32;
    }
    function wash(x,y,r,c,a){
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,rgb(c,a));g.addColorStop(.49,rgb(c,a*.33));g.addColorStop(1,rgb(c,0));
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    function halo(x,y,r,c){
      wash(x,y,r*6,c,.19);wash(x,y,r,c,.62);
      ctx.fillStyle='rgba(243,255,255,.90)';
      ctx.beginPath();ctx.arc(x,y,r*.17,0,tau);ctx.fill();
      ctx.beginPath();ctx.moveTo(x-3.6*r,y);ctx.lineTo(x,y-r*.068);ctx.lineTo(x+3.6*r,y);ctx.lineTo(x,y+r*.068);
      ctx.closePath();ctx.fillStyle=rgb(c,.62);ctx.fill();
    }
    function render(dt,snap){
      const blend=snap?1:1-exp(-dt*6.9);
      for(let i=0;i<8;i++){
        const t=target[i];
        if(i<4){
          live[i]=tint(live[i],t,blend);
        }else live[i]=mix(live[i],t,blend);
      }
      turnX=mix(turnX,aimX,snap?1:1-exp(-dt*6));
      turnY=mix(turnY,aimY,snap?1:1-exp(-dt*6));
      aimX*=exp(-dt*1.8);aimY*=exp(-dt*1.8);kick*=exp(-dt*3);
      const [a,b,c,d,speed,tilt,amp,coil]=live;
      pulse=breathe(dt*Math.sqrt(rate));
      const wave=pulse.wave,follow=pulse.echo;
      body=pulse.body;tip=pulse.focus;phase=pulse.angle;
      tide+=dt*rate*(.43+.56*body+.26*tip+.25*kick);
      elapsed+=dt*rate*speed*(.54+.42*body+.26*tip+.19*follow+.25*kick);
      const t=elapsed,edge=canvas.width;
      const breath=(.95+.074*body+.025*follow+.019*kick);
      const angle=tilt+turnX*.36+.14*sin(.33*t)+.058*follow;
      const ca=cos(angle),sa=sin(angle);
      const slant=.59+turnY*.31+.13*cos(.53*t)+.13*(wave-pulse.trail),ck=cos(slant),sk=sin(slant);
      const radius=scale*breath;
      light.fill(0);
      // Latitude, differential rotation and radial displacement are evaluated
      // in 3D. Three finer curling ribbons travel across the primary surface.
      const bands=small?83:136,points=small?104:158;

      const wisps=small?11:19;
      const lightX=cos(phase),lightY=sin(phase);
      const accentX=cos(phase+.83),accentY=sin(phase+.83);
      const driftRate=.077*sin(t*.41)+.037*cos(.82*tide);
      const coreGlow=.88+.22*body+.10*follow;

      const unit=clamp(295/scale,.72,1.65);
      for(let m=0;m<4;m++){
        const ribbon=m>0,count=ribbon?wisps:bands;
        const alpha=(ribbon ? .285 : .087) * clamp(edge/580,.55,1.42)*(small?1.38:1)*coreGlow;
        for(let i=0;i<count;i++){
          const q=(i+.5)/count,lat=(q-.5)*PI;
          const drift=sin(i*91.016)*.003;
          const strength=alpha*(ribbon?1.13-.43*cos(q*tau):1);
          const ph=.69*t+turnX*.42;
          let X=0,H=0;
          for(let j=0;j<=points;j++){
            const v=j/points*tau;
            let p=lat;
            if(ribbon)p=(m-2)*.44+(q-.5)*(.175+.109*sin(v*3+t+2*m)+.075*follow)+.18*sin(2*v+.57*t+m*.52);
            const delta=(.36*sin(v*2.0+.42*t+1.2*p)+.16*sin(3*v-.61*t-3*p)+.115*cos(5*v+1.13*p+.44*t))*coil*cos(p);
            const u=p+delta+drift;
            const theta=v+rotation+.36*sin(3*p+ph)+.24*cos(2*v-.83*t+1.08*p)+driftRate+.10*wave*sin(p*3.1+t*.33);
            const l=cos(u),x=l*cos(theta),y=l*sin(theta),z=sin(u);
            const w=amp*(.71+.58*body)*(sin(3*theta+1.8*z+.84*t)*l*l+.55*cos(4*z-3*y+.67*t)+.46*sin(6*x+2*y+5*z-.75*t));
            
            const Y=y*ck-z*sk, Z=y*sk+z*ck;
            const angleX=x*ca-Y*sa,angleY=x*sa+Y*ca;
            // A luminous fold develops on one side. A second front follows with a delay.
            const local=max(0,angleX*lightX+angleY*lightY);
            const secondary=max(0,angleX*accentX+angleY*accentY);
            const lift=local*local*local*wave;
            const ripple=secondary*secondary*follow;
            const flow=.033*(wave-follow)*sin(5*y-4*z+.97*tide)+.013*sin(6*x+3*y+1.13*tide);
            const r=1+w+flow+.069*lift-.030*ripple+(ribbon ? .028*sin(v*4+m+t)+.017:0);
            const f=r*(1+.062*Z);
            const U=f*angleX,V=f*angleY;
            const X2=U*radius+edge*.5,H2=V*radius+edge*.5;
            const threads=.86+.14*cos(2*p+t*.83+2*v);
            const lum=strength*(1+.57*Z)*threads*(.89+.85*lift+.44*ripple+.21*kick);
            if(j>0)segment(X,H,X2,H2,lum,edge);
            X=X2;H=H2;
          }
        }
      }
      develop(edge,a,b,c,d,body);ctx.setTransform(radius,0,0,radius,edge/2,edge/2);ctx.globalCompositeOperation="lighter";
      const len=small?655:1410, colors=[rgb(a),rgb(c),"#fff"];
      for(let i=0;i<len;i++){
        const p=motes[i],u=p[0]+t*(.058+.034*(1-p[3]))+.29*p[1],l=p[2];
        const x=cos(u)*l,y=sin(u)*l,z=p[1],Y=y*ck-z*sk,Z=y*sk+z*ck;
        const r=p[3]+amp*sin(3*u+2*z+.84*t)*l*l+(.02+.088*p[4])*(wave-follow)+.03*body;
        const X=r*(x*ca-Y*sa),H=r*(x*sa+Y*ca);
        const shimmer=.32+.68*cos(t*(.83+.9*p[4])+p[5])**2;
        const w=(.00135+.0058*p[4])*unit;
        ctx.globalAlpha=clamp((.27+p[4])*(.66+.34*Z)*shimmer);
        ctx.fillStyle=colors[p[6]];
        ctx.fillRect(X-w/2,H-w/2,w,w);
      }
      ctx.globalAlpha=1;
      // Oblique caustics and pinpricks at the rim, each on a different time scale.
      const intensity=(.26+.33*body+.4*tip);
      for(let k=0;k<6;k++){
        const u=t*.12+k*tau/6+.22*cos(t*.42+k)+.17*kick;
        const r=1.01+amp*sin(u*3+t*.84)+.038*sin(u*4+t*.4);
        const col=cos(u)<-.15?a:sin(u)>.48?d:c;
        halo(cos(u)*r,sin(u)*r,.019+.022*(.5+.5*sin(t*(.84+.13*k)+k))+.017*intensity,col);
      }
      if(wave>.0001){
        const col=lightX<-.15?a:lightY>.48?d:c;
        const r=1+.044*wave;
        wash(r*lightX,r*lightY,.47,col,.16*wave);
        halo(lightX*r,lightY*r,.053*wave,col);
      }
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    }
    function tick(ms){
      raf=0;if(done||paused||document.hidden||!seen)return;
      const delay=stamp<0?0:ms-stamp;
      if(stamp>=0&&delay<interval&&!reduced?.matches){schedule();return}
      const start=performance.now();
      render(reduced?.matches?0:clamp(delay*.001,0,.145),!!reduced?.matches);
      stamp=ms;
      if(!reduced?.matches&&rate>0){
        const time=performance.now()-start;
        interval=mix(interval,clamp(time*2.2,small?45:32,95),.09);
        schedule();
      }
    }
    function schedule(){
      if(!raf&&!done&&!paused&&seen&&!document.hidden)raf=requestAnimationFrame(tick);
    }
    // CSS may shrink the orb during a transition. Reallocate only once settled.
    let resizeTimer=0;
    function restart(){
      clearTimeout(resizeTimer);
      resizeTimer=setTimeout(()=>{
        if(done)return;
        stamp=-1;size();schedule();
      },145);
    }
    function visibility(){stamp=-1;schedule()}
    const resize=typeof ResizeObserver==='function'?new ResizeObserver(restart):null;
    const view=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>{seen=!!es[0]?.isIntersecting;visibility()}):null;
    resize?.observe(canvas);view?.observe(canvas);
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('resize',restart);
    reduced?.addEventListener?.('change',visibility);
    size();schedule();
    return {
      setSpeed(n){rate=clamp(Number(n)||0,0,4);visibility()},
      drag(deg){if(!Number.isFinite(+deg))return;rotation+=deg*PI/180;visibility()},
      setActive(active){this.pause(!active)},
      dispose(){this.destroy()},
      set(mode){if(rate>0&&!reduced?.matches&&Object.prototype.hasOwnProperty.call(modes,mode)&&target!==modes[mode]){target=modes[mode];kick=1;schedule()}},
      nudge(x,y){if(reduced?.matches||!rate)return;aimX=clamp(+x||0,-1,1);aimY=clamp(+y||0,-1,1);kick=.6;schedule()},
      pause(flag){paused=!!flag;if(paused&&raf){cancelAnimationFrame(raf);raf=0}visibility()},
      destroy(){delete canvas.starPulse;done=true;clearTimeout(resizeTimer);if(raf)cancelAnimationFrame(raf);view?.disconnect();resize?.disconnect();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('resize',restart);reduced?.removeEventListener?.('change',visibility)}
    };
  };
}());

