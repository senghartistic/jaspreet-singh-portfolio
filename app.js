const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const paths={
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
const hero=$('#hero'),modal=$('dialog'),player=$('dialog video'),seek=$('input'),visible=new Set()
function source(c){return '<source src="media/'+c.id+'.mp4" type="video/mp4"><source src="media/'+c.id+'.webm" type="video/webm">'}
function play(v){v.play().catch(()=>{})}
function sync(v){if(!document.hidden&&!modal.open&&visible.has(v))play(v);else v.pause()}
const observer=new IntersectionObserver(entries=>entries.forEach(({target:v,isIntersecting:on})=>{
 if(!v.isConnected)return
 if(on){
 visible.add(v)
 if(!v.firstChild){v.innerHTML=source(v.clip);v.preload='auto';v.load()}
 }else {visible.delete(v);if(v!==hero&&v.firstChild){v.replaceChildren();v.load()}}
 sync(v)
}))
observer.observe(hero)
document.addEventListener('visibilitychange',()=>visible.forEach(sync))
function updateSound(v,btn){
 btn.innerHTML=icon(v.muted?'mute':'sound')+(v===hero?(v.muted?'Sound Off':'Sound On'):'')
 btn.setAttribute('aria-label',v.muted?'Turn sound on':'Mute sound')
}
for(const [v,btn] of [[hero,$('.sound')],[player,$('dialog .sound')]]){
 btn.onclick=()=>{v.muted=!v.muted;play(v);updateSound(v,btn)}
 updateSound(v,btn)
}
function cinema(c,full=false){
 modal.showModal();lenis.stop();visible.forEach(sync)
 modal.setAttribute('aria-label',c.title)
 player.innerHTML=source(c);player.poster='media/'+c.id+'.jpg';player.muted=false;player.load()
 updateSound(player,$('dialog .sound'));play(player)
 if(full)fullscreen()
}
function fullscreen(){
 if(document.fullscreenElement)document.exitFullscreen()
 else if($("#cinema").requestFullscreen)$('#cinema').requestFullscreen().catch(()=>{})
 else player.webkitEnterFullscreen?.()
}
$('#open').onclick=()=>cinema(catalog.find(c=>c.id===48))
$('.expand').onclick=()=>cinema(catalog.find(c=>c.id===48),true)
$('dialog .expand').onclick=fullscreen
$('#close').onclick=()=>modal.close()
modal.onclose=()=>{
 if(document.fullscreenElement)document.exitFullscreen()
 player.pause();player.replaceChildren();player.load();lenis.start();visible.forEach(sync)
}
$('.pause').onclick=player.onclick=()=>player.paused?play(player):player.pause()
$('.pause').innerHTML=icon('play')
player.onplay=()=>$('.pause').innerHTML=icon('pause')
player.onpause=()=>$('.pause').innerHTML=icon('play')
player.ontimeupdate=()=>seek.value=player.currentTime/player.duration*1000||0
seek.oninput=()=>{if(player.duration)player.currentTime=seek.value*player.duration/1000}
document.onkeydown=e=>{if(modal.open&&e.key==='Escape')modal.close()}
const selectedIds=[28,38,32,29,39,31,43,12,33,44,35,41,45,40,34,46,42,47]
const selected=selectedIds.map(id=>catalog.find(c=>c.id===id))
const remaining=catalog.filter(c=>c.id!==48&&!selectedIds.includes(c.id))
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
 button.className='tile';button.setAttribute('aria-label','Watch '+c.title)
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
if(!reduce){
 gsap.from('h1 > *',{clipPath:'inset(-20% -20% 120% -20%)',y:20,duration:.87,stagger:.09,ease:'power3.out',clearProps:'clipPath,transform'})
 gsap.from('.intro p,.intro .actions',{opacity:0,y:14,delay:.16,stagger:.07,duration:.6})
 gsap.from('.stage',{y:20,duration:.92,ease:'power3.out'})
 all('h2, .panel, .portrait, ul').forEach(el=>gsap.from(el,{scrollTrigger:{trigger:el,start:'top 98%',once:true},opacity:0,duration:.62}))
 gsap.fromTo('.portrait',{y:27},{y:-27,scrollTrigger:{trigger:'#profile',start:'top bottom',end:'bottom top',scrub:1}})
}
const cursor=$('#cursor')
addEventListener('pointermove',e=>{
 cursor.style.left=e.clientX+'px';cursor.style.top=e.clientY+'px'
 cursor.textContent=e.target.id==='open'?'SOUND':'VIEW'
})
document.fonts.ready.then(()=>ScrollTrigger.refresh())

