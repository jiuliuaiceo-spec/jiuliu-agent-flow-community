// Procedural orbit artwork. Draw only on mount and resize, no network assets.
const TAU=Math.PI*2
function paint(canvas,w,h){
  const d=Math.min(devicePixelRatio||1,2)
  canvas.width=Math.ceil(w*d);canvas.height=Math.ceil(h*d)
  const c=canvas.getContext('2d')
  c.scale(d,d);return c
}
function light(c,x,y,r,color,strength=1){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'transparent')
  c.globalAlpha=strength;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=1
}
function rand(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
function backdrop(){
 const el=document.getElementById('sky'),w=innerWidth,h=innerHeight,c=paint(el,w,h),rng=rand(203)
 c.fillStyle='#030b1c';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter'
 light(c,w*.48,h*.43,Math.max(.55*w,.51*h),'#0b3660',.74)
 light(c,w*.28,h*.55,h*.43,'#005272',.27);light(c,w*.75,h*.42,h*.46,'#242360',.48)
 // Fractal, coloured dust in a sloping band.
 const t=document.createElement('canvas'),u=t.width=Math.ceil(w*.6),v=t.height=Math.ceil(h*.6),tc=t.getContext('2d')
 const stars=tc.createImageData(u,v),array=Float32Array.from({length:65536},()=>rng())
 const n=(x,y)=>array[(x&255)+((y&255)<<8)]
 const interp=(a,b,f)=>a+(b-a)*f*f*(3-2*f)
 const noise=(x,y)=>{let i=Math.floor(x),j=Math.floor(y)
 return interp(interp(n(i,j),n(i+1,j),x-i),interp(n(i,j+1),n(i+1,j+1),x-i),y-j)}
 for(let y=0;y<v;y++)for(let x=0;x<u;x++){
   const f=x/u,a=y/v,band=a-.72+.55*f+.12*(noise(f*6,a*6)-.5)
   if(Math.abs(band)>.38)continue
   let dust=0
   for(let m=1;m<=64;m*=2)dust+=(noise(f*5*m+29,a*5*m+19)-.4)*Math.pow(m,-.58)
   let i=4*(x+y*u),intensity=.65*Math.pow(Math.max(0,dust+.24),2)*Math.exp(-46*band*band)
   stars.data[i]=24+65*f;stars.data[i+1]=90;stars.data[i+2]=170;stars.data[i+3]=intensity*160
 }
 tc.putImageData(stars,0,0);c.drawImage(t,0,0,w,h)
 for(let i=0;i<w*h/530;i++){
  const x=rng()*w,y=rng()*h,r=Math.pow(rng(),6),k=.2+.79*r
  c.fillStyle='rgba(175,220,255,'+(.12+.5*rng())+')';c.beginPath();c.arc(x,y,k,0,TAU);c.fill()
  if(r>.965){light(c,x,y,4+5*rng(),'#70c9ff',.35);if(r>.993){c.fillRect(x-5,y,10,.5);c.fillRect(x,y-6,.5,12)}}
 }
 for(let i=0;i<26;i++){
  c.lineWidth=.55;c.strokeStyle='rgba(90,190,255,'+(.044+.07*rng())+')';c.beginPath()
  for(let j=0;j<=240;j++){let x=j/240,y=.599+.029*Math.sin(x*14+i*.11)+.011*Math.cos(x*26+i*.15)+.05*Math.cos(x*6+i*.032)+i*.002
  c.lineTo(x*w,y*h)}c.stroke()
 }
}
function sphere(){
 const el=document.querySelector('#orb')
 if(!el)return
 const c=paint(el,600,476),rng=rand(27)
 c.translate(300,209)
 const ring=(x,y,a,b,col,l=1)=>{c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);c.strokeStyle=col;c.lineWidth=l;c.stroke()}
 light(c,0,0,246,'#156ad3',.52)
 c.globalCompositeOperation='lighter'
 c.save();c.scale(1,.32);light(c,0,540,255,'#0874c3',.51);c.restore()
 for(let i=0;i<10;i++){
  let a=116+i*15; c.setLineDash(i%3===0?[2,5]:[]);ring(0,166,a,a*.174,'rgba(99,192,255,'+(i%3===0?.46:.14)+')',.8)
 }
 c.setLineDash([])
 for(let i=0;i<90;i++){let a=rng()*TAU,d=110+rng()*155
 light(c,Math.cos(a)*d,166+Math.sin(a)*d*.17,1+rng()*2.5,'#9aeaff',.74)}
 c.scale(1,1.025)
 const col=c.createLinearGradient(-142,-90,128,68)
 ;['#22ebff','#79e6ff','#4895ff','#8878ff','#ffb9ef','#ffc092'].forEach((v,i)=>col.addColorStop(i/5,v))
 c.shadowBlur=28;c.shadowColor='#31b5ff';ring(0,0,151,151,col,4);c.shadowBlur=0
 c.globalCompositeOperation='source-over'
 const core=c.createRadialGradient(16,2,22,0,0,154)
 core.addColorStop(0,'#030b22');core.addColorStop(.74,'#071531');core.addColorStop(.92,'#102744');core.addColorStop(1,'#4887ad')
 c.fillStyle=core;c.beginPath();c.arc(0,0,151,0,TAU);c.fill()
 c.save();c.clip();c.globalCompositeOperation='lighter'
 light(c,-103,-90,120,'#1ca2f3',.34);light(c,136,-60,104,'#ff764a',.34)
 for(let i=0;i<165;i++){
   let f=i/164,s=2*f-1,t=Math.cos(s*1.57),r=Math.sqrt(1-s*s)
   c.strokeStyle=col;c.globalAlpha=.05+.33*Math.pow(.5+.5*Math.cos(f*10*Math.PI),14)
   c.lineWidth=.61;c.beginPath()
   for(let j=0;j<=185;j++){
    const a=j/185*Math.PI,X=-Math.cos(a),Z=Math.sin(a),wave=Math.sin(X*4.6+s*4.4+.5)*.28+Math.sin(s*10-X*3)*.13
    const x=X*151*r,y=151*(s+Z*t*wave)-X*Z*t*14
    c.lineTo(x,y)
    if(j%3===0&&i%3===0){c.fillStyle=col;c.fillRect(x,y,1.08,1.08)}
   }
   c.stroke()
 }
 c.globalAlpha=1
 for(let k=0;k<3;k++){
 c.shadowColor=['#43dfff','#6481ff','#ffd3ab'][k];c.shadowBlur=10;c.strokeStyle=col
 c.beginPath();c.moveTo(-163,-24+k*13)
 if(k===0)c.bezierCurveTo(-84,-72,52,72,134,-102)
 if(k===1){c.bezierCurveTo(-41,198,-77,-98,8,53);c.bezierCurveTo(96,208,150,101,157,-16)}
 if(k===2)c.bezierCurveTo(-4,-21,17,-167,158,-54)
 c.globalAlpha=.79;c.lineWidth=1.6;c.stroke();c.globalAlpha=.13;c.lineWidth=8;c.stroke()
 }
 c.restore();c.globalCompositeOperation='lighter'
 ring(0,0,151,151,col,1.45)
 for(const [a,color] of [[3.29,'#18efff'],[4.4,'#49eaff'],[5.2,'#ffefcb'],[5.95,'#ff9966'],[.79,'#e19eff'],[2.29,'#3b7bff']]){
  const x=150*Math.cos(a),y=150*Math.sin(a);light(c,x,y,31,color,.85);light(c,x,y,9,'#ffeeef')
 }
}
export function redraw(){sphere()}
let r
window.addEventListener('resize',()=>{clearTimeout(r);r=setTimeout(()=>{backdrop();sphere()},110)})
backdrop()
