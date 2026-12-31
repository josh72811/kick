import {T,defaultFinish,pose,materials,reactor,useLevel,levelError,nearest} from './engine.js'
import {build,batPath,bumper,paintBoard,finishes,setFinish,sampleFinish} from './render.js'
const $=s=>document.querySelector(s),canvas=$('canvas'),frame=$('iframe')
const ctx=canvas.getContext('2d'),key='kick.level',past=[],future=[]
let items=reactor(),selected=-1,tool='',drag=null,testing=false,stored=false
const clone=items=>items.map(r=>r.slice())
try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(!levelError(saved))items=saved
}catch{}
useLevel([])
build(canvas,2)
function persist(){
  try{
    localStorage.setItem(key,JSON.stringify(items))
    stored=true
  }catch{stored=false}
  $('#saved').textContent=stored?'Saved in this browser. Export a copy to keep another layout.':'Storage unavailable. Export your layout to keep it.'
}
function status(text,error=false){
  $('#status').textContent=text
  $('#status').classList.toggle('error',error)
}
function render(){
  paintBoard()
  ctx.save()
  ctx.fillStyle='#c5d2e22b'
  if($('#snap').checked)for(let x=30;x<380;x+=10)for(let y=70;y<650;y+=10)ctx.fillRect(x-.65,y-.65,1.3,1.3)
  ctx.fillStyle='#c3c8d0'
  ctx.textAlign='center';ctx.font='bold 12px monospace'
  ctx.fillText('EDIT   /   400 x 760',200,31)
  for(const r of items)bumper(r)
  ctx.beginPath();ctx.arc(200,T.startY,10,0,2*Math.PI);ctx.fillStyle='#fff';ctx.fill()
  ctx.beginPath();ctx.arc(200,T.startY,28,0,2*Math.PI)
  ctx.strokeStyle='#ffffff68';ctx.setLineDash([3,4]);ctx.lineWidth=1;ctx.stroke()
  const error=levelError(items),r=items[selected]
  if(r){
    const [x,y,X,Y,size,type]=r
    if(type==='flipper'){
      ctx.beginPath();ctx.moveTo(x,y)
      for(let i=0;i<=24;i++){
        const end=pose(r,1-i/24)
        ctx.lineTo(end[2],end[3])
      }
      ctx.closePath();ctx.strokeStyle='#ff8b40';ctx.fillStyle='#ff79001c'
      ctx.fill();ctx.stroke();ctx.fillStyle='#fff'
    }
    const color=error?'#ff2c18':'#ff821f'
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(Y-y,X-x))
    ctx.strokeStyle=color;ctx.lineWidth=2
    if(type==='flipper'){
      ctx.rotate(-Math.PI/2)
      batPath(ctx,size,Math.hypot(X-x,Y-y),-4)
    }else{
      ctx.beginPath()
      ctx.roundRect(-size-4,-size-4,Math.hypot(X-x,Y-y)+size*2+8,size*2+8,size+4)
    }
    ctx.stroke()
    ctx.restore()
    if(!materials[type].round)for(const [a,b] of [[x,y],[X,Y]]){
      ctx.beginPath();ctx.arc(a,b,5,0,Math.PI*2);ctx.fill();ctx.strokeStyle=color;ctx.setLineDash([]);ctx.stroke()
    }
  }
  ctx.restore()
  $('#count').textContent=items.length+' / 40'
  $('#properties').hidden=!r;$('#empty').hidden=!!r
  if(r){
    $('#type').value=r[5]
    $('#swing').hidden=r[5]!=='flipper'
    $('#elasticity').value=r[6]??1
    $('#factor').textContent=(r[6]??1).toFixed(2)+'x'
    fields.forEach((input,i)=>{
      input.value=r[i]
      input.parentElement.hidden=materials[r[5]].round&&(i===2||i===3)
    })
  }
  for(const button of $('#palette').children)button.classList.toggle('active',button.dataset.type===tool)
  $('#undo').disabled=!past.length||testing
  $('#redo').disabled=!future.length||testing
  status(error||(tool?'Place '+materials[tool].name:r?materials[r[5]].name+' selected':'Select a piece or choose an obstacle'),!!error)
}
function commit(before){
  const error=levelError(items)
  if(error){
    items=before
    if(!items[selected])selected=-1
    render();status(error,true);return
  }
  if(JSON.stringify(before)!==JSON.stringify(items)){
    past.push(before)
    if(past.length>100)past.shift()
    future.length=0
    persist()
  }
  render()
}
function change(fn){
  const before=clone(items)
  fn()
  commit(before)
}
function historyStep(from,to){
  if(!from.length||drag||testing)return
  to.push(items);items=from.pop();selected=-1;tool=''
  persist();render()
}
$('#undo').onclick=()=>historyStep(past,future)
$('#redo').onclick=()=>historyStep(future,past)
function replace(next){
  change(()=>{items=next;selected=-1;tool=''})
}
$('#blank').onclick=()=>replace([])
$('#original').onclick=()=>{replace(reactor());chooseFinish(defaultFinish)}
let finish=finishes[0]
try{
  const saved=localStorage.getItem('kick.finish')
  if(finishes.includes(saved))finish=saved
}catch{}
function chooseFinish(name){
  finish=name
  setFinish(name)
  for(const b of $('#finishes').children)b.setAttribute('aria-pressed',String(b.dataset.style===name))
  try{localStorage.setItem('kick.finish',name)}catch{}
  render()
}
for(const name of finishes){
  const button=document.createElement('button'),sample=document.createElement('canvas'),label=document.createElement('span')
  label.textContent=name
  button.dataset.style=name
  button.setAttribute('aria-pressed',String(name===finish))
  button.append(sample,label)
  sampleFinish(sample,name)
  button.onclick=()=>chooseFinish(name)
  $('#finishes').append(button)
}
$('#snap').onchange=render
for(const [type,m] of Object.entries(materials)){
  const b=document.createElement('button')
  b.dataset.type=type
  b.draggable=true
  b.ondragstart=e=>{
    e.dataTransfer.setData('text/plain',type)
    e.dataTransfer.effectAllowed='copy'
  }
  b.innerHTML='<i></i><strong>'+m.name+'</strong><span>'+m.hint+'</span>'
  b.firstChild.style.background=m.color
  if(materials[type].round)b.firstChild.style.width=b.firstChild.style.height='24px'
  b.onclick=()=>{selected=-1;tool=tool===type?'':type;render()}
  $('#palette').append(b)
  $('#type').add(new Option(m.name,type))
}
$('#elasticity').oninput=e=>{$('#factor').textContent=e.target.valueAsNumber.toFixed(2)+'x'}
$('#elasticity').onchange=e=>change(()=>{items[selected][6]=e.target.valueAsNumber})
$('#type').onchange=e=>change(()=>{
  const r=items[selected]
  r[5]=e.target.value
  if(materials[r[5]].round){r[2]=r[0];r[3]=r[1]}
  else if(r[0]===r[2]&&r[1]===r[3])r[2]+=r[0]>200?-80:80
})
const fields=['Start X','Start Y','End X','End Y','Radius'].map((name,i)=>{
  const label=document.createElement('label'),input=document.createElement('input')
  label.textContent=name;input.type='number'
  input.min=[17,54,17,54,9][i];input.max=[383,645,383,645,40][i]
  input.onchange=()=>change(()=>{
    const r=items[selected]
    r[i]=input.valueAsNumber
    if(materials[r[5]].round&&i<2)r[i+2]=r[i]
  })
  label.append(input);$('#fields').append(label)
  return input
})
function translate(r,x,y){
  return [r[0]+x,r[1]+y,r[2]+x,r[3]+y,...r.slice(4)]
}
function duplicate(){
  if(selected<0)return
  change(()=>{
    const r=items[selected]
    const copy=[[30,40],[-30,40],[0,-50],[0,50],[60,0],[-60,0]]
      .map(([x,y])=>translate(r,x,y)).find(v=>!levelError([...items,v]))
    if(copy){items.push(copy);selected=items.length-1}
  })
}
function remove(){
  if(selected>=0)change(()=>{items.splice(selected,1);selected=-1})
}
$('#duplicate').onclick=duplicate
$('#remove').onclick=remove
function point(e){
  const rect=canvas.getBoundingClientRect()
  return {x:(e.clientX-rect.left)*400/rect.width,y:(e.clientY-rect.top)*760/rect.height}
}
function snap(n){return $('#snap').checked?Math.round(n/10)*10:Math.round(n)}
function piece(type,p){
  const x=snap(p.x),y=snap(p.y),round=materials[type].round
  if(type==='flipper')return [x,y,x+(x>200?-90:90),Math.min(y+40,629),16,type]
  return [x,y,round?x:x+(x>200?-80:80),y,round?22:14,type]
}
canvas.ondragover=e=>e.preventDefault()
canvas.ondrop=e=>{
  e.preventDefault()
  const type=e.dataTransfer.getData('text/plain')
  if(!Object.hasOwn(materials,type))return
  change(()=>{
    tool=''
    selected=items.length
    items.push(piece(type,point(e)))
  })
}
canvas.onpointerdown=e=>{
  if(drag||e.button!==0)return
  const p=point(e),before=clone(items)
  let handle=-1
  if(tool){
    selected=items.length
    items.push(piece(tool,p))
    handle=materials[tool].round?-1:2
  }else{
    const r=items[selected]
    if(r&&!materials[r[5]].round)for(const i of [0,2])if(Math.hypot(p.x-r[i],p.y-r[i+1])<10)handle=i
    if(handle<0)selected=items.findLastIndex(r=>nearest(p,r).d<=r[4]+3)
  }
  if(selected>=0){
    canvas.setPointerCapture(e.pointerId)
    drag={before,p,handle,original:items[selected].slice(),id:e.pointerId}
  }
  render()
}
canvas.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return
  const p=point(e),{handle,original,p:start}=drag
  if(tool&&Math.hypot(p.x-start.x,p.y-start.y)<5)return
  if(handle<0)items[selected]=translate(original,snap(p.x-start.x),snap(p.y-start.y))
  else{
    items[selected][handle]=snap(p.x)
    items[selected][handle+1]=snap(p.y)
  }
  render()
}
canvas.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  const {before}=drag
  drag=null;tool=''
  commit(before)
}
function cancel(){
  if(drag)items=drag.before
  selected=-1;drag=null;tool='';render()
}
canvas.onpointercancel=cancel
canvas.onlostpointercapture=()=>{if(drag)cancel()}
document.onkeydown=e=>{
  if(testing||e.target.matches('input,select'))return
  if(e.key==='Escape'){cancel();return}
  if(drag)return
  const key=e.key.toLowerCase()
  if(e.ctrlKey||e.metaKey){
    if(!['z','y','d'].includes(key))return
    e.preventDefault()
    if(key==='d')duplicate()
    else if(key==='y'||e.shiftKey)$('#redo').click()
    else $('#undo').click()
  }else if(key==='delete'||key==='backspace')remove()
  else if(selected>=0&&key.startsWith('arrow')){
    e.preventDefault()
    const d=e.shiftKey?10:1
    change(()=>{items[selected]=translate(items[selected],key==='arrowleft'?-d:key==='arrowright'?d:0,key==='arrowup'?-d:key==='arrowdown'?d:0)})
  }
}
$('#save').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,items,finish},null,2)],{type:'application/json'}))
  link.download='reactor-level.json';link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
$('#load').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  try{
    if(file.size>50000)throw Error()
    const data=JSON.parse(await file.text())
    if(data.version!==1)throw Error()
    const error=levelError(data.items)
    if(error)status(error,true)
    else{
      replace(data.items)
      if(finishes.includes(data.finish))chooseFinish(data.finish)
    }
  }catch{status('Choose a Reactor level JSON file.',true)}
}
$('#play').onclick=()=>{
  if(!testing&&!stored){status('Enable local storage to playtest.',true);return}
  testing=!testing
  for(const id of ['library','inspector','load','save'])$('#'+id).inert=testing
  canvas.hidden=testing;frame.hidden=!testing
  $('#play').textContent=testing?'Stop test':'▶ Playtest'
  frame.src=testing?'./index.html?custom':'about:blank'
  render()
  if(testing)status('Playtest  /  Drag anywhere to launch')
}
persist()
render()
