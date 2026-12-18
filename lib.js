'use strict';
const crypto = require('crypto');

const ALLOWED_TAGS = new Set(['b','strong','i','em','u','h1','h2','h3','p','br','ul','ol','li','div','span','blockquote']);
function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
// Allowlist sanitizer: drops disallowed tags (script/style content removed), strips all attributes.
function sanitizeHtml(html=''){
  let out = String(html).replace(/<(script|style|iframe|object)[\s\S]*?<\/\1>/gi,'');
  out = out.replace(/<!--[\s\S]*?-->/g,'');
  out = out.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g,(m,tag)=>{
    tag=tag.toLowerCase();
    if(!ALLOWED_TAGS.has(tag)) return '';
    if(tag==='br') return '<br>';
    return m.startsWith('</')?`</${tag}>`:`<${tag}>`;
  });
  return out.slice(0,200000);
}
function inlineMd(s){
  return escapeHtml(s)
    .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g,'$1<em>$2</em>')
    .replace(/__([^_]+)__/g,'<u>$1</u>');
}
// Small, predictable Markdown subset: #/##/###, - bullets, 1. lists, **bold**, *italic*, paragraphs.
function markdownToHtml(md=''){
  const lines=String(md).replace(/\r\n/g,'\n').split('\n'); const out=[]; let list=null;
  const close=()=>{if(list){out.push(`</${list}>`);list=null;}};
  for(const raw of lines){
    const line=raw.trim();
    if(!line){close();continue;}
    let m;
    if(m=line.match(/^(#{1,3})\s+(.*)$/)){close();out.push(`<h${m[1].length}>${inlineMd(m[2])}</h${m[1].length}>`);}
    else if(m=line.match(/^[-*]\s+(.*)$/)){if(list!=='ul'){close();out.push('<ul>');list='ul';}out.push(`<li>${inlineMd(m[1])}</li>`);}
    else if(m=line.match(/^\d+[.)]\s+(.*)$/)){if(list!=='ol'){close();out.push('<ol>');list='ol';}out.push(`<li>${inlineMd(m[1])}</li>`);}
    else{close();out.push(`<p>${inlineMd(line)}</p>`);}
  }
  close(); return out.join('\n');
}
function seedDb(){
  const now=new Date().toISOString();
  return {
    users:[
      {id:'u_anil',name:'Anil Polipalli',email:'anil@ajaia.demo'},
      {id:'u_priya',name:'Priya Sharma',email:'priya@ajaia.demo'},
      {id:'u_rahul',name:'Rahul Verma',email:'rahul@ajaia.demo'}
    ],
    documents:[
      {id:'doc_welcome',title:'Welcome to Ajaia Docs',ownerId:'u_anil',
       content:'<h1>Welcome to Ajaia Docs</h1><p>This is a <strong>lightweight collaborative editor</strong> built for the Ajaia AI-Native assignment.</p><p>Try <em>bold, italic, underline</em>, headings and lists from the toolbar. Changes autosave.</p><ul><li>Create a document</li><li>Upload a .txt or .md file</li><li>Share with priya@ajaia.demo, then switch user (top right) to see it under “Shared with me”</li></ul>',
       shares:[{userId:'u_priya',role:'editor'}],createdAt:now,updatedAt:now},
      {id:'doc_notes',title:'Product notes (shared with Anil)',ownerId:'u_priya',
       content:'<h2>Product notes</h2><p>Priya owns this document and shared it with Anil as a <strong>viewer</strong>, so Anil can read but not edit it.</p>',
       shares:[{userId:'u_anil',role:'viewer'}],createdAt:now,updatedAt:now}
    ]
  };
}
function roleOf(doc,userId){
  if(!doc||!userId) return null;
  if(doc.ownerId===userId) return 'owner';
  const s=(doc.shares||[]).find(x=>x.userId===userId);
  return s?s.role:null;
}
const canView=(d,u)=>!!roleOf(d,u);
const canEdit=(d,u)=>['owner','editor'].includes(roleOf(d,u));
function publicDoc(doc,db,userId){
  const owner=db.users.find(u=>u.id===doc.ownerId)||{};
  return {...doc,ownerName:owner.name,ownerEmail:owner.email,myRole:roleOf(doc,userId),
    shares:(doc.shares||[]).map(s=>{const u=db.users.find(x=>x.id===s.userId)||{};return {...s,name:u.name,email:u.email};})};
}
function validateUpload(filename='',text=''){
  if(!/\.(txt|md)$/i.test(filename)) return 'Only .txt and .md files are supported.';
  if(typeof text!=='string'||!text.trim()) return 'That file is empty.';
  if(Buffer.byteLength(text,'utf8')>1024*1024) return 'File is larger than 1 MB.';
  return null;
}
const newId=p=>p+'_'+crypto.randomBytes(6).toString('hex');
module.exports={escapeHtml,sanitizeHtml,markdownToHtml,seedDb,roleOf,canView,canEdit,publicDoc,validateUpload,newId};
