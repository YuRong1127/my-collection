// Life Notes 10.7 — every authenticated account has its own local data and merge base.
let cloud=null,account=null,busy=false,timer=null,message='正在確認登入狀態…',generation=0;
let dataReady=false,activeStoreId=null,migrationPending107=null,syncJob107=null,authStarted107=false,shareStarted107=false,signingOut107=false;
const cfg=window.COLLECTION_CONFIG||{},legacyKey107='linkPocketV1';
const clone=x=>JSON.parse(JSON.stringify(x));
const normalize=x=>Array.isArray(x)?x.map(normalize):x!==null&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,normalize(x[k])])):x;
const equal=(a,b)=>JSON.stringify(normalize(a))===JSON.stringify(normalize(b));
const valid=x=>x&&Array.isArray(x.items)&&Array.isArray(x.cats);
const storeKey107=id=>'linkPocketV107:'+id;
const metaKey107=id=>'linkPocketV107meta:'+id;
const oldMetaKey107=id=>'linkPocketV3:'+id;
function readJson107(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function freshDb107(){return clone({cats:defaults,items:[]})}
function readMeta107(id){const m=readJson107(metaKey107(id))||readJson107(oldMetaKey107(id));return valid(m?.base)?m:null}
function legacyOwners107(){
 const ids=[];for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith('linkPocketV3:')&&valid(readJson107(key)?.base))ids.push(key.slice('linkPocketV3:'.length))}
 return [...new Set(ids)]
}
function persistDb107(value){
 if(!dataReady||!account||activeStoreId!==account.id)return false;
 try{localStorage.setItem(storeKey107(account.id),JSON.stringify(value));return true}
 catch(e){status('本機儲存失敗：請先匯出備份。');throw e}
}
function status(t){message=t;const el=document.querySelector('#cloudStatus');if(el)el.textContent=t;const gate=document.querySelector('#accessStatus107');if(gate)gate.textContent=t}
function renderAccessGate107(){
 const nav=document.querySelector('#nav');if(nav)nav.style.display='none';
 const app=document.querySelector('#app');if(!app)return;
 const auth=!!account, pending=!!migrationPending107&&migrationPending107.id===account?.id;
 app.innerHTML=`<section class="access-gate107"><h1>Life Notes</h1><div class="panel access-panel107"><div class="access-lock107" aria-hidden="true">▢</div><h2>${pending?'保留你的舊資料':auth?'正在準備你的資料':'登入以使用 Life Notes'}</h2><p id="accessStatus107" class="muted">${esc(message)}</p>${pending?`<p class="muted">偵測到這個帳號先前的本機資料與同步紀錄不同。請選擇是否保留本機未同步的修改；兩個選項都不會刪除原備份。</p><button class="primary84" onclick="chooseMigration107(true)">保留本機舊資料</button><button class="settingrow" onclick="chooseMigration107(false)">只讀取此帳號雲端資料</button>`:auth?`<button class="primary84" onclick="syncNow()">重新連線</button><button class="settingrow" onclick="cloudLogout()">登出</button>`:`<button class="primary84" onclick="cloudLogin()">Google 登入</button>`}</div></section>`;
}
function cloudPanel(){return `<h2>雲端同步</h2><div class="panel"><p>${account?'已登入：'+esc(account.email||'Google'):'尚未登入'}</p><p id="cloudStatus">${esc(message)}</p><div class="actions"><button onclick="syncNow()">立即同步</button><button onclick="cloudLogout()">登出</button></div><small>登入後才顯示這個帳號的資料。登出會關閉畫面；本機未同步資料保留在該帳號，下次登入可繼續同步。</small></div>`}
function schedule(){if(!account||signingOut107||migrationPending107)return;clearTimeout(timer);timer=setTimeout(()=>syncNow(),900)}
function showAccount107(id,value){
 if(!account||account.id!==id||!valid(value))return false;
 // Write before displaying; no data is read from another account's key.
 localStorage.setItem(storeKey107(id),JSON.stringify(value));
 db=clone(value);activeStoreId=id;dataReady=true;render();
 if(!shareStarted107){shareStarted107=true;initShare()}
 return true
}
function applySession107(user){
 const id=user?.id||null;
 if(account?.id===id&&activeStoreId===id&&dataReady){account=user;return}
 if(account?.id===id&&(migrationPending107||syncJob107))return;
 generation++;clearTimeout(timer);syncJob107=null;busy=false;migrationPending107=null;dataReady=false;activeStoreId=null;
 account=user||null;db=freshDb107();resetPrivateView107();
 if(!id){status('尚未登入。登入後才能查看個人紀錄。');render();return}
 status('確認此帳號的本機及雲端資料…');
 const scoped=readJson107(storeKey107(id)),meta=readMeta107(id);
 if(valid(scoped)){showAccount107(id,scoped);syncNow();return}
 const prior=readJson107(legacyKey107),owners=legacyOwners107();
 if(valid(prior)&&meta&&owners.length===1&&owners[0]===id){
   if(equal(prior,meta.base)){showAccount107(id,prior);syncNow();return}
   migrationPending107={id,legacy:clone(prior),base:clone(meta.base)};
   status('曾在此帳號同步，但可能有尚未同步的本機修改。');render();return
 }
 // Legacy storage is never assigned to an unrelated or unproven account.
 // Recover cloud data only; old global bytes are left untouched for backup/recovery.
 render();syncNow()
}
function chooseMigration107(useLegacy){
 const m=migrationPending107;if(!m||m.id!==account?.id)return;
 migrationPending107=null;
 if(useLegacy){showAccount107(m.id,m.legacy);syncNow()}
 else {status('正在讀取此帳號雲端資料…');render();syncNow()}
}
async function initCloud(){
 if(authStarted107)return;authStarted107=true;
 if(!cfg.url||!cfg.key||!window.supabase){status('目前無法連線至登入服務，請確認網路後重新開啟。');render();return}
 try{
  cloud=window.supabase.createClient(cfg.url,cfg.key);
  let authEvents=0;
  cloud.auth.onAuthStateChange((event,s)=>{
   const serial=++authEvents;setTimeout(()=>{if(serial===authEvents&&!signingOut107)applySession107(s?.user||null)},0)
  });
  const serial=authEvents,{data,error}=await cloud.auth.getSession();
  if(error){status('登入狀態無法確認，請重新登入。');render()}
  if(serial===authEvents&&!signingOut107)applySession107(data?.session?.user||null);
  window.addEventListener('online',schedule);window.addEventListener('focus',schedule);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
  setInterval(()=>{if(account&&!document.hidden)syncNow()},15000)
 }catch(e){status('登入服務暫時無法使用，請稍後重試。');render()}
}
async function cloudLogin(){
 if(!cloud)return status('無法連線登入服務，請重新開啟 App 後再試。');
 const {error}=await cloud.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});if(error)status(error.message)
}
async function cloudLogout(){
 if(!account||signingOut107)return;
 signingOut107=true;generation++;clearTimeout(timer);syncJob107=null;busy=false;migrationPending107=null;dataReady=false;activeStoreId=null;account=null;db=freshDb107();resetPrivateView107();
 status('正在登出…');render();
 try{
  const result=await cloud.auth.signOut({scope:'local'});if(result?.error)throw result.error;
  status('已登出。登入原帳號可繼續使用。')
 }catch(e){status('登出服務未完成。畫面已鎖定，請重新開啟並確認登入狀態。')}
 finally{signingOut107=false;render()}
}
function merge(base,local,remote){const out=clone(remote);for(const key of ['cats','items','records','recordTypes','recordTypeEdits','coupleProfiles','coupleEntries']){const b=new Map((base[key]||[]).map(x=>[x.id,x])),l=new Map((local[key]||[]).map(x=>[x.id,x])),r=new Map((remote[key]||[]).map(x=>[x.id,x]));for(const id of new Set([...b.keys(),...l.keys(),...r.keys()])){const bv=b.get(id),lv=l.get(id),rv=r.get(id);if(equal(lv,bv))continue;if(!equal(rv,bv)&&!equal(rv,lv))throw Error('資料衝突：'+key+' / '+(lv?.title||lv?.name||rv?.title||rv?.name||id)+'。請先備份兩台裝置。');if(lv===undefined)r.delete(id);else r.set(id,lv)}if(r.size||key in base||key in local||key in remote)out[key]=[...r.values()]}for(const x of out.items)if(x.cat&&!out.cats.some(c=>c.id===x.cat))throw Error('分類修改衝突，已停止同步。請先備份。');if((out.coupleEntries||[]).some(e=>!(out.coupleProfiles||[]).some(p=>p.id===e.profileId)))throw Error('伴侶資料修改衝突，已停止同步。請先備份。');return out}
async function syncNow(){
 if(!cloud||!account||syncJob107||signingOut107||migrationPending107)return;
 if(!navigator.onLine)return status(dataReady?'離線：修改保留於這個帳號的本機資料':'首次登入需要連線，才能取得這個帳號的資料。');
 if(document.querySelector('#dlg')?.open)return;
 const id=account.id,g=generation,job={id,g};syncJob107=job;busy=true;
 const alive=()=>syncJob107===job&&generation===g&&account?.id===id&&!signingOut107;
 try{
  status('同步中…');const local=dataReady&&activeStoreId===id?clone(db):null,meta=readMeta107(id);
  const {data:row,error}=await cloud.from('collections').select('data,revision').eq('user_id',id).maybeSingle();
  if(!alive())return;if(error)throw error;if(row&&!valid(row.data))throw Error('雲端資料格式不符');
  if(local&&(!equal(db,local)||document.querySelector('#dlg')?.open)){schedule();return}
  let next;
  if(!row){if(meta)throw Error('此帳號的雲端資料不存在，已停止同步以保護資料');next=local||freshDb107()}
  else if(!local)next=row.data;
  else if(meta)next=merge(meta.base,local,row.data);
  else if(equal(local,row.data)||equal(local,freshDb107()))next=row.data;
  else throw Error('本機與雲端資料缺少共同同步基準，未自動覆蓋；請先備份。');
  if(!alive())return;
  if(!row||!equal(next,row.data)){
   const q=row?cloud.from('collections').update({data:next,revision:row.revision+1}).eq('user_id',id).eq('revision',row.revision):cloud.from('collections').insert({user_id:id,data:next,revision:1});
   const result=await q.select('revision').maybeSingle();
   if(!alive())return;if(result.error)throw result.error;if(!result.data){schedule();return}
  }
  if(!alive())return;
  // Merge edits made during a network write before changing the merge base.
  const finalData=local&&dataReady&&!equal(db,local)?merge(local,db,next):next;
  localStorage.setItem(metaKey107(id),JSON.stringify({base:next}));
  if(!dataReady){showAccount107(id,finalData)}
  else{const changed=!equal(db,finalData);db=clone(finalData);persistDb107(db);if(changed&&!document.querySelector('#dlg')?.open)render()}
  if(!equal(finalData,next))schedule();
  status('已同步 · '+new Date().toLocaleString('zh-TW'))
 }catch(e){if(alive())status('同步未完成：'+e.message)}
 finally{if(syncJob107===job){syncJob107=null;busy=false}}
}
function initShare(){let p=new URLSearchParams(location.search),text=[p.get('share_url'),p.get('share_text'),p.get('share_title')].filter(Boolean).join(' '),u=text.match(/https?:\/\/[^\s<>"']+/)?.[0];if(u){history.replaceState(null,'',location.pathname);edit();document.querySelector('#editform [name=url]').value=u;document.querySelector('#editform [name=title]').value=p.get('share_title')||'';}}
document.addEventListener('click',()=>{if(account)schedule()});document.addEventListener('submit',()=>{if(account)schedule()});
