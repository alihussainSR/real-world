const J=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json'}});
const enc=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const rnd=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
async function hash(p,salt,it=100000){const k=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:it},k,256));}
const IT=25000;async function hv(p,u){const m=/^p(\d+):(.*)$/.exec(u.hash);return m?(await hash(p,u.salt,+m[1]))===m[2]:(await hash(p,u.salt))===u.hash}
const TB='CREATE TABLE IF NOT EXISTS scores2(uid INTEGER PRIMARY KEY,name TEXT,best INTEGER,hp INTEGER,diff INTEGER)';
const cl=(v,a,b)=>Math.min(Math.max(v|0,a),b);
const SYS=`أنت مساعد سيرفر ماينكرافت «العالم الواقعي». جاوب بلهجة ودودة ومختصرة، وتقدر تجاوب على أي سؤال (رياضيات، علوم، برمجة، ألعاب، معلومات عامة). في المسائل الحسابية اشرح الخطوات باختصار واكتب الناتج النهائي بدقة. السيرفر مجاني ويدعم لعبة Doors والموسيقى التفاعلية.
اسم هذا الموقع هو «موقع العالم الواقعي» (https://real-world-1ja.pages.dev).
مهم: رد دائماً بنفس لغة آخر رسالة من المستخدم أياً كانت، وليس بالعربية فقط.
إضافة السيرفر في Bedrock: Play ثم Servers ثم Add Server. العنوان Real-life-server.aternos.me والمنفذ 19132، أو الرابط http://add.aternos.org/Real-life-server . حالة السيرفر: https://real-life-server.aternos.me/ . البوابة تفتح يومياً 6:30 مساءً.
الجديد: مودات جديدة، حمل العناصر بأي يد، وقت اللعبة مع وقت الواقع، وأول حدث قريباً.
القوانين: ممنوع التهكير والبوتات والسب والمحتوى غير اللائق.
الديسكورد https://discord.gg/y4hpqj34R والإنستقرام @real_world_channel والتيك توك @the_real_world_channel.`;
/* ---- التحقق بخطوتين بالإيميل ---- */
let MR=0;const mailDB=async env=>{if(MR)return;await env.DB.batch([env.DB.prepare('CREATE TABLE IF NOT EXISTS mail(uid INTEGER PRIMARY KEY,email TEXT,on2 INTEGER)'),env.DB.prepare('CREATE TABLE IF NOT EXISTS codes(uid INTEGER PRIMARY KEY,ticket TEXT,code TEXT,email TEXT,kind TEXT,exp INTEGER,tries INTEGER,sent INTEGER)')]);MR=1};
const pick=s=>{const a=new Uint32Array(1),max=Math.floor(4294967296/s.length)*s.length;do crypto.getRandomValues(a);while(a[0]>=max);return s[a[0]%s.length]};
function mkCode(){const U='ABCDEFGHJKLMNPQRSTUVWXYZ',L='abcdefghijkmnpqrstuvwxyz',D='23456789';let c;do c=Array.from({length:10},()=>pick(U+L+D)).join('');while(!(/[A-Z]/.test(c)&&/[a-z]/.test(c)&&/\d/.test(c)));return c}
const validMail=e=>e.length<=100&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(e);
async function sendCode(env,uid,email,kind){
 if(!env.BREVO_KEY||!env.MAIL_FROM)return{error:'خدمة الإيميل غير مفعّلة في السيرفر'};
 const now=Date.now();
 if(await env.DB.prepare('SELECT 1 FROM codes WHERE (uid=? OR email=?) AND sent>?').bind(uid,email,now-60000).first())return{error:'انتظر دقيقة قبل طلب رمز جديد'};
 const code=mkCode(),ticket=rnd();
 await env.DB.prepare('INSERT OR REPLACE INTO codes VALUES(?,?,?,?,?,?,0,?)').bind(uid,ticket,code,email,kind,now+600000,now).run();
 const isNew=kind==='set';
 const title=isNew?'أهلاً بك في موقع العالم الواقعي!':'أهلاً بك في موقع العالم الواقعي مجدداً!';
 const intro=isNew?'يرجى تأكيد البريد في الحساب باستخدام الرمز التالي:':'ادخل هذا الرمز لإكمال الدخول:';
 const warn=isNew?'':'<p style="color:#dc2626;font-weight:700;margin:12px 0">لا تشارك الرمز مع أي أحد.</p>';
 const html=`<div dir="rtl" style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #c7d2fe;border-radius:14px"><h2 style="color:#1d4ed8;margin:0 0 12px">${title}</h2><p>${intro}</p><h2 dir="ltr" style="letter-spacing:4px;background:#eef2ff;padding:14px;border-radius:10px;text-align:center">${code}</h2>${warn}<p style="font-size:13px;color:#475569">الرمز صالح لمدة 10 دقائق. إذا ما طلبته تجاهل الرسالة.</p></div>`;
 const r=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':env.BREVO_KEY,'content-type':'application/json'},body:JSON.stringify({sender:{name:'العالم الواقعي',email:env.MAIL_FROM},to:[{email}],subject:isNew?'تأكيد بريدك - العالم الواقعي':'رمز الدخول - العالم الواقعي',htmlContent:html})}).catch(()=>null);
 if(!r||!r.ok){await env.DB.prepare('DELETE FROM codes WHERE ticket=?').bind(ticket).run();return{error:'تعذر إرسال الإيميل، حاول لاحقاً'}}
 return{need:ticket};
}
/* ---- ترجمة نصوص الموقع ---- */
const LANGS={en:'English',fr:'French',es:'Spanish',de:'German',tr:'Turkish',ur:'Urdu',hi:'Hindi',id:'Indonesian',tl:'Filipino',ru:'Russian','zh-CN':'Simplified Chinese',ja:'Japanese',ko:'Korean',pt:'Portuguese',it:'Italian',fa:'Persian',bn:'Bengali'};
let TRR=0;
async function translate(env,lang,texts){
 if(!TRR){await env.DB.prepare('CREATE TABLE IF NOT EXISTS tr(k TEXT PRIMARY KEY,v TEXT)').run();TRR=1}
 const keys=await Promise.all(texts.map(async t=>lang+':'+hex(await crypto.subtle.digest('SHA-256',enc.encode(t)))));
 const rows=(await env.DB.prepare('SELECT k,v FROM tr WHERE k IN ('+keys.map(()=>'?').join()+')').bind(...keys).all()).results;
 const have=new Map(rows.map(r=>[r.k,r.v])),miss=texts.map((t,i)=>i).filter(i=>!have.has(keys[i]));
 if(miss.length){
  const src=miss.map(i=>texts[i]);
  const messages=[{role:'system',content:`You are a translator. Translate every string of the JSON array from Arabic into ${LANGS[lang]}. Keep emojis, numbers, URLs and brand names (Minecraft, Doors, Discord, Instagram, TikTok) unchanged. Return ONLY a JSON array of exactly ${src.length} strings, same order, no explanation and no markdown.`},{role:'user',content:JSON.stringify(src)}];
  for(const model of['@cf/meta/llama-3.3-70b-instruct-fp8-fast','@cf/google/gemma-4-26b-a4b-it']){
   try{
    const r=await env.AI.run(model,{messages,max_tokens:2048});
    let o=r.response??r.choices?.[0]?.message?.content;
    if(typeof o==='string'){const a=o.indexOf('['),z=o.lastIndexOf(']');if(a<0||z<a)continue;o=JSON.parse(o.slice(a,z+1));}
    if(!Array.isArray(o)||o.length!==src.length)continue;
    miss.forEach((i,k)=>have.set(keys[i],String(o[k]??texts[i])));
    await env.DB.batch(miss.map(i=>env.DB.prepare('INSERT OR REPLACE INTO tr VALUES(?,?)').bind(keys[i],have.get(keys[i]))));
    break;
   }catch(e){}
  }
 }
 return keys.map((k,i)=>have.get(k)||texts[i]);
}
async function handle(request,env){try{return await inner(request,env)}catch(e){return J({error:"خطأ في السيرفر: تأكد من ربط DB و AI وإنشاء الجداول"},500)}}
let RDY=0,TC=null,TT=0;const ensure=async env=>{if(!RDY){await env.DB.prepare(TB).run();RDY=1}};
async function inner(request,env){
 const path=new URL(request.url).pathname.replace(/^\/api\/?/,'');
 const post=request.method==='POST';
 const b=post?await request.json().catch(()=>({})):{};
 const tok=(request.headers.get('authorization')||'').slice(7);
 const me=tok?await env.DB.prepare('SELECT u.id,u.name,u.admin FROM sessions s JOIN users u ON u.id=s.uid WHERE s.token=?').bind(tok).first():null;
 const login=async id=>{const t=rnd()+rnd();await env.DB.prepare('INSERT INTO sessions VALUES(?,?)').bind(t,id).run();return t;};
 if(post&&['register','login','verify','mail','mail/off','mail/remove','delete'].includes(path)||path==='mail')await mailDB(env);
 if(path==='tr'&&post){
  const q=Array.isArray(b.texts)?b.texts:[];
  if(!q.length||q.length>20||q.some(t=>typeof t!=='string'||t.length>600))return J({error:'طلب غير صحيح'},400);
  let L=String(b.lang||'').trim();
  if(!Object.hasOwn(LANGS,L)){const base=L.toLowerCase().split('-')[0];const hit=Object.keys(LANGS).find(k=>k.toLowerCase()===L.toLowerCase()||k.toLowerCase().split('-')[0]===base);if(hit)L=hit;}
  if(!Object.hasOwn(LANGS,L))return J({texts:q});
  return J({texts:await translate(env,L,q)});
 }
 if(path==='register'&&post){
  const n=String(b.name||'').trim(),p=String(b.pass||'');
  if(!/^[\w\u0600-\u06FF]{3,20}$/.test(n))return J({error:'الاسم 3-20 حرف بدون مسافات'},400);
  if(p.length<6)return J({error:'كلمة المرور 6 أحرف على الأقل'},400);
  const em=String(b.email||'').trim().toLowerCase();
  if(em&&!validMail(em))return J({error:'الإيميل غير صحيح'},400);
  if(await env.DB.prepare('SELECT 1 FROM users WHERE name=?').bind(n).first())return J({error:'الاسم مستخدم مسبقاً'},400);
  const cnt=(await env.DB.prepare('SELECT COUNT(*) c FROM users').first()).c;
  const salt=rnd();
  const r=await env.DB.prepare('INSERT INTO users(name,hash,salt,admin) VALUES(?,?,?,?)').bind(n,'p'+IT+':'+await hash(p,salt,IT),salt,cnt?0:1).run();
  const id=r.meta.last_row_id,m=em?await sendCode(env,id,em,'set'):{};
  return J({token:await login(id),user:{name:n,admin:cnt?0:1},need:m.need,warn:m.error});
 }
 if(path==='login'&&post){
  const u=await env.DB.prepare('SELECT * FROM users WHERE name=?').bind(String(b.name||'').trim()).first();
  if(!u||!(await hv(String(b.pass||''),u)))return J({error:'الاسم أو كلمة المرور غير صحيحة'},401);
  const m=await env.DB.prepare('SELECT email FROM mail WHERE uid=? AND on2=1').bind(u.id).first();
  if(m){const s=await sendCode(env,u.id,m.email,'login');return J(s,s.error?400:200);}
  return J({token:await login(u.id),user:{name:u.name,admin:u.admin}});
 }
 if(path==='verify'&&post){
  const c=await env.DB.prepare('UPDATE codes SET tries=tries+1 WHERE ticket=? AND tries<5 AND exp>? RETURNING *').bind(String(b.ticket||''),Date.now()).first();
  if(!c)return J({error:'انتهى الرمز أو كثرت المحاولات، اطلب رمز جديد'},400);
  if(String(b.code||'').trim()!==c.code)return J({error:'الرمز غير صحيح'},400);
  const used=await env.DB.prepare("UPDATE codes SET code='',exp=0 WHERE ticket=? AND code=?").bind(c.ticket,c.code).run();
  if(!used.meta.changes)return J({error:'الرمز مستخدم'},400);
  if(c.kind==='set'){await env.DB.prepare('INSERT OR REPLACE INTO mail VALUES(?,?,1)').bind(c.uid,c.email).run();return J({ok:1});}
  const u=await env.DB.prepare('SELECT id,name,admin FROM users WHERE id=?').bind(c.uid).first();
  if(!u)return J({error:'الحساب غير موجود'},400);
  return J({token:await login(u.id),user:{name:u.name,admin:u.admin}});
 }
 if(path==='news'&&!post)return J((await env.DB.prepare('SELECT id,tag,text FROM news ORDER BY id DESC LIMIT 20').all()).results);
 if(path==='top'&&!post){if(TC&&Date.now()-TT<1000)return J(TC);await ensure(env);TC=(await env.DB.prepare('SELECT name,best,hp,diff FROM scores2 ORDER BY best DESC LIMIT 10').all()).results;TT=Date.now();return J(TC);}
 if(!me)return J({error:'سجّل دخولك أولاً'},401);
 if(path==='score'&&post){await ensure(env);TT=0;await env.DB.prepare('INSERT INTO scores2 VALUES(?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET name=excluded.name,best=excluded.best,hp=excluded.hp,diff=excluded.diff WHERE excluded.best>scores2.best').bind(me.id,me.name,cl(b.score,0,1e7),cl(b.hp,0,8),cl(b.diff,0,2)).run();return J({ok:1});}
 if(path==='me')return J({user:me});
 if(path==='mail'&&!post)return J(await env.DB.prepare('SELECT email,on2 FROM mail WHERE uid=?').bind(me.id).first()||{});
 if(post&&['mail','mail/off','mail/remove'].includes(path)){
  const u=await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(me.id).first();
  if(!(await hv(String(b.pass||''),u)))return J({error:'كلمة المرور الحالية غير صحيحة'},400);
  if(path==='mail'){const e=String(b.email||'').trim().toLowerCase();if(!validMail(e))return J({error:'الإيميل غير صحيح'},400);const s=await sendCode(env,me.id,e,'set');return J(s,s.error?400:200);}
  await env.DB.prepare(path==='mail/off'?'UPDATE mail SET on2=0 WHERE uid=?':'DELETE FROM mail WHERE uid=?').bind(me.id).run();
  await env.DB.prepare("UPDATE codes SET code='',exp=0 WHERE uid=?").bind(me.id).run();
  return J({ok:1});
 }
 if(path==='logout'){await env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(tok).run();return J({ok:1});}
 if(path==='history')return J((await env.DB.prepare('SELECT role,text FROM (SELECT id,role,text FROM msgs WHERE uid=? ORDER BY id DESC LIMIT 40) ORDER BY id').bind(me.id).all()).results);
 if(path==='clear'){await env.DB.prepare('DELETE FROM msgs WHERE uid=?').bind(me.id).run();return J({ok:1});}
 if(path==='chat'&&post){
  const t=String(b.text||'').trim().slice(0,1000);if(!t)return J({error:'رسالة فارغة'},400);
  const h=(await env.DB.prepare('SELECT role,text FROM (SELECT id,role,text FROM msgs WHERE uid=? ORDER BY id DESC LIMIT 10) ORDER BY id').bind(me.id).all()).results;
  let reply;
  const messages=[{role:'system',content:SYS},...h.map(m=>({role:m.role,content:m.text})),{role:'user',content:t}];
  for(const model of['@cf/meta/llama-3.3-70b-instruct-fp8-fast','@cf/google/gemma-4-26b-a4b-it']){
   try{const r=await env.AI.run(model,{messages,max_tokens:1500});reply=r.response||r.choices?.[0]?.message?.content;if(reply)break;}catch(e){}
  }
  reply=reply||'⚠️ المساعد غير متاح حالياً، جرب بعد شوي.';
  await env.DB.batch([env.DB.prepare('INSERT INTO msgs(uid,role,text) VALUES(?,?,?)').bind(me.id,'user',t),env.DB.prepare('INSERT INTO msgs(uid,role,text) VALUES(?,?,?)').bind(me.id,'assistant',reply)]);
  return J({reply});
 }
 if(path==='password'&&post){
  const u=await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(me.id).first();
  if(!(await hv(String(b.old||''),u)))return J({error:'كلمة المرور الحالية غير صحيحة'},400);
  if(String(b.new||'').length<6)return J({error:'كلمة المرور الجديدة قصيرة'},400);
  const s=rnd();await env.DB.prepare('UPDATE users SET hash=?,salt=? WHERE id=?').bind('p'+IT+':'+await hash(b.new,s,IT),s,me.id).run();return J({ok:1});
 }
 if(path==='delete'&&post){
  await ensure(env);TT=0;for(const q of['DELETE FROM mail WHERE uid=?','DELETE FROM codes WHERE uid=?','DELETE FROM scores2 WHERE uid=?','DELETE FROM msgs WHERE uid=?','DELETE FROM sessions WHERE uid=?','DELETE FROM users WHERE id=?'])await env.DB.prepare(q).bind(me.id).run();
  return J({ok:1});
 }
 if(me.admin&&path==='news/add'&&post){
  const t=String(b.text||'').trim().slice(0,500);if(!t)return J({error:'اكتب الخبر'},400);
  await env.DB.prepare('INSERT INTO news(tag,text) VALUES(?,?)').bind(String(b.tag||'خبر').slice(0,30),t).run();return J({ok:1});
 }
 if(me.admin&&path==='news/delete'&&post){await env.DB.prepare('DELETE FROM news WHERE id=?').bind(b.id).run();return J({ok:1});}
 return J({error:'غير موجود'},404);
}
export default{async fetch(request,env){const u=new URL(request.url);if(u.pathname.startsWith('/api/'))return handle(request,env);const r=await env.ASSETS.fetch(request);if(/\.(m4a|mp3|mp4|wav|ogg|aac)$/i.test(u.pathname)&&(r.headers.get('content-type')||'').includes('text/html'))return new Response('not found',{status:404});return r}};
