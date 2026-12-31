import {play,unlock,soundMenu,music} from './sound.js'
import {T,defaultFinish,activate,letGo,layout,create,useLevel,levelError,advance,shot,release} from './engine.js'
import {build,draw,setFinish} from './render.js'
const el=s=>document.querySelector(s), canvas=el('canvas'),panel=el('aside')
const cap=new URLSearchParams(location.search).get('charges')==='2'?2:1
const custom=new URLSearchParams(location.search).has('custom')
if(custom){
  const items=JSON.parse(localStorage.getItem('kick.level')||'null')
  if(levelError(items))location.replace('./editor.html')
  else useLevel(items)

}
if(!custom){
  setFinish(defaultFinish)
  // Keep the 390 x 660 phone arena on every screen, including desktop.
  layout(760*390/660,760)
}
canvas.parentElement.style.setProperty('--ratio',T.width/T.height)
if(window!==window.top)el('#editor').hidden=true
const bestKey=custom?'kick.best.custom':'kick.best.threeLives'
let g=create(cap),best=0,drag=null,scale,last=performance.now()
const trail=[],effects=[]
try{best=Number(localStorage.getItem(bestKey))||0}catch{}
for(const slider of document.querySelectorAll('#pauseMenu input[type=range]')){
  const key=slider.id
  const storageKey=(key==='bounciness'?'kick.':'kick.reactor1.')+key
  slider.value=T[key]
  try{slider.value=localStorage.getItem(storageKey)??T[key]}catch{}
  function update(){
    if(key==='recharge')g.meter*=slider.valueAsNumber/T.recharge
    T[key]=slider.valueAsNumber
    slider.previousElementSibling.textContent=key==='recharge'?T[key].toFixed(1)+' s':['weight','bounciness'].includes(key)?T[key].toFixed(2)+'x':T[key]
  }
  update()
  slider.oninput=update
  slider.onchange=()=>{try{localStorage.setItem(storageKey,slider.value)}catch{}}
}
el('#motion').checked=matchMedia('(prefers-reduced-motion: reduce)').matches
function cancel(all=true){
  if(all)letGo(g)
  const old=drag
  drag=null;g.aim=null
  if(old&&canvas.hasPointerCapture(old.id))canvas.releasePointerCapture(old.id)
}
function menu(){
  music(false)
  cancel()
  const over=g.state==='over'
  g.paused=!over
  panel.hidden=false;el('#pause').hidden=true
  el('h1').textContent=over?'GAME OVER':'PAUSED'
  el('output').textContent='SCORE '+g.score+'   /   BEST '+best
  el('#primary').textContent=over?'Retry':'Resume'
  el('#retry').hidden=over
  el('#primary').focus({preventScroll:true})
}
function resume(){
  music(true)
  g.paused=false;panel.hidden=true;el('#pause').hidden=false
  last=performance.now()
}
function retry(){
  g=create(cap);trail.length=effects.length=0;resume()
}
el('#pause').onclick=menu
el('#primary').onclick=()=>g.state==='over'?retry():resume()
el('#retry').onclick=retry
function playing(){return panel.hidden&&el('#audioMenu').hidden}
function background(){music(false);if(playing())menu()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)background()})
window.addEventListener('blur',background)
window.addEventListener('pagehide',background)
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!el('#audioMenu').hidden)return soundMenu(false)
  if(e.key==='Escape'&&g.state!=='over')g.paused?resume():menu()
})
canvas.oncontextmenu=e=>e.preventDefault()
const surface=el('main')
let boardRect
function locateBoard(){boardRect=canvas.getBoundingClientRect()}
window.addEventListener('resize',locateBoard)
surface.onpointerdown=e=>{
  if(!playing()||e.button!==0||!scale||!boardRect)return
  if(e.target!==canvas&&e.target!==surface)return
  const p={x:(e.clientX-boardRect.left)/scale,y:(e.clientY-boardRect.top)/scale}
  if(activate(g,p,e.pointerId)){
    canvas.setPointerCapture(e.pointerId)
    unlock()
    play('bounce',.45)
    return
  }
  if(drag||e.target!==canvas||!e.isPrimary)return
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  unlock()
  music(true)
}
function aim(e){
  if(e.pointerId===drag?.id)g.aim=shot((drag.x-e.clientX)/scale,(drag.y-e.clientY)/scale)
}
canvas.onpointermove=aim
canvas.onpointerup=e=>{
  letGo(g,e.pointerId)
  if(e.pointerId!==drag?.id)return
  aim(e)
  if(g.aim&&!g.charges)play('blocked')
  if(release(g))play('launch',.6+.4*Math.hypot(g.ball.vx,g.ball.vy)/T.maxShot)
  cancel(false)
}
canvas.onlostpointercapture=canvas.onpointercancel=e=>{letGo(g,e.pointerId);if(e.pointerId===drag?.id)cancel(false)}
function event(type,p,impact){
  if(type==='step'){
    trail.push({x:p.x,y:p.y})
    if(trail.length>T.trail/T.step)trail.shift()
    while(effects.length&&g.time-effects[0].time>.38)effects.shift()
  }else if(type==='boost'){
    effects.push({...p,time:g.time,reduced:el('#motion').checked})
  }else if(type==='score'){
    if(!el('#motion').checked)effects.push({...p,time:g.time})
    if(g.score>best){
      best=g.score
      try{localStorage.setItem(bestKey,best)}catch{}
    }
    play('score')
  }else if(type==='life'){
    cancel();trail.length=effects.length=0;play('life')
  }else if(type==='over'){play('over');menu()}
  else play(type,type==='bounce'?.22+.78*Math.min(1,impact/650):1)
}
function paint(){draw(g,best,el('#motion').checked?[]:trail,effects)}
new ResizeObserver(([entry])=>{
  cancel()
  const {width,height}=entry.contentRect
  if(!width||!height)return
  locateBoard()
  scale=Math.min(width/T.width,height/T.height)
  const style=canvas.parentElement.style
  style.setProperty('--pause-right',Math.max(0,42*scale-25)+'px')
  style.setProperty('--pause-width','50px')
  style.setProperty('--pause-height',Math.max(44,54*scale)+'px')
  build(canvas,Math.max(1,Math.min(3,scale*devicePixelRatio)))
  paint()
}).observe(canvas)
function frame(now){
  if(scale&&playing()){
    advance(g,Math.max(0,Math.min(.1,(now-last)/1000)),event)
    paint()
  }
  last=now
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
