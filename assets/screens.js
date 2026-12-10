'use strict';
screens.permissions=()=>{
 const need=!N.hasPerms()||!N.isDefault();
 page(h('div'),h('div','c center',h('div',{class:'round gold',style:'width:96px;height:96px;margin:40px 0 20px'},icon('shield',48)),h('div',{class:'title',style:'font-size:23px'},'خطوة أخيرة'),h('div',{class:'s',style:'margin:6px 0 20px'},'عشان يشتغل التطبيق نحتاج هالأذونات')),
  card(row('mail','الرسائل SMS','لإرسال واستقبال رسائلك',on(N.hasPerms())),row('users','جهات الاتصال','لعرض أسماء المرسلين',on(N.hasPerms())),row('bell','الإشعارات','لتنبيهك بالرسائل الجديدة',on(N.hasPerms()))),
  h('div',{style:'height:50px'}),button('تعيينه تطبيق الرسائل الافتراضي','check',()=>need?N.setup():go('home')),button('ليس الآن','',()=>{window.skipped=true;go('home')},'g'),
  h('div',{class:'s',style:'text-align:center;margin-top:12px'},'ملاحظة: رسائل الوسائط MMS (الصور) ما تنعرض في هذه النسخة'))};

function threads(){const pins=load('pins'),arch=load('archived'),unread=load('unreadMark');
 const list=JSON.parse(N.threads());let changed=false;
 for(const t of list){const k=key(t.a);t.pinned=pins.includes(k);if(arch.includes(k)&&t.unread){arch.splice(arch.indexOf(k),1);changed=true}t.archived=arch.includes(k);t.marked=unread.includes(k)}
 if(changed)save('archived',arch);return list.sort((a,b)=>(b.pinned-a.pinned)||(b.date-a.date))}

function nav(cur){const it=(v,ic,t)=>{const d=h('div',v===cur?'on':'',icon(ic,23),t);d.onclick=()=>go(v);return d};const f=h('div','fab gold',icon('edit',26));f.onclick=()=>go('new');
 return h('div','bottom',h('div','g nav',it('home','chat','الرسائل'),it('fav','star','المفضلة'),f,it('contacts','users','جهات الاتصال'),it('settings','gear','الإعدادات')))}

function threadRow(t){const muted=has('muted',t.a),star=has('favPeople',t.a),draft=pref('draft_'+key(t.a),'');
 const end=h('div','c',h('div','s',short(t.date)),t.unread?h('div','badge gold',t.unread):t.marked?h('div','badge gold',' '):null);end.style.cssText='align-items:flex-end;gap:5px';
 const face=h('div',{style:'position:relative;flex:none;overflow:visible'},avatar(t.a,t.name,50),star?h('span','favstar','★'):null);
 const item=h('div','g item',face,h('div','grow',h('div','r',h('div','t one',t.name),t.pinned?icon('pin',13,'#ffd88f'):null,muted?icon('mute',13,'#8d8995'):null),
  h('div',{class:'s one',style:t.unread?'color:#fff':''},draft?'مسودة: '+draft:t.body)),end,icon('chev',16,'#8d8995'));
 const wrap=h('div','sheetrow');const act=(ic,label,fn)=>{const d=h('div',null,icon(ic,21),label);d.onclick=fn;return d};
 let open=false;const acts=h('div','swipeacts',act('trash','حذف',()=>deleteThread(t.a)),act(muted?'bell':'mute',muted?'صوت':'كتم',()=>{toggleIn('muted',t.a);render()}),act('pin',t.pinned?'إلغاء':'تثبيت',()=>{toggleIn('pins',t.a);render()}));
 const setOpen=v=>{open=v;item.style.transform=v?'translateX(190px)':'';acts.style.visibility=v?'visible':'hidden'};acts.style.visibility='hidden';
 item.onclick=()=>{if(open)setOpen(false);else go('chat',{a:t.a})};
 hold(item,()=>menu(t.name,[['pin',t.pinned?'إلغاء التثبيت':'تثبيت',()=>{toggleIn('pins',t.a);render()}],['mute',muted?'إلغاء الكتم':'كتم الإشعارات',()=>{toggleIn('muted',t.a);render()}],
   ['checks',t.unread||t.marked?'تحديد كمقروءة':'تحديد كغير مقروءة',()=>{if(t.unread||t.marked){markRead(t.a)}else toggleIn('unreadMark',t.a);render()}],
   ['archive',t.archived?'إلغاء الأرشفة':'أرشفة',()=>{toggleIn('archived',t.a);render()}],['block',has('blockedKeys',t.a)?'إلغاء الحظر':'حظر',()=>block(t.a)],['trash','حذف المحادثة',()=>deleteThread(t.a),'#ff8a7a']]),
  dx=>setOpen(dx>0));
 wrap.append(acts,item);return wrap}
function markRead(a){N.markRead(a);const u=load('unreadMark'),i=u.indexOf(key(a));if(i>=0){u.splice(i,1);save('unreadMark',u)}}

let filter='all';
screens.home=()=>{
 const all=threads(),count=all.reduce((n,t)=>n+t.unread,0),notes=count+load('held').length;
 const bell=rnd('bell',()=>go('notifications'),'g',42);if(notes){bell.style.overflow='visible';bell.append(h('div','reddot',notes))}
 const me=myAvatar(42);me.onclick=()=>go('profile');
 const list=h('div'),q=field('search','البحث في الرسائل...');q.input.readOnly=true;q.onclick=()=>go('search');
 const chips=h('div','chips'),chip=(v,t,lead)=>{const c=h('div','chip '+(filter===v?'gold':'g'),lead,h('span',null,t));c.onclick=()=>{filter=v;render()};return c};
 const small=(ic,fn)=>{const c=h('div','chip g',icon(ic,19));c.style.flex='0 0 46px';c.onclick=fn;return c};
 chips.append(small('clock',()=>go('schedule')),chip('fav','المفضلة',icon('star',15)),chip('unread','غير مقروءة',h('i','ydot')),chip('all','الكل',icon('chat',16)),small('sliders',homeMenu));
 const hero=h('div',{style:'position:relative'},h('img',{class:'hero',src:'hero.jpg',alt:'الرسائل'}),h('div','homebar',rnd('more',homeMenu,'g',42),bell,h('div','grow'),me));
 const s=h('div','scroll',hero,q,chips,list);s.style.padding='0 12px 18px';app.append(s,nav('home'));
 refreshList=null;
 let rows=all.filter(t=>!t.archived&&!has('blockedKeys',t.a));if(filter==='unread')rows=rows.filter(t=>t.unread||t.marked);if(filter==='fav')rows=rows.filter(t=>has('favPeople',t.a));
 lazy(s,list,rows,threadRow);
 if(!rows.length)list.append(h('div',{class:'s',style:'text-align:center;margin-top:30px'},'لا توجد رسائل هنا'))};

function homeMenu(){menu('',[['users','مجموعة جديدة',soon('المجموعات')],['checks','تحديد الكل كمقروء',()=>{for(const t of threads())if(t.unread||t.marked)markRead(t.a);render()}],['archive','الأرشيف',()=>go('archive')],['star','الرسائل المفضلة',()=>go('fav')],
 ['clock','الرسائل المجدولة',()=>go('schedule')],['block','الحظر والفلترة',()=>go('block')],['trash','سلة المحذوفات',()=>go('trash')],['gear','الإعدادات',()=>go('settings')]])}

// ---- chat ----
let emojiOpen=false,reply='',selected=null,limit=60,sim=-1,findText='';
function sims(){try{return JSON.parse(N.sims())}catch(e){return[]}}
function mark(m){if(m.type===1)return null;if(m.type===5)return h('span',{style:'color:#b3261e;font-weight:700'},'فشل ⚠');if(m.type!==2)return icon('clock',12);return m.status===0?icon('checks',16,'#3d2a08',2.4):icon('check',14,'#3d2a08',2.4)}
function sendText(a,text){N.send(a,text,sim)}
screens.chat=()=>{
 const a=args.a,name=nameOf(a),dk=key(a);if(args.fresh!==false){reply='';selected=null;limit=60;findText='';emojiOpen=false;args.fresh=false;sim=+pref('sim_'+dk,pref('sim','-1'))}
 if(!window.away&&!window.locked)markRead(a);app.className='chat';wall(a);
 let msgs=JSON.parse(N.messages(a));
 const who=h('div','r grow',avatar(a,name,46),h('div','grow',h('div',{class:'t one',style:'font-size:16px'},name),name!==a?h('div','s one',ltr(a)):null));who.onclick=()=>go('contact',{a});
 const top=h('div','top r',rnd('back',goBack),who,isName(a)?null:rnd('phone',()=>N.call(a)),rnd('more',()=>chatMenu(a,msgs)));top.style.gap='8px';
 const list=h('div','msgs'),s=h('div','scroll',list);app.append(top);
 const pin=load('pinMsg',{})[dk];if(pin){const p=h('div',{class:'g item',style:'margin:8px 12px 0;padding:8px 13px;border-radius:16px'},icon('pin',16,'#ffd88f'),h('div','s one grow','رسالة مثبتة: '+pin.body),icon('x',15));p.onclick=()=>{const m=load('pinMsg',{});delete m[dk];save('pinMsg',m);render()};app.append(p)}
 app.append(s);
 const draw=()=>{list.replaceChildren();let shown=findText?msgs.filter(m=>m.body.toLowerCase().includes(findText)):msgs;
  if(shown.length>limit){const more=h('div','g day','عرض الأقدم');more.onclick=()=>{limit+=150;draw()};list.append(more);shown=shown.slice(-limit)}
  let day='';for(const m of shown){const d=dayName(m.date);if(d!==day){day=d;list.append(h('div','g day',d))}
   const mine=m.type!==1,b=h('div','bubble '+(mine?'gold mine':'g theirs')+(selected&&selected.has(m.id)?' sel':''),h('div',onlyEmoji(m.body)?'jumbo':null,m.body),h('div','meta',h('span',null,clock(m.date)),mark(m)));
   b.onclick=()=>{if(selected){selected.has(m.id)?selected.delete(m.id):selected.add(m.id);if(!selected.size)selected=null;bottom();draw()}else if(m.type===5)ask('فشل الإرسال','تبي ترسلها مرة ثانية؟','إعادة الإرسال',()=>{N.delete(String(m.id));sendText(a,m.body);render()})};
   hold(b,()=>{if(!selected)msgMenu(a,name,m,draw,bottom)},()=>{reply=m.body.slice(0,60);bottom()});list.append(mine?b:h('div','incoming',avatar(a,name,36),b))}
  if(!msgs.length)list.append(h('div','g day','ابدأ المحادثة'))};
 const foot=h('div','bottom');app.append(foot);
 const bottom=()=>{foot.replaceChildren();
  if(selected){foot.append(h('div','r',h('div','grow t',selected.size+' محددة'),rnd('copy',()=>{N.copy(msgs.filter(m=>selected.has(m.id)).map(m=>m.body).join('\n'));toast('تم النسخ');selected=null;bottom();draw()}),
    rnd('trash',()=>ask('حذف الرسائل المحددة؟','تروح لسلة المحذوفات','حذف',()=>{trashAll(msgs.filter(m=>selected.has(m.id)));selected=null;render()}),'g',42,'#ff8a7a'),rnd('x',()=>{selected=null;bottom();draw()})));return}
  if(isName(a)){foot.append(h('div',{class:'s',style:'text-align:center;padding:10px'},'هذا مرسل باسم، ما تقدر ترد عليه'));return}
  if(reply){const q=h('div',{class:'g item',style:'padding:8px 13px;border-radius:16px;margin-bottom:7px'},icon('reply',16,'#ffd88f'),h('div','s one grow',reply),icon('x',15));q.onclick=()=>{reply='';bottom()};foot.append(q)}
  const input=h('textarea',{rows:1,placeholder:'اكتب رسالتك...',value:pref('draft_'+dk,'')});
  const grow=()=>{input.style.height='28px';input.style.height=Math.min(96,input.scrollHeight)+'px'};
  const count=h('div','segs');const parts=()=>{const n=input.value?N.segments(input.value):1;count.textContent=n>1?'بتنرسل على '+n+' رسائل SMS':''};
  input.oninput=()=>{setPref('draft_'+dk,input.value);grow();parts()};
  const text=()=>{let t=input.value.trim();if(t&&reply)t='↩ «'+reply+'»\n'+t;return t};
  const clear=()=>{reply='';input.value='';setPref('draft_'+dk,'')};
  const send=rnd('send',()=>{const t=text();if(!t)return;if(!N.isDefault()||!N.hasPerms())return toast('فعّل التطبيق كتطبيق الرسائل الافتراضي أولاً');clear();sendText(a,t);render()},'gold',50);
  hold(send,()=>{const t=text();if(!t)return toast('اكتب الرسالة ثم اضغط مطولاً للجدولة');scheduleSheet(a,t,()=>{clear();bottom()})});
  const mic=rnd('mic',soon('الرسائل الصوتية'),'g',50);
  const emo=icon('smile',26,emojiOpen?'#fff':null);emo.onclick=()=>{emojiOpen=!emojiOpen;if(document.activeElement)document.activeElement.blur();bottom()};
  input.onfocus=()=>{if(emojiOpen){emojiOpen=false;const p=foot.querySelector('.epanel');if(p)p.remove()}};
  // inserted at the cursor; a sticker goes on its own lines
  const add=e=>{const a0=input.selectionStart,b0=input.selectionEnd;if(e.includes('\n')&&a0&&input.value[a0-1]!=='\n')e='\n'+e;input.setRangeText(e,a0,b0,'end');input.oninput()};
  const erase=()=>{const at=input.selectionStart;if(input.selectionEnd>at)input.setRangeText('');else{const head=[...new Intl.Segmenter().segment(input.value.slice(0,at))];const last=head.pop();if(last)input.setRangeText('',last.index,at,'end')}input.oninput()};
  const sl=sims(),extra=icon('image',25);extra.onclick=()=>menu('',[['image','إرسال صورة',soon('إرسال الصور MMS')],['mic','رسالة صوتية',soon('الرسائل الصوتية')],['clock','جدولة الرسالة',()=>{const t=text();if(!t)return toast('اكتب الرسالة أولاً');scheduleSheet(a,t,()=>{clear();bottom()})}],
    sl.length>1&&['sim','اختيار الشريحة',()=>simSheet(dk)]]);
  foot.append(count,h('div','inbar',send,mic,h('div','g box',emo,extra,input)));grow();parts();
  if(emojiOpen){foot.append(emojiPanel(add,erase,()=>{emojiOpen=false;bottom()}));s.scrollTop=s.scrollHeight}};
 draw();bottom();s.scrollTop=s.scrollHeight;
 refreshList=()=>{const end=s.scrollHeight-s.scrollTop-s.clientHeight<60;msgs=JSON.parse(N.messages(a));if(!window.away&&!window.locked)markRead(a);draw();if(end)s.scrollTop=s.scrollHeight}};

function wall(a){const w=load('wallBy',{})[key(a)]||pref('wall','');const dim=+pref('dim','40')/100;
 if(w==='gallery')app.style.background=`linear-gradient(rgba(0,0,0,${dim}),rgba(0,0,0,${dim})),url("/user/wall.jpg?${pref('wallV','')}") center/cover`;else if(w&&WALLS[w])app.style.background=WALLS[w];
 document.documentElement.style.setProperty('--fs',pref('font','14.5')+'px')}

function msgMenu(a,name,m,draw,bottom){const k=key(a),mine=m.type!==1;
 menu(m.body.slice(0,80),[['info','معلومات الرسالة',()=>go('info',{a,id:m.id}),'#ffd88f'],['reply','رد',()=>{reply=m.body.slice(0,60);bottom()}],['copy','نسخ',()=>{N.copy(m.body);toast('تم النسخ')}],['forward','إعادة توجيه',()=>go('new',{forward:m.body})],
  ['star','إضافة للمفضلة',()=>{const f=load('fav');f.unshift({a,body:m.body,date:m.date});save('fav',f);toast('انضافت للمفضلة')}],['pin','تثبيت',()=>{const p=load('pinMsg',{});p[k]={body:m.body.slice(0,80)};save('pinMsg',p);render()}],['check','تحديد',()=>{selected=new Set([m.id]);bottom();draw()}],
  mine&&['edit','تعديل لدى الجميع',soon('التعديل لدى الجميع')],['trash','حذف عندي',()=>{if(trashAll([m]))toast('راحت لسلة المحذوفات');render()},'#ff8a7a'],mine&&['trash','حذف لدى الجميع',soon('الحذف لدى الجميع'),'#ff8a7a']])}

function chatMenu(a,msgs){const muted=has('muted',a);menu(nameOf(a),[['user','بيانات جهة الاتصال',()=>go('contact',{a})],
 ['search','بحث في المحادثة',()=>{const q=field('search','ابحث...');openSheet(q,button('بحث','search',()=>{findText=q.input.value.trim().toLowerCase();closeSheet();render()}),button('إلغاء البحث','',()=>{findText='';closeSheet();render()},'g'));q.input.focus()}],
 [muted?'bell':'mute',muted?'إلغاء الكتم':'كتم الإشعارات',()=>{toggleIn('muted',a);toast(muted?'رجعت الإشعارات':'انكتمت')}],['image','خلفية هذه المحادثة',()=>go('profile',{a})],['clock','الرسائل المجدولة',()=>go('schedule')],
 ['block',has('blockedKeys',a)?'إلغاء الحظر':'حظر',()=>block(a)],['trash','حذف المحادثة',()=>deleteThread(a),'#ff8a7a']])}

function simSheet(dk){openSheet(H('أرسل من'),card(...sims().map(s=>row('sim',s.name,s.number||'',sim===s.id?icon('check',19,'#ffd88f'):null,()=>{sim=s.id;setPref('sim_'+dk,String(s.id));closeSheet();toast('بنرسل من '+s.name)}))))}
function pad2(n){return String(n).padStart(2,'0')}
const localValue=d=>`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
function scheduleSheet(a,text,done){const when=field('clock','','datetime-local',localValue(new Date(Date.now()+36e5)));
 openSheet(H('جدولة الإرسال إلى '+nameOf(a)),h('div',{class:'s',style:'margin:0 6px 10px;white-space:pre-wrap'},text),when,button('جدولة الإرسال','clock',()=>{const at=new Date(when.input.value).getTime();if(!(at>Date.now()+3e4))return toast('اختر وقت في المستقبل');N.schedule(a,text,at,sim);closeSheet();done();toast('تنرسل '+full(at))}))}

screens.info=()=>{const a=args.a,m=JSON.parse(N.messages(a)).find(m=>m.id===args.id);if(!m)return goBack();const mine=m.type!==1;
 const st=(ic,t,d,c)=>row(ic,t,d,null,null,c);
 page(header('معلومات الرسالة'),h('div','msgs',h('div','bubble '+(mine?'gold mine':'g theirs'),h('div',null,m.body),h('div','meta',clock(m.date),mark(m)))),H('التفاصيل'),
  mine?card(m.type===5?st('x','فشل الإرسال',full(m.date),'#ff8a7a'):m.type!==2?st('clock','قيد الإرسال',full(m.date)):null,m.type===2&&m.status===0?st('checks','وصلت للمستلم',m.delivered?full(m.delivered):'أكدت الشبكة وصولها'):null,m.type===2?st('check','أُرسلت',full(m.sent||m.date)):null)
      :card(st('checks','استلمتها',full(m.date)),m.sent?st('check','أرسلها',full(m.sent)):null),
  H('معلومات إضافية'),card(row('user',mine?'المستلم':'المرسل',nameOf(a),null),row('phone','الرقم',ltr(a),null),row('mail','النوع','رسالة SMS',null),row('edit','عدد الأحرف',String(m.body.length),null)),
  H('دليل العلامات'),card(st('check','صح واحد','أُرسلت من جوالك'),st('checks','صحين','أكدت شبكة المستلم وصولها (إذا الشبكة تدعم)'),st('clock','ساعة','قيد الإرسال')))};

// ---- new message, contacts, contact ----
function openChat(a,forward){if(forward)setPref('draft_'+key(a),forward);go('chat',{a})}
function peopleList(box,q,pick,actions){box.replaceChildren();const cs=contacts().filter(c=>!q||(c.name+' '+c.number).toLowerCase().includes(q));
 const num=digits(q).replace(/[\s()-]/g,'');if(/^\+?\d{3,}$/.test(num))box.append(card(row('mail','إرسال إلى '+num,'رقم جديد',icon('chev',17),()=>pick(num))));
 const shown=cs.slice(0,q?60:150);let letter='',group=null;
 for(const c of shown){/* search narrows the rest */const l=c.name.trim().charAt(0).toUpperCase();if(l!==letter){letter=l;box.append(H(l));group=card();box.append(group)}
  const r=h('div','row',avatar(c.number,c.name,40),h('div','grow',h('div','t one',c.name),h('div','s one',ltr(c.number))),actions?[rnd('mail',()=>pick(c.number),'gold',34),rnd('phone',()=>N.call(c.number),'g',34)]:null);r.onclick=()=>actions?go('contact',{a:c.number}):pick(c.number);group.append(r)}
 if(!cs.length)box.append(h('div',{class:'s',style:'text-align:center;margin-top:24px'},'لا توجد جهات اتصال'))}
screens.new=()=>{const q=field('user','إلى: اكتب اسم أو رقم'),box=h('div'),forward=args.forward;
 const quick=h('div',{style:'display:flex;justify-content:space-around;margin:4px 0'});for(const t of threads().slice(0,5)){const d=h('div','c center',avatar(t.a,t.name,52),h('div',{class:'s one',style:'max-width:62px'},t.name.split(' ')[0]));d.onclick=()=>openChat(t.a,forward);quick.append(d)}
 const two=h('div','r',button('مجموعة جديدة','users',soon('المجموعات'),'g'),button('جهة اتصال','plus',()=>N.addContact(''),'g'));two.childNodes.forEach(n=>n.style.flex='1');
 page(header(forward?'إعادة توجيه':'رسالة جديدة'),q,two,H('الأكثر مراسلة'),quick,box);
 refreshList=()=>peopleList(box,q.input.value.trim().toLowerCase(),a=>openChat(a,forward));q.input.oninput=refreshList;refreshList()};
screens.contacts=()=>{book=null;const q=field('search','ابحث بالاسم أو الرقم...'),box=h('div');
 const s=page(header('جهات الاتصال',contacts().length+' جهة',rnd('plus',()=>N.addContact(''),'gold')),q,box);app.append(nav('contacts'));
 refreshList=()=>peopleList(box,q.input.value.trim().toLowerCase(),a=>openChat(a),true);q.input.oninput=refreshList;refreshList()};
screens.contact=()=>{const a=args.a,name=nameOf(a),known=name!==a;
 const quick=(ic,t,fn,cls)=>h('div','c center',rnd(ic,fn,cls||'g',52),h('div','s',t));
 const q=h('div',{style:'display:flex;gap:22px;justify-content:center;margin-top:14px'},quick('mail','رسالة',()=>go('chat',{a}),'gold'),quick('phone','اتصال',()=>N.call(a)),quick(has('muted',a)?'bell':'mute',has('muted',a)?'صوت':'كتم',()=>{toggleIn('muted',a);render()}),quick('copy','نسخ',()=>{N.copy(a);toast('انتسخ الرقم')}));
 const own=load('avatars',{})[key(a)],pick=()=>N.pickImage('contact:'+a);
 const face=h('div',{style:'position:relative'},avatar(a,name,104),h('div',{style:'position:absolute;left:-4px;bottom:0'},rnd('camera',pick,'gold',36)));face.onclick=pick;
 const drop=own?button('إزالة الصورة المخصصة','x',()=>{const m=load('avatars',{});delete m[key(a)];save('avatars',m);N.removeAvatar(a);render()},'g'):null;
 page(header('بيانات جهة الاتصال','',rnd('edit',()=>N.addContact(a))),h('div','c center',face,h('div',{style:'font-size:19px;font-weight:700;margin-top:9px'},name),known?h('div','s',ltr(a)):null,q),drop,
  H('الإعدادات'),card(row('image','خلفية خاصة لهذه المحادثة','',undefined,()=>go('profile',{a})),row('bell','نغمة الإشعارات','لكل الرسائل',undefined,()=>N.sound()),row('star','إضافة للمفضلة','',on(has('favPeople',a)),()=>{toggleIn('favPeople',a);render()})),
  h('div',{style:'height:10px'}),card(row('block',has('blockedKeys',a)?'إلغاء حظر جهة الاتصال':'حظر جهة الاتصال','',undefined,()=>block(a)),row('trash','حذف المحادثة','',undefined,()=>deleteThread(a),'#ff8a7a')))};

// ---- lists ----
screens.fav=()=>{const people=h('div',{style:'display:flex;gap:14px;overflow-x:auto;padding:2px'});const keys=load('favPeople');
 for(const t of threads().filter(t=>keys.includes(key(t.a)))){const d=h('div','c center',avatar(t.a,t.name,62),h('div','s',t.name.split(' ')[0]));d.onclick=()=>go('chat',{a:t.a});people.append(d)}
 const f=load('fav');page(header('المفضلة'),H('أشخاص'),people.childNodes.length?people:h('div','s','أضف أشخاص من بيانات جهة الاتصال'),H('رسائل محفوظة'),
  f.map((m,i)=>{const e=h('div','g item',avatar(m.a,nameOf(m.a)),h('div','grow',h('div','t one',nameOf(m.a)),h('div','s one',m.body+' · '+short(m.date))),icon('star',19,'#ffd88f'));e.onclick=()=>menu(m.body,[['chat','فتح المحادثة',()=>go('chat',{a:m.a})],['copy','نسخ',()=>N.copy(m.body)],['x','إزالة من المفضلة',()=>{f.splice(i,1);save('fav',f);render()},'#ff8a7a']]);return e}),
  f.length?null:h('div','s','اضغط مطولاً على أي رسالة لإضافتها'));app.append(nav('fav'))};
screens.search=()=>{const q=field('search','ابحث في كل الرسائل...'),box=h('div');let all=null;page(header('البحث'),q,box);
 refreshList=()=>{const v=q.input.value.trim().toLowerCase();box.replaceChildren();if(v.length<2){box.append(h('div','s','اكتب حرفين على الأقل'));return}
  all=all||JSON.parse(N.all());const found=all.filter(m=>(m.body+' '+nameOf(m.a)+' '+m.a).toLowerCase().includes(v)).reverse();box.append(H('الرسائل ('+found.length+')'));
  for(const m of found.slice(0,80)){const e=h('div','g item',avatar(m.a,nameOf(m.a)),h('div','grow',h('div','t one',nameOf(m.a)),h('div','s one',m.body)),h('div','s',short(m.date)));e.onclick=()=>go('chat',{a:m.a});box.append(e)}};
 q.input.oninput=refreshList;refreshList();q.input.focus()};
screens.notifications=()=>{const items=[];for(const t of threads())if(t.unread)items.push({ic:'mail',c:'#ffd88f',t:'رسالة من '+t.name,s:t.body,d:t.date,fn:()=>go('chat',{a:t.a})});
 for(const m of load('held'))items.push({ic:'block',c:'#ff8a7a',t:'رسالة محجوبة',s:m.a,d:m.date,fn:()=>go('block')});
 for(const m of JSON.parse(N.failed()))items.push({ic:'x',c:'#ff8a7a',t:'فشل إرسال رسالة',s:nameOf(m.a),d:m.date,fn:()=>go('chat',{a:m.a})});
 items.sort((a,b)=>b.d-a.d);page(header('الإشعارات',items.length?items.length+' جديدة':'',rnd('checks',()=>{for(const t of threads())if(t.unread)markRead(t.a);render()})),
  items.map(x=>{const e=h('div','g item',h('div',{class:'ic',style:'color:'+x.c},icon(x.ic,20)),h('div','grow',h('div','t one',x.t),h('div','s one',x.s)),h('div','s',short(x.d)));e.onclick=x.fn;return e}),items.length?null:h('div',{class:'s',style:'text-align:center;margin-top:30px'},'ما فيه إشعارات جديدة'))};
screens.archive=()=>{const rows=threads().filter(t=>t.archived);page(header('الأرشيف','محادثات مخفية من الرئيسية'),rows.map(t=>{const e=h('div','g item',avatar(t.a,t.name),h('div','grow',h('div','t one',t.name),h('div','s one',t.body)),rnd('restore',()=>{toggleIn('archived',t.a);render()},'gold',36),rnd('trash',()=>deleteThread(t.a),'g',36,'#ff8a7a'));e.onclick=()=>go('chat',{a:t.a});return e}),
 rows.length?button('إلغاء أرشفة الكل','archive',()=>{save('archived',[]);render()},'g'):h('div',{class:'s',style:'text-align:center;margin-top:30px'},'الأرشيف فاضي'),h('div',{class:'s',style:'text-align:center;margin-top:12px'},'المحادثة المؤرشفة ترجع للرئيسية إذا وصلتك رسالة جديدة'))};
screens.trash=()=>{const t=load('trash').filter(m=>Date.now()-m.at<30*864e5);save('trash',t);
 const restore=list=>{if(!N.isDefault())return toast('اجعل التطبيق هو الافتراضي أولاً');const left=t.filter(m=>!(list.includes(m)&&N.restore(JSON.stringify(m))));save('trash',left);toast('تم الاسترجاع');render()};
 const box=h('div'),q=field('search','بحث في المحذوفات...');
 refreshList=()=>{const v=q.input.value.trim().toLowerCase();box.replaceChildren(...t.filter(m=>!v||(m.body+nameOf(m.a)+m.a).toLowerCase().includes(v)).slice().reverse().slice(0,200).map(m=>h('div','g item',avatar(m.a,nameOf(m.a)),h('div','grow',h('div','t one',nameOf(m.a)),h('div','s one',m.body),h('div',{class:'s',style:'color:#ff9a8f'},'باقي '+Math.max(1,Math.ceil(30-(Date.now()-m.at)/864e5))+' يوم')),
   rnd('restore',()=>restore([m]),'gold',36),rnd('trash',()=>ask('حذف نهائي؟','ما تقدر ترجعها بعدين','حذف نهائي',()=>{t.splice(t.indexOf(m),1);save('trash',t);render()}),'g',36,'#ff8a7a'))))};
 page(header('سلة المحذوفات','تُحذف نهائياً بعد 30 يوم'),q,box,t.length?[button('استرجاع الكل','restore',()=>restore(t.slice())),button('تفريغ السلة','trash',()=>ask('تفريغ السلة؟',t.length+' رسالة بتنحذف نهائياً وما ترجع','تفريغ',()=>{save('trash',[]);render()}),'g','#ff8a7a')]:h('div',{class:'s',style:'text-align:center;margin-top:30px'},'السلة فارغة'));
 q.input.oninput=refreshList;refreshList()};
screens.block=()=>{const b=load('blocked'),held=load('held');const nb=()=>{const f=field('phone','اكتب الرقم أو اسم المرسل');openSheet(H('حظر رقم جديد'),f,button('حظر','block',()=>{const v=digits(f.input.value.trim());if(!v)return;b.push(v);save('blocked',b);save('blockedKeys',b.map(key));render()}))};
 page(header('الحظر والفلترة'),card(toggleRow('shield','منع الأرقام غير المحفوظة','رسائلها تنحفظ هنا بدون تنبيه','blockUnknown'),toggleRow('lock','السماح برموز التحقق','حتى لا تفوتك أكواد البنوك','allowCodes','1'),toggleRow('bell','إشعار عند حجب رسالة','','notifyHeld')),
  H('الأشخاص المحظورون'),b.length?card(...b.map((a,i)=>row('block',nameOf(a),'',h('div',{class:'g',style:'border-radius:14px;padding:6px 11px;font-size:11px'},'إلغاء الحظر'),()=>{b.splice(i,1);save('blocked',b);save('blockedKeys',b.map(key));render()},'#ff8a7a'))):h('div','s','ما فيه محظورين'),
  button('حظر رقم جديد','plus',nb),H('رسائل محجوبة ('+held.length+')'),held.length?[card(...held.slice().reverse().slice(0,100).map(m=>row('mail',nameOf(m.a),m.body,h('div','s',short(m.date)),()=>menu(m.a+'\n'+full(m.date)+'\n\n'+m.body,[['copy','نسخ',()=>N.copy(m.body)]])))),button('مسح المحجوبة','trash',()=>ask('مسح كل المحجوبة؟','تنحذف نهائياً','مسح',()=>{save('held',[]);render()}),'g','#ff8a7a')]:null)};
screens.schedule=()=>{const list=JSON.parse(N.scheduled()).sort((a,b)=>a.at-b.at);
 page(header('جدولة الرسائل','اكتبها الآن وترسل في وقتها'),H('القادمة'),list.map(x=>h('div','g item',avatar(x.a,nameOf(x.a)),h('div','grow',h('div','t one',nameOf(x.a)),h('div','s one',x.body),h('div',{class:'s',style:'color:#ffd88f'},full(x.at))),rnd('trash',()=>ask('إلغاء الرسالة المجدولة؟',x.body,'إلغاء الإرسال',()=>{N.unschedule(x.id);render()}),'g',36,'#ff8a7a'))),
  list.length?null:h('div','s','ما فيه رسائل مجدولة'),button('رسالة مجدولة جديدة','clock',()=>go('new')),h('div',{class:'s',style:'text-align:center;margin-top:10px'},'افتح المحادثة، اكتب رسالتك، ثم اضغط مطولاً على زر الإرسال'))};
