const $=s=>document.querySelector(s);
const narrow=matchMedia('(max-width:812px)'),portrait=matchMedia('(max-aspect-ratio: 9/10)');
const make=(parent,name,cls,text='')=>{const el=document.createElement(name);el.className=cls;el.textContent=text;parent.append(el);return el};
function grids(){
 document.querySelectorAll('.grid').forEach(grid=>{
  grid.replaceChildren();
  const n=narrow.matches?3:6;
  for(let i=1;i<=n;i++)make(grid,'i','v').style.gridColumn=i;
  // square cells: each row is as tall as a column is wide; the last row runs off the bottom edge
  const g=parseFloat(getComputedStyle(grid).columnGap),w=(grid.clientWidth-2*g-(n-1)*g)/n;
  const rows=Math.ceil((grid.clientHeight-g)/(w+g));
  grid.style.gridTemplateRows='repeat('+rows+','+w+'px)';grid.style.overflow='hidden';
  for(let i=1;i<=rows;i++)make(grid,'i','h').style.gridRow=i;
 });
}
let squareTimer;
narrow.addEventListener('change',grids);addEventListener('resize',()=>{clearTimeout(squareTimer);squareTimer=setTimeout(grids,120)});grids();
function pins(on){$('#pins').checked=on}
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
$('#aboutBtn').onclick=()=>show('Hot Cold Ground','About','An archive of audio electronics. Each entry follows a part of the process, from connector geometry and circuit diagrams to the boards themselves.');
$('#count').textContent='('+projects.length+')';
projects.forEach((p,i)=>{
 const item=make($('#items'),'button','project');
 const picture=make(item,'span','pic'),img=make(picture,'img','');img.src=p.cover;img.alt='';
 const cap=make(item,'span','caption');make(cap,'span','',p.title);make(cap,'span','',String(i+1).padStart(2,'0')+' +');
 item.onclick=()=>show(p.title,p.type,p.description,p.photos);
});
if(projects.length>3){
 const rows=(narrow.matches?6:3)+Math.ceil((projects.length-3)/(narrow.matches?1:3));
 const adapt=()=>{const small=narrow.matches,start=small?6:3,n=small?1:3,extra=Math.ceil((projects.length-3)/n);
  $('#work').style.gridTemplateRows='repeat('+(start+extra)+',1fr)';$('#work').style.height=(small?Math.max(830,1.35*innerHeight):Math.max(innerHeight,.52*innerWidth))*(1+extra/start)+'px';
  $('#work .grid').style.gridTemplateRows=$('#work').style.gridTemplateRows;
  for(let r=1;r<=extra;r++)make($('#work .grid'),'i','h').style.gridRow=start+r;
  [...document.querySelectorAll('.project')].slice(3).forEach((el,i)=>el.style.gridArea=(start+1+Math.floor(i/n))+' / '+(small?1:i%3*2+1)+' / span 1 / span '+(small?3:2))
 };adapt();narrow.addEventListener('change',adapt)
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!page.open)pins(false)});
