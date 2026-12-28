const projects = [
 {title:'White PCB v1',type:'Board design',cover:'white-pcb-plate.webp',tag:false,note:true,specs:[['Year','2026'],['Size','50 × 50 mm'],['Layers','2, FR-4']],
 noteText:['A white board with the hot cold ground mark set in the silkscreen. Pin headers run along','every edge, with two push buttons for 5V and reset between them.'],
 description:'A white board with the hot cold ground mark set in the silkscreen. Pin headers run along every edge, with two push buttons for 5V and reset between them.',
 photos:[['white-pcb-plate.webp','01 / Top side, white solder mask.']]},
 {title:'cogito-T',type:'Eurorack module',cover:'cogito-t-front-plate.webp',tag:false,up:1,side:'cogito-t-side-plate.webp',note:'below',
 specsSide:[['Format','3U × 16HP, FR4'],['Current draw','+12 V: 55 mA typ.','−12 V: 25 mA typ.']],
 description:'Nine switches hold a game of tic-tac-toe. Set each one to × for you, ○ for cogito, or leave it in the middle for an empty square.',
 story:`
 <div class="eq position" aria-label="Two crosses at the top left and top middle, one ring at the bottom left"><i>B</i> = <span class="matrix"><span>×</span><span>×</span><span>·</span><span>·</span><span>·</span><span>·</span><span>○</span><span>·</span><span>·</span></span></div>
 <p>Read the top row. One more cross would win the game. Will cogito see it?</p>
 <p>The switches send the position to cogito-D through the PINEAL ribbon. Its reply lights one pad. In the rack, WIN and BLOCK are gates, and MOVE carries the chosen square as a voltage.</p>`,
 photos:[['cogito-t-front-plate.webp','01 / Front panel.'],['cogito-t-side-plate.webp','02 / Side view, board behind the panel.']]},
 {title:'cogito-D',type:'Analog Neural Board',cover:'mind-routing-sq-small.webp',tag:false,upPhone:1,extra:['cogito-d-plate.webp','descartes-portrait-sq-small.webp'],note:'below',noteRows:2,specsCorner:true,
 specsSide:[['Size','100 × 118 mm'],['PCB','2-layer FR4, ENIG'],['Power','From cogito-T']],
 description:'Inside the outline of René Descartes, an analog perceptron checks eight lines for a win or a threat. Each empty square gets a score.',
 story:`
 <div class="eq"><i>s</i><sub>i</sub> = <i>w</i><sub>W</sub><i>W</i><sub>i</sub> + <i>w</i><sub>B</sub><i>B</i><sub>i</sub> + <i>b</i><sub>i</sub></div>
 <p>WIN and BLOCK give weight to the lines a move would complete or cut short. Three more knobs set the bias for a center, corner or edge.</p>
 <div class="eq pair"><span><i>s</i>₃ = BLOCK + CORNER</span><span><i>s</i>₅ = CENTER</span></div>
 <p>With two crosses across the top, the upper right corner can stop a win. If the center scores higher, cogito plays there instead.</p>
 <p>A ribbon called PINEAL connects this mind to its body, cogito-T. Descartes imagined the two met in the pineal gland.</p>`,
 photos:[['cogito-d-plate.webp','01 / The finished board: black solder mask, white lines.'],['descartes-portrait.webp','02 / René Descartes, after Frans Hals.']]},
 {title:'cogito-How to play',type:'Training guide',photos:[],drill:true,
 description:'Set × on squares 1 and 2, and ○ on 7. Leave the other switches centered. The red dot shows where cogito would play.',
 story:`
 <h3>01 &nbsp; Read the mistake</h3>
 <p>If square 5 lights up, you can win on 3. Keep the switches exactly where they are.</p>
 <h3>02 &nbsp; Turn three knobs</h3>
 <p>Raise BLOCK and CORNER one step each. Lower CENTER by one. Leave WIN and EDGE alone.</p>
 <div class="eq"><i>w</i>′ = <i>w</i> + <i>η</i> ( <i>φ</i>₃ − <i>φ</i>₅ )</div>
 <p>Each step rewards what square 3 offers and takes a little weight away from 5. Repeat until the light moves to 3.</p>
 <h3>03 &nbsp; Play it back</h3>
 <p>Move the whole position a quarter turn. Does cogito still block? A correct move needs no adjustment. The knobs stay where you leave them. That’s the memory.</p>`},
];
