// Each voice is [name, start seconds, duration, pitch ratio, gain].
const voices={
  launch:['Launch',['Striker',0,.48,1,.59],['Air cannon',1,.60,1,.66],['Coil',2,.4,1,.52]],
  bounce:['Bounce',['Tack',4,.14,1,.53],['Wood',3,.14,1,.66],['Rubber',5,.18,1,.58]],
  score:['Target',['Click',.6,.075,1.65,.36,'effects'],['Spark',6,.62,1,.45],['Bubble',7,.185,1,.54]],
  blocked:['On cooldown',['Latch',.6,.14,.94,.44],['Click',.6,.075,1.65,.36],['Snap',.6,.17,.78,.55]],
  ready:['Recharged',['Detent',9.6,.21,1,.54,'arcade'],['Ratchet',9,.29,1,.42,'arcade'],['Magnet',9.3,.29,1,.23,'arcade']],
  life:['Life lost',['Clunk',.6,.2,.49,.68],['Drop',1.6,.46,1.26,.62],['Hollow',0,.46,.64,.56]],
  over:['Game over',['Rumble',1.6,1.12,.63,.59],['Shutdown',1.6,1.6,.95,.66],['Fall',0,.6,.48,.72]]
}
const $=s=>document.querySelector(s)
const key='kick.audio.v4'
let ctx,master,loading,preview,lastHit=-1
const buffers={}
const prefs={volume:70,muted:false,musicVolume:28,track:1}
try{
  const saved=localStorage.getItem(key)
  if(saved)Object.assign(prefs,JSON.parse(saved))
  else{
    const old=JSON.parse(localStorage.getItem('kick.audio.v3')||'{}')
    prefs.musicVolume=old.musicVolume??28
  }
}catch{}
const banks=['arcade','effects'].map(async name=>{
  try{
    const response=await fetch('./'+name+'.wav')
    if(response.ok)return [name,await response.arrayBuffer()]
  }catch{}
  return [name,null]
})
function save(){
  try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}
  if(master)master.gain.setTargetAtTime(prefs.muted?0:prefs.volume/100,ctx.currentTime,.008)
}
export function unlock(){
  try{
    if(!ctx){
      const Context=window.AudioContext||window.webkitAudioContext
      ctx=new Context({latencyHint:'interactive'})
      master=ctx.createGain()
      master.gain.value=prefs.muted?0:prefs.volume/100
      const limiter=ctx.createDynamicsCompressor()
      limiter.threshold.value=-8
      limiter.ratio.value=6
      master.connect(limiter).connect(ctx.destination)
      loading=Promise.all(banks.map(async entry=>{
        const [name,bytes]=await entry
        try{buffers[name]=await ctx.decodeAudioData(bytes)}
        catch{note('Effects unavailable. Reload to try again.')}
      }))
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch{$('#audioNote').textContent='Audio unavailable on this browser.'}
}
export function play(type,strength=1,test=false){
  const voice=voices[type][prefs[type]??1]
  if(!Array.isArray(voice))return
  const [,offset,length,rate,level,bank]=voice
  const buffer=buffers[bank??(['launch','bounce','score'].includes(type)?'arcade':'effects')]
  if(!buffer||prefs.muted||!prefs.volume)return
  const now=ctx.currentTime
  if(!test&&type==='bounce'){
    if(now-lastHit<.048)return
    lastHit=now
  }
  const source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=buffer
  const pitch=rate*(type==='bounce'&&!test ? .94+Math.random()*.12:1)
  source.playbackRate.value=pitch
  const end=now+length/pitch
  gain.gain.setValueAtTime(level*strength,now)
  gain.gain.setValueAtTime(level*strength,end-Math.min(.045,length/pitch*.35))
  gain.gain.linearRampToValueAtTime(0,end)
  source.connect(gain).connect(master)
  if(test){
    preview?.stop()
    preview=source
  }
  source.start(now,offset,length)
}
const volume=$('#volume'),enabled=$('#enabled')
function sync(){
  volume.value=prefs.volume
  enabled.checked=!prefs.muted
  $('#amount').textContent=prefs.volume+'%'
  for(const b of document.querySelectorAll('#sounds button')){
    b.disabled=prefs.muted||!prefs.volume||prefs[b.dataset.event]===0
  }
  save()
}
async function hear(type){
  unlock()
  await loading
  if(!$('#audioMenu').hidden)play(type,1,true)
}
for(const [type,[label,...choices]] of Object.entries(voices)){
  const row=document.createElement('div')
  row.className='effect'
  const name=document.createElement('label'),select=document.createElement('select'),button=document.createElement('button')
  name.textContent=label;name.htmlFor=select.id='fx-'+type
  choices.forEach(([title],i)=>select.add(new Option(title,i+1)))
  select.add(new Option('Off',0))
  select.value=prefs[type]??1
  button.dataset.event=type
  button.setAttribute('aria-label','Preview '+label)
  button.textContent='▶'
  button.onclick=()=>hear(type)
  select.onchange=()=>{
    preview?.stop()
    prefs[type]=Number(select.value)
    sync()
    if(prefs[type])hear(type)
  }
  row.append(name,select,button)
  $('#sounds').append(row)
}
volume.oninput=()=>{prefs.volume=Number(volume.value);sync()}
volume.onchange=()=>hear('launch')
enabled.onchange=()=>{prefs.muted=!enabled.checked;sync();if(enabled.checked)hear('ready')}
sync()
export function soundMenu(open){
  $('#pauseMenu').hidden=open
  $('#audioMenu').hidden=!open
  if(open){
    showMusic(false)
    unlock()
  }else{
    music(false)
    preview?.stop()
  }
  $(open?'#back':'#openAudio').focus({preventScroll:true})
}
$('#openAudio').onclick=()=>soundMenu(true)
$('#back').onclick=()=>soundMenu(false)

const tracks=[
  ['Music off',''],
  ['Afterburn','Minimal techno'],
  ['Night Shift','Downtempo breaks'],
  ['Neon Circuit','Arcade synthwave']
]
const musicVolume=$('#musicVolume')
let current=null,position=0,wanted=false,request=0
const cache=new Map()
function syncMusic(){
  musicVolume.value=prefs.musicVolume
  $('#musicAmount').textContent=prefs.musicVolume+'%'
  for(const [i,b] of [...$('#tracks').children].entries())b.setAttribute('aria-pressed',String(i===prefs.track))
  if(current)current.gain.gain.setTargetAtTime(prefs.musicVolume/100,ctx.currentTime,.02)
}
function note(message){
  $('#audioNote').textContent=message
}
export async function music(on){
  if(!on||!prefs.track){
    wanted=false
    request++
    if(current){
      const {source,gain,start}=current
      position=(ctx.currentTime-start)%source.buffer.duration
      gain.gain.setTargetAtTime(0,ctx.currentTime,.012)
      source.stop(ctx.currentTime+.08)
      current=null
    }
    return
  }
  if(wanted||document.hidden)return
  unlock()
  if(!ctx)return
  wanted=true
  const id=++request,index=prefs.track
  try{
    if(!cache.has(index)){
      cache.set(index,fetch('./track'+index+'.mp3').then(r=>{
        if(!r.ok)throw Error()
        return r.arrayBuffer()
      }).then(bytes=>ctx.decodeAudioData(bytes)))
    }
    const buffer=await cache.get(index)
    if(id!==request)return
    const source=ctx.createBufferSource(),gain=ctx.createGain()
    source.buffer=buffer
    source.loop=true
    gain.gain.value=0
    gain.gain.linearRampToValueAtTime(prefs.musicVolume/100,ctx.currentTime+.1)
    source.connect(gain).connect(ctx.destination)
    current={source,gain,start:ctx.currentTime-position}
    source.start(0,position)
  }catch{
    cache.delete(index)
    if(id===request){wanted=false;note('Music unavailable. Tap the track to retry.')}
  }
}
tracks.forEach(([title,style],i)=>{
  const button=document.createElement('button')
  button.textContent=title
  if(style){
    const detail=document.createElement('small')
    detail.textContent=style
    button.append(detail)
  }
  button.onclick=()=>{
    music(false)
    position=0
    prefs.track=i
    save();syncMusic()
    note(i?'Selected for gameplay.':'Music is off.')
    if(i)music(true)
  }
  $('#tracks').append(button)
})
musicVolume.oninput=()=>{
  prefs.musicVolume=musicVolume.valueAsNumber
  syncMusic();save()
  music(true)
}
function showMusic(show){
  $('#musicPanel').hidden=!show
  $('#fxPanel').hidden=show
  $('#showMusic').setAttribute('aria-pressed',String(show))
  $('#showFx').setAttribute('aria-pressed',String(!show))
  note(show?'Select a track to hear it and use it in game.':'Choose a sound or tap play to preview.')
  if(show)preview?.stop()
  music(show)
}
$('#showMusic').onclick=()=>showMusic(true)
$('#showFx').onclick=()=>showMusic(false)
syncMusic()
