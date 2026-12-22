const $=s=>document.querySelector(s);
const narrow=matchMedia('(max-width:812px)'),portrait=matchMedia('(max-aspect-ratio: 9/10)');
const make=(parent,name,cls,text='')=>{const el=document.createElement(name);el.className=cls;el.textContent=text;parent.append(el);return el};
// the hero is a whole number of square rows tall, so its grid runs straight on into the projects grid
const probe=make(document.body,'div','probe');probe.style.cssText='position:absolute;top:0;width:0;height:100vh;height:100svh;visibility:hidden';
function sizeHero(){
 const hero=$('.hero'),n=narrow.matches?3:6,g=parseFloat(getComputedStyle(hero).columnGap);
 // the menu sits in a strip above the grid; the first line of squares starts below it
 const t=parseFloat(getComputedStyle($('.hero .grid')).paddingTop);
 const w=(hero.clientWidth-2*g-(n-1)*g)/n,rows=Math.max(3,Math.floor((probe.offsetHeight-t)/(w+g)));
 hero.style.height=(t+rows*(w+g))+'px';hero.style.setProperty('--cell',(w+g)+'px');
}
function grids(){
 sizeHero();
 document.querySelectorAll('.grid').forEach(grid=>{
  grid.replaceChildren();
  const n=narrow.matches?3:6;
  for(let i=1;i<=n;i++)make(grid,'i','v').style.gridColumn=i;
  // square cells: each row is as tall as a column is wide
  const g=parseFloat(getComputedStyle(grid).columnGap),w=(grid.clientWidth-2*g-(n-1)*g)/n;
  const rows=Math.round((grid.clientHeight-g)/(w+g));
  grid.style.gridTemplateRows='repeat('+rows+','+w+'px)';grid.style.overflow='hidden';
  for(let i=1;i<=rows;i++)make(grid,'i','h').style.gridRow=i;
 });
}
let squareTimer;
narrow.addEventListener('change',grids);grids();
const page=$('#page'),article=$('article'),light=$('#light'),image=$('#light img');
function show(title,kind,note,photos=[]){
 article.replaceChildren();
 make(article,'h2','',title);make(article,'div','small',kind);make(article,'p','',note);
 for(const [file,caption] of photos){
  const f=make(article,'figure',''),btn=make(f,'button','');
  const im=make(btn,'img','');im.src=file;im.alt=caption;
  make(f,'figcaption','',caption);
  btn.onclick=()=>{image.src=file;image.alt=caption;image.classList.remove('zoomed');light.showModal();light.scrollTo(0,0)}
 }
 page.showModal();page.scrollTop=0
}
image.onclick=()=>{image.classList.toggle('zoomed');light.scrollTo((light.scrollWidth-light.clientWidth)/2,(light.scrollHeight-light.clientHeight)/2)};
document.querySelectorAll('.dialogclose').forEach(b=>b.onclick=()=>b.parentElement.close());
$('#contactBtn').onclick=()=>show('Contact','Contact','Contact details will be added here.');
// About goes back to the top, where the intro describes the site
$('#aboutBtn').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});

projects.forEach((p,i)=>{
 const item=make($('#items'),'button','project');
 const picture=make(item,'span','pic'),img=make(picture,'img','');img.src=p.cover;img.alt='';
 item.setAttribute('aria-label',p.title);
 if(p.tag!==false){const cap=make(item,'span','caption');make(cap,'span','',p.title);make(cap,'span','',String(i+1).padStart(2,'0')+' +')}
 item.onclick=()=>show(p.title,p.type,p.description,p.photos);
 // note:true puts the title and description in the free column beside the picture
 if(p.note){const note=make($('#items'),'div','note');note.dataset.for=i;make(note,'b','',String(i+1).padStart(2,'0')+' '+p.title);make(note,'span','small',p.type);make(note,'p','',p.description);
  if(p.specs){const dl=make(note,'dl','');for(const [k,v] of p.specs){make(dl,'dt','',k);make(dl,'dd','',v)}}}
});
// projects sit on the square grid: each takes a 2 x 2 block of cells, one row lower than the last,
// stepping across the columns; the section grows to fit them
function placeProjects(){
 const work=$('#work'),n=narrow.matches?3:6,g=parseFloat(getComputedStyle(work).columnGap);
 const w=(work.clientWidth-2*g-(n-1)*g)/n,cols=narrow.matches?[1,2]:[1,4,2,5,3];
 const step=narrow.matches?3:2; // one empty row between projects
 let last=1;
 document.querySelectorAll('.project').forEach((el,i)=>{
  const row=2+i*step,col=cols[i%cols.length];
  el.style.gridArea=row+' / '+col+' / span 2 / span 2';last=row+1;
  const note=document.querySelector('.note[data-for="'+i+'"]');
  if(note)note.style.gridArea=row+' / '+(col===1?3:col-1)+' / span 2 / span 1';
 });
 const rows=last+1;
 work.style.gridTemplateRows='repeat('+rows+','+w+'px)';
 work.style.height=(rows*(w+g))+'px';
 grids();
}
narrow.addEventListener('change',placeProjects);addEventListener('resize',()=>{clearTimeout(squareTimer);squareTimer=setTimeout(placeProjects,120)});placeProjects();
// the cover: the field and the statement only; one click brings in the menu and the intro (a link to a section skips the cover)
// the way in is drawn frame by frame in script: Safari drops CSS animation entirely when Reduce Motion is on
const curve=(x1,y1,x2,y2)=>t=>{let lo=0,hi=1,s=t;for(let i=0;i<24;i++){const x=3*(1-s)*(1-s)*s*x1+3*(1-s)*s*s*x2+s*s*s;if(x<t)lo=s;else hi=s;s=(lo+hi)/2}return 3*(1-s)*(1-s)*s*y1+3*(1-s)*s*s*y2+s*s*s};
const easeOut=curve(.4,0,.2,1),easeName=curve(.65,0,.35,1),easePop=curve(.3,1.3,.6,1);
const span=(ms,a,b)=>Math.min(1,Math.max(0,(ms-a)/(b-a))),mix=(a,b,k)=>a+(b-a)*k;
function enter(play){
 const b=document.body;
 if(play!==true){b.classList.remove('cover');placeProjects();return}
 const h1=$('h1'),photo=$('.photo'),half=$('.half'),soft=$('.soft'),labels=$('.labels'),ui=[$('.hero header'),$('.hero .grid'),$('.intro')];
 const all=[h1,photo,half,soft,labels,...ui];
 const top0=parseFloat(getComputedStyle(h1).top);
 all.forEach(e=>e.style.transition='none');
 b.classList.remove('cover');placeProjects();
 const top1=parseFloat(getComputedStyle(h1).top),t0=performance.now();
 const draw=ms=>{
  const sink=easeOut(span(ms,0,1400));                      // connector recedes
  photo.style.transform=half.style.transform='scale('+mix(1,.9,sink)+')';
  half.style.opacity=easeOut(span(ms,0,490));               // halfway blur first
  soft.style.opacity=easeOut(span(ms,350,1400));            // then the full blur
  const fade=easeOut(span(ms,0,1000));                      // pin labels go with it
  labels.style.opacity=1-fade;labels.style.transform='scale('+mix(1,.9,fade)+')';
  const k=span(ms,350,1250);                                // interface comes forward
  ui.forEach(e=>{e.style.opacity=Math.min(1,k*1.6);e.style.transform='scale('+mix(.94,1,easePop(k))+')'});
  h1.style.top=mix(top0,top1,easeName(span(ms,100,1300)))+'px'; // the name rises
 };
 draw(0);
 const frame=now=>{const ms=now-t0;draw(ms);if(ms<1450)requestAnimationFrame(frame);else all.forEach(e=>{e.style.transform=e.style.opacity=e.style.top='';requestAnimationFrame(()=>e.style.transition='')})};
 requestAnimationFrame(frame);
}
$('#enter').onclick=()=>enter(true);
if(location.hash&&location.hash!=='#home')enter();
// the menu turns black on paper once the field has scrolled away
new IntersectionObserver(([e])=>document.body.classList.toggle('past',!e.isIntersecting),{rootMargin:'-60px 0px 0px 0px'}).observe($('.hero'));
// ?debug: measures the way in on the device itself and prints it on screen
if(/debug/.test(location.search)){
 const box=make(document.body,'pre','debug');box.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:99;margin:0;padding:8px;background:#000c;color:#0f0;font:10px/1.35 monospace;white-space:pre-wrap;pointer-events:none';
 const st=(s,p)=>{const e=$(s);return e?getComputedStyle(e)[p]:'-'};
 box.textContent=navigator.userAgent+'\nreduce-motion: '+matchMedia('(prefers-reduced-motion: reduce)').matches+'\nhash: '+location.hash+'\ntap the cover';
 $('#enter').addEventListener('click',()=>{const t0=performance.now(),rows=['ms  class      anims half  soft  menu  h1'];
  const tick=()=>{const t=Math.round(performance.now()-t0);
   rows.push([String(t).padStart(4),(document.body.className||'-').padEnd(10),String(document.getAnimations?document.getAnimations().length:'n/a').padStart(5),(+st('.half','opacity')).toFixed(2),(+st('.soft','opacity')).toFixed(2),(+st('header','opacity')).toFixed(2),st('h1','top')].join(' '));
   box.textContent=navigator.userAgent+'\nreduce-motion: '+matchMedia('(prefers-reduced-motion: reduce)').matches+'\n'+rows.join('\n');
   if(t<1700)setTimeout(tick,150)};
  tick()});
}
// decode every photo ahead of time, so the first frame after the cover lifts is not spent unpacking images
addEventListener('load',()=>document.querySelectorAll('img').forEach(i=>i.decode&&i.decode().catch(()=>{})));
