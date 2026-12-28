// A book opening into two leaves. The desktop companion retains its own pixel palette.
const brandArt = '<svg viewBox="0 0 36 36" fill="currentColor" aria-hidden="true"><path d="M3 12c8 0 13 5 13 14v6C8 31 3 25 3 17zM19 32V21c0-10 6-16 15-17v10c0 9-5 15-15 18Z"/><circle cx="12" cy="6.7" r="4"/></svg>'

// The home illustration and pixel companion are positioned separately in CSS.
function cover(kind){
 if(kind==='call')return '<div class="cover call" aria-hidden="true"><i></i></div>'
 const colors={
   archive:['#2f514a','#82a89c','#cadaca','#fbe4ae','#98b5a4','#6e9688','#477368','#23473e'],
   insight:['#193c38','#255049','#5f8579','#d2c28e','#618474','#45675e','#305449','#142f2d'],
   plan:   ['#394f39','#a5ac7d','#f3d89d','#ffe3a8','#c5bf82','#99a266','#647e52','#324832']
 }[kind]
 const [ink,top,mid,low,far,near,ridge,front]=colors
 const night=kind==='insight',plane=kind==='archive',path=kind==='plan'
 let seed=3139
 const rnd=()=>((seed=seed*16807%2147483647)-1)/2147483646
 const paint=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const forest=(x,y,w,k,h,fill)=>`<g fill="${fill}">${paint(Math.floor(w/4),i=>{
  let a=(rnd()*.7+.36)*h
  return `<path transform="translate(${x+i*4} ${y+k*i*4+3*rnd()}) scale(${a/100})" d="M0-100L-9-58L-6-60L-17-30L-12-33L-23 0H23L12-33L17-30L6-60L9-58Z"/>`
 })}</g>`
 const sky=night?`<g fill="#fff7eb">${paint(85,()=>`<circle cx="${rnd()*500}" cy="${rnd()*130}" r="${rnd()*1.3+.3}" opacity="${rnd()*.75+.22}"/>`)}
 <path d="M159 82L226 45 269 68 306 45 357 55 403 19 462 53" fill="none" stroke="#efdb9c" stroke-width="1" opacity=".6"/>
 ${[[159,82],[226,45],[269,68],[306,45],[357,55],[403,19],[462,53]].map(([x,y])=>`<path d="M0 -10Q1 0 9 0Q1 0 0 10Q-1 0-9 0Q-1 0 0-10Z" transform="translate(${x} ${y})"/>`).join('')}</g>`:
 `<g fill="#fff8e9" opacity=".28"><path d="M98 77l50-4q14-12 34-7 21 7 43 7l69 4Zm215-39 46-3q15-5 32-5 17-8 42 0l73 8ZM297 96l42-3q13-5 28-3l30 3 45 3Z"/></g>`
 const close=`<path fill="${ridge}" d="M0 122Q144 124 257 171T500 144V220H0Z"/>
 <path fill="${front}" d="M500 114C464 129 437 147 388 144C293 141 243 207 162 203L0 183V220H500Z"/>
 ${path?'':forest(433,146,80,-.38,32,front)}
 ${path?'':forest(203,205,123,-.39,28,front)}`
 const detail=plane?`<path d="M100 169C208 130 311 136 280 96C260 68 192 149 345 91" fill="none" stroke="white" stroke-width="2.5" stroke-dasharray="5 8" stroke-linecap="round"/>
 <g transform="translate(340 32) rotate(-5 60 50)"><path d="M0 37L116 0 69 92 44 62 23 79 29 55" fill="#fff9ea"/><path d="M29 55L116 0 44 62 23 79Z" fill="#b7d0bb"/><path d="M44 62L116 0 38 55 23 79Z" fill="#618774"/></g>`:
 night?`<g transform="translate(354 56)">
 <path fill="#213d38" d="M0 96V58H68V96Z"/><path fill="#567369" d="M36 58H68V94H36Z"/>
 <path d="M30 34L72 0 83 13 50 44Z" fill="#f9e9bd"/><path d="M69 1l13 16 6-5L75-4Z" fill="#213e36"/>
 <path d="M-3 57a37 37 0 1 1 74 0" fill="#f1e6bf"/><path d="M-3 57Q-4 16 37 20Q8 28 18 57Z" fill="#9dae8e"/>
 <path d="M-7 56H75V62H-7Z" fill="#213d38"/><path fill="#ffe3a1" d="M9 71H14V80H9ZM22 71H27V80H22ZM46 71H51V80H46ZM57 71H62V80H57Z"/></g>`:
 path?`<path d="M259 220Q270 202 330 188C416 168 275 168 384 142C321 164 450 166 362 193Q328 204 314 220Z" fill="#eed699"/>
 <g transform="translate(340 51)"><path fill="#fff2ce" d="M11 93V58L50 26 87 57V93Z"/><path fill="#c99861" d="M51 26L92 27 121 59V93H87V57Z"/><path fill="#764636" d="M1 59L46 21H95L128 59H85L49 29 11 62ZM41 93V66H56V93Z"/>
 <path d="M50 24V-4" stroke="#604331" stroke-width="3"/><path fill="#ad603a" d="M51-5Q68-13 81-6V8Q68 1 51 9Z"/><path fill="#453e2e" d="M21 67H31V77H21ZM65 67H75V77H65ZM96 67H102V77H96ZM108 67H114V77H108Z"/><circle cx="49" cy="49" r="6" fill="#bc7942"/></g>`:''
 return `<div class="cover ${kind}" aria-hidden="true" style="--tone:${ink}"><svg viewBox="0 0 500 220" preserveAspectRatio="none">
 <defs><linearGradient id="sky" x1="0" x2=".1" y2=".7"><stop stop-color="${top}"/><stop offset=".62" stop-color="${mid}"/><stop offset="1" stop-color="${low}"/></linearGradient>
 </defs>
 <rect width="500" height="220" fill="url(#sky)"/>${sky}</svg>
 ${night||plane?'':'<i class="sun"></i>'}
 <svg viewBox="0 0 500 220" preserveAspectRatio="none">
 <path fill="${far}" d="M0 86L162 98 198 87 215 96 228 91 269 113 281 110 299 119 310 117 335 126 360 110 371 112 396 91 404 94 418 85 428 90 451 82 462 90 486 73 500 76V220H0Z"/>
 <path fill="${near}" d="M0 100L128 90 175 99 196 114 217 115 245 128 260 126 292 140 309 142 336 134 345 136 365 131 377 119 403 123 429 108 449 114 500 86V220H0Z"/>
 ${close}${detail}</svg></div>`
}
