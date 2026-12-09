'use strict';
const N=window.Native,app=document.getElementById('app'),sheet=document.getElementById('sheet');
const API='https://messages-api.luxe-boutique.workers.dev';
const ICONS={back:'<path d="M9 5l7 7-7 7"/>',chev:'<path d="M15 5l-7 7 7 7"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/>',
lock:'<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 018 0v3"/>',cloud:'<path d="M7 18a4.5 4.5 0 01-.5-9 6 6 0 0111.5 1.5A3.8 3.8 0 0117.5 18z"/><path d="M12 15V9m-3 3l3-3 3 3"/>',
restore:'<path d="M4 12a8 8 0 108-8 8 8 0 00-6 3M5 3v5h5M12 8v4l3 2"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',block:'<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6zM16 5a3.2 3.2 0 010 6.2M18 14.5c2.3.8 3.6 2.7 3.6 5.5"/>',image:'<rect x="3" y="4" width="18" height="16" rx="4"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M4 18l5.5-5 4 3.5 3-2.5 4 3.5"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7z"/>',bell:'<path d="M6 17V11a6 6 0 0112 0v6l2 1H4zM10 21h4"/>',mute:'<path d="M6 17V11a6 6 0 0112 0v6l2 1H4zM10 21h4M3 3l18 18"/>',
check:'<path d="M5 12l5 5 9-10"/>',checks:'<path d="M2 13l5 5L18 6M12 16l2 2L23 8"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',edit:'<path d="M11 4H5a2 2 0 00-2 2v13a2 2 0 002 2h13a2 2 0 002-2v-6M17 3l4 4-9 9H8v-4z"/>',
copy:'<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M4 16V6a2 2 0 012-2h10"/>',forward:'<path d="M14 5l7 7-7 7M21 12H11c-5 0-8 3-8 7"/>',reply:'<path d="M10 5L3 12l7 7M3 12h10c5 0 8 3 8 7"/>',
star:'<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1-4.5-4.2 6.1-.8z"/>',pin:'<path d="M8 3h8l-1 6 3 4H6l3-4zM12 13v8"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
search:'<circle cx="10.5" cy="10.5" r="7"/><path d="M16 16l5 5"/>',camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',plus:'<path d="M12 5v14M5 12h14"/>',
finger:'<path d="M6 12a6 6 0 0112 0v3M9 20c1-2 1-5 1-8a2 2 0 014 0c0 4 0 7-1 9M6 16v2M18 18l-.5 2"/>',shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',
more:'<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="3.5"/>',archive:'<path d="M3 5h18v4H3zM5 9v11h14V9M10 13h4"/>',phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
send:'<path d="M21 3L3 11l7 2.5L18 7l-6.5 8.5L13 21z" fill="currentColor"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',smile:'<circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M9 9h.01M15 9h.01"/>',
sliders:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
chat:'<path d="M12 3C6.5 3 3 6.6 3 11c0 2 .8 3.8 2.2 5.2L4 21l5-2.2c1 .2 2 .4 3 .4 5.500 0 9-3.7 9-8.2S17.500 3 12 3zM8 11h.01M12 11h.01M16 11h.01"/>',
sim:'<path d="M7 3h7l4 4v14H6V4zM9 12h6v6H9z"/>',gear:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'};

// Message text and names come from strangers: they are only ever added as text nodes, never as HTML.
function h(tag,attrs,...kids){const e=document.createElement(tag);if(typeof attrs==='string')e.className=attrs;else if(attrs)for(const[k,v]of Object.entries(attrs)){if(v==null)continue;if(k==='style')e.style.cssText=v;else if(k==='class')e.className=v;else e[k]=v}
 for(const k of kids.flat())if(k!=null&&k!==false&&k!=='')e.append(k.nodeType?k:document.createTextNode(String(k)));return e}
function icon(n,s=22,color,w=1.8){const t=document.createElement('template');t.innerHTML=`<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;const e=t.content.firstChild;if(color)e.style.color=color;return e}

const load=(k,d=[])=>{try{const v=N.get(k,'');return v?JSON.parse(v):d}catch(e){return d}},save=(k,v)=>N.set(k,JSON.stringify(v));
const pref=(k,d)=>N.get(k,d),flag=(k,d='0')=>N.get(k,d)==='1';
const key=n=>{const d=String(n).replace(/\D/g,'');return d?d.slice(-9):String(n).trim().toLowerCase()};
const has=(k,a)=>load(k).includes(key(a));
function toggleIn(k,a){const l=load(k),x=key(a),i=l.indexOf(x);if(i<0)l.push(x);else l.splice(i,1);save(k,l);return i<0}

const LOC='ar-SA-u-ca-gregory-nu-latn';
const clock=d=>new Date(d).toLocaleTimeString(LOC,{hour:'numeric',minute:'2-digit'});
const dayName=d=>new Date(d).toLocaleDateString(LOC,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const full=d=>new Date(d).toLocaleString(LOC,{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit'});
function short(d){const a=new Date(d),b=new Date(),diff=(new Date(b.toDateString())-new Date(a.toDateString()))/864e5;
 if(diff===0)return clock(d);if(diff===1)return'أمس';if(diff<7)return a.toLocaleDateString(LOC,{weekday:'long'});return a.toLocaleDateString(LOC,{day:'numeric',month:'short'})}

let view='home',args={},stack=[],refreshList=null,toastTimer=0;
function go(v,a={}){closeSheet();if(v!==view||a.a!==args.a)stack.push([view,args]);if(['home','fav','contacts','settings'].includes(v))stack=v==='home'?[]:[['home',{}]];view=v;args=a;render()}
function back(){const[v,a]=stack.pop()||['home',{}];view=v;args=a;render()}
window.back=()=>{if(window.locked)return false;if(sheet.style.display==='flex'){closeSheet();return true}if(view!=='home'){back();return true}return false};
function render(){closeSheet();refreshList=null;app.replaceChildren();app.className='';app.style.cssText='';
 if((!N.hasPerms()||!N.isDefault())&&!window.skipped&&!['login','register','backup'].includes(view))return screens.permissions();
 (screens[view]||screens.home)()}
window.refresh=()=>{if(view==='chat'&&refreshList)return refreshList();const a=document.activeElement;if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA')){if(refreshList)refreshList();return}
 if(sheet.style.display==='flex')return;const s=app.querySelector('.scroll'),top=s?s.scrollTop:0;render();const n=app.querySelector('.scroll');if(n&&view!=='chat')n.scrollTop=top};
window.openPending=()=>{const p=N.pending();if(p)go('chat',{a:p})};
window.toast=m=>{const t=document.getElementById('toast');t.textContent=m;t.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.style.opacity=0,2600)};
const soon=what=>()=>toast((what||'هذي الميزة')+' ما هي جاهزة في هذه النسخة');

function closeSheet(){sheet.style.display='none'}
function openSheet(...kids){const b=sheet.firstChild;b.replaceChildren(h('div','grip'),...kids.flat().filter(Boolean));sheet.style.display='flex';b.scrollTop=0}
sheet.onclick=e=>{if(e.target===sheet)closeSheet()};

const on=v=>h('div','sw'+(v?' on':''));
function row(ic,title,sub,end,fn,color){const r=h('div','row',h('div',{class:'ic',style:color?'color:'+color:''},icon(ic,19)),h('div','grow',h('div',{class:'t one',style:color?'color:'+color:''},title),sub?h('div','s one',sub):null),end===undefined?icon('chev',17,'#8d8995'):end);if(fn)r.onclick=fn;return r}
function toggleRow(ic,title,sub,k,d='0'){return row(ic,title,sub,on(flag(k,d)),()=>{N.set(k,flag(k,d)?'0':'1');render()})}
const card=(...r)=>h('div','g card',...r);
const H=t=>h('div','h',t);
const menu=(title,items)=>openSheet(title?h('div',{class:'s',style:'text-align:center;margin-bottom:8px;white-space:pre-wrap'},title):null,card(...items.filter(Boolean).map(([ic,t,fn,color])=>row(ic,t,'',null,()=>{closeSheet();fn()},color))));
function ask(title,text,yes,fn,color){openSheet(h('div','c center',h('div',{class:'t',style:'font-size:16px;margin:4px 0 6px'},title),text?h('div','s',text):null),button(yes,'',()=>{closeSheet();fn()},'gold',color),button('إلغاء','',closeSheet,'g'))}
function button(t,ic,fn,cls='gold',color){const b=h('div',{class:'btn '+cls,style:color&&cls!=='gold'?'color:'+color:''},ic?icon(ic,19):null,h('span',null,t));b.onclick=fn;return b}
function rnd(ic,fn,cls='g',size=42,color){const b=h('div',{class:'round '+cls,style:`width:${size}px;height:${size}px`+(color?';color:'+color:'')},icon(ic,Math.round(size*.48)));if(fn)b.onclick=e=>{e.stopPropagation();fn()};return b}
function field(ic,placeholder,type='text',value=''){const i=h('input',{type,placeholder,value,autocomplete:'off'});const f=h('div','g field',icon(ic,19),i);f.input=i;return f}
function header(title,sub,...acts){return h('div','top r',rnd('back',back),h('div','grow',h('div','title one',title),sub?h('div','s one',sub):null),...acts)}
function page(top,...kids){const s=h('div','scroll',...kids);s.style.paddingTop='8px';app.append(top,s);return s}

let book=null,photos={};
function contacts(){if(!book){book=JSON.parse(N.contacts());photos={};for(const c of book)if(c.photo)photos[key(c.number)]=c.photo}return book}
function nameOf(a){const c=contacts().find(c=>key(c.number)===key(a));return c?c.name:a}
function avatar(a,name,size=44){contacts();const p=photos[key(a)];const letter=/^[+\d(]/.test(name)?icon('user',Math.round(size*.5)):name.trim().charAt(0);
 return h('div',{class:'av',style:`width:${size}px;height:${size}px;font-size:${Math.round(size*.42)}px`},p?h('img',{src:'/photo?u='+encodeURIComponent(p),alt:''}):letter)}
function myAvatar(size){const v=pref('profileV','');return h('div',{class:'av',style:`width:${size}px;height:${size}px`},v?h('img',{src:'/user/profile.jpg?'+v,alt:''}):icon('user',Math.round(size*.5)))}
const ltr=t=>h('bdi',{dir:'ltr'},t);

// Long press and horizontal swipe on one element.
function hold(node,onHold,onSwipe){let t=0,x=0,y=0,dx=0,fired=false;
 node.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY;dx=0;fired=false;clearTimeout(t);if(onHold)t=setTimeout(()=>{fired=true;onHold()},480)},{passive:true});
 node.addEventListener('touchmove',e=>{const mx=e.touches[0].clientX-x,my=e.touches[0].clientY-y;if(Math.abs(mx)>9||Math.abs(my)>9)clearTimeout(t);if(onSwipe&&Math.abs(mx)>Math.abs(my)*1.5){dx=Math.max(-90,Math.min(90,mx));node.style.transform=`translateX(${dx}px)`}},{passive:true});
 const end=e=>{clearTimeout(t);node.style.transform='';if(fired&&e.cancelable)e.preventDefault();if(Math.abs(dx)>55)onSwipe(dx);dx=0};
 node.addEventListener('touchend',end);node.addEventListener('touchcancel',end);
 node.addEventListener('contextmenu',e=>{e.preventDefault();if(onHold&&!fired){fired=true;onHold()}})}

// Trash: messages are copied into app storage for 30 days, then removed from the phone.
function trashAll(msgs){if(!N.isDefault()){toast('اجعل التطبيق تطبيق الرسائل الافتراضي أولاً');return false}
 const before=load('trash'),t=before.concat(msgs.map(m=>({a:m.a,body:m.body,date:m.date,type:m.type,at:Date.now()})));save('trash',t);
 let failed=0;for(const m of msgs)if(!N.delete(String(m.id))){failed++;t.splice(t.findIndex((x,i)=>i>=before.length&&x.date===m.date&&x.body===m.body),1)}
 if(failed){save('trash',t);toast('تعذر حذف '+failed)}return !failed}
const deleteThread=a=>ask('حذف المحادثة؟','تروح لسلة المحذوفات وتقدر ترجعها خلال 30 يوم','حذف المحادثة',()=>{if(trashAll(JSON.parse(N.messages(a)))){toast('انحذفت المحادثة');if(view==='chat'||view==='contact')go('home');else render()}});
function block(a){if(has('blockedKeys',a)){const l=load('blocked').filter(x=>key(x)!==key(a));save('blocked',l);save('blockedKeys',l.map(key));toast('انفك الحظر');render();return}
 ask('حظر '+nameOf(a)+'؟','رسائله الجديدة ما توصلك وتنحفظ في قسم المحجوبة','حظر',()=>{const l=load('blocked');l.push(a);save('blocked',l);save('blockedKeys',l.map(key));toast('تم الحظر');go('home')})}
const screens={};
