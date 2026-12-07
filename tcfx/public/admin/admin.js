const COL=['color','Cover colour (leave as is for the automatic colour)','color'];
const T={
firms:{label:'Prop firms',one:'prop firm',f:[['name','Firm name'],['code','Discount code'],['discount','Discount (for example 10% off)'],['url','Firm link (https://...)'],['sort','Order (1 shows first)','number'],COL,['active','Show on site','check']]},
payout:{label:'Payouts',one:'payout',t:'posts',f:[['title','Title (for example Member payout, FundedNext)'],['amount','Amount (for example $2,400)'],['detail','Note','area'],['image','Proof image link (optional)'],COL,['date','Date','date']]},
trade:{label:'Trades',one:'trade',t:'posts',f:[['title','Trade (for example EURUSD long)'],['amount','Result (for example +3.2R)'],['detail','Analysis or note','area'],['image','Chart image link (optional)'],COL,['date','Date','date']]},
perk:{label:'Server books',one:'server book',t:'posts',f:[['title','Title (for example Free Analysis)'],['amount','Short line under the title'],['detail','Description','area'],COL,['date','Date (newest first)','date']]},
settings:{label:'Site settings'}};
const SF=[['Brand',[['wm1','Wordmark line 1'],['wm2','Wordmark line 2 (blank to hide)'],['title','Browser tab title']]],
['Headline and button',[['h1a','Headline line 1'],['h1b','Headline line 2, before the little book'],['h1c','Headline line 2, after the little book'],['sub','Line under the headline','area'],['cta','Main button label'],['cta2','Main button label in grid view']]],
['Links (leave blank to hide)',[['discord','Discord invite link'],['ig','Instagram link'],['x','X link'],['yt','YouTube link'],['tt','TikTok link'],['tg','Telegram link'],['mail','Contact email']]],
['Footer note',[['legal','Disclaimer text','area']]],
['Colours',[['paper','Page background','color'],['ink','Text and buttons','color']]],
['Show or hide',[['showJoin','Show the Join Discord button','check'],['showCounter','Show the books and members counter','check'],['showLogo','Show the logo next to the wordmark','check'],['fill','Fill the ring with default server books when there are fewer than 12 books','check']]]];
let tab='firms',edit=null,rows=[];
const $=s=>document.querySelector(s),e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const show=v=>{$('#login').hidden=v;$('#app').hidden=!v},say=(m,bad)=>{$('#msg').style.color=bad?'#c2362b':'#1f8a4c';$('#msg').textContent=m;clearTimeout(say.t);say.t=setTimeout(()=>$('#msg').textContent='',3500)};
let theme='dark';try{theme=localStorage.getItem('tcfx_theme')||'dark'}catch{}
function applyTheme(t){theme=t==='day'?'day':'dark';document.body.classList.toggle('dark',theme==='dark');try{localStorage.setItem('tcfx_theme',theme)}catch{}const b=$('#thb');if(b)b.textContent=theme==='dark'?'Day Mode':'Dark Mode'}
applyTheme(theme);if($('#thb'))$('#thb').onclick=()=>applyTheme(theme==='dark'?'day':'dark');
const api=(p,m='GET',b)=>fetch('/api/'+p,{method:m,headers:b?{'content-type':'application/json'}:undefined,body:b&&JSON.stringify(b)}).then(async r=>{const d=await r.json().catch(()=>({}));if(r.status===401&&p!=='login'&&p!=='password'){show(0);throw d.error}if(!r.ok)throw d.error||'Something went wrong';return d});
async function load(){$('#msg').textContent='';if(tab==='settings')return drawSettings();const c=T[tab];rows=await api(c.t?'posts?type='+tab:'firms?all=1');draw()}
function tabs(){$('#tabs').innerHTML=Object.keys(T).map(k=>`<button class="btn ${k==tab?'':'o'}" data-t="${k}">${T[k].label}</button>`).join('');$('#pwf').hidden=tab!=='settings';$('#dcf').hidden=tab!=='settings'}
function field([k,l,t],v){return t=='area'?`<label>${l}<textarea name="${k}" rows="3">${e(v)}</textarea></label>`:t=='check'?`<label><input type="checkbox" name="${k}" ${v&&v!=='0'?'checked':''} style="width:auto"> ${l}</label>`:`<label>${l}<input name="${k}" type="${t||'text'}" value="${e(v)}" ${k=='title'||k=='name'||k=='code'?'required':''}></label>`}
function draw(){tabs();const c=T[tab],r=edit&&rows.find(x=>x.id==edit)||{};
$('#form').innerHTML=`<h3 class="s" style="margin-top:0">${edit?'Edit':'Add'} ${c.one}</h3>`+c.f.map(f=>field(f,r[f[0]]??(f[0]=='active'?1:f[0]=='date'?new Date().toISOString().slice(0,10):f[0]=='color'?'#f26b1d':''))).join('')+`<button class="btn">${edit?'Save changes':'Add '+c.one}</button> ${edit?'<button type="button" class="btn o" data-x="1">Cancel</button>':''}`;
$('#list').innerHTML=rows.length?rows.map(x=>`<div class="card row"><div><b>${e(x.name||x.title)}</b><span class="mu">${e(x.code||x.amount)} ${x.active===0?'(hidden)':''}</span></div><div><button class="btn o" data-e="${x.id}">Edit</button> <button class="btn o" data-d="${x.id}">Delete</button></div></div>`).join(''):'<p class="mu">Nothing here yet. Add your first one above.</p>'}
async function drawSettings(){tabs();const [S0,dc]=await Promise.all([api('settings'),api('discord').catch(()=>({}))]);const S={...DEF,...S0};$('#list').innerHTML='';
const dcf=$('#dcf');if(dcf){$('#dcr').textContent=location.origin+'/api/auth/callback';dcf.clientId.value=dc.clientId||'';dcf.guildId.value=dc.guildId||'';dcf.clientSecret.value='';dcf.clientSecret.placeholder=dc.hasSecret?'Secret saved — leave blank to keep current':'Paste Discord client secret'}
$('#form').innerHTML=`<h3 class="s" style="margin-top:0">Logo</h3><div class="lp"><img id="lp" src="/api/logo?v=${Date.now()}" alt="Current logo"><div><input type="file" id="lf2" accept="image/png,image/jpeg,image/webp"><button type="button" class="btn o" data-rl="1" style="margin-top:8px">Reset to default logo</button></div></div>`
+SF.map(([g,fs])=>`<h3 class="s">${g}</h3>`+fs.map(f=>field(f,S[f[0]])).join('')).join('')+`<button class="btn" style="margin-top:14px">Save settings</button>`;
const lpImg=$('#lp');if(lpImg)lpImg.onerror=()=>{lpImg.onerror=null;lpImg.src='/assets/logo.png'}}
$('#form').onsubmit=async ev=>{ev.preventDefault();const f=ev.target;
if(tab==='settings'){const b={};SF.forEach(([,fs])=>fs.forEach(([k,,t])=>{b[k]=t=='check'?(f[k].checked?'1':'0'):f[k].value.trim()}));try{await api('settings','PUT',b);say('Saved. Refresh the site to see it.')}catch(x){say(x,1)}return}
const c=T[tab],b={};c.f.forEach(([k,,t])=>{const el=f[k];b[k]=t=='check'?+el.checked:t=='number'?+el.value||0:el.value.trim()});if(c.t)b.type=tab;
try{await api((c.t||tab)+(edit?'/'+edit:''),edit?'PUT':'POST',b);edit=null;say('Saved.');load()}catch(x){say(x,1)}};
$('#dcf').onsubmit=async ev=>{ev.preventDefault();const f=ev.target;try{const res=await api('discord','PUT',{clientId:f.clientId.value,clientSecret:f.clientSecret.value,guildId:f.guildId.value});f.clientSecret.value='';f.clientSecret.placeholder=res.hasSecret?'Secret saved — leave blank to keep current':'Paste Discord client secret';say('Discord OAuth settings saved.')}catch(x){say(x,1)}};
$('#pwf').onsubmit=async ev=>{ev.preventDefault();const f=ev.target;try{await api('password','POST',{current:f.cur.value,next:f.nw.value});f.reset();say('Password changed.')}catch(x){say(x,1)}};
$('#form').addEventListener('change',async ev=>{if(ev.target.id!=='lf2')return;const file=ev.target.files[0];if(!file)return;try{const im=new Image();im.src=URL.createObjectURL(file);await im.decode();const k=Math.min(1,600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
await api('logo','PUT',{data:c.toDataURL('image/png')});await api('settings','PUT',{logoV:String(Date.now())});$('#lp').src='/api/logo?v='+Date.now();say('Logo updated.')}catch(x){say(x||'Could not read that image',1)}});
document.addEventListener('click',async ev=>{const t=ev.target.closest('button');if(!t)return;const d=t.dataset;
if(d.t){tab=d.t;edit=null;load()}else if(d.e){edit=d.e;draw();scrollTo(0,0)}else if(d.x){edit=null;draw()}
else if(d.rl){try{await api('logo','DELETE');await api('settings','PUT',{logoV:String(Date.now())});$('#lp').src='/api/logo?v='+Date.now();say('Default logo restored.')}catch(x){say(x,1)}}
else if(d.d&&confirm('Delete this? This cannot be undone.')){await api((T[tab].t||tab)+'/'+d.d,'DELETE');load()}});
$('#lf').onsubmit=async ev=>{ev.preventDefault();$('#err').textContent='';try{await api('login','POST',{password:$('#pw').value});$('#pw').value='';show(1);load()}catch(x){$('#err').textContent=x||'Could not log in'}};
$('#out').onclick=async()=>{await api('logout','POST');show(0)};
api('me').then(()=>{show(1);load()}).catch(()=>show(0));
