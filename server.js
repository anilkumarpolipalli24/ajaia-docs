'use strict';
/* Ajaia Docs — zero-dependency Node.js server.
   Run: node server.js   (http://localhost:3000)
   Persistence: JSON file at data/db.json (override with DB_PATH). */
const http=require('http'), fs=require('fs'), path=require('path');
const {sanitizeHtml,markdownToHtml,seedDb,roleOf,canView,canEdit,publicDoc,validateUpload,newId}=require('./lib');
const PORT=process.env.PORT||3000;
const DB_PATH=process.env.DB_PATH||path.join(__dirname,'data','db.json');
const PUBLIC=path.join(__dirname,'public');

function loadDb(){
  try{return JSON.parse(fs.readFileSync(DB_PATH,'utf8'));}
  catch{const db=seedDb();saveDb(db);return db;}
}
function saveDb(db){
  fs.mkdirSync(path.dirname(DB_PATH),{recursive:true});
  const tmp=DB_PATH+'.tmp'; fs.writeFileSync(tmp,JSON.stringify(db,null,2)); fs.renameSync(tmp,DB_PATH);
}
let db=loadDb();
const send=(res,code,obj)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj));};
const fail=(res,code,msg)=>send(res,code,{error:msg});
function body(req){return new Promise((resolve,reject)=>{
  let s='';req.on('data',c=>{s+=c;if(s.length>2*1024*1024)reject(new Error('Request too large'));});
  req.on('end',()=>{try{resolve(s?JSON.parse(s):{});}catch{reject(new Error('Invalid JSON'));}});
  req.on('error',reject);
});}
const userById=id=>db.users.find(u=>u.id===id);
const docById=id=>db.documents.find(d=>d.id===id);

async function api(req,res,url){
  const parts=url.pathname.split('/').filter(Boolean); // ['api',...]
  if(req.method==='GET'&&url.pathname==='/api/health') return send(res,200,{ok:true,documents:db.documents.length});
  if(req.method==='GET'&&url.pathname==='/api/users') return send(res,200,{users:db.users});

  if(req.method==='GET'&&url.pathname==='/api/docs'){
    const userId=url.searchParams.get('userId');
    if(!userById(userId)) return fail(res,400,'Unknown user. Pick a seeded user.');
    const mine=db.documents.filter(d=>canView(d,userId)).map(d=>publicDoc(d,db,userId))
      .sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
    return send(res,200,{documents:mine});
  }
  if(req.method==='POST'&&url.pathname==='/api/docs'){
    const b=await body(req);
    if(!userById(b.userId)) return fail(res,400,'Unknown user.');
    const title=String(b.title||'Untitled document').trim().slice(0,120)||'Untitled document';
    const now=new Date().toISOString();
    const doc={id:newId('doc'),title,ownerId:b.userId,content:sanitizeHtml(b.content||'<p></p>'),shares:[],createdAt:now,updatedAt:now};
    db.documents.unshift(doc);saveDb(db);
    return send(res,201,{document:publicDoc(doc,db,b.userId)});
  }
  if(req.method==='POST'&&url.pathname==='/api/upload'){
    const b=await body(req);
    if(!userById(b.userId)) return fail(res,400,'Unknown user.');
    const err=validateUpload(b.filename,b.text); if(err) return fail(res,400,err);
    const isMd=/\.md$/i.test(b.filename);
    const content=isMd?markdownToHtml(b.text)
      : b.text.split(/\n\s*\n/).map(p=>`<p>${sanitizeHtml(p.replace(/&/g,'&amp;').replace(/</g,'&lt;')).replace(/\n/g,'<br>')}</p>`).join('');
    const now=new Date().toISOString();
    const doc={id:newId('doc'),title:b.filename.replace(/\.(txt|md)$/i,'').slice(0,120)||'Imported document',
      ownerId:b.userId,content:sanitizeHtml(content),shares:[],createdAt:now,updatedAt:now};
    db.documents.unshift(doc);saveDb(db);
    return send(res,201,{document:publicDoc(doc,db,b.userId)});
  }
  // /api/docs/:id[/share|/unshare]
  if(parts[1]==='docs'&&parts[2]){
    const doc=docById(parts[2]);
    if(!doc) return fail(res,404,'Document not found.');
    if(req.method==='GET'&&parts.length===3){
      const userId=url.searchParams.get('userId');
      if(!canView(doc,userId)) return fail(res,403,'You do not have access to this document.');
      return send(res,200,{document:publicDoc(doc,db,userId)});
    }
    const b=await body(req);
    if(req.method==='PUT'&&parts.length===3){
      if(!canEdit(doc,b.userId)) return fail(res,403,'Viewers cannot edit this document.');
      if(b.title!==undefined){const t=String(b.title).trim();if(!t)return fail(res,400,'Title cannot be empty.');doc.title=t.slice(0,120);}
      if(b.content!==undefined) doc.content=sanitizeHtml(b.content);
      doc.updatedAt=new Date().toISOString();saveDb(db);
      return send(res,200,{document:publicDoc(doc,db,b.userId)});
    }
    if(req.method==='DELETE'&&parts.length===3){
      if(roleOf(doc,b.userId)!=='owner') return fail(res,403,'Only the owner can delete this document.');
      db.documents=db.documents.filter(d=>d.id!==doc.id);saveDb(db);
      return send(res,200,{ok:true});
    }
    if(req.method==='POST'&&parts[3]==='share'){
      if(roleOf(doc,b.userId)!=='owner') return fail(res,403,'Only the owner can share this document.');
      const target=db.users.find(u=>u.email===String(b.email||'').trim().toLowerCase());
      if(!target) return fail(res,400,'No seeded user with that email. Try priya@ajaia.demo or rahul@ajaia.demo.');
      if(target.id===doc.ownerId) return fail(res,400,'That user already owns this document.');
      const role=b.role==='viewer'?'viewer':'editor';
      const existing=doc.shares.find(s=>s.userId===target.id);
      if(existing) existing.role=role; else doc.shares.push({userId:target.id,role});
      doc.updatedAt=new Date().toISOString();saveDb(db);
      return send(res,200,{document:publicDoc(doc,db,b.userId)});
    }
    if(req.method==='POST'&&parts[3]==='unshare'){
      if(roleOf(doc,b.userId)!=='owner') return fail(res,403,'Only the owner can change sharing.');
      doc.shares=doc.shares.filter(s=>s.userId!==b.targetUserId);saveDb(db);
      return send(res,200,{document:publicDoc(doc,db,b.userId)});
    }
  }
  return fail(res,404,'Not found.');
}

const MIME={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  try{
    if(url.pathname.startsWith('/api/')) return await api(req,res,url);
    const file=url.pathname==='/'?'index.html':url.pathname.slice(1);
    const full=path.join(PUBLIC,file);
    if(!full.startsWith(PUBLIC)||!fs.existsSync(full)){res.writeHead(404);return res.end('Not found');}
    res.writeHead(200,{'Content-Type':MIME[path.extname(full)]||'application/octet-stream'});
    fs.createReadStream(full).pipe(res);
  }catch(e){fail(res,400,e.message||'Bad request');}
});
if(require.main===module) server.listen(PORT,()=>console.log(`Ajaia Docs running at http://localhost:${PORT}`));
module.exports={server};
