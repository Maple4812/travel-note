// 가짜 Supabase: 데이터는 테스트(파이썬) 쪽 window.dbcall 로 보내요
window.supabase={createClient:(u,k)=>{const L=[];const SK='stubsess2';let sess=JSON.parse(localStorage.getItem(SK)||'null');
 const auth={getSession:()=>Promise.resolve({data:{session:sess}}),onAuthStateChange:cb=>{L.push(cb);return{data:{subscription:{unsubscribe(){}}}}},
  signInWithOAuth:o=>{const id=window.__uid||'u1';sess={user:{id,email:id+'@x.com',user_metadata:{name:'사용자'+id},app_metadata:{provider:o.provider}}};localStorage.setItem(SK,JSON.stringify(sess));setTimeout(()=>L.forEach(f=>f('SIGNED_IN',sess)),30);return Promise.resolve({error:null})},
  signOut:()=>{sess=null;localStorage.removeItem(SK);L.forEach(f=>f('SIGNED_OUT',null));return Promise.resolve({error:null})}};
 function Q(table){const q={table,op:'select',filters:[],uid:()=>sess&&sess.user.id};
  const run=()=>window.dbcall(JSON.stringify({table:q.table,op:q.op,rows:q.rows,filters:q.filters,conflict:q.conflict,ignore:q.ignore,cols:q.cols,ret:q.ret,single:q.single,uid:q.uid()})).then(r=>JSON.parse(r));
  const b={select(c){if(q.op==='select')q.cols=c;else q.ret=c||'*';return b},order(){return b},insert(r){q.op='insert';q.rows=Array.isArray(r)?r:[r];return b},update(r){q.op='update';q.rows=[r];return b},delete(){q.op='delete';return b},upsert(r,o){q.op='upsert';q.rows=Array.isArray(r)?r:[r];q.conflict=o&&o.onConflict;q.ignore=!!(o&&o.ignoreDuplicates);return b},not(c,op,v){q.filters.push([c,{nin:String(v).replace(/^\(|\)$/g,'').split(',').filter(Boolean).map(x=>x.replace(/^"|"$/g,''))}]);return b},in(c,v){q.filters.push([c,{in:v}]);return b},
   eq(c,v){q.filters.push([c,v]);return b},gte(c,v){q.filters.push([c,{gte:v}]);return b},single(){q.single=true;return b},then(res,rej){return run().then(res,rej)}};return b}
 const b64=blob=>new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(fr.result.split(',')[1]);fr.readAsDataURL(blob)});
 const call=o=>window.dbcall(JSON.stringify({...o,table:'__storage',uid:sess&&sess.user.id})).then(r=>JSON.parse(r));
 const storage={from(bucket){return{
  upload:async(path,blob,opts)=>call({op:'upload',bucket,path,mime:(opts&&opts.contentType)||blob.type,data:await b64(blob),upsert:!!(opts&&opts.upsert)}),
  download:async path=>{const r=await call({op:'download',bucket,path});if(r.error)return r;const bin=atob(r.data.b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return{data:new Blob([u],{type:r.data.mime}),error:null}},
  remove:paths=>call({op:'remove',bucket,paths}),
  createSignedUrls:(paths,exp)=>call({op:'sign',bucket,paths}),
  list:(prefix,o)=>call({op:'list',bucket,prefix})}}};
 const rpc=(name,args)=>window.dbcall(JSON.stringify({table:'__rpc',op:name,args:args||{},uid:sess&&sess.user.id,email:sess&&sess.user.email})).then(r=>JSON.parse(r));
 const chans=[];let lastVer=null;
 setInterval(async()=>{if(!chans.length)return;const r=JSON.parse(await window.dbcall(JSON.stringify({table:'__rt',op:'ver',since:lastVer||0,uid:sess&&sess.user.id})));if(lastVer===null){lastVer=r.ver;return}if(r.ver>lastVer){lastVer=r.ver;window.__rtlog=window.__rtlog||[];r.changes.forEach(([v,table,tid,ev,row])=>{const p=row?{table,eventType:ev,new:ev==='INSERT'?row:{},old:ev==='DELETE'?row:{}}:{table,eventType:ev,new:ev==='DELETE'?{}:(table==='trips'?{id:tid}:{trip_id:tid}),old:ev==='DELETE'?{id:'x'}:{}};window.__rtlog.push(p);chans.forEach(c=>c.cbs.forEach(f=>f(p)))})}},60);
 const channel=name=>{const c={name,cbs:[],on(t,f,cb){c.cbs.push(cb);return c},subscribe(){chans.push(c);return c}};return c};
 const removeChannel=c=>{const i=chans.indexOf(c);if(i>=0)chans.splice(i,1)};
 return{auth,from:Q,storage,rpc,channel,removeChannel}}};
