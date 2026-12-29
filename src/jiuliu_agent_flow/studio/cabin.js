// A single orbit lives behind the working surface. Only one module is attached at a time.
const el=id=>document.getElementById(id)
const motion=()=>!matchMedia('(prefers-reduced-motion:reduce)').matches&&!document.documentElement.classList.contains('calm')
const bounds=node=>node.getBoundingClientRect()

// Measure the old and new positions, then animate the existing star and crew between them.
function transition(open) {
  const nodes=[el('starwell'),...document.querySelectorAll('#scene .actor')]
  const before=motion()?nodes.map(bounds):null
  for(const node of nodes)node.getAnimations().forEach(a=>a.cancel())
  document.body.classList.toggle('has-work',open)
  document.body.classList.toggle('landing',!open)
  el('orbitOutput').hidden=!open
  el('nav').hidden=!open
  if(!before)return
  const after=nodes.map(bounds)
  nodes.forEach((node,i)=>{
    const a=before[i],b=after[i]
    if(!a.width||!b.width)return
    const dx=a.left-b.left+(a.width-b.width)/2
    const dy=a.top-b.top+(a.height-b.height)/2
    node.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+a.width/b.width+')'},{transform:'none'}],
      {duration:i?420:510,easing:'cubic-bezier(.2,.78,.22,1)'})
  })
}
export function createCabin(){
  const output=el('orbitOutput'), nav=el('nav'), scene=el('scene'), content=el('content')
  let opener,homeTop=0
  function mark(expanded,view){
    const enter=el('enter')
    const label=expanded?'收起内容，回到星球首页':'进入协作工作台'
    enter.setAttribute('aria-label',label)
    enter.title=expanded?label:'拖动旋转星球，点击进入协作工作台'
    enter.dataset.act=expanded?'orbit':'nav'
    enter.setAttribute('aria-controls','orbitOutput')
    enter.setAttribute('aria-expanded',String(expanded))
    for(const b of nav.querySelectorAll('button')){
      const active=b.dataset.key===view
      b.classList.toggle('active',active)
      if(active)b.setAttribute('aria-current','page')
      else b.removeAttribute('aria-current')
    }
    for(const b of scene.querySelectorAll('[data-act="nav"]')){
      if(b!==enter)b.setAttribute('aria-controls','orbitOutput')
    }
  }
  function present(view,title,origin,icon){
    const newlyOpened=!document.body.classList.contains('has-work')
    if(newlyOpened){
      homeTop=window.scrollY
      const trigger=document.activeElement
      opener=scene.contains(trigger)?trigger:null
      transition(true)
    }
    output.dataset.view=view
    el('panelTitle').textContent=title
    el('panelOrigin').textContent=origin
    el('panelMark').innerHTML=icon
    mark(true,view)
    if(newlyOpened||!nav.contains(document.activeElement))content.focus({preventScroll:true})
  }
  function fold(){
    if(!document.body.classList.contains('has-work'))return
    if(content.querySelector('.kg-focus'))content.querySelector('.kg-focus .expand')?.click()
    transition(false)
    mark(false,'')
    window.scrollTo(0,homeTop)
    const target=opener?.isConnected&&opener.getClientRects().length?opener:el('enter')
    target.focus({preventScroll:true})
    opener=null
  }
  function reset(){
    opener=null
    homeTop=0
    output.hidden=true
    delete output.dataset.view
    el('panelTitle').textContent='生命系统'
    el('panelOrigin').replaceChildren()
    el('panelMark').replaceChildren()
    nav.hidden=true
    document.body.classList.remove('has-work','graph-page')
    document.body.classList.add('landing')
    window.scrollTo(0,0)
    mark(false,'')
  }
  return {reset,present,fold}
}
