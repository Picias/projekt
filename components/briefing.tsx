"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {Listen} from "./actions";
export function Briefing({slides}:{slides:{title:string;body:string;href:string}[]}){
 const [step,go]=useState(0);
 const [elapsed,tick]=useState(0),[playing,play]=useState(false);
 const current=slides[step]??slides[0];
 const length=slides.length;
 useEffect(()=>{
   if(!playing)return;
   const timer=setInterval(()=>{
     if(document.hidden)return;
     const next=elapsed+1;
     tick(next);
     go(Math.min(length-1,Math.floor(next*length/60)));
     if(next>=60)play(false);
   },1000);
   return ()=>clearInterval(timer);
 },[playing,elapsed,length]);
 function move(index:number){
   play(false);
   go(index);
   tick(Math.ceil(index*60/length));
 }
 return <><section className="feature stack" aria-live="polite">
   <div className="flex gap-1">{slides.map((_,i)=><span key={i} className={"h-1 rounded-full flex-1 "+(i<=step?"bg-emerald-300":"bg-white/20")}/>)}</div>
   <div className="hrow justify-between">
    <span className="overline">{step+1} z {slides.length}</span>
    <button className="action" onClick={()=>{if(elapsed>=60)move(0);play(!playing)}}>{playing?"Pauza":elapsed>=60?"Odtwórz ponownie":elapsed?"Wznów":"Odtwórz"} · {60-elapsed} s</button>
   </div><h2>{current.title}</h2><p>{current.body}</p>
   <Link href={current.href} className="text-emerald-200">Przejdź do sprawy →</Link>
   <div className="hrow"><button className="action" onClick={()=>move(step-1)} disabled={!step}>Wstecz</button><button className="primary" onClick={()=>move((step+1)%slides.length)}>{step===slides.length-1?"Od początku":"Dalej"}</button></div>
 </section><div className="hrow"><Listen text={slides.map(s=>s.title+". "+s.body).join(". ")}/></div></>
}
