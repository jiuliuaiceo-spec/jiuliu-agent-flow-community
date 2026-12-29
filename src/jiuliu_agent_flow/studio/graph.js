// Render a disposable one-hop view. The Studio owns documents, citations and access checks.
const icons={graph:'<circle cx="12" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="M10 8 6 15m8-7 4 7M8 18h8"/>',book:'<path d="M12 6Q6 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14"/>',company:'<path d="M3 21h18M5 21V4l10-2v19m0-13 5 1v12M9 7h2m-2 4h2m-2 4h2"/>',file:'<path d="M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h5"/>',tag:'<path d="M3 3h9l10 10-9 9L3 12z"/><circle cx="8" cy="8" r="1.2"/>',role:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2z"/>',time:'<path d="M3 10a9 9 0 1 1 1 6M2 5v6h6M12 7v5l3 2"/>',list:'<rect x="4" y="4" width="16" height="18" rx="2"/><rect x="8" y="2" width="8" height="4" rx="1" fill="white"/><path d="M8 11h8m-8 4h8"/>',drop:'<path d="m6 9 6 6 6-6"/>',arrow:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',fit:'<circle cx="12" cy="12" r="7"/><path d="M3 12h4m10 0h4M12 3v4m0 10v4"/><circle cx="12" cy="12" r="1"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.2 1.8Q12 12 12 14m0 3h.01"/>'}
function icon(n){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+icons[n]+'</svg>'}

const colors={file:['#1861ed','#e2efff','#67c3ff'],time:['#7661d9','#f0eaff','#bbabff'],company:['#1180d8','#e4f4ff','#56d9ff'],role:['#009c9e','#d8f9f4','#44e0ce'],tag:['#db8219','#fff2de','#ffcd62'],list:['#137eb6','#ddf7fb','#4adaf6']}
const artSvg={
 file:'<path d="M-19-19q0-5 5-5H7L20-11v31q0 5-5 5h-29q-5 0-5-5Z"/><path d="M6-24v10q0 4 4 4h10" fill="white" opacity=".7"/><path d="M-10-4H7M-10 4h20m-20 8H4" stroke="white" stroke-width="3.2" stroke-linecap="round"/>',
 role:'<circle cx="0" cy="-12" r="13"/><path d="M-23 17Q-21 5 0 5t23 12v2q0 5-6 5h-34q-6 0-6-5Z"/><path d="m-5 7 5 5 5-5-5 15Z" fill="white" opacity=".92"/>',
 time:'<circle r="24"/><circle r="18" fill="white" opacity=".97"/><path d="M0-11V1l9 5" fill="none" stroke="#725bdd" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
 list:'<rect x="-20" y="-19" rx="5" width="40" height="45"/><rect x="-11" y="-25" rx="4" width="22" height="10" stroke="white" stroke-width="2"/><path d="M-9-5H9M-9 3H9m-18 8H4" stroke="white" stroke-width="3.4" stroke-linecap="round"/>',
 company:'<path d="m-21-19 26-6v48h-26Z"/><path d="M7-9 21-6V23H7Z"/><path d="M-15-11h3m5-1h4m-12 10h3m5-1h4m-12 10h3m5-1h4m15-6h4m-4 7h4M-10 23v-9h5v9" stroke="white" stroke-width="3"/>',
 tag:'<path d="M-23-19q0-4 4-4h18q4 0 6 3L24-1q3 4 0 7L7 23q-4 4-8 0l-20-20q-2-2-2-6Z"/><circle cx="-11" cy="-11" r="5" fill="white"/><path d="M2 11 12 1" stroke="white" stroke-width="3.2" stroke-linecap="round"/>'
}
function gradient(n,c){return '<linearGradient id="g'+n+'" x1="0.24" y1="0" x2=".6" y2="1"><stop stop-color="'+c[2]+'"/><stop offset=".7" stop-color="'+c[0]+'"/><stop offset="1" stop-color="'+c[0]+'"/></linearGradient>'}
function defs(){return '<defs>'+Object.entries(colors).map(([n,c])=>gradient(n,c)).join('')+
'<linearGradient id="pearl" x1="0" y1="0" x2=".4" y2="1"><stop stop-color="#fff"/><stop offset=".56" stop-color="#fafdff"/><stop offset="1" stop-color="#daebff"/></linearGradient>'+
'<linearGradient id="crystal" x1="0" y1="0" x2=".85" y2=".75"><stop stop-color="#81e8ff"/><stop offset=".44" stop-color="#258eff"/><stop offset="1" stop-color="#1851da"/></linearGradient>'+
'<linearGradient id="seal" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#55f5d9"/><stop offset="1" stop-color="#00a7b6"/></linearGradient>'+
'<radialGradient id="glow"><stop stop-color="#87c3ff" stop-opacity=".75"/><stop offset="1" stop-color="#54b9ff" stop-opacity="0"/></radialGradient>'+
'<filter id="shadow" x="-70%" y="-70%" width="240%" height="280%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#205dab" flood-opacity=".18"/></filter>'+
'<filter id="thin" x="-60%" y="-60%" width="220%" height="240%"><feDropShadow dx="0" dy="3" stdDeviation="2" flood-color="#1a72fa" flood-opacity=".17"/></filter>'+
['#377ffd','#03a6a1'].map((c,i)=>'<marker id="m'+i+'" viewBox="0 0 10 10" markerWidth="7" markerHeight="7" refX="8" refY="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10 2.5 5Z" fill="'+c+'"/></marker>').join('')+'</defs>'}

function short(value,limit) {
 const chars=Array.from(value)
 return chars.length<=limit ? value : chars.slice(0,limit-1).join('')+'…'
}

export function graphMarkup(state,center,esc,refresh){
 const choices=state.docs.map(d=>'<option value="'+esc(d.id)+'" '+(d.id===center?'selected':'')+'>'+esc(d.title)+'</option>').join('')
 return `<div class="kg-root">
<div class="kg-head"><h1>关系图谱<small>第二层</small></h1><div class="meta"><span>文档 <b>${state.docs.length}</b></span><i></i><span>全部关系 <b>${state.edges.length}</b></span><button class="rebuild" data-act="rebuild">${refresh}重建图谱</button></div></div>
<div class="board">
<section class="pane graphPane"><div class="tools">
<select id="center" aria-label="中心文档">${choices}</select>

<div class="mode" role="group" aria-label="关系方向"><button data-dir="both">全部关系</button><button data-dir="out">从这里出发</button><button data-dir="in">反向查找</button></div>
<button class="square expand" title="专注看图" aria-label="专注看图" data-action="expand"><i data-ic="expand"></i></button>
</div>
<div class="scene"><svg id="atlas" role="group" aria-label="知识关系图"></svg>
<div class="jump"><button title="缩小" aria-label="缩小" data-action="minus"><i data-ic="minus"></i></button><button id="level" title="恢复 100%" data-action="fit">100%</button><button title="放大" aria-label="放大" data-action="plus"><i data-ic="plus"></i></button><i></i><button title="图谱居中" aria-label="图谱居中" data-action="fit"><i data-ic="fit"></i></button></div>
<div class="legend"><span><i></i>从本文出发</span><span><i></i>指向本文</span></div>
</div>
</section>
<section class="kg-side pane"><div class="linehead"><h2>关系与出处</h2><span id="count" class="count"></span></div><div class="kg-pages" hidden></div><div id="rels"></div>
<section class="inspector" id="detail" aria-live="polite"></section></section></div>
<div class="tail"><span>${state.edges.length === 200 ? "当前只展示前 200 条关系。完整查询请用命令行。" : "点击节点核对出处。图谱提供线索，职责以原件为准。"}</span><small>JIULIU AI　/　LIVING KNOWLEDGE</small></div>
</div>`
}

export function mountGraph(root, state, center, dir, edges, esc, range, setDirection){
 const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)]
 const byId=new Map(state.docs.map(d=>[d.id,d]))
 const title=k=>byId.get(k)?.title || k
 const display=k=>title(k).replace(/^QY-[a-z0-9]+ (材料单 · 第 \d+ 轮)$/i,'$1')
 const pageSize=6
 let page=0,index=0,arr=[],scale=1,dx=0,dy=0,rect,drag=null
 const relations=edges.map((e,i)=>{
   const back=e.source!==center, k=back?e.source:e.target, isDoc=e.target_type==='document'
   const type=e.kind==='references'?(k.startsWith('QY-')?'list':'file'):e.kind==='supersedes'?'time':e.kind
   const name=isDoc?display(k):k,lab=(back?'被':'')+state.kinds[e.kind]
   const info=state.kinds[e.kind]+(isDoc?'《'+title(e.target)+'》':'　'+e.target)
   return {id:i,name,lab,k,type,ref:e.citation,back,info,e,isDoc}
 })
 const rank=o=>['引用','被引用','替代','被替代','所属公司','责任岗位','标签'].indexOf(o.lab)
 relations.sort((a,b)=>rank(a)-rank(b))

function gSmall(){return $('#atlas').clientWidth<560}function hub(){
return '<g class="node" data-act="doc" data-key="'+esc(center)+'" tabindex="0" role="button" aria-label="查看中心文档原文">'+
'<ellipse rx="158" ry="112" cy="-6" fill="url(#glow)"/>'+
[102,86,70].map((r,i)=>'<ellipse cy="18" rx="'+r+'" ry="'+r*.35+'" fill="'+(i===2?'#c6e7ff87':'none')+'" stroke="'+['#a4d7ff','#ffffff','#64c4ff'][i]+'" stroke-width="'+(i===2?2:1.6)+'"/>').join('')+
'<ellipse rx="64" ry="21" cy="20" fill="url(#pearl)" stroke="#8acfff" stroke-width="1.5" filter="url(#shadow)"/><ellipse rx="60" ry="19" cy="15" stroke="#fff" stroke-width="3" fill="#d4efff"/>'+
'<circle class="focusring" r="70" fill="transparent" stroke="none"/><g class="node-art"><g transform="translate(-2,-22) rotate(-7)"><g filter="url(#shadow)"><path d="M-37-34q0-7 7-7h52l11 11v68q0 7-7 7h-56q-7 0-7-7Z" transform="translate(-7,1)" fill="#79c4ff" stroke="#f9fcff" stroke-width="2"/>'+
'<path d="M-36-40q0-8 8-8h40l24 24v61q0 8-8 8h-56q-8 0-8-8Z" fill="url(#crystal)" stroke="white" stroke-width="2"/>'+
'<path d="M12-47v16q0 8 8 8h16" fill="#c5edff"/><path d="M-19-20h16m-16 15h37m-37 14h30m-30 13h13" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'+
'</g><circle cx="31" cy="30" r="19" fill="url(#seal)" stroke="#fff" stroke-width="3"/><path d="m23 30 6 6 11-12" stroke="white" stroke-width="4" stroke-linecap="round" fill="none"/></g></g>'+
'<text text-anchor="middle" y="82" font-size="21.5" font-weight="700" fill="#082f6b" stroke="#eaf6ff" stroke-width="5" paint-order="stroke">'+esc(short(display(center),gSmall()?7:11))+'</text>'+
'<text text-anchor="middle" y="105" class="typeText">中心文档　·　v'+byId.get(center).version+'</text></g>'
}
function node(o,i,x,y){
 let active=index===i,c=colors[o.type],f=active?c[0]:'#cadff6'
 return '<g class="node '+(active?'active':'')+'" transform="translate('+x+' '+y+')" tabindex="0" role="button" data-edge="'+i+'" aria-pressed="'+active+'" aria-label="'+esc(o.lab)+' '+esc(o.name)+'">'+
 '<rect x="-88" y="-54" width="176" height="135" fill="transparent"/>'+
 (active?'<circle r="53" fill="'+c[0]+'0d" stroke="'+c[0]+'42" stroke-width="1.5"/><circle r="47" fill="#ffffff99" stroke="'+c[0]+'" stroke-width="1.5"/>':'')+
 '<g class="node-art"><circle r="39" cy="2" fill="#d1e6fb" filter="url(#shadow)"/><circle class="focusring" r="39" fill="url(#pearl)" stroke="'+f+'" stroke-width="1.2"/><circle r="36" fill="none" stroke="white" stroke-width="1.5"/><g fill="url(#g'+o.type+')" transform="scale(.87)" filter="url(#thin)">'+artSvg[o.type]+'</g></g>'+
 '<text class="titleText" text-anchor="middle" y="71">'+esc(short(o.name,gSmall()?7:11))+'</text></g>'
}
function positions(n,m){
 let all=[[-250,-176],[-305,4],[-241,176],[250,-176],[305,4],[241,176]];
 if(m)all=[[-146,-211],[-162,-12],[-148,185],[146,-211],[162,-12],[148,185]]
 if(n===6)return all;if(n===5)return [all[0],all[1],all[2],all[3],all[5]]
 if(n===4)return [all[0],all[2],all[3],all[5]]
 if(n===3)return [all[0],all[2],all[4]]
 if(n===2)return [all[1],all[4]]
 if(n===1)return [all[4]]
 return []
}
function wire(o,i,x,y,m){
 const f=o.back?'#009b9c':'#357bfa',active=i===index,sg=Math.sign(x),sy=Math.sign(y),h=Math.abs(y)>30
 const x1=sg*(h?61:m?61:87),y1=h?(sy<0?-31:35):0,x2=x-sg*(h?(m?32:43):48),y2=y+(h?-sy*(m?42:26):0)
 const d='M'+x1+' '+y1+' C'+(x1+sg*(h?64:50))+' '+y1+' '+(x2-sg*(h?53:38))+' '+y2+' '+x2+' '+y2
 const mx=(x1+x2)*.5,my=(y1+y2)*.5+(h?(m&&sy>0?28:0):m?-48:-17)
 return '<g class="linkbtn" data-edge="'+i+'"><path d="'+d+'" fill="none" stroke="transparent" stroke-width="24"/><path class="beam" d="'+d+'" fill="none" stroke="'+f+'" opacity="'+(active ? .99 : .65)+'" stroke-width="'+(active?2.8:1.8)+'" '+(o.back?'stroke-dasharray="6 5" ':'')+'marker-'+(o.back?'start':'end')+'="url(#m'+(o.back?1:0)+')"/>'+
 '<g transform="translate('+mx+' '+my+')"><rect x="'+(-(o.lab.length*14+21)/2)+'" y="-13" height="26" rx="12" width="'+(o.lab.length*14+21)+'" fill="'+(active?f:'#ffffff')+'" stroke="'+(active?f:f+'40')+'"/><text fill="'+(active?'white':o.back?'#007579':'#2e61a6')+'" font-size="13.5" font-weight="600" text-anchor="middle" y="5">'+esc(o.lab)+'</text></g></g>'
}
function draw(){
 const g=$('#atlas'),m=g.clientWidth<560,W=m?505:890,H=m?673:604;
 rect={W,H};g.setAttribute('viewBox','0 0 '+W+' '+H)
 let pts=positions(arr.length,m);
 let rings=[.72,.88,1.09].map((s,i)=>'<ellipse rx="'+(m?213:378)*s+'" ry="'+(m?247:211)*s+'" fill="none" stroke="'+['#76adea44','#fff','#93bdf14d'][i]+'" stroke-width="'+(i===1?'2':'1')+'" '+(i===2?'stroke-dasharray="3 7"':'')+'/>').join('')
 let sky=Array.from({length:42},(_,i)=>'<circle cx="'+((i*1597.76)%W-W/2)+'" cy="'+((i*i*63.2)%H-H/2)+'" r="'+(i%4===0?3:1.7)+'" fill="'+['#fff','#62bafa88','#41d6d68e','#b8d5ff'][i%4]+'"/>').join('')
 g.innerHTML=defs()+'<g id="universe">'+sky+rings+pts.map(([x,y],i)=>wire(arr[i],i,x,y,m)).join('')+hub()+pts.map(([x,y],i)=>node(arr[i],i,x,y)).join('')+(!arr.length?'<text y="156" fill="#446486" text-anchor="middle" font-size="16">这个方向暂无关系</text>':'')+'</g>'
 transform()
}
function transform(){
 const {W,H}=rect
 dx=Math.max(-W*.49*scale,Math.min(dx,W*.49*scale));dy=Math.max(-H*.49*scale,Math.min(dy,H*.49*scale));
 $('#universe').setAttribute('transform','translate('+(W/2+dx)+' '+(H/2-22+dy)+') scale('+scale+')')
 $('#atlas').classList.toggle('zoom',scale>1);$('#level').textContent=Math.round(scale*100)+'%'
 $('[data-action=minus]').disabled=scale<=.6;$('[data-action=plus]').disabled=scale>=2
}

function render(){
 arr=relations.slice(page*pageSize,(page+1)*pageSize)
 all('[data-dir]').forEach(b=>{b.classList.toggle('on',b.dataset.dir===dir);b.setAttribute('aria-pressed',b.dataset.dir===dir)})
 $('#count').textContent=relations.length
 const pages=$('.kg-pages'), total=Math.ceil(relations.length/pageSize)
 pages.hidden=total<=1
 if(total>1)pages.innerHTML='<button data-action="prev" '+(!page?'disabled':'')+'>上一页</button>'+(page+1)+' / '+total+'<button data-action="next" '+(page>=total-1?'disabled':'')+'>下一页</button>'
 $('#rels').innerHTML=arr.map((o,i)=>'<button class="rel '+(index===i?'on':'')+'" data-edge="'+i+'" aria-pressed="'+(i===index)+'" title="'+esc(o.name)+'"><span class="minipic '+o.type+'">'+icon(o.type)+'</span><div><b class="clip">'+esc(o.name)+'</b><small>'+esc(o.lab)+(o.e.resolved?'':' · 待补')+'　·　第 '+range(o.ref)+' 行</small></div>'+icon('arrow')+'</button>').join('')||'<div class="empty">这个方向没有关联记录<br>可以切换方向，或查看原文。</div>'
 const o=arr[index]
 $('#detail').innerHTML=o?'<h3>'+icon('book')+'原文依据</h3><div class="label">'+esc(title(o.e.source))+'　v'+o.ref.version+' · 第 '+range(o.ref)+' 行</div><p>'+esc(o.info)+(o.e.resolved?'':' · 待补')+'</p><div class="kg-flex gap"><button class="kg-tool kg-primary" data-act="edge" data-i="'+o.id+'">查看原文 '+icon('arrow')+'</button>'+(o.isDoc&&byId.has(o.k)?'<button class="kg-tool" data-act="graph" data-key="'+esc(o.k)+'">以此为中心</button>':'')+'</div>':'<button class="kg-tool" data-act="doc" data-key="'+esc(center)+'">查看中心文档</button>'
 draw()
}
function handle(event){
 const button=event.target.closest('[data-action],[data-edge],[data-dir]')
 if(!button||document.body.classList.contains('busy'))return
 const {action,edge,dir:mode}=button.dataset
 if(mode){
   if(dir!==mode){setDirection(mode)}
   return
 }
 if(edge!==undefined){
   const inMap=button.closest('#atlas'), repeated=index===+edge
   index=+edge
   render()
   const selector='[data-edge="'+index+'"]'
   if(inMap&&(root.classList.contains('kg-focus')||innerWidth<=980||repeated)){
     $('#detail [data-act=edge]').click()
   }else if(inMap){
     const row=$('#rels '+selector)
     row.scrollIntoView({block:'nearest'})
     if(event.type==='keydown')$('#atlas .node'+selector).focus()
   }else $('#rels '+selector).focus({preventScroll:true})
   return
 }
 switch(action){
 case 'expand':{
   const on=root.classList.toggle('kg-focus')
   button.title=on?'退出专注':'专注看图'
   button.setAttribute('aria-label',button.title)
   button.innerHTML=icon(on?'close':'expand')
   return
 }
 case 'next':case 'prev':
   page+=action==='next'?1:-1;index=0;dx=dy=0;scale=1;render()
   $('#rels').scrollTop=0;$('#rels button')?.focus({preventScroll:true});break
 case 'fit':scale=1;dx=dy=0;transform();break
 case 'minus':case 'plus':scale=Math.min(2,Math.max(.6,+(scale+(action==='plus' ? .2 : -.2)).toFixed(1)));if(scale<=1)dx=dy=0;transform();break
 }
}
root.addEventListener('click',handle)
root.addEventListener('keydown',event=>{
 if(['Enter',' '].includes(event.key)&&event.target.matches('g[data-edge]')){event.preventDefault();handle(event)}
 if(event.key==='Escape'&&root.classList.contains('kg-focus')){event.preventDefault();$('.expand').click()}
})
all('[data-ic]').forEach(i=>i.outerHTML=icon(i.dataset.ic))
const atlas=$('#atlas')
atlas.onpointerdown=e=>{
 if(e.target.closest('[data-edge],[data-act]')||e.button!==0)return
 drag={x:e.clientX,y:e.clientY,a:dx,b:dy};atlas.setPointerCapture(e.pointerId);atlas.classList.add('dragging')
}
atlas.onpointermove=e=>{
 if(!drag)return
 const r=Math.max(rect.W/atlas.clientWidth,rect.H/atlas.clientHeight)
 dx=drag.a+(e.clientX-drag.x)*r;dy=drag.b+(e.clientY-drag.y)*r;transform()
}
atlas.onpointerup=atlas.onpointercancel=()=>{drag=null;atlas.classList.remove('dragging')}
render()
const observer=new ResizeObserver(()=>{
 if(!root.isConnected||!atlas.clientWidth)return
 if(innerWidth<=980&&root.classList.contains('kg-focus'))$('.expand').click()
 draw()
})
observer.observe(atlas)
return ()=>observer.disconnect()
}
