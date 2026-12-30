import React from 'react';
import {Check,CheckCircle2,Layers3,Ticket,UserRound,ArrowUpRight} from 'lucide-react';

// Decorative illustration of a support workflow.
export default function WorkspaceVisual(){
 return <div className="workflowvisual" aria-hidden="true">
  <div className="visualgrid"/>
  <div className="visualring ringone"/><div className="visualring ringtwo"/>
  <div className="visualcard visualback"><span className="visualdot"/><span className="visualline"/></div>
  <div className="visualcard visualfront">
   <div className="visualtop"><span className="visualsymbol"><Layers3 size={18}/></span><span className="visualmore">···</span></div>
   <div className="visualbars"><i/><i/></div>
   <div className="visualdivider"/>
   <div className="visualsteps"><span><Ticket size={14}/></span><b/><span><UserRound size={14}/></span><b/><span className="done"><Check size={15}/></span></div>
  </div>
  <div className="visualbadge"><CheckCircle2 size={15}/> Resolved</div>
  <div className="visualspark"><ArrowUpRight size={16}/></div>
 </div>
}
