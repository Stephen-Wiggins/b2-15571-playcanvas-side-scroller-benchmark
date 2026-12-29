// Vector matte behind the WebGL stage. Randomness is seeded only once on load.
export function harbor(){
 let s=72
 const rand=()=>((s=(s*16807)%2147483647)/2147483647)
 let a='<svg viewBox="0 0 1600 900" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><defs>'
 function grad(id,cols){a+='<linearGradient id="'+id+'" x2="0" y2="1">'+cols.map((c,i)=>'<stop offset="'+i/(cols.length-1)+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>'}
 grad('sky',['22254d','944168','fc694f','ffbc64','ffe7b1']);grad('sea',['ed8460','83425b','2c2342'])
 a+='<radialGradient id="halo"><stop offset="0" stop-color="#ffe182"/><stop offset="1" stop-color="#ffaa34" stop-opacity="0"/></radialGradient><linearGradient id="mist" x2="0" y2="1"><stop stop-color="#ed7f6b" stop-opacity="0"/><stop offset="1" stop-color="#f98862" stop-opacity=".63"/></linearGradient>'
 a+='</defs><path fill="url(#sky)" d="M0 0h1600v490H0z"/>'
 function p(d,c,o=1){a+='<path d="'+d+'" fill="#'+c+'" opacity="'+o+'"/>'}
 function g(x,y,k=1){a+='<g transform="translate('+x+' '+y+') scale('+k+')">'}
 const end=()=>a+='</g>'
 a+='<circle cx="885" cy="306" r="405" fill="url(#halo)"/>'
 for(let i=0;i<3;i++)a+='<circle cx="885" cy="306" r="'+[243,162,116][i]+'" opacity="'+[.05,.1,1][i]+'" fill="#fff3b4"/>'
 a+='<circle class="eclipse" cx="891" cy="300" r="109" fill="#3b1631"/>'
 for(let i=0;i<45;i++){
   g(rand()*1850-250,50+rand()*310,.22+rand()*1.1)
   p('M0 0l82 -6 12 -6 75 -2 35 -6 160 4 -90 7 -17 6 -120 6Z',i%3?'ffcc8c':'873e5a',.28);end()
 }
 for(let j=0;j<3;j++){
   let d='M-40 480'
   for(let i=-1;i<167;i++){
     let t=i*10, h=372+j*32-52*Math.sin(t/87+j*2)-rand()*10+Math.cos(t/144)*23+Math.sin(t/17)*6
     d+=' L'+t+' '+h
   }
   p(d+'V490H-40Z',['e06560','af4558','773556'][j])
   a+='<path d="M0 335H1600V471H0Z" fill="url(#mist)"/>'
 }
 function keep(x,y,k,c,floors){
   g(x,y,k)
   for(let i=0;i<floors;i++){
     g(0,-i*45,1-i*.09)
     p('M-58 6v-59h116V6Z M-108 -65 Q-82 -42 -12 -82L0 -93 12 -82Q82 -42 108 -65L96 -49 63 -37H-63L-96 -49Z',c)
     p('M-106 -64Q-78 -46 -14 -83Q-78 -40 -106 -64','f98856')
     p('M-71 -21H71V-18H-71ZM-71 -10H71V-7H-71Z',c)
     for(let j=-7;j<=7;j++)p('M'+j*10+' -25v19h2v-19Z',c)
     for(let j=-4;j<=4;j++)if(rand()>.3)p('M'+j*11+' -28h5v12h-5Z','ffbc71',.85)
     end()
   }
   let b=-floors*45-2;p('M-4 '+b+'l4 -44 4 44Z',c);end()
 }
 keep(1265,420,1.18,'60314f',5);keep(1130,438,.61,'6b3250',3);keep(332,416,.86,'693151',3)
 for(let i=0;i<100;i++){
   let x=rand()*1600;if(x>590&&x<1020)continue
   g(x,457,rand()*.45+.18)
   p('M-3 20V-150H3V20Z','592946')
   for(let j=0;j<7;j++){g(0,-145+j*17,.35+j*.11);p('M0 -36L18 -17 15 -18 42 1 28 0 55 7 20 15 14 8 2 23 -11 12 -41 18 -33 9 -53 12 -17 -12 -21 -12Z','592946');end()}
   end()
 }
 a+='<path d="M0 372H1600V468H0Z" fill="url(#mist)"/>'
 for(let i=0;i<64;i++){
   let x=rand()*1700-70
   if(x>620&&x<1020)continue
   keep(x,471,.24+rand()*.39,'432342',1)
 }
 p('M0 450L490 453 655 470 0 490 M1600 445L1080 449 948 470 1600 490','412343')
 a+='<path fill="url(#sea)" d="M0 470h1600v430H0z"/>'
 for(let i=0;i<640;i++){
   let x=rand()*1600,y=471+rand()*400
   p('M'+x+' '+y+'l'+(rand()*93+4)+' -1 -10 3h-25Z',Math.abs(x-860)<100+rand()*85?'ffe69b':rand()>.5?'fac184':'3b2042',rand()*.7)
 }
 for(const [x,y,k] of [[695,498,.8],[813,482,.37],[1038,527,1.2],[538,536,1.65]]){
   g(x,y,k);p('M-48 -11Q-6 -2 48 -14L31 0H-35Z M-3 -6V-95H0V-6ZM-6 -91Q-33 -72 -29 -24L-5 -19ZM3 -73L27 -24 3 -17Z','4d2440')
   for(let j=0;j<5;j++)p('M-28 '+(-31-j*11)+'l22 3v1Z','f58c61');end()
 }
 for(let i=0;i<11;i++){g(620+rand()*295,208+rand()*102,rand()*.72+.24);p('M-22 -10Q-2 -7 0 0Q6 -7 21 -5Q9 -4 0 5Q-7 -5 -22 -10','4b2842');end()}
 // Two leaning branches and maple clusters frame the combat zone.
 for(let side=0;side<2;side++){
   a+='<g transform="translate('+(side?1600:0)+' 0) scale('+(side?-1:1)+' 1)">'
   p('M0 298L75 224 109 156 247 144 307 95 328 62 292 98 237 121 178 121 201 82 188 80 157 119 86 130 0 150Z','29152e')
   for(let i=0;i<65;i++){
     const x=rand()*367,y=rand()*112+122-x*.23
     g(x,y,.3+rand()*.8)
     for(let j=0;j<11;j++){
        a+='<g transform="translate('+(rand()*92-46)+' '+(rand()*60-30)+') rotate('+rand()*360+') scale('+(.43+rand()*.76)+')">'
        p('M0 -21L4 -7 15 -14 10 0 23 1 7 6 12 13 1 10 1 18 -1 18 -1 10 -13 14 -7 7 -20 4 -10 0 -16 -13 -4 -6Z',y>182-x*.22?['cc3536','73213a','fa562b'][j%3]:['491633','7f1932','371331'][j%3]);end()
     }
     end()
   }
   end()
 }
 return a+'</svg>'
}
