import {T,rails,guide,materials,tipRadius,wedge} from './engine.js'
const orange='#ff7900',white='#f6f5f2'
let c,board,W,H
function box(x,y,w,h,color,r=0){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function disc(x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
}
function line(x,y,X,Y,width,color){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
}
function label(str,x,y,font,color=white,align='left'){
  c.fillStyle=color;c.font=font;c.textAlign=align;c.fillText(str,x,y)
}
function grad(x,y,X,Y,...colors){
  const g=c.createLinearGradient(x,y,X,Y)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
}
function bolt(x,y){
  disc(x,y,4.7,'#e1e5e7');disc(x,y-.5,4.4,'#191b1d')
  disc(x,y,3,grad(x,y-3,x,y+3,'#899099','#060709','#444'))
  line(x-1.6,y+1.4,x+1.6,y-1.4,1.4,'#060606')
}
function metal(x,y,w,h,r){
  box(x,y,w,h,'#eef2fa',r)
  box(x+1,y+1,w-2,h-2,grad(x,y,x+w,y,'#7f8a9a','#b1bdcf','#d5deeb','#a2aec0','#8994a7'),r)
  for(let i=0;i<h*3;i++){
    const v=y+r+Math.random()*(h-r*2)
    line(x+1,v,x+w-1,v,.32,Math.random()<.5?'#fff3':'#16202d33')
  }
}
export const finishes=['Titanium','Ceramic','Graphite']
let finish=finishes[0]
export function setFinish(name){
  if(finishes.includes(name))finish=name
}
try{setFinish(localStorage.getItem('kick.finish'))}catch{}

export function batPath(ctx,r,h,inset=0){
  const tip=tipRadius(r),a=Math.asin(Math.min(.99,(r-tip)/(h||r)))
  ctx.beginPath()
  ctx.arc(0,0,r-inset,Math.PI-a,2*Math.PI+a)
  ctx.arc(0,h,tip-inset,a,Math.PI-a)
  ctx.closePath()
}

// Both profiles use the same rubber, face and machined edge treatment.
function hardware(r,h,style){
  const steel=style==='Titanium',porcelain=style==='Ceramic'
  const trim=porcelain?'#ef381e':'#ff781c'
  const colors=steel?['#536070','#c3cfda','#f5fbff','#98a6b7','#667383']:
    porcelain?['#ada89f','#ebe7e0','#fffefa','#eeeae4','#b3afa9']:
    ['#15171a','#393f46','#525a62','#272b30','#141619']
  function shell(inset,color){
    if(!h){disc(0,0,r-inset,color);return}
    batPath(c,r,h,inset)
    c.fillStyle=color;c.fill()
  }
  const side=r*.52
  c.save()
  c.shadowColor='#000b';c.shadowBlur=6;c.shadowOffsetY=4
  shell(0,'#090a0b')
  c.restore()
  shell(.5,grad(-r,0,r,0,'#34383c','#18191c','#4a4d50','#0e0e10'))
  shell(side*.22,porcelain?trim:steel?'#15171a':orange)
  shell(side*.50,'#08090a')
  shell(side*.58,steel?'#ebf2f8':porcelain?'#fff':'#747b84')
  shell(side*.68,grad(-r*.67,0,r*.67,0,...colors))
  if(h){
    c.lineCap='round'
    if(!steel&&h>r*1.7){
      line(0,r*.85,0,h-2,r*.17,porcelain?'#c2b9ae':'#0e1011')
      line(0,r*.85,0,h-2,r*.08,porcelain?'#fbfaf4':trim)
    }
    disc(0,0,r*.51,'#272a2d')
    disc(0,0,r*.43,grad(0,-r*.43,0,r*.43,'#f5f7f9','#737d87','#353a41'))
    bolt(0,0)
  }else{
    ring(0,0,r*.84,1,trim,r*.105)
    ring(0,0,r*.50,1,'#0005',1)
    disc(0,0,r*.39,porcelain?'#d3ccc1':'#15181b')
    disc(0,0,r*.32,grad(-r*.3,0,r*.3,0,...colors))
    if(r>13)bolt(0,0)
    else disc(0,0,2,'#17191c')
    if(!porcelain){
      for(let i=0;i<3;i++){
        c.rotate(2*Math.PI/3)
        line(-1,-r*.55,1,-r*.55,1.3,steel?'#394048':trim)
      }
    }
  }
}
export function sampleFinish(canvas,style){
  const previous=c
  canvas.width=440;canvas.height=148
  c=canvas.getContext('2d')
  c.scale(2,2)
  box(0,0,220,74,grad(0,0,220,74,'#1e2024','#101113'))
  bumper([30,21,134,54,16,'flipper'],style)
  bumper([183,37,183,37,26,'roundBoost'],style)
  c=previous
}
export function bumper([x,y,X,Y,r,type],style=finish){
  c.save();c.translate(x,y);c.rotate(Math.atan2(x-X,Y-y))
  const h=Math.hypot(X-x,Y-y)
  if(type==='flipper'||type==='roundBoost'){
    hardware(r,type==='flipper'?h:0,style)
    c.restore()
    return
  }
  box(-r,-r,2*r,h+2*r,grad(-r,0,r,0,'#515257','#131416','#303237','#08090a'),r)
  if(type==='post'){
    disc(0,0,r-2,'#20282d')
    ring(0,0,r-5,1,materials.post.color,3)
    bolt(0,0)
  }else if(type==='spring'||type==='pad'){
    const color=materials[type].color
    box(2-r,2-r,2*r-4,h+2*r-4,color,r-2)
    box(5-r,5-r,2*r-10,h+2*r-10,'#242429',r-5)
    for(let i=9;i<h-5;i+=12)line(-r+7,i,r-7,i-4,2,color)
    bolt(0,0);bolt(0,h)
  }else if(type==='block'||(!type&&r===21)){
    box(-r+1,-r+1,2*r-2,h+2*r-3,'#b5aea7',8)
    box(-r+2,-r+1,2*r-4,h+2*r-8,grad(-r,0,r,0,'#fff','#e4e1dc'),7)
  }else{
    const m=type?r-5:7
    metal(-m,-m,m*2,h+m*2,m)
    bolt(0,0);bolt(0,h)
  }
  c.restore()
}
export function build(canvas,scale){
  W=T.width;H=T.height
  board=document.createElement('canvas')
  board.width=canvas.width=Math.round(W*scale);board.height=canvas.height=Math.round(H*scale)
  c=board.getContext('2d');c.scale(scale,scale)
  box(0,0,W,H,grad(0,0,W,H,'#111214','#1d1e20','#141517','#101113'))
  for(const [x,y,a] of [[330,94,.55],[W-105,H/2+42,-.72],[107,H-104,-.52]]){
    c.save();c.translate(x,y);c.rotate(a)
    for(let i=0;i<9;i++){
      c.beginPath()
      for(let u=-350;u<350;u+=2){
        const v=i*14+28*Math.sin(.017*u+i*.14)+11*Math.cos(.04*u+i*.16)
        c.lineTo(u,v)
      }
      c.strokeStyle='#ffffff1b';c.lineWidth=.65;c.stroke()
    }
    c.restore()
  }
  c.save();c.translate(26,H-146);c.transform(.86,0,-.26,1,0,0)
  label('01',0,0,'1000 184px Arial','#08090a99');c.restore()
  box(38,81,19,2,'#ccc')
  for(const [i,t] of ['REACTOR','// 01'].entries())label(t,38,101+i*15,'bold 12px monospace','#cbccce')
  box(0,H-116,W,116,grad(0,H-116,0,H-16,'#08090a00','#030405'))
  c.lineCap='round'
  const fixed=rails.slice(3).filter(r=>r[5]!=='flipper')
  for(const [x,y,X,Y,r] of fixed){
    c.save();c.shadowColor='#000';c.shadowBlur=12*scale;c.shadowOffsetY=11*scale
    line(x,y,X,Y,r*2,'#090a0c');c.restore()
  }
  for(const rail of fixed)bumper(rail)
  for(const flip of [false,true]){
    c.save()
    if(flip){c.translate(W,0);c.scale(-1,1)}
    const {end,outer,inner}=wedge()
    c.beginPath();c.moveTo(0,outer);c.lineTo(end,inner);c.lineTo(end,H);c.lineTo(0,H);c.fillStyle='#121315';c.fill()
    c.clip()
    for(let i=-45;i<end+16;i+=16)line(i,H-2,i+70,H-110,8,'#fd3917')
    c.restore()
  }
  for(const y of [H-52,H-40]){
    line(W/2-9,y,W/2,y+5,2,'#ff461f');line(W/2,y+5,W/2+9,y,2,'#ff461f')
  }
  box(0,0,W,54,'#0b0c0e')
  box(0,52,W,2,'#adb5c1')
  box(0,54,W,18,grad(0,54,0,72,'#000c','#0000'))
  for(const x of [0,W-T.side]){
    metal(x-1,-2,T.side+2,H+4,1)
    for(const y of [66,H/2-16,H-88])bolt(x+T.side/2,y)
  }
  for(const x of [W-50,W-40])box(x,19,6,16,white)
  const data=c.getImageData(0,0,board.width,board.height)
  for(let i=0;i<data.data.length;i+=4){
    const n=(Math.random()-.5)*11
    for(let j=0;j<3;j++)data.data[i+j]+=n
  }
  c.putImageData(data,0,0)
  c=canvas.getContext('2d');c.scale(scale,scale)
}
export function paintBoard(){c.drawImage(board,0,0,W,H)}
function ring(x,y,r,value,color,width){
  if(value<=0)return
  c.beginPath();c.arc(x,y,r,-Math.PI/2,(value*2-.5)*Math.PI)
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
function hud(g,best){
  label('LIVES',35,19,'bold 10px monospace','#b9bec5')
  for(let i=0;i<T.lives;i++){
    const x=42+i*22
    disc(x,35,7,i<g.lives?grad(x,29,x,42,'#fff','#e9e7e2','#99948e'):'#313339')
  }
  label(String(g.score),W-74,28,'italic 900 24px Arial',white,'right')
  label('BEST '+best,W-74,43,'bold 10px monospace','#b9bec5','right')
  c.save()
  c.translate(W/2,26)
  const ready=g.charges>0,progress=g.meter/T.recharge
  disc(0,0,20,'#292b30')
  disc(0,0,18,ready?orange:'#a64e0b')
  // The dark sector shrinks clockwise as the launch recharges.
  if(!ready){
    c.beginPath();c.moveTo(0,0)
    c.arc(0,0,18,(2*progress-.5)*Math.PI,1.5*Math.PI)
    c.fillStyle='#191b20';c.fill()
    ring(0,0,19,progress,orange,2)
  }
  c.fillStyle=ready?'#101113':white
  c.fill(new Path2D('M0 -12 L10 -1 H4 V6 H-4 V-1 H-10 Z M-4 8 H4 V11 H-4 Z'))
  if(g.cap===2)ring(0,0,22,g.charges===2?1:ready?progress:0,'#00e5ff',2)
  c.restore()
}
function boostFlash(p,age){
  const t=age/(p.reduced ? .12:.28)
  if(t>=1)return
  const [x,y,X,Y,r]=p.rail
  c.save()
  c.beginPath();c.rect(T.side,T.top,W-2*T.side,H-T.top);c.clip()
  c.globalAlpha=(1-t)**2
  c.lineCap='round'
  c.shadowBlur=12;c.shadowColor=orange
  if(x===X&&y===Y)ring(x,y,r-3,1,white,4)
  else{
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y)
    c.lineWidth=2*r-4;c.strokeStyle='#ff883b';c.stroke()
    line(x,y,X,Y,3,white)
  }
  if(!p.reduced){
    c.translate(p.x,p.y)
    c.rotate(Math.atan2(p.vy,p.vx))
    c.shadowBlur=5
    const spread=1-(1-t)**3
    ring(0,0,4+29*spread,1,orange,2)
    const reach=Math.min(86,24+Math.hypot(p.vx,p.vy)*.09)
    for(let i=-3;i<=3;i++){
      c.save()
      c.rotate(i*.23)
      const tip=(8+reach*spread)*(1-Math.abs(i)*.14)
      line(tip*(.28+.7*t),0,tip,0,i===0?3:1.7,i%2?orange:white)
      c.restore()
    }
  }
  c.restore()
}
export function draw(g,best,trail,effects){
  c.drawImage(board,0,0,W,H)
  for(const f of g.flippers.values())bumper(f.body)
  hud(g,best)
  const {x,y}=g.ball
  for(const p of g.targets){
    const r=T.target
    disc(p.x,p.y+3,r+1,'#08090ab0')
    disc(p.x,p.y,r,grad(p.x-r,p.y,p.x+r,p.y,'#f32e0d','#ff4417','#ff310e'))
    box(p.x-11,p.y-2.8,22,5.6,'#101113');box(p.x-2.8,p.y-11,5.6,22,'#101113')
  }
  c.lineCap='round'
  if(trail.length){
    c.beginPath()
    for(const p of trail)c.lineTo(p.x,p.y)
    c.lineWidth=1.1;c.strokeStyle='#ffffff6b';c.stroke()
  }
  for(let i=1;i<trail.length;i++){
    const a=trail[i-1],b=trail[i],f=i/trail.length
    line(a.x,a.y,b.x,b.y,.8+3*f,'rgba(248,248,248,'+(.06+.6*f)+')')
  }
  for(const p of effects){
    if(p.rail){boostFlash(p,g.time-p.time);continue}
    const t=(g.time-p.time)/.38
    c.globalAlpha=Math.max(0,1-t)
    ring(p.x,p.y,22+t*22,1,'#ff4218',2)
    c.globalAlpha=1
  }
  if(g.aim){
    const {dx,dy}=guide(g.aim)
    const color=g.charges?white:'#ffffff77'
    const length=Math.hypot(dx,dy)
    c.save()
    c.beginPath();c.rect(T.side,T.top,W-2*T.side,H-T.top);c.clip()
    for(let d=16;d<length-6;d+=10)disc(x+dx*d/length,y+dy*d/length,1.6,color)
    disc(x+dx,y+dy,3,color)
    c.restore()
  }else if(g.state==='ready'){
    box(W/2-128,H-107,256,34,'#0a0b0df5',4)
    label(g.lives===T.lives?(g.flippers.size?'PULL BACK / TAP BOLTS TO FLIP':'PULL BACK ANYWHERE TO SHOOT'):g.lives+' '+(g.lives===1?'LIFE':'LIVES')+' LEFT  /  PULL TO LAUNCH',W/2,H-85,'bold 13px monospace',white,'center')
  }
  const ceramic=c.createRadialGradient(x-4,y-5,1,x,y,11)
  ceramic.addColorStop(0,'white');ceramic.addColorStop(.48,'#f8f7f4');ceramic.addColorStop(1,'#857f79')
  disc(x,y+5,11,'#0007');disc(x,y,T.radius,ceramic)
}

