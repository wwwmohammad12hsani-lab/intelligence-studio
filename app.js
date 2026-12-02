const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY='intel_studio_v1';
let state=JSON.parse(localStorage.getItem(KEY)||'{"events":[],"cases":[],"settings":{"apiUrl":"","feeds":""}}');
let deferredInstall=null;
const fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]);
function save(){localStorage.setItem(KEY,JSON.stringify(state));render()}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2300)}
function id(){return crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(16).slice(2)}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function statusLabel(s){return ({pending:'در انتظار بررسی',verified:'دارای شواهد',disputed:'روایت متناقض',unverified:'تأییدنشده'})[s]||s}
function go(tab){$$('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));$$('.panel').forEach(p=>p.classList.toggle('active',p.id===tab));}
$$('.tab').forEach(b=>b.onclick=()=>go(b.dataset.tab));$$('.feature').forEach(b=>b.onclick=()=>go(b.dataset.go));
function render(){
 $('#eventCount').textContent=fa(state.events.length);$('#caseCount').textContent=fa(state.cases.length);$('#reviewCount').textContent=fa(state.events.filter(e=>e.status==='pending').length);
 const recent=state.events.slice().sort((a,b)=>b.created-a.created).slice(0,4);
 $('#recent').className=recent.length?'list':'list empty';$('#recent').innerHTML=recent.length?recent.map(card).join(''):'هنوز خبری ثبت نشده است.';
 const q=($('#searchNews').value||'').trim().toLowerCase(),f=$('#filterStatus').value;
 const ev=state.events.filter(e=>(f==='all'||e.status===f)&&(!q||(e.title+' '+e.place+' '+e.summary).toLowerCase().includes(q))).sort((a,b)=>b.created-a.created);
 $('#newsList').className=ev.length?'list':'list empty';$('#newsList').innerHTML=ev.length?ev.map(card).join(''):'خبری مطابق جست‌وجو پیدا نشد.';
 $('#caseEvents').innerHTML=state.events.map(e=>`<option value="${e.id}">${esc(e.title)}</option>`).join('');
 $('#caseList').className=state.cases.length?'list':'list empty';$('#caseList').innerHTML=state.cases.length?state.cases.map(c=>`<article class="item"><h4>${esc(c.title)}</h4><p>${esc(c.note||'بدون یادداشت')}</p><div class="meta"><span class="tag">${fa(c.eventIds.length)} خبر مرتبط</span><span>${new Date(c.created).toLocaleDateString('fa-IR')}</span></div><div class="item-actions"><button data-case-del="${c.id}">حذف پرونده</button></div></article>`).join(''):'هنوز پرونده‌ای ایجاد نشده است.';
 $('#studioCase').innerHTML=state.cases.map(c=>`<option value="${c.id}">${esc(c.title)}</option>`).join('');
 $('#apiUrl').value=state.settings.apiUrl||'';$('#feeds').value=state.settings.feeds||'';
 $$('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('این خبر حذف شود؟')){state.events=state.events.filter(e=>e.id!==b.dataset.del);state.cases.forEach(c=>c.eventIds=c.eventIds.filter(x=>x!==b.dataset.del));save()}});
 $$('[data-case-del]').forEach(b=>b.onclick=()=>{if(confirm('پرونده حذف شود؟')){state.cases=state.cases.filter(c=>c.id!==b.dataset.caseDel);save()}});
}
function card(e){return `<article class="item"><h4>${esc(e.title)}</h4><div class="meta"><span class="tag">${esc(e.category)}</span><span class="tag">${esc(e.place||'منطقه نامشخص')}</span><span class="tag">${statusLabel(e.status)}</span><span>${new Date(e.created).toLocaleDateString('fa-IR')}</span></div><p>${esc(e.summary||'بدون خلاصه')}</p>${e.source?`<p><a href="${esc(e.source)}" target="_blank" rel="noopener">مشاهده منبع ↗</a></p>`:''}<div class="item-actions"><button data-del="${e.id}">حذف خبر</button></div></article>`}
$('#eventForm').onsubmit=e=>{e.preventDefault();const source=$('#source').value.trim();if(source&&!/^https?:\/\//i.test(source)){toast('لینک منبع باید با http یا https شروع شود');return}
state.events.push({id:id(),title:$('#title').value.trim(),place:$('#place').value.trim(),category:$('#category').value,source,summary:$('#summary').value.trim(),published:$('#published').value,status:$('#status').value,created:Date.now()});e.target.reset();save();toast('خبر ذخیره شد')};
$('#caseForm').onsubmit=e=>{e.preventDefault();const ids=[...$('#caseEvents').selectedOptions].map(o=>o.value);state.cases.push({id:id(),title:$('#caseTitle').value.trim(),note:$('#caseNote').value.trim(),eventIds:ids,created:Date.now()});e.target.reset();save();toast('پرونده ساخته شد')};
$('#searchNews').oninput=render;$('#filterStatus').onchange=render;
$('#settingsForm').onsubmit=e=>{e.preventDefault();state.settings={apiUrl:$('#apiUrl').value.trim().replace(/\/$/,''),feeds:$('#feeds').value.trim()};save();toast('تنظیمات ذخیره شد')};
async function api(path,opts={}){const base=state.settings.apiUrl;if(!base)throw Error('آدرس سرور تنظیم نشده است');const r=await fetch(base+path,{...opts,headers:{'Content-Type':'application/json',...(opts.headers||{})}});if(!r.ok)throw Error('خطای سرور: '+r.status);return r.json()}
$('#testServer').onclick=async()=>{try{const r=await api('/api/health');$('#connection').textContent='سرور متصل';$('#settingsMsg').textContent='اتصال موفق: '+JSON.stringify(r);toast('اتصال موفق')}catch(err){$('#connection').textContent='حالت محلی';$('#settingsMsg').textContent=err.message;toast('اتصال برقرار نشد')}};
$('#syncBtn').onclick=async()=>{try{const feeds=$('#feeds').value.split(/\n/).map(x=>x.trim()).filter(Boolean);if(!feeds.length)throw Error('ابتدا آدرس RSS را در تنظیمات وارد کن');const r=await api('/api/feeds/sync',{method:'POST',body:JSON.stringify({feeds})});let added=0;(r.items||[]).forEach(x=>{if(!state.events.some(e=>e.source===x.source&&e.title===x.title)){state.events.push({id:id(),title:x.title,place:x.place||'',category:x.category||'سایر',source:x.source,summary:x.summary||'',published:x.published||'',status:'pending',created:Date.now()});added++}});save();toast(fa(added)+' خبر جدید دریافت شد')}catch(err){toast(err.message)}};
$('#makeScript').onclick=()=>{const c=state.cases.find(x=>x.id===$('#studioCase').value);if(!c){toast('ابتدا یک پرونده بساز');return}const ev=state.events.filter(x=>c.eventIds.includes(x.id));const fmt=$('#format').value;let out=`عنوان پیشنهادی: ${c.title}\n\n`;out+=fmt==='short'?'[هوک | ۰ تا ۵ ثانیه]\nیک پرسش مهم درباره این تحول وجود دارد...\n\n[زمینه | ۵ تا ۱۵ ثانیه]\n':'[مقدمه]\nموضوع این گزارش و اهمیت آن را معرفی می‌کنیم.\n\n[زمینه تاریخی و خبری]\n';out+=`[اطلاعات ثبت‌شده]\n${ev.length?ev.map((x,i)=>`${i+1}. ${x.title}\nمنبع: ${x.source||'منبع ثبت نشده'}\nوضعیت: ${statusLabel(x.status)}\n${x.summary}`).join('\n\n'):'برای این پرونده هنوز خبری پیوند داده نشده است.'}\n\n[یادداشت تحلیلگر]\n${c.note||'یادداشت تحلیلی ثبت نشده است.'}\n\n[نکات نیازمند بررسی]\n- ادعاهای اصلی با منبع مستقل تطبیق داده شوند.\n- تاریخ، مکان و ارقام دوباره بررسی شوند.\n- دیدگاه‌های مخالف و اطلاعات نامعلوم ذکر شوند.\n\n[پایان‌بندی]\nکدام بخش این ماجرا هنوز روشن نشده است؟ دیدگاه خود را با ذکر دلیل بنویسید.\n\nتذکر: این متن پیش‌نویس ماشینی مبتنی بر داده‌های ثبت‌شده است و پیش از انتشار باید راستی‌آزمایی و ویرایش شود.`;$('#script').value=out;toast('پیش‌نویس آماده شد')};
$('#copyScript').onclick=async()=>{try{await navigator.clipboard.writeText($('#script').value);toast('متن کپی شد')}catch(e){toast('کپی خودکار ممکن نیست؛ متن را انتخاب کن')}};
$('#downloadScript').onclick=()=>download('scenario.txt',$('#script').value,'text/plain;charset=utf-8');
function download(name,data,type){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type}));a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}
$('#exportData').onclick=()=>download('intelligence-backup.json',JSON.stringify(state,null,2),'application/json');
$('#importData').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(!Array.isArray(d.events)||!Array.isArray(d.cases))throw Error();if(confirm('اطلاعات فعلی با نسخه پشتیبان جایگزین شود؟')){state={events:d.events,cases:d.cases,settings:d.settings||{apiUrl:'',feeds:''}};save();toast('بازیابی انجام شد')}}catch(err){toast('فایل پشتیبان معتبر نیست')}e.target.value=''};
function status(){if(navigator.onLine){$('#connection').textContent=state.settings.apiUrl?'سرور تنظیم‌شده':'آنلاین · محلی'}else $('#connection').textContent='بدون اینترنت'}
window.addEventListener('online',status);window.addEventListener('offline',status);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;$('#installBtn').hidden=false});
$('#installBtn').onclick=async()=>{if(deferredInstall){deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$('#installBtn').hidden=true}};
if('serviceWorker'in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
render();status();
