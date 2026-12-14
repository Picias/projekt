"use client";
import {useEffect,useState} from "react";
import {speechWatchHref,type ScrapedSpeech} from "@/lib/sejm-speech-types";
import {normalize} from "@/lib/civic";
import {Rows} from "./actions";
export default function SpeechDirectory({people,id}:{people:{id:number;imie_nazwisko:string}[];id:number}){
 const [recorded,only]=useState(false);
 const [q,set]=useState("");
 const [speeches,load]=useState<ScrapedSpeech[]|null>(null);
 const [failed,warn]=useState(false);
 const [attempt,retry]=useState(0);
 useEffect(()=>{
   if(!id)return;
   const ctrl=new AbortController();
   fetch("/api/wystapienia?id="+id,{signal:ctrl.signal}).then(r=>r.json()).then(data=>{
     if(ctrl.signal.aborted)return;
     if(Array.isArray(data))load(data);else warn(true);
   }).catch(()=>{if(!ctrl.signal.aborted)warn(true)});
   return ()=>ctrl.abort();
 },[id,attempt]);
 const list=speeches?.filter(s=>(!recorded||!!s.streamUrl||!!s.videoPath)&&normalize(s.title+" "+s.date).includes(normalize(q)));
 const mps=people.filter(p=>normalize(p.imie_nazwisko).includes(normalize(q)));
 return <>
   {id>0&&<h2>{people.find(p=>p.id===id)?.imie_nazwisko}</h2>}
   <input type="search" className="field" placeholder={id?"Szukaj w tytułach i datach":"Znajdź mówcę"} aria-label="Szukaj wystąpień" value={q} onChange={e=>set(e.target.value)}/>
   {id>0&&<button className="action" aria-pressed={recorded} onClick={()=>only(!recorded)}>Tylko wystąpienia z nagraniem</button>}
   {id?failed?<button className="action" onClick={()=>{warn(false);retry(attempt+1)}}>Spróbuj ponownie</button>:!list?<p role="status">Wczytuję wystąpienia…</p>:list.length?<Rows items={list.map(s=>({title:s.title,subtitle:s.dateLabel??undefined,href:speechWatchHref(s.path,"/wystapienia?id="+id,s.videoPath,s.streamUrl)}))}/>:<p>Brak wystąpień dla tego wyboru.</p>:mps.length?<Rows items={mps.map(p=>({href:"/wystapienia?id="+p.id,title:p.imie_nazwisko}))}/>:<p>Nie znaleziono mówcy.</p>}
 </>;
}
