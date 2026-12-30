// All diagrams use the same 300-unit text column.
function plate(height,label,drawing){
 return `<svg class="plate" role="img" aria-label="${label}" viewBox="0 0 300 ${height}" xmlns="http://www.w3.org/2000/svg">${drawing}</svg>`
}
const wire=d=>`<path d="${d}" fill="none" stroke="currentColor" stroke-width=".95"/>`;
const mark=(x,y,r=3,fill='currentColor')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="currentColor"/>`;
const txt=(x,y,t,size=16,style='',anchor='middle')=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" ${style}>${t}</text>`;
const italic=t=>`<tspan font-style="italic">${t}</tspan>`;
const gate=(x,y,t)=>`<rect x="${x-11}" y="${y-11}" width="22" height="22" stroke="currentColor" fill="white"/>`+txt(x,y+5,italic(t));
function matrix(x,y,rows,dx,dy,size){
 const w=rows[0].length*dx,h=rows.length*dy;
 return wire(`M${x+5} ${y}h-5v${h}h5 M${x+w-5} ${y}h5v${h}h-5`)+
 rows.map((row,j)=>row.map((v,i)=>txt(x+(i+.5)*dx,y+(j+.5)*dy+size*.32,v,size)).join('')).join('')
}
const board=plate(82,'The board equals the human mask minus the machine mask.',
 matrix(3,8,[['1','1','0'],['0','0','0'],['−1','0','0']],23,22,17)+
 txt(87,47,'=',19)+txt(103,47,italic('X'),18)+txt(118,47,'−',18)+txt(134,47,italic('O'),18)+
 wire('M154 5v72')+matrix(185,8,[['×','×','·'],['·','·','·'],['○','·','·']],27,22,20));
// Each vertical branch reads two marked cells and terminates on a third rail.
const digit='₀₁₂₃₄₅₆₇₈₉';
function signalPlate(label,inputs,branches){
 const y=i=>15+25*i;
 let drawing=inputs.map((name,i)=>
  txt(12,y(i)+5,italic(name),17)+wire(`M29 ${y(i)}H166`)).join('');
 const outputs=inputs.slice();
 branches.forEach(({from,to,symbol,result},j)=>{
  const x=48+j*34,ty=y(to);
  drawing+=wire(`M${x} ${y(from[0])}V${ty}`);
  for(const k of from)drawing+=mark(x,y(k),2.9);
  drawing+=mark(x,ty,8.5,'white');
  drawing+=symbol==='+'?wire(`M${x-8.5} ${ty}h17 M${x} ${ty-8.5}v17`):
   wire(`M${x-4} ${ty+3}l4 -7 4 7`);
  outputs[to]=result;
 });
 drawing+=outputs.map((name,i)=>txt(178,y(i)+5,italic(name),16,'','start')).join('');
 return plate(y(inputs.length-1)+15,label,drawing);
}
const threat=signalPlate('Three possible blocks on the top row. Only the third is active.',
 ['x₁','x₂','x₃','e₃','e₂','e₁'],[
 {from:[1,2],to:5,result:'e₁ ∧ x₂ ∧ x₃'},
 {from:[0,2],to:4,result:'e₂ ∧ x₁ ∧ x₃'},
 {from:[0,1],to:3,result:'e₃ ∧ x₁ ∧ x₂'}]);
const lines=[[1,2,3],[4,5,6],[7,8,9],[1,4,7],[2,5,8],[3,6,9],[1,5,9],[3,5,7]];
const centerLines=signalPlate('The four line sums through square 5. Each circle adds the two tapped inputs to the square on its rail.',
 Array.from({length:9},(_,i)=>'x'+digit[i+1]),
 lines.filter(row=>row.includes(5)).sort((a,b)=>a[0]-b[0]).map(([a,b,c])=>({
  from:[a-1,b-1],to:c-1,symbol:'+',result:[a,b,c].map(n=>'x'+digit[n]).join(' + ')
 })));
const incidence=plate(188,'Rows, columns and diagonals. The eight by nine matrix multiplies the human position to count crosses on each line.',
 txt(12,100,italic('L'),19)+txt(30,100,'=',17)+
 matrix(44,10,lines.map(row=>Array.from({length:9},(_,i)=>+row.includes(i+1))),17,21,15)+
 txt(227,100,italic('Lx'),18)+txt(248,100,'=',16)+
 matrix(266,10,lines.map(row=>[row.filter(i=>i<=2).length]),26,21,15));
function operators(){
 let g=wire('M0 1H300 M0 29H300 M0 211H300');
 ['Operator','Gate','Rule'].forEach((v,i)=>g+=txt([2,117,236][i],20,v,15,'font-weight="bold"',i?'middle':'start'));
 ['Win','Block','Bias','Score'].forEach((name,i)=>{
  const y=54+i*44;
  g+=txt(2,y+5,name,16,'font-weight="bold"','start');
  if(i<2){
   g+=wire(`M76 ${y-10}h82 M76 ${y+10}h82 M95 ${y-10}v20`)+mark(95,y-10,3,i?'white':'currentColor')+mark(95,y+10,3,i?'currentColor':'white')+gate(133,y,i?'B':'W');
  }else if(i===2)g+=wire(`M76 ${y}h82`)+gate(117,y,'b');
  else g+=wire(`M76 ${y-12}h82 M76 ${y+9}h82 M117 ${y-12}v30`)+mark(117,y-12)+mark(117,y+9,9,'none');
  g+=txt(236,y+5,[italic('H(o − 2x − 1.5)'),italic('H(x − 2o − 1.5)'),italic('bᵢ ∈ {c, k, e}'),italic('sᵢ = wᵀφᵢ')][i],16)
 });
 return plate(212,'Win and block thresholds for line counts o and x, positional bias and weighted score.',g)
}
const scores=plate(106,'Example scores for the top right corner and the center, in knob steps.',
 wire('M28 18H156 M28 52H156 M28 86H156 M94 18V52')+
 mark(94,18)+mark(94,52,10,'none')+gate(54,18,'B')+gate(54,52,'K')+gate(54,86,'C')+
 ['1','1','1'].map((v,i)=>txt(12,23+i*34,v)).join('')+
 [italic('b'),italic('s₃ = b + k'),italic('s₅ = c')].map((v,i)=>txt(167,23+i*34,v,17,'','start')+txt(263,23+i*34,'=')+txt(285,23+i*34,'',17,`id="value${i}"`)).join(''));
const update=plate(147,'One step changes WIN, BLOCK, CENTER, CORNER and EDGE by zero, plus one, minus one, plus one and zero.',
 txt(150,16,italic('w′ = w + η (φ₃ − φ₅)'),19)+
 ['W','B','C','K','E'].map((t,i)=>{
  const y=40+23*i;
  return txt(11,y+5,italic(t),16)+wire(`M28 ${y}H125`)+(i===1||i===3?gate(58,y,'+'):i===2?gate(97,y,'−'):'')+txt(157,y+5,italic(['w','b + η','c − η','k + η','e'][i]),16)
 }).join('')+txt(220,91,italic('Δw = η'),17)+matrix(257,29,[[0],[1],['−1'],[1],[0]],35,23,16));
const projects = [
 {title:'cogito-T',type:'Eurorack module',cover:'cogito-t-front-centered.webp',tag:false,up:1,side:'cogito-t-side-centered.webp',note:'below',
 specsSide:[['Format','3U × 16HP, FR4'],['Current draw','+12 V: 55 mA typ.','−12 V: 25 mA typ.']],
 description:'Each switch on cogito-T has three positions. A cross is yours, a ring belongs to cogito, and the middle leaves the square empty.',
 story:`
 ${board}
 <p>Two sets of nine signals travel along the PINEAL ribbon. One carries your crosses, the other carries cogito’s rings.</p>
 ${threat}
 <p>Read the three lower lines from the bottom up. Only the third square is empty. Its line meets two crosses, so BLOCK goes high.</p>
 ${operators()}
 <p>On each line, cogito counts rings and crosses. Two of one kind and an empty square open a chance to win or a need to block.</p>
 <p>Five knobs weigh those two signals and the pull of the center, corners and edges.</p>
 <p>One pad lights up in reply. WIN and BLOCK send gates to the rack. MOVE sends the chosen square as a voltage.</p>`,
 photos:[['cogito-t-front-centered.webp','01 / Front panel.'],['cogito-t-side-centered.webp','02 / Side view, board behind the panel.']]},
 {title:'cogito-D',type:'Analog Neural Board',cover:'mind-routing-sq-small.webp',tag:false,upPhone:1,extra:['cogito-d-plate.webp','descartes-portrait-sq-small.webp'],note:'below',noteRows:2,specsCorner:true,
 specsSide:[['Size','100 × 118 mm'],['PCB','2-layer FR4, ENIG'],['Power','From cogito-T']],
 description:'Eight ways to win, each written as a row of nine digits. On cogito-D, a 1 is a connection made with a resistor.',
 story:`
 ${incidence}
 <p>The first three rows run across the board. The next three run down it. The last two follow the diagonals. Follow the fifth column. The center belongs to four lines.</p>
 ${centerLines}
 <p>Each dot picks up a signal. Each circle adds it to the others on that line. A single cross on 5 changes all four sums.</p>
 <p>The highest score lights a pad on cogito-T. The two boards share a ribbon called PINEAL, named for the gland where Descartes imagined mind and body met.</p>`,
 photos:[['cogito-d-plate.webp','01 / The finished board: black solder mask, white lines.'],['descartes-portrait.webp','02 / René Descartes, after Frans Hals.']]},
 {title:'cogito-play sheet',type:'Training record',portrait:true,
 description:'A paper interface for cogito-T and cogito-D. Record a game, trace the active lines, compare the scores and adjust the weights by hand. Replay the same position to see how the machine’s choice changes.',
 photos:[['cogito-play-sheet.jpg?v=2','01 / Play sheet, session 03.'],['cogito-play-sheet-blank.png','02 / Original blank play sheet.']]},
 {title:'cogito-How to play',type:'Training guide',photos:[],drill:true,
 description:'Set × on squares 1 and 2, and ○ on 7. Leave the other switches centered. The red dot shows where cogito would play.',
 story:`
 <h3>01 &nbsp; Compare the scores</h3>
 ${scores}
 <p>Square 3 gets BLOCK plus CORNER. Square 5 gets CENTER and wins a tie. The numbers above count knob steps. Tap “Train one step” to compare them again.</p>
 <h3>02 &nbsp; Turn three knobs</h3>
 <p>Raise BLOCK and CORNER one step each. Lower CENTER by one. Leave WIN and EDGE alone.</p>
 ${update}
 <p>Each step rewards what square 3 offers and takes a little weight away from 5. Repeat until the light moves to 3.</p>
 <h3>03 &nbsp; Play it back</h3>
 <p>Move the whole position a quarter turn. Does cogito still block? A correct move needs no adjustment. The knobs stay where you leave them. That’s the memory.</p>`},
 {title:'White PCB v1',type:'Board design',cover:'white-pcb-plate.webp',tag:false,note:true,specs:[['Year','2026'],['Size','50 × 50 mm'],['Layers','2, FR-4']],
 noteText:['A white board with the hot cold ground mark set in the silkscreen. Pin headers run along','every edge, with two push buttons for 5V and reset between them.'],
 description:'A white board with the hot cold ground mark set in the silkscreen. Pin headers run along every edge, with two push buttons for 5V and reset between them.',
 photos:[['white-pcb-plate.webp','01 / Top side, white solder mask.']]},
];
