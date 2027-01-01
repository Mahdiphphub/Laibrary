const $=s=>document.querySelector(s),q=$('#q'),file=$('#file'),d=$('#d');
let S={items:[],sales:[],bills:[],tiers:[[60,10],[100,20],[180,30],[300,40],[1e9,50]],undo:null},db,filter='همه';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const norm=s=>String(s).toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[آأإ]/g,'ا').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[\s\u200c'’\-]/g,'');
const num=v=>Number(String(v).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)));
const price=b=>Math.ceil((b+S.tiers.find(t=>b<=t[0])[1])/5)*5;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const save=()=>new Promise((ok,no)=>{const t=db.transaction('s','readwrite');t.objectStore('s').put(S,'state');t.oncomplete=ok;t.onerror=t.onabort=()=>{alert('ذخیره نشد! حافظه موبایل را بررسی کنید.');no()}});
function render(){
 const k=norm(q.value);
 $('#filters').innerHTML=['همه','موجود','رو به ختم','تمام‌شده'].map(f=>`<button class="${f==filter?'on':''}" onclick="filter='${f}';render()">${f}</button>`).join('');
 const a=S.items.filter(i=>norm(i.n+' '+i.alt).includes(k)&&(filter=='همه'||filter=='موجود'&&i.q>0||filter=='رو به ختم'&&i.q>0&&i.q<=2||filter=='تمام‌شده'&&i.q<1))
  .sort((x,y)=>/^[a-z]/i.test(x.n)-/^[a-z]/i.test(y.n)||x.n.localeCompare(y.n,'fa',{numeric:true}));
 let h='',L='',az='';
 a.forEach(i=>{const l=i.n[0].toUpperCase().replace('آ','ا');if(l!=L){L=l;const id='l'+l.charCodeAt(0);h+=`<h2 id="${id}">${esc(l)}</h2>`;az+=`<a href="#${id}">${esc(l)}</a>`}
  h+=`<div class="r"><div onclick="edit('${i.id}')"><b>${esc(i.n)}</b><small class="${i.q<1?'out':i.q<=2?'low':''}">موجود: ${i.q}${i.check?' (نام بررسی شود)':''}</small></div><span class="p">${i.sell}</span><button ${i.q<1?'disabled class="s"':''} onclick="sell('${i.id}')">فروختم</button></div>`});
 $('#list').innerHTML=h||(S.items.length?'<p>چیزی پیدا نشد.</p>':'<p>هنوز جنسی ثبت نشده. «وارد کردن بل» را بزنید و فایل ketabha-vorod.json را انتخاب کنید.</p>');$('#az').innerHTML=az;
}
function show(h){d.innerHTML=h+'<div class="a"><button class="s" onclick="d.close()">بستن</button></div>';d.open||d.showModal()}
function toast(msg,undo){const t=$('#toast');t.innerHTML=`<span>${msg}</span>`;if(undo){const b=document.createElement('button');b.textContent='برگشت';b.onclick=()=>{undo();t.style.display='none'};t.append(b)}t.style.display='flex';clearTimeout(t.x);t.x=setTimeout(()=>t.style.display='none',7000)}
function sell(id){const i=S.items.find(x=>x.id==id);
 show(`<h3>${esc(i.n)}</h3><label>قیمت فروش هر دانه<input id="sp" inputmode="decimal" value="${i.sell}"></label><label>تعداد (موجود ${i.q})<input id="sq" inputmode="numeric" value="1"></label><p id="info"></p><button class="s" id="eye">👁 قیمت خرید</button> <button id="ok">ثبت فروش</button>`);
 let see=false;const sp=$('#sp'),sq=$('#sq');
 const info=()=>{const p=num(sp.value),g=(p-i.buy)*num(sq.value),el=$('#info');el.className=p<i.buy?'out':'';el.textContent=p<i.buy?'⚠️ این فروش تاوان دارد'+(see?`: ${-g}`:''):see?`خرید: ${i.buy} | فایده: ${g} | جای تخفیف هر دانه: ${p-i.buy}`:''};
 sp.oninput=sq.oninput=info;$('#eye').onclick=()=>{see=!see;info()};info();
 $('#ok').onclick=async()=>{const p=num(sp.value),n=num(sq.value);if(!(p>0&&Number.isInteger(n)&&n>0&&n<=i.q))return alert('قیمت یا تعداد درست نیست.');if(p<i.buy&&!confirm('این فروش تاوان دارد. ثبت شود؟'))return;
  const s={id:uid(),item:id,n:i.n,q:n,price:p,buy:i.buy,at:Date.now()};i.q-=n;S.sales.push(s);await save();d.close();render();toast('فروش ثبت شد',()=>unsell(s.id))}}
async function unsell(id){const s=S.sales.find(x=>x.id==id);if(!s)return;const i=S.items.find(x=>x.id==s.item);if(i)i.q+=s.q;S.sales=S.sales.filter(x=>x!=s);await save();render()}
function edit(id){const i=S.items.find(x=>x.id==id)||{n:'',q:1,buy:'',sell:'',alt:''};
 show(`<h3>${id?'ویرایش جنس':'جنس نو'}</h3><label>نام<input id="en" value="${esc(i.n)}"></label><label>نام‌های دیگر برای جستجو<input id="ea" value="${esc(i.alt)}"></label><label>تعداد موجود<input id="eq" inputmode="numeric" value="${i.q}"></label><label>قیمت خرید واقعی<input id="eb" type="${id?'password':'text'}" inputmode="decimal" value="${i.buy}" onfocus="this.type='text'"></label><label>قیمت فروش (خالی = خودکار)<input id="es" inputmode="decimal" value="${i.manual?i.sell:''}" placeholder="${i.sell}"></label><div class="a"><button id="ok">ذخیره</button>${id?'<button class="s out" id="del">حذف</button>':''}</div>`);
 $('#ok').onclick=async()=>{const n=$('#en').value.trim(),c=num($('#eq').value),b=num($('#eb').value),s=num($('#es').value);if(!n||!Number.isInteger(c)||c<0||!(b>0)||!(s>=0))return alert('نام، تعداد و قیمت خرید را درست بنویسید.');
  if(!id&&S.items.some(x=>norm(x.n)==norm(n)))return alert('این جنس ثبت است. آن را از لیست باز کرده تعدادش را زیاد کنید.');
  Object.assign(i,{n,alt:$('#ea').value,q:c,buy:b,manual:s>0,sell:s>0?s:price(b),check:false});if(!id){i.id=uid();S.items.push(i)}await save();d.close();render()};
 if(id)$('#del').onclick=async()=>{if(confirm('این جنس حذف شود؟')){S.items=S.items.filter(x=>x!=i);await save();d.close();render()}}}
function report(){const now=new Date(),day=now.toDateString(),sum=a=>`فروش: ${a.reduce((t,s)=>t+s.price*s.q,0)} | فایده: ${a.reduce((t,s)=>t+(s.price-s.buy)*s.q,0)}`;
 show(`<h3>گزارش (افغانی)</h3><p>امروز<br>${sum(S.sales.filter(s=>new Date(s.at).toDateString()==day))}</p><p>۳۰ روز آخر<br>${sum(S.sales.filter(s=>now-s.at<2592e6))}</p><p>ارزش خرید اجناس موجود: ${S.items.reduce((t,i)=>t+i.buy*i.q,0)}</p><h3>فروش‌های آخر</h3>${S.sales.slice(-15).reverse().map(s=>`<div class="r"><div>${esc(s.n)}<br><small>${s.q} × ${s.price}</small></div><button class="s" onclick="confirm('این فروش برگشت داده شود؟')&&unsell('${s.id}').then(report)">برگشت</button></div>`).join('')||'<p>هنوز فروشی نیست.</p>'}`)}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
const today=()=>new Date().toISOString().slice(0,10);
const backup=()=>download(`gudam-backup-${today()}.json`,JSON.stringify({app:'gudam',type:'backup',state:S}),'application/json');
const csv=()=>download(`gudam-${today()}.csv`,'\ufeff'+[['نام','تعداد','قیمت خرید','قیمت فروش'],...S.items.map(i=>[i.n,i.q,i.buy,i.sell])].map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n'),'text/csv');
function settings(){show(`<h3>تنظیمات</h3><div class="a"><button onclick="backup()">پشتیبان‌گیری</button><button onclick="file.click()">بازیابی پشتیبان</button><button class="s" onclick="csv()">خروجی اکسل</button>${S.undo?'<button class="s" onclick="undoImport()">برگشت آخرین بل</button>':''}</div><label>جدول فایده: هر سطر «تا قیمت خرید، فایده»<textarea id="t" rows="5" dir="ltr">${S.tiers.map(t=>t[0]+','+t[1]).join('\n')}</textarea></label><div class="a"><button id="ok">ذخیره جدول</button></div>`);
 $('#ok').onclick=async()=>{const t=$('#t').value.trim().split('\n').map(l=>l.split(/[,،]/).map(num)).sort((a,b)=>a[0]-b[0]);if(t.some(r=>r.length!=2||!(r[0]>0)||!(r[1]>=0)))return alert('جدول درست نیست.');t[t.length-1][0]=1e9;S.tiers=t;S.items.forEach(i=>{if(!i.manual)i.sell=price(i.buy)});await save();d.close();render()}}
async function undoImport(){const u=S.undo;if(S.sales.length!=u.sales)return alert('بعد از این بل فروش ثبت شده، برگشت ممکن نیست. اجناس را دستی اصلاح کنید.');if(!confirm('آخرین بل و تغییرات دستی بعد از آن برگشت داده شود؟'))return;S.items=u.items;S.bills=u.bills;S.undo=null;await save();d.close();render()}
file.onchange=async()=>{try{const x=JSON.parse(await file.files[0].text());file.value='';if(x.app!='gudam')throw 0;
 if(x.type=='backup'){if(!Array.isArray(x.state.items))throw 0;if(confirm('تمام معلومات فعلی با پشتیبان عوض شود؟')){S=x.state;await save();d.close();render()}return}
 const old=x.bills.filter(b=>S.bills.includes(b.no)).map(b=>b.no),a=x.items.filter(i=>!old.includes(i.bill));
 if(!a.length)return alert('این بل‌ها قبلاً وارد شده‌اند.');
 if(a.some(i=>!i.n||!(i.q>0)||!(i.buy>0)))throw 0;
 const bad=x.bills.filter(b=>Math.abs(x.items.filter(i=>i.bill==b.no).reduce((t,i)=>t+i.q*i.buy,0)-b.total)>1).map(b=>b.no);
 show(`<h3>پیش‌نمایش: ${a.length} سطر</h3>${old.length?`<p class="low">بل‌های تکراری رد شد: ${old.join('، ')}</p>`:''}${bad.length?`<p class="out">مجموع برابر نیست، بل: ${bad.join('، ')}</p>`:''}<p>نام‌ها را بررسی و در صورت ضرورت اصلاح کنید.</p>${a.map((i,k)=>{const e=S.items.find(y=>norm(y.n)==norm(i.n));return`<label class="${i.check?'low':''}">${i.check?'⚠️ ':''}${e?'اضافه به موجود':'نو'} | تعداد ${i.q} | خرید ${i.buy}${e&&e.buy!=i.buy?` (قبلاً ${e.buy})`:''}<input data-k="${k}" value="${esc(i.n)}"></label>`}).join('')}<div class="a"><button id="ok">تأیید و ذخیره</button></div>`);
 $('#ok').onclick=async()=>{$('#ok').disabled=true;S.undo=structuredClone({items:S.items,bills:S.bills,sales:S.sales.length});
  d.querySelectorAll('[data-k]').forEach(el=>{const i=a[el.dataset.k],n=el.value.trim()||i.n,e=S.items.find(y=>norm(y.n)==norm(n));
   if(e){e.q+=i.q;e.buy=i.buy;if(!e.manual)e.sell=price(i.buy)}else S.items.push({id:uid(),n,q:i.q,buy:i.buy,sell:price(i.buy),alt:i.alt||'',check:i.check&&n==i.n})});
  S.bills.push(...x.bills.map(b=>b.no).filter(n=>!old.includes(n)));await save();d.close();render();toast('اجناس اضافه شد')}
}catch{file.value='';alert('این فایل درست نیست.')}};
q.oninput=render;
const r=indexedDB.open('gudam',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');
r.onsuccess=()=>{db=r.result;const g=db.transaction('s').objectStore('s').get('state');g.onsuccess=()=>{if(g.result)S=g.result;render()}};
r.onerror=()=>alert('حافظه باز نشد. از حالت ناشناس استفاده نکنید.');
navigator.storage?.persist?.();navigator.serviceWorker?.register('sw.js');
