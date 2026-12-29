// The setup screens share the existing local Studio shell and API.
export function enterprise(ui){
 const {esc:E,btn:B,api,modal,toast,ico,tag,call,card,refs,show,load,run,preview,jobLink}=ui
 const $=q=>document.querySelector(q), val=id=>$('#'+id).value.trim()
 const S=()=>ui.get(), company=()=>S().company, team=()=>Object.values(S().agents)
 const docs=()=>S().docs.filter(d=>!d.id.startsWith('QY-'))
 const rules=()=>Object.entries(S().templates)
 const title=k=>S().docs.find(d=>d.id===k)?.title||k
 const names={research:'查证',check:'核验'}
 const pair=t=>['research','check'].map(k=>t.actors[k].name)
 const next=()=>!docs().length?'batch':!Object.keys(names).every(k=>team().some(a=>a.kind===k))?'agents':!rules().length?'workflow':'launch'
 const btn=(txt,a,cls='',key='')=>B(txt,'biz-'+a,'btn '+cls,'data-key="'+E(key)+'"')
 const input=(name,id,v='',ph='',n=45)=>`<label class="bizField">${name}<input id="${id}" maxlength="${n}" value="${E(v)}" placeholder="${E(ph)}" autocomplete="off"></label>`
 const select=(name,id,options,v)=>`<label class="bizField">${name}<select id="${id}">${options.map(([k,t])=>`<option value="${E(k)}" ${k===v?'selected':''}>${E(t)}</option>`).join('')}</select></label>`
 const grid=(...items)=>'<div class="bizFields">'+items.join('')+'</div>'
 const actions=(...items)=>'<div class="actions">'+items.join('')+'</div>'
 const nav=(label,key)=>B(label,'nav','btn ghost','data-key="'+key+'"')
 const steps=[['batch','导入制度','文件或文件夹','book'],['agents','配置 Agent','岗位与资料范围','spark'],['workflow','设计流程','条件与复核人','graph'],['launch','办理申请','提交与回执','plane']]
 let uploads=[], rows=[], draft, pref={}, proposal=null, advice='', requestId
 function setup(){

   return modal('创建我的企业',`<p class="muted">建立独立的本地工作区。示例车队及其他企业的资料不会带入。</p>
    ${input('企业名称','bizName','','例如 青屿办公用品公司')}
    ${input('首个业务部门','dept','运营部')}
    ${grid(input('经办岗位','role','业务专员'),input('复核岗位','reviewer','部门主管'))}
    <small>单机体验，岗位由本机操作人模拟。请使用测试资料。</small>
    ${actions(btn('创建并进入','create'),btn('切换工作区','switch','ghost'))}`)
 }
 function switcher(){
   modal('选择工作区',`<p class="muted">资料、流程与回执分开保存。切换前请保存正在编辑的内容。</p><div class="spaceList">${[['',{name:'栖云示例车队 · 演示'}],...Object.entries(S().companies)].map(([k,p])=>btn(E(p.name)+(k===S().sid?'　✓':''),'enter','ghost',k)).join('')}</div>${actions(btn('创建我的企业','setup'))}`)
 }
 function dashboard(){
   const p=company(), step=next(), current=steps.find(s=>s[0]===step),n=steps.indexOf(current)
   const z=S().jobs.some(j=>j.terminal)?4:n
   return `<div class="enterprise"><section class="bizBanner"><div><div class="bizKicker">LIVING OS　 /　企业工作区</div>
   <h1>${E(p.name)}</h1><p>${E(p.department)}　·　${E(p.role)} 发起，${E(p.reviewer)} 复核</p>
   ${actions(S().current&&!S().current.terminal?B('继续办理','open','btn','data-key="'+S().current.job+'"'):btn(z===4?'发起新任务':current[1]+ico('arrow',17),step),btn('切换企业','switch','ghost'))}</div>
   <div class="bizSignal" aria-hidden="true"><i></i><i></i><i></i><b>${ico('spark',42)}</b></div>
   <div class="bizCount"><b>${docs().length}</b>份企业资料<b>${team().length}</b>位 Agent<b>${rules().length}</b>条流程</div></section>
   <div class="split"><h2>${z===4?'企业配置':'搭建你的第一条业务流程'}</h2>${tag(z+' / 4')}</div>
   <div class="bizSteps">${steps.map(([a,h,d,ic],i)=>`<button class="${i===z?'now':''}" data-act="biz-${a}"><i>${ico(ic,22)}</i><span>0${i+1}　${i<z?'已配置':i===z?'下一步':''}</span><strong>${h}</strong><small>${d}</small></button>`).join('')}</div>
   <div class="bizColumns">${card('最近任务',S().jobs.slice(0,5).map(jobLink).join('')||'<p class="bizEmpty">创建流程后，提交一笔申请试试退回和补件。</p>',nav('全部记录','log'))}
   ${card('我的流程',rules().map(([k,r])=>`<div class="flowItem"><div><b>${E(r.title)}</b><small>${E(r.submit)} → ${E(r.reviewer)}</small></div>${btn('发起','launch','ghost',k)}${btn('复制','workflow','ghost',k)}</div>`).join('')||'<p class="bizEmpty">可以按自己的制度配置，也可从通用模板开始。</p>',btn('新建流程','workflow','ghost'))}</div>
   ${card('Agent 团队',team().map(a=>`<details><summary>${E(a.name)}　·　${E(a.department)}　${names[a.kind]}工具</summary><p>${E(a.duty)}</p><small>${E(a.docs.map(title).join('、'))} · ${a.mode==='local'?'仅本地规则':'可选模型辅助'}</small></details>`).join('')||'<small>一位负责查证，一位负责核验，最终由人确认。</small>',btn('管理 Agent','agents','ghost'))}
   <small>资料只保存在本机。角色为模拟身份，使用模型前会显示发送范围。</small></div>`
 }
 function batch(){
   uploads=[];rows=[]
   modal('批量导入企业知识',`<p class="muted">选择制度、岗位说明等原件，先预览分类与关系。支持 TXT、Markdown，Word 和文字型 PDF 需选装解析组件。</p>
   <div class="bizPick"><label>选择多个文件<input id="bizFiles" type="file" multiple accept=".txt,.md,.docx,.pdf"></label>
   <label>选择文件夹<input id="bizDir" type="file" multiple webkitdirectory></label></div>
   <small>每批最多 100 份、共 32 MiB。文件夹内仅选取支持的格式。公司、岗位、标签、引用等单独成行时可建立图谱。</small>
   ${actions(btn('预览导入','read'),nav('手动录入','book'))}`)
 }
 async function read(){
   const all=[...$('#bizFiles').files,...$('#bizDir').files]
   const files=all.filter(f=>/\.(txt|md|docx|pdf)$/i.test(f.name))
   if(!files.length||files.length>100||files.some(f=>f.size>16777216)||files.reduce((s,f)=>s+f.size,0)>33554432)throw Error('请选择 1 至 100 份支持的文件，每份不超过 16 MiB，合计不超过 32 MiB。')
   uploads=await Promise.all(files.map(f=>new Promise((ok,no)=>{
     const reader=new FileReader()
     reader.onerror=()=>no(Error('未能读取 '+f.name))
     reader.onload=()=>ok({filename:f.webkitRelativePath||f.name,file:String(reader.result).split(',')[1]})
     reader.readAsDataURL(f)
   })))
   rows=await api('batch',{preview:true,files:uploads})
   report(false,all.length-files.length)
 }
 const pending=r=>['created','updated'].includes(r.status)
 function report(done,ignored=0){
   const n=rows.filter(pending).length
   const labels={created:'新增',updated:'更新',skipped:'跳过',error:'失败'}
   modal(done?'导入结果':'核对导入内容',`<p>${done?'已写入':'准备写入'} ${n} 份，跳过或失败 ${rows.length-n+ignored} 份</p>
   <div class="batchRows">${rows.map(r=>`<div>${tag(labels[r.status],r.status==='error'?'orange':'')} <b>${E(r.filename)}</b>　${E(r.category||'')}
   <small>${E(r.message||r.reason||'')} · ${E(r.document)} ${r.version?'v'+r.version:''}</small>
   ${(r.relations||[]).map(x=>tag((S().kinds[x.kind]||x.kind)+' · '+x.target,'gray')).join(' ')}</div>`).join('')}</div>
   ${actions(!done&&n?btn('确认导入 '+n+' 份','commit'):company()&&docs().length?btn('配置 Agent','agents'):nav('查看知识库','book'),btn('重新选择','batch','ghost'),done?nav('查看图谱','graph'):'')}`)
 }

 function agents(){
   if(!docs().length)return batch()
   let p=company(),ready=Object.keys(names).every(k=>team().some(a=>a.kind===k))
   modal('配置 Agent',`<p>按岗位分配工具、职责和资料。流程只会读取两位 Agent 共同授权的文件。</p>
   ${ready?actions(btn('设计流程','workflow'),btn('添加单个 Agent','one','ghost')):''}
   ${grid(...Object.keys(names).map(k=>`<div class="agentBox"><b>${ico(k==='research'?'book':'shield',18)} ${names[k]}工具</b>${input('Agent 名称',k+'Name',p.department+names[k]+'员')}
   ${input('工作职责',k+'Duty',k==='research'?'查阅指定制度并返回原文出处':'核对金额条件和材料，列出缺项','','220')}</div>`))}
   ${grid(input('所属部门','agentDept',p.department),select('研判方式','mode',[['local','本地规则 · 离线可用'],['assist','本地规则 + 可选模型建议']]))}
   <h3 class="section">授权资料</h3>${scopes()}
   <small>查证输出原文，核验输出清单。模型沿用工作区设置，每次需预览同意，不能代替人工审批。</small>
   ${actions(btn('保存两位 Agent 并设计流程','saveAgents'),btn('单独配置','one','ghost'))}`)
 }
 const scopes=()=>'<div class="scope">'+docs().map((d,i)=>`<label><input type="checkbox" name="grant" value="${E(d.id)}" ${i<12?'checked':''}> ${E(d.title)} · v${d.version}</label>`).join('')+'</div>'
 function one(){
   modal('添加单个 Agent',grid(input('名称','singleName'),input('所属部门','agentDept',company().department))+
     grid(select('工具与输出','singleKind',[['research','制度查证 · 输出引用'],['check','条件核验 · 输出清单']]),select('研判方式','mode',[['local','仅本地'],['assist','可选模型建议']]))+
     input('职责','singleDuty','','描述岗位范围',220)+scopes()+actions(btn('保存 Agent','single')))
 }
 const granted=n=>[...document.querySelectorAll('input[name="'+n+'"]:checked')].map(e=>e.value)
 async function saveAgents(single){
   const list=(single?['single']:Object.keys(names)).map(k=>({kind:single?val('singleKind'):k,
    name:val(k+'Name'),department:val('agentDept'),duty:val(k+'Duty'),mode:val('mode'),docs:granted('grant')}))
   if(list.some(x=>!x.name||!x.duty||!x.department||!x.docs.length||x.docs.length>12)||new Set(list.map(a=>a.name)).size!==list.length)throw Error('请填写不同的名称、岗位职责并选择 1 至 12 份资料。')
   for(const item of list)await api('agent',item)
   await load()
   if(single){show('desk');toast('已保存，可继续添加或使用其他岗位的 Agent');return}
   pref={research:list[0].name,check:list[1].name}
   workflow()
 }
 const patterns=[
  ['自定义','','','',''],['采购审批','报价 A','5000','报价 B','采购申请'],
  ['费用报销','报销单、发票','1000','部门说明','费用报销'],
  ['合同审核','合同正文、审查表','','','合同审核'],['招聘申请','岗位说明、申请表','','','招聘申请'],
  ['客户服务','问题记录、处理方案','','','服务工单']]
 const split=s=>s.split(/[，,、;；\n]/).map(x=>x.trim()).filter(Boolean)
 const actorOpts=k=>team().filter(a=>a.kind===k).map(a=>[a.name,a.name])
 function workflow(copy=''){
   if(next()==='batch'||next()==='agents')return agents()
   const r=S().templates[copy],p=company()
   proposal=null;advice=''
   const choices=docs().sort((a,b)=>Number(/制度|管理办法|规范|规定/.test(b.title))-Number(/制度|管理办法|规范|规定/.test(a.title)))
   modal('设计业务流程',`<div class="flowRibbon"><b>员工提交</b>→<b>查证</b>→<b>核验</b>→<b>人工复核</b></div>
   ${grid(select('起点模板','pattern',patterns.map((v,i)=>[''+i,v[0]])),input('流程名称','ruleName',r?r.title+' 副本':'','例如 采购审批'))}
   ${grid(select('查证 Agent','research',actorOpts('research'),r?.actors.research.name||pref.research), select('核验 Agent','check',actorOpts('check'),r?.actors.check.name||pref.check))}
   ${select('主制度','source',choices.map(d=>[d.id,d.title+' · v'+d.version]),r?.anchor)}
   <div id="commonDocs"></div>
   ${actions(btn('从制度提取建议','suggest','ghost'),btn('AI 研读制度','ai','ghost'))}
   <div id="ruleHint"></div>
   ${grid(input('经办岗位','submit',r?.submit||p.role),input('复核岗位','reviewer',r?.reviewer||p.reviewer))}
   ${input('常规材料 · 多项用顿号隔开','base',r?.base.join('、')||'','例如 申请表、明细单',500)}
   ${grid(input('金额达到（元，含等于）','limit',r?.extra.length?r.threshold:'','可留空',16),input('达到门槛时追加','extra',r?.extra.join('、')||'','可留空',500))}
   <small>没有金额条件的流程，后两项均留空。缺件可退回原经办岗位，补齐后须由另一人复核。</small>
   ${actions(btn('预览流程','inspect'),btn('取消','cancel','ghost'))}`)
   const refresh=()=>{
     const ids=shared()
     $('#commonDocs').innerHTML='<small>共同依据　'+E(ids.map(title).join('、')||'无，请重新授权')+'</small>'
     if(!ids.includes(val('source'))&&ids.length)$('#source').value=ids[0]
     $('#ruleHint').replaceChildren();proposal=null;advice=''
   }
   refresh()
   for(const id of ['source','research','check'])$('#'+id).onchange=refresh
   $('#pattern').onchange=()=>{
     const a=patterns[Number(val('pattern'))]
     for(const [i,k] of ['ruleName','base','limit','extra'].entries())$('#'+k).value=i===0?a[4]:a[i]
   }
 }
 function shared(){
   const a=S().agents[val('research')],b=S().agents[val('check')]
   return a.docs.filter(k=>b.docs.includes(k))
 }
 async function suggest(){
   const source=val('source')
   if(!shared().includes(source))throw Error('请先选择双方均有权限的主制度。')
   proposal=await api('suggest',{source})
   if(!$('#ruleHint'))return
   const {threshold,reviewer,base,extra,sources}=proposal
   $('#ruleHint').innerHTML=`<div class="suggestion"><b>本地提取 · 请对照原文修订</b>
   <p>${E([reviewer,threshold?threshold+' 元':'',...base,...extra].filter(Boolean).join(' · ')||'未识别到常用条件，请手动填写')}</p>
   <small>${E(sources[0].excerpt.slice(0,280))}</small>
   ${actions(btn('填入识别项','apply','ghost'))}</div>`
 }
 async function ai(){
   if(!ui.model().enabled)throw Error('请先在模型设置中配置服务，或使用左侧的本地提取。')
   const key=val('source')
   if(!shared().includes(key))throw Error('主制度需同时授权给两位 Agent。')
   if(!proposal)await suggest()
   const info=await api('model/preview',{draft:key})
   const root=$('#ruleHint')
   advice={draft:key,token:info.token,consent:true}
   root.innerHTML=`<div class="suggestion"><b>发送给 ${E(info.model)} · ${E(info.url)}</b><p>${E(info.question)}</p>
   ${info.sources.map(r=>`<small>${E(r.excerpt)}</small>`).join('')}${actions(btn('同意发送以上内容','aiConfirm'))}</div>`
 }
 function apply(){
   const p=proposal
   if(p.reviewer)$('#reviewer').value=p.reviewer
   if(p.base.length)$('#base').value=p.base.join('、')
   if(p.threshold)$('#limit').value=p.threshold
   if(p.extra.length)$('#extra').value=p.extra.join('、')
   if(!val('ruleName'))$('#ruleName').value=title(val('source')).slice(0,40)
   $('#ruleHint').insertAdjacentHTML('beforeend','<small>已填入识别项，请检查金额条件和经办岗位。</small>')
 }
 async function inspect(){
   const d={name:val('ruleName'),research:val('research'),check:val('check'),submit:val('submit'),
     reviewer:val('reviewer'),source:val('source'),base:split(val('base')),extra:split(val('extra')),threshold:val('limit'),
     versions:Object.fromEntries(docs().filter(x=>shared().includes(x.id)).map(x=>[x.id,x.version]))}
   if(!d.name||!d.submit||!d.reviewer||!d.base.length||!shared().includes(d.source))throw Error('请填写名称、岗位、常规材料，选择双方均有权限的制度。')
   if(Boolean(d.threshold)!==!!d.extra.length)throw Error('请同时填写金额条件和追加材料，或同时留空。')
   if(d.submit===d.reviewer)throw Error('请将提交和复核分设不同岗位。')
   const original=await api('suggest',{source:d.source})
   if(!$('#ruleName'))return
   draft=d
   const recap=document.createElement('div')
   recap.id='recap'
   recap.innerHTML=`<h3>${E(d.name)}</h3><div class="suggestion">
   <b>${E(d.submit)} → ${E(d.research)} → ${E(d.check)} → ${E(d.reviewer)}</b>
   <p>常规提交　${E(d.base.join('、'))}</p>
   ${d.extra.length?'<p>金额 ≥ '+E(d.threshold)+' 元时追加 '+E(d.extra.join('、'))+'</p>':''}
   <p>主制度　${E(title(d.source))}</p>
   <details open><summary>对照原文 · 注意金额是否含边界值</summary>
   ${original.sources.map(s=>'<small>第 '+s.citation.first_line+' 行　'+E(s.excerpt.slice(0,300))+'</small>').join('')}
   </details>
   ${original.threshold&&original.threshold!==d.threshold?call('原文中出现 '+E(original.threshold)+' 元，请再次核对你填写的条件。',true):''}
   <p>核对范围　${E(Object.entries(d.versions).map(([k,v])=>title(k)+' v'+v).join('、'))}</p>
   <small>缺件退回原单，禁止申请人自批。请核实规则与原文一致，保存后需复制修改。</small></div>
   ${actions(btn('确认规则并启用','enable'),btn('返回修改','back','ghost'))}`
   const body=$('#inside')
   const form=document.createElement('div');form.id='editRule'
   for(const child of [...body.children])if(child.id!=='modalError')form.append(child)
   body.prepend(form,recap);form.hidden=true
   $('#modalError').textContent='';$('#panel').scrollTop=0
 }

 function launch(k=''){
   if(!rules().length)return workflow()
   requestId='QY-'+crypto.randomUUID().replaceAll('-','').slice(0,12)
   modal('发起业务申请',select('适用流程','wf',rules().map(([key,r])=>[key,r.title]),k)+
     '<div id="ruleBrief"></div>'+input('事项名称','subject','','例如 会议设备采购',80)+
     grid(input('申请人','applicant','','填写姓名或代号'),input('金额（元）','amount','','无金额填 0',16))+
     actions(btn('创建任务并提交材料','start'),btn('返回企业','desk','ghost')))
   function brief(){
     const r=S().templates[val('wf')]
     $('#ruleBrief').innerHTML=call(E([r.submit,...pair(r),r.reviewer].join(' → '))+'<br>常规材料　'+E(r.base.join('、'))+
     (r.extra.length?'<br>满 '+E(r.threshold)+' 元追加 '+E(r.extra.join('、')):''))
     $('#amount').value=r.extra.length?'':'0'
   }
   $('#wf').onchange=brief;brief()
 }
 function task(){
   const c=S().current
   if(!c)return dashboard()
   const r=c.rule,t=c.result,done=c.stage==='done',ok=t.decision==='ready'&&!c.stale
   const heading={employee:'提交材料',research:'查找依据',check:'核验材料',review:'人工复核',done:'已验收'}
   const stages=['employee','research','check','review','done']
   let parts=''
   if(c.stage==='employee'){
     parts=`<p class="muted">仅勾选已收到的材料。本机只记录清单和说明，不核验附件真伪。</p>
       ${c.advice?call('上轮退回　'+E(c.advice),true):''}
       <div class="scope">${r.items.map((k,i)=>`<label><input type="checkbox" name="received" value="${E(k)}" ${c.previous.provided?.includes(k)?'checked':''}>${E(k)}　<small>${i>=r.base.length?'达到金额门槛追加':'常规材料'}</small></label>`).join('')}</div>
       ${input('补充说明（选填）','memo','','可填写材料编号等信息',380)}
       ${actions(btn('提交并运行两位 Agent','run'))}`
   }else if(['research','check'].includes(c.stage)){
     parts=actions(btn('继续运行 Agent','run'))
   }else{
     parts=`<div class="suggestion"><b>${done?'已由 '+E(t.role)+' · '+E(t.signer)+' 确认':ok?'清单完整，等待人工复核':'暂不能结案'}</b>
       <p>已收到　${E(t.provided.join('、')||'无')}</p>${t.note?'<p>说明　'+E(t.note)+'</p>':''}
       ${t.missing.length?'<p class="missingBiz">待补　'+E(t.missing.join('、'))+'</p>':''}
       ${!t.supported?'<p>依据无法确认，请检查制度版本。</p>':''}</div>`
     if(!done){
       if(ok)parts+=grid(select('模拟复核岗位','signRole',[r.reviewer,r.submit].map(v=>[v,v])),input('复核人','signer','','须与申请人不同'))
       parts+=actions(ok?btn('人工确认验收','sign'):'',B('退回补件','reject','btn ghost'))
     }
   }
   return `<div class="enterprise">
    <div class="top split"><div><div class="bizKicker">${E(company().name)}　/　${E(r.title)}</div><h1>${E(c.title)}</h1>
    <p class="muted">${c.job}　·　第 ${c.turn} 轮　·　申请人 ${E(c.applicant)}　·　${E(c.amount)} 元</p></div>
    ${actions(B('查看回执','history','btn ghost'),btn('返回企业','desk','ghost'))}</div>
    <div class="flowRibbon bizTrack">${stages.map((k,i)=>`<b class="${c.stage===k?'at':''}">${stages.indexOf(c.stage)>i?'✓ ':''}${heading[k]}</b>`).join(' → ')}</div>
    ${c.stale?call('制度版本发生变化，原引用已保留。请复制流程确认新规则后发起新任务。',true):''}
    <div class="bizColumns">${card(heading[c.stage],parts,tag('第 '+c.turn+' 轮'))}
    ${card('协作分工',`<div class="bizChain">${[[r.submit,'提交和补充材料'],...[r.actors.research,r.actors.check].map(a=>[a.name,a.duty]),[r.reviewer,'退回或确认验收']].map(([n,d],i)=>`<div><span>0${i+1}</span><b>${E(n)}</b><small>${E(d)}</small></div>`).join('')}</div>`)}</div>
    ${t.sources?card('查证依据',refs(t.sources),Object.values(r.actors).every(a=>a.mode==='assist')?B('模型辅助研判','insight','btn ghost'):''):''}
    ${done?actions(btn('再办一笔','launch','',c.template),nav('任务记录','log')):''}</div>`
 }
 async function act(a,key){
   const c=S().current
   switch(a){
    case 'setup':return setup()
    case 'switch':return switcher()
    case 'enter':return ui.enter(key)
    case 'create':{
      const r=await api('company',{name:val('bizName'),department:val('dept'),role:val('role'),reviewer:val('reviewer')})
      return ui.enter(r.id)
    }
    case 'desk':await load();return show('desk')
    case 'batch':return batch()
    case 'read':return read()
    case 'commit':{
      const send=rows.flatMap((r,i)=>pending(r)?[{...uploads[i],document:r.document,expected:r.expected,source_hash:r.source_hash}]:[])
      const saved=await api('batch',{preview:false,files:send})
      rows=rows.map(r=>pending(r)?saved.shift():r);uploads=[]
      await load();report(true);return
    }
    case 'agents':return agents()
    case 'one':return one()
    case 'saveAgents':return saveAgents(false)
    case 'single':return saveAgents(true)
    case 'workflow':return workflow(key)
    case 'suggest':return suggest()
    case 'apply':return apply()
    case 'ai':return ai()
    case 'aiConfirm':{
      const info=await api('model/ask',advice)
      $('#ruleHint').innerHTML=`<div class="suggestion"><b>模型定位条文 · 仅供核对</b><p>${E(info.answer)}</p><small>${E(info.warning||'请核对原文，自行修订下方规则。')}</small>
      ${info.sources.map(s=>`<small>${E(s.excerpt)}</small>`).join('')}${btn('填入本地识别项','apply','ghost')}</div>`
      return
    }
    case 'inspect':return inspect()
    case 'back':$('#recap').remove();$('#editRule').replaceWith(...$('#editRule').childNodes);$('#modalError').textContent='';return
    case 'cancel':return $('#panel').close()
    case 'enable':{
      const r=await api('workflow',{...draft,confirmed:true});await load();show('desk');return launch(r.id)
    }
    case 'launch':return launch(key)
    case 'start':{
      if(!val('applicant')||!val('subject'))throw Error('请填写事项和申请人。')
      await api('create',{template:val('wf'),job:requestId,amount:val('amount'),applicant:val('applicant'),title:val('subject')})
      await load(requestId);return show('home')
    }
    case 'run':{
      const d={job:c.job,turn:c.turn}
      try{
        if(c.stage==='employee')await api('employee',{...d,provided:granted('received'),note:val('memo')})
        if(c.stage!=='check')await api('research',d)
        await api('check',d)
      }finally{await load(c.job);show('home')}
      return
    }
    case 'sign':{
      await api('accept',{job:c.job,turn:c.turn,role:val('signRole'),signer:val('signer')})
      await load(c.job);return show('home')
    }
   }
 }
 return {act,dashboard,task,launch,reset(){pref={};uploads=[];rows=[];draft=proposal=advice=null}}
}
