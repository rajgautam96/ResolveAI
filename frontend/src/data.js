export const articles = [
  {id:1,title:'VPN connection guide',content:'Check your internet connection, then reconnect to the company VPN. Confirm your device clock is set automatically. If the connection still fails, contact IT with the error code. Never share your password or MFA codes.'},
  {id:2,title:'Password reset procedure',content:"Use the company identity portal's Forgot password option. Complete multifactor verification and choose a new unique password. Contact IT if you cannot access your recovery method."},
  {id:3,title:'Wi-Fi troubleshooting',content:'Verify Wi-Fi is enabled, reconnect to the corporate network and restart your device if needed. If multiple people are affected, report the network name and location to IT.'},
  {id:4,title:'Software installation policy',content:'Request approved software through the IT catalog. Include the application name, version and business justification. An IT agent will review licensing before installation.'}
];
const rows=[
 ['VPN connection failure','VPN disconnects when connecting from home.','NETWORK','HIGH','OPEN'],
 ['Access to shared drive','Unable to access the finance shared drive.','ACCESS','MEDIUM','IN_PROGRESS'],
 ['Laptop battery replacement','Battery drains quickly during meetings.','HARDWARE','MEDIUM','OPEN'],
 ['Software installation request','Request installation of the approved IDE.','SOFTWARE','LOW','OPEN'],
 ['Wi-Fi intermittent','Office Wi-Fi disconnects frequently.','NETWORK','MEDIUM','IN_PROGRESS'],
 ['Password reset','Account password was locked.','ACCESS','MEDIUM','RESOLVED'],
 ['Printer offline','Printer was offline on floor two.','HARDWARE','LOW','RESOLVED'],
 ['VPN client update','VPN client required an update.','NETWORK','LOW','RESOLVED']
];
export function seedTickets() {
 return rows.map(([title,description,category,priority,status],i)=>({id:1001+i,title,description,category,priority,status,requesterName:'Jordan Lee',assigneeName:'Sam Rivera',resolution:status==='RESOLVED'?'Verified the issue was resolved with the requester.':'',createdAt:new Date(Date.now()-(i+1)*3600000).toISOString()}));
}
export const demoUsers={
 ADMIN:{id:1,name:'Alex Morgan',email:'admin@resolveai.demo',role:'ADMIN'},
 AGENT:{id:2,name:'Sam Rivera',email:'agent@resolveai.demo',role:'AGENT'},
 EMPLOYEE:{id:3,name:'Jordan Lee',email:'employee@resolveai.demo',role:'EMPLOYEE'}
};
export function classify(text) {
 const s=text.toLowerCase();
 const category=/vpn|wifi|wi-fi|network|internet|dns/.test(s)?'NETWORK':/password|login|access|permission|account|sso/.test(s)?'ACCESS':/laptop|keyboard|monitor|mouse|hardware|battery|printer/.test(s)?'HARDWARE':/software|install|application|crash|license/.test(s)?'SOFTWARE':'OTHER';
 const priority=/outage|breach|all users|company.wide/.test(s)?'URGENT':/blocked|cannot work|critical|vpn.*not connect/.test(s)?'HIGH':/error|crash|not working|unable|fail/.test(s)?'MEDIUM':'LOW';
 return {category,priority};
}
const storageKey='resolveai-demo-v1';
function read() {
 try {const state=JSON.parse(localStorage.getItem(storageKey)); if(state?.tickets && state?.documents) return state;} catch {}
 return {tickets:seedTickets(),documents:articles,user:demoUsers.ADMIN};
}
function save(s){localStorage.setItem(storageKey,JSON.stringify(s));}
const base=import.meta.env.VITE_API_URL?.replace(/\/$/,'');
export const isDemo=!base;
export function initialUser(){
 if(!isDemo || !sessionStorage.getItem('resolveai-demo-session')) return null;
 return read().user;
}
export async function api(path,options={}) {
 if(!isDemo) {
  const token=sessionStorage.getItem('resolveai-token');
  const headers={...(options.body instanceof FormData?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{}),...options.headers};
  const response=await fetch(base+'/api'+path,{...options,headers,body:options.body && !(options.body instanceof FormData)?JSON.stringify(options.body):options.body});
  if(!response.ok) throw new Error(response.status===401?'Please sign in again.':response.status===403?'Permission denied.':'Request failed ('+response.status+').');
  return response.status===204?null:response.text().then(t=>t?JSON.parse(t):null);
 }
 const s=read(), method=options.method||'GET', b=options.body||{};
 if(path==='/auth/login') {
  const u=Object.values(demoUsers).find(u=>u.email===b.email.toLowerCase().trim());
  if(!u||b.password!=='ResolveDemo123!') throw new Error('Invalid demo credentials.');
  s.user=u;save(s);return {user:u,token:'demo'};
 }
 if(path==='/auth/logout'){s.user=null;save(s);return null;}
 if(!s.user) throw new Error('Please sign in.');
 if(path==='/me') return s.user;
 if(path==='/staff'&&s.user.role!=='EMPLOYEE') return [demoUsers.AGENT,demoUsers.ADMIN];
 if(path==='/tickets' && method==='GET') {
  if(s.user.role==='EMPLOYEE') return s.tickets.filter(t=>t.requesterName===s.user.name);
  if(s.user.role==='AGENT') return s.tickets.filter(t=>!t.assigneeName||t.assigneeName===s.user.name);
  return s.tickets;
 }
 if(path==='/tickets' && method==='POST') {
  if(!b.title?.trim()||!b.description?.trim()) throw new Error('Title and description are required.');
  const t={id:Math.max(1000,...s.tickets.map(t=>t.id))+1,title:b.title.trim(),description:b.description.trim(),...classify(b.title+' '+b.description),status:'OPEN',requesterName:s.user.name,assigneeName:'Sam Rivera',createdAt:new Date().toISOString()};
  s.tickets.unshift(t);save(s);return t;
 }
 if(path.startsWith('/tickets/')&&method==='PATCH') {
  if(s.user.role==='EMPLOYEE') throw new Error('Permission denied.');
  const t=s.tickets.find(t=>t.id===Number(path.split('/')[2])&&(s.user.role==='ADMIN'||!t.assigneeName||t.assigneeName===s.user.name));
  if(!t) throw new Error('Ticket not found.');
  if(b.status==='RESOLVED'&&!b.resolution?.trim()) throw new Error('Resolution is required.');
  if(b.assigneeId) {const assignee=Object.values(demoUsers).find(u=>u.id===Number(b.assigneeId));if(!assignee||assignee.role==='EMPLOYEE') throw new Error('Invalid assignee.');t.assigneeName=assignee.name;}
  Object.assign(t,{status:b.status,priority:b.priority,resolution:b.resolution});save(s);return t;
 }
 if(path==='/documents'&&method==='GET') return s.documents;
 if(path==='/documents'&&method==='POST') {
  if(s.user.role!=='ADMIN') throw new Error('Permission denied.');
  const title=b.get('title'), file=b.get('file');
  if(!title||!file||! /\.(txt|md)$/i.test(file.name)) throw new Error('Demo supports TXT and Markdown files.');
  const content=await file.text(); if(!content||content.length>50000) throw new Error('Invalid document size.');
  const d={id:Math.max(0,...s.documents.map(d=>d.id))+1,title,content};s.documents.push(d);save(s);return d;
 }
 if(path.startsWith('/documents/')&&method==='DELETE') {
  if(s.user.role!=='ADMIN') throw new Error('Permission denied.');
  s.documents=s.documents.filter(d=>d.id!==Number(path.split('/')[2]));save(s);return null;
 }
 if(path==='/chat') {
  if(s.user.role!=='EMPLOYEE') throw new Error('Permission denied.');
  const words=x=>new Set(x.toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>2&&!['the','and','for','with','my','not','can','you','is','this'].includes(w)));
  const q=words(b.question);
  const ranked=s.documents.map(d=>({d,score:[...q].filter(w=>words(d.title+' '+d.content).has(w)).length})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
  return {answer:ranked.length?'From the knowledge base:\n\n'+ranked[0].d.title+'\n'+ranked[0].d.content:"I couldn't find a matching article. Create a ticket for the IT team.",sources:ranked.slice(0,1).map(({d})=>({id:d.id,title:d.title})),generated:false};
 }
 if(path.startsWith('/similar?')) {
  const q=new URLSearchParams(path.split('?')[1]).get('q')?.toLowerCase()||'';
  return s.tickets.filter(t=>t.status==='RESOLVED'&&t.title.toLowerCase().split(' ').some(w=>w.length>3&&q.includes(w))&&(s.user.role==='ADMIN'||(s.user.role==='EMPLOYEE'?t.requesterName===s.user.name:(!t.assigneeName||t.assigneeName===s.user.name)))).map(t=>({id:t.id,title:t.title,resolution:t.resolution}));
 }
 throw new Error('Unsupported operation.');
}
