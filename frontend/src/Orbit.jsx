import React from 'react';
const point=(lat,lon)=>{
 const a=lat*Math.PI/180,b=lon*Math.PI/180, tilt=0.24;
 const x=Math.cos(a)*Math.cos(b),y=Math.sin(a),z=Math.cos(a)*Math.sin(b);
 return [180+132*(x*Math.cos(tilt)-y*Math.sin(tilt)),165-132*(x*Math.sin(tilt)+y*Math.cos(tilt)),z];
};
const line=(coords)=>coords.map(([a,b],i)=>(i?'L':'M')+a.toFixed(1)+' '+b.toFixed(1)).join(' ');
export default function Orbit(){
 let grid=[];
 for(let lat=-75;lat<=75;lat+=15) grid.push(line(Array.from({length:121},(_,i)=>point(lat,i*3))));
 for(let lon=0;lon<360;lon+=20) grid.push(line(Array.from({length:61},(_,i)=>point(-90+i*3,lon))));
 const stars=Array.from({length:45},(_,i)=>{let p=point(-70+(i*47%140),i*137.5%360);return p;}).filter(p=>p[2]>-0.1);
 return <svg className="orbit" viewBox="0 0 360 330" aria-hidden="true">
  <defs>
   <radialGradient id="halo"><stop stopColor="#758cdb" stopOpacity=".26"/><stop offset="1" stopColor="#34477e" stopOpacity="0"/></radialGradient>
   <radialGradient id="sphere"><stop stopColor="#172d4f" stopOpacity=".45"/><stop offset=".85" stopColor="#13213b" stopOpacity=".45"/><stop offset="1" stopColor="#7c92d0" stopOpacity=".45"/></radialGradient>
   <filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
   <clipPath id="ball"><circle cx="180" cy="165" r="132"/></clipPath>
  </defs>
  <circle cx="180" cy="165" r="165" fill="url(#halo)"/>
  <circle cx="180" cy="165" r="132" fill="url(#sphere)" stroke="#91a6dd" strokeOpacity=".65"/>
  <g clipPath="url(#ball)" fill="none" stroke="#8a9dc6" strokeWidth=".65" opacity=".34">{grid.map((d,i)=><path key={i} d={d}/>)}</g>
  <g stroke="#c4d5f5" strokeWidth=".8" opacity=".7">{stars.slice(1).map((p,i)=>Math.hypot(p[0]-stars[i][0],p[1]-stars[i][1])<65?<line key={i} x1={p[0]} y1={p[1]} x2={stars[i][0]} y2={stars[i][1]}/>:null)}</g>
  <g fill="#d7e5ff" filter="url(#glow)">{stars.map((p,i)=><circle key={i} cx={p[0]} cy={p[1]} r={i%5===0?2:1.2}/>)}</g>
  <ellipse cx="180" cy="165" rx="163" ry="42" transform="rotate(-19 180 165)" fill="none" stroke="#c9ad73" strokeOpacity=".8"/>
  <ellipse cx="180" cy="165" rx="148" ry="148" fill="none" stroke="#8290ba" strokeOpacity=".25" strokeDasharray="2 5"/>
  <g fill="#f1d39a" filter="url(#glow)"><circle cx="180" cy="33" r="2.8"/><circle cx="315" cy="118" r="2.5"/><circle cx="49" cy="207" r="2"/><circle cx="180" cy="165" r="3"/></g>
 </svg>;
}
