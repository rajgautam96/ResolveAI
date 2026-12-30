import React,{useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Activity,ArrowDownRight,ArrowRight,BookOpen,Check,CheckCircle2,ChevronDown,ChevronRight,Clock3,FileText,Filter,Headphones,Inbox,Layers3,LayoutDashboard,LifeBuoy,LogOut,Menu,MessageCircle,Plus,Search,Send,ShieldCheck,Sparkles,Ticket as TicketIcon,TrendingUp,Upload,UserRound,X,Zap,AlertTriangle,BarChart3,Trash2} from 'lucide-react';
import {api,initialUser,isDemo} from './data';
import Orbit from './Orbit';
import './style.css';
import './roles.css';
import {roles,RoleLogin,EmployeeHome,AgentHome} from './RoleViews';

const nav=[['Overview',LayoutDashboard],['Tickets',TicketIcon],['Knowledge base',BookOpen],['AI assistant',Sparkles],['Reports',BarChart3]];
const slugs={'Overview':'overview','Tickets':'tickets','Knowledge base':'knowledge','AI assistant':'assistant','Reports':'reports'};
const roleNav={EMPLOYEE:['Overview','Tickets','Knowledge base','AI assistant'],AGENT:['Overview','Tickets','Knowledge base','AI assistant'],ADMIN:['Overview','Tickets','Knowledge base','AI assistant','Reports']};
const labels={OPEN:'Open',IN_PROGRESS:'In progress',RESOLVED:'Resolved',LOW:'Low',MEDIUM:'Medium',HIGH:'High',URGENT:'Urgent'};
const nice=s=>labels[s]||s?.charAt(0)+s?.slice(1).toLowerCase();
function Brand(){return <div className="brand"><div className="brandmark"><LifeBuoy size={25} strokeWidth={1.6}/></div><div><strong>Resolve<span>AI</span></strong><small>IT SERVICE WORKSPACE</small></div></div>}
function Status({value}){return <span className={'pill '+value?.toLowerCase()}><i/>{nice(value)}</span>}
function Priority({value}){return <span className={'priority '+value?.toLowerCase()}><i/>{nice(value)}</span>}
function Modal({title,close,children}) {
 useEffect(()=>{const f=e=>{if(e.key==='Escape')close()};window.addEventListener('keydown',f);return()=>window.removeEventListener('keydown',f)},[close]);
 return <div className="overlay" onMouseDown={close}><section className="modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={e=>e.stopPropagation()}><div className="modalhead"><h2>{title}</h2><button className="iconbtn" onClick={close} aria-label="Close"><X size={19}/></button></div>{children}</section></div>
}
function App(){
 const [loginRole,setLoginRole]=useState(()=>{const slug=location.hash.split('/')[2];return Object.keys(roles).find(k=>roles[k].slug===slug&&location.hash.startsWith('#/login/'))||null}),[user,setUser]=useState(initialUser),[page,setPage]=useState('Overview'),[tickets,setTickets]=useState([]),[docs,setDocs]=useState([]),[modal,setModal]=useState(''),[selected,setSelected]=useState(null),[query,setQuery]=useState(''),[status,setStatus]=useState('ALL'),[priorityFilter,setPriorityFilter]=useState('ALL'),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[menu,setMenu]=useState(false),[chatInput,setChatInput]=useState(''),[messages,setMessages]=useState([]),[similar,setSimilar]=useState([]),[staff,setStaff]=useState([]),[activeDoc,setActiveDoc]=useState(null);
 async function refresh(){try{const [t,d]=await Promise.all([api('/tickets'),api('/documents')]);setTickets(t);setDocs(d)}catch(e){setError(e.message);if(!isDemo&&e.message.includes('sign in')){sessionStorage.removeItem('resolveai-token');setUser(null)}}}
 useEffect(()=>{
  if(!isDemo && sessionStorage.getItem('resolveai-token')){
   api('/me').then(r=>{
    if(!r)return;
    const parts=location.hash.replace(/^#\/?/,'').split('/');
    if(parts[0]===roles[r.role].slug){setUser(r)}else enter(r);
   }).catch(()=>sessionStorage.removeItem('resolveai-token'));
  }
 },[]);
 useEffect(()=>{if(user)refresh()},[user]);
 useEffect(()=>{if(notice){const t=setTimeout(()=>setNotice(''),3500);return()=>clearTimeout(t)}},[notice]);
 useEffect(()=>{if(error){const t=setTimeout(()=>setError(''),6000);return()=>clearTimeout(t)}},[error]);
 useEffect(()=>{
  function sync(){
   const parts=location.hash.replace(/^#\/?/,'').split('/');
   if(!user){
    if(parts[0]==='login')setLoginRole(Object.keys(roles).find(k=>roles[k].slug===parts[1])||null);
    else setLoginRole(Object.keys(roles).find(k=>roles[k].slug===parts[0])||null);
    return;
   }
   const allowed=roleNav[user.role]||[];
   const match=allowed.find(p=>slugs[p]===parts[1]);
   if(parts[0]!==roles[user.role].slug||!match){
    history.replaceState(null,'','#/'+roles[user.role].slug+'/overview');setPage('Overview');
   }else setPage(match);
  }
  sync();window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync);
 },[user]);
 function chooseRole(role){setLoginRole(role);location.hash=role?'#/login/'+roles[role].slug:'#/login'}
 function enter(r){
  if(isDemo)sessionStorage.setItem('resolveai-demo-session','1');
  history.replaceState(null,'','#/'+roles[r.role].slug+'/overview');
  setPage('Overview');setUser(r);setModal('');setError('');setMessages([]);
 }
 function go(p){if(!user||!roleNav[user.role].includes(p))return;location.hash='#/'+roles[user.role].slug+'/'+slugs[p];setPage(p);setQuery('');setStatus('ALL');setPriorityFilter('ALL');setMenu(false);setError('')}
 function openQueue(status='ALL',priority='ALL'){go('Tickets');setStatus(status);setPriorityFilter(priority)}
 function openNew(){setModal('new')}
 async function login(e){e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);try{const r=await api('/auth/login',{method:'POST',body:{email:f.get('email'),password:f.get('password')}});if(!isDemo)sessionStorage.setItem('resolveai-token',r.token);
 if(loginRole&&r.user.role!==loginRole){await api('/auth/logout',{method:'POST'});sessionStorage.removeItem('resolveai-token');throw new Error('This account belongs to a different workspace.')}
 enter(r.user)}catch(e){setError(e.message)}finally{setBusy(false)}}
 async function demoLogin(role){setBusy(true);setError('');try{
  const r=await api('/auth/login',{method:'POST',body:{email:roles[role].slug+'@resolveai.demo',password:'ResolveDemo123!'}});
  enter(r.user);
 }catch(e){setError(e.message)}finally{setBusy(false)}}
 async function logout(){try{await api('/auth/logout',{method:'POST'})}catch{} sessionStorage.removeItem('resolveai-token');sessionStorage.removeItem('resolveai-demo-session');history.replaceState(null,'','#/login');setLoginRole(null);setUser(null);setMenu(false);setModal('');setTickets([]);setDocs([]);setMessages([])}
 async function create(e){e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);try{await api('/tickets',{method:'POST',body:{title:f.get('title'),description:f.get('description')}});setModal('');await refresh();setNotice('Ticket created and assigned.')}catch(e){setError(e.message)}finally{setBusy(false)}}
 async function update(e){e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);try{const t=await api('/tickets/'+selected.id,{method:'PATCH',body:{status:f.get('status'),priority:f.get('priority'),resolution:f.get('resolution'),assigneeId:f.get('assigneeId')?Number(f.get('assigneeId')):null}});setSelected(t);await refresh();setNotice('Ticket updated.')}catch(e){setError(e.message)}finally{setBusy(false)}}
 async function openTicket(t){setSelected(t);setSimilar([]);setModal('ticket');if(user.role!=='EMPLOYEE'){try{setStaff(await api('/staff'))}catch{setStaff([])}}try{setSimilar((await api('/similar?q='+encodeURIComponent(t.title))).filter(x=>x.id!==t.id))}catch{}}
 async function ask(q){q=q.trim();if(!q||busy)return;setChatInput('');setMessages(m=>[...m,{who:'You',text:q}]);setBusy(true);try{const a=await api('/chat',{method:'POST',body:{question:q}});setMessages(m=>[...m,{who:'ResolveAI',text:a.answer,sources:a.sources}])}catch(e){setError(e.message)}finally{setBusy(false)}}
 function prompt(q){go('AI assistant');ask(q)}
 async function upload(e){e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);try{await api('/documents',{method:'POST',body:f});setModal('');await refresh();setNotice('Knowledge article added.')}catch(e){setError(e.message)}finally{setBusy(false)}}
 async function removeDoc(id){try{await api('/documents/'+id,{method:'DELETE'});setModal('');await refresh();setNotice('Article removed.')}catch(e){setError(e.message)}}
 const filtered=useMemo(()=>tickets.filter(t=>(status==='ALL'||t.status===status)&&(priorityFilter==='ALL'||(priorityFilter==='HIGH_PLUS'&&t.priority==='HIGH'&&t.status!=='RESOLVED')||t.priority===priorityFilter||(priorityFilter==='HIGH_PLUS'&&t.priority==='URGENT'&&t.status!=='RESOLVED'))&&[t.title,t.category,t.requesterName,t.id].join(' ').toLowerCase().includes(query.toLowerCase())),[tickets,status,priorityFilter,query]);
 const counts={open:tickets.filter(t=>t.status==='OPEN').length,progress:tickets.filter(t=>t.status==='IN_PROGRESS').length,resolved:tickets.filter(t=>t.status==='RESOLVED').length,high:tickets.filter(t=>['HIGH','URGENT'].includes(t.priority)&&t.status!=='RESOLVED').length};
 const metrics=[['Open tickets',counts.open,Inbox,'blue'],['In progress',counts.progress,Clock3,'gold'],['Resolved',counts.resolved,CheckCircle2,'green'],['High priority',counts.high,AlertTriangle,'rose']];
 function ticketTable(rows){return <div className="tablewrap"><table><thead><tr><th>Ticket</th><th>Priority</th><th>Status</th><th></th></tr></thead><tbody>{rows.map(t=><tr key={t.id} onClick={()=>openTicket(t)} tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')openTicket(t)}}><td><strong>{t.title}</strong><small>#{String(t.id).padStart(4,'0')} <span>·</span> {nice(t.category)}</small></td><td><Priority value={t.priority}/></td><td><Status value={t.status}/></td><td><ChevronRight size={16}/></td></tr>)}</tbody></table>{!rows.length&&<div className="empty">No tickets found.</div>}</div>}
 const prompts=['My company VPN is not connecting','How do I reset my password?','Help me troubleshoot Wi-Fi'];
 if(!user)return <RoleLogin role={loginRole} setRole={chooseRole} onDemo={demoLogin} onLogin={login} isDemo={isDemo} busy={busy} error={error}/>;
 return <div className="shell">
  <aside className={'sidebar '+(menu?'show':'')}><Brand/><div className="sidecaption">WORKSPACE</div><nav>{nav.filter(([p])=>roleNav[user.role].includes(p)).map(([p,Icon])=><button key={p} className={page===p?'active':''} onClick={()=>go(p)}><Icon size={19} strokeWidth={1.7}/><span>{p==='Tickets'?(user.role==='EMPLOYEE'?'My tickets':user.role==='AGENT'?'Ticket queue':'All tickets'):p==='Overview'?(user.role==='ADMIN'?'Admin overview':user.role==='AGENT'?'Agent dashboard':'My dashboard'):p}</span>{page===p&&<i/>}</button>)}</nav>
  <div className="sidebottom"><div className="agentbadge"><div className="agenticon"><Sparkles size={18}/></div><div><strong>{roles[user.role].label} workspace</strong><small><i/> {isDemo?'Demo mode':'Connected'}</small></div></div><button className="account" onClick={()=>setModal('account')}><div className="avatar">{user.name.split(' ').map(x=>x[0]).join('')}</div><div><strong>{user.name}</strong><small>{nice(user.role)}</small></div><ChevronDown size={16}/></button></div></aside>
  <main><header className="topbar"><button className="iconbtn mobilemenu" onClick={()=>setMenu(!menu)} aria-label="Toggle navigation"><Menu size={20}/></button><div className="crumb">Workspace <ChevronRight size={14}/> <b>{page==='Overview'?roles[user.role].label+' dashboard':page}</b></div><div className="topright"><span className="live"><i/> {isDemo?'Interactive demo':'Workspace online'}</span><button className="iconbtn" onClick={()=>go('Tickets')} aria-label="Browse tickets"><Search size={19}/></button><button className="topavatar" onClick={()=>setModal('account')} aria-label="Account">{user.name[0]}</button></div></header>
  <div className="content">
  {page==='Overview'&&user.role==='EMPLOYEE'&&<EmployeeHome {...{user,tickets,go,openNew,ticketTable,prompt,openQueue}}/>}
  {page==='Overview'&&user.role==='AGENT'&&<AgentHome {...{user,tickets,go,ticketTable,openQueue}}/>}
  {page==='Overview'&&user.role==='ADMIN'&&<>
   <div className="pageheading"><div><div className="eyebrow"><span className="goldline"/> ADMINISTRATION</div><h1>Admin dashboard</h1></div><button className="secondary" onClick={openNew}><Plus size={17}/> New ticket</button></div>
   <section className="hero"><div className="stars"/><div className="heroText"><div className="heroTag"><Sparkles size={14}/> AI SUPPORT AGENT</div><h2>Intelligent IT support,<br/><em>in one workspace.</em></h2><p>Find answers, manage incidents and resolve issues with your AI support assistant.</p><button className="primary" onClick={()=>go('AI assistant')}><Sparkles size={16}/> Ask ResolveAI <ArrowRight size={16}/></button></div><Orbit/></section>
   <div className="sectionlabel">Service health <span>Current workspace</span></div>
   <div className="metrics">{metrics.map(([label,n,Icon,color])=><button className="metric panel" key={label} onClick={()=>{go('Tickets');setStatus(label==='Open tickets'?'OPEN':label==='In progress'?'IN_PROGRESS':label==='Resolved'?'RESOLVED':'ALL');if(label==='High priority')setPriorityFilter('HIGH_PLUS')}}><div className={'metricicon '+color}><Icon size={19}/></div><div className="metricvalue">{n}</div><div className="metriclabel">{label}</div></button>)}</div>
   <div className="lower"><section className="panel ticketpanel"><div className="panelhead"><div><div className="eyebrow">INCIDENT QUEUE</div><h2>Recent tickets</h2></div><button className="textbtn" onClick={()=>go('Tickets')}>View all <ArrowRight size={15}/></button></div>{ticketTable(tickets.slice(0,5))}</section>
   <section className="panel quickpanel"><div className="panelhead"><div><div className="eyebrow">QUICK ACTIONS</div><h2>Admin shortcuts</h2></div><div className="sparkbox"><Sparkles size={18}/></div></div><div className="shortcuts">{[['VPN troubleshooting','My company VPN is not connecting',Activity],['Password reset','How do I reset my password?',ShieldCheck],['Wi-Fi assistance','Help me troubleshoot Wi-Fi',Zap]].map(([l,q,Icon])=><button key={l} onClick={()=>prompt(q)}><span className="shortcuticon"><Icon size={17}/></span><b>{l}</b><ChevronRight size={15}/></button>)}</div></section></div>
  </>}
  {page==='Tickets'&&<><div className="pageheading"><div><div className="eyebrow"><span className="goldline"/> INCIDENT MANAGEMENT</div><h1>{user.role==='EMPLOYEE'?'My tickets':user.role==='AGENT'?'Agent ticket queue':'All support tickets'}</h1></div><button className="primary" onClick={openNew}><Plus size={17}/> New ticket</button></div>
   <section className="panel"><div className="filters"><div className="searchfield"><Search size={17}/><input placeholder="Search tickets..." value={query} onChange={e=>setQuery(e.target.value)}/></div><select value={status} onChange={e=>setStatus(e.target.value)}><option value="ALL">All statuses</option>{['OPEN','IN_PROGRESS','RESOLVED'].map(s=><option key={s} value={s}>{nice(s)}</option>)}</select><select aria-label="Priority filter" value={priorityFilter} onChange={e=>setPriorityFilter(e.target.value)}><option value="ALL">All priorities</option><option value="HIGH_PLUS">High / urgent</option>{['LOW','MEDIUM','HIGH','URGENT'].map(p=><option value={p} key={p}>{nice(p)}</option>)}</select></div>{ticketTable(filtered)}</section></>}
  {page==='Knowledge base'&&<><div className="pageheading"><div><div className="eyebrow"><span className="goldline"/> DOCUMENT LIBRARY</div><h1>Knowledge base</h1></div>{user.role==='ADMIN'&&<button className="primary" onClick={()=>setModal('upload')}><Upload size={16}/> Add article</button>}</div><div className="searchfield docsearch"><Search size={17}/><input placeholder="Search articles..." value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="docgrid">{docs.filter(d=>(d.title+' '+d.content).toLowerCase().includes(query.toLowerCase())).map(d=><button className="panel doccard" key={d.id} onClick={()=>{setActiveDoc(d);setModal('doc')}}><div className="metricicon gold"><FileText size={20}/></div><h2>{d.title}</h2><p>{d.content.slice(0,125)}…</p><span className="textbtn">Read article <ArrowRight size={15}/></span></button>)}</div></>}
  {page==='AI assistant'&&<><div className="pageheading"><div><div className="eyebrow"><span className="goldline"/> KNOWLEDGE ASSISTANCE</div><h1>AI assistant</h1></div><button className="secondary" onClick={openNew}><Plus size={16}/> Create ticket</button></div><section className="panel chatpanel"><div className="chatintro"><div className="sparkbox"><Sparkles size={21}/></div><div><h2>ResolveAI assistant</h2><p>Ask about your company IT knowledge base.</p></div></div><div className="messages">{!messages.length&&<div className="suggestions">{prompts.map(q=><button className="secondary" key={q} onClick={()=>ask(q)}>{q}</button>)}</div>}{messages.map((m,i)=><div className={'message '+(m.who==='You'?'mine':'')} key={i}><b>{m.who}</b><p>{m.text}</p>{m.sources?.length>0&&<small>Sources: {m.sources.map(s=>s.title).join(', ')}</small>}</div>)}{busy&&<p className="muted">Searching knowledge base…</p>}</div><form className="chatform" onSubmit={e=>{e.preventDefault();ask(chatInput)}}><input value={chatInput} onChange={e=>setChatInput(e.target.value)} placeholder="Describe your IT issue..." required/><button className="primary" disabled={busy}><Send size={17}/> Send</button></form></section></>}
  {page==='Reports'&&<><div className="pageheading"><div><div className="eyebrow"><span className="goldline"/> SERVICE ANALYTICS</div><h1>Reports</h1></div></div><div className="metrics">{metrics.map(([l,n,I,c])=><div className="metric panel" key={l}><div className={'metricicon '+c}><I size={19}/></div><div className="metricvalue">{n}</div><div className="metriclabel">{l}</div></div>)}</div><section className="panel report"><h2>Tickets by category</h2>{['NETWORK','ACCESS','HARDWARE','SOFTWARE','OTHER'].map(c=>{const n=tickets.filter(t=>t.category===c).length;return <div className="barrow" key={c}><span>{nice(c)}</span><div><i style={{width:(tickets.length?n/tickets.length*100:0)+'%'}}/></div><b>{n}</b></div>})}</section></>}
  {isDemo&&<footer>ResolveAI <span>·</span> Local interactive demo · Changes stay in this browser</footer>}
  </div></main>
  {modal==='new'&&<Modal title="Create support ticket" close={()=>setModal('')}><form onSubmit={create}><label>Issue title<input name="title" maxLength={180} placeholder="e.g. VPN connection failure" required autoFocus/></label><label>Describe the issue<textarea name="description" defaultValue={page==='AI assistant'?(messages.filter(m=>m.who==='You').at(-1)?.text||''):''} maxLength={8000} rows={5} placeholder="Include the error and when it started." required/></label><p className="muted">Category and priority are suggested automatically.</p><button className="primary" disabled={busy}>Create ticket <ArrowRight size={16}/></button></form></Modal>}
  {modal==='ticket'&&selected&&<Modal title={'Ticket #'+String(selected.id).padStart(4,'0')} close={()=>setModal('')}><h3>{selected.title}</h3><p className="detailtext">{selected.description}</p><div className="detailmeta"><Status value={selected.status}/><Priority value={selected.priority}/><span>{nice(selected.category)}</span></div><p className="muted">Requester: {selected.requesterName} · Assigned: {selected.assigneeName||'Unassigned'}</p>
  {similar.length>0&&<div className="similar"><b>Similar resolved tickets</b>{similar.map(s=><p key={s.id}>#{s.id} · {s.title}<small>{s.resolution}</small></p>)}</div>}
  {user.role!=='EMPLOYEE'?<form onSubmit={update}><label>Status<select name="status" defaultValue={selected.status}>{['OPEN','IN_PROGRESS','RESOLVED'].map(s=><option value={s} key={s}>{nice(s)}</option>)}</select></label><label>Priority<select name="priority" defaultValue={selected.priority}>{['LOW','MEDIUM','HIGH','URGENT'].map(s=><option value={s} key={s}>{nice(s)}</option>)}</select></label><label>Assign to<select key={staff.length} name="assigneeId" defaultValue={staff.find(s=>s.name===selected.assigneeName)?.id||''}><option value="">Keep current assignment</option>{staff.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></label><label>Resolution<textarea name="resolution" defaultValue={selected.resolution||''} rows={3}/></label><button className="primary" disabled={busy}>Save changes</button></form>:<p>{selected.resolution}</p>}</Modal>}
  {modal==='upload'&&<Modal title="Add knowledge article" close={()=>setModal('')}><form onSubmit={upload}><label>Article title<input name="title" maxLength={180} required/></label><label>Document<input type="file" name="file" accept={isDemo?'.txt,.md':'.txt,.md,.pdf'} required/></label><p className="muted">{isDemo?'TXT or Markdown':'PDF, TXT or Markdown'} · up to 50,000 characters</p><button className="primary" disabled={busy}>Add article</button></form></Modal>}
  {modal==='doc'&&activeDoc&&<Modal title={activeDoc.title} close={()=>setModal('')}><p className="detailtext">{activeDoc.content}</p>{user.role==='ADMIN'&&<button className="secondary" onClick={()=>setModal('delete')}><Trash2 size={16}/> Remove article</button>}</Modal>}
  {modal==='delete'&&<Modal title="Remove article?" close={()=>setModal('')}><p>This removes the article from the knowledge base.</p><button className="primary" onClick={()=>removeDoc(activeDoc.id)}>Confirm removal</button></Modal>}
  {modal==='account'&&<Modal title="Workspace account" close={()=>setModal('')}><p>{user.name} · {user.email}</p><p className="muted">{nice(user.role)}</p><button className="secondary" onClick={logout}><LogOut size={16}/> Sign out</button></Modal>}
  {(notice||error)&&<div className={'toast '+(error?'error':'')} role="status">{error||notice}</div>}
 </div>
}
createRoot(document.getElementById('root')).render(<App/>);
