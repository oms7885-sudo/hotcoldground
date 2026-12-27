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
 // the photo layer runs past the field's last whole cell; the menu's strip copies exactly what shows there
 const sh=$('.stage').offsetHeight;hero.style.setProperty('--sh',sh+'px');hero.style.setProperty('--cut',Math.max(0,sh-hero.offsetHeight)+'px');
 const b3=$('.b3'),pic=()=>{if(!b3.currentSrc||!b3.naturalWidth)return; // the photo as the stage shows it: cover, centred
  const W=innerWidth,k=Math.max(W/b3.naturalWidth,sh/b3.naturalHeight),bw=b3.naturalWidth*k,bh=b3.naturalHeight*k;
  hero.style.setProperty('--b3','url("'+b3.currentSrc+'")');strip.set={sh,bw,bh,bx:(W-bw)/2,by:(sh-bh)/2};strip()};pic();b3.onload=pic;
 const sb=getComputedStyle($('.stage'),'::before');hero.style.setProperty('--shade',sb.display==='none'?'none':sb.backgroundImage);const fa=getComputedStyle($('.stage'),'::after');hero.style.setProperty('--fade',fa.display==='none'?'none':fa.backgroundImage); // and the same fade laid over it
}
// past the field the menu strip keeps scrolling through the photo, and after its foot starts again from the top
// iPhone Safari can lay a soft band over the top ~10px of the screen as its bars fold away; there the strip stops a little higher so the menu stays readable
const ua=navigator.userAgent,ios=CSS.supports('-webkit-touch-callout','none')&&/Safari\//.test(ua)&&!/Instagram|FBAN|FBAV|KAKAOTALK|Line\/|NAVER|DaumApps|Threads/.test(ua); // only the full browsers, whose folding bar covers the top of the page
if(ios)document.documentElement.classList.add('ios');
function strip(){
 const h=$('.hero header'),y=scrollY;
 // the strip lowers from its full height to 24px over the last 60px before the field's foot reaches it, so nothing jumps
 const top=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top'))||34,sat=parseFloat(getComputedStyle(h).paddingTop)||0,foot=$('.hero').offsetHeight-y;
 const k=Math.min(1,Math.max(0,(foot-top-sat)/60)),low=ios?30:24;h.style.height='calc('+(low+(top-low)*k)+'px + var(--sat))';h.style.paddingBottom=(4+k)+'px';
 const v=strip.set;if(!v)return;
 h.style.setProperty('--gy',(-y)+'px');h.style.setProperty('--by',(v.by-y)+'px');h.style.setProperty('--bx',v.bx+'px');
 h.style.setProperty('--bw',v.bw+'px');h.style.setProperty('--bh',v.bh+'px');
}
addEventListener('scroll',strip,{passive:true});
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
 fitHero();
}
// the intro paragraphs and the name keep their usual places; one that would sit across a grid line
// moves by the least it can, up or down, to lie inside a row of squares
function fitHero(){
 const hero=$('.hero'),intro=$('.intro'),h1=$('h1');
 if(!intro||!h1)return;
 const ps=[...intro.querySelectorAll('p')],n=narrow.matches?3:6,g=parseFloat(getComputedStyle(hero).columnGap);
 const t=parseFloat(getComputedStyle($('.hero .grid')).paddingTop);
 const w=(hero.clientWidth-2*g-(n-1)*g)/n,pad=1;
 const top=k=>t+k*(w+g),row=y=>Math.floor((y-t)/(w+g));
 hero.classList.remove('fit');ps.forEach(p=>p.style.margin='');hero.style.removeProperty('--name-top');
 let size=parseFloat(getComputedStyle(intro).fontSize);
 const start=parseFloat(getComputedStyle(intro).top),gap=parseFloat(getComputedStyle(ps[0]).marginBottom);
 ps.forEach(p=>p.style.margin='0');hero.style.setProperty('--intro-top',start+'px');hero.classList.add('fit');
 // only a paragraph taller than a square has to get smaller type
 while(size>10){hero.style.setProperty('--intro-size',size+'px');if(Math.max(...ps.map(p=>p.offsetHeight))<=w-2*pad)break;size-=.5}
 // the nearest place for a block of height h wanted at y, never above floor; the letters, not the
 // line box, have to clear the line, so the half-leading above and below (lead) may touch it
 const place=(y,h,floor,lead)=>{
  const k=row(y+lead),inside=v=>{const r=row(v+lead);return v+lead>=top(r)+pad&&v+h-lead<=top(r)+w-pad};
  if(inside(y)&&y>=floor)return y;
  const c=[top(k)+pad-lead,top(k)+w-pad-h+lead,top(k+1)+pad-lead,top(k-1)+w-pad-h+lead].filter(v=>v>=floor&&inside(v));
  return c.sort((a,b)=>Math.abs(a-y)-Math.abs(b-y))[0]??top(k+1)+pad-lead;
 };
 const halfLead=el=>{const cs=getComputedStyle(el);return Math.max(0,(parseFloat(cs.lineHeight)-parseFloat(cs.fontSize))/2)};
 let end=null;
 ps.forEach(p=>{
  const h=p.offsetHeight,want=end===null?start:end+gap;
  const y=place(want,h,end===null?0:end+gap*.5,halfLead(p));
  if(end===null)hero.style.setProperty('--intro-top',y+'px');else p.style.marginTop=(y-end)+'px';
  end=y+h;
 });
 // the name: its centre at the usual height, nudged the same way
 const H=h1.offsetHeight,c=hero.clientHeight*(narrow.matches?.66:.62);
 hero.style.setProperty('--name-top',(place(c-H/2,H,end+gap,halfLead(h1))+H/2)+'px');
}
// once the web fonts arrive the paragraphs change height, so fit them again
if(document.fonts){document.fonts.ready.then(fitHero);document.fonts.addEventListener('loadingdone',fitHero)}
let squareTimer;
narrow.addEventListener('change',grids);grids();
const page=$('#page'),article=$('article'),light=$('#light'),image=$('#light img');
// Each plate has its own photographic scale. The T side view uses panel height
// for both axes; the front view is separately calibrated in X and Y.
const plates={
 'white-pcb-plate.webp':{title:'White PCB v1 / Top',size:'50 × 50 mm',y:694/50,step:1},
 'cogito-d-plate.webp':{title:'cogito-D / Top',size:'100 × 118 mm',y:706/118,step:2},
 'cogito-t-front-plate.webp':{title:'cogito-T / Front',size:'Eurorack 3U × 16HP',y:706/128.5,x:(706*508/876)/80.9,step:2},
 'cogito-t-side-plate.webp':{title:'cogito-T / Side',size:'Eurorack 3U × 16HP',y:706/128.5,step:2}
};
function drawScale(svg,plate,width,gap){
 // The catalog occupies the grid edges. Standalone figures keep the inset rulers.
 const grid=gap>0, unit=1000/width, ox=grid?1000-unit/2:906, oy=grid?unit/2:78;
 const font=grid?Math.min(10,Math.max(7,width*.022))*unit:17;
 // Leave room under the object for three lines even in a one-cell picture.
 const cap=grid?Math.max(17,Math.min(8,Math.max(6,width*.038))*unit):17;
 const photoScale=grid?Math.min(1,(940-3.6*cap)/853):1;
 const stroke=grid?Math.max(1.7,unit*.85):1.7;
 const r=grid?Math.max(1.6,unit*.65):1.6;
 const arm=grid?Math.max(5.5,unit*2.1):5.5, tick=arm*14/5.5;
 const pad=grid?(gap/2+.5)*unit:26;
 const ns='http://www.w3.org/2000/svg',nodes=document.createDocumentFragment();
 function add(tag,attrs){
  const el=document.createElementNS(ns,tag);
  for(const [key,val] of Object.entries(attrs))el.setAttribute(key,val);
  nodes.append(el);return el;
 }
 function label(x,y,value,anchor='middle',size=font,turn=false){
  const el=add('text',{x,y,'text-anchor':anchor,'font-size':size});
  if(turn)el.setAttribute('transform','rotate(90 '+x+' '+y+')');
  el.textContent=value;
 }
 const origin=grid?arm*1.3:8;
 let crosses='M'+(ox-origin)+' '+oy+'h'+2*origin+'M'+ox+' '+(oy-origin)+'v'+2*origin;
 // Keep both axes on the same interval, with five subdivisions per cross.
 let step=plate.step;
 const minPitch=photoScale*Math.min(plate.y,plate.x||plate.y);
 while(grid&&5*step*minPitch<font*2.65)step*=2;
 for(const vertical of [false,true]){
  const pitch=photoScale*(vertical?plate.y:(plate.x||plate.y));
  const limit=grid?1000-font*1.1:844;
  for(let n=step;n*pitch<limit;n+=step){
   const x=ox-(vertical?0:n*pitch),y=oy+(vertical?n*pitch:0);
   if(n%(5*step)){add('circle',{cx:x,cy:y,r});continue}
   crosses+='M'+(x-(vertical?tick:arm))+' '+y+'H'+(x+arm)+'M'+x+' '+(y-arm)+'V'+(y+(vertical?arm:tick));
   if(!vertical)label(x,y-pad+(grid?font*.34:0),n);
   else if(grid)label(x+pad-font*.34,y,n,'middle',font,true);
   else label(x+pad,y+6,n,'start');
  }
 }
 add('path',{d:crosses,fill:'none',stroke:'currentColor','stroke-width':stroke});
 label(ox,oy-pad+(grid?font*.34:0),'0');
 if(grid)label(ox-pad+unit,oy+font*1.65,'mm','end');
 else label(ox+26,oy-26,'mm','start',16);
 ['Hot Cold Ground',plate.title,plate.size].forEach((s,i)=>label(45,960-(2-i)*cap*24/17,s,'start',cap));
 svg.replaceChildren(nodes);
 return photoScale;
}
function setPhoto(img,file){
 const box=img.parentElement,plate=plates[file];
 img.src=file;
 box.querySelector('.scale')?.remove();
 box.classList.toggle('measured',!!plate);
 if(!plate)return;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('class','scale');svg.setAttribute('viewBox','0 0 1000 1000');
 svg.setAttribute('aria-hidden','true');box.append(svg);
 if(!box.classList.contains('pic'))drawScale(svg,plate,1000,0);
}
function show(title,kind,note,photos=[]){
 article.replaceChildren();
 make(article,'h2','',title);make(article,'div','small',kind);make(article,'p','',note);
 for(const [file,caption] of photos){
  const f=make(article,'figure',''),btn=make(f,'button','');
  const im=make(btn,'img','');setPhoto(im,file);im.alt=caption;
  make(f,'figcaption','',caption);
  btn.onclick=()=>{setPhoto(image,file);image.alt=caption;image.classList.remove('zoomed');light.showModal();light.scrollTo(0,0)}
 }
 page.showModal();page.scrollTop=0
}
image.onclick=()=>{image.classList.toggle('zoomed');light.scrollTo((light.scrollWidth-light.clientWidth)/2,(light.scrollHeight-light.clientHeight)/2)};
document.querySelectorAll('.dialogclose').forEach(b=>b.onclick=()=>b.parentElement.close());
$('#contactBtn').onclick=()=>$('#contact').scrollIntoView({behavior:'smooth',block:'start'});
// About goes back to the top, where the intro describes the site
$('#aboutBtn').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});

projects.forEach((p,i)=>{
 const item=make($('#items'),'button','project');
 const picture=make(item,'span','pic'),img=make(picture,'img','');setPhoto(img,p.cover);img.alt='';
 item.setAttribute('aria-label',p.title);
 if(p.tag!==false){const cap=make(item,'span','caption');make(cap,'span','',p.title);make(cap,'span','',String(i+1).padStart(2,'0')+' +')}
 item.onclick=()=>show(p.title,p.type,p.description,p.photos);
 // specsSide: the specifications in their own cell, left of a note set below the picture (specsCorner: in the cell off the picture's lower-right corner, above any extra pictures)
 if(p.specsSide){const box=make($('#items'),'div','note specs'+(p.specsCorner?' corner':''));box.dataset.for=i;const dl=make(box,'dl','');
  for(const [k,...v] of p.specsSide){const grp=make(dl,'div','');make(grp,'dt','',k);for(const line of v)make(grp,'dd','',line)}}
 // extra:'file' (or a list) adds one-cell pictures down from the project's lower-right corner
 [].concat(p.extra||[]).forEach((src,k)=>{const ex=make($('#items'),'button','project side extra');ex.dataset.for=i;ex.dataset.k=k;ex.setAttribute('aria-label',p.title+', detail');
  const ep=make(ex,'span','pic'),ei=make(ep,'img','');setPhoto(ei,src);ei.alt='';ex.onclick=item.onclick})
 // side:'file' adds a one-cell picture at the lower left of the project, opening the same page
 if(p.side){const side=make($('#items'),'button','project side');side.dataset.for=i;side.setAttribute('aria-label',p.title+', side view');
  const sp=make(side,'span','pic'),si=make(sp,'img','');setPhoto(si,p.side);si.alt='';side.onclick=item.onclick}
 // note:true puts the title and description in the free column beside the picture; a noteText list starts each later part at the top of the next cell
 if(p.note){const note=make($('#items'),'div','note');note.dataset.for=i;make(note,'b','',String(i+1).padStart(2,'0')+' '+p.title);make(note,'span','small',p.type);[].concat(p.noteText||p.description).forEach((t,k)=>make(note,'p',k?'next':'',t));if(p.note==='below')note.classList.add('wide');
  if(p.specs){const dl=make(note,'dl','');for(const [k,v] of p.specs){make(dl,'dt','',k);make(dl,'dd','',v)}}}
});
// projects sit on the square grid: each takes a 2 x 2 block of cells, one row lower than the last,
// stepping across the columns; the section grows to fit them
function placeProjects(){
 const work=$('#work'),n=narrow.matches?3:6,g=parseFloat(getComputedStyle(work).columnGap);
 const w=(work.clientWidth-2*g-(n-1)*g)/n,cols=narrow.matches?[1,2]:[1,4,2,5,3];
 const step=narrow.matches?3:2; // one empty row between projects
 let last=1;
 document.querySelectorAll('.project:not(.side)').forEach((el,i)=>{
  const pj=projects[i]||{},row=2+i*step-(pj.up||0)-(narrow.matches&&pj.upPhone||0),col=cols[i%cols.length]; // up (upPhone on phones only): rows to lift a project by
  el.style.gridArea=row+' / '+col+' / span 2 / span 2';last=Math.max(last,row+1);
  const note=document.querySelector('.note:not(.specs)[data-for="'+i+'"]');
  // note:'below' sets it under the picture, two cells wide and one tall
  const specs=document.querySelector('.specs[data-for="'+i+'"]');
  if(specs)specs.style.gridArea=projects[i].specsCorner?(row+1)+' / '+Math.min(col+2,narrow.matches?3:6)+' / span 1 / span 1':(row+2)+' / '+(col===1?3:col-1)+' / span 1 / span 1';
  if(note&&projects[i].note==='below'){const nr=(narrow.matches&&projects[i].noteRowsPhone)||projects[i].noteRows||1;note.style.gridArea=(row+2)+' / '+col+' / span '+nr+' / span 2';last=Math.max(last,row+1+nr)}
  else if(note)note.style.gridArea=row+' / '+(col===1?3:col-1)+' / span 2 / span 1';
  document.querySelectorAll('.extra[data-for="'+i+'"]').forEach(extra=>{const r=row+2+(+extra.dataset.k);extra.style.gridArea=r+' / '+Math.min(col+2,narrow.matches?3:6)+' / span 1 / span 1';last=Math.max(last,r)})
  const side=document.querySelector('.side:not(.extra)[data-for="'+i+'"]');
  if(side)side.style.gridArea=(row+1)+' / '+(col===1?3:col-1)+' / span 1 / span 1';
 });
 // A single grid cell and a two-cell plate use the same grid gutters.
 if(w>0)work.querySelectorAll(".pic.measured").forEach(box=>{
  const width=box.parentElement.classList.contains("side")?w:2*w+g;
  const scale=drawScale(box.querySelector(".scale"),plates[box.querySelector("img").getAttribute("src")],width,g);
  box.style.setProperty("--photo-size",scale*100+"%");
 });
 // the foot: one empty row below the last project, then contact; every block sits on whole cells
 const r1=last+2,at=(sel,row,col,span)=>$(sel).style.gridArea=row+' / '+col+' / span 1 / span '+span;
 let rows;
 if(narrow.matches){                       // phone, 3 columns over three rows
  at('.contact-h',r1,1,1);at('.types',r1,2,2);
  at('.sns',r1+1,1,1);at('.mail',r1+1,2,2);
  at('.legal',r1+2,3,1);at('.who',r1+1,1,1);at('.loc',r1+1,2,1);at('.endmark',r1+3,3,1);rows=r1+3; // small print sits at the foot of the cell above the arrow
 }else{                                    // desktop, 6 columns over two rows
  at('.contact-h',r1,1,2);at('.types',r1,3,2);at('.sns',r1,5,1);at('.mail',r1,6,1);
  at('.legal',r1+2,1,5);at('.who',r1,3,1);at('.loc',r1,4,1);at('.endmark',r1+2,6,1);rows=r1+2;
 }
 work.style.gridTemplateRows='repeat('+rows+','+w+'px)';
 work.style.height=(rows*(w+g))+'px';
 grids();
 // name and place: start on the line right under the text above them (SNS/Email on phones, Type of Work on desktop)
 [['.who',narrow.matches?'.sns':'.types'],['.loc',narrow.matches?'.mail':'.types']].forEach(([sel,up])=>{
  const e=$(sel),u=$(up);e.style.marginTop='0px';
  const cs=getComputedStyle(e),us=getComputedStyle(u);
  e.style.marginTop=(u.getBoundingClientRect().bottom-parseFloat(us.paddingBottom)-e.getBoundingClientRect().top-parseFloat(cs.paddingTop))+'px';
 });
 // the specs start level with the type line of the note beside them, under its title
 document.querySelectorAll('.note p.next').forEach(pn=>{
  pn.style.marginTop='0px';const note=pn.closest('.note'),prev=pn.previousElementSibling.getBoundingClientRect().bottom;
  const pad=note.querySelector('b').getBoundingClientRect().top-note.getBoundingClientRect().top;
  const top=note.getBoundingClientRect().top,bands=[...document.querySelectorAll('#work .grid .h')].map(h=>h.getBoundingClientRect());
  // only when the part before it still fits its own cell; on a narrower screen the text just runs on
  if(bands.some(b=>b.top>top+1&&b.top<prev)){pn.style.marginTop='';return}
  const edge=bands.map(b=>b.top).filter(y=>y>=prev-1).sort((x,y)=>x-y)[0];
  if(edge!==undefined)pn.style.marginTop=(edge+pad-pn.getBoundingClientRect().top)+'px';
 });
 document.querySelectorAll('.note.specs:not(.corner)').forEach(sp=>{
  const nb=document.querySelector('.note.wide[data-for="'+sp.dataset.for+'"] .small'),dl=sp.querySelector('dl');dl.style.marginTop='';
  if(nb)dl.style.marginTop=(nb.getBoundingClientRect().top-dl.getBoundingClientRect().top)+'px';
 });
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
 const h1=$('h1'),photo=$('.photo'),steps=[...document.querySelectorAll('.blur')],labels=$('.labels'),ui=[$('.hero header'),$('.hero .grid'),$('.intro')];
 const all=[h1,photo,...steps,labels,...ui];
 const top0=parseFloat(getComputedStyle(h1).top);
 all.forEach(e=>e.style.transition='none');
 b.classList.remove('cover');placeProjects();
 const top1=parseFloat(getComputedStyle(h1).top),t0=performance.now(),END=760;
 const fades=[[0,200],[150,380],[330,600]];                // each blur step fades up after the one before
 const draw=ms=>{
  const sc='scale('+mix(1,.9,easeOut(span(ms,0,700)))+')'; // the connector sinks back
  const out=1-span(ms,500,700);                              // only the softest step stays at the end
  photo.style.transform=sc;photo.style.opacity=out;
  steps.forEach((e,i)=>{e.style.opacity=span(ms,...fades[i])*(i<2?out:1)});
  const fade=easeOut(span(ms,0,420));                       // pin labels go with it
  labels.style.opacity=1-fade;labels.style.transform='scale('+mix(1,.9,fade)+')';
  const k=span(ms,170,650);                                 // interface comes forward
  ui.forEach(e=>{e.style.opacity=Math.min(1,k*1.4);e.style.transform='scale('+mix(.94,1,easePop(k))+')'});
  h1.style.opacity=span(ms,0,140);h1.style.top=mix(top0,top1,easeName(span(ms,140,740)))+'px'; // the name appears where it stood, then rises
 };
 draw(0);
 const frame=now=>{const ms=now-t0;draw(ms);if(ms<END)requestAnimationFrame(frame);else all.forEach(e=>{e.style.transform=e.style.opacity=e.style.top='';requestAnimationFrame(()=>e.style.transition='')})};
 requestAnimationFrame(frame);
}
$('#enter').onclick=()=>enter(true);
if(location.hash&&location.hash!=='#home')enter();
// the menu takes over the field's last strip the moment the field's bottom edge passes under it, so nothing jumps
new IntersectionObserver(([e])=>document.body.classList.toggle('past',!e.isIntersecting),{rootMargin:'-'+((parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top'))||34)+(parseFloat(getComputedStyle($('.hero header')).paddingTop)||0))+'px 0px 0px 0px'}).observe($('.hero'));
// decode every photo ahead of time, so the first frame after the cover lifts is not spent unpacking images
addEventListener('load',()=>document.querySelectorAll('img').forEach(i=>i.decode&&i.decode().catch(()=>{})));
// the small print counts the archive: 01–04
$('#range').textContent='01–'+String(projects.length).padStart(2,'0');
