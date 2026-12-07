const J=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':'no-store',...h}});
const enc=new TextEncoder();
const sig=async(env,m)=>{const k=await crypto.subtle.importKey('raw',enc.encode(env.AUTH_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);return[...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(m)))].map(b=>b.toString(16).padStart(2,'0')).join('')};
const authed=async(r,env)=>{const c=(r.headers.get('cookie')||'').match(/tc=(\d+)\.([a-f0-9]+)/);return !!c&&+c[1]>Date.now()&&await sig(env,c[1])===c[2]};
const F={firms:['name','code','discount','url','sort','active','color'],posts:['type','title','amount','detail','image','date','color']};
const UP='INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v';
const ck=v=>`tc=${v}; Path=/; HttpOnly; Secure; SameSite=Strict`;

async function api(r,env,p){
  const m=r.method,db=env.DB,u=new URL(r.url);
  try{
    if(p==='stats'){
      const x=await fetch('https://discord.com/api/v9/invites/QCcYuMHh9A?with_counts=true',{cf:{cacheTtl:600}}).then(a=>a.json());
      return J({members:x.approximate_member_count,online:x.approximate_presence_count});
    }
    if(p==='firms'&&m==='GET'){
      if(!db)return J([]);
      const all=u.searchParams.get('all')&&await authed(r,env);
      return J((await db.prepare(`SELECT * FROM firms ${all?'':'WHERE active=1'} ORDER BY sort,id`).all()).results);
    }
    if(p==='posts'&&m==='GET'){
      if(!db)return J([]);
      const t=u.searchParams.get('type');
      const q=t?db.prepare('SELECT * FROM posts WHERE type=? ORDER BY date DESC,id DESC LIMIT 100').bind(t):db.prepare('SELECT * FROM posts ORDER BY date DESC,id DESC LIMIT 100');
      return J((await q.all()).results);
    }
    const gs=async k=>db?(await db.prepare('SELECT v FROM settings WHERE k=?').bind(k).first())?.v:null;
    const eff=async()=>(await gs('pwhash').catch(()=>null))||(env.ADMIN_PASSWORD?await sig(env,'p'+env.ADMIN_PASSWORD):null);
    if(p==='settings'&&m==='GET'){if(!db)return J({});try{const o={};(await db.prepare("SELECT k,v FROM settings WHERE k NOT IN ('pwhash','logo')").all()).results.forEach(x=>o[x.k]=x.v);return J(o)}catch{return J({})}}
    if(p==='logo'&&m==='GET'){const d=await gs('logo').catch(()=>null),mm=d&&d.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);if(!mm)return Response.redirect(u.origin+'/assets/logo.png',302);return new Response(Uint8Array.from(atob(mm[2]),c=>c.charCodeAt(0)),{headers:{'content-type':mm[1],'cache-control':'public,max-age=3600'}})}
    if(p==='login'&&m==='POST'){
      const b=await r.json();
      const h=await eff();if(!h||await sig(env,'p'+b.password)!==h)return J({error:'Wrong password'},401);
      const e=Date.now()+6048e5;
      return J({ok:1},200,{'set-cookie':ck(e+'.'+await sig(env,''+e))+'; Max-Age=604800'});
    }
    if(p==='logout')return J({ok:1},200,{'set-cookie':ck('x')+'; Max-Age=0'});
    if(!await authed(r,env))return J({error:'Not logged in'},401);
    if(p==='me')return J({ok:1});
    if(p==='settings'&&m==='PUT'){const b=await r.json(),st=[];for(const[k,v]of Object.entries(b))if(/^[a-zA-Z0-9]{1,30}$/.test(k)&&k!=='pwhash'&&k!=='logo')st.push(db.prepare(UP).bind(k,String(v).slice(0,2000)));if(st.length)await db.batch(st);return J({ok:1})}
    if(p==='logo'&&m==='PUT'){const b=await r.json();if(!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(b.data||'')||b.data.length>1.5e6)return J({error:'Use a PNG, JPG or WebP under 1MB'},400);await db.prepare(UP).bind('logo',b.data).run();return J({ok:1})}
    if(p==='logo'&&m==='DELETE'){await db.prepare("DELETE FROM settings WHERE k='logo'").run();return J({ok:1})}
    if(p==='password'&&m==='POST'){const b=await r.json(),h=await eff();if(!h||await sig(env,'p'+b.current)!==h)return J({error:'Current password is wrong'},401);if(String(b.next||'').length<10)return J({error:'Use at least 10 characters'},400);await db.prepare(UP).bind('pwhash',await sig(env,'p'+b.next)).run();return J({ok:1})}
    const [t,id]=p.split('/'),f=F[t];
    if(f){
      if(m==='DELETE'&&id){await db.prepare(`DELETE FROM ${t} WHERE id=?`).bind(id).run();return J({ok:1})}
      const b=await r.json(),v=f.map(k=>b[k]??null);
      if(m==='POST'){await db.prepare(`INSERT INTO ${t}(${f}) VALUES(${f.map(()=>'?')})`).bind(...v).run();return J({ok:1})}
      if(m==='PUT'&&id){await db.prepare(`UPDATE ${t} SET ${f.map(k=>k+'=?')} WHERE id=?`).bind(...v,id).run();return J({ok:1})}
    }
    return J({error:'Not found'},404);
  }catch(x){return J({error:'Check the fields and try again'},400)}
}

export default{fetch(r,env){const u=new URL(r.url);return u.pathname.startsWith('/api/')?api(r,env,u.pathname.slice(5)):env.ASSETS.fetch(r)}};
