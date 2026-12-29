// LIVING OS · 星球工作区 v19. Only the visual scene belongs here.
import './stellar.js'
import './nebula-motion.js'
import {breathe} from './life.js'
const $ = id => document.getElementById(id)
const wire = `<svg class="wire" viewBox="-60 -60 120 120" fill="none" stroke="currentColor" aria-hidden="true"><g>${Array.from({length:16},(_,i)=>`<ellipse rx="${39+i*.3}" ry="${48+Math.sin(i/7)*4}" transform="rotate(${i*11.25})" stroke-opacity="${.15+(i%5===0?.5:.07)}" stroke-width=".7"/>`).join('')}</g><circle r="56" stroke-dasharray="24 42 1 4 1 4"/><circle r="59" stroke-dasharray="1 3" opacity=".5"/></svg>`
function stars(){
 const marks=Array.from({length:180},(_,i)=>`<path transform="rotate(${2*i})" d="M0 -493v${i%15?i%5?5:11:23}" stroke="${i%5?'#72bdff':'#dcfcff'}" opacity="${i%5?.42:.87}" stroke-width="${i%5?1.2:2.8}"/>`).join('');
 $('rim').innerHTML=`<svg viewBox="-520 -520 1040 1040" fill="none" stroke="#69bcff" aria-hidden="true">
 <circle r="384" stroke="#8cefff" stroke-opacity=".34"/><circle r="398" stroke-dasharray="3 10" opacity=".65"/><circle r="430" stroke-dasharray="330 65 520 440" stroke-width="2" opacity=".55"/>
 <circle r="464" opacity=".28"/><circle r="504" stroke-dasharray="220 65 385 120" opacity=".42"/>
 <g class="marks">${marks}<circle r="468" stroke-width="6" stroke-dasharray="85 649" stroke="#ade9ff"/></g>
 <path d="M0 -521l6 12-6 12-6-12zm0 1042 6-12-6-12-6 12zM-521 0l12 6 12-6-12-6zm1042 0-12 6-12-6 12-6z" fill="#e1fcff"/></svg>`;
 $('fields').innerHTML=`<svg viewBox="-600 -325 1200 650" width="100%" height="100%" preserveAspectRatio="none" fill="none" stroke="currentColor">
 <ellipse rx="469" ry="296" stroke-opacity=".42"/><ellipse rx="481" ry="304" stroke-dasharray="1 8" stroke-width="2" stroke-opacity=".56"/>
 <ellipse rx="448" ry="266" opacity=".15"/><ellipse rx="585" ry="233" opacity=".23"/><ellipse rx="576" ry="229" stroke-dasharray="84 20 4 48" opacity=".21"/>
 <path opacity=".46" d="M0-313V-272M0 313V272"/><g fill="#c5f6ff">${[12,53,90,128,165,195,235,270,308,348].map(a=>`<circle cx="${469*Math.cos(a*Math.PI/180)}" cy="${296*Math.sin(a*Math.PI/180)}" r="${a%90?1.85:3}"/>`).join('')}</g></svg>`;
 for(const [id,front] of [['far',false],['near',true]]){
  const side=front?0:1;
  const path=(a,b)=>`M-${a} 0 A${a} ${b} 0 0 ${side} ${a} 0`;
  $(id).innerHTML=`<svg viewBox="-630 -190 1260 380" fill="none"><defs><linearGradient id="${id}Line"><stop stop-color="#5974ff"/><stop offset=".18" stop-color="#89feff"/><stop offset=".44" stop-color="#d2ffff"/><stop offset=".7" stop-color="#9f8eff"/><stop offset="1" stop-color="#b779ff"/></linearGradient></defs>
   <g stroke="url(#${id}Line)">${Array.from({length:32},(_,i)=>`<path d="${path(483+i*3,111+i*1.05)}" stroke-width="${i===14?2:1}" stroke-opacity="${i===14?.92:.07+.21*Math.pow(Math.sin(i*.45),6)}"/>`).join('')}
   <path d="${path(604,162)}" opacity=".48"/><path d="${path(600,160)}" stroke-width="2" stroke-dasharray="2 7" opacity=".38"/><path d="${path(470,108)}" opacity=".55"/>
   <path class="arcwave" d="${path(562,139)}" stroke="#f5fffe" stroke-width="2.2" stroke-dasharray="68 1750"/></g></svg>`;
 }
}
function atlasMotion(){
 // Night-side relays, orbital luminous filaments, and a projected landing plane.
 let lines='', flecks='';
 const rand=(()=>{let x=451;return()=>{x=x*16807%2147483647;return x/2147483647}})();
 for(let i=0;i<15;i++){
  const rx=150+Math.cos(i*2.11)*36,ry=27+Math.sin(i*.7)*16;
  lines+=`<ellipse rx="${rx}" ry="${ry}" opacity="${i%4?.26:.76}" stroke-width="${i%4?.42:1}" stroke-dasharray="${i%3?'5 2 12 4 60 3':'1 3'}" transform="translate(0 ${i*.58})"/>`;
 }
 for(let i=0;i<255;i++){
  const a=rand()*6.283,r=108+rand()*79;flecks+=`<circle cx="${(Math.cos(a)*r).toFixed(1)}" cy="${(Math.sin(a)*r*.21).toFixed(1)}" fill="currentColor" stroke="none" r="${(.2+rand()*.9).toFixed(2)}" opacity="${(.18+.79*rand()).toFixed(2)}"/>`;
 }
 $('platform').innerHTML=`<svg viewBox="-206 -60 412 120" stroke="currentColor" fill="none"><g>${lines}</g><g>${flecks}</g></svg>`;
}
function sparkle(motion,signal){
 const canvas=$('lights'), ctx=canvas.getContext('2d');if(!ctx)return;
 let w,h,cloud=[],k=0,frame=0;
 function size(){
   w=innerWidth;h=innerHeight;const d=Math.min(2,devicePixelRatio);
   canvas.width=w*d;canvas.height=h*d;ctx.scale(d,d);frame=0;kick();
   cloud=Array.from({length:Math.min(145,Math.floor(w/10))},(_,i)=>({x:Math.random()*w,y:Math.random()*h,b:Math.random()*7,r:Math.random()*.9+.4}));
 }
 function kick(){cancelAnimationFrame(k);if(!document.hidden)k=requestAnimationFrame(loop)}
 size();window.addEventListener('resize',size,{signal});
 function loop(t){
  if(document.hidden||signal.aborted)return;
  if(motion)k=requestAnimationFrame(loop);
  if(frame&&t-frame<65)return;
  frame=t;
  ctx.clearRect(0,0,w,h);
  for(const {x,y,b,r} of cloud){
   const f=.53+Math.sin(t*.00083+b*6)*.43;
   ctx.globalAlpha=f;ctx.fillStyle='#dbf5ff';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
   if(b<.9){ctx.fillRect(x-.5,y-4*r,1,8*r);ctx.fillRect(x-5*r,y-.4,10*r,.8)}
  }
 }
 document.addEventListener('visibilitychange',kick,{signal});
 signal.addEventListener('abort',()=>cancelAnimationFrame(k),{once:true})
}


const reduce = matchMedia('(prefers-reduced-motion: reduce)')
let paused = false
try { paused = localStorage.getItem('studio.motion') === 'off' } catch {}

// The scene exists only on the local landing page. Remounting never starts a second loop.
export function mountOrbit(){
  stars()
  atlasMotion()
  for(const icon of document.querySelectorAll('.actor i'))icon.insertAdjacentHTML('afterbegin',wire)
  const ui = new AbortController()
  const on = (node,type,callback) => node.addEventListener(type,callback,{signal:ui.signal})
  const button=$('motion'), surface=$('enter'), canvas=$('globe'), phrase=$('phrase')
  const root=document.documentElement
  const star=window.spawnStar(canvas)
  if(!star){button.hidden=true;return ()=>ui.abort()}
  let endEffects, drag, moved=false, burst=-Infinity, running=false
  function update(){
    endEffects?.()
    const layer=new AbortController()
    running=!paused&&!reduce.matches
    root.classList.toggle('calm',!running)
    button.textContent=reduce.matches?'已减弱动效':running?'暂停动效':'开启动效'
    button.disabled=reduce.matches
    button.title=reduce.matches?'已遵循系统的减少动态效果设置':button.textContent
    star.setSpeed(running?1:0)
    const stopHalo=running?breathe(document):null
    sparkle(running,layer.signal)
    const stopWeave=window.spaceWeave($('weave'),()=>({
      mode:'home',motion:running,hue:0,
      energy:running?Math.max((canvas.starPulse?.trail||0)*.48,1-(performance.now()-burst)/950):0
    }))
    endEffects=()=>{
      layer.abort()
      stopHalo?.()
      stopWeave()
      for(const name of ['trail','inhale','spark','swell','dx','dy'])$('spectrum').style.removeProperty('--'+name)
    }
  }
  on(reduce,'change',update)
  on(button,'click',()=>{
    paused=!paused
    try { localStorage.setItem('studio.motion',paused?'off':'on') } catch {}
    update()
  })
  on(phrase,'focus',()=>star.set('listen'))
  on(phrase,'blur',()=>star.set('idle'))
  on(phrase,'input',()=>star.set(/续保|保单|保险|到期/.test(phrase.value)?'policy':/同事|找人|员工/.test(phrase.value)?'human':'listen'))
  on(surface,'pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    moved=false
    drag={id:e.pointerId,start:e.clientX,last:e.clientX}
    surface.setPointerCapture(e.pointerId)
    burst=performance.now()
  })
  on(surface,'pointermove',e=>{
    if(!e.isPrimary)return
    const b=surface.getBoundingClientRect()
    star.nudge(2*(e.clientX-b.x)/b.width-1,2*(e.clientY-b.y)/b.height-1)
    if(!drag||e.pointerId!==drag.id)return
    if(Math.abs(e.clientX-drag.start)>5)moved=true
    if(moved)star.drag((e.clientX-drag.last)*130/b.width)
    drag.last=e.clientX
  })
  on(surface,'pointerleave',()=>star.nudge(0,0))
  on(surface,'lostpointercapture',()=>{drag=null})
  on(surface,'click',e=>{if(moved&&e.detail){e.stopPropagation();e.preventDefault()}moved=false})
  update()
  return ()=>{
    ui.abort()
    endEffects()
    star.dispose()
    root.classList.remove('calm')
  }
}
