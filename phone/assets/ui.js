'use strict';
const N=window.Native,app=document.getElementById('app');
let H=844,lastW=0;
// The stage is 390 wide; its height follows the screen so nothing is cut or letterboxed.
function fit(){if(document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName)&&innerWidth===lastW)return;
 lastW=innerWidth;const k=Math.min(innerWidth/390,innerHeight/740);H=Math.round(innerHeight/k);app.style.height=H+'px';app.style.transform=`translate(-50%,-50%) scale(${k})`}
fit();
const Y=v=>Math.round(v*Math.min(1,H/844));
const ic=(n,s=20,w=1.7,c)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${c?` style="color:${c}"`:''}>${P[n]}</svg>`;
const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=n=>{const d=String(n||'').replace(/[^0-9*#]/g,'');return d.length>9?d.slice(-9):d};
const get=(k,d='')=>N.get(k,d),set=(k,v)=>N.set(k,String(v));
const load=(k,d=[])=>{try{return JSON.parse(get(k,''))||d}catch(e){return d}},save=(k,v)=>set(k,JSON.stringify(v));
const SRC=n=>'img/'+n+(n==='bg'||n==='divider'||n==='b_call'?'.jpg':'.png');
const at=(x,y,w,h)=>`left:${x}px;top:${y}px;width:${w}px;height:${h}px;`;
function E(html,css,cls,fn){const d=document.createElement('div');d.innerHTML=html||'';d.style.cssText=css||'';if(cls)d.className=cls;if(fn){d.onclick=fn;d.style.cursor='pointer'}app.append(d);return d}
function img(n,css,fn){const i=document.createElement('img');i.src=SRC(n);i.style.cssText=css;if(fn){i.onclick=fn;i.style.cursor='pointer'}app.append(i);return i}
function el(tag,cls,html,fn){const d=document.createElement(tag);if(cls)d.className=cls;if(html!=null)d.innerHTML=html;if(fn)d.onclick=e=>{e.stopPropagation();fn(e)};return d}
function bg(){E('',at(0,0,390,H)+'background:url(img/bg.jpg) center/cover')}
function head(title,sub,art,o={}){
 img(art,'left:4px;top:14px;width:150px;height:138px;object-fit:contain');
 img('crown','right:76px;top:4px;width:62px;height:50px;object-fit:contain');
 E(`<span class="gtxt">${esc(title)}</span>`,at(156,50,222,42)+'font-size:'+(title.length>14?20:27)+'px;font-weight:700;text-align:center;line-height:42px;white-space:nowrap;overflow:hidden;filter:drop-shadow(0 2px 2px #000)');
 img('divider','left:170px;top:94px;width:200px;mix-blend-mode:screen');
 E(esc(sub),at(160,111,214,20)+'text-align:center;font-size:11.500px;color:#fff0cf;text-shadow:0 1px 3px #000');
 const round=(x,i,fn)=>{E(ic(i,19),at(x,12,36,36),'ring f',fn).style.justifyContent='center'};
 if(o.back)round(344,'back',()=>back());if(o.add)round(344,'plus',o.add)}
function nav(cur){E('',at(6,H-78,378,72),'navbar');
 [['con','جهات الاتصال'],['pad','لوحة الاتصال'],['log','سجل المكالمات'],['set','الإعدادات']].forEach(([k,t],n)=>{const x=282-n*90,on=k===cur;if(on)E('',at(x+2,H-71,92,58),'sel');
  E(`<img src="img/t_${k}.png" style="width:25px;height:25px;${on?'filter:brightness(.16)':''}"><span style="font-size:10.500px;font-weight:700;color:${on?'#241503':'#f3cf80'}">${t}</span>`,at(x,H-69,96,54)+'flex-direction:column;gap:4px','col',()=>go(k,null,true))})}
function face(photo,name,s){const i=el(photo||!name?'img':'div',photo||!name?'face':'letter');
 if(photo){i.src='/photo?u='+encodeURIComponent(photo);i.onerror=()=>{i.onerror=null;i.src='img/avatar.png'}}else if(!name)i.src='img/avatar.png';else{i.textContent=[...name.trim()][0]||'؟';i.style.fontSize=s*.42+'px'}
 i.style.width=i.style.height=s+'px';i.style.flex='none';return i}
function rbtn(i,fn,s=36,gold){const b=el('div',gold?'ring sel':'ring',ic(i,s*.48),fn);b.style.cssText=`width:${s}px;height:${s}px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;cursor:pointer`;return b}
const ico=i=>{const d=el('div','ring',ic(i,18));d.style.cssText='width:36px;height:36px;flex:none';return d};
const sw=on=>el('div','sw'+(on?' on':''),'<i></i>');
const chev=()=>el('span','',ic('left',15,2,'#c99a45'));
function row(lead,title,sub,tails=[],fn,color){const r=el('div','card row',null,fn);const mid=el('div','grow',`<div class="t"${color?` style="color:${color}"`:''}>${title}</div>${sub?`<div class="s">${sub}</div>`:''}`);r.append(lead,mid,...tails);return r}
const sec=t=>el('div','g',esc(t));
function section(t){const d=sec(t);d.style.cssText='font-size:13px;font-weight:700;margin:2px 6px 7px';return d}
function list(y,h=H-82-y){const l=E('',at(14,y,362,h),'scroll');return l}
// Long lists are drawn a screenful at a time.
function fill(box,items,draw){let i=0;const more=()=>{for(const end=Math.min(items.length,i+40);i<end;i++){const x=draw(items[i],i);if(x)box.append(...[].concat(x))}};
 box.onscroll=()=>{if(i<items.length&&box.scrollTop+box.clientHeight>box.scrollHeight-300)more()};more()}
function chips(y,items,cur,pick){const d=E('',at(14,y,362,34)+'display:flex;gap:8px');items.forEach(([k,t,i])=>{const c=el('div','f chip '+(k===cur?'sel':'card'),ic(i,14)+t,()=>pick(k));c.style.cssText='flex:1;height:34px;border-radius:17px;justify-content:center;gap:6px;font-size:11.500px;font-weight:700;cursor:pointer';d.append(c)});return d}
function gold(y,t,i,fn,x=14,w=362,cls='sel'){return E(`${ic(i,19)}<span>${t}</span>`,at(x,y,w,46)+'display:flex;justify-content:center;gap:9px;font-weight:700;font-size:14px;border-radius:23px','f '+cls,fn)}
function field(y,icon,hint,value='',type='text'){const f=E(ic(icon,18,1.7,'#ffd47e'),at(24,y,342,50)+'display:flex;gap:11px;padding:0 16px;border-radius:16px','card f');
 const i=document.createElement('input');i.placeholder=hint;i.value=value;i.type=type==='tel'?'tel':'text';if(type==='tel'){i.dir='ltr'}f.append(i);return i}
function search(y,hint,onInput){const f=E(ic('search',18,1.8,'#ffd47e'),at(14,y,362,40)+'display:flex;gap:10px;padding:0 15px;border-radius:20px','card f');const i=document.createElement('input');i.placeholder=hint;i.style.fontSize='13px';f.append(i);i.oninput=()=>onInput(i.value.trim());return i}
let tt;function toast(t){document.getElementById('toast')?.remove();const d=E(esc(t),at(40,H-150,310,40)+'line-height:38px;text-align:center;font-size:13px;white-space:nowrap','card');d.id='toast';clearTimeout(tt);tt=setTimeout(()=>d.remove(),2200)}
function closeSheet(){const v=document.getElementById('veil');if(v){v.remove();return true}return false}
function sheet(title,parts){closeSheet();const v=el('div');v.id='veil';const s=el('div');s.id='sheet';s.append(el('h3','',esc(title)),...parts.filter(Boolean));v.append(s);v.onclick=e=>{if(e.target===v)v.remove()};s.onclick=e=>e.stopPropagation();app.append(v);return s}
const opt=(t,fn,cls='',i)=>el('div','opt '+cls,(i?ic(i,18):'')+`<span>${esc(t)}</span>`,()=>{closeSheet();fn()});
const note=t=>el('div','s',esc(t));
function confirmBox(title,text,yes,fn){sheet(title,[note(text),opt(yes,fn,'main'),opt('إلغاء',()=>{})])}
function ask(title,hint,fn,value='',type='text'){const i=document.createElement(type==='area'?'textarea':'input');i.placeholder=hint;i.value=value;if(type==='tel'){i.type='tel';i.dir='ltr'}
 const box=el('div','opt');box.append(i);sheet(title,[box,opt('حفظ',()=>{const v=i.value.trim();if(v)fn(v)},'main')]);setTimeout(()=>i.focus(),80)}
const clock=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const dayName=t=>{const d=new Date(t),n=new Date();const days=Math.round((new Date(n.toDateString())-new Date(d.toDateString()))/864e5);return days===0?'اليوم':days===1?'أمس':days===-1?'بكرة':d.toLocaleDateString('ar-u-nu-latn',{weekday:'long',day:'numeric',month:'long'})};
const dur=s=>s<60?s+' ثانية':s<3600?Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' دقيقة':Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0')+' ساعة';
