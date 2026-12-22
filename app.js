const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const paths={
film:'M2 5h20v14H2z M7 5v14M17 5v14M2 10h5M2 14h5M17 10h5M17 14h5',
video:'M3 6h12v12H3z M15 10l6-3v10l-6-3Z',
wave:'M2 11v2M6 7v10M10 3v18M14 9v6M18 5v14M22 11v2',
prev:'M6 5v14M19 5 9 12l10 7Z',next:'M18 5v14M5 5l10 7-10 7Z',
 arrow:'M5 19 19 5M6 5H19V18',left:'M19 12H5M12 5 5 12 12 19',right:'M5 12H19M12 5 19 12 12 19',down:'M12 3V21M5 14 12 21 19 14',
 case:'M8 7V4Q8 3 9 3H15Q16 3 16 4V7M2 12Q12 16 22 12M12 13V16M4 7H20Q22 7 22 9V19Q22 21 20 21H4Q2 21 2 19V9Q2 7 4 7Z',
 pin:'M12 22Q4 14 4 10A8 8 0 1 1 20 10Q20 15 12 22ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',
 play:'M6 3 21 12 6 21Z',pause:'M7 5V19M17 5V19',menu:'M2 8H22M2 16H22',
 mute:'M3 9H7L12 4V20L7 15H3ZM16 10 21 15M16 15 21 10',sound:'M3 9H7L12 4V20L7 15H3ZM16 8Q20 12 16 16M19 4Q26 12 19 20',
 expand:'M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14',copy:'M9 9H21V21H9ZM15 6V3H3V15H6'}
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path '+(k==='play'?'fill="currentColor" ':'')+'d="'+paths[k]+'"/></svg>'}
all('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon))
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
gsap.registerPlugin(ScrollTrigger)
const lenis=new Lenis({smoothWheel:!reduce,lerp:.115})
lenis.on('scroll',ScrollTrigger.update)
gsap.ticker.add(time=>lenis.raf(time*1000))
const links=$('#links'),menu=$('#menu')
menu.onclick=()=>menu.setAttribute('aria-expanded',links.classList.toggle('show'))
all('a[href^="#"]').forEach(a=>a.onclick=e=>{
 e.preventDefault()
 links.classList.remove('show');menu.setAttribute('aria-expanded',false)
 lenis.scrollTo($(a.hash),{immediate:reduce,onComplete:()=>history.replaceState(null,'',a.hash)})
})
function mark(){
 const a=['work','profile','archive','contact'].map(id=>$('#links a[href="#'+id+'"]')).filter(a=>$(a.hash).getBoundingClientRect().top<innerHeight*.48).pop()
 all('#links a').forEach(l=>l.classList.toggle('active',l===a))
}
addEventListener('scroll',mark);mark()
const modal=$('dialog'),player=$('dialog video'),seek=$('dialog input'),visible=new Set()
function source(c){return '<source src="media/'+c.id+'.mp4" type="video/mp4"><source src="media/'+c.id+'.webm" type="video/webm">'}
function play(v){v.play().catch(()=>{})}
function sync(v){if(!document.hidden&&!modal.open&&visible.has(v))play(v);else v.pause()}
const observer=new IntersectionObserver(entries=>entries.forEach(({target:v,isIntersecting:on})=>{
 if(!v.isConnected)return
 if(on){
 visible.add(v)
 if(!v.firstChild){v.innerHTML=source(v.clip);v.preload='auto';v.load()}
 }else {visible.delete(v);if(v.firstChild){v.replaceChildren();v.load()}}
 sync(v)
}))
const deck=$('.deck'),stack=$('.stack'),lane=$('.sequence'),ruler=$('.ruler'),line=$('.needle'),clock=$('#time')
let displayTime=0
let active=0,paused=false,sound=false,inView=true,drag=null,swipe=null,swiped=false,total=0
const cards=[],videos=[],clips=[]
const colors=[
 ['rgb(153 123 251)','rgb(220 206 255)','rgb(116 80 208)'],
 ['rgb(103 177 247)','rgb(191 225 255)','rgb(54 122 209)'],
 ['rgb(242 142 196)','rgb(252 211 232)','rgb(183 73 139)'],
 ['rgb(159 141 245)','rgb(219 213 253)','rgb(111 87 193)'],
 ['rgb(94 185 213)','rgb(183 228 240)','rgb(43 129 159)']]
sequence.forEach((c,i)=>{
 c.start=total
 total+=c.duration
 const card=document.createElement('button')
 card.className='card'
 card.innerHTML='<video muted playsinline autoplay loop preload="auto" poster="media/'+c.id+'.jpg">'+source(c)+'</video>'
 const v=card.firstChild
 v.muted=true
 card.onclick=()=>{if(swiped)return;if(active===i)cinema(c);else choose(i)}
 v.ontimeupdate=()=>{if(i===active&&drag===null)progress()}
 v.onended=()=>{if(i===active&&!paused&&inView&&!modal.open)choose(active+1,0,true,true)}
 cards.push(card);videos.push(v);stack.append(card)
 const clip=document.createElement('button')
 clip.className='clip';clip.style.flexGrow=c.duration
 clip.setAttribute('aria-label',c.title);clip.title=c.title
 const [tint,wave,peak]=colors[i]
 for(const [name,color] of Object.entries({tint,wave,peak}))clip.style.setProperty('--'+name,color)
 const points=c.peaks.map((v,k)=>k+','+(50-.5*v)).join(' ')+' '+c.peaks.map((v,k)=>k+','+(50+.5*v)).reverse().join(' ')
 clip.innerHTML='<div class="frames" style="background-image:url(media/'+c.id+'-strip.jpg)"></div><div class="audio"><svg viewBox="0 0 259 100" preserveAspectRatio="none"><polygon points="'+points+'"/></svg></div>'
 clip.onclick=e=>{if(!e.detail)choose(i)}
 $('.clips').append(clip);clips.push(clip)
})
const pad=n=>String(Math.floor(n)).padStart(2,'0')
const time=t=>pad(t/60)+':'+pad(t%60)
ruler.setAttribute('aria-valuemax',Math.ceil(total))
function ticks(){
 const step=lane.clientWidth<500?60:lane.clientWidth<950?30:20
 ruler.replaceChildren()
 for(let p=0;p<total-12;p+=step){
 const tick=document.createElement('span')
 tick.textContent=time(p);tick.style.left=100*p/total+'%';ruler.append(tick)
 }
}
new ResizeObserver(ticks).observe(lane)
function progress(seconds=sequence[active].start+videos[active].currentTime){
 line.style.left=100*seconds/total+'%'
 clock.value=lane.clientWidth<500?time(seconds):'00:'+time(seconds)+':'+pad((seconds%1)*25)
 ruler.setAttribute('aria-valuenow',Math.floor(seconds))
 ruler.setAttribute('aria-valuetext',sequence[active].title+' '+time(seconds-sequence[active].start))
}
function animateLine(){
 if(inView&&!paused&&!modal.open&&drag===null)progress()
}
gsap.ticker.add(animateLine)
function syncDeck(){
 videos.forEach((v,i)=>{
 v.muted=!sound||i!==active
 if(inView&&!paused&&!document.hidden&&!modal.open&&drag===null)play(v);else v.pause()
 })
 $('#toggle').innerHTML=icon(paused?'play':'pause')
 $('#toggle').setAttribute('aria-label',paused?'Play':'Pause')
 $('.tools .sound').innerHTML=icon(sound?'sound':'mute')+(sound?'Sound On':'Sound Off')
 $('.tools .sound').setAttribute('aria-label',sound?'Mute':'Turn sound on')
}
function arrange(animate=true){
 cards.forEach((card,i)=>{
 const n=(i-active+7)%5-2,k=Math.abs(n)
 card.classList.toggle('front',n===0);videos[i].loop=n!==0
 card.setAttribute('aria-label',(n?'Select ':'Watch ')+sequence[i].title)
 clips[i].classList.toggle('active',!n)
 clips[i].setAttribute('aria-pressed',String(!n))
 card.style.zIndex=5-k
 const target={x:0,y:0,xPercent:-50+Math.sign(n)*[0,58,98][k],yPercent:-50+[0,2,6][k],rotateY:-n*11,rotateZ:n*7,scale:[1,.89,.77][k],z:-k*25,filter:'blur('+[0,.45,1.55][k]+'px) saturate('+[1,.91,.8][k]+')',opacity:[1,.96,.84][k]}
 gsap.killTweensOf(card)
 if(reduce||!animate)gsap.set(card,target)
 else{
 const {filter,...pose}=target;gsap.to(card,{...pose,duration:.88,ease:'power3.inOut'})
 gsap.fromTo(card,{filter:'blur(5px)'},{filter:target.filter,duration:.63,ease:'power2.out'})
 }
 })
}
function choose(i,t=0,resume=true,automatic=false){
 land()
 displayTime=0
 const previous=active
 active=(i+5)%5
 const v=videos[active]
 if(previous!==active)arrange()
 if(Number.isFinite(t))v.currentTime=Math.max(0,Math.min(sequence[active].duration-.04,t))
 paused=!resume;syncDeck();progress()
}
function scrub(seconds){
 const stamp=gsap.utils.clamp(0,total-.06,seconds)
 const i=sequence.findIndex(c=>stamp<c.start+c.duration)
 choose(i,stamp-sequence[i].start,!paused);progress(stamp)
}
const locate=e=>{
 const rect=lane.getBoundingClientRect()
 scrub((e.clientX-rect.left)/rect.width*total)
}
lane.onpointerdown=e=>{
 if(e.button!==0)return
 drag=e.pointerId;lane.setPointerCapture(drag);locate(e)
}
lane.onpointermove=e=>{if(e.pointerId===drag)locate(e)}
lane.onlostpointercapture=()=>{drag=null;syncDeck()}
ruler.onkeydown=e=>{
 const offsets={ArrowLeft:-2,ArrowRight:2,Home:-total,End:total}
 if(e.key in offsets){e.preventDefault();scrub(sequence[active].start+videos[active].currentTime+offsets[e.key])}
}
deck.onpointerdown=e=>{swiped=false;swipe=e.clientX}
deck.onpointerup=e=>{
 if(swipe!==null&&Math.abs(e.clientX-swipe)>38){swiped=true;choose(active+(e.clientX<swipe?1:-1));setTimeout(()=>swiped=false,300)}
 swipe=null
}
deck.onpointercancel=()=>swipe=null
$('#back').onclick=()=>choose(active-1)
$('#forward').onclick=()=>choose(active+1)
$('#toggle').onclick=()=>{paused=!paused;syncDeck()}
$('.tools .sound').onclick=()=>{sound=!sound;syncDeck()}
$('#watch').onclick=()=>cinema(sequence[active])
$('.tools .expand').onclick=()=>cinema(sequence[active],true)
function modalSound(){
 const b=$('dialog .sound')
 b.innerHTML=icon(player.muted?'mute':'sound')
 b.setAttribute('aria-label',player.muted?'Turn sound on':'Mute')
}
$('dialog .sound').onclick=()=>{player.muted=!player.muted;modalSound()}
document.addEventListener('visibilitychange',()=>{visible.forEach(sync);syncDeck()})
new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;syncDeck()}).observe(deck)
arrange(false);syncDeck()
function cinema(c,full=false){
 modal.showModal();lenis.stop();visible.forEach(sync);syncDeck()
 modal.setAttribute('aria-label',c.title)
 player.innerHTML=source(c);player.poster='media/'+c.id+'.jpg';player.muted=false;player.load()
 if(c===sequence[active])player.currentTime=videos[active].currentTime;modalSound();play(player)
 if(full)fullscreen()
}
function fullscreen(){
 if(document.fullscreenElement)document.exitFullscreen()
 else if($("#cinema").requestFullscreen)$('#cinema').requestFullscreen().catch(()=>{})
 else player.webkitEnterFullscreen?.()
}
$('dialog .expand').onclick=fullscreen
$('#close').onclick=()=>modal.close()
modal.onclose=()=>{
 if(document.fullscreenElement)document.exitFullscreen()
 if(modal.getAttribute("aria-label")===sequence[active].title)videos[active].currentTime=player.currentTime||0;player.pause();player.replaceChildren();player.load();lenis.start();visible.forEach(sync);syncDeck()
}
$('.pause').onclick=player.onclick=()=>player.paused?play(player):player.pause()
$('.pause').innerHTML=icon('play')
player.onplay=()=>$('.pause').innerHTML=icon('pause')
player.onpause=()=>$('.pause').innerHTML=icon('play')
player.ontimeupdate=()=>seek.value=player.currentTime/player.duration*1000||0
seek.oninput=()=>{if(player.duration)player.currentTime=seek.value*player.duration/1000}
document.onkeydown=e=>{if(modal.open&&e.key==='Escape')modal.close()}
const selectedIds=[28,38,31,29,39,43,12,33,44,41,45,40,34,46,47]
const selected=selectedIds.map(id=>catalog.find(c=>c.id===id))
const remaining=catalog.filter(c=>!sequence.some(clip=>clip.id===c.id)&&!selectedIds.includes(c.id))
const archive=remaining.filter(c=>!c.cat.includes(5))
const ai=remaining.filter(c=>c.cat.includes(5)).sort((a,b)=>Number([30,36].includes(b.id))-Number([30,36].includes(a.id)))
const galleryData={work:selected,archive,ai}
let filter=0
function populate(id){
 const holder=$('#'+id+' .gallery')
 holder.querySelectorAll('video').forEach(v=>{
 observer.unobserve(v);visible.delete(v);v.pause();v.replaceChildren();v.load()
 })
 holder.replaceChildren()
 const list=galleryData[id].filter(c=>id!=='archive'||!filter||c.cat.includes(filter))
 holder.style.gridTemplateColumns=''
 const count=Math.min(list.length,getComputedStyle(holder).gridTemplateColumns.split(' ').length)
 holder.style.gridTemplateColumns='repeat('+count+',minmax(0,1fr))'
 const columns=Array.from({length:count},()=>{
 const col=document.createElement('div');col.className='column';holder.append(col);return col
 })
 const heights=columns.map((_,i)=>i===1?.26:i===3?.13:0)
 for(const c of list){

 const button=document.createElement('button')
 button.className='tile';bindTilt(button);button.setAttribute('aria-label','Watch '+c.title)
 const v=document.createElement('video')
 v.clip=c;v.autoplay=v.loop=v.playsInline=v.defaultMuted=v.muted=true;v.preload='auto'
 v.poster='media/'+c.id+'.jpg';v.style.aspectRatio=c.ratio
 button.append(v);button.onclick=()=>cinema(c)
 const j=heights.indexOf(Math.min(...heights))
 const [w,h]=c.ratio.split('/').map(Number)
 heights[j]+=h/w+.09
 columns[j].append(button);observer.observe(v)
 }
}
;['All','Real Estate','Motion Graphics','Ad Creatives','Informational'].forEach((label,i)=>{
 const b=document.createElement('button')
 b.textContent=label;b.setAttribute('aria-pressed',i===0)
 b.onclick=()=>{
 filter=i
 all('#filters button').forEach(btn=>btn.setAttribute('aria-pressed',btn===b))
 populate('archive');lenis.resize();ScrollTrigger.refresh()
 }
 $('#filters').append(b)
})
Object.keys(galleryData).forEach(populate)
for(const query of ['(max-width:800px)','(max-width:1050px)']){
 matchMedia(query).addEventListener('change',()=>{Object.keys(galleryData).forEach(populate);ScrollTrigger.refresh()})
}
function bindTilt(button){
 if(reduce||!matchMedia('(pointer:fine)').matches)return
 button.onpointermove=e=>{
 const r=button.getBoundingClientRect()
 gsap.to(button,{transformPerspective:950,rotateY:((e.clientX-r.left)/r.width-.5)*9,rotateX:(.5-(e.clientY-r.top)/r.height)*7,y:-6,duration:.35,overwrite:true})
 }
 button.onpointerleave=()=>gsap.to(button,{rotateX:0,rotateY:0,y:0,duration:.6,overwrite:true})

}
document.addEventListener('timeupdate',e=>{
 const v=e.target
 if(v.clip&&v.duration)v.parentElement.style.setProperty('--played',100*v.currentTime/v.duration+'%')
},true)
if(!reduce){
 gsap.from('h1 > *',{clipPath:'inset(-10% -10% 125% -10%)',y:20,duration:.85,stagger:.08,ease:'power3.out',clearProps:'clipPath,transform'})
 gsap.from('.locator,.role,.intro .actions',{opacity:0,y:12,stagger:.09,duration:.5})
 gsap.from('.timeline',{opacity:0,y:20,duration:.65,ease:'power3.out'})
 gsap.from('.deck',{opacity:0,y:15,duration:.6})
 all('h2, .panel, .portrait, li').forEach(el=>gsap.from(el,{scrollTrigger:{trigger:el,start:'top 97%',once:true},opacity:0,y:18,duration:.6,clearProps:'opacity,transform'}))
 all('section h2').forEach(el=>{
  const text=el.innerHTML
  el.innerHTML='<span class="title-line">'+text+'</span>'
  gsap.from(el.firstChild,{scrollTrigger:{trigger:el,start:'top 96%',once:true},clipPath:'inset(-15% -5% 115% -5%)',rotate:2,duration:.8,ease:'power3.out',clearProps:'all'})
 })
 gsap.from('.clip',{y:8,opacity:.1,duration:.46,stagger:.06,clearProps:'opacity,transform'})
 gsap.from('.intro h1 b',{scale:0,rotation:80,duration:.55,delay:.52,ease:'back.out(2)'})
 gsap.fromTo('#profile .portrait',{rotateY:-5,transformPerspective:950},{rotateY:4,scrollTrigger:{trigger:'#profile',start:'top bottom',end:'bottom top',scrub:1}})
 gsap.to('.deck',{y:28,scrollTrigger:{trigger:'#home',start:'top top',end:'bottom top',scrub:1}})
 if(matchMedia('(pointer:fine)').matches){
 deck.onpointermove=e=>{
 const r=deck.getBoundingClientRect()
 gsap.to(stack,{rotateY:((e.clientX-r.left)/r.width-.5)*10,rotateX:(.5-(e.clientY-r.top)/r.height)*8,duration:.7,overwrite:'auto'})
 }
 deck.onpointerleave=()=>gsap.to(stack,{rotateX:0,rotateY:0,duration:.8,overwrite:'auto'})
 
 }
}
const cursor=$('#cursor')
addEventListener('pointermove',e=>{
 cursor.style.left=e.clientX+'px';cursor.style.top=e.clientY+'px'
 cursor.textContent=e.target.closest('.front')?'PLAY':'VIEW'
})
document.fonts.ready.then(()=>ScrollTrigger.refresh())
/* A low resolution light field behind the deck. Geometry follows pointer and scroll impulses. */
const canvas=$('#waves'),ctx=canvas.getContext('2d'),meterBars=all('.meters s')
let width=0,height=0,mx=.68,my=.48,px=mx,py=my,force=0,scrollSpeed=0,prevY=scrollY,elapsed=0,frameAt=-1
const mobile=matchMedia('(max-width:800px)')
const impulses=[]
function field(t){
 if(!width||!height)return
 ctx.clearRect(0,0,width,height)
 const mid=mobile.matches?.585:.53
 const gradient=ctx.createLinearGradient(0,0,width,0)
 gradient.addColorStop(0,'rgba(91,93,251,.31)')
 gradient.addColorStop(.27,'rgba(135,83,249,.055)')
 gradient.addColorStop(.46,'rgba(134,83,237,.82)')
 gradient.addColorStop(.69,'rgba(114,97,255,.96)')
 gradient.addColorStop(1,'rgba(78,179,255,.84)')
 ctx.globalCompositeOperation='lighter'
 ctx.strokeStyle=gradient;ctx.fillStyle=gradient
 const lines=mobile.matches?19:31
 for(let j=0;j<lines;j++){
  const k=j/(lines-1)-.5
  ctx.beginPath()
  for(let x=-3;x<=width+4;x+=5){
   const u=x/width
   const envelope=Math.exp(-Math.pow((u-px)*5,2))
   const swell=Math.sin(8.3*u+t*.59+k*1.75)*.07+Math.cos(14*u-t*.43+k*2.1)*.043
   const ripple=envelope*((py-.5)*.23+force*.041*Math.sin(u*29-t*6+k*5))
   const y=height*(mid+.108*Math.sin(u*6.8-1.4+t*.24)+swell+ripple+k*.095+scrollSpeed*.035*Math.cos(u*8+k))
   if(x===-3)ctx.moveTo(x,y);else ctx.lineTo(x,y)
   if(j%3===0&&x%35===2){ctx.globalAlpha=.34;ctx.fillRect(x,y,1.3,1.3)}
  }
  ctx.globalAlpha=.12+.24*(1-Math.abs(k*2))
  ctx.lineWidth=j%6?.72:1.2
  ctx.stroke()
 }
 ctx.globalAlpha=1
}
new ResizeObserver(()=>{
 const dpr=Math.min(1.5,devicePixelRatio)
 width=canvas.clientWidth;height=canvas.clientHeight
 canvas.width=width*dpr;canvas.height=height*dpr
 ctx.setTransform(dpr,0,0,dpr,0,0)
 field(elapsed)
}).observe(canvas)
function pulse(x,strength){
 impulses.push({x,at:elapsed,strength})
 if(impulses.length>6)impulses.shift()
}
let pulseAt=-1
if(!reduce){
 addEventListener('pointermove',e=>{
  const nx=e.clientX/innerWidth,ny=e.clientY/innerHeight
  const movement=Math.hypot(nx-mx,ny-my)
  mx=nx;my=ny
  force=Math.min(1.5,force+movement*2)
  if(inView&&elapsed-pulseAt>.16&&movement>.002){pulse(nx,Math.min(1,movement*22+.22));pulseAt=elapsed}
 },{passive:true})
 addEventListener('scroll',()=>{
  const step=scrollY-prevY;prevY=scrollY
  if(!inView)return
  force=Math.min(1.5,force+Math.abs(step)*.012)
  scrollSpeed=gsap.utils.clamp(-1,1,scrollSpeed+step*.008)
  if(elapsed-pulseAt>.17){pulse(.5,.85);pulseAt=elapsed}
 },{passive:true})
}
const offsets=cards.map(()=>Math.random()*Math.PI*2)
function waveTick(_,ms){
 if(!inView||modal.open||document.hidden)return
 const delta=Math.min(.05,ms*.001)
 const clip=sequence[active]
 const meter=paused||videos[active].paused?0:clip.peaks[Math.floor(videos[active].currentTime/clip.duration*clip.peaks.length)]||0
 if(reduce)return
 if(!paused)elapsed+=delta
 if(!paused&&drag===null&&!sound&&elapsed>2.15){
  displayTime+=Math.min(ms/1000,.25)
  if(displayTime>5.2){displayTime=0;choose(active+1,0,true,true)}
 }
 const easing=1-Math.exp(-delta*7)
 px+=(mx-px)*easing;py+=(my-py)*easing
 force*=Math.exp(-delta*3);scrollSpeed*=Math.exp(-delta*5)
 while(impulses.length&&elapsed-impulses[0].at>1.45)impulses.shift()
 if(paused)return
 if(elapsed-frameAt>.033){
  field(elapsed);frameAt=elapsed
  meterBars.forEach((bar,i)=>bar.style.transform='scaleY('+(.16+meter*.009*(.64+.36*Math.sin(elapsed*13+i*2)))+')')
 }
 cards.forEach((card,i)=>{
  const n=(i-active+7)%5-2,k=Math.abs(n)
  const loc=(mobile.matches?.5:.76)+n*(mobile.matches?.19:.096)
  let kick=0
  for(const wave of impulses){
   const age=elapsed-wave.at-Math.abs(wave.x-loc)*.67
   if(age>0)kick+=wave.strength*Math.sin(age*13)*Math.exp(-age*4.3)
  }
  const weight=k===0?.23:.8+k*.21
  const phase=elapsed*1.55+offsets[i]
  const x=(px-.5)*15*weight+Math.cos(phase*.85)*3*weight
  const y=(Math.sin(phase)*7+(py-.5)*18+kick*15+scrollSpeed*n*7)*weight
  const tilt=(Math.cos(phase*.94)*2.1+kick*3+scrollSpeed*n*1.6)*weight
  card.style.translate=x.toFixed(2)+'px '+y.toFixed(2)+'px'
  card.style.rotate=tilt.toFixed(2)+'deg'
 })
}
gsap.ticker.add(waveTick)
// Each path returns lateral and vertical displacement, roll, yaw, pitch and depth.
// Units follow the card width. All flightPaths resolve to the original fan pose.
const flightPaths={
 sail:({a})=>[1.4*a,-.6*a,45*a,30*a,0,0],
 waterfall:({a,b})=>[-a,1.6*a,25*b,0,65*a,-160*a],
 corkscrew:({b,c,q})=>[b,c*.6,360*q,40*b,0,-190*q],
 rebound:({a,b})=>[.15*b,-1.6*Math.abs(b),22*b,0,-35*a,55*a],
 slalom:({c,a})=>[1.25*c,0,42*c,40*a,0,0],
 pendulum:({b,a})=>[1.6*b,a,72*b,0,0,-100*a],
 hinge:({a,q})=>[-.7*a,0,0,176*q,0,120*a],
 somersault:({a,q})=>[0,-a,0,0,360*q,-140*a],
 propeller:({q,a})=>[0,0,-360*q,0,0,180*a],
 sweep:({a,b})=>[-1.9*a,.4*b,-76*a,0,0,-80*a],
 dive:({a,q})=>[0,1.7*a,0,-50*a,110*q,135*a],
 crest:({a,b})=>[.35*b,-1.8*a,32*a,25*b,-30*b,-250*a],
 helix:({a,c,d})=>[1.3*c,-a,22*d,200*c,0,140*d],
 boomerang:({a,b})=>[1.7*a,1.1*b,125*a,0,20*b,80*b],
 flutter:({c,d})=>[.45*d,c,32*c,74*d,0,0],
 cascade:({a,c})=>[-.6*a,-Math.abs(c),12*c,0,90*c,-180*a],
 orbit:({a,b})=>[1.7*b,-1.4*a,-85*b,0,0,150*a],
 fan:({a,q,n})=>[n*a,.25*a,n*47*q,n*32*a,0,0],
 blossom:({a,b,n})=>[n*b*.8,(Math.abs(n)-1)*a,50*b,n*40*a,0,130*a],
 ribbon:({b,c})=>[.8*c,1.1*b,0,100*b,65*c,-80*b],
 tunnel:({a,q})=>[0,0,30*a,0,0,-850*q+145*a],
 whip:({b,q})=>[-1.9*b,0,-120*q,64*b,0,75*b],
 lift:({a,c})=>[.7*a,1.2*a+.4*c,0,0,-90*a,150*c],
 spiral:({q,c,d})=>[-c,1.2*d,-270*q,0,35*c,-220*q],
 glide:({a,q})=>[1.9*a,.3*a,8*a,-80*q,0,-110*a],
 vault:({b,q})=>[0,-1.2*b,48*b,0,-275*q,90*b],
 accordion:({a,c,n})=>[n*.7*c,.2*a,0,n*50*c,30*a,-250*a],
 twist:({a,b,q})=>[.4*a,-.3*b,140*q,-220*q,55*b,0],
 tide:({b,c,n})=>[.45*b,1.35*Math.sin(n*.72)*b+.5*c,32*b,0,18*c,0],
 pinwheel:({a,q,n})=>[n*.65*a,n*.45*a,(n<0?-1:1)*250*q,35*a,0,90*a]
}
function nextFlight(){
 const names=Object.keys(flightPaths),key='js.hero.flights.v1'
 let queue=[],last
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(Array.isArray(saved?.queue)){
   queue=saved.queue.filter(k=>names.includes(k));last=saved.last
  }
 }catch{}
 if(!queue.length){
  queue=gsap.utils.shuffle(names)
  if(queue[0]===last)queue.push(queue.shift())
 }
 const name=queue.shift()
 try{localStorage.setItem(key,JSON.stringify({queue,last:name}))}catch{}
 return name
}
const flights=[]
function land(){flights.forEach(anim=>anim.cancel());flights.length=0}
function launch(){
 const path=flightPaths[nextFlight()]
 const corners=gsap.utils.shuffle([[-1,-1],[1,-1],[-1,1],[1,1]])
 const order=gsap.utils.shuffle([0,1,2,3])
 const rects=cards.map(card=>card.getBoundingClientRect())
 cards.forEach((card,i)=>{
  const [sx,sy]=corners[(i+3)%4],rect=rects[i],w=card.offsetWidth
  const x=(sx>0?innerWidth:0)-rect.left-rect.width/2+sx*w*.58
  const y=(sy>0?innerHeight:0)-rect.top-rect.height/2+sy*w*.81
  const n=(i+7)%5-2,pose=card.style.transform
  const keys=Array.from({length:61},(_,j)=>{
   const t=j/60,q=(1-t)**2,fade=(1-t)**1.5
   const wave=f=>Math.sin(Math.PI*t*f)*fade*1.55
   const [dx,dy,roll,yaw,pitch,z]=path({a:wave(1),b:wave(2),c:wave(3),d:wave(4),q,n})
   const scale=1-.49*q
   return {
    transform:'translate3d('+(x*q+sx*w*dx)+'px,'+(y*q+sy*w*dy)+'px,'+z+'px) '+pose+' rotateZ('+sx*(roll+18*q)+'deg) rotateY('+sx*yaw+'deg) rotateX('+sy*pitch+'deg) scale('+scale+')',
    filter:'blur('+(14*q+Math.abs(n)*.45*t)+'px) saturate('+(1-.1*Math.abs(n))+')',
    opacity:Math.min(1,t*5)*Number(card.style.opacity)
   }
  })
  const anim=card.animate(keys,{duration:1620+Math.random()*180,delay:i?order[i-1]*85:340,fill:'backwards'})
  flights.push(anim)
 })
}
if(!reduce)launch()
/* Reveal actual typeset text, keeping every line's space reserved. */
if(!reduce){
 const rows=all('.info dt,.info dd')
 const lines=rows.map(cell=>{
  const original=cell.innerText
  const parts=cell.innerHTML.split(/<br\s*\/?>/i)
  const line=document.createElement('span')
  line.className='typeLine';line.setAttribute('aria-hidden','true')
  const letters=[]
  parts.forEach((part,index)=>{
   if(index)line.append(document.createElement('br'))
   for(const letter of part){
    const glyph=document.createElement('span')
    glyph.className='glyph';glyph.textContent=letter;line.append(glyph);letters.push(glyph)
   }
  })
  cell.setAttribute('aria-label',original);cell.replaceChildren(line)
  return {letters,line,cell,original}
 })
 const typeSequence=gsap.timeline({paused:true})
 lines.forEach(({letters,line,cell,original},i)=>{
  const start=Math.floor(i/2)*.31+(i%2?.12:0)
  typeSequence.from(line,{y:8,opacity:0,duration:.22,ease:'power2.out'},start)
  let last=-1
  const state={count:0}
  typeSequence.to(state,{count:letters.length,ease:'none',duration:Math.min(.72,letters.length*.024),onUpdate(){
    const next=Math.ceil(state.count)-1
    if(next===last)return
    if(last>=0)letters[last].classList.remove('typing')
    for(let j=last+1;j<=next;j++)letters[j].classList.add('written')
    if(next>=0)letters[next].classList.add('typing')
    last=next
   },onComplete(){letters.forEach(l=>l.className='glyph written')}},start)
 })
 typeSequence.from('.wa',{y:12,opacity:0,scale:.96,duration:.4,clearProps:'transform,opacity'},1.58)
 const reveal=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){typeSequence.play();reveal.disconnect()}
 },{rootMargin:'0px 0px -8% 0px'})
 reveal.observe($('.info dl'))
 $('.wa').addEventListener('focus',()=>typeSequence.progress(1))
}
