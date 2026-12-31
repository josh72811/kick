import level from './Levels/Reactor/reactor-level (1).json' with {type:'json'}
export const T = {
  width:400, height:760, top:54, side:17, gap:104, drain:738,
  radius:10, target:22, clearance:10, separation:72, ballClearance:58,
  gravity:355, rebound:.78, bounciness:1, maxSpeed:1000, maxShot:670, minShot:300, pull:125, weight:2, dead:7,
  step:1/180, recharge:2.5, startY:598, points:1, lives:3,
  pivotReach:48, tipReach:32, guideMin:24, guideMax:104, trail:.32
}
export const rails=[]
export const materials={
  steel:{name:'Steel rail',bounce:.78,color:'#b4c1d4',hint:'Standard bank shots'},
  block:{name:'Ceramic',bounce:.78,color:'#eee9e0',hint:'Solid white barrier'},
  spring:{name:'Booster',boost:true,bounce:1.25,color:'#ff7900',hint:'Adds speed on impact'},
  roundBoost:{name:'Round booster',round:true,boost:true,bounce:1.25,color:'#ff7900',hint:'Boosts in every direction'},
  pad:{name:'Damper',bounce:.28,color:'#9181fe',hint:'Absorbs most of the bounce'},
  flipper:{name:'Flipper',bounce:.82,color:'#c5cdd5',hint:'Hold to keep raised'},
  post:{name:'Round post',round:true,bounce:.95,color:'#36d7ee',hint:'Deflects in every direction'}
}
export const defaultFinish=level.finish
export const reactor=()=>level.items.map(r=>r.slice())
function defaultBoard(dx,dy){
  return reactor().map(([x,y,X,Y,...rest])=>{
    // Anchor side pieces to the walls, center pieces to the centerline.
    const horizontal=x===200?dx/2:x<200?0:dx
    const vertical=rest[1]==='flipper'?dy:dy*(y-54)/(650-54)
    return [x+horizontal,y+vertical,X+horizontal,Y+vertical,...rest]
  })
}
// The first endpoint is the hinge. Mirror the stroke for right-hand paddles.
const stroke=r=>r[2]>=r[0]?-Math.PI*.30:Math.PI*.30
export function pose(r,fraction){
  const a=stroke(r)*fraction,c=Math.cos(a),s=Math.sin(a)
  const [x,y,X,Y]=r,u=X-x,v=Y-y
  return [x,y,x+u*c-v*s,y+u*s+v*c,...r.slice(4)]
}
function sweep(r){
  return r[5]==='flipper'?Array.from({length:17},(_,i)=>pose(r,i/16)):[r]
}
export const tipRadius=r=>r*.52
// Paint the danger stripes on either side of the drain.
export function wedge(){
  return {end:rails.at(-2)[2],outer:T.height-107,inner:T.height-18}
}
// Fit the thumb zone to the resting paddle, independent of the current stroke.
export function activate(g,p,pointer=null){
  if(g.paused||g.state==='over')return false
  const {end,outer,inner}=wedge()
  const edge=Math.min(p.x,T.width-p.x)
  if(edge<=end&&p.y>=outer+(inner-outer)*Math.max(0,edge)/end)return false
  let closest=Infinity,hit=null
  for(const [[x,y,X,Y],f] of g.flippers){
    const dx=X-x,dy=Y-y
    const t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy||1)))
    const reach=T.pivotReach+(T.tipReach-T.pivotReach)*t
    const distance=Math.hypot(p.x-x-t*dx,p.y-y-t*dy)
    if(distance<=reach&&distance<closest){closest=distance;hit=f}
  }
  if(!hit)return false
  if(hit.pointer===null){
    hit.pointer=pointer
    hit.elapsed=0
    hit.start=hit.fraction
  }
  return true
}
export function letGo(g,pointer){
  for(const f of g.flippers.values()){
    if(pointer===undefined||pointer===f.pointer)f.pointer=null
  }
}
function swing(g,dt){
  for(const [r,f] of g.flippers){
    if(f.elapsed===null)continue
    const t=f.elapsed+=dt
    // A quick tap completes the power stroke. Holding keeps the coil engaged.
    const rise=Math.min(1,t/.078)
    let next=f.start+(1-f.start)*rise*rise*(3-2*rise)
    if(f.pointer!==null)f.elapsed=Math.min(t,.12)
    else if(t>.12){
      const fall=Math.min(1,(t-.12)/.145)
      next=(1-fall*fall)**2
    }
    f.speed=stroke(r)*(next-f.fraction)/dt
    f.fraction=next
    f.body=pose(r,next)
    if(!next){f.elapsed=null;f.speed=0;f.body=r}
  }
}
let custom=null
let exclusions=[]
export function useLevel(items){
  custom=items
  layout(400,760)
}
// Four widely spaced fallback sites guarantee room after any target hit.
// Each existing target and the ball can exclude at most one of them.
export function levelError(items){
  if(!Array.isArray(items)||items.length>40)return 'Use up to 40 obstacles.'
  for(const r of items){
    if(!Array.isArray(r)||(r.length!==6&&r.length!==7)||!r.slice(0,5).every(Number.isFinite)||
      typeof r[5]!=='string'||!Object.hasOwn(materials,r[5]))return 'Unknown obstacle format.'
    const [x,y,X,Y,size,type]=r
    if(r.length===7&&(!Number.isFinite(r[6])||r[6]<0||r[6]>2))return 'Bounciness must be between 0 and 2.'
    if(type==='flipper'){
      const length=Math.hypot(X-x,Y-y)
      if(length<30||length>160)return 'Flipper length must be 30 to 160.'
      if(sweep(r).some(a=>a[2]<17||a[2]>383||a[3]<54+size||a[3]>645-size))
        return 'Leave room for the flipper to swing.'
    }
    if(size<9||size>40||Math.min(x,X)<17||Math.max(x,X)>383||
       Math.min(y,Y)<54+size||Math.max(y,Y)>645-size)return 'Keep obstacles inside the arena above the slopes.'
    if(materials[type].round&&(x!==X||y!==Y))return 'Round obstacles need a single center.'
    if(sweep(r).some(a=>nearest({x:200,y:598},a).d<size+28))return 'Leave the launch point clear.'
  }
  const sites=[],space=items.flatMap(sweep)
  for(let y=90;y<640;y+=30)for(let x=51;x<355;x+=30){
    const p={x,y}
    if(x<121&&y<151||sites.some(q=>distance(p,q)<2*T.separation))continue
    if(space.every(r=>nearest(p,r).d>=r[4]+T.target+T.clearance)){
      sites.push(p)
      if(sites.length>=4)return ''
    }
  }
  return 'Leave more open space for target respawns.'
}
// Expand the playing area around rigid bumpers, keeping one scale on both axes.
export function layout(w,h,g){
  const {width,height,side:s,top,gap}=T
  const dx=w-400,dy=h-760,drain=h-22
  Object.assign(T,{width:w,height:h,drain,startY:h-162})
  rails.splice(0,rails.length,
    [s,top,w-s,top,0],[s,top,s,h,0],[w-s,top,w-s,h,0],
    ...(custom??defaultBoard(dx,dy)),
    [0,h-110,(w-gap)/2-12,drain,12],[w,h-110,(w+gap)/2+12,drain,12])
  exclusions=rails.flatMap(sweep)
  if(!g)return
  bindFlippers(g)
  if(width===w&&height===h)return
  const shift=p=>{
    p.x*=w/width
    p.y+= (h-height)*Math.min(1,Math.max(0,(p.y-top)/(height-110-top)))
  }
  if(g.state==='ready')g.ball=startBall()
  else shift(g.ball)
  const old=g.targets
  g.targets=[]
  for(const p of old){
    shift(p)
    g.targets.push(legal(g,p)?p:spawn(g))
  }
}
layout(T.width,T.height)
function startBall(){return {x:T.width/2,y:T.startY,vx:0,vy:0}}
export function nearest(p,[x,y,X,Y,r,type]){
  const a=X-x,b=Y-y,len2=a*a+b*b||1
  // Minimize distance to a disc that narrows continuously from hinge to tip.
  const taper=type==='flipper'?r-tipRadius(r):0
  const shift=taper?Math.abs((p.x-x)*b-(p.y-y)*a)*taper/Math.sqrt(Math.max(1,len2-taper*taper)):0
  const t=Math.max(0,Math.min(1,((p.x-x)*a+(p.y-y)*b-shift)/len2))
  const dx=p.x-x-t*a, dy=p.y-y-t*b
  return {dx,dy,d:Math.hypot(dx,dy)+t*taper,inset:t*taper}
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function legal(g,p){
  return p.x>=0 && p.x<=T.width && p.y>=T.top && p.y<T.drain-95 &&
    !(p.x<121 && p.y<151) &&
    distance(p,g.ball)>=T.ballClearance &&
    g.targets.every(q=>distance(p,q)>=T.separation) &&
    exclusions.every(r=>nearest(p,r).d>=r[4]+T.target+T.clearance)
}
function spawn(g,band){
  for(let i=0;i<60;i++){
    const p={x:50+Math.random()*(T.width-100),y:90+(band==null?Math.random():(band+Math.random())/3)*(T.drain-200)}
    if(legal(g,p))return p
  }
  for(let y=90;y<T.drain-95;y+=30)for(let x=51;x<T.width-45;x+=30){
    if(legal(g,{x,y}))return {x,y}
  }
  throw Error('No legal spawn')
}
function bindFlippers(g){
  g.flippers=new Map()
  for(const r of rails)if(r[5]==='flipper')g.flippers.set(r,{body:r,elapsed:null,fraction:0,speed:0,pointer:null,start:0})
}
export function create(cap=1){
  const g={cap,charges:cap,meter:0,score:0,time:0,bank:0,
    ball:startBall(),lives:T.lives,targets:[],aim:null,state:'ready'}
  bindFlippers(g)
  for(let i=0;i<3;i++)g.targets.push(spawn(g,i))
  return g
}
export function shot(x,y){
  const d=Math.hypot(x,y)
  if(d<=T.dead)return null
  const power=Math.min(1,(d-T.dead)/(T.pull-T.dead))
  const k=(T.minShot+(T.maxShot-T.minShot)*power)/d
  return {vx:x*k,vy:y*k}
}
export function release(g){
  const v=g.aim
  g.aim=null
  if(!v||!g.charges||g.state==='over'||g.paused)return false
  Object.assign(g.ball,v)
  g.charges--
  g.state='live'
  return true
}
// The speed limit keeps travel below one ball radius per step, even at rail tips.
export function move(b,flippers,emit){
  b.vy+=T.gravity*T.weight*T.step
  const k=Math.min(1,T.maxSpeed/Math.hypot(b.vx,b.vy))
  b.vx*=k;b.vy*=k
  b.x+=b.vx*T.step;b.y+=b.vy*T.step
  let impact=0,boost
  for(let i=0;i<rails.length;i++){
    const base=rails[i]
    const f=flippers?.get(base),r=f?.body??base
    const {dx,dy,d,inset}=nearest(b,r), depth=T.radius+r[4]-d
    if(depth<=0)continue
    const norm=d-inset
    const x=norm?dx/norm:0,y=norm?dy/norm:-1
    // Reflect relative to the moving contact point, including the rotating tip.
    const omega=f?.speed??0
    const v=(b.vx+omega*(b.y-r[1]))*x+(b.vy-omega*(b.x-r[0]))*y
    b.x+=depth*x;b.y+=depth*y
    if(v<0){
      const material=materials[r[5]]?.bounce??T.rebound
      const obstacle=i>=3&&i<rails.length-2
      const bounce=obstacle?material*(r[6]??1)*T.bounciness:material
      b.vx-=(1+bounce)*v*x;b.vy-=(1+bounce)*v*y
      if(emit&&materials[r[5]]?.boost&&-v>15){
        boost={rail:r,x:b.x-T.radius*x,y:b.y-T.radius*y}
      }
      impact=Math.max(impact,-v)
    }
  }
  if(impact){
    const limit=Math.min(1,T.maxSpeed/Math.hypot(b.vx,b.vy))
    b.vx*=limit;b.vy*=limit
  }
  if(boost)emit('boost',{...boost,vx:b.vx,vy:b.vy})
  return impact
}
export function guide({vx,vy}){
  const speed=Math.hypot(vx,vy)
  const length=T.guideMin+(T.guideMax-T.guideMin)*Math.max(0,Math.min(1,(speed-T.minShot)/(T.maxShot-T.minShot)))
  return {dx:length*vx/speed,dy:length*vy/speed}
}
export function advance(g,dt,emit=()=>{}){
  if(g.paused||g.state==='over')return
  if(g.state==='ready'){if(dt>0)swing(g,dt);return}
  g.bank+=dt
  while(g.bank>=T.step-1e-10){
    g.bank=Math.max(0,g.bank-T.step)
    g.time+=T.step
    if(g.charges<g.cap && (g.meter+=T.step)>=T.recharge-1e-10){
      g.meter=0;g.charges++;emit('ready',g.ball)
    }
    swing(g,T.step)
    const hit=move(g.ball,g.flippers,emit)
    if(hit>65)emit('bounce',g.ball,hit)
    if(g.ball.y-T.radius>=T.height){
      g.aim=null
      if(--g.lives===0){
        g.state='over'
        emit('over',g.ball)
      }else{
        g.state='ready'
        g.ball=startBall()
        g.bank=g.meter=0
        g.charges=g.cap
        for(const p of [...g.targets]){
          if(distance(p,g.ball)>=T.ballClearance)continue
          g.targets.splice(g.targets.indexOf(p),1)
          g.targets.push(spawn(g))
        }
        emit('life',g.ball)
      }
      return
    }
    for(const p of g.targets.slice()){
      if(distance(p,g.ball)>T.radius+T.target)continue
      g.score+=T.points
      g.targets.splice(g.targets.indexOf(p),1)
      g.targets.push(spawn(g))
      emit('score',p)
    }
    emit('step',g.ball)
  }
}
