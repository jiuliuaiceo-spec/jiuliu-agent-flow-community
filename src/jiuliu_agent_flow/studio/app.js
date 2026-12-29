import {enterprise} from './enterprise.js'
import {createCabin} from './cabin.js'
import {mountOrbit} from './orbit.js'
import {graphMarkup,mountGraph} from './graph.js'
'use strict';
let unmountOrbit=null;
const $=sel=>document.querySelector(sel);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={home:'M3 4h7v6H3zM14 4h7v6h-7zM3 14h7v6H3zM14 14h7v6h-7z',book:'M12 6Q8 3 2 5v14q5-2 10 1 5-3 10-1V5q-6-2-10 1v14',graph:'M6 7l11 2M6 9l4 8m3 0 5-6M7 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M22 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M14 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',log:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-5v6l4 2',plus:'M5 12h14M12 5v14',arrow:'M4 12h16m-6-6 6 6-6 6',file:'M6 3h8l5 5v13H5V3h1m7 0v6h6M8 13h8m-8 4h5',agent:'M4 7h16v12H4zM12 3v4M8 12v2m8-2v2M2 11v4m20-4v4',check:'M4 12l5 5L20 6',user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',refresh:'M4 12a8 8 0 0 1 14-5l2 2m0-5v5h-5m5 3a8 8 0 0 1-14 5l-2-2m0 5v-5h5'};
function ico(key,n=19){return '<svg viewBox="0 0 24 24" width="'+n+'" height="'+n+'" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'}
const tabs={home:'协作工作台',book:'知识库',graph:'关系图谱',log:'任务记录'},roles={employee:'车队专员',research:'查证 Agent',check:'核验 Agent'},stages={employee:'员工补件',research:'查找依据',check:'核验材料',review:'老板验收',done:'已结案'},kinds={dispatched:'已派发',received:'已收件',accepted:'已接单',working:'处理中',done:'已交付',returned:'被退回',resubmitted:'进入下一版',reviewed:'已复核',feedback:'确认完毕'};
let space=sessionStorage.getItem('jlSpace')||''
let S, tab='orbit', focusKey='renewal', direction='both',waiting=false,timer,selectedRef=[],focusEdges=[],draftId,importKey,query='',lastHits=[];
const content=$('#content'), panel=$('#panel');
const btn=(label,act,cls='btn',extra='')=>'<button type="button" class="'+cls+'" data-act="'+act+'" '+extra+'>'+label+'</button>';
const tag=(t,c='')=>'<span class="badge '+c+'">'+esc(t)+'</span>';
const top=(h,d,controls='')=>'<div class="top split"><div><h1>'+h+'</h1><p class="muted">'+d+'</p></div>'+controls+'</div>';
const card=(h,body,other='')=>'<section class="card">'+(h?'<div class="split"><h2>'+h+'</h2>'+other+'</div>':'')+body+'</section>';
const lineRange=r=>r.first_line===r.last_line?r.first_line:r.first_line+'–'+r.last_line;
const title=key=>S.docs.find(d=>d.id===key)?.title||key;
const docBtn=(k,v,label)=>btn(esc(label||title(k)),'doc','plain','data-key="'+esc(k)+'" data-version="'+(v||'')+'"');
const lookup=(label,id,doc)=>'<div class="leading"><span class="ico">'+ico(id)+'</span><div><b>'+label+'</b><small>'+doc+'</small></div></div>';
const call=(t,warn=false)=>'<div class="call'+(warn?' warn':'')+'">'+t+'</div>';
const links=(docs)=>docs.map(d=>btn(lookup(esc(d.title),'file',esc(d.id)+' · v'+d.version)+ico('arrow',16),'doc','row','data-key="'+esc(d.id)+'"')).join('')||'<div class="blank">还没有文档。</div>';
const jobLink=(j)=>btn('<div><b class="word">'+esc(j.title)+'</b><small class="token">'+esc(j.job)+'</small></div>'+tag(j.terminal?'已结案':'继续办理',j.terminal?'gray':''),'open','row','data-key="'+j.job+'"');
function toast(t,err=false){const el=$('#notice');clearTimeout(timer);el.textContent=t;el.className=err?'error':'';timer=setTimeout(()=>el.textContent='',err?5000:1900)}
function modal(h,b){$('#dTitle').textContent=h;$('#inside').innerHTML=b+'<div role="alert" class="errorText" id="modalError"></div>';if(!panel.open)panel.showModal();panel.scrollTop=0}
function failure(e){const t=e.message||'请求失败';if(panel.open){$('#modalError').textContent=t;$('#modalError').scrollIntoView({block:'nearest'})}else toast(t,true)}
async function api(name,data={}){const r=await fetch('/api/'+name,{method:'POST',headers:{'Content-Type':'application/json','X-Studio':'local','X-Workspace':space,...(name.startsWith('model/')?{'X-Studio-Session':sessionId()}:{})},body:JSON.stringify(data)});const value=await r.json();if(!r.ok)throw new Error(value.error||'操作未完成，请刷新。');return value}
async function load(job){S=await api('state',{job:job||''})}
const cabin=createCabin()
const views=new Map()
let revision, surfaceSpace, currentView, noteDraft
const biz=enterprise({esc,btn,api,modal,toast,ico,tag,call,card,refs,show,load,run,preview,jobLink,
 get:()=>S,model:()=>currentModel,enter:enterSpace})

// Commit the switch only after both reads succeed. Never pair the old screen with a new tenant.
async function enterSpace(id){
 const old=space
 let data,model
 space=id
 try{
   data=await api('state',{job:''})
   model=await api('model/status')
   sessionStorage.setItem('jlSpace',id)
 }catch(error){space=old;throw error}
 discardViews()
 noteDraft=null;surfaceSpace=undefined
 draftId=null;query='';lastHits=[];selectedRef=[];focusEdges=[];focusKey='';direction='both';pending=null
 biz.reset()
 S=data
 syncModel(model)
 show(S.company?'desk':'orbit')
}

function foldView(){
 if(currentView)currentView.scroll=content.scrollTop
 cabin.fold()
}
function discardViews(){
 for(const view of views.values())view.cleanup?.()
 views.clear()
 currentView=null
 content.replaceChildren()
}
function keepNote(){
 if(!currentView?.noteKey)return
 const memo=content.querySelector('#memo')
 if(memo)noteDraft={key:currentView.noteKey,text:memo.value,
   items:Array.from(content.querySelectorAll('input[type="checkbox"]'),input=>[input.value,input.checked])}
}
function noteKey(){
 const c=S.current
 return c?.stage==='employee'?JSON.stringify([space,c.job,c.turn,c.template,c.stage]):null
}
function fillNote(){
 if(!noteDraft||currentView.noteKey!==noteDraft.key)return
 const memo=content.querySelector('#memo')
 if(!memo)return
 memo.value=noteDraft.text
 const items=new Map(noteDraft.items)
 for(const input of content.querySelectorAll('input[type="checkbox"]')){
   if(items.has(input.value))input.checked=items.get(input.value)
 }
}
function refreshScene(fresh){
 if(fresh){
   unmountOrbit?.()
   $('#scene').innerHTML=orbit()
   const pages=S.company?{desk:'企业空间',...tabs}:tabs
   $('#nav').innerHTML=Object.entries(pages).map(([k,v])=>btn(ico(k==='desk'?'layers':k)+'<span>'+v+'</span>','nav','','data-key="'+k+'" aria-controls="orbitOutput"')).join('')
   clock()
   unmountOrbit=mountOrbit()
   cabin.reset()
 }else{
   // Only change data-bearing labels. Keep the star, its canvas, the roles and the query mounted.
   const template=document.createElement('template')
   template.innerHTML=orbit()
   for(const selector of ['.wingHead small','.orbitAction','.quickRow','.actor strong','.actor small']){
     const updated=template.content.querySelectorAll(selector)
     document.querySelectorAll('#scene '+selector).forEach((node,i)=>node.replaceWith(updated[i]))
   }
 }
}
// Fold keeps the current DOM intact. Switching modules detaches inactive controls and their
// reference tables together; successful data changes invalidate all stale views.
function show(where=tab,navigation=false){
 const fresh=surfaceSpace!==space
 if(!S.company&&where==='desk')where='orbit'
 if(fresh&&S.company&&where==='orbit')where='desk'
 document.title='玖陆 · 生命系统 | '+(S.company?.name||'栖云示例车队')
 Object.assign(roles,S.current?.rule?{employee:S.current.rule.submit,research:S.current.rule.actors.research.name,check:S.current.rule.actors.check.name}:{employee:'车队专员',research:'查证 Agent',check:'核验 Agent'})
 document.body.classList.toggle('company',!!S.company)
 if(panel.open)panel.close()
 toast('')
 const nextRevision=JSON.stringify(S)
 const changed=fresh||nextRevision!==revision
 keepNote()
 if(noteDraft?.key!==noteKey())noteDraft=null
 if(changed){
   discardViews()
   if(!fresh&&navigation){query='';lastHits=[]}
   revision=nextRevision
   refreshScene(fresh)
   surfaceSpace=space
 }
 if(where==='orbit'){tab=where;return}
 if(currentView){
   if(!$("#orbitOutput").hidden)currentView.scroll=content.scrollTop
   if(currentView.key!==where)currentView.nodes.append(...content.childNodes)
 }
 tab=where
 document.body.classList.toggle('graph-page',tab==='graph')
 const previous=views.get(tab)
 if(!navigation&&previous){previous.cleanup?.();views.delete(tab)}
 const reuse=views.get(tab)
 const origin=S.company?.name||'栖云示例车队 · 模拟企业'
 cabin.present(tab,tab==='desk'?'企业空间':tabs[tab],origin,ico(tab==='desk'?'layers':tab,23))
 if(reuse){
   if(currentView!==reuse)content.replaceChildren(reuse.nodes)
   currentView=reuse
   selectedRef=reuse.refs
   focusEdges=reuse.edges
   content.scrollTop=reuse.scroll||0
   return
 }
 selectedRef=[]
 focusEdges=[]
 const html=({home:S.company?biz.task:home,book,graph,log,desk:biz.dashboard})[tab]()
 content.innerHTML=(S.missing?.length?call('有 '+S.missing.length+' 笔 Temporal 历史暂不可用，请核对本地服务的保留期限。未重建或覆盖旧记录。',true):'')+html
 currentView={key:tab,refs:selectedRef,edges:focusEdges,nodes:document.createDocumentFragment(),noteKey:tab==='home'?noteKey():null}
 views.set(tab,currentView)
 if(tab==='graph'&&$('.kg-root'))currentView.cleanup=mountGraph($('.kg-root'),S,focusKey,direction,focusEdges,esc,lineRange,value=>{direction=value;show('graph')})
 fillNote()
 content.scrollTop=0
}

function refs(rows){return rows.map((row,idx)=>{let i=selectedRef.push(row.citation)-1,r=row.citation;return '<div class="quote"><span class="refno">['+(idx+1)+']</span> '+esc(row.excerpt)+'<br>'+btn(ico('file',16)+esc(S.docs.find(d=>d.id===r.document&&d.version===r.version)?.title||r.document)+' · v'+r.version+' · 第 '+lineRange(r)+' 行','cite','plain','data-i="'+i+'"')+'</div>'}).join('')||'<div class="blank">未找到可核实的条文</div>'}
function art(){return '<svg class="art" viewBox="0 0 406 210" role="img" aria-label="一辆沿协作路线行驶的示例车"><defs><pattern id="p" width="17" height="17" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#91daca" opacity=".27"/></pattern><linearGradient id="cab" x2="0" y2="1"><stop stop-color="#defbd8"/><stop offset="1" stop-color="#70d4b0"/></linearGradient></defs><rect width="406" height="210" fill="url(#p)"/><g fill="none" stroke-linejoin="round"><path d="M8 185L140 109H254L387 32M30 204l133-77h112l127-73" stroke="#336765" stroke-width="2"/><path d="M15 195l135-78h112L396 40" stroke="#94dbba" stroke-width="2" stroke-dasharray="6 7"/><path d="M34 61l48 30 51-32 116 69 69-41 55 33" stroke="#72c4a3" stroke-width="2"/><g fill="#163d40" stroke="#9deac4" stroke-width="2"><circle cx="34" cy="61" r="7"/><circle cx="133" cy="59" r="6"/><circle cx="318" cy="87" r="7"/><circle cx="373" cy="120" r="7"/></g></g><g transform="translate(69,42)"><ellipse cx="135" cy="126" rx="114" ry="15" fill="#102f34"/><path fill="url(#cab)" d="M30 76l19-30q7-10 25-10h72q17 0 31 13l27 26 29 6q11 3 13 15v15l-10 5H23L10 108V91q1-9 20-15Z"/><path fill="#205458" d="M45 73l14-23q4-5 14-5h33v28zm70-28h31q12 0 23 10l19 18h-73Z"/><path d="M114 77v30m8-22h16m-80 0h15" stroke="#369680" stroke-width="3" stroke-linecap="round"/><path d="M218 87l23 3 3 9h-14Z" fill="#fff2b0"/><path d="M12 90h17v7H11" fill="#ef9b66"/><g stroke="#132e36" stroke-width="10" fill="#8ea9a5"><circle cx="58" cy="115" r="16"/><circle cx="201" cy="115" r="16"/></g></g><circle cx="286" cy="40" r="22" fill="#a9f6ce"/><path d="M276 40l7 7 13-15" stroke="#19483b" fill="none" stroke-width="4" stroke-linecap="round"/></svg>'}
const fresh=()=>btn(ico('plus',17)+'新建任务','new','ghost');
// Each step reflects persisted workflow state, never a simulated response.
function agentStrip(stage,result,stale) {
 const captions=['老板派单','员工补件','查证 Agent','核验 Agent','老板验收']
 const hints=['已创建','提交材料单','查制度与岗位','逐项核对材料','由人决定']
 const progress=['create','employee','research','check','review','done'].indexOf(stage)
 const verified=stale?'依据已变化':result.decision==='ready'?'材料已齐':result.supported?'发现缺项':'依据待核'
 const receipt=['任务已登记','材料已提交',stale?'依据已变化':result.supported?'已定位依据':'依据待核',verified,'人工已确认']
 const colors=['#277bfc','#2486e7','#2063ee','#00a699','#1471fa']
 const person='<circle cx="36" cy="27" r="9"/><path d="M19 50q0-12 17-12t17 12v2H19Z"/>'
 const board='<rect x="22" y="18" width="28" height="36" rx="5"/><rect x="28" y="15" width="16" height="7" rx="3" stroke="white" stroke-width="2"/><path d="M29 31h14m-14 7h14m-14 7h9" stroke="white" stroke-width="3"/>'
 const agent='<path d="M36 15v9" stroke="currentColor" stroke-width="3"/><circle cx="36" cy="14" r="3.5"/><rect x="17" y="22" width="38" height="29" rx="12"/><rect x="22" y="27" width="28" height="17" rx="8" fill="#072e77"/><path d="M30 34v4m12-4v4" stroke="#87fffc" stroke-width="4" stroke-linecap="round"/><path d="M13 33v8m46-8v8" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>'
 const seal='<path d="M36 16 52 22v12q0 12-16 21Q20 46 20 34V22Z"/><path d="m28 34 6 6 11-12" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" fill="none"/>'
 const badge=['','', '<circle cx="53" cy="49" r="7" fill="white" stroke="#165ada" stroke-width="3"/><path d="m58 54 6 6" stroke="#165ada" stroke-width="4" stroke-linecap="round"/>','<circle cx="53" cy="48" r="10" fill="#03bfa6" stroke="white" stroke-width="2"/><path d="m48 48 4 4 6-7" fill="none" stroke="white" stroke-width="2.6"/>','']
 return '<ol class="agent-strip" aria-label="本轮进度">'+captions.map((name,i)=>{
   const status=i<progress?receipt[i]:i===progress?hints[i]:'等待上一步'
   const ink=colors[i]
   const glyph='<svg class="pilot" aria-hidden="true" viewBox="0 0 72 72" color="'+ink+'"><defs><linearGradient id="step'+i+'" x2=".25" y2="1"><stop stop-color="'+(i===3?'#4aebda':'#55c9ff')+'"/><stop offset="1" stop-color="'+ink+'"/></linearGradient></defs><circle cx="36" cy="36" r="32" fill="#fff" stroke="currentColor" stroke-opacity=".16"/><g fill="url(#step'+i+')">'+[person,board,agent,agent,seal][i]+badge[i]+'</g></svg>'
   return '<li class="'+(i<progress?'passed':i===progress?'working':'next')+'" '+(i===progress?'aria-current="step"':'')+'><div>'+glyph+'</div><span><strong>'+name+'</strong><small>'+status+'</small></span></li>'
 }).join('')+'</ol>'
}

function home(){
 let c=S.current,n=S.jobs.filter(j=>!j.terminal).length;
 if(!c)return top('协作工作台','在一家公司里，体验人和 Agent 如何一起办事。')+'<section class="banner"><div><div class="over">栖云示例车队　 /　 场景 01</div><h2>这辆车，续保资料齐了吗？</h2><p>从老板派单开始，替员工补交材料，让两位 Agent 查制度、核清单。最后由你决定退回或验收。</p><div class="actions">'+btn('开始续保演练 '+ico('arrow',17),'start')+btn('其他任务','new','ghost')+'</div></div>'+art()+'</section><div class="grid">'+card('一笔任务的五个环节',['老板派单','员工补件','查证 Agent','核验 Agent','老板验收'].map((s,i)=>'<div class="row">'+lookup(s,['user','file','book','agent','check'][i],['选定车辆与核对事项','对照实际收到的资料勾选，允许缺项','从知识库检索制度和岗位表，列出原文','逐项核对实际材料与引用版本','有缺项就退回原单，补齐后再确认'][i])+tag('0'+(i+1),'gray')+'</div>').join(''))+card('共用知识库',links(S.docs),btn('查看图谱','graph','plain'))+'</div>';
 let s=c.stage,r=c.result,t=S.templates[c.template],done=s==='done';
 const steps=agentStrip(s,r,c.stale)
 let main='<div class="tagline">'+tag(done?'已结案':stages[s])+esc(({employee:'车队专员',research:'查证 Agent',check:'核验 Agent',review:'老板',done:'老板已确认'})[s])+'</div>';
 if(s==='employee'){
  main+='<h2>收到哪些材料？</h2><p class="intro">只勾选实际收到的材料，再提交给两位 Agent 处理。</p>';
  if(c.advice)main+=call('上轮退回意见　'+esc(c.advice),true);
  else main+=call('第一次演练可以保留一个缺项，看看系统怎样退回补件。');
  main+=t.items.map((v,i)=>'<label class="check"><input name="item" type="checkbox" value="'+esc(v)+'" '+((c.turn===1?i<t.items.length-1:c.previous.provided?.includes(v))?'checked':'')+'>'+esc(v)+'</label>').join('')+'<label class="field" for="memo">交接说明（选填）</label><textarea id="memo" maxlength="380" placeholder="例如：已找车主补交上期保单，请重新核对。"></textarea><div class="actions">'+btn('提交材料单 '+ico('arrow',16),'employee')+'</div>';
 }else if(s==='research'){
  main+='<h2>查证 Agent 准备查阅依据</h2><p class="intro">在同一知识库中检索「'+esc(t.query)+'」，再沿着图谱的引用关系找到岗位分工表，保存对应版本和行号。</p>'+call('本地规则执行，不调用外部大模型。')+'<div class="actions">'+btn('运行查证 Agent','research')+'</div>';
 }else if(s==='check'){
  main+='<h2>查证结果</h2>'+call(r.supported?'已找到制度和关联岗位表，核验 Agent 将回读原文和员工材料单。':'文档或关系未通过模板核对。只有预置条款及 1–999 天内的续保天数变更可自动核验。',!r.supported)+refs(r.sources)+'<div class="actions">'+btn('运行核验 Agent','check')+'</div>';
 }else{
  const allow=r.decision==='ready'&&!c.stale;
  main+='<h2>'+(done?'本单已验收':allow?'清单已核齐，请老板确认':'本单需要退回')+'</h2>';
  if(c.stale)main+=call(done?'结案后知识库已更新。以下保留当时的引用。':'制度或岗位表已更新或被替代，不能沿用旧结论。请退回并按当前依据重查。若模板文件已被替代，请先人工核对并调整模板。',!done);
  if(!r.supported)main+=call('制度或岗位职责与演练模板不符，或缺少可核实的引用。请人工核对原文，修订或切回适用版本后退回重查。',true);
  main+='<div class="section">'+t.items.map(i=>'<div class="row">'+esc(i)+(r.missing.includes(i)?tag('缺少','orange'):tag('已提交'))+'</div>').join('')+'</div>';
  main+='<h3 class="section">依据原文</h3>'+refs(r.sources);
  if(!done)main+='<p class="muted">核验只检查模板中的材料名称与版本。请亲自核对条文和实际情况，再决定是否确认。</p><div class="actions">'+(allow?btn('确认验收并结案','confirm'):'')+btn('退回补充','reject',allow?'ghost':'btn')+'</div>';
  else main+='<div class="actions">'+fresh()+btn('查看任务记录','history','ghost')+'</div>';
 }
 let side=card('本轮材料',r.submission?'<p>'+esc(r.provided.join('、')||'未提供材料')+'</p><p class="muted">'+esc(r.note||'无补充说明')+'</p><div class="actions">'+docBtn(r.submission.key,r.submission.version,'打开材料单 · v'+r.submission.version)+'</div>':'<p class="muted">等待员工提交。材料单将存入本地知识库，并关联对应制度。</p>');
 side+=card('知识依据',links(S.docs.filter(d=>[t.anchor,'roles'].includes(d.id))),btn('关系图谱','graph','plain','data-key="'+t.anchor+'"'));
 side+=card('任务动态',timeline(c,4),btn('全部 '+c.history.length,'history','plain'));
 if(r.sources?.length)side+=card('模型辅助研判','<p class="muted">基于本轮条文提供建议，审批仍由你决定。</p><div class="actions">'+btn(ico('spark',17)+(currentModel.enabled?'预览任务研判':'配置研判模型'),'insight','ghost')+'</div>')
 return top(esc(c.title),'<span class="token">'+c.job+'</span>　/　第 '+c.turn+' 轮 · '+(done?'已验收':n+' 笔待办'),fresh())+steps+'<div class="grid">'+card('',main)+'<div>'+side+'</div></div>';
}
function timeline(c,n=2048){return '<ol class="trail">'+c.history.slice(-n).reverse().map(e=>'<li><b>'+esc(roles[e.node])+'</b>　'+esc(kinds[e.kind]||e.kind)+'<small>'+new Date(e.at).toLocaleString('zh-CN',{hour12:false})+' · v'+e.revision+'</small></li>').join('')+'</ol>'}
function log(){return top('任务记录','按原任务号续办。切换任务不会丢失已提交的进度。',fresh())+card('全部任务',S.jobs.map(jobLink).join('')||'<div class="blank">还没有任务，请先创建一笔。</div>',tag(S.jobs.length+' 笔'))}
function book(){return top('共用知识库','员工与两个 Agent 从这里查阅同一批原件，引用随任务保存。','<div class="actions compact">'+btn(ico('spark',16)+'知识问答','ask','ghost')+btn('批量导入','biz-batch','ghost')+btn('导入文件','import','ghost')+btn(ico('plus',16)+'新建文档','write')+'</div>')+card('查找条款','<form class="filter" id="search"><input aria-label="查询关键词" id="q" value="'+esc(query)+'" maxlength="240" placeholder="输入制度、岗位或材料关键词" required><button class="btn">搜索</button>'+(query?btn('清除','clear','ghost'):'')+'</form>'+(query?refs(lastHits):'<small>仅检索当前选中且有效的版本。历史引用能回到当时的段落。</small>'))+card('文档目录',links(S.docs),tag(S.docs.length+' 份','gray'))}
function graph(){
 if(!S.docs.length)return card('关系图谱','<div class="blank">先在知识库新建或导入一份文档。</div>')
 if(!S.docs.some(d=>d.id===focusKey))focusKey=S.docs[0].id
 focusEdges=S.edges.filter(e=>(e.source===focusKey&&direction!=='in')||
   (e.target_type==='document'&&e.target===focusKey&&direction!=='out'))
 return graphMarkup(S,focusKey,esc,ico('refresh',16))
}
async function doc(key,v,ref,edge){
 const data=await api('doc',{key,version:v||null}),head=data.history.find(v=>v.selected).version,ver=v||head,readOnly=key.startsWith('QY-');
 const mark=ref&&await api('cite',{citation:ref});
 const lines=data.text.split(/\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/);// Keep the verified paragraph citation intact. Narrow the highlight only for an explicit matching declaration.
 let hit=ref
 if(edge&&mark){
   const kind={company:'公司',role:'岗位',tag:'标签',references:'引用',supersedes:'替代'}[edge.kind]
   const index=lines.findIndex((s,i)=>{
     if(i+1<ref.first_line||i+1>ref.last_line)return false
     const field=s.trim().match(/^(?:[-*+]\s+)?(引用|替代|岗位|公司|标签)\s*[:：]\s*(.+)$/)
     return field?.[1]===kind&&field[2].split(/[,，、;；]/).some(v=>v.trim()===edge.target)
   })
   if(index>=0)hit={first_line:index+1,last_line:index+1}
 }
 const line=lines.map((s,i)=>'<span class="'+(hit&&i+1>=hit.first_line&&i+1<=hit.last_line?'focused':'')+'">'+esc(s)+'</span>').join('\n');
 modal((lines.find(l=>l.trim())||key).trim().replace(/^#+\s*/,'').slice(0,80),'<div class="split"><div class="token">'+esc(key)+' · v'+ver+'</div>'+tag(ver===head?'选中版本':'历史版本',ver===head?'':'orange')+'</div>'+(mark?call('引用一致 · 第 '+lineRange(hit)+' 行<br>'+esc(hit===ref?mark.excerpt:lines[hit.first_line-1])):'')+'<pre>'+line+'</pre><div class="actions">'+(!readOnly?(head===ver?btn('修订文档','edit','ghost','data-key="'+esc(key)+'" data-version="'+head+'"'):btn('切回此版本','use','ghost','data-key="'+esc(key)+'" data-version="'+ver+'" data-head="'+head+'"')):'')+btn('在图谱中查看','graph','ghost','data-key="'+esc(key)+'"')+'</div><h3 class="section">版本历史</h3>'+data.history.map(h=>'<div class="row"><span>'+docBtn(key,h.version,'查看 v'+h.version)+(h.selected?'　当前':'')+'<small class="token">'+esc(h.source_hash.slice(0,24))+'…</small></span>'+tag(h.searchable?'可检索':'已留存','gray')+'</div>').join(''));
}
function editor(key,ver,value='',isFile=false){
 const meta='data-key="'+esc(key)+'" data-version="'+ver+'"';
 modal(isFile?'导入文档':key?'修订文档':'新建文档','<p class="muted">只放入虚构或公开材料。原文和历史将保存在本机。</p><label class="field" for="docKey">文档编号</label><input id="docKey" maxlength="80" placeholder="例如：office-policy" value="'+esc(key)+'" '+(key?'readonly':'')+'>'+(isFile?'<label class="field" for="file">选择文件</label><input id="file" type="file" accept=".md,.txt,.pdf,.docx"><p class="muted">UTF-8 文本最多 2 MiB。文字型 PDF 和 DOCX 需 Office 扩展，最多 16 MiB。仅保存抽取文字，不做 OCR。</p>':'<label class="field" for="docText">正文与关系</label><textarea id="docText" class="tall" maxlength="2097152" placeholder="# 标题&#10;&#10;在这里填写正文。&#10;&#10;引用：roles&#10;岗位：运营主管&#10;标签：交接">'+esc(value)+'</textarea><small>每项关系单独一行。引用、替代填写文档编号，公司、岗位、标签填写名称。示例为「引用：roles」。</small>')+'<div class="actions">'+btn(isFile?'导入':'保存版本',isFile?'upload':'save','btn',meta)+'</div>');
}
function help(){
 if(S.company)return modal('企业上手指南', '<ol class="bizGuide"><li>在企业空间导入制度，核对预览。没有文件时，在知识库新建文档。</li><li>配置两位 Agent，指定共同使用的制度。</li><li>配置流程并核对材料、金额和复核岗位。需要修改可复制新流程。</li><li>提交申请，故意漏一项，查看退回补件与原单回执。</li></ol>'+call('仅供本机模拟。资料以明文保存在本地数据目录，演练身份不能作为真实授权。')+btn('切换企业','biz-switch','btn ghost'))

 modal('使用说明','<p>这是本机模拟企业，角色切换用于演练，没有真实账号或组织权限。数据在当前数据目录内明文保存。请勿输入个人信息、客户资料、密码或真实保单。</p><h3 class="section">走一遍退回与验收</h3><ol><li>从协作工作台创建任务，保留一份缺项，提交材料。</li><li>依次运行查证和核验 Agent，查看条款出处。两者按本地规则执行。另可在模型设置中配置自己的服务，点击预览任务研判，核对摘录并同意后才会发出模型请求。</li><li>以老板身份退回原任务，补齐所有材料后重新运行两个 Agent，亲自确认结案。</li><li>从任务记录查看各轮结果。在知识库修订制度，再从历史任务回查旧引用。</li></ol><h3 class="section">环境边界</h3><p>默认使用 SQLite。如需启动可选的本机 Temporal，请参阅 docs/studio-temporal.md。网页不发送通知，不认定材料真伪，也不会替你审批。</p><h3 class="section">恢复进度</h3><p>关闭窗口后，使用原启动方式和数据目录重启，从任务记录继续。未提交的表单不会保存。</p>');
}
function newTask(){
 modal('老板派单','<label class="field" for="template">核对模板</label><select id="template"><option value="renewal">车辆续保</option><option value="handoff">车辆交接</option></select><label class="field" for="taskTitle">任务名称</label><input id="taskTitle" maxlength="80" value="'+esc(S.templates.renewal.title)+'"><p class="hint muted">模板决定核对项。修改名称不会自动生成新规则。</p><div class="actions">'+btn('确认派单','create')+'</div>')
}
function showHistory(){
 let c=S.current;
 modal('任务记录 · 第 '+c.turn+' 轮','<div class="token">'+c.job+'</div>'+c.earlier.map((x,i)=>'<details><summary>第 '+(i+1)+' 轮 · 退回补充</summary>'+call(esc(x.reason),true)+docBtn(x.submission.key,x.submission.version,'查看当时的材料单')+refs(x.sources)+'</details>').join('')+'<h3 class="section">全部回执</h3>'+timeline(c));
}
Object.assign(icons,{
 layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 spark:'M11 2c1 7 3 9 10 10-7 1-9 3-10 10-1-7-3-9-10-10 7-1 9-3 10-10ZM20 2v5m-2.5-2.5h5',
 shield:'M12 2l9 4-1 8q-2 5-8 8-6-3-8-8L3 6zM8 12l3 3 5-6',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M16 16l5 5',
 tune:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9M7 6a2 2 0 1 1 4 0 2 2 0 1 1-4 0M13 12a2 2 0 1 1 4 0 2 2 0 1 1-4 0M8 18a2 2 0 1 1 4 0 2 2 0 1 1-4 0',
 plane:'M2 15l8-4 9-9 3 1-1 4-8 8-5 6-1-5zM9 9 3 7l2-2 8 1m3 7 1 6-2 2-2-5'
})
let currentModel={enabled:false},pending=null
function sessionId(){const k='studio-session-'+space;let id=sessionStorage.getItem(k)
 if(!id){id=crypto.randomUUID();sessionStorage.setItem(k,id)}return id}
function syncModel(m){
 currentModel=m
 const label=$('#modelLabel');if(label)label.textContent=m.enabled?'模型已配置':'模型设置'
 const hint=$('#engineHint');if(hint)hint.textContent=m.enabled?'模型问答':'离线检索'
}
function clock(){
 const n=$('#clock');if(!n)return
 const parts=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date())
 const t=Object.fromEntries(parts.map(p=>[p.type,p.value]))
 n.textContent=t.month+' 月 '+t.day+' 日　 '+t.hour+':'+t.minute+' 北京时间'
}
setInterval(clock,20000)
function motif(kind){
 const dots=Array.from({length:15},(_,i)=>{const a=2*Math.PI*i/15,r=i%2===0?99:78
 return [130+Math.cos(a)*r,61+Math.sin(a)*r*.43]})
 const g=kind==='book'
 return '<svg class="motif" viewBox="0 0 260 124" aria-hidden="true"><defs><linearGradient id="'+kind+'glow" x1="0" y1="0" x2="1" y2="1"><stop stop-color="currentColor" stop-opacity=".66"/><stop offset="1" stop-color="#0c1b43" stop-opacity=".24"/></linearGradient></defs><g fill="none" stroke="currentColor">'+
 [0,14,-16,29].map((n,i)=>'<ellipse cx="130" cy="62" rx="'+(102-i*5)+'" ry="'+(34-i*3)+'" opacity=".36" transform="rotate('+n+' 130 62)"/>').join('')+
 dots.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i%4?1.5:2.7)+'" fill="currentColor"/><path opacity=".22" d="M'+x+' '+y+'L'+dots[(i+5)%15].join(' ')+'"/>').join('')+
 (g?[22,11,0,-11].map(y=>'<path transform="translate(0 '+y+')" fill="url(#bookglow)" d="M88 56l42-21 42 21-42 22Z"/>').join('') :
 '<g stroke-width="1.5"><path d="M86 47L130 22 177 48 152 94 105 91Z M130 22v38L86 47m44 13 47-12m-47 12-25 31m25-31 22 34"/>'+[[130,22],[86,47],[177,48],[152,94],[105,91],[130,60]].map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i===5?13:7)+'" fill="url(#graphglow)"/>').join('')+'</g>')+'</g></svg>'
}
const navTo=(k,l,cls='plain')=>btn(l,'nav',cls,'data-key="'+k+'"')
function orbit(){
 const c=S.current,live=c&&!c.terminal&&c.stage!=='done',n=S.jobs.filter(j=>!j.terminal).length
 const company=S.company,team=Object.values(S.agents||{})
 const roleName=(key,fallback)=>team.find(a=>a.kind===key)?.name||fallback
 const actor=(pos,ic,name,desc)=>btn('<i>'+ico(ic,25)+'</i><strong title="'+esc(name)+'">'+esc(name)+'</strong><small>'+esc(desc)+'</small>','role','actor '+pos,'data-key="'+pos+'"')
 const wing=(k,ic,name,sub,cta)=>navTo(k,'<span class="wingHead">'+ico(ic)+name+'<small>'+sub+'</small></span><b>'+tabs[k]+'</b>'+motif(k)+'<span class="wingFoot">'+cta+ico('arrow',21)+'</span>','wing '+k)
 const shortcut=(k,ic,name,desc)=>navTo(k,'<i>'+ico(ic)+'</i><span>'+name+'<small>'+esc(desc)+'</small></span>'+ico('arrow',16),'short')
 const trigger=company?(live?navTo('home',ico('plane')+'继续办理','go'):btn(ico('plane')+'发起新任务','new','go')):live?navTo('home',ico('plane')+'继续原任务','go'):btn(ico('plane')+'开始续保演练','start','go')
 return '<div class="universe"><div id="cosmos" aria-hidden="true"><div id="skyDust"></div><canvas id="lights"></canvas></div><canvas id="weave" aria-hidden="true"></canvas><div class="mast"><div id="clock"></div><h1>玖陆 · 生命系统</h1><div class="quick">'+btn(ico('spark',16)+' 知识问答','ask','plain')+btn(ico('layers',16)+' 切换企业','biz-switch','plain')+'</div></div>'+
 '<div class="galaxy"><div class="trajectory" aria-hidden="true"></div><div id="fields" aria-hidden="true"></div>'+wing('book','layers','企业记忆',S.docs.length+' 份文档','查阅原件与版本')+
 '<section class="centerStage" aria-label="协作角色">'+
 '<div id="starwell"><div id="spectrum" class="starlit" aria-hidden="true"><div id="platform"></div><div id="rim"></div><div id="far"></div>'+
 '<div id="earth" class="stellar"><canvas id="globe"></canvas></div><div id="near"></div></div>'+
 '<button type="button" id="enter" aria-label="进入协作工作台" title="拖动旋转星球，点击进入协作工作台" data-act="nav" data-key="home"></button></div>'+
 actor('nw','search',roleName('research','查证 Agent'),'查找依据')+actor('ne','plane',company?.reviewer||'老板',company?'人工复核':'派单验收')+actor('sw','file',company?.role||'员工','提交材料')+actor('se','shield',roleName('check','核验 Agent'),'核对清单')+
 '<div class="orbitAction">'+(company?navTo('desk',ico('layers',18)+'企业空间','go bizCreate'):btn(ico('plus',18)+'创建我的企业','biz-setup','go bizCreate'))+'<div class="bizDemo">'+trigger+'</div><p>'+esc(company?.name||'栖云示例车队　·　模拟企业')+'</p></div></section>'+
 wing('graph','graph','第二层知识图谱',S.edges?.length?S.edges.length+' 条关系':'可回溯','探索引用与岗位')+'</div>'+
 '<div class="quickRow">'+shortcut('home','user','任务与协作',live?stages[c.stage]+' · 第 '+c.turn+' 轮':company?'材料提交 · 人工复核':'老板派单 · 员工补件')+
 btn('<i>'+ico('plus')+'</i><span>发起新任务<small>'+(company?'选择企业流程':'车辆交接 · 续保核验')+'</small></span>'+ico('arrow',16),'new','short')+
 shortcut('log','shield','待办与回执',n+' 笔待办 · '+S.jobs.length+' 笔任务')+'</div>'+
 '<div class="dock"><button data-act="ask" class="dockBtn">'+ico('book')+'<span id="engineHint">'+(currentModel.enabled?'模型问答':'离线检索')+'</span></button>'+
 '<form id="omni"><input id="phrase" aria-label="查询制度或提问" placeholder="'+(company?'查制度、看岗位，或搜索企业资料':'查制度、看岗位，或问问续保需要什么材料')+'"  maxlength="200" required autocomplete="off"><button aria-label="提交问题">'+ico('spark',24)+'</button></form>'+
 '<button class="dockBtn" data-act="settings" aria-label="模型设置"><span id="modelLabel">'+(currentModel.enabled?'模型已配置':'模型设置')+'</span><i>'+ico('tune',21)+'</i></button></div>'+
 '<div class="under"><span class="homeLinks">'+navTo('home','协作工作台')+navTo('book','企业知识库')+navTo('graph','关系图谱')+'</span>'+btn('切换企业','biz-switch','plain spaceSwitch')+btn('使用说明','how','plain')+'<button class="plain" type="button" id="motion">暂停动效</button><span>'+esc(S.engine==='temporal'?'本地 Temporal':'本地 SQLite')+'</span></div></div>'
}
function roleHelp(k){
 if(S.company){
  const actor=$('.actor.'+k)
  const label=actor.querySelector('strong').textContent
  const hints={nw:'查找本企业授权范围内的制度依据。',ne:'对照企业流程和提交材料，作出退回或验收决定。',sw:'根据当前任务的清单提交材料，退回时可在原单补齐。',se:'核对流程要求和实际材料，标出缺项。'}
  return modal(label,'<p>'+hints[k]+'</p><div class="actions">'+navTo('desk','企业空间','btn')+navTo('home','协作工作台','ghost')+'</div>')
 }
 const r={nw:['查证 Agent','从当前制度和岗位分工表查找明确依据，保留引用版本和行号。可以额外请你配置的模型研读原文。'],ne:['老板','发起演练或继续待办。核对材料与制度后，由你退回补件或确认结案。'],sw:['员工','按实际情况提交材料。第一轮可只交行驶证复印件，收到退回后沿原任务补交上期保单。'],se:['核验 Agent','按模板逐项核对材料。缺项、条文已改或引用不完整时，不能结案。模型建议不改变核验结果。']}[k]
 modal(r[0],'<p>'+r[1]+'</p><div class="actions">'+navTo('home','进入协作工作台','btn')+navTo('book','查阅原件','ghost')+'</div>')
}
function settings(){
 const m=currentModel
 modal('模型设置','<div class="split">'+tag(m.enabled?(m.source==='environment'?'环境配置':'当前标签页已配置'):'离线体验')+(m.enabled?btn('切回离线','offline','ghost'):'')+'</div><p class="muted tip">默认离线。配置兼容 OpenAI Chat Completions 的服务后，可按次预览并发送摘录。保存时不发请求。</p>'+
 (m.warning?call(esc(m.warning),true):'')+'<form id="modelForm" autocomplete="off"><label class="field" for="endpoint">服务地址</label><input id="endpoint" type="url" required placeholder="http://127.0.0.1:8080/v1" value="'+esc(m.url)+'"><small>本机可用 HTTP，远程须使用可信 HTTPS。容器访问本机可用 host.docker.internal。</small>'+
 '<label class="field" for="modelId">模型名称</label><input id="modelId" required placeholder="填写服务端提供的模型名称" value="'+esc(m.model)+'"><label class="field" for="modelSecret">API 密钥（可选）</label><input type="password" autocomplete="new-password" id="modelSecret" placeholder="'+(m.has_key?'已配置，重新保存请重填':'本地服务可留空')+'">'+
 '<p class="muted tip">网页配置只在本机服务的会话内存中生效。留空不会复用旧密钥。只使用虚构或公开资料。</p><div class="actions"><button class="btn">保存配置</button>'+btn('恢复启动设置','restoreEnv','ghost')+'</div></form>')
}
function askForm(q=''){
 modal(currentModel.enabled?'知识问答':'离线检索','<form id="question"><label class="field" for="askText">想核对哪条制度？</label><input id="askText" value="'+esc(q)+'" required maxlength="200" placeholder="例如　谁负责复核？"><p class="muted tip">'+(currentModel.enabled?'先查看即将发送的内容，确认后模型才会收到请求。':'只在本机查找原文。开启模型后可依据原文生成回答。')+'</p><div class="actions"><button class="btn">'+(currentModel.enabled?'预览引用':'查找依据')+'</button>'+btn('模型设置','settings','ghost')+'</div></form>')
}
async function preview(input){
 if(!currentModel.enabled){
  if(input.job)return settings()
  const rows=await api('search',{q:input.q})
  return modal('离线检索 · '+input.q,refs(rows)+'<div class="actions">'+btn('换个问题','ask','ghost')+btn('模型设置','settings','plain')+'</div>')
 }
 const info=await api('model/preview',input)
 pending={...input,token:info.token,consent:true}
 modal('确认发送范围','<div class="target">'+tag(info.local?'本机地址':'外部服务',info.local?'':'orange')+' '+esc(info.model)+'<p class="muted">'+esc(info.url)+'</p></div><h3 class="section">问题</h3><p>'+esc(info.question)+'</p><h3 class="section">将发送的正文摘录</h3>'+refs(info.sources)+call('请核实接收地址和摘录。模型只给建议，不能修改制度、材料和审批结果。',true)+'<div class="actions">'+btn('同意发送以上内容','sendModel')+btn('取消','cancel','ghost')+'</div>')
}
async function sendModel(){
 const request=pending;pending=null
 if(!request)return askForm()
 modal('正在研读依据','<p role="status">等待模型响应…</p><p class="muted">关闭窗口不撤回已发出的请求。</p>')
 const view=$('#inside').firstChild
 try{
  const r=await api('model/ask',request)
  if(!panel.open||view!==$('#inside').firstChild)return
  modal('模型建议','<p class="muted">'+esc(r.model)+' · 仅供核对，结案须人工确认</p>'+(r.facts?call('本地清单 · 已提交 '+esc(r.facts.provided)+'　待补 '+esc(r.facts.absent.join('、')||'无')):'')+(r.warning?call(esc(r.warning),true):'')+'<div class="answer">'+esc(r.answer)+'</div><h3 class="section">引用依据</h3>'+refs(r.sources)+'<div class="actions">'+btn('继续提问','ask')+btn('返回','cancel','ghost')+'</div>')
 }catch(e){
  if(panel.open&&view===$('#inside').firstChild)modal('未取得模型回答',call(esc(e.message),true)+'<div class="actions">'+btn('检查配置','settings')+btn('切回离线','offline','ghost')+'</div>')
 }
}
document.addEventListener('submit',e=>{
 const k=e.target.id
 if(!['modelForm','omni','question'].includes(k))return
 e.preventDefault()
 run(async()=>{
  if(k==='modelForm'){
   const data={url:$('#endpoint').value.trim(),model:$('#modelId').value.trim(),key:$('#modelSecret').value}
   $('#modelSecret').value=''
   syncModel(await api('model/configure',data));panel.close();toast('已保存。请通过知识问答验证连接。');return
  }
  const q=$(k==='omni'?'#phrase':'#askText').value.trim()
  if(q)await preview({q});else askForm()
 })
})
panel.addEventListener('close',()=>{if(!panel.open){pending=null;$('#inside').replaceChildren()}})

async function act(el){
 const a=el.dataset.act,k=el.dataset.key,v=Number(el.dataset.version)||null,c=S?.current;
 if(a?.startsWith('biz-'))return biz.act(a.slice(4),k||'')
 switch(a){
 case 'retry':return enterSpace('')
 case 'orbit':return foldView()
 case 'role':return roleHelp(k)
 case 'settings':syncModel(await api('model/status'));return settings()
 case 'offline':syncModel(await api('model/configure',{offline:true}));panel.close();return toast('已切回离线体验')
 case 'restoreEnv':syncModel(await api('model/clear'));return settings()
 case 'ask':return askForm(query)
 case 'insight':return preview({job:c.job})
 case 'sendModel':return sendModel()
 case 'cancel':return panel.close()
 case 'how':return help()
 case 'nav':await load(c?.job);return show(k,true);
 case 'open':await load(k);return show('home');
 case 'new':return S.company?biz.launch():newTask();
 case 'graph':focusKey=k||'renewal';direction='both';return show('graph');
 case 'history':return showHistory();
 case 'doc':return doc(k,v);
 case 'cite':{const ref=selectedRef[Number(el.dataset.i)];return doc(ref.document,ref.version,ref)}
 case 'edge':{const edge=focusEdges[Number(el.dataset.i)],ref=edge.citation;return doc(ref.document,ref.version,ref,edge)}
 case 'write':return editor('',0);
 case 'edit':return editor(k,v,(await api('doc',{key:k,version:v})).text);
 case 'import':return editor('',0,'',true);
 case 'rebuild':{const r=await api('rebuild');await load(c?.job);show();toast('已重建 '+r.count+' 条关系');return}
 case 'clear':query='';return show();
 case 'accept':case 'return':case 'research':case 'check':case 'employee':{
  let d={job:c.job,turn:c.turn};
  if(a==='employee'){d.note=$('#memo').value;d.provided=Array.from(document.querySelectorAll('[name=item]:checked'),n=>n.value)}
  if(a==='return')d.reason=$('#reason').value;
  S=await api(a,d);show('home');toast({employee:'已保存材料单',research:'查证完成',check:'核验完成',return:'已退回原任务',accept:'人工验收完成'}[a]);return}
 case 'confirm':return modal('确认验收','<p>已核对材料和引用，确认关闭「'+esc(c.title)+'」？本轮所有节点将在确认后结案。</p><div class="actions">'+btn('我已核对，确认结案','accept')+'</div>');
 case 'reject':return modal('退回原任务','<label class="field" for="reason">补充要求</label><textarea id="reason" maxlength="380">'+esc(c.stale?'依据已变更，请重新核对最新版。':c.result.missing.length?'请补交'+c.result.missing.join('、')+'。':'请核对制度与实际材料后重新提交。')+'</textarea><div class="actions">'+btn('确认退回','return')+'</div>');
 case 'create':case 'start':{
  const t=a==='start'?'renewal':$('#template').value;
  const title=a==='start'?S.templates.renewal.title:$('#taskTitle').value;
  if(!draftId)draftId='QY-'+Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>n.toString(16).padStart(2,'0')).join('');
  S=await api('create',{job:draftId,title,template:t});draftId='';return show('home')}
 case 'use':case 'save':case 'upload':{
  let d;
  if(a==='use')d={key:k,version:v,expected:Number(el.dataset.head)};
  else{
   d={key:$('#docKey').value.trim(),expected:v||0};
   if(a==='upload'){
    const f=$('#file').files[0];if(!f||f.size>16*1024*1024)throw new Error('请选择 16 MiB 以内的文档。');
    d.filename=f.name;d.file=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(Error('无法读取文件'));reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.readAsDataURL(f)});
   }else d.text=$('#docText').value;
  }
  const saved=await api(({use:'use',save:'write',upload:'import'})[a],d);await load(c?.job);query='';show('book');toast('已保存 '+saved.key+' · v'+saved.version);return}
 }
}
async function run(fn){
 if(waiting)return;
 waiting=true;document.body.classList.add('busy');content.setAttribute('aria-busy','true');
 const indicator=setTimeout(()=>toast('正在处理，请稍候…'),400);
 try{await fn()}catch(e){failure(e)}finally{waiting=false;document.body.classList.remove('busy');content.removeAttribute('aria-busy');clearTimeout(indicator);if($('#notice').textContent.startsWith('正在处理'))toast('')}
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(el&&!waiting)run(()=>act(el))});
document.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)&&e.target.matches('g[data-act]')){e.preventDefault();run(()=>act(e.target))}});
document.addEventListener('change',e=>{
 if(e.target.id==='center'){focusKey=e.target.value;show('graph')}
 if(e.target.id==='template')$('#taskTitle').value=S.templates[e.target.value].title;
});
document.addEventListener('submit',e=>{if(e.target.id==='search'){e.preventDefault();run(async()=>{let next=$('#q').value.trim();lastHits=await api('search',{q:next});query=next;show('book')})}});
$('#close').onclick=()=>panel.close()
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape'||event.defaultPrevented||event.isComposing||event.repeat||panel.open||waiting||!document.body.classList.contains('has-work'))return
 event.preventDefault()
 const expand=content.querySelector('.kg-focus .expand')
 if(expand)expand.click()
 else foldView()
})
run(async()=>{try{await load();syncModel(await api('model/status'));show()}catch(e){content.innerHTML=card('未能加载本地数据','<p>请检查本机服务是否在运行。</p><div class="actions">'+btn('重新连接','retry')+'</div>');throw e}});
