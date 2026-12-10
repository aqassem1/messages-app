'use strict';
// SMS carries text only, so stickers are drawn with emoji and look the same kind of thing on any phone.
const art=(a,words,b)=>a+'\n'+words+'\n'+(b||a);
const STICKERS=[
 ['تحايا',[art('🌸🌸🌸','صباح الخير'),art('☀️🌻☀️','صباح النور','🌻☀️🌻'),art('☕🥐☕','صباحك سكر'),art('🌙✨🌙','مساء الخير'),art('🌆💜🌆','مساء الورد'),art('😴🌙⭐','تصبح على خير'),art('👋😊👋','السلام عليكم'),art('🌹🤝🌹','وعليكم السلام'),art('🤗💛🤗','وحشتني'),art('✈️🌍💙','بالسلامة')]],
 ['مناسبات',[art('🕌✨🕌','جمعة مباركة'),art('🌙🏮🌙','رمضان كريم'),art('🎊🌙🎊','عيد مبارك','🐑✨🐑'),art('🕋🤍🕋','حج مبرور'),art('🎂🎉🎁','كل عام وأنت بخير','🎈🥳🎈'),art('💍💐💍','ألف مبروك الزواج'),art('👶🍼💙','مبروك المولود'),art('👶🎀💗','مبروك المولودة'),art('🎓⭐🎓','مبروك التخرج'),art('🏡🔑✨','مبروك البيت الجديد'),art('🚗💨🎉','مبروك السيارة')]],
 ['مشاعر',[art('❤️❤️❤️','أحبك'),art('🥺👉👈','لا تزعل'),art('🙏💐🙏','آسف حقك علي'),art('🌷💛🌷','شكراً من القلب'),art('🤲✨🤲','الله يعافيك'),art('🤍🕊️🤍','الله يرحمه ويغفر له'),art('💪🌱💪','الله يشفيك'),art('👏🏆👏','كفو عليك'),art('😂😂😂','ميت ضحك','🤣🤣🤣'),art('😤🔥😤','زعلان منك'),art('🤔❓🤔','وينك مختفي')]],
 ['سريعة',['👍👍👍\nتمام','🏃‍♂️💨\nجاي بالطريق','⏳🙂\nدقيقة وأرجع لك','📵😴\nكنت نايم','📞❓\nأقدر أتصل؟','📍🗺️\nأرسل الموقع','🚗🚦\nأنا أسوق','🤝✅\nاتفقنا','🙅‍♂️❌\nما أقدر','🔋🪫\nجوالي بيطفي']],
 ['وجوه غريبة',['( ͡° ͜ʖ ͡°)','¯\\_(ツ)_/¯','(╯°□°)╯︵ ┻━┻','┬─┬ノ( º _ ºノ)','ಠ_ಠ','(ಥ﹏ಥ)','(づ｡◕‿‿◕｡)づ','(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧','ʕ•ᴥ•ʔ','(•_•)\n( •_•)>⌐■-■\n(⌐■_■)','(☞ﾟヮﾟ)☞','☜(ﾟヮﾟ☜)','(ง\'̀-\'́)ง','ᕦ(ò_óˇ)ᕤ','(◕‿◕✿)','(¬‿¬)','(；一_一)','(⊙_⊙)','(＾▽＾)','(￣▽￣*)ゞ','(－‸ლ)','(ノಠ益ಠ)ノ彡┻━┻','╰(*°▽°*)╯','(っ˘ڡ˘ς)','(=^･ω･^=)','▼・ᴥ・▼','(⌒‿⌒)♡','♪♬ヾ(´︶`♡)ﾉ','(｡•̀ᴗ-)✧','ᶘ ᵒᴥᵒᶅ','<°)))><','@(ᵕ.ᵕ)@','(∩｀-´)⊃━☆ﾟ.*･｡ﾟ','(×_×)','(T_T)','(•ө•)♡','₍ᐢ.ˬ.ᐢ₎','૮₍ ˶ᵔ ᵕ ᵔ˶ ₎ა']],
 ['زخارف',['✦•┈๑⋅⋯ ⋯⋅๑┈•✦','꧁༺ ♥ ༻꧂','·˚ ༘₊·꒰➳ ꒱‧₊˚','◥꧁ 👑 ꧂◤','✿❀✿❀✿❀✿','★彡 ✨ 彡★','﷽','❥ ❥ ❥','『  』','【  】','۞','❁','♛','✧･ﾟ: *✧･ﾟ:*']]];

let supported=null;
// Hide emoji this phone's font cannot draw, so no empty boxes get sent.
function emojiGroups(){if(!supported){const all=[];for(const g of EMOJI_GROUPS)for(const e of g[2])all.push(...(Array.isArray(e)?e:[e]));const ok=new Set(JSON.parse(N.supported(JSON.stringify(all))));
  supported=EMOJI_GROUPS.map(([tab,name,items])=>[tab,name,items.map(e=>Array.isArray(e)?e.filter(x=>ok.has(x)):ok.has(e)?[e]:[]).filter(a=>a.length)])}return supported}
let panelTab=-1;
function emojiPanel(add,erase,close){const tabs=h('div','etabs'),body=h('div','ebody');
 const used=()=>load('recentEmoji');
 const pick=e=>{add(e);if(e.length<16){const r=used().filter(x=>x!==e);r.unshift(e);save('recentEmoji',r.slice(0,40))}};
 const cell=(variants,cls)=>{const d=h('div',cls||null,variants[0]);d.onclick=()=>pick(variants[0]);if(variants.length>1)hold(d,()=>openSheet(H('اختر الشكل'),h('div','emo',variants.map(v=>{const x=h('div',null,v);x.onclick=()=>{closeSheet();pick(v)};return x}))));return d};
 const paint=()=>{body.replaceChildren();body.scrollTop=0;for(const t of tabs.children)t.classList.toggle('on',t.dataset.i===String(panelTab));
  if(panelTab===-2){for(const[name,list]of STICKERS){body.append(H(name));const g=h('div',name==='وجوه غريبة'||name==='زخارف'?'kgrid':'sgrid');for(const s of list){const d=h('div','g',s);d.onclick=()=>add(s);g.append(d)}body.append(g)}return}
  const g=h('div','egrid'),list=panelTab===-1?used().map(e=>[e]):emojiGroups()[panelTab][2];for(const v of list)g.append(cell(v));
  body.append(H(panelTab===-1?'المستخدمة مؤخراً':emojiGroups()[panelTab][1]),g);if(!list.length)body.append(h('div','s','اختر من الأقسام فوق'))};
 const tab=(i,label)=>{const d=h('div',null,label);d.dataset.i=i;d.onclick=()=>{panelTab=i;paint()};tabs.append(d)};
 tab(-1,'🕘');tab(-2,'✨');emojiGroups().forEach((g,i)=>tab(i,g[0]));
 if(panelTab===-1&&!used().length)panelTab=0;
 const del=h('div',null,'⌫');del.onclick=erase;const x=h('div',null,'⌄');x.onclick=close;
 paint();return h('div','epanel',h('div','ebar',del,tabs,x),body)}
// Messages made only of a few emoji are shown large, like stickers.
const onlyEmoji=t=>t.length<=40&&/^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[‍️⃣\s]|\p{Emoji_Modifier}|[\u{e0020}-\u{e007f}])+$/u.test(t)&&!/^\s*$/.test(t);
