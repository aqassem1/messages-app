'use strict';
let CONTACTS=[],LOG=[],BYKEY=new Map(),view='con',args=null,stack=[],locked=false;
function loadData(){CONTACTS=JSON.parse(N.contacts());LOG=JSON.parse(N.log(1000));BYKEY=new Map();for(const c of CONTACTS)for(const p of c.nums)BYKEY.set(key(p.n),c)}
const byNum=n=>BYKEY.get(key(n));
const nameOf=(n,fallback)=>{const c=byNum(n);return c?c.name:fallback||n||'رقم خاص'};
const blocked=()=>load('blockList'),isBlocked=n=>blocked().some(x=>key(x)===key(n));
function block(n){if(!key(n))return;if(!isBlocked(n))save('blockList',[n,...blocked()]);toast('انحظر الرقم')}
function unblock(n){save('blockList',blocked().filter(x=>key(x)!==key(n)));toast('انفك الحظر')}
const call=n=>{if(n)N.place(n)};
const addNote=(n,name,text)=>save('notes',[{id:Date.now(),n,name,t:Date.now(),text},...load('notes')]);
function remindSheet(n,name,after){const at=(m,t)=>opt(t,()=>{N.remind(n,name,Date.now()+m*60000,'تذكير بالاتصال');toast('بذكرك '+t);after&&after()},'','bell');
 const tomorrow=()=>{const d=new Date();d.setDate(d.getDate()+1);d.setHours(10,0,0,0);N.remind(n,name,+d,'تذكير بالاتصال');toast('بذكرك بكرة الساعة 10');after&&after()};
 sheet('ذكّرني أتصل على '+name,[at(15,'بعد ربع ساعة'),at(60,'بعد ساعة'),at(180,'بعد 3 ساعات'),opt('بكرة الساعة 10 الصبح',tomorrow,'','bell')])}

function go(v,a,top){if(!screens[v])return;closeSheet();if(top)stack=[];else if(v!==view)stack.push([view,args]);view=v;args=a||null;render()}
function back(){if(closeSheet())return true;if(locked)return false;if(stack.length){[view,args]=stack.pop();render();return true}if(view!=='con'){view='con';args=null;render();return true}return false}
function render(){if(location.hash==='#call')return;const old=app.querySelector('.scroll'),top=old&&app.dataset.v===view?old.scrollTop:0;app.innerHTML='';app.dataset.v=view;(locked?screens.lock:screens[view])();
 const l=app.querySelector('.scroll');if(l&&top){while(l.scrollHeight<top+l.clientHeight&&l.onscroll){const n=l.childElementCount;l.scrollTop=l.scrollHeight;l.onscroll();if(l.childElementCount===n)break}l.scrollTop=top}}

const screens={};
const ready=()=>N.isDefault()&&N.hasPerms();
function setupCard(box){if(ready())return;box.append(row(ico('phone'),N.isDefault()?'فعّل الأذونات':'اجعله تطبيق الهاتف','اضغط هنا عشان يشتغل الاتصال والحجب',[chev()],()=>N.setup()))}
const contactRow=c=>{const lead=face(c.photo,c.name,40);return row(lead,esc(c.name)+(c.star?' <span style="color:#ffc21a">★</span>':''),'',[rbtn('msg',()=>N.sms(c.nums[0].n)),rbtn('phone',()=>pickNumber(c),36,true)],()=>go('detail',{n:c.nums[0].n,id:c.id}))};
function pickNumber(c){if(c.nums.length<2)return call(c.nums[0].n);sheet(c.name,c.nums.map(p=>opt(p.label+'  '+p.n,()=>call(p.n),'','phone')))}
const matches=(c,q)=>!q||c.name.toLowerCase().includes(q.toLowerCase())||(/\d/.test(q)&&c.nums.some(p=>p.n.replace(/\D/g,'').includes(q.replace(/\D/g,''))));

screens.con=()=>{bg();head('جهات الاتصال','كل جهات اتصالك في مكان واحد','h_book',{add:()=>go('add')});
 let box;const draw=q=>{box.innerHTML='';setupCard(box);const all=CONTACTS.filter(c=>matches(c,q)),fav=q?[]:all.filter(c=>c.star);
  const items=[...(fav.length?['المفضلة',...fav,'جميع جهات الاتصال']:[]),...all];
  fill(box,items,c=>typeof c==='string'?section(c):contactRow(c));
  if(!all.length)box.append(note(q?'ما فيه نتائج':'ما فيه جهات اتصال'))};
 search(150,'البحث في جهات الاتصال...',q=>draw(q));chips(198,[['con','الكل','users'],['fav','المفضلة','star']],'con',k=>go(k,null,true));
 box=list(242);draw('');E(ic('dots',24),at(20,H-144,52,52)+'border-radius:50%;display:flex;align-items:center;justify-content:center','ring sel',()=>go('pad',null,true));nav('con')};

screens.fav=()=>{bg();head('المفضلة','أقرب الناس بلمسة واحدة','h_heart',{add:()=>{toast('افتح أي اسم واضغط المفضلة')}});
 let box;const draw=q=>{box.innerHTML='';const f=CONTACTS.filter(c=>c.star&&matches(c,q));fill(box,f,c=>row(face(c.photo,c.name,40),esc(c.name),`<span class="ltr">${esc(c.nums[0].n)}</span>`,[el('span','',ic('star',18,1.7,'#ffc84a')),rbtn('phone',()=>pickNumber(c),36,true)],()=>go('detail',{n:c.nums[0].n,id:c.id})));
  if(!f.length)box.append(note('ما فيه أحد بالمفضلة. افتح أي اسم واضغط «المفضلة».'))};
 search(152,'البحث في المفضلة...',q=>draw(q));box=list(204);draw('');nav('con')};

const LETTERS=['','ا ب ت ث','ج ح خ','د ذ ر ز','س ش ص ض','ط ظ ع غ','ف ق ك','ل م ن','ه و ي','','+',''];
let typed='';
screens.pad=()=>{bg();head('لوحة الاتصال','اتصل بأي رقم بلمسة','h_phone');
 const d=E('',at(14,Y(152),362,66)+'display:flex;align-items:center;gap:10px;padding:0 12px;border-radius:20px','card');
 const found=()=>{if(typed.length<3)return null;const q=typed.replace(/\D/g,'');return CONTACTS.find(c=>c.nums.some(p=>p.n.replace(/\D/g,'').includes(q)))};
 const show=()=>{const c=found(),hit=c&&c.nums.find(p=>p.n.replace(/\D/g,'').includes(typed.replace(/\D/g,'')));d.innerHTML='';
  const mid=el('div','grow',`<div style="font-size:${typed.length>13?19:25}px;font-weight:700;direction:ltr;overflow:hidden;white-space:nowrap;min-height:38px">${esc(typed)}</div><div class="s g">${c?esc(c.name):'&nbsp;'}</div>`,()=>{if(hit){typed=hit.n.replace(/[^0-9+*#]/g,'');show()}});mid.style.textAlign='center';
  const del=el('div','',ic('del',22,1.7,'#ffd47e'));del.style.padding='8px';press(del,()=>{typed=typed.slice(0,-1);show()},()=>{typed='';show()});
  d.append(face(c&&c.photo,c&&c.name,40),mid,del)};
 const type=k=>{typed+=k;show();if(get('keyTones','1')==='1')N.tone(k)};
 ['1','2','3','4','5','6','7','8','9','*','0','#'].forEach((k,i)=>{const x=[58,159,260][i%3],y=Y(234)+Math.floor(i/3)*Y(108);
  const b=E(`<span style="font-size:29px;font-weight:700;line-height:34px">${k}</span><span class="g" style="font-size:9.500px;height:14px;line-height:14px">${LETTERS[i]}</span>`,at(x,y,72,72)+'flex-direction:column;cursor:pointer','ring col key');
  press(b,()=>type(k),k==='0'?()=>type('+'):k==='1'?()=>N.voicemail():/[2-9]/.test(k)?()=>{const s=load('speed',{})[k];if(s&&!typed)call(s.n);else if(!typed)go('speed');else type(k)}:null)});
 const y=Y(682);
 E(ic('msg',22),at(266,y,56,56)+'display:flex;align-items:center;justify-content:center','ring',()=>typed&&N.sms(typed));
 img('b_call',`left:157px;top:${y-10}px;width:76px;height:76px;border-radius:50%`,()=>{if(typed)call(typed);else if(LOG.length&&LOG[0].n){typed=LOG[0].n;show()}});
 E(ic('adduser',22),at(68,y,56,56)+'display:flex;align-items:center;justify-content:center','ring',()=>go('add',{n:typed}));
 show();nav('pad')};
// tap, and optionally hold for half a second
function press(node,tap,hold){let t,held=false;node.style.cursor='pointer';
 node.addEventListener('pointerdown',()=>{held=false;if(hold)t=setTimeout(()=>{held=true;if(get('keyVib','1')==='1')navigator.vibrate&&navigator.vibrate(30);hold()},500)});
 for(const e of ['pointerup','pointerleave','pointercancel'])node.addEventListener(e,()=>clearTimeout(t));
 node.addEventListener('click',()=>{if(!held){if(get('keyVib','1')==='1')navigator.vibrate&&navigator.vibrate(12);tap()}held=false});
 node.addEventListener('contextmenu',e=>e.preventDefault())}

const KIND={1:['inn','#6fdc8c','واردة'],2:['out','#6db8ff','صادرة'],3:['miss','#ff7b66','فائتة'],5:['block','#ff7b66','مرفوضة'],6:['block','#ff7b66','محظورة']};
const kind=t=>KIND[t]||KIND[1];
let logFilter='all';
screens.log=()=>{bg();head('سجل المكالمات','الواردة والصادرة والفائتة','h_clock',{});
 chips(152,[['all','الكل','clock'],['1','الواردة','inn'],['2','الصادرة','out'],['3','الفائتة','miss']],logFilter,k=>{logFilter=k;render()});
 const box=list(196);setupCard(box);
 const groups=[];for(const c of LOG){if(logFilter!=='all'&&String(c.type)!==logFilter)continue;const day=dayName(c.date),g=groups[groups.length-1];
  if(g&&g.day===day&&g.type===c.type&&key(g.n)===key(c.n))g.ids.push(c.id);else groups.push({...c,day,ids:[c.id]})}
 let last='';fill(box,groups,g=>{const out=[];if(g.day!==last){last=g.day;out.push(section(g.day))}
  const c=byNum(g.n),name=c?c.name:g.name||g.n||'رقم خاص',[i,color,label]=kind(g.type);
  const r=row(face(c&&c.photo,c||g.name?name:'',40),c||g.name?esc(name):`<span class="ltr">${esc(name)}</span>`,`<span style="color:${color}">${ic(i,12,2.6)}</span> ${label}${g.ids.length>1?' ('+g.ids.length+')':''}${g.dur?' · '+dur(g.dur):g.type===2?' · لم يرد':''}`,
   [el('span','s',clock(g.date)),rbtn('phone',()=>call(g.n))],null,g.type===3?'#ff8f7d':'');
  press(r,()=>go('detail',{n:g.n}),()=>sheet(name,[g.n&&opt('اتصال',()=>call(g.n),'','phone'),g.n&&opt('رسالة',()=>N.sms(g.n),'','msg'),g.n&&opt('نسخ الرقم',()=>{N.copy(g.n);toast('انتسخ')},'','hash'),g.n&&opt('ذكّرني أتصل',()=>remindSheet(g.n,name),'','bell'),g.n&&opt('حظر',()=>block(g.n),'bad','block'),opt('حذف من السجل',()=>{N.deleteLog(g.ids.join(','));loadData();render()},'bad','trash')]));
  out.push(r);return out});
 if(!groups.length)box.append(note('ما فيه مكالمات'));
 else E(ic('trash',20),at(20,H-138,46,46)+'display:flex;align-items:center;justify-content:center','ring',()=>confirmBox('مسح السجل؟','ينمسح سجل المكالمات كله من الجوال ولا يرجع.','امسح الكل',()=>{N.clearLog();loadData();render()}));
 nav('log')};

screens.detail=()=>{const n=args.n,c=CONTACTS.find(x=>x.id===args.id)||byNum(n),name=c?c.name:n||'رقم خاص';bg();
 head(c?c.name:'رقم غير محفوظ',c?(c.star?'جهة اتصال مفضلة':'جهة اتصال'):'مو في جهات اتصالك','h_book',{back:1});
 const acts=E('',at(24,156,342,76)+'display:flex;justify-content:space-between');
 const act=(i,t,fn,g)=>{const a=el('div','',null);a.style.cssText='display:flex;flex-direction:column;align-items:center;gap:5px;width:64px';a.append(rbtn(i,fn,52,g),el('span','',t));a.lastChild.style.fontSize='11px';acts.append(a)};
 act('phone','اتصال',()=>c?pickNumber(c):call(n),true);act('msg','رسالة',()=>N.sms(n));
 if(c)act('star',c.star?'إزالة':'المفضلة',()=>{N.star(c.id,c.lookup,!c.star);loadData();render()});else act('adduser','حفظ',()=>go('add',{n}));
 act('block',isBlocked(n)?'فك الحظر':'حظر',()=>{isBlocked(n)?unblock(n):block(n);render()});
 const box=list(248);
 for(const p of c?c.nums:[{n,label:'الرقم'}]){if(!p.n)continue;const r=row(ico('phone'),`<span class="ltr">${esc(p.n)}</span>`,esc(p.label),[rbtn('msg',()=>N.sms(p.n))]);press(r,()=>call(p.n),()=>{N.copy(p.n);toast('انتسخ الرقم')});box.append(r)}
 const mine=load('notes').filter(x=>key(x.n)===key(n)||(c&&c.nums.some(p=>key(p.n)===key(x.n))));
 box.append(row(ico('note'),'ملاحظة',mine.length?esc(mine[0].text):'اضغط تكتب ملاحظة',[chev()],()=>ask('ملاحظة على '+name,'اكتب هنا',t=>{addNote(n,name,t);render()},'','area')));
 box.append(row(ico('bell'),'ذكّرني أتصل','',[chev()],()=>remindSheet(n,name)));
 if(c){box.append(row(ico('spk'),'نغمة خاصة','نغمة لهذا الشخص',[chev()],()=>N.ringtone(c.id,c.lookup)),row(ico('edit'),'تعديل جهة الاتصال','الاسم والصورة والأرقام',[chev()],()=>N.editContact(c.id,c.lookup)),
  row(ico('trash'),'حذف جهة الاتصال','',[],()=>confirmBox('حذف '+c.name+'؟','ينحذف من جهات اتصال الجوال.','احذف',()=>{N.deleteContact(c.lookup);loadData();back()}),'#ff8f7d'))}
 const keys=new Set(c?c.nums.map(p=>key(p.n)):[key(n)]),calls=LOG.filter(x=>keys.has(key(x.n))).slice(0,15);
 if(calls.length)box.append(section('آخر المكالمات'),...calls.map(x=>{const[i,,label]=kind(x.type);return row(ico(i),label,dayName(x.date)+' '+clock(x.date),[el('span','s',x.dur?dur(x.dur):'')],null,x.type===3?'#ff8f7d':'')}));
 nav('con')};

screens.add=()=>{bg();head('جهة اتصال جديدة','أضف الاسم والرقم','h_book',{back:1});
 const name=field(160,'user','الاسم'),p1=field(220,'phone','رقم الجوال',args&&args.n||'','tel'),p2=field(280,'phone','رقم ثاني (اختياري)','','tel'),nt=field(340,'note','ملاحظة (اختياري)');
 let star=false;const s=E('',at(24,400,342,50)+'display:flex;gap:11px;padding:0 16px;border-radius:16px','card f',()=>{star=!star;s.lastChild.classList.toggle('on',star)});s.innerHTML=ic('star',18,1.7,'#ffd47e')+'<span class="grow s" style="font-size:12.500px">أضفه للمفضلة</span>';s.append(sw(false));
 gold(478,'حفظ','star',()=>{const phones=[p1.value.trim(),p2.value.trim()].filter(Boolean);if(!name.value.trim()||!phones.length)return toast('اكتب الاسم والرقم');
  if(N.saveContact(JSON.stringify({name:name.value.trim(),phones,note:nt.value.trim(),star}))){loadData();back();toast('انحفظ')}else toast('ما انحفظ، تأكد من الأذونات')},24,342);
 gold(534,'إلغاء','back',()=>back(),24,342,'card');nav('con')};

screens.set=()=>{bg();head('الإعدادات','خصّص تطبيقك على ذوقك','h_gear');
 const box=list(152);setupCard(box);
 const item=(i,t,s,fn)=>{const d=el('div','f',null,fn);d.style.cssText='height:44px;gap:11px;cursor:pointer';d.append(ico(i),el('div','grow',`<div style="font-size:13.500px;font-weight:700">${t}</div>`),el('span','s',s),chev());return d};
 const group=(t,...items)=>{const g=el('div','box');g.style.marginBottom='6px';g.append(...items);box.append(section(t),g)};
 group('الأمان والنسخ',item('cloud','النسخ الاحتياطي','Google Drive',()=>go('backup')),item('lock','كلمة المرور والبصمة',N.hasPin()?'مفعّل':'متوقف',()=>go('security')));
 const any=['bUnknown','bHidden','bIntl','bQuiet'].some(k=>get(k)==='1')||blocked().length||load('prefixes').length;
 group('المكالمات',item('shield','حجب المكالمات',any?'مفعّل':'متوقف',()=>go('block')),item('bolt','الاتصال السريع','',()=>go('speed')),item('note','الملاحظات والتذكيرات','',()=>go('notes')),item('chart','إحصائيات المكالمات','',()=>go('stats')));
 group('التخصيص',item('image','المظهر والتنبيهات','',()=>go('look')),item('bell','الأصوات والنغمة','',()=>N.soundSettings()),item('msg','الردود السريعة','',()=>go('quick')));
 nav('set')};

const toggle=(k,i,title,sub,def='')=>{const s=sw(get(k,def)==='1');const r=row(ico(i),title,sub,[s],()=>{const on=get(k,def)!=='1';set(k,on?'1':'0');s.classList.toggle('on',on)});return r};
screens.block=()=>{bg();head('حجب المكالمات','لا رنين ولا إشعار ولا أثر','h_shield',{back:1});
 const box=list(152);if(!N.isDefault())setupCard(box);
 const from=+get('quietFrom','0'),to=+get('quietTo','7'),hh=h=>h+':00';
 const week=load('blockedLog').filter(x=>x.t>Date.now()-7*864e5).length;
 box.append(toggle('bUnknown','user','غير المسجلين','يُرفض بصمت: بدون رنين أو سجل'),toggle('bHidden','eye','الأرقام المخفية','رقم خاص أو بدون هوية'),toggle('bIntl','globe','الأرقام الدولية','غير المسجلة وبمفتاح غير بلدك'),
  row(ico('hash'),'بدايات أرقام محددة',load('prefixes').length?`<span class="ltr">${esc(load('prefixes').join(' · '))}</span>`:'مثال: كل ما يبدأ بـ 9200',[chev()],()=>go('prefixes')),
  toggle('bQuiet','moon','وقت الهدوء',`من ${hh(from)} إلى ${hh(to)} للمفضلة فقط`),
  row(ico('clock'),'ساعات الهدوء','',[el('span','s',hh(from)+' → '+hh(to))],()=>sheet('بداية الهدوء',[[22,6],[23,7],[0,7],[0,9],[13,16]].map(([a,b])=>opt('من '+hh(a)+' إلى '+hh(b),()=>{set('quietFrom',a);set('quietTo',b);render()})))),
  toggle('bRepeat','repeat','اسمح للمتصل مرتين','لو كرر خلال 3 دقائق'),
  row(ico('block'),'قائمة المحظورين',blocked().length+' رقم',[chev()],()=>go('blocklist')),
  row(ico('chart'),'تم حجبها هذا الأسبوع','تشوفها هنا فقط إذا حبيت',[el('span','g t',week)],()=>go('blockedlog')));
 nav('set')};

function numberList(title,sub,store,hint,empty){bg();head(title,sub,'h_shield',{back:1});const box=list(152,H-300),items=load(store);
 fill(box,items,x=>row(ico('block'),`<span class="ltr">${esc(x)}</span>`,esc(byNum(x)?.name||''),[rbtn('trash',()=>{save(store,load(store).filter(y=>y!==x));render()})]));
 if(!items.length)box.append(note(empty));
 gold(H-134,'إضافة','plus',()=>ask(title,hint,v=>{const n=v.replace(/[^0-9+]/g,'');if(!n)return;save(store,[n,...load(store).filter(y=>y!==n)]);render()},'','tel'));nav('set')}
screens.blocklist=()=>numberList('المحظورين','ما يوصلونك أبداً','blockList','رقم الجوال','القائمة فاضية');
screens.prefixes=()=>numberList('بدايات محظورة','أي رقم يبدأ بها ينرفض','prefixes','مثال 9200 أو +44','ما أضفت أي بداية');

screens.blockedlog=()=>{bg();head('المكالمات المحجوبة','ما أزعجك أحد','h_shield',{back:1});const box=list(152),items=load('blockedLog');
 fill(box,items,x=>row(ico('block'),`<span class="ltr">${esc(x.n||'رقم مخفي')}</span>`,esc(x.why)+' · '+dayName(x.t)+' '+clock(x.t),x.n?[rbtn('phone',()=>call(x.n))]:[]));
 if(!items.length)box.append(note('ما انحجب شي لسى'));nav('set')};

let want={contacts:true,log:true,settings:true},restoring=null;
const SETTINGS=['blockList','prefixes','bUnknown','bHidden','bIntl','bQuiet','bRepeat','quietFrom','quietTo','notes','speed','quick','keyTones','keyVib','flip','flash','speak','wall'];
screens.backup=()=>{bg();head('النسخ الاحتياطي','احفظ واسترجع من Google Drive','h_cloud',{back:1});const box=list(152,H-302);
 const last=+get('lastBackup','0');
 box.append(row(ico('cloud'),'Google Drive','اختره من الشاشة اللي تطلع بعد الضغط',[]),row(ico('clock'),'آخر نسخة',last?dayName(last)+' '+clock(last):'ما سويت نسخة بعد',[]),section('وش ينحفظ'));
 for(const[k,i,t]of [['contacts','users','جهات الاتصال والمفضلة'],['log','clock','سجل المكالمات'],['settings','shield','قائمة الحجب والإعدادات']]){const s=sw(want[k]);box.append(row(ico(i),t,'',[s],()=>{want[k]=!want[k];s.classList.toggle('on',want[k])}))}
 gold(H-140-8,'انسخ الآن','up',()=>{if(!N.hasPerms())return toast('فعّل الأذونات أولاً');const data={app:'nuwa-phone',v:1,at:Date.now()};
   if(want.contacts)data.contacts=CONTACTS.map(c=>({name:c.name,star:c.star,phones:c.nums.map(p=>p.n)}));
   if(want.log)data.log=JSON.parse(N.log(100000));
   if(want.settings){data.settings={};for(const k of SETTINGS)data.settings[k]=get(k)}
   N.exportBackup(JSON.stringify(data),'phone-backup-'+new Date().toISOString().slice(0,10)+'.json')},14,177);
 gold(H-140-8,'استرجع نسخة','down',()=>N.importBackup(),199,177,'card');nav('set')};
window.exported=()=>{set('lastBackup',Date.now());render();toast('انحفظت النسخة')};
window.importReady=()=>{let data;try{data=JSON.parse(N.imported());if(data.app!=='nuwa-phone')throw 0}catch(e){return toast('الملف مو نسخة من هذا التطبيق')}
 confirmBox('استرجاع النسخة؟',`نسخة ${dayName(data.at)} ${clock(data.at)}: ${(data.contacts||[]).length} جهة اتصال و${(data.log||[]).length} مكالمة. تنضاف الأشياء الناقصة، وإعدادات النسخة تحل محل الحالية.`,'استرجع',()=>{
  loadData();let added=0;for(const c of data.contacts||[]){if(c.phones.some(byNum))continue;if(N.saveContact(JSON.stringify(c)))added++}
  const calls=data.log?N.restoreLog(JSON.stringify(data.log)):0;
  for(const k of SETTINGS)if(data.settings&&data.settings[k])set(k,data.settings[k]);
  loadData();render();toast('رجعت '+added+' جهة و'+calls+' مكالمة')})};

screens.speed=()=>{bg();head('الاتصال السريع','اضغط الرقم مطولاً من اللوحة','h_bolt',{back:1});const box=list(152),s=load('speed',{});
 const pick=k=>{const sh=sheet('اختر للرقم '+k,[]),f=el('div','opt'),i=document.createElement('input'),b=el('div');i.placeholder='ابحث بالاسم';f.append(i);b.style.cssText='display:flex;flex-direction:column;gap:7px';sh.append(f,b);
  const draw=q=>{b.innerHTML='';for(const c of CONTACTS.filter(c=>matches(c,q)).slice(0,30))b.append(opt(c.name+' · '+c.nums[0].n,()=>{const m=load('speed',{});m[k]={n:c.nums[0].n,name:c.name};save('speed',m);render()}))};i.oninput=()=>draw(i.value.trim());draw('')};
 for(const k of '23456789'){const v=s[k],num=el('div','ring',k);num.style.cssText='width:36px;height:36px;font-weight:700;flex:none';
  box.append(row(num,v?esc(v.name):'فارغ',v?`<span class="ltr">${esc(v.n)}</span>`:'',v?[rbtn('trash',()=>{delete s[k];save('speed',s);render()}),rbtn('phone',()=>call(v.n),36,true)]:[rbtn('plus',()=>pick(k))],()=>pick(k)))}
 nav('set')};

let notesTab='rem';
screens.notes=()=>{bg();head('الملاحظات والتذكيرات','لا تنسى وش قلت ومتى ترجع','h_note',{back:1});
 chips(152,[['rem','التذكيرات','bell'],['note','الملاحظات','note']],notesTab,k=>{notesTab=k;render()});const box=list(196,H-346);
 if(notesTab==='rem'){const items=JSON.parse(N.reminders()).sort((a,b)=>a.at-b.at);for(const r of items)box.append(row(face(byNum(r.n)?.photo,r.name,40),'اتصل على '+esc(r.name),dayName(r.at)+' الساعة '+clock(r.at),[rbtn('trash',()=>{N.unremind(r.id);render()}),rbtn('phone',()=>call(r.n),36,true)]));
  if(!items.length)box.append(note('ما فيه تذكيرات. من صفحة أي شخص اضغط «ذكّرني أتصل».'))}
 else{const items=load('notes');fill(box,items,x=>row(ico('note'),esc(x.name),esc(x.text),[rbtn('trash',()=>{save('notes',load('notes').filter(y=>y.id!==x.id));render()})],()=>sheet(x.name,[note(x.text),note(dayName(x.t)+' '+clock(x.t)),opt('اتصال',()=>call(x.n),'main','phone')])));
  if(!items.length)box.append(note('ما فيه ملاحظات'))}
 nav('set')};

screens.stats=()=>{bg();head('الإحصائيات','ملخص مكالماتك آخر 7 أيام','h_chart',{back:1});
 const start=new Date(new Date().toDateString())-6*864e5,week=LOG.filter(x=>x.date>=start),secs=week.reduce((a,x)=>a+x.dur,0);
 [[week.length,'مكالمة'],[Math.floor(secs/3600)+':'+String(Math.floor(secs%3600/60)).padStart(2,'0'),'ساعات'],[week.filter(x=>x.type===3).length,'فائتة']].forEach(([n,t],i)=>E(`<span class="gtxt" style="font-size:24px;font-weight:700">${n}</span><span class="s">${t}</span>`,at(264-i*125,152,112,76)+'flex-direction:column','card col'));
 const days=[...Array(7)].map((_,i)=>{const d=new Date(+start+i*864e5+36e5*3).toDateString();return{n:week.filter(x=>new Date(x.date).toDateString()===d).length}});
 const L=['ح','ن','ث','ر','خ','ج','س'],max=Math.max(1,...days.map(d=>d.n));
 E(days.map((d,i)=>`<div class="col" style="gap:4px;justify-content:flex-end;height:128px"><span class="s">${d.n||''}</span><div style="width:22px;height:${Math.round(d.n/max*70)+2}px;border-radius:7px;background:linear-gradient(#ffe0a0,#a8741f);box-shadow:0 0 10px #f0a93a55"></div><span class="s">${L[new Date(+start+i*864e5+36e5*3).getDay()]}</span></div>`).join(''),at(14,240,362,166)+'display:flex;justify-content:space-around','box chartbox');
 const top=new Map();for(const x of week){const k=key(x.n);if(!k)continue;const t=top.get(k)||{n:x.n,c:0,s:0,name:x.name};t.c++;t.s+=x.dur;top.set(k,t)}
 const box=list(414);box.append(section('الأكثر اتصالاً'));
 for(const t of [...top.values()].sort((a,b)=>b.c-a.c).slice(0,10)){const name=nameOf(t.n,t.name);box.append(row(face(byNum(t.n)?.photo,byNum(t.n)||t.name?name:'',40),esc(name),t.c+' مكالمة'+(t.s?' · '+dur(t.s):''),[],()=>go('detail',{n:t.n})))}
 if(!top.size)box.append(note('ما فيه مكالمات هذا الأسبوع'));nav('set')};

screens.look=()=>{bg();head('المظهر والتنبيهات','شكل المكالمة وطريقة التنبيه','h_image',{back:1});const box=list(152),cur=get('wall','silk');
 const walls=el('div');walls.style.cssText='display:flex;gap:10px;margin-bottom:10px';
 for(const[k,t,i]of [['silk','حرير ذهبي','phone'],['black','أسود ملكي','phone'],['gallery','من الاستديو','image']]){const c=el('div','col '+(cur===k?'sel':'card'),ic(i,28,1.5)+`<span style="font-size:11.500px">${t}</span>`,()=>{if(k==='gallery')N.pickWall();else{set('wall',k);render()}});c.style.cssText='flex:1;height:120px;flex-direction:column;gap:10px;cursor:pointer';walls.append(c)}
 box.append(section('خلفية شاشة المكالمة'),walls,section('عند الاتصال'),toggle('flash','bolt','فلاش عند الاتصال','يومض الكشاف مع الرنين'),toggle('speak','spk','نطق اسم المتصل','يحتاج صوت عربي في الجوال'),toggle('flip','vib','اقلب الجوال للإسكات','حط الشاشة لتحت يسكت الرنين'),
  section('لوحة الاتصال'),toggle('keyTones','dots','صوت الأزرار','','1'),toggle('keyVib','vib','اهتزاز الأزرار','','1'));nav('set')};

const DEFAULT_QUICK=['أنا مشغول، أكلمك بعدين','ما أقدر أرد الحين','أنا في اجتماع','كلمني بعد ساعة'];
const quick=()=>load('quick',DEFAULT_QUICK);
screens.quick=()=>{bg();head('الردود السريعة','ترفض المكالمة وترسل رسالة','h_note',{back:1});const box=list(152,H-300);
 for(const q of quick())box.append(row(ico('msg'),esc(q),'',[rbtn('trash',()=>{save('quick',quick().filter(x=>x!==q));render()})]));
 gold(H-134,'رد جديد','plus',()=>ask('رد جديد','نص الرسالة',v=>{save('quick',[...quick(),v]);render()}));nav('set')};

// ---- lock
let entered='',tries=0,until=0,pinStep=null;
function keypad(y,onKey,finger){['1','2','3','4','5','6','7','8','9',finger?'finger':'','0','del'].forEach((k,i)=>{if(!k)return;E(k.length>1?ic(k,28):`<span style="font-size:27px;font-weight:700">${k}</span>`,at([70,163,256][i%3],y+Math.floor(i/3)*Y(92),64,64)+'display:flex;align-items:center;justify-content:center','ring key',()=>onKey(k))})}
const dots=(y,n)=>[0,1,2,3].forEach(i=>E('',at(150+i*26,y,12,12)+'border-radius:50%;border:1px solid #e8b452;background:'+(i<n?'#e8b452':'transparent')));
screens.lock=()=>{bg();img('h_lock',`left:130px;top:${Y(34)}px;width:130px;height:${Y(138)}px;object-fit:contain`);
 E('<span class="gtxt">التطبيق مقفل</span>',at(0,Y(176),390,40)+'text-align:center;font-size:24px;font-weight:700');E('أدخل الرمز أو استخدم البصمة',at(0,Y(220),390,20)+'text-align:center','s');dots(Y(262),entered.length);
 const finger=N.canBiometric()&&get('finger','1')==='1';
 keypad(Y(310),k=>{if(k==='finger')return N.biometric();if(k==='del')entered=entered.slice(0,-1);else if(Date.now()<until)return toast('انتظر نصف دقيقة');else entered+=k;
  if(entered.length===4){if(N.checkPin(entered)){entered='';tries=0;window.unlocked();return}entered='';if(++tries>=5){tries=0;until=Date.now()+30000}toast('الرمز خطأ')}render()},finger);
 E('اتصال طوارئ 112',at(95,H-62,200,42)+'display:flex;align-items:center;justify-content:center;font-size:13px','card g',()=>N.place('112'))};
window.unlocked=()=>{if(!locked)return;locked=false;entered='';render();openPending()};

screens.security=()=>{bg();head('كلمة المرور والبصمة','اقفل التطبيق على غيرك','h_lock',{back:1});const box=list(152),has=N.hasPin();
 box.append(row(ico('lock'),has?'تغيير الرمز':'تفعيل رمز من 4 أرقام',has?'القفل مفعّل':'القفل متوقف',[chev()],()=>{pinStep={old:'',first:'',stage:has?'old':'new',remove:false};go('pin')}));
 if(has){if(N.canBiometric())box.append(toggle('finger','finger','فتح بالبصمة','','1'));box.append(row(ico('trash'),'إلغاء القفل','',[],()=>{pinStep={old:'',first:'',stage:'old',remove:true};go('pin')},'#ff8f7d'))}
 box.append(note('احفظ الرمز زين، ما فيه طريقة لاسترجاعه.'));nav('set')};
screens.pin=()=>{const s=pinStep;bg();head('الرمز السري',s.stage==='old'?'أدخل الرمز الحالي':s.stage==='new'?'أدخل رمز جديد':'أعد كتابة الرمز','h_lock',{back:1});dots(Y(230),entered.length);
 keypad(Y(290),k=>{if(k==='del')entered=entered.slice(0,-1);else entered+=k;
  if(entered.length===4){const v=entered;entered='';
   if(s.stage==='old'){if(!N.checkPin(v)){toast('الرمز خطأ');return setTimeout(render,500)}s.old=v;if(s.remove){N.setPin(v,'');back();return toast('انلغى القفل')}s.stage='new'}
   else if(s.stage==='new'){s.first=v;s.stage='again'}
   else if(v===s.first){N.setPin(s.old,v);back();return toast('تم تفعيل الرمز')}else{s.stage='new';render();return toast('الرمزين مو متطابقين')}}
  render()})};

window.openPending=()=>{if(locked)return;const p=N.pending();if(!p)return;typed=p.slice(4).replace(/[^0-9+*#]/g,'');view='pad';args=null;stack=[];render()};
window.refresh=()=>{loadData();if(!document.getElementById('veil')&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName))render()};
window.paused=()=>{if(N.hasPin()){locked=true;entered='';closeSheet();render()}};
window.resumed=()=>{window.refresh();window.openPending()};
window.back=back;
if(location.hash!=='#call'){locked=N.hasPin();loadData();render();window.openPending();
 if(!ready()&&get('welcomed')!=='1'){set('welcomed','1');if(!locked)sheet('أهلاً بك',[note('عشان يشتغل الاتصال والسجل والحجب، لازم تخليه تطبيق الهاتف الأساسي وتوافق على الأذونات.'),opt('ابدأ الإعداد',()=>N.setup(),'main'),opt('لاحقاً',()=>{})])}}
addEventListener('resize',()=>{const h=H;fit();if(h!==H&&location.hash!=='#call')render()});
