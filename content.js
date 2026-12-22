const projects = [
 {title:'White PCB v1',type:'Board design',cover:'white-pcb-v1-bright-small.webp',tag:false,note:true,specs:[['Year','2026'],['Size','50 × 50 mm'],['Layers','2, FR-4']],
 description:'A white board with the hot cold ground mark set in the silkscreen. Pin headers run along every edge, with two push buttons for 5V and reset between them.',
 photos:[['white-pcb-v1-bright.webp','01 / Top side, white solder mask.']]},
 {title:'cogito-T',type:'Eurorack module',cover:'cogito-front-sq-v2-small.webp',tag:false,up:1,side:'cogito-side-sq-v2-small.webp',note:'below',
 specsSide:[['Format','Eurorack, 3U × 16HP (128.5 × 80.9 mm), FR4'],['Current draw','+12 V: 55 mA typ.','−12 V: 25 mA typ.']],
 noteText:'A tic-tac-toe board that thinks in voltage. Set the game on its 3×3 grid of switches, and the pad where it would play next glows from within. No chip and no code, only resistors, comparators and light. Its judgment lives in MIND, a companion board shaped like a bust of Descartes, where five knobs teach it by hand.',
 description:'cogito-T is a tic-tac-toe board that thinks in voltage. Set the game on its 3×3 grid of switches, and the pad where it would play next glows softly from within. There is no chip and no code inside, only resistors, comparators and light. Its judgment lives in MIND, a companion board shaped like a bust of Descartes, linked by a ribbon named PINEAL. Five knobs on MIND set how much the machine cares about winning, blocking, the center, the corners and the edges. You teach it by hand: when it picks a bad move, turn a knob one step, just as Rosenblatt\'s first perceptrons learned. Within a few dozen games it stops losing when it moves first. It never quite learns to see a fork, and that limit is part of its charm. WIN and BLOCK gates and a MOVE CV send each decision out to the rest of your rack. It runs on standard ±12 V.',
 photos:[['cogito-front-v2.webp','01 / Front panel.'],['cogito-side-v2.webp','02 / Side view, board behind the panel.']]},
 {title:'Round PCB',type:'Board layout',cover:'shot-pcb-3d.jpg',
 description:'A circular board in the 3D viewer. The mounting holes and edge connectors define the space available for the rest of the circuit.',
 photos:[['shot-pcb-3d.jpg','01 / Component side, 3D preview.']]},
 {title:'Switches & LEDs',type:'Schematic',cover:'shot-schematic.jpg',
 description:'A closer look at the switches, diodes and LED connections on the schematic.',
 photos:[['shot-schematic.jpg','01 / Schematic detail.']]}
];
