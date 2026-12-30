import React from 'react';
import {ArrowRight,BriefcaseBusiness,CheckCircle2,Clock3,Headphones,Inbox,LifeBuoy,ShieldCheck,Sparkles,Ticket,UserRound,UsersRound,AlertTriangle,Plus} from 'lucide-react';
import WorkspaceVisual from './WorkspaceVisual';

export const roles={
 EMPLOYEE:{label:'Employee',slug:'employee',icon:UserRound,description:'Raise requests and track your own tickets.'},
 AGENT:{label:'Support agent',slug:'agent',icon:Headphones,description:'Work on assigned tickets and resolve incidents.'},
 ADMIN:{label:'Administrator',slug:'admin',icon:ShieldCheck,description:'Manage the workspace, knowledge and reports.'}
};
export function RoleLogin({role,setRole,onDemo,onLogin,isDemo,busy,error}){
 const R=role?roles[role]:null;
 return <div className="rolelogin"><div className="loginstars"/>
  <div className="rolelogininner">
   <div className="brand rolebrand"><div className="brandmark"><LifeBuoy size={25} strokeWidth={1.6}/></div><div><strong>Resolve<span>AI</span></strong><small>IT SERVICE WORKSPACE</small></div></div>
   <div className="eyebrow"><span className="goldline"/> RESOLVEAI WORKSPACE</div>
   <h1>{R?'Sign in as '+R.label:'Choose your workspace'}</h1>
   <p>{R?'Access your '+R.label.toLowerCase()+' dashboard.':'Select your role to open the right dashboard.'}</p>
   {!R?<div className="rolecards">{Object.entries(roles).map(([key,r])=><button key={key} className="panel rolecard" onClick={()=>setRole(key)}><span className="roleicon"><r.icon size={25}/></span><strong>{r.label}</strong><small>{r.description}</small><span className="textbtn">Open workspace <ArrowRight size={15}/></span></button>)}</div>:
    <div className="panel roleform"><form onSubmit={onLogin}>
     {isDemo?<><p className="muted">Explore this role with a sample account. Changes stay in this browser.</p><button className="primary" type="button" disabled={busy} onClick={()=>onDemo(role)}>Enter {R.label} demo <ArrowRight size={16}/></button></>:<>
     <label>Email<input name="email" type="email" required autoComplete="username"/></label>
     <label>Password<input name="password" type="password" required autoComplete="current-password"/></label>
     <button className="primary" disabled={busy}>Sign in <ArrowRight size={16}/></button></>}
    </form><button className="textbtn" onClick={()=>setRole(null)}>Choose another role</button></div>}
   {error&&<p className="error" role="alert">{error}</p>}
  </div>
 </div>
}
export function EmployeeHome({user,tickets,go,openNew,ticketTable,prompt,openQueue}){
 const open=tickets.filter(t=>t.status!=='RESOLVED').length;
 const resolved=tickets.length-open;
 return <>
  <div className="pageheading"><div><div className="eyebrow"><span className="goldline"/> EMPLOYEE PORTAL</div><h1>My support workspace</h1></div><button className="secondary" onClick={openNew}><Plus size={17}/> New request</button></div>
  <section className="hero"><div className="stars"/><div className="heroText"><div className="heroTag"><Sparkles size={14}/> EMPLOYEE SELF-SERVICE</div><h2>How can we help,<br/><em>{user.name.split(' ')[0]}?</em></h2><p>Find IT guidance or submit a request to your support team.</p><button className="primary" onClick={()=>go('AI assistant')}><Sparkles size={16}/> Ask ResolveAI <ArrowRight size={16}/></button></div><WorkspaceVisual/></section>
  <div className="sectionlabel">My requests <span>Personal activity</span></div>
  <div className="rolemetrics">{[['Active requests',open,Inbox,'blue'],['Resolved requests',resolved,CheckCircle2,'green']].map(([l,n,I,c])=><button className="metric panel" key={l} onClick={()=>openQueue(l==='Resolved requests'?'RESOLVED':'ALL')}><div className={'metricicon '+c}><I size={19}/></div><div className="metricvalue">{n}</div><div className="metriclabel">{l}</div></button>)}</div>
  <section className="panel rolequeue"><div className="panelhead"><div><div className="eyebrow">YOUR ACTIVITY</div><h2>My recent tickets</h2></div><button className="textbtn" onClick={()=>go('Tickets')}>View my tickets <ArrowRight size={15}/></button></div>{ticketTable(tickets.slice(0,5))}</section>
  <div className="sectionlabel">Popular help topics</div>
  <div className="topicbuttons">{[['VPN help','My company VPN is not connecting'],['Password reset','How do I reset my password?'],['Wi-Fi help','Help me troubleshoot Wi-Fi']].map(([l,q])=><button className="secondary" key={l} onClick={()=>prompt(q)}><Sparkles size={15}/> {l}</button>)}</div>
 </>
}
export function AgentHome({user,tickets,go,ticketTable,openQueue}){
 const active=tickets.filter(t=>t.status!=='RESOLVED');
 const urgent=active.filter(t=>['HIGH','URGENT'].includes(t.priority));
 const ordered=[...active].sort((a,b)=>Number(['HIGH','URGENT'].includes(b.priority))-Number(['HIGH','URGENT'].includes(a.priority)));
 return <>
  <div className="pageheading"><div><div className="eyebrow"><span className="goldline"/> SUPPORT OPERATIONS</div><h1>Agent workspace</h1></div><button className="secondary" onClick={()=>go('Tickets')}><Ticket size={16}/> Open queue</button></div>
  <section className="hero"><div className="stars"/><div className="heroText"><div className="heroTag"><Headphones size={14}/> AGENT CONSOLE</div><h2>Incident response<br/><em>workspace.</em></h2><p>Review your assigned and unassigned tickets, investigate issues and record resolutions.</p><button className="primary" onClick={()=>go('Tickets')}>Review ticket queue <ArrowRight size={16}/></button></div><WorkspaceVisual/></section>
  <div className="sectionlabel">Queue health <span>{user.name}</span></div>
  <div className="rolemetrics">{[['Active in queue',active.length,Inbox,'blue'],['In progress',active.filter(t=>t.status==='IN_PROGRESS').length,Clock3,'gold'],['High priority',urgent.length,AlertTriangle,'rose']].map(([l,n,I,c])=><button className="metric panel" key={l} onClick={()=>openQueue(l==='In progress'?'IN_PROGRESS':'ALL',l==='High priority'?'HIGH_PLUS':'ALL')}><div className={'metricicon '+c}><I size={19}/></div><div className="metricvalue">{n}</div><div className="metriclabel">{l}</div></button>)}</div>
  <section className="panel rolequeue"><div className="panelhead"><div><div className="eyebrow">AGENT QUEUE</div><h2>Active incidents</h2></div><button className="textbtn" onClick={()=>go('Tickets')}>View queue <ArrowRight size={15}/></button></div>{ticketTable(ordered.slice(0,8))}</section>
  <div className="topicbuttons"><button className="secondary" onClick={()=>go('Knowledge base')}><BriefcaseBusiness size={16}/> Browse knowledge base</button><button className="secondary" onClick={()=>openQueue('IN_PROGRESS')}><Clock3 size={16}/> In-progress tickets</button></div>
 </>
}
