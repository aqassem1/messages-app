'use strict';
const WALLS={black:'#08070a',blue:'linear-gradient(160deg,#1d2140,#08070a)',gold:'linear-gradient(160deg,#3a2a0c,#08070a)',teal:'linear-gradient(160deg,#0c3030,#07090c)',plum:'linear-gradient(160deg,#361436,#09060b)'};
const auth=()=>load('auth',null);
async function api(method,path,body){const a=auth();const headers={};if(a)headers.authorization='Bearer '+a.token;if(body)headers['content-type']='application/json';
 let r;try{r=await fetch(API+path,{method,headers,body:body&&JSON.stringify(body)})}catch(e){throw new Error('تعذر الاتصال بالسيرفر، تأكد من الإنترنت')}
 const j=await r.json().catch(()=>({}));if(!r.ok){if(r.status===401&&a&&path!=='/login')setPref('auth','');throw new Error(j.error||'خطأ '+r.status)}return j}

screens.settings=()=>{const u=auth();const me=h('div','g item',myAvatar(54),h('div','grow',h('div',{class:'t',style:'font-size:15px'},u?(u.name||'حسابي'):'سجّل دخولك'),h('div','s one',u?u.email:'للنسخ الاحتياطي لرسائلك')),icon('chev',17,'#8d8995'));me.onclick=()=>go(u?'account':'login');
 page(header('الإعدادات'),me,
  H('الحساب والبيانات'),card(row('cloud','النسخ الاحتياطي',pref('lastBackup','')?'آخر نسخة: '+short(+pref('lastBackup','0')):'',undefined,()=>go(auth()?'backup':'login')),row('trash','سلة المحذوفات',load('trash').length+' عناصر',undefined,()=>go('trash')),row('archive','الأرشيف','',undefined,()=>go('archive'))),
  H('الخصوصية والأمان'),card(row('block','الحظر والفلترة',load('blocked').length+' محظور',undefined,()=>go('block')),row('lock','قفل التطبيق',pref('pin','')?'مفعّل':'متوقف',undefined,()=>go('lockset'))),
  H('المظهر والتنبيهات'),card(row('image','المظهر والملف الشخصي','',undefined,()=>go('profile')),row('bell','الإشعارات والنغمات','',undefined,()=>go('notify')),row('clock','الرسائل المجدولة','',undefined,()=>go('schedule')),row('sim','الشريحة','',undefined,()=>go('sim'))),
  N.hasPerms()&&N.isDefault()?null:button('تعيينه تطبيق الرسائل الافتراضي','check',()=>N.setup()));app.append(nav('settings'))};

function busy(btn,fn){return async()=>{if(btn.dataset.busy)return;btn.dataset.busy=1;btn.style.opacity=.5;try{await fn()}catch(e){toast(e.message)}delete btn.dataset.busy;btn.style.opacity=1}}
screens.login=()=>{const email=field('mail','البريد الإلكتروني','email'),pass=field('lock','كلمة المرور','password');
 const ok=button('تسجيل الدخول','',null);ok.onclick=busy(ok,async()=>{const j=await api('POST','/login',{email:email.input.value,password:pass.input.value});save('auth',j);toast('أهلاً '+(j.name||''));view='backup';render()});
 const forgot=h('div',{class:'s',style:'text-align:left;color:#ffd88f;margin:0 10px 6px'},'نسيت كلمة المرور؟');forgot.onclick=soon('استعادة كلمة المرور بالإيميل');
 page(header(''),h('div','c center',h('div',{class:'round gold',style:'width:100px;height:100px;border-radius:32px;margin-top:10px'},icon('mail',50)),h('div',{class:'title',style:'font-size:26px;margin-top:18px'},'أهلاً بك'),h('div',{class:'s',style:'margin:4px 0 24px'},'سجّل دخولك بالبريد الإلكتروني')),
  email,pass,forgot,ok,button('إنشاء حساب جديد','user',()=>go('register'),'g'),button('المتابعة بدون حساب','',()=>go('home'),'g'),h('div',{class:'s',style:'text-align:center;margin-top:18px'},'الحساب للنسخ الاحتياطي، ورسائل SMS تعمل بدونه'))};
screens.register=()=>{const name=field('user','الاسم'),email=field('mail','البريد الإلكتروني','email'),pass=field('lock','كلمة المرور (8 خانات على الأقل)','password'),again=field('lock','تأكيد كلمة المرور','password');
 const ok=button('إنشاء الحساب','user',null);ok.onclick=busy(ok,async()=>{if(pass.input.value!==again.input.value)throw new Error('كلمتا المرور غير متطابقتين');const j=await api('POST','/register',{name:name.input.value,email:email.input.value,password:pass.input.value});save('auth',j);toast('انعمل حسابك');view='backup';render()});
 page(header('إنشاء حساب','للنسخ الاحتياطي'),name,email,pass,again,ok,h('div',{class:'s',style:'text-align:center;margin-top:14px'},'احفظ كلمة المرور، استعادتها بالإيميل ما هي جاهزة بعد'))};
screens.account=()=>{const u=auth();if(!u)return screens.login();page(header('حسابي'),h('div','c center',myAvatar(96),h('div',{class:'t',style:'font-size:17px;margin-top:10px'},u.name),h('div','s',u.email)),
 button('النسخ الاحتياطي','cloud',()=>go('backup')),button('تسجيل الخروج','',async()=>{try{await api('POST','/logout')}catch(e){}setPref('auth','');go('settings')},'g'),
 button('حذف الحساب','trash',()=>ask('حذف الحساب؟','ينحذف حسابك وكل النسخ الاحتياطية من السيرفر نهائياً. رسائل جوالك ما تتأثر.','حذف الحساب',async()=>{try{await api('DELETE','/account');setPref('auth','');toast('انحذف الحساب');go('settings')}catch(e){toast(e.message)}}),'g','#ff8a7a'))};

// Backups are compressed and encrypted on the phone with the backup password before upload.
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const through=async(bytes,stream)=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function derive(password,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:250000},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(obj,password){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await derive(password,salt),await through(new TextEncoder().encode(JSON.stringify(obj)),new CompressionStream('gzip'))));
 return b64(salt)+'.'+b64(iv)+'.'+b64(c)}
async function unseal(data,password){const[salt,iv,c]=data.split('.').map(unb64);let plain;try{plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv},await derive(password,salt),c))}catch(e){throw new Error('كلمة مرور النسخة غير صحيحة')}
 return JSON.parse(new TextDecoder().decode(await through(plain,new DecompressionStream('gzip'))))}
const KEEP=['fav','favPeople','pins','muted','archived','blocked','blockedKeys'];
screens.backup=()=>{if(!auth())return screens.login();const pass=field('lock','كلمة مرور النسخة','password'),box=h('div');
 const need=()=>{if(pass.input.value.length<6)throw new Error('اكتب كلمة مرور للنسخة (6 خانات على الأقل)');return pass.input.value};
 const now=button('انسخ الآن','cloud',null);now.onclick=busy(now,async()=>{const p=need();if(!N.hasPerms())throw new Error('فعّل أذونات الرسائل أولاً');toast('جاري التشفير والرفع...');const messages=JSON.parse(N.all());if(!messages.length)throw new Error('ما فيه رسائل');
  const extra={};for(const k of KEEP)extra[k]=load(k);await api('POST','/backups',{data:await seal({messages,extra},p),count:messages.length});setPref('lastBackup',String(Date.now()));toast('تم نسخ '+messages.length+' رسالة');await list()});
 const restore=async b=>{try{const p=need();if(!N.isDefault())throw new Error('اجعل التطبيق هو الافتراضي أولاً');toast('جاري الاسترجاع...');const{data}=await api('GET','/backups/'+b.id);const x=await unseal(data,p);const added=N.restoreMany(JSON.stringify(x.messages));
   for(const k of KEEP)if(x.extra&&Array.isArray(x.extra[k]))save(k,[...new Set([...load(k),...x.extra[k]])]);toast('رجعت '+added+' رسالة')}catch(e){toast(e.message)}};
 const list=async()=>{const{backups}=await api('GET','/backups');box.replaceChildren(backups.length?card(...backups.map(b=>row('restore',short(b.created)+' · '+clock(b.created),b.count+' رسالة · '+Math.max(1,Math.round(b.size/1024))+' ك.ب',h('div',{class:'g',style:'border-radius:14px;padding:6px 11px;font-size:11px'},'استرجاع'),()=>restore(b)))):h('div','s','ما فيه نسخ محفوظة بعد'))};
 page(header('النسخ الاحتياطي','حفظ واسترجاع رسائلك'),h('div','g c center card',h('div',{class:'round gold',style:'width:70px;height:70px;margin-top:14px'},icon('cloud',38)),h('div',{class:'t',style:'margin:10px 0 2px'},pref('lastBackup','')?'آخر نسخة: '+full(+pref('lastBackup','0')):'ما سويت نسخة بعد'),h('div',{class:'s',style:'margin-bottom:12px'},'مشفرة بكلمة مرورك، ما أحد يقدر يقراها')),
  h('div',{style:'height:12px'}),pass,h('div',{class:'s',style:'margin:0 8px'},'إذا نسيت كلمة مرور النسخة ما تقدر ترجعها. السيرفر يحفظ آخر 3 نسخ.'),now,H('استرجاع نسخة'),box);
 box.append(h('div','s','جاري التحميل...'));list().catch(e=>{box.replaceChildren(h('div','s',e.message))})};

screens.profile=()=>{const a=args.a,k=a?key(a):'';const cur=a?(load('wallBy',{})[k]||''):pref('wall','');
 const set=v=>{if(a){const w=load('wallBy',{});w[k]=v;save('wallBy',w)}else setPref('wall',v);render()};
 const walls=h('div','walls');for(const[n,g]of Object.entries(WALLS)){const d=h('div',{class:cur===n||(!cur&&n==='black')?'on':'',style:'background:'+g});d.onclick=()=>set(n);walls.append(d)}
 const gal=h('div',{class:cur==='gallery'?'on':'',style:pref('wallV','')?`background:url("/user/wall.jpg?${pref('wallV','')}") center/cover`:'display:flex;align-items:center;justify-content:center;color:#ffd88f'},pref('wallV','')?null:icon('image',28));gal.onclick=()=>pref('wallV','')?set('gallery'):N.pickImage('wall');walls.append(gal);
 const cycle=(k2,vals,d)=>{const v=pref(k2,d),i=vals.findIndex(x=>x[0]===v);setPref(k2,vals[(i+1)%vals.length][0]);render()};
 const me=h('div','c center',h('div',{style:'position:relative'},myAvatar(104),h('div',{style:'position:absolute;left:-4px;bottom:0'},rnd('camera',()=>N.pickImage('profile'),'gold',36))),h('div',{class:'s',style:'margin-top:8px'},'تغيير صورة البروفايل'));
 page(header(a?'خلفية المحادثة':'المظهر والملف الشخصي',a?nameOf(a):''),a?null:me,H('خلفية الدردشة'),walls,button('اختيار صورة من المعرض','image',()=>{if(a){const w=load('wallBy',{});w[k]='gallery';save('wallBy',w)}else setPref('wall','gallery');N.pickImage('wall')},'g'),
  H('تخصيص'),card(row('image','شدة تعتيم الخلفية',pref('dim','40')+'%',undefined,()=>cycle('dim',[['20'],['40'],['60'],['80']],'40')),row('edit','حجم الخط',{'13':'صغير','14.5':'متوسط','17':'كبير'}[pref('font','14.5')],undefined,()=>cycle('font',[['13'],['14.5'],['17']],'14.5')),a&&cur?row('x','استخدم الخلفية العامة','',null,()=>set('')):null))};
screens.notify=()=>page(header('الإشعارات والنغمات'),card(toggleRow('bell','إشعارات الرسائل','','notif','1'),toggleRow('mail','إظهار نص الرسالة','في الإشعار','notifText','1')),
 H('النغمة والاهتزاز'),card(row('bell','اختيار النغمة والاهتزاز','من إعدادات الجوال',undefined,()=>N.sound())),
 H('عدم الإزعاج'),card(toggleRow('clock','إشعارات صامتة ليلاً','من 11 م إلى 7 ص','quiet'),toggleRow('star','المفضلة تتجاوز الصامت','','favLoud','1')));
screens.sim=()=>{const l=JSON.parse(N.sims());const cur=+pref('sim','-1');
 page(header('الشريحة','الشريحة الافتراضية للإرسال'),card(row('sim','حسب إعداد الجوال','',cur===-1?icon('check',19,'#ffd88f'):null,()=>{setPref('sim','-1');render()}),...l.map(s=>row('sim',s.name,s.number||'',cur===s.id?icon('check',19,'#ffd88f'):null,()=>{setPref('sim',String(s.id));render()}))),
  l.length?h('div',{class:'s',style:'margin:10px 8px'},'تقدر تختار شريحة لكل محادثة من زر + بجانب خانة الكتابة'):button('السماح بقراءة الشرائح','sim',()=>N.askSims()))};

// ---- app lock ----
async function hashPin(pin,salt){return b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+pin))))}
function keypad(title,sub,onFull,finger){let code='';const dots=h('div','dots'),paint=()=>dots.replaceChildren(...[0,1,2,3].map(i=>h('i',i<code.length?'f':'')));
 const pad=h('div','pad');for(const k of['1','2','3','4','5','6','7','8','9','x','0','f']){if(k==='f'&&!finger){pad.append(h('div'));continue}
  const d=k==='x'?rnd('x',()=>{code=code.slice(0,-1);paint()},'g',70):k==='f'?rnd('finger',finger,'gold',70):h('div','round g',k);if(k!=='x'&&k!=='f')d.onclick=()=>{if(code.length>=4)return;code+=k;paint();if(code.length===4)setTimeout(()=>{const c=code;code='';paint();onFull(c)},140)};pad.append(d)}
 paint();return h('div','c',h('div','c center',h('div',{class:'round gold',style:'width:78px;height:78px'},icon('lock',38)),h('div',{style:'font-size:19px;font-weight:700;margin-top:16px'},title),h('div','s',sub)),dots,pad)}
let lockEl=null,leftAt=0;
function showLock(){if(lockEl||!pref('pin',''))return;window.locked=true;closeSheet();if(document.activeElement)document.activeElement.blur();
 const finger=flag('bio','1')&&N.canBiometric()?()=>N.biometric():null;
 lockEl=h('div','lockscreen',keypad('رسائلك مقفلة','أدخل الرمز'+(finger?' أو استخدم البصمة':''),async c=>{const[salt,hash]=pref('pin','').split('.');const x=await hashPin(c,salt);if(x===hash)window.unlocked();else toast('الرمز خطأ')},finger));document.body.append(lockEl);if(finger)finger()}
window.unlocked=()=>{if(lockEl)lockEl.remove();lockEl=null;window.locked=false;leftAt=0};
window.paused=()=>{window.away=true;if(!window.locked)leftAt=Date.now()};
window.resumed=()=>{book=null;mem.clear();if(leftAt&&Date.now()-leftAt>=+pref('lockAfter','0')*1000)showLock();leftAt=0;window.away=false;window.refresh();if(view==='chat'&&!window.locked)markRead(args.a)};
screens.lockset=()=>{const enabled=!!pref('pin','');
 const setPin=()=>{let first='';const holder=h('div');const ask2=()=>holder.replaceChildren(keypad(first?'أعد كتابة الرمز':'اختر رمز من 4 أرقام','',async c=>{if(!first){first=c;ask2();return}if(c!==first){first='';toast('الرمزين ما تطابقوا');ask2();return}const salt=b64(crypto.getRandomValues(new Uint8Array(12))).replace(/\./g,'');setPref('pin',salt+'.'+await hashPin(c,salt));closeSheet();toast('تفعّل القفل');render()}));ask2();openSheet(holder)};
 const after={'0':'فوراً','60':'بعد دقيقة','300':'بعد 5 دقائق'};
 page(header('قفل التطبيق'),card(row('lock',enabled?'تغيير الرمز':'تفعيل القفل برمز','',undefined,setPin),enabled?toggleRow('finger','فتح بالبصمة','','bio','1'):null,enabled?row('clock','القفل التلقائي',after[pref('lockAfter','0')],undefined,()=>{const k=Object.keys(after);setPref('lockAfter',k[(k.indexOf(pref('lockAfter','0'))+1)%k.length]);render()}):null),
  enabled?button('إلغاء القفل','x',()=>ask('إلغاء القفل؟','أي أحد يمسك جوالك يقدر يفتح التطبيق','إلغاء القفل',()=>{setPref('pin','');render()}),'g','#ff8a7a'):null,h('div',{class:'s',style:'margin:12px 8px'},'القفل يحمي فتح التطبيق، والإشعارات تتحكم فيها من «إظهار نص الرسالة»'))};

const intro=document.getElementById('intro');if(intro){intro.onclick=()=>intro.remove();setTimeout(()=>intro.remove(),4100)}
document.documentElement.style.setProperty('--fs',pref('font','14.5')+'px');
render();showLock();window.openPending();
