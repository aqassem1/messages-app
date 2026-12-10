'use strict';
let C={state:'none'},keys=false,sent='',ticker=0;
const COLS=[278,163,48];
function callScreen(){if(location.hash!=='#call')return;C=JSON.parse(N.callState());clearInterval(ticker);const sheetOpen=document.getElementById('veil');
 if(C.state==='none'){return}
 app.innerHTML='';const wall=get('wall','silk');
 E('',at(0,0,390,H)+(wall==='black'?'background:#050302':wall==='gallery'?`background:linear-gradient(#0007,#000c),url(/user/wall.jpg?${get('wallV')}) center/cover`:'background:url(img/bg.jpg) center/cover'));
 const big=(y,t,sz)=>E(`<span class="gtxt">${esc(t)}</span>`,at(10,y,370,40)+`text-align:center;font-size:${sz}px;font-weight:700;line-height:40px;white-space:nowrap;overflow:hidden`);
 const person=(s,y)=>{E('',at(195-s/2-13,y-13,s+26,s+26)+'border-radius:50%;border:1px solid #e8b45266;box-shadow:0 0 26px #f0a93a66');const f=face(C.photo,C.saved?C.name:'',s);f.style.position='absolute';f.style.left=195-s/2+'px';f.style.top=y+'px';app.append(f)};
 const number=y=>C.saved&&E(`<span class="ltr">${esc(C.number)}</span>`,at(0,y,390,24)+'text-align:center;font-size:17px');
 const lower=(n,x,y,s,label,fn)=>{img(n,`left:${x}px;top:${y}px;width:${s}px;height:${s}px;border-radius:50%`,fn);E(label,at(x-14,y+s+4,s+28,22)+'text-align:center;font-size:12.500px;font-weight:700','g')};
 const round=(x,y,i,label,fn)=>{E(ic(i,22),at(x,y,56,56)+'display:flex;align-items:center;justify-content:center','ring',fn);E(label,at(x-22,y+60,100,20)+'text-align:center;font-size:11.500px')};
 if(C.state==='ringing'){
  img('h_bell','left:145px;top:6px;width:100px;height:98px;object-fit:contain');big(Y(104),C.other?'مكالمة ثانية':'مكالمة واردة',22);person(166,Y(158));big(Y(356),C.name,29);number(Y(400));
  round(262,Y(478),'msg','رد برسالة',()=>sheet('ارفض وأرسل',[...quick().map(q=>opt(q,()=>N.reject(q),'','msg')),opt('إلغاء',()=>{})]));
  round(72,Y(478),'bell','ذكّرني',()=>remindSheet(C.number,C.name,()=>N.reject('')));
  lower('b_ans',262,H-218,82,'إجابة',()=>N.answer());lower('b_end',46,H-218,82,'رفض',()=>N.reject(''));
  E('︿<br>اسحب للأعلى للرد',at(0,H-92,390,44)+'text-align:center;font-size:12px;line-height:19px','g');return}
 const title={active:'مكالمة جارية',holding:'المكالمة معلّقة',dialing:'جاري الاتصال...',ended:'انتهت المكالمة',pick:'اختر الشريحة'}[C.state];
 big(48,title,22);person(150,Y(112));big(Y(286),C.name,27);number(Y(328));
 const pill=E('',at(115,Y(362),160,38)+'display:flex;align-items:center;justify-content:center;gap:9px;border-radius:19px;font-size:15px;font-weight:700','card');
 const tick=()=>{const s=Math.max(0,Math.floor((Date.now()-C.since)/1000));pill.innerHTML=ic('phone',16,1.8,'#ffd47e')+(C.state==='active'&&C.since?`<span class="ltr">${[s/3600,s/60%60,s%60].map(v=>String(Math.floor(v)).padStart(2,'0')).join(':')}</span>`:`<span>${C.state==='holding'?'معلّقة':C.state==='ended'?'انتهت':'جاري الاتصال'}</span>`)};
 tick();if(C.state==='active')ticker=setInterval(tick,1000);
 if(C.state==='pick'){const b=list(Y(430),H-Y(430)-180);(C.accounts||[]).forEach((a,i)=>b.append(row(ico('sim'),esc(a),'',[chev()],()=>N.pickSim(i))));}
 else if(keys){const d=E(`<span class="ltr">${esc(sent)}</span>`,at(20,Y(406),350,26)+'text-align:center;font-size:20px;font-weight:700');
  ['1','2','3','4','5','6','7','8','9','*','0','#'].forEach((k,i)=>E(`<span style="font-size:24px;font-weight:700">${k}</span>`,at([258,163,68][2-i%3],Y(436)+Math.floor(i/3)*Y(56),52,52)+'display:flex;align-items:center;justify-content:center','ring key',()=>{sent+=k;N.dtmf(k);d.firstChild.textContent=sent}))}
 else{
  [['micoff','كتم الصوت',C.muted,()=>N.mute(!C.muted)],['pad','لوحة الأرقام',false,()=>{keys=true;callScreen()}],['spk',C.onBt?'بلوتوث':'مكبر الصوت',C.speaker||C.onBt,()=>{if(!C.bt)return N.route(C.speaker?'ear':'speaker');sheet('مخرج الصوت',[opt('سماعة الجوال',()=>N.route('ear'),'','phone'),opt('مكبر الصوت',()=>N.route('speaker'),'','spk'),opt('بلوتوث',()=>N.route('bt'),'','bell')])}],
   ['adduser','إضافة مكالمة',false,()=>N.addCall()],['pause','إيقاف مؤقت',C.state==='holding',()=>N.hold(C.state!=='holding')],['note','ملاحظة',false,()=>ask('ملاحظة على '+C.name,'اكتب هنا',t=>{addNote(C.number,C.name,t);toast('انحفظت')},'','area')]]
  .forEach(([i,t,on,fn],n)=>{const x=COLS[n%3],y=Y(432)+Math.floor(n/3)*Y(100);const b=img('i_'+i,`left:${x}px;top:${y}px;width:64px;height:64px;border-radius:50%`,fn);if(on)b.className='on-btn';E(t,at(x-18,y+67,100,18)+'text-align:center;font-size:11.500px')})}
 if(C.other){const bar=E('',at(14,8,362,38)+'display:flex;align-items:center;gap:10px;padding:0 14px;border-radius:19px;font-size:12px','card');bar.append(el('span','grow','معلّقة: '+esc(C.other)),el('span','g','تبديل',()=>N.swap()));if(C.canMerge)bar.append(el('span','g','دمج',()=>N.merge()))}
 const end=H-Y(172);lower('b_end',158,end,74,'إنهاء المكالمة',()=>N.hangup());
 if(keys&&C.state!=='pick')E('إخفاء',at(280,end+18,86,40)+'display:flex;align-items:center;justify-content:center;font-size:13px','card g',()=>{keys=false;callScreen()})}
if(location.hash==='#call'){
 let last='';window.callChanged=()=>{const s=N.callState();if(s===last&&app.childElementCount)return;const j=JSON.parse(s);if(document.getElementById('veil')&&JSON.parse(last||'{}').state===j.state)return;last=s;callScreen()};
 let y0=0;addEventListener('touchstart',e=>y0=e.touches[0].clientY,{passive:true});addEventListener('touchend',e=>{if(C.state==='ringing'&&!document.getElementById('veil')&&y0-e.changedTouches[0].clientY>110)N.answer()});
 window.callChanged();addEventListener('resize',()=>{fit();callScreen()})}
