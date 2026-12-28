const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)]
const icons={
 panel:'<rect x="2.1" y="4" width="19.8" height="16" rx="3"/><path d="M9 4v16M5.1 8h1M5.1 11h1"/>',
 home:'M3 10.6 10.2 4q1.8-1.7 3.6 0l7.2 6.6V19a2 2 0 0 1-2 2h-4.6v-6.6H9.6V21H5a2 2 0 0 1-2-2z',
 users:'<circle cx="9" cy="8" r="3.9"/><path d="M1.5 20c.3-3.7 2.9-5.7 7.5-5.7s7.2 2 7.5 5.7zM15.9 4.5a3.7 3.7 0 0 1 0 7.2m2 3.1q4.4.8 4.6 5.2h-3.2"/>',
 cal:'<rect x="2.6" y="4.6" width="18.8" height="16.4" rx="3.5"/><path d="M7 2.6v4m10-4v4M3 10h18M7.3 14h.4m4 0h.4m4.2 0h.4M7.3 17.5h.4m4 0h.4"/>',
 chat:'M20.5 12a8.6 8.6 0 0 0 .6-3c0-4-4.1-6.5-9.1-6.5S2.5 5.4 2.5 9.4a6.2 6.2 0 0 0 2.7 5.1l-1.3 3.8 5-2M21.6 16.2c0-2.8-2.7-4.7-6.2-4.7s-6 2-6 4.7 2.6 4.5 6.1 4.5q1.1 0 2.2-.3l3.4 1.3-.8-2.5a4.6 4.6 0 0 0 1.3-3z',
 chart:'M4 20h16M5.5 16V9.5M12 16V4m6.5 12V7',
 devices:'<rect x="2" y="4" width="16.4" height="12" rx="2.4"/><rect x="14" y="9" width="8" height="12.5" rx="1.8" fill="#d1f2ee"/><path d="M10 16v4m-4 0h5.5M17.6 19h.8"/>',
 settings:'<circle cx="12" cy="12" r="3.2"/><path d="M10 2h4l.6 2.4 2 .9 2.2-1.2 2.8 3-1.4 2.1.7 2.1L23 12l-.7 3.9-2.5.1-1.4 1.8.4 2.4-3.7 1.7-1.6-1.8h-2.8l-1.6 1.8-3.7-1.7.5-2.4L4.4 16l-2.6-.1-.7-3.9 2.2-.7.7-2.1-1.3-2.1 2.7-3 2.2 1.2 1.9-.9z" transform="translate(.7 .8) scale(.93)"/>',
 more:'<g fill="currentColor" stroke="none"><circle cx="4.5" cy="12" r="1.65"/><circle cx="12" cy="12" r="1.65"/><circle cx="19.5" cy="12" r="1.65"/></g>',
 down:'m6 9 6 6 6-6',right:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',search:'<circle cx="10.5" cy="10.5" r="7.4"/><path d="m16 16 5 5"/>',
 eye:'M1.5 12q10.5-15 21 0-10.5 15-21 0zM15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 1 1 6.6 0',eyeoff:'M3 3l18 18M9 5.4C14.4 3 19 7 22 12l-3 4M5 8l-3 4q6 10 14 6M10 10a3 3 0 0 0 4 4',
 bell:'M19 10a7 7 0 1 0-14 0q0 4-2.1 6.7c-.6.8 0 1.3 1 1.3h16.2c1 0 1.6-.5 1-1.3Q19 14 19 10zM10 21q2 1.7 4 0',
 pencil:'M13 4H6q-3 0-3 3v11q0 3 3 3h11q3 0 3-3v-7M17.8 3.1a2.1 2.1 0 0 1 3 3L11 15.8 7.5 16.5l.7-3.6zM16.8 4.2l3 3',
 mic:'<rect x="8.2" y="2" width="7.6" height="13" rx="3.8"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4"/>',
 clock:'<circle cx="12" cy="12" r="9.6"/><path d="M12 6.6V12l3.5 2.3"/>',
 check:'m4.5 12.5 4.7 4.7L19.5 6.7',
 book:'M12 6.1Q8 3 2 4.5V19q6-1.5 10 1.5 4-3 10-1.5V4.5Q16 3 12 6.1V20',
 sprout:'M12 21c.5-8 3-10 7-13M12.5 17Q.7 18 2 8q9-1 10.5 9m1-4Q12 3 22 3q1 10-8.5 10',
 shuffle:'M4 9a8.5 8.5 0 0 1 14-3l2 2v-5m0 5h-5M20 15A8.5 8.5 0 0 1 6 18l-2-2v5m0-5h5',
 close:'M6 6l12 12M18 6 6 18',arrow:'M12 20V4m-7 7 7-7 7 7'
}
function icon(n,c=''){let p=icons[n];return '<svg class="ico '+c+'" viewBox="0 0 24 24" aria-hidden="true">'+(p.startsWith('<')?p:'<path d="'+p+'"/>')+'</svg>'}

Object.assign(icons,{
phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 19h4"/>',desktop:'<rect x="2" y="3" width="20" height="14" rx="3"/><path d="M12 17v4m-5 0h10"/>',spark:'M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3ZM19 2v6m-3-3h6',info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.2v.5"/>',plus:'M12 4v16M4 12h16',file:'M5 2.5h9l5 5v14H5zM14 3v5h5M8 12h8M8 16h6',back:'M19 12H4m6-7-7 7 7 7',flag:'M5 21V4q3-2 7 0t8 0v10q-4 2-8 0t-7 0',pause:'M8 5v14M16 5v14',signal:'M3 19v-3m5 3v-7m5 7V8m5 11V4',stop:'<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',next:'M3 12h17m-6-6 6 6-6 6'})
const esc=x=>String(x??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]))
const I=icon,root=$('#root'),dlg=$('#dlg')
let backFocus,modalJob,toastTimer
const btn=(a,t,c='',i='',tail='')=>'<button type="button" class="'+c+'" data-act="'+a+'">'+(i?I(i):'')+t+(tail?I(tail):'')+'</button>'
const ib=(a,n,t,c='round')=>'<button class="'+c+'" data-act="'+a+'" title="'+t+'" aria-label="'+t+'">'+I(n,'only')+'</button>'
const label=(t,b)=>'<label><span>'+t+'</span>'+b+'</label>'
const title=(text,a='',link='')=>'<div class="heading"><h2>'+text+'</h2>'+(a?btn(a,link,'txt','','right'):'')+'</div>'
const field=(id,val='',type='text',extra='')=>'<input id="'+id+'" type="'+type+'" value="'+esc(val)+'" '+extra+'>'
const tile=(i,c='')=>'<span class="icoTile '+c+'">'+I(i)+'</span>'
function toast(t,a='',link=''){clearTimeout(toastTimer);let x=$('#toast');x.innerHTML=esc(t)+(a?btn(a,link):'');x.className='on';toastTimer=setTimeout(()=>{x.className='';x.innerHTML=''},4200)}
function closeBox(){assistantAI.reset();modalJob=null;if(dlg.open)dlg.close();dlg.innerHTML='';if(backFocus?.isConnected)backFocus.focus({preventScroll:true})}
function modal(t,content,go='',job=null,other=''){
 if(!dlg.open)backFocus=document.activeElement
 modalJob=job;dlg.innerHTML='<div class="heading"><h2>'+t+'</h2>'+ib('close','close','关闭','round tiny')+'</div><div class="stack">'+content+'</div><div id="err" class="error" role="alert"></div>'+(go?'<div class="row buttons">'+(other||btn('close','取消','ghost'))+btn('ok',go,'action')+'</div>':'')
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0
}
